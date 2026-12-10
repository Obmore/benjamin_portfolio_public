// The labels of the particle scene: real times and real values of the run, placed in the scene's own space and drawn as DOM text (the site's own type; the canvas has no text), `aria-hidden`.
// Every fact in a label is also in the text twin (hud.ts builds the twin from the same strings), and a label carries no value that is not a sample of the series.
// Pure: no DOM, no GL (the node tests import it). The strings come in from outside (src/content/kaland.ts), so this file holds geometry and rules only.
import type { Doboz } from './cimkek.ts'
import type { Vetites } from './jelenet.ts'
import { korl, sm, type V3 } from './matek.ts'
import { AMPY, GX, PADLO, PICW, ZP, cx, type Palya } from './palya.ts'
import { KERET } from './racs.ts'

/**
 * What a label is: `ora` an hour on the floor (and the end of the run), `ertek` the value at an hour, `cs` the maximum (above the thread) and `csle` the minimum (below it);
 * `meret` and `meretf` the picture's dimension lines (the count of blocks across, above it, and down, beside it, set upright from the bottom up).
 */
export type FeliratTip = 'ora' | 'ertek' | 'cs' | 'csle' | 'meret' | 'meretf' | 'ev' | 'terulet' | 'lapcim' | 'lapszoveg'

/**
 * The labels of the formation scenes (chapters 3 to 5) are `ev` (a year on the floor, hanging below its point), `terulet` (a lane's name, ending at its point and wrapped), `lapcim` (a sheet's title above
 * its point) and `lapszoveg` (the sheet's sentence below it, wrapped). They come in as their scene's clock passes `kes` and are weighted by the scene's own gain.
 */
export interface Felirat {
  szoveg: string
  /** Where it hangs, in the scene's world space. */
  pont: V3
  tip: FeliratTip
  /** A formation scene's delay: the label comes in as the scene's clock passes it (left out: always in). */
  kes?: number
  /** The longest line, in characters: a longer text wraps (left out: one line). */
  sor?: number
}

/** Whether a label belongs to a formation scene (it has no picture to yield to and no picture of its own). */
const SZINTER = new Set<FeliratTip>(['ev', 'terulet', 'lapcim', 'lapszoveg'])

/** How many lines a label of this text takes, estimated (word wrap needs a little more than the plain division) and the characters of its longest line. */
export function feliratSorok(f: Felirat): { sor: number; betu: number } {
  const n = f.szoveg.length
  if (!f.sor || n <= f.sor) return { sor: 1, betu: n }
  return { sor: Math.ceil((n * 1.12) / f.sor), betu: f.sor }
}

/** The words of the labels (src/content/kaland.ts holds them: the clock and the numbers are functions of the series). */
export interface FeliratSzovegek {
  /** The clock of minute `i`: "6:00". */
  ora(i: number): string
  /** The value of minute `i`: "48,3 °C". */
  ertek(i: number): string
  /** The maximum's label: "csúcs 61,2 °C · 11:42". */
  csucs(i: number): string
  /** The minimum's label. */
  melypont(i: number): string
  /** The label at the end of the run, where the shift changes: "14:00 műszakváltás". */
  muszakvaltas: string
  /** The picture's dimension lines: the blocks across ("40 blokk") and down ("48 blokk"). */
  szeles: string
  magas: string
}

/** The labels of a run: the full hours on the floor beside the ribbon, the value at each hour above the thread, the maximum and the minimum, and the end of the run. */
export function feliratok(p: Palya, n: number, sz: FeliratSzovegek): Felirat[] {
  const ki: Felirat[] = []
  for (const i of p.oraIdx) {
    const u = p.uIdx(i)
    const z = p.zIdx(i)
    ki.push({ szoveg: i === n - 1 ? sz.muszakvaltas : sz.ora(i), pont: [GX + 0.6, PADLO, z], tip: 'ora' })
    if (i < n - 1) ki.push({ szoveg: sz.ertek(i), pont: [cx(u), (p.vnAt(u) - 0.5) * AMPY + 0.45, z], tip: 'ertek' })
  }
  ki.push({ szoveg: sz.csucs(p.iMax), pont: [cx(p.uIdx(p.iMax)), AMPY / 2 + 0.6, p.zIdx(p.iMax)], tip: 'cs' })
  ki.push({ szoveg: sz.melypont(p.iMin), pont: [cx(p.uIdx(p.iMin)), -AMPY / 2 - 0.6, p.zIdx(p.iMin)], tip: 'csle' })
  ki.push({ szoveg: sz.szeles, pont: [0, p.picY + p.hp / 2 + KERET.tav + KERET.meret, ZP], tip: 'meret' })
  ki.push({ szoveg: sz.magas, pont: [-(PICW / 2 + KERET.tav + KERET.meret), p.picY, ZP], tip: 'meretf' })
  return ki
}

/** Where a label is on the canvas and how visible it is: `o` 0 (hidden) .. 0.9, `x` and `y` in CSS pixels from the top left. */
export interface Helyzet {
  o: number
  x: number
  y: number
  /** The label's size factor: a label belongs to the space, so it shrinks with distance (and grows a little when near). 1 = its CSS size. */
  s: number
}

const REJTETT: Helyzet = { o: 0, x: 0, y: 0, s: 1 }

/** How tall the control strips are, in CSS pixels: the toggles above (to their bottom edge, plus a gap) and the caption, the slider and the readout below. On a narrow screen the toggles wrap to a second row and the caption runs longer. */
const UI_FENT = 56
const UI_LENT = 150
const UI_FENT_DAR = 116
const UI_LENT_DAR = 275
const DAR = 520
/** The width of one character of a label, in CSS pixels at scale 1 (0.75rem of the mono face plus its letter spacing): what a label's width is estimated from, so it can leave before it runs off the screen. */
export const BETU_SZEL = 8.4
/** A sheet's title is set in capitals with wider letter spacing (vilag.css): its characters are wider than the others'. */
const betuSzel = (f: Felirat): number => (f.tip === 'lapcim' ? BETU_SZEL * 1.3 : BETU_SZEL)

/** The distance at which a label of each kind has its CSS size. */
const REF_TAV: Readonly<Record<FeliratTip, number>> = { ora: 18, ertek: 15, cs: 17, csle: 17, meret: 20, meretf: 20, ev: 14, terulet: 14, lapcim: 16, lapszoveg: 16 }

/**
 * Projects a label with the matrix and the eye of the frame that was drawn. `lb` is the look's label gain: 0 none, 1 hours and the extremes, 2 also the value at each hour (so a look that
 * goes from 2 to 1 fades the values out, continuously). A label is dim when the camera is very near it or far from it, behind the camera it is hidden, and all of them yield to the
 * picture as it forms. `fr` is the look's gain for the picture's frame: the picture's own labels (its dimension lines) are drawn only where its frame is. `ter` is the part of the canvas the
 * world frames its picture into (CSS px; the camera director keeps the rest for the page's own label and the chapter rail): a label fades out before it reaches that area's edges, as it does
 * at the screen's, so it never prints under the page's label; null: the whole canvas, with the strips of the controls.
 */
export function feliratHelyzet(f: Felirat, v: Vetites, lb: number, sw: number, sh: number, fr = 1, ter: Doboz | null = null): Helyzet {
  const kep = f.tip === 'meret' || f.tip === 'meretf'
  const szinter = SZINTER.has(f.tip)
  const nyer = (f.tip === 'ertek' ? korl(lb - 1, 0, 1) : korl(lb, 0, 1)) * (kep ? korl(fr, 0, 1) : 1)
  if (nyer <= 0) return REJTETT
  const { vp, eye } = v
  const [x, y, z] = f.pont
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]
  if (cw <= 0.5) return REJTETT
  const nx = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw
  const ny = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw
  if (Math.abs(nx) >= 1.02 || Math.abs(ny) >= 1.02) return REJTETT
  const d = Math.hypot(x - eye[0], y - eye[1], z - eye[2])
  const er = f.tip === 'ertek'
  // the picture's own labels come in as the picture forms; the others yield to it
  // a formation scene's label has no picture to yield to: it comes in as its scene's clock passes its delay
  const mikor = szinter ? (f.kes === undefined ? 1 : sm(f.kes, f.kes + 0.15, v.ora ?? 1)) : kep ? sm(0.75, 0.97, v.forma) : 1 - sm(0.3, 0.7, v.forma)
  const o = 0.9 * nyer * sm(3, 7, d) * (1 - sm(er ? 16 : 30, er ? 26 : 50, d)) * mikor
  const sy = (0.5 - ny * 0.5) * sh
  const sx = (nx * 0.5 + 0.5) * sw
  const ss = korl((REF_TAV[f.tip] / d) ** 0.6, 0.8, 1.35)
  // The strips where the page's own controls stand (the toggles on top, the caption, the slider and the readout at the bottom) and the screen's own edges, or the edges of the area the world
  // frames its picture into: a label fades out before it reaches them, so it never prints over a control or the page's label and is never cut off by the edge. The picture's own labels are
  // composed with the picture, so they keep their place.
  let szel = 1
  let hx = sx
  if (!kep) {
    const x0 = ter ? ter.x0 : 0
    const x1 = ter ? ter.x1 : sw
    const w = feliratSorok(f).betu * betuSzel(f) * ss
    const ora = f.tip === 'ora'
    const bal = f.tip === 'terulet'
    // a label that hangs centred on its point is slid back inside the screen (it stays near the point it names); one that would have to slide far fades out instead. The hours hang to the right of their point and
    // fade; a lane's name ends at its point and fades toward the left edge.
    hx = ora || bal ? sx : korl(sx, x0 + w / 2 + 8, Math.max(x0 + w / 2 + 8, x1 - w / 2 - 8))
    const szeli = ora
      ? sm(x0 + 4, x0 + 28, sx) * (1 - sm(x1 - 28, x1 - 4, sx + w + 4))
      : bal
        ? sm(x0 + 4, x0 + 28, sx - w) * (1 - sm(x1 - 28, x1 - 4, sx))
        : 1 - sm(40, 110, Math.abs(hx - sx))
    if (ter) {
      // in the framed area the label's own box (by how it hangs) fades out before it reaches the area's top or bottom edge
      const b = felirDoboz(f, { o: 1, x: hx, y: sy, s: ss })
      szel = sm(ter.y0 + 2, ter.y0 + 30, b.y0) * (1 - sm(ter.y1 - 30, ter.y1 - 2, b.y1)) * szeli
    } else {
      const dar = sw <= DAR
      const fent = dar ? UI_FENT_DAR : UI_FENT
      const alja = sh - (dar ? UI_LENT_DAR : UI_LENT)
      szel = sm(fent, fent + 46, sy) * (1 - sm(alja - 50, alja, sy)) * szeli
    }
  }
  const oo = o * szel
  if (oo < 0.02) return REJTETT
  return { o: oo, x: hx, y: sy, s: ss }
}

/** The box a placed label covers on the screen (its text is estimated from its length: no DOM here), by how it hangs. */
function felirDoboz(f: Felirat, h: Helyzet): { x0: number; x1: number; y0: number; y1: number } {
  const { sor, betu } = feliratSorok(f)
  const w = betu * betuSzel(f) * h.s
  const m = 12 * h.s * sor + (sor - 1) * 3 * h.s
  switch (f.tip) {
    case 'terulet':
      return { x0: h.x - w, x1: h.x, y0: h.y - m / 2, y1: h.y + m / 2 }
    case 'ev':
    case 'lapszoveg':
      return { x0: h.x - w / 2, x1: h.x + w / 2, y0: h.y, y1: h.y + m }
    case 'ora':
      return { x0: h.x, x1: h.x + w + 4, y0: h.y - m / 2, y1: h.y + m / 2 }
    case 'csle':
      return { x0: h.x - w / 2, x1: h.x + w / 2, y0: h.y, y1: h.y + m }
    case 'meret':
      return { x0: h.x - w / 2, x1: h.x + w / 2, y0: h.y - m / 2, y1: h.y + m / 2 }
    case 'meretf':
      return { x0: h.x - m / 2, x1: h.x + m / 2, y0: h.y - w / 2, y1: h.y + w / 2 }
    default:
      return { x0: h.x - w / 2, x1: h.x + w / 2, y0: h.y - m, y1: h.y }
  }
}

/** The clear space every label keeps around it, CSS px at scale 1 per side: a label fades as another comes nearer than this, and is gone once the two would touch. */
const FELIRAT_RES = 4
/**
 * The clear space in a subpage's small head picture (background mode): the labels there stand close together, and with 4 px the plates of the extremes and the values (3 px each, vilag.css)
 * touched each other and the hour labels (subpage review 2026-12-09); with 10 px a label is nearly gone before its plate meets another label.
 */
export const FELIRAT_RES_HATTER = 10

/**
 * Two labels never print over each other or run into each other: the nearer one (the larger, then the stronger) keeps its place and the other fades as it comes within the clear space of it
 * (FELIRAT_RES on each side; by how far the two boxes reach into that space, along the axis they reach least), so it is gone before the words touch. Continuous, so a label that a moving
 * camera brings near another does not pop. `res` is the clear space (FELIRAT_RES; FELIRAT_RES_HATTER in a subpage's head picture). Returns the positions with the opacity changed; `lista` and `h`
 * correspond by index.
 */
export function feliratUtkozes(lista: readonly Felirat[], h: readonly Helyzet[], res = FELIRAT_RES): Helyzet[] {
  const ki = h.map((p) => ({ ...p }))
  const sor = ki.map((_, i) => i).filter((i) => ki[i].o > 0).sort((a, b) => ki[b].s * ki[b].o - ki[a].s * ki[a].o)
  // the labels kept so far, each box with its own clear space around it (so two spaces add up: the words touch when the boxes reach r + t.r into each other)
  const tart: { x0: number; x1: number; y0: number; y1: number; r: number }[] = []
  for (const i of sor) {
    const r = res * ki[i].s
    const b = felirDoboz(lista[i], ki[i])
    const d = { x0: b.x0 - r, x1: b.x1 + r, y0: b.y0 - r, y1: b.y1 + r, r }
    let fakul = 0
    for (const t of tart) {
      const ix = Math.min(d.x1, t.x1) - Math.max(d.x0, t.x0)
      const iy = Math.min(d.y1, t.y1) - Math.max(d.y0, t.y0)
      if (ix > 0 && iy > 0) fakul = Math.max(fakul, sm(0, r + t.r, Math.min(ix, iy)))
    }
    ki[i].o *= 1 - fakul
    if (ki[i].o < 0.02) ki[i] = { ...REJTETT }
    else tart.push(d)
  }
  return ki
}

/** How a label hangs on its point (the CSS transform after the translation to the point): hours to the right of it, the minimum below, the rest above. */
export const FELIRAT_HORGONY: Readonly<Record<FeliratTip, string>> = {
  ora: 'translate(0, -50%)',
  csle: 'translate(-50%, 0)',
  cs: 'translate(-50%, -100%)',
  ertek: 'translate(-50%, -100%)',
  meret: 'translate(-50%, -50%)',
  meretf: 'translate(-50%, -50%) rotate(-90deg)',
  ev: 'translate(-50%, 0)',
  terulet: 'translate(-100%, -50%)',
  lapcim: 'translate(-50%, -100%)',
  lapszoveg: 'translate(-50%, 0)',
}

/** How near the pointer must be to a sample, in CSS pixels, for the probe to name it. */
export const SZONDA_TAV = 44

/**
 * The probe: the sample of the series nearest to the pointer on the screen (the thread's own points, projected with the matrix of the frame that was drawn), or null when none is within `tav`
 * pixels. A visual aid only: what it names (the time and the value of sample `i`) is the twin's own sentence for that sample, so it adds no fact. Pure.
 */
export function szondaMinta(p: Palya, n: number, v: Vetites, sw: number, sh: number, px: number, py: number, tav = SZONDA_TAV): { i: number; x: number; y: number } | null {
  const vp = v.vp
  let jo = -1
  let jx = 0
  let jy = 0
  let jd = tav * tav
  for (let i = 0; i < n; i++) {
    const u = p.uIdx(i)
    const x = cx(u)
    const y = (p.vnAt(u) - 0.5) * AMPY
    const z = p.zIdx(i)
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]
    if (cw <= 0.5) continue
    const sx = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw * 0.5 + 0.5) * sw
    const sy = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw * 0.5) * sh
    const d = (sx - px) * (sx - px) + (sy - py) * (sy - py)
    if (d < jd) {
      jd = d
      jo = i
      jx = sx
      jy = sy
    }
  }
  return jo < 0 ? null : { i: jo, x: jx, y: jy }
}

// The world's label layer, the geometry part: where a short real-HTML label (a title, one line, a button) goes on screen next to the scene object it names, so that it never covers that
// object, and where its thin leader line runs. The functional world puts its words on its objects this way instead of on opaque cards over the scene. Pure: no DOM, no GL (the node tests
// import it); the world measures the boxes, the page (src/site/vilag-fooldal/cimkek-lap.ts) places its labels with them. It imports only matek.ts, so the page's bundle stays small.
import { TELJES_KERET, projekt, type Keretezes, type V3 } from './matek.ts'

/** A screen rectangle in CSS px, x0 <= x1, y0 <= y1. */
export interface Doboz {
  x0: number
  y0: number
  x1: number
  y1: number
}

/**
 * The canvas and its free margins: `sw`, `sh` the canvas' CSS size; `fent` the top inset (the control bar's height); `lent` the bottom inset; `szel` the side margin; `res` the gap between an
 * object's box and its label (and between two labels). All CSS px.
 */
export interface Keret {
  sw: number
  sh: number
  fent: number
  lent: number
  szel: number
  res: number
}

export type Oldal = 'jobb' | 'bal' | 'alatt' | 'felett'

export interface Vonal {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface CimkeHely {
  lathato: boolean
  /** The label's top left corner, CSS px, whole px (no sub-pixel jitter). */
  x: number
  y: number
  oldal: Oldal
  /** The leader line from the midpoint of the label's edge facing the object to the anchor, or null (a hidden label, or the anchor is inside the label). Whole px. */
  vonal: Vonal | null
}

export interface Pont {
  x: number
  y: number
}

/** From this canvas width (CSS px) a pinned label stands in a column at the left of its object; below it, in a band at the bottom of the screen (unless the screen lies on its side: FEKVO). */
export const OLDALT_MIN = 900
/** A screen narrower than OLDALT_MIN still takes the column when it lies on its side (a phone turned, a small laptop window): at least FEKVO_MIN wide and FEKVO times as wide as it is high. */
export const FEKVO_MIN = 640
export const FEKVO = 1.3
/** The free area never gets smaller than this share of the room it is cut from (a very large label may then overlap the room's edge: its backing is solid). */
export const SZABAD_MIN = 1 / 3

/**
 * The free part of the canvas beside a w x h label (the camera director, owner decision 2026-12-01: the world frames its object into it, so the label beside the object never covers it):
 * from OLDALT_MIN wide (or on a screen on its side, `elonyOldal`), everything right of a label column at the left (`k.szel` + w + `k.res`); otherwise (or `alul`: a label that stands under its
 * object at any width), everything above a
 * band at the bottom (h + `k.szel` + `k.res`). `jobb` px at the right
 * are taken (the chapter rail where it stands at the side), `k.fent` at the top (the control bar), `k.lent` at the bottom. Whole px.
 */
export function szabadTer(k: Keret, w: number, h: number, jobb = 0, alul = false): Doboz {
  const y0 = Math.round(k.fent)
  const yAlj = k.sh - k.lent
  const x1 = Math.round(Math.max(1, k.sw - Math.max(0, jobb)))
  if (elonyOldal(k.sw, k.sh, alul) === 'bal') {
    return { x0: Math.round(Math.min(k.szel + w + k.res, x1 * (1 - SZABAD_MIN))), y0, x1, y1: Math.round(yAlj) }
  }
  return { x0: 0, y0, x1, y1: Math.round(Math.max(y0 + SZABAD_MIN * (yAlj - y0), yAlj - k.szel - h - k.res)) }
}

/** The side of its object a pinned label prefers: the side of the room `szabadTer` keeps free for it (the column at the left, the band at the bottom). */
export const elonyOldal = (sw: number, sh: number, alul = false): Oldal => (alul || (sw < OLDALT_MIN && !(sw >= FEKVO_MIN && sw >= FEKVO * sh)) ? 'alatt' : 'bal')

/** The framing that draws a picture made for the area `d` (CSS px of a sw x sh canvas) into that area (matek.ts `persp`); null: the whole canvas. */
export function keretezes(d: Doboz | null, sw: number, sh: number): Keretezes {
  if (!d || sw <= 0 || sh <= 0 || d.x1 <= d.x0 || d.y1 <= d.y0) return TELJES_KERET
  return { sx: (d.x1 - d.x0) / sw, sy: (d.y1 - d.y0) / sh, tx: (d.x0 + d.x1) / sw - 1, ty: 1 - (d.y0 + d.y1) / sh }
}

/** The part of `a` inside `b`, or null when they do not overlap. */
export function metszet(a: Doboz, b: Doboz): Doboz | null {
  const d = { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) }
  return d.x1 > d.x0 && d.y1 > d.y0 ? d : null
}

/** `v` kept inside [lo, hi]; when the range is empty (the label is larger than the room), `lo` wins: a label never goes above the control bar or off the left edge. */
const korlat = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

/**
 * The screen box of an object from its world-space corners: every corner to CSS px from the canvas' top left (the same projection and cut-off as jatek.ts `kepre`); null when any corner is behind the camera, or when the box lies entirely outside [0, sw] x [0, sh].
 * Otherwise the axis-aligned box of the projected corners (NOT clipped to the canvas).
 */
export function targyDoboz(sarkok: readonly V3[], vp: Float32Array, sw: number, sh: number): Doboz | null {
  if (sarkok.length === 0) return null
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const s of sarkok) {
    const uv = projekt(vp, s)
    if (!uv) return null
    const x = uv[0] * sw
    const y = (1 - uv[1]) * sh
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  if (x1 < 0 || x0 > sw || y1 < 0 || y0 > sh) return null
  return { x0, y0, x1, y1 }
}

/** The leader line of a label at (x, y), w x h, on side `oldal`, to `horgony`: from the midpoint of the edge facing the object; null when the anchor is inside the label. */
function vezeto(x: number, y: number, w: number, h: number, oldal: Oldal, horgony: Pont): Vonal | null {
  if (horgony.x >= x && horgony.x <= x + w && horgony.y >= y && horgony.y <= y + h) return null
  const kezdet: Pont =
    oldal === 'jobb' ? { x, y: y + h / 2 } : oldal === 'bal' ? { x: x + w, y: y + h / 2 } : oldal === 'alatt' ? { x: x + w / 2, y } : { x: x + w / 2, y: y + h }
  return { x1: Math.round(kezdet.x), y1: Math.round(kezdet.y), x2: Math.round(horgony.x), y2: Math.round(horgony.y) }
}

/** The point of box `d` nearest to `p`. */
const legkozelebbi = (d: Doboz, p: Pont): Pont => ({ x: korlat(p.x, d.x0, d.x1), y: korlat(p.y, d.y0, d.y1) })

/**
 * Where a w x h label goes for an object box `doboz` and its anchor point `horgony` (screen px; null = the point of the box nearest the label's centre):
 * on side `elony` when it has room (the side the camera director left free: `elonyOldal`); else beside the object on the side with more room (a tie: the right); if neither side has room,
 * below or above (a tie: below); if neither has room either, pinned to the bottom (it may then overlap the object: the label has its own solid backing).
 */
export function cimkeHely(doboz: Doboz | null, horgony: Pont | null, w: number, h: number, k: Keret, elony?: Oldal): CimkeHely {
  if (doboz === null) return { lathato: false, x: 0, y: 0, oldal: 'jobb', vonal: null }
  const felso = k.fent + k.szel
  const also = k.sh - k.lent - k.szel
  let oldal: Oldal
  let x: number
  let y: number
  const jobbHely = k.sw - k.szel - (doboz.x1 + k.res)
  const balHely = doboz.x0 - k.res - k.szel
  const alattHely0 = also - (doboz.y1 + k.res)
  const felettHely0 = doboz.y0 - k.res - felso
  // a pixel of slack: the world eases its frame toward the room the page keeps free, and the last fraction of a pixel must not throw the label off its side
  const elonyFer =
    elony === 'bal' ? balHely >= w - 1 : elony === 'jobb' ? jobbHely >= w - 1 : elony === 'alatt' ? alattHely0 >= h - 1 : elony === 'felett' ? felettHely0 >= h - 1 : false
  if (elonyFer && (elony === 'alatt' || elony === 'felett')) {
    oldal = elony
    x = korlat(doboz.x0, k.szel, k.sw - k.szel - w)
    y = oldal === 'alatt' ? doboz.y1 + k.res : doboz.y0 - k.res - h
  } else if (elonyFer || Math.max(jobbHely, balHely) >= w) {
    oldal = elonyFer && elony ? elony : jobbHely >= balHely ? 'jobb' : 'bal'
    x = oldal === 'jobb' ? doboz.x1 + k.res : doboz.x0 - k.res - w
    y = korlat(doboz.y0, felso, also - h)
  } else {
    const alattHely = also - (doboz.y1 + k.res)
    const felettHely = doboz.y0 - k.res - felso
    x = korlat(doboz.x0, k.szel, k.sw - k.szel - w)
    if (Math.max(alattHely, felettHely) >= h) {
      oldal = alattHely >= felettHely ? 'alatt' : 'felett'
      y = oldal === 'alatt' ? doboz.y1 + k.res : doboz.y0 - k.res - h
    } else {
      oldal = 'alatt'
      y = also - h
    }
  }
  x = Math.round(x)
  y = Math.round(y)
  const kozep = { x: x + w / 2, y: y + h / 2 }
  return { lathato: true, x, y, oldal, vonal: vezeto(x, y, w, h, oldal, horgony ?? legkozelebbi(doboz, kozep)) }
}

/**
 * Where the current stop's label goes while the camera director keeps a room free for it (`szabad`: the rest of the screen, `szabadTer`): in that room on side `elony`, level with its object
 * (`doboz`; across from it in the band at the bottom), so labels keep one place on the screen and never land on what the scene draws around its object (its own words, its other objects);
 * the leader line runs to `horgony`, else to the object's point nearest the label. With no object on screen (`doboz` null) the label stands at the start of its room, with no line.
 * The label never reaches right of the room (`szabad.x1`: where the chapter rail stands at the side), in the band at the bottom too.
 */
export function zonaHely(szabad: Doboz, doboz: Doboz | null, horgony: Pont | null, w: number, h: number, k: Keret, elony: Oldal): CimkeHely {
  const oldalt = elony === 'bal' || elony === 'jobb'
  const hely: Doboz = oldalt
    ? { x0: szabad.x0, x1: szabad.x1, y0: doboz?.y0 ?? szabad.y0, y1: doboz?.y1 ?? szabad.y1 }
    : { x0: doboz?.x0 ?? szabad.x0, x1: doboz?.x1 ?? szabad.x1, y0: szabad.y0, y1: szabad.y1 }
  const c = cimkeHely(hely, null, w, h, { ...k, sw: Math.min(k.sw, szabad.x1) }, elony)
  if (!doboz) return { ...c, vonal: null }
  return { ...c, vonal: vezeto(c.x, c.y, w, h, c.oldal, horgony ?? legkozelebbi(doboz, { x: c.x + w / 2, y: c.y + h / 2 })) }
}

/**
 * Moves labels of the same `oldal` apart so none overlaps another whose columns it shares (greedy, top to bottom, gap `res` px), keeping them inside [k.fent + k.szel, k.sh - k.lent - k.szel]
 * as far as the room allows; a hidden label is left as it is. Returns a new array; the leader lines are recomputed (to `horgonyok[i]`, or to the end of the label's own line when that is null).
 */
export function szetvalaszt(helyek: readonly CimkeHely[], meretek: readonly { w: number; h: number }[], horgonyok: readonly (Pont | null)[], k: Keret): CimkeHely[] {
  const ki = helyek.map((h) => ({ ...h }))
  const felso = k.fent + k.szel
  const also = k.sh - k.lent - k.szel
  const oszlopKozos = (a: number, b: number): boolean => ki[a].x < ki[b].x + meretek[b].w && ki[b].x < ki[a].x + meretek[a].w
  for (const oldal of ['jobb', 'bal', 'alatt', 'felett'] as const) {
    const sor = ki
      .map((_, i) => i)
      .filter((i) => ki[i].lathato && ki[i].oldal === oldal)
      .sort((a, b) => ki[a].y - ki[b].y || a - b)
    // down: each label below every label above it that shares its columns
    for (let n = 0; n < sor.length; n++) {
      const i = sor[n]
      for (let m = 0; m < n; m++) {
        const j = sor[m]
        if (oszlopKozos(i, j)) ki[i].y = Math.max(ki[i].y, ki[j].y + meretek[j].h + k.res)
      }
    }
    // up: what ran past the bottom moves back up, pushing the ones above it, never above the top
    for (let n = sor.length - 1; n >= 0; n--) {
      const i = sor[n]
      ki[i].y = Math.min(ki[i].y, also - meretek[i].h)
      for (let m = n + 1; m < sor.length; m++) {
        const j = sor[m]
        if (oszlopKozos(i, j)) ki[i].y = Math.min(ki[i].y, ki[j].y - k.res - meretek[i].h)
      }
      ki[i].y = Math.round(Math.max(felso, ki[i].y))
    }
  }
  return ki.map((h, i) => {
    if (!h.lathato) return h
    const regi = helyek[i].vonal
    const horgony = horgonyok[i] ?? (regi ? { x: regi.x2, y: regi.y2 } : null)
    return { ...h, vonal: horgony ? vezeto(h.x, h.y, meretek[i].w, meretek[i].h, h.oldal, horgony) : null }
  })
}

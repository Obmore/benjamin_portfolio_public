// Stage 4 "Játékos réteg" (docs/brief/4-jatekos-reteg.md): the world side of the chapter mini-games. Each game is a gesture in the world and a native control in the page, and both end in the
// same true fact. This file holds the hit tests and the numbers, as functions of the data the chapters already draw; the event the two sides talk through is src/site/jatek-esemeny.ts (re-exported
// here). The page module never imports this file. Pure: no DOM, no GL (the node tests import it). Nothing imports it yet: the wiring is phase 4b, after stages 1 to 3.
import { blokkRacs, type BlokkTeglalap } from '../content/mintak.ts'
import { CSOPORT_MAX } from './cel.ts'
import { EV } from './evek.ts'
import { korl, type V3 } from './matek.ts'
import { AMPY, PICW, ZP, cx, type Palya } from './palya.ts'

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// The contract between the page and the world (its one home is src/site/jatek-esemeny.ts)

export { JATEK_ESEMENY, type JatekEsemeny, type JatekId } from '../site/jatek-esemeny.ts'

/** A screen point in CSS pixels, from the top left of the canvas. */
export interface Pont {
  x: number
  y: number
}

/** A world point on the screen with the frame's matrix (the projection `projekt` and the probe use), or null when it is behind the camera. */
export function kepre(vp: Float32Array, p: V3, sw: number, sh: number): Pont | null {
  const cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]
  if (cw <= 0.5) return null
  return {
    x: (((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / cw) * 0.5 + 0.5) * sw,
    y: (0.5 - ((vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / cw) * 0.5) * sh,
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Gépadat: the minute under the pointer

/** The control's step: `delta` minutes from `i`, kept inside the run of `n` samples. */
export function gepadatLepes(i: number, delta: number, n: number): number {
  return korl(Math.round(i + delta), 0, Math.max(0, n - 1))
}

/** Where minute `i` of the run is on the screen (the thread's own point, the one the probe measures to), or null behind the camera. */
export function gepadatPont(P: Palya, i: number, vp: Float32Array, sw: number, sh: number): Pont | null {
  const u = P.uIdx(i)
  return kepre(vp, [cx(u), (P.vnAt(u) - 0.5) * AMPY, P.zIdx(i)], sw, sh)
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Honlap: the block under the pointer, and the pixels it averages

/** The picture's grid in the world: `oszlop` x `sor` blocks, `hp` high, centred at height `picY` (palya.ts), `PICW` wide, standing at z = `ZP`. */
export interface HonlapGeo {
  oszlop: number
  sor: number
  hp: number
  picY: number
}

/** The centre of block (`sor`, `oszlop`) in the world: the same place the particle shader settles that block's particles. */
export function honlapCellaKozep(sor: number, oszlop: number, geo: HonlapGeo): V3 {
  return [((oszlop + 0.5) / geo.oszlop - 0.5) * PICW, (0.5 - (sor + 0.5) / geo.sor) * geo.hp + geo.picY, ZP]
}

/** The four corners of the Honlap picture in the world (the page's label stands beside it). */
export function honlapSarkok(geo: HonlapGeo): V3[] {
  const y0 = geo.picY - geo.hp / 2
  const y1 = geo.picY + geo.hp / 2
  return [
    [-PICW / 2, y0, ZP],
    [PICW / 2, y0, ZP],
    [-PICW / 2, y1, ZP],
    [PICW / 2, y1, ZP],
  ]
}

/**
 * The block of the picture under a screen point: the pointer's ray met with the picture's plane z = ZP (a 2 x 2 solve: on a plane the projection is a ratio of linear functions), then the grid.
 * Null when the plane is behind the camera, the ray runs along it, or the point is outside the picture.
 */
export function honlapCella(vp: Float32Array, sw: number, sh: number, px: number, py: number, geo: HonlapGeo): { sor: number; oszlop: number } | null {
  const nx = (px / sw) * 2 - 1
  const ny = 1 - (py / sh) * 2
  const z = ZP
  // nx = X / W, ny = Y / W with X, Y, W linear in (x, y) on the plane
  const a11 = vp[0] - nx * vp[3]
  const a12 = vp[4] - nx * vp[7]
  const b1 = nx * (vp[11] * z + vp[15]) - (vp[8] * z + vp[12])
  const a21 = vp[1] - ny * vp[3]
  const a22 = vp[5] - ny * vp[7]
  const b2 = ny * (vp[11] * z + vp[15]) - (vp[9] * z + vp[13])
  const det = a11 * a22 - a12 * a21
  if (Math.abs(det) < 1e-12) return null
  const x = (b1 * a22 - a12 * b2) / det
  const y = (a11 * b2 - b1 * a21) / det
  if (vp[3] * x + vp[7] * y + vp[11] * z + vp[15] <= 0.5) return null
  const u = x / PICW + 0.5
  const v = 0.5 - (y - geo.picY) / geo.hp
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return null
  return { sor: korl(Math.floor(v * geo.sor), 0, geo.sor - 1), oszlop: korl(Math.floor(u * geo.oszlop), 0, geo.oszlop - 1) }
}

/** The pixels of the original picture block (`sor`, `oszlop`) averages: the grid of `blokkRacs`, the one `blokkAtlag` measured the block means with. */
export function blokkKepponton(sor: number, oszlop: number, szelesseg: number, magassag: number, oszlopDb: number): BlokkTeglalap {
  return blokkRacs(szelesseg, magassag, oszlopDb).blokk(sor, oszlop)
}

export { honlapSorrend } from '../content/mintak.ts'

/** How fast a Honlap burst fades: strength = exp(-BURST_LECSENGES * seconds since the hit). */
export const BURST_LECSENGES = 3

/** The burst strength `eltelt` seconds after the hit: 1 at the hit (and for a negative time), exp(-3 * eltelt) after, 0 once that is below 0.001. */
export function burstErtek(eltelt: number): number {
  if (eltelt <= 0) return 1
  const v = Math.exp(-BURST_LECSENGES * eltelt)
  return v < 0.001 ? 0 : v
}

/** The pointer strength the particle shader gets (uniform u_d.z): Math.min(4, Math.max(er, 4 * burst)) (4 cancels the formed picture's 0.75 damping). */
export function burstErosseg(er: number, burst: number): number {
  return Math.min(4, Math.max(er, 4 * burst))
}

/** The k-th press of the button (k from 0); the order repeats after the last block. Null only for a picture that is all background. */
export function honlapSorozat(k: number, sorrend: readonly { sor: number; oszlop: number }[]): { sor: number; oszlop: number } | null {
  if (sorrend.length === 0) return null
  return sorrend[((Math.floor(k) % sorrend.length) + sorrend.length) % sorrend.length]
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Évek: the lane under the pointer, and the dimming of the others

/** What the hit test needs of a lane (evek.ts `EvekAdat.savok`): its depth and its channel's edges in the world. */
export interface SavGeo {
  z: number
  xA: number
  xB: number
}

/** How near the pointer must be to a lane's channel, in CSS pixels, to pick that lane. */
export const SAV_TAV = 28

function szakaszTav(p: Pont, a: Pont, b: Pont): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l2 = dx * dx + dy * dy
  const t = l2 > 0 ? korl(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1) : 0
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** The lane whose high channel or rising edge is nearest to a screen point, within `tav` pixels; null when none is. Segments with an end behind the camera are skipped. */
export function savAt(savok: readonly SavGeo[], vp: Float32Array, sw: number, sh: number, px: number, py: number, tav = SAV_TAV): number | null {
  const p = { x: px, y: py }
  let jo: number | null = null
  let jd = tav
  savok.forEach((s, i) => {
    const also = kepre(vp, [s.xA, EV.padlo, s.z], sw, sh)
    const fel = kepre(vp, [s.xA, EV.mag, s.z], sw, sh)
    const veg = kepre(vp, [s.xB, EV.mag, s.z], sw, sh)
    let d = Infinity
    if (fel && veg) d = Math.min(d, szakaszTav(p, fel, veg))
    if (also && fel) d = Math.min(d, szakaszTav(p, also, fel))
    if (d <= jd) {
      jd = d
      jo = i
    }
  })
  return jo
}

/** How much the other lanes dim at full strength: they keep 1 − this of their light. */
export const KIEMELES_HALVANY = 0.65

/** The groups' offsets and alphas (CSOPORT_MAX rows of dx dy dz alpha, the layout of `KepzesAdat.csoportok`) with lane `kiemelt` kept and the other `n` lanes dimmed by `ero` (0..1). */
export function kiemelesAlfa(n: number, kiemelt: number | null, ero: number): Float32Array {
  const ki = new Float32Array(CSOPORT_MAX * 4)
  const e = korl(ero, 0, 1)
  for (let g = 0; g < CSOPORT_MAX; g++) {
    // lanes past the last group share it (evek.ts); a shared group stays bright when any of its lanes is the kept one
    const kept = kiemelt === null || g === Math.min(kiemelt, CSOPORT_MAX - 1) || g >= n
    ki[g * 4 + 3] = kept ? 1 : 1 - KIEMELES_HALVANY * e
  }
  return ki
}

/** How long the dimming takes to come or to go, in seconds (a still world switches it at once). */
export const KIEMELES_IDO = 0.25

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Kapcsolat: the address types itself again

/** The length of a replay, in seconds. */
export const UJRAGEPELES_HOSSZ = 0.7

/**
 * The formation clock to draw: the route's own clock `ora` when no replay runs (`kezdet` null) or once it is over; during one, the clock climbs from 0 to `teljes` (the scene's `1 + idotartam`)
 * over `hossz` seconds from `kezdet`, never above the route's own clock (a visitor who has not yet reached the end of the typing sees no more than the route shows).
 */
export function ujragepeles(ora: number, kezdet: number | null, most: number, teljes: number, hossz = UJRAGEPELES_HOSSZ): number {
  if (kezdet === null) return ora
  const t = (most - kezdet) / hossz
  if (t >= 1 || t < 0) return ora
  return Math.min(ora, teljes * t)
}

/** The replay's normalized progress in (0, 1) while it runs, or 0 outside it (the state the tests read). */
export function ujragepelesAllas(kezdet: number | null, most: number, hossz = UJRAGEPELES_HOSSZ): number {
  if (kezdet === null) return 0
  const t = (most - kezdet) / hossz
  if (t >= 1 || t < 0) return 0
  return Math.max(0.001, t)
}

/** The screen box of the drawn address (kapcsolat.ts `doboz`, on the text plane z = 0), or null when any corner is behind the camera. */
export function cimKeret(doboz: { x0: number; x1: number; y0: number; y1: number }, vp: Float32Array, sw: number, sh: number): { x0: number; y0: number; x1: number; y1: number } | null {
  const sarkok = [
    kepre(vp, [doboz.x0, doboz.y0, 0], sw, sh),
    kepre(vp, [doboz.x1, doboz.y0, 0], sw, sh),
    kepre(vp, [doboz.x0, doboz.y1, 0], sw, sh),
    kepre(vp, [doboz.x1, doboz.y1, 0], sw, sh),
  ]
  if (sarkok.some((s) => s === null)) return null
  const xs = sarkok.map((s) => s!.x)
  const ys = sarkok.map((s) => s!.y)
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

/** Whether a screen point is over the drawn address: the screen box of the ink's world box (kapcsolat.ts `doboz`, on the text plane z = 0) with `res` pixels of slack. */
export function cimTalalat(doboz: { x0: number; x1: number; y0: number; y1: number }, vp: Float32Array, sw: number, sh: number, px: number, py: number, res = 6): boolean {
  const k = cimKeret(doboz, vp, sw, sh)
  if (!k) return false
  return px >= k.x0 - res && px <= k.x1 + res && py >= k.y0 - res && py <= k.y1 + res
}

/** The long press: down at least this long (ms) and moved at most `KOPPINTAS_MOZGAS` pixels. A tap: up within `KOPPINTAS_IDO` ms. */
export const HOSSZU_NYOMAS = 450
export const KOPPINTAS_IDO = 300
export const KOPPINTAS_MOZGAS = 8

/** Whether a `contextmenu` event belongs to a press that started on the drawn address and stayed within `KOPPINTAS_MOZGAS`. */
export function cimMenu(start: Pont | null, x: number, y: number): boolean {
  return start !== null && Math.hypot(x - start.x, y - start.y) <= KOPPINTAS_MOZGAS
}

/** What a press was: a tap, a long press, or neither (a drag is a scroll and belongs to the page). */
export function nyomasFajta(dx: number, dy: number, ms: number): 'koppintas' | 'hosszu' | null {
  if (Math.hypot(dx, dy) > KOPPINTAS_MOZGAS) return null
  if (ms >= HOSSZU_NYOMAS) return 'hosszu'
  if (ms <= KOPPINTAS_IDO) return 'koppintas'
  return null
}

/** A pointer event whose target is inside one of these (a control, a panel box, or the home page's control bar `.vsav`, src/site/vilag-sav/, whose opaque strip and rail cover the world) belongs to the page and is never world input; a stop section itself (`section[data-vilag-megallo]`, taller than the screen) is the stretch of the route and stays the world input. */
export const NEM_VILAG = 'a, button, input, select, textarea, label, details, .vf-panel, [data-vilag-megallo] > .in, .vsav'

/** A pick in the world: a mouse primary click within `KOPPINTAS_MOZGAS` at any duration, or a touch/pen tap (`nyomasFajta` is `'koppintas'`). */
export function vilagKattintas(tipus: string, dx: number, dy: number, ms: number, gomb = 0): boolean {
  if (tipus === 'mouse') return gomb === 0 && Math.hypot(dx, dy) <= KOPPINTAS_MOZGAS
  return nyomasFajta(dx, dy, ms) === 'koppintas'
}

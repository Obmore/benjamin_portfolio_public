// The world's label layer, the geometry part: where a short real-HTML label (a title, one line, a button) goes on screen next to the scene object it names, so that it never covers that
// object, and where its thin leader line runs. The functional world puts its words on its objects this way instead of on opaque cards over the scene. Pure: no DOM, no GL (the node tests
// import it); the world measures the boxes, the page (src/site/vilag-fooldal/cimkek-lap.ts) places its labels with them. It imports only matek.ts, so the page's bundle stays small.
import { projekt, type V3 } from './matek.ts'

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
 * beside the object on the side with more room (a tie: the right); if neither side has room, below or above (a tie: below); if neither has room either, pinned to the bottom (it may then
 * overlap the object: the label has its own solid backing).
 */
export function cimkeHely(doboz: Doboz | null, horgony: Pont | null, w: number, h: number, k: Keret): CimkeHely {
  if (doboz === null) return { lathato: false, x: 0, y: 0, oldal: 'jobb', vonal: null }
  const felso = k.fent + k.szel
  const also = k.sh - k.lent - k.szel
  let oldal: Oldal
  let x: number
  let y: number
  const jobbHely = k.sw - k.szel - (doboz.x1 + k.res)
  const balHely = doboz.x0 - k.res - k.szel
  if (Math.max(jobbHely, balHely) >= w) {
    oldal = jobbHely >= balHely ? 'jobb' : 'bal'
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

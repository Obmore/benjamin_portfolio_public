// What the laptop's screen on the home page shows (2026-12-30, the owner's pick): the plotter's own reading, the same one that runs on the cable, and its last readings as a small curve. The picture
// under it (scripts/modellek/kepernyo.mjs) carries what never changes and has no word: the window, a few lines of source, the chart's lines. This file is what changes, in the picture's own
// pixels, for both pictures of the desk: the line drawing (rajz.ts builds the first state into the page, asztal.ts writes the next ones) and the 3D scene (a canvas, asztal.ts).
// The readings come from the same computation as the note on the cable and the engineering page's chain (../lanc-mag.ts), so the three never disagree.
import type { Minta } from '../lanc-mag'

/** The picture's size, and the changing pieces' places on it: the line over the reading (what is measured; while a damaged message stands, that this is the last good value) and the reading
 *  (their baselines), the chart's box. Three pieces and no more, as large as the screen lets them: on a phone the whole screen is 85 px wide. `meret`: letter height in the picture's pixels. */
export const ELO = {
  w: 1520,
  h: 1000,
  jel: { x: 522, y: 196, meret: 100 },
  ertek: { x: 512, y: 446, meret: 192 },
  gorbe: { x: 526, y: 570, w: 910, h: 330 },
  /** The two inks on the picture's dark ground: what is measured, and the quiet one. They belong to the picture (kepernyo.mjs), so they are the same in both themes and are no page tokens. */
  kek: '#86B8FF',
  halk: '#A8B9CF',
} as const
/** The chart's readings and its range, °C. */
export const GORBE_HOSSZ = 36
const [ALSO, FELSO] = [44, 80]

export interface Gorbe {
  /** The readings, the held stretches (a damaged message: nothing was read there), and the last point. */
  vonal: string
  tartott: string
  x: number
  y: number
}
export function kepGorbe(minta: readonly Minta[]): Gorbe {
  const { x: x0, y: y0, w, h } = ELO.gorbe
  const m = minta.slice(-GORBE_HOSSZ)
  const X = (i: number) => Math.round(x0 + ((GORBE_HOSSZ - m.length + i) / (GORBE_HOSSZ - 1)) * w)
  const Y = (fok: number) => Math.round(y0 + h * (1 - (Math.min(FELSO, Math.max(ALSO, fok)) - ALSO) / (FELSO - ALSO)))
  let vonal = ''
  let tartott = ''
  m.forEach((q, i) => {
    if (i > 0 && q.regi > 0) tartott += `M${X(i - 1)} ${Y(m[i - 1]!.fok)}H${X(i)}`
    vonal += `${i === 0 || q.regi > 0 ? 'M' : 'L'}${X(i)} ${Y(q.fok)}`
  })
  return { vonal, tartott, x: X(m.length - 1), y: Y(m.at(-1)!.fok) }
}

/** The reading as the page writes it. */
export const fokSzoveg = (fok: number, tized: string) => `${fok.toFixed(1).replace('.', tized)} °C`

// The running paper and the pen of the bolder home page's stage: used by the static picture (src/site/asztal/sor.ts) and by the module that makes it work (src/site/sor-futtat.ts).
import { MAX, MIN, type Minta } from './lanc-mag.ts'

/** The sheet in the plotter, px of its own (the arm's way on it: rajz-epit.mjs, UT_U); the pen stands at PY from its far edge, and the paper runs towards the viewer. */
export const IV = { w: 1400, h: 990, x0: 420, x1: 1280, py: 380, nyug: 995 }
/** The pen's place across the sheet at a temperature. */
export const ivX = (fok: number): number => Math.round(IV.x0 + ((Math.min(MAX, Math.max(MIN, fok)) - MIN) / (MAX - MIN)) * (IV.x1 - IV.x0))
export interface IvPont { x: number; t: number; fel?: boolean }
/** The line on the paper: the points with their age in paper px; where the pen was up, the line is broken. */
export function ivUt(pontok: readonly IvPont[], most: number): string {
  let s = ''
  let le = false
  for (const p of pontok) {
    s += `${le && !p.fel ? 'L' : 'M'}${Math.round(p.x)} ${Math.round(IV.py + most - p.t)}`
    le = !p.fel
  }
  return s
}
/** Paper px between two samples of the first picture. */
export const KOZ = 11
export const elsoPontok = (minta: readonly Minta[]): IvPont[] => minta.map((m, i) => ({ x: ivX(m.fok), t: (i - minta.length + 1) * KOZ }))
/** How many of the machine's ribs are full. */
export const bordaDb = (fok: number, db: number): number => Math.max(1, Math.min(db, 1 + Math.floor((fok - MIN) / ((MAX - MIN) / db))))
/** How far the arm slides for the pen to stand at `x`; `tengely`: the sheet's whole width on the drawing, as a vector. */
export const karTol = (x: number, tengely: readonly [number, number]): string => {
  const u = (x - IV.nyug) / IV.w
  return `translate(${(tengely[0] * u).toFixed(2)} ${(tengely[1] * u).toFixed(2)})`
}

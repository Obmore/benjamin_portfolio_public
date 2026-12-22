// The workbench at work (DESIGN.md section 3c, motion 13; the owner's pick of 2026-12-21, "Laptop és plotter"): the laptop types its page's source, sketches the page as a wireframe and turns it
// into the finished page, while the plotter's arm carries the pen over the sheet and the plan appears under it. This file is the timing alone: pure functions from the time to a state, used by
// both pictures of the desk, the line drawing (src/site/epul-futtat.ts) and the 3D scene (src/vilag/index.ts), so that the two play the same.
//
// Nothing is drawn anew: both pictures (scripts/modellek/kepernyo.mjs and lapterv.mjs) are the finished ones, covered with their own blank ground and uncovered in the motion's order. The end is
// therefore the still picture itself, to the pixel, and a motion that never runs, or stops half way, leaves it. The places below are the pictures' own pixels; e2e/epul.spec.ts checks on the
// pictures that nothing of theirs lies outside.

export const lagy = (x: number) => x * x * (3 - 2 * x)
const fek = (x: number) => Math.min(1, Math.max(0, x))
/** How far `t` is on its way from `a` to `b`, 0..1. */
const szakasz = (t: number, a: number, b: number) => fek((t - a) / (b - a))

/** How long a mouse has to rest on a part's row before the part plays again, ms: a pointer that passes over the list starts nothing. */
export const NYUGVO_MS = 150

// ---------- the laptop's screen ----------
export const KEP_MS = 3200
/** The time at which a first play may start: the screen is blank, nothing is typed yet. */
export const KEP_URES_MS = 150
export const KEP = {
  w: 1520,
  h: 1000,
  /** The window's body in two halves (the source on the left, the page on the right), and a patch of its blank ground. */
  bal: { x: 0, y: 58, w: 598, h: 942 },
  jobb: { x: 602, y: 58, w: 918, h: 942 },
  ures: { x: 100, y: 640, w: 300, h: 200 },
  /** The source: the first row's top left corner, the rows' height, a character's width, the characters in each row. */
  kod: { x: 30, y: 92, sor: 33.3, betu: 13.25, hossz: [30, 20, 20, 19, 6, 19, 25, 23, 16, 9, 28] },
  /** The caret after the last row: the picture's own. */
  kurzor: { x: 29, y: 464, w: 14, h: 23 },
  /** The page's pieces in the order in which they come: over-line, two rows of the title, two rows of the text, the button. */
  elemek: [
    { x: 660, y: 118, w: 190, h: 26 },
    { x: 660, y: 168, w: 524, h: 82 },
    { x: 660, y: 250, w: 626, h: 80 },
    { x: 660, y: 352, w: 358, h: 31 },
    { x: 660, y: 386, w: 200, h: 28 },
    { x: 660, y: 455, w: 201, h: 72 },
  ],
} as const

export interface KepAllapot {
  /** How far the blank ground covers the finished picture. */
  takar: number
  /** The row being typed, and the right edge of what is typed in it (the rows above are whole, those below empty). */
  sor: number
  x: number
  /** The caret: its place (its top left corner), or null while it is off in its blink. */
  kurzor: { x: number; y: number } | null
  /** The wireframe's outlines, how far each is drawn, and their strength. */
  vaz: readonly number[]
  vazEro: number
  /** How far each of the page's pieces has come, and the ground of its half. */
  elemek: readonly number[]
  alap: number
}
const KOD_KEZD = 150
const KOD_VEG = 1750
/** A pause at the end of a row, in characters. */
const SORVEG = 4
export function kepAllapot(ms: number): KepAllapot {
  const { kod } = KEP
  const ossz = kod.hossz.reduce((a, b) => a + b + SORVEG, 0)
  let marad = szakasz(ms, KOD_KEZD, KOD_VEG) * ossz
  let sor = 0
  while (sor < kod.hossz.length - 1 && marad >= kod.hossz[sor] + SORVEG) marad -= kod.hossz[sor++] + SORVEG
  const betu = Math.min(kod.hossz[sor], Math.floor(marad))
  const kesz = ms >= KOD_VEG
  // whole rows show to the end of the half; the typed one to the end of its last character
  const x = kesz ? KEP.bal.w : kod.x + betu * kod.betu + (betu ? 2 : 0)
  const kurzor = kesz ? { x: KEP.kurzor.x, y: KEP.kurzor.y } : { x: kod.x + betu * kod.betu + 1, y: kod.y + sor * kod.sor + 5 }
  return {
    takar: szakasz(ms, 0, 120),
    sor,
    x,
    kurzor: kesz && ms < KEP_MS - 100 && Math.floor((ms - KOD_VEG) / 300) % 2 === 1 ? null : kurzor,
    vaz: KEP.elemek.map((_, i) => lagy(szakasz(ms, 500 + i * 110, 950 + i * 110))),
    vazEro: 1 - szakasz(ms, 2050, 2450),
    elemek: KEP.elemek.map((_, i) => lagy(szakasz(ms, 1850 + i * 90, 2200 + i * 90))),
    alap: szakasz(ms, 2100, 2700),
  }
}

// ---------- the plotter's sheet ----------
export const TERV_MS = 3300
/** The time at which a first play may start: the sheet is blank and the arm stands over its start, the pen lifted. */
export const TERV_URES_MS = 400
export const TERV = {
  w: 1400,
  h: 990,
  /** The band the pen draws: everything right of the machine and above the title block (the frame, the machine and the title block are printed on the sheet beforehand). The pen runs from
   *  x0 to x1 and back to `nyug`, the end of the last arrow, where the model's own pen stands (scripts/modellek/plotter.mjs, LAP.nyil.x1). The blank paper reaches a little past the last line,
   *  to `jobb`: a sheet drawn small would else show that line's blurred edge from the start. */
  x0: 390,
  x1: 1310,
  jobb: 1324,
  y0: 205,
  y1: 700,
  nyug: 995,
  /** A patch of the sheet's blank paper. */
  ures: { x: 440, y: 70, w: 800, h: 130 },
} as const

export interface TervAllapot {
  /** How far the blank paper covers what is right of `tinta`. */
  takar: number
  /** The right edge of what is drawn, picture pixels (`jobb`: all of it). */
  tinta: number
  /** The pen's place along the sheet, picture pixels, and how far it is down. */
  toll: number
  le: number
}
export function tervAllapot(ms: number): TervAllapot {
  const { x0, x1, nyug } = TERV
  const rajz = x0 + (x1 - x0) * szakasz(ms, 550, 2650)
  const toll = ms < 550 ? nyug + (x0 - nyug) * lagy(szakasz(ms, 0, 400)) : ms < 2750 ? rajz : x1 + (nyug - x1) * lagy(szakasz(ms, 2750, 3250))
  return { takar: szakasz(ms, 0, 200), tinta: ms < 2650 ? rajz : TERV.jobb, toll, le: szakasz(ms, 450, 550) - szakasz(ms, 2650, 2750) }
}

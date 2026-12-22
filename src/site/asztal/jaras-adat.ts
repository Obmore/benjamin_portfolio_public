// The way of the small play on each part page's still (DESIGN.md section 3c, 14; the player is src/site/mozdulat-futtat.ts, 10; ReszHos in Reszek.tsx draws the marks): on the engineering page a
// reading leaves the machine, passes the data store and draws the screen's chart; on the web page a visitor's pointer comes to the sample page's button and presses it.
// The points are in the still's own 480 x 440 box, as the overlay's (allo-adat.ts), and are measured on the pictures: after a re-bake (scripts/allokep.mjs) or a change of the sheet's or the
// screen's picture they are measured again; e2e/mozdulat.spec.ts (14) reads the pictures' own pixels under them.

/** A point of the way: x, y, and when it is reached (0-1 of the play). Two points at one place: it waits there. */
export type UtPont = readonly [x: number, y: number, t: number]

/** The reading's way: the machine's dial, the first arrow, the data store (it waits), the second arrow, then the chart's own points. */
export const ADAT_UT: readonly UtPont[] = [
  [198.1, 240.2, 0.06],
  [231.2, 230, 0.15],
  [279.4, 225.6, 0.27],
  [279.4, 225.6, 0.34],
  [326.9, 220, 0.46],
  [336.5, 232.5, 0.5],
  [345.6, 222.9, 0.56],
  [355.6, 225.6, 0.61],
  [363.8, 210.9, 0.68],
  [372.5, 213.5, 0.72],
]
/** Where the chart begins in ADAT_UT: from here the way is drawn as a line. */
export const GORBE_TOL = 5

/** The pointer's way on the sample page to its button (the tip of the pointer). */
export const MUTATO_UT: readonly UtPont[] = [
  [348, 280, 0],
  [318, 266, 0.16],
  [282, 238, 0.36],
  [254, 214.5, 0.5],
]
/** The button on the sample page: its centre, its size and its turn on the picture (degrees). */
export const GOMB = { x: 244.7, y: 212.2, w: 38, h: 13.4, fok: -2.6 } as const

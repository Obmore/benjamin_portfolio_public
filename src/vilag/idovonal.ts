// The chapter timeline and the progress state. The visitor's only navigation is depth (wheel, touch, keys, the slider, the route lane all set the same number), and depth is time:
// 0 is the opening, 1 is the end of the route. Pure: no DOM, no GL (the node tests import it).
import { korl, sm } from './matek.ts'

export type FejezetId = 'gepadat' | 'honlap' | 'munkak' | 'bizalom' | 'kapcsolat'

export interface Fejezet {
  id: FejezetId
  /** The route position where the chapter takes over (the readout, the active mark of the route lane, the twin's chapter). */
  tol: number
  /** Where the route lane's key takes the visitor: the place where the chapter reads best (its end state), not its first frame. */
  nyugalom: number
  /** The scene that draws it (src/vilag/index.ts holds the scenes by id). Several chapters may share a scene. */
  jelenet: string
}

/**
 * The route is one number, 0 to 1, and five chapters on it (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03: the Évek and Pályázat chapters left the route, the small Bizalom scene came in). A SCENE draws one or two chapters; the scenes follow each other with a hand-over: while the visitor passes a boundary the old scene
 * thins out and the new one forms (both are drawn, each with its own camera, added together; `gain` below is each one's weight).
 *
 * The first scene is chapters 1 and 2 (the particle scene of V2 and V3): it runs over the first `ELSO_SZAKASZ` of the route as its own 0..1, so every number written for it (the picture forms from
 * 0.55, is complete at 0.97, the camera's flight is over at 0.22) is still true in its own progress. `ATMENET_KOZEP` are the centres of the hand-overs, `ATMENET_FEL` their half width.
 */
export const ELSO_SZAKASZ = 0.4
export const ATMENET_KOZEP: readonly number[] = [0.43, 0.64, 0.82]
export const ATMENET_FEL = 0.035

/**
 * The works station's walk in its own progress (src/vilag/munkaallomas.ts): the camera reaches the first screen at `a` (the station has formed by then) and the last at `b`, a hair before the
 * hand-over into Kapcsolat begins, so at the last work's stop nothing of the next scene is drawn yet. The stops between are evenly spaced.
 */
export const MUNKA_SETA = { a: 0.25, b: 0.74 } as const

/**
 * The share of each step of the walk (from one screen to the next) that the camera rests at either end of it: it stands still at a screen for this share on either side and moves to the next one
 * in the middle of the step (munkaallomas.ts `fokusz`). On a rest the picture is still while the route's place still changes (the camera eases in over the last part of a scroll).
 */
export const MUNKA_PIHENO = 0.25

/**
 * The screen of `db` the walk rests at in the station's own progress `pl` (the camera and every screen stand still: munkaallomas.ts `fokusz` is flat there), or null: the camera is still flying in
 * (before `a`, where the station forms) or on its way between two screens.
 */
export function munkaPihen(pl: number, db: number): number | null {
  if (!Number.isFinite(pl) || pl < MUNKA_SETA.a) return null
  if (db <= 1) return 0
  const u = (db - 1) * korl((pl - MUNKA_SETA.a) / (MUNKA_SETA.b - MUNKA_SETA.a), 0, 1)
  const k0 = Math.min(Math.floor(u), db - 2)
  const t = u - k0
  if (t <= MUNKA_PIHENO) return k0
  if (t >= 1 - MUNKA_PIHENO) return k0 + 1
  return null
}

/** The station's own progress at which the camera rests at screen `k` of `db` (where a click on that screen, and that work's stop on the page, take the route). */
export function munkaPl(k: number, db: number): number {
  return db <= 1 ? MUNKA_SETA.a : MUNKA_SETA.a + ((MUNKA_SETA.b - MUNKA_SETA.a) * korl(Math.round(k), 0, db - 1)) / (db - 1)
}

/**
 * The route. Chapter 1 "Gépadat": the camera opens wide on the trace and flies back along the ribbon. Chapter 2 "Honlap": the same particles settle into the client page's block means.
 * (In the first scene's own progress the picture starts to form at 0.55 and is complete at 0.97; the chapter takes over at 0.9, where M0b switched its readout, so the readout names what is on screen. Its route key sits a hair before the
 * first hand-over begins, so at the key nothing of the next scene is drawn yet.)
 * Chapter 3 "Munkák" is the works station (every work as a screen drawn from its real picture; its key goes to the first work; the home page's stop for it is Bizonyíték), chapter 4 "Bizalom" the small scene of
 * five nodes on a line (bizalom.ts), chapter 5 "Kapcsolat" the address the particles write. Each has a scene of its own (a formation scene, kepzes.ts).
 */
export const FEJEZETEK: readonly Fejezet[] = (() => {
  const k = ATMENET_KOZEP
  const munkaTol = k[0] - ATMENET_FEL
  const munkaIg = k[1] + ATMENET_FEL
  return [
    // the chapter's key rests where the ribbon of the real trace has taken over from the opening picture (jelfutas.ts `JELFUTAS_VEGE`), in the middle of the flight: at 0 the visitor sees the opening picture, which has no scene labels
    { id: 'gepadat', tol: 0, nyugalom: 0.15, jelenet: 'reszecskek' },
    { id: 'honlap', tol: 0.9 * ELSO_SZAKASZ, nyugalom: ELSO_SZAKASZ - 0.01, jelenet: 'reszecskek' },
    { id: 'munkak', tol: k[0], nyugalom: munkaTol + (munkaIg - munkaTol) * MUNKA_SETA.a, jelenet: 'munkak' },
    // Bizalom's key rests a hair before the next hand-over begins (its five nodes are formed by then), so at the key nothing of the address is drawn yet
    { id: 'bizalom', tol: k[1], nyugalom: k[2] - ATMENET_FEL - 0.01, jelenet: 'bizalom' },
    { id: 'kapcsolat', tol: k[2], nyugalom: 1, jelenet: 'kapcsolat' },
  ]
})()

/** A scene's stretch of the route: its own progress `pl` runs 0..1 from `tol` to `ig`. */
export interface Szakasz {
  jelenet: string
  tol: number
  ig: number
}

const SZINTEK = ['reszecskek', 'munkak', 'bizalom', 'kapcsolat'] as const

/** Scene stretches along the route. */
export const SZAKASZOK: readonly Szakasz[] = SZINTEK.map((jelenet, i) => ({
  jelenet,
  tol: i === 0 ? 0 : ATMENET_KOZEP[i - 1] - ATMENET_FEL,
  ig: i === 0 ? ELSO_SZAKASZ : i < ATMENET_KOZEP.length ? ATMENET_KOZEP[i] + ATMENET_FEL : 1,
}))

export interface Utvonal {
  atmenetek: readonly number[]
  fejezetek: readonly Fejezet[]
  szakaszok: readonly Szakasz[]
}

const UTVONAL: Utvonal = { atmenetek: ATMENET_KOZEP, fejezetek: FEJEZETEK, szakaszok: SZAKASZOK }

/** A scene that is on screen at route position `p`: its own progress and its weight (1 inside its chapter, 0 beyond the hand-over). */
export interface LathatoJelenet {
  jelenet: string
  pl: number
  gain: number
}

/** The weight of scene `i` at route position `p`: it comes in over the hand-over before it and goes out over the one after it. */
function szakaszSuly(i: number, p: number, atmenetek: readonly number[]): number {
  const be = i === 0 ? 1 : sm(atmenetek[i - 1] - ATMENET_FEL, atmenetek[i - 1] + ATMENET_FEL, p)
  const ki = i >= atmenetek.length ? 1 : 1 - sm(atmenetek[i] - ATMENET_FEL, atmenetek[i] + ATMENET_FEL, p)
  return be * ki
}

/** The scene's own progress at route position `p` (0 before its stretch begins, 1 after it ends). */
export function jelenetPl(jelenet: string, p: number, u: Utvonal = UTVONAL): number {
  const s = u.szakaszok.find((x) => x.jelenet === jelenet)
  return s ? korl((p - s.tol) / (s.ig - s.tol), 0, 1) : 0
}

/** Every scene with a weight above zero at `p`, with its own progress, in the order they are drawn. At most two overlap, and their weights add up to 1 in a hand-over. */
export function lathatok(p: number, u: Utvonal = UTVONAL): LathatoJelenet[] {
  const ki: LathatoJelenet[] = []
  u.szakaszok.forEach((s, i) => {
    const gain = szakaszSuly(i, p, u.atmenetek)
    if (gain <= 0.003) return
    ki.push({ jelenet: s.jelenet, pl: korl((p - s.tol) / (s.ig - s.tol), 0, 1), gain })
  })
  return ki
}

/**
 * How visible each chapter's caption is at route position `p` (0..1): the first two as they were (the first scene's own progress), the others from the hand-over before them until the one after
 * (a caption starts only once the one before it has gone, so two never print over each other). A short chapter (the works station's first stop comes right after its hand-over) is fully there by its rest position and starts to go only after it.
 */
export function cimLathato(id: FejezetId, p: number, u: Utvonal = UTVONAL): number {
  const pl1 = p / ELSO_SZAKASZ
  switch (id) {
    case 'gepadat':
      return 1 - sm(0.3, 0.55, pl1)
    case 'honlap':
      return sm(0.72, 0.92, pl1) * szakaszSuly(0, p, u.atmenetek)
    default: {
      const i = u.fejezetek.findIndex((f) => f.id === id)
      if (i < 0) return 0
      const be = u.fejezetek[i].tol
      const kov = u.fejezetek[i + 1]
      const nyug = u.fejezetek[i].nyugalom
      const ki = kov ? 1 - sm(Math.max(nyug, kov.tol - 2 * ATMENET_FEL), kov.tol, p) : 1
      return sm(be + 0.5 * ATMENET_FEL, Math.min(be + 3 * ATMENET_FEL, nyug), p) * ki
    }
  }
}

/** The chapter that is on screen at route position `p`: the last one that has taken over. */
export function fejezetAt(p: number, lista: readonly Fejezet[] = FEJEZETEK): Fejezet {
  let ki = lista[0]
  for (const f of lista) if (p >= f.tol) ki = f
  return ki
}

/** Characteristic smoothing time (seconds) of the critically damped camera spring. */
const SIMA_IDO = 0.35

/** The progress along the route: a target the visitor sets and a critically damped spring value the camera follows. */
export class Halado {
  /** Where the visitor wants to be (0..1). */
  cel: number
  /** Where the camera is (0..1): follows `cel` with a critically damped spring, or equals it when the visitor prefers reduced motion. */
  sima: number
  /** Current velocity of `sima` along the route (route units per second) for the SmoothDamp spring. */
  seb = 0

  constructor(kezdet = 0) {
    this.cel = this.sima = korl(kezdet, 0, 1)
  }

  allit(v: number): void {
    this.cel = korl(v, 0, 1)
  }

  /** Jump without easing (a test, the first frame of a reduced-motion world). */
  ugrik(v: number): void {
    this.cel = this.sima = korl(v, 0, 1)
    this.seb = 0
  }

  /** One step of `dt` seconds using a critically damped SmoothDamp spring. `mozdulatlan`: no easing, the camera is where the visitor put it (reduced motion, the calm key). Returns true while the camera is still moving. */
  lep(dt: number, mozdulatlan: boolean): boolean {
    if (mozdulatlan) {
      this.sima = this.cel
      this.seb = 0
    } else {
      const omega = 2 / SIMA_IDO
      const x = omega * dt
      const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
      const valt = this.sima - this.cel
      const tmp = (this.seb + omega * valt) * dt
      this.seb = (this.seb - omega * tmp) * e
      this.sima = this.cel + (valt + tmp) * e
      // Clamp to the route bounds [0, 1]; no target-overshoot clamp so a reversal never stops the camera dead.
      if (this.sima < 0) {
        this.sima = 0
        this.seb = 0
      } else if (this.sima > 1) {
        this.sima = 1
        this.seb = 0
      }
      if (Math.abs(this.cel - this.sima) < 1e-4 && Math.abs(this.seb) < 1e-3) {
        this.sima = this.cel
        this.seb = 0
      }
    }
    return this.sima !== this.cel || this.seb !== 0
  }
}

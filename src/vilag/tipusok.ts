// The types of the world's public face (src/vilag/index.ts) and the pieces the modules pass around.

/** The quality tier: the full world, or the light one (half the particles, a cheaper post stack). Below the light tier there is no tier: the world closes and the page is the twin. */
export type Szint = 'teljes' | 'konnyu'

/** Why the world closed itself or was closed. */
export type BezarOk = 'kulcs' | 'esc' | 'letra' | 'kontextus' | 'hiba' | 'api' | 'mozgas'

/**
 * The CI hook. The page never sets it; the e2e spec and the review build do. It changes only what the world ADMITS or MEASURES, never what it draws.
 * - szoftveres: admit a software renderer (SwiftShader in CI) and a context with a performance caveat. Software frames are void for judging speed or look.
 * - leptek: run the quality ladder even on a software renderer (the gate would otherwise skip it).
 * - ablak: the ladder's window in frames (default 45), so a test can close windows quickly.
 * - koltsegMax: the synchronous GPU cost in ms above which a slow interval is blamed on the GPU (default 14).
 * - koltseg: replaces the measured GPU cost (a number, in ms), so a test can drive the ladder deterministically.
 * - letoltesHatarido: shortens the home page's world download deadline (ms, src/site/vilag-fooldal/hatarido.ts), so a stalled-download test does not wait the full deadline.
 */
export interface Proba {
  szoftveres?: boolean
  leptek?: boolean
  ablak?: number
  koltsegMax?: number
  koltseg?: number
  letoltesHatarido?: number
}

import type { HatasKapcsolo, HatasNev, RetegNev } from './hatasok.ts'
import type { NezetId } from './nezet.ts'
import type { JatekId } from '../site/jatek-esemeny.ts'
export type { NezetId } from './nezet.ts'

export interface Beallitas {
  /** Where the world's root element is added (default: the end of the body). */
  hely?: HTMLElement
  /**
   * The page the world covers, if it runs over one: made `inert` while the world is open (no focus, no assistive-technology tree), because the world's own text twin is the accessible
   * copy of what it shows, and restored when the world closes. The ordinary page, complete as it is, is what the visitor has the moment the world closes.
   */
  lap?: HTMLElement | null
  /** The element that opened the world: it gets the focus back when the world closes. */
  nyito?: HTMLElement | null
  /** Called once each time the world closes, whoever closed it. */
  bezarva?: (ok: BezarOk) => void
  /** Called when the music has failed (it could not be fetched or decoded) and the Hang key has fallen back to off: whoever shows the key shows it off again, not "on" over silence. The next press asks for the file again. */
  hangHiba?: () => void
  /** Show the diagnostic line (renderer, compile time, frame times, ladder steps) and the "Mérés" and "Minőség" keys. Off for visitors; the review build turns it on. */
  diagnosztika?: boolean
  proba?: Proba
  /** Switches and factors of the post-stack passes and the effects, over the defaults (ALAP_HATASOK: all on, factor 1 = as the look says). Not decided; nothing is locked in. */
  hatasok?: Partial<Record<HatasNev, Partial<HatasKapcsolo>>>
  /** The layers (floor grid, mirror, labels, glow), over the defaults (all on). A phone and the light tier start without the mirror and the effects whatever this says about the defaults. */
  retegek?: Partial<Record<RetegNev, boolean>>
  /** Background mode: the world is the fixed backdrop of the page under it, not a dialog. No role, aria-hidden and inert (the page's own HTML is the content), the page is never made inert, no focus moves, no loader screen, no input of its own except the pointer's position; the page moves the camera with `allit` from its own scroll. It closes itself (reason 'mozgas') when the visitor asks for reduced motion. */
  hatter?: boolean
  /**
   * The number of nodes on the Bizalom line (bizalom.ts `bizalomAdat`), 2 or more; left out: one per step of the home page's Bizalom stop. A subpage that draws its own list as the line (the
   * packages page: one node per package and section of its rail) passes its own count; the page lights a node with the same event as a screen of the works station (jatek-esemeny.ts `kijeloltek`).
   */
  csomopontok?: number
  /**
   * Background mode: called after a drawn frame whenever the screen boxes of the objects the page's labels name have changed (the label layer, src/vilag/cimkek.ts): each object with the page stop
   * its label belongs to, its box and the point the label's leader line ends at, in CSS px of the viewport. An empty list: none of them is on screen (the page then lays its panels out as before).
   */
  targyak?: (lista: readonly TargyHely[]) => void
}

/** An object of the scene a page label names (src/site/vilag-fooldal/): the stop id, its screen box and its anchor, CSS px of the viewport. */
export interface TargyHely {
  id: string
  doboz: { x0: number; y0: number; x1: number; y1: number }
  horgony: { x: number; y: number } | null
  /** The object's whole screen box where `doboz` is only its part inside the free area (Honlap, Kapcsolat); left out where `doboz` is the whole object or, for the Bemutatók stop, the free area itself. A test aid: the e2e spec checks that the world frames the object inside the free area. */
  teljes?: { x0: number; y0: number; x1: number; y1: number }
  /** The parts of the object a page marker can stand on, each with its own box and anchor (the works station: one per screen, in the station's order). Left out where the object has no parts. */
  reszek?: readonly TargyReszlet[]
}

/** One part of an object (a screen of the works station): its place in the station's order, the work's own id, its screen box, the point a marker's stem ends at, and whether the camera is at it. */
export interface TargyReszlet {
  i: number
  id: string
  doboz: { x0: number; y0: number; x1: number; y1: number }
  horgony: { x: number; y: number } | null
  fokusz: boolean
}

export interface Allapot {
  /** uj: made; keszul: preparing; kesz: prepared, closed; nyitva: showing; hiba: failed for good (the page is the twin). */
  fazis: 'uj' | 'keszul' | 'kesz' | 'nyitva' | 'hiba'
  hiba: string | null
  lepesek: { kesz: number; osszes: number; nevek: readonly string[] }
  renderer: string
  szint: Szint
  skala: number
  p: number
  fejezet: string
  kepkockak: number
  fordit: number | null
  median: number | null
  ort: number | null
  p95: number | null
  gpu: number | null
  kap: boolean
  rogzitve: boolean
  ablak: number
  megjegyzesek: readonly string[]
  hang: boolean
  nyugodt: boolean
  nyitott: boolean
  hatasok: Readonly<Record<HatasNev, HatasKapcsolo>>
  retegek: Readonly<Record<RetegNev, boolean>>
  /** The look that weighs most at the camera's place (or the pinned one), and the pinned look if the review build pinned one. */
  nezet: NezetId
  nezetRogzitett: NezetId | null
  /** The scenes drawn in the last frame with their weights: one inside a chapter, two while a scene hands over to the next. */
  jelenetek: readonly { id: string; suly: number }[]
  /** The opening's picture (jelfutas.ts): its weight in the last frame (1 at the top of the page, 0 once the first scene's ribbon has taken over; 0 too where its programs did not build) and how strongly the probe lights it. */
  jelfutas: { suly: number; szonda: number }
  /** The colours the scenes draw with now, as linear light (the token colours --jel and --papir, eased to the new ones for about half a second after a palette change): a test aid. */
  szinek: { toll: readonly [number, number, number]; hatter: readonly [number, number, number]; papir: readonly [number, number, number]; suly: number }
  /** The particles the scene draws now. */
  db: number
  /** The size the canvas really has, in device pixels. */
  vaszon: { w: number; h: number }
  /** The chapter games: the game that changed last and its chosen item, null when nothing is chosen; burst is the Honlap particle burst's strength (1 at a hit, fading to 0; 0 while the world is still); replay is the Kapcsolat replay's progress (0 when none runs, also while the world is still); cim is the drawn address' screen box in CSS px of the viewport while the Kapcsolat scene is on screen, else null (a test aid: the e2e helper `cimPont` reads it). */
  jatek: {
    id: JatekId | null
    i: number | null
    burst: number
    replay: number
    cim: { x0: number; y0: number; x1: number; y1: number } | null
  }
  /** The object boxes the page's label layer got last (Beallitas.targyak), CSS px of the viewport; empty while none is on screen. A test aid: the e2e spec checks that a label never covers its object. */
  targyak: readonly TargyHely[]
  /** The works station's screens the page points at (indices; null: none) and the eased brightness factor of each screen (1: full light). A test aid: the e2e spec checks that pointing at a marker dims the others. */
  munkak: { emel: readonly number[] | null; suly: readonly number[] }
  /** The part of the screen the scenes are drawn into right now (the camera director, `Vilag.keret`, eased), CSS px of the viewport; null: the whole canvas. */
  keret: { x0: number; y0: number; x1: number; y1: number } | null
}

export interface Vilag {
  /** Stage two: the GL context, the parallel shader compile, the textures. Idempotent. Rejects with the reason when the gate refuses; the page then stays as it is. */
  elokeszit(): Promise<void>
  /** Shows the world. If it is not prepared yet the loader scene counts the real stages until it is. Rejects when preparing failed. */
  megnyit(): Promise<void>
  /** Hides the world and gives the focus back; the prepared state stays, so opening again is instant. */
  bezar(ok?: BezarOk): void
  /** Closes and frees everything (GL resources, audio, the root element). */
  megsemmisit(): void
  /** Moves the camera to a place on the route (0 to 1); the smoothing still applies unless `azonnal` is set or the visitor prefers reduced motion. */
  allit(p: number, azonnal?: boolean): void
  /** The still world (the calm key; a pause in the sense of WCAG 2.2.2): no drift, no easing, no pointer response. Takes effect on the next frame. */
  nyugodt(be: boolean): void
  /** Switches the sound on or off; resolves with whether it is on (the browser may refuse to start audio). */
  hang(be: boolean): Promise<boolean>
  /** Switches a post-stack pass or an effect on or off and, if given, sets its factor on the look's own strength; takes effect on the next frame. */
  hatas(nev: HatasNev, be: boolean, ero?: number): void
  /** Switches a layer (floor grid, mirror, labels, glow) on or off; takes effect on the next frame. */
  reteg(nev: RetegNev, be: boolean): void
  /** Pins a look for every place on the route (the review build's keys), or `null` to let the route's keyframes choose. The light tier always takes Mérőműszer. */
  nezet(id: NezetId | null): void
  /** Draws the loader scene at a fixed progress (0 to 1 of the run) instead of the world, or `null` to let the world be drawn again. A test and the review build use it to look at the loader without waiting for one. */
  toltesKep(arany: number | null): void
  /**
   * Background mode, the camera director: the free part of the screen beside the page's label (CSS px of the viewport; src/vilag/cimkek.ts `szabadTer`), or null for the whole canvas. The scenes
   * are drawn for that area and their pictures placed in it (eased, at once while the world is still); the picture still runs on behind the label, only its object moves out from under it.
   * `mod.azonnal`: the frame takes the area on the next frame without easing (a page that moves the area with its own scroll, so the picture does not trail the page). `mod.kilog`: the area may run
   * past the canvas edges, even wholly off the screen, and is kept as it is instead of being cut to the canvas, so the picture keeps its size and only its part on screen shows (the subpages' head
   * frames the line under its rail, whose framing box runs below a short screen; a window of the page scrolled away keeps its picture). An area under a tenth of the canvas still means the whole canvas.
   */
  keret(d: { x0: number; y0: number; x1: number; y1: number } | null, mod?: { azonnal?: boolean; kilog?: boolean }): void
  /**
   * The page's palette or theme changed: reads the token colours again (--jel, --jel-forro, --papir, --tinta-halk of the world's root) and eases the scenes to them in about
   * half a second (at once under reduced motion, and with `azonnal`: the theme's circle reveal shows the new picture as it grows). Cheap and safe to call at any time, also before the world is prepared.
   */
  szinFrissit(azonnal?: boolean): void
  /** A copy of the current state (the CI reads it; nothing is global). */
  allapot(): Allapot
  /** The "Mérés" key: the median synchronous GPU cost of one frame for eight fixed configurations, as printed lines. A few seconds; the review build calls it, the visitor never does. */
  merj(n?: number): Promise<string[]>
}

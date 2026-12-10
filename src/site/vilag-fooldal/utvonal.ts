// Pure scroll-to-route math for the world home page: turns the measured stop positions and scroll offset into anchor y values,
// the camera's normalized route position (0..1), and the current stop id. Kept free of DOM globals so it runs directly in Node tests.
import { ALLOMAS_MUNKAK } from '../../content/munkak.ts'
import { ATMENET_FEL, ATMENET_KOZEP, FEJEZETEK, SZAKASZOK, munkaPihen, munkaPl, type FejezetId } from '../../vilag/idovonal.ts'

/**
 * The six stops of the route in reading order (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03). `bemutatok` is the first scene's ribbon (the chapter `gepadat`), `honlap` its block mosaic (the stop
 * is named Eset; its id stays `honlap`, like the chapter's and the game's), `bizonyitek` the works station's wall of screens (one stop for the five), `bizalom` the small scene of five nodes, `kapcsolat` the address.
 */
const MINDEN_MEGALLO = ['nyitas', 'bemutatok', 'honlap', 'bizonyitek', 'bizalom', 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

/** The home page's stops (scripts/vilag-panelek.test.mjs keeps this list equal to src/content/panelek.ts `MEGALLOK`). */
export const MEGALLOK: readonly MegalloId[] = MINDEN_MEGALLO

/** A chapter's rest position on the route. */
const nyugalom = (id: FejezetId): number => FEJEZETEK.find((f) => f.id === id)!.nyugalom

/** The works station's stretch of the route. */
const MUNKA_SZAKASZ = SZAKASZOK.find((s) => s.jelenet === 'munkak')!

/** Route position where the station's camera rests at screen `k` of the station's `ALLOMAS_MUNKAK.length` (idovonal.ts `munkaPl`). */
export function munkaHely(k: number): number {
  return MUNKA_SZAKASZ.tol + (MUNKA_SZAKASZ.ig - MUNKA_SZAKASZ.tol) * munkaPl(k, ALLOMAS_MUNKAK.length)
}

/** The Bizonyíték stop rests at the middle screen of the wall: the label stands beside the wall with screens on both sides, and the camera walks on to the last screen as the visitor goes toward Bizalom. */
const BIZONYITEK_KEPERNYO = Math.floor((ALLOMAS_MUNKAK.length - 1) / 2)

/** Where on the world's route (0..1) each stop puts the camera. */
export const MEGALLO_P: Readonly<Record<MegalloId, number>> = {
  nyitas: 0,
  bemutatok: nyugalom('gepadat'),
  honlap: nyugalom('honlap'),
  bizonyitek: munkaHely(BIZONYITEK_KEPERNYO),
  bizalom: nyugalom('bizalom'),
  kapcsolat: 1,
}

export interface MegalloMeret {
  id: MegalloId
  teteje: number
  magassag: number
}

export interface Horgony {
  id: MegalloId
  y: number
  p: number
}

/**
 * The scroll offset of each stop's anchor (where the camera rests at the stop). A stop no taller than the free screen is centred in it (the pinned-label layout: a stop is a tall stretch with a sticky panel);
 * with `felulrol` (the touch layout, whose stop is a window onto the world above its card: fooldal/vilag-elrendezes.css `vf-folyam`) every stop is anchored at its top, under the control bar, whatever its height,
 * so the window stands on screen exactly where the card's top edge is meant to be.
 */
export function horgonyok(m: readonly MegalloMeret[], nezet: number, max: number, fent = 0, felulrol = false): Horgony[] {
  if (m.length === 0) return []
  const celMax = Math.max(0, max)
  const felso = Math.max(0, fent)
  const szabad = Math.max(0, nezet - felso)
  const ki: Horgony[] = []
  for (let i = 0; i < m.length; i++) {
    const elem = m[i]!
    const nyers =
      !felulrol && elem.magassag <= szabad
        ? elem.teteje + elem.magassag / 2 - (felso + szabad / 2)
        : elem.teteje - felso
    let y = Math.min(celMax, Math.max(0, nyers))
    if (i === 0) y = 0
    if (i > 0) {
      const elozo = ki[i - 1]!.y
      if (y <= elozo) y = Math.min(celMax, elozo + 1)
    }
    ki.push({ id: elem.id, y, p: MEGALLO_P[elem.id] })
  }
  return ki
}

export function utvonalHely(y: number, h: readonly Horgony[]): number {
  if (h.length === 0) return 0
  if (y < h[0]!.y) return h[0]!.p
  const utolso = h[h.length - 1]!
  if (y >= utolso.y) return utolso.p
  let i = 0
  while (i + 1 < h.length && h[i + 1]!.y <= y) i++
  const a = h[i]!
  const b = h[i + 1]!
  if (b.y <= a.y) return b.p
  return a.p + ((y - a.y) / (b.y - a.y)) * (b.p - a.p)
}

/**
 * The scroll offset that puts the route at `p`: the inverse of `utvonalHely` between the first and the last anchor (before the first: the first; past the last: the last; a `p` two anchors share:
 * the first of them). The page keeps the visitor where they were on the route when a resize moves the anchors under an unchanged scroll offset.
 */
export function utvonalY(p: number, h: readonly Horgony[]): number {
  if (h.length === 0) return 0
  if (p <= h[0]!.p) return h[0]!.y
  const utolso = h[h.length - 1]!
  if (p >= utolso.p) return utolso.y
  let i = 0
  while (i + 1 < h.length && h[i + 1]!.p <= p) i++
  const a = h[i]!
  const b = h[i + 1]!
  if (b.p <= a.p) return a.y
  return a.y + ((p - a.p) / (b.p - a.p)) * (b.y - a.y)
}

export function aktualisMegallo(y: number, h: readonly Horgony[]): MegalloId {
  if (h.length === 0) return 'nyitas'
  let legjobb = h[0]!
  let legjobbTav = Math.abs(y - legjobb.y)
  for (let i = 1; i < h.length; i++) {
    const most = h[i]!
    const tav = Math.abs(y - most.y)
    if (tav < legjobbTav || most.y === legjobb.y) {
      legjobb = most
      legjobbTav = tav
    }
  }
  return legjobb.id
}

/**
 * How near the camera has to be to a stop for the stop's markers to show (jelolok-lap.ts), as a share of the way to the neighbouring stop on that side: they come at `be` and go again only past `ki`,
 * so a camera resting at the edge never makes them blink. The stop itself changes half way between two anchors (`aktualisMegallo`), where the camera is still on its way: at Bizonyíték the works
 * station is still forming and the screens of the open area are off the picture, so its markers stood at the picture's edge, over the wall the visitor had not reached (owner 2026-12-09: "elő se
 * kellene még jönnie"). A share of the way is the same share of the scroll between the two anchors, at any window size: at 1280 x 800, 0.15 is about 215 px, two turns of a mouse wheel.
 */
export const ERKEZES = { be: 0.15, ki: 0.2 } as const

/**
 * When the camera counts as resting for the markers (jelolok-lap.ts): the world has handed over no moved box for `kepkocka` frames of the page and `ms` milliseconds. The markers are placed once per
 * rest and stay where they are until the camera moves again (owner 2026-12-09: "a munkák részen a zászlók bugosak még mindig, össze vissza jelennek meg"); between two rests they are out of sight.
 * Both a count and a time: a software-rendered world can take 0.2 s for one frame, and the page's frames run on beside it, so three frames alone could fall inside one of the world's; the time is
 * at least twice the world's own frame time as the layer measures it (90 ms on a GPU at 60 fps, 0.4 s in a software-rendered test). `cel`: the scroll (the camera's target) has stood still this long,
 * so a visitor who scrolls on tick by tick across a works screen does not get markers that go again at the next tick. 180 ms before (owner 2026-12-10: "nagyon késve jelennek meg a zászlók").
 */
export const NYUGALOM = { kepkocka: 3, ms: 90, cel: 250 } as const

/** Where the hand-over from the works station into Menetrend begins: from there the next scene comes into the picture. */
const MUNKA_KIFELE = ATMENET_KOZEP[1]! - ATMENET_FEL

/**
 * The screen of the works station the camera rests at, at route position `p` (idovonal.ts `munkaPihen`): there the picture stands still while `p` still eases toward the scroll's place, for up to
 * a quarter of the way between two screens (about 110 px of scroll at 1920 x 1037). Null: the station is still forming, the camera is between two screens, or the hand-over to Menetrend has begun.
 */
export function munkaPihenoHely(p: number): number | null {
  if (!Number.isFinite(p) || p >= MUNKA_KIFELE) return null
  return munkaPihen((p - MUNKA_SZAKASZ.tol) / (MUNKA_SZAKASZ.ig - MUNKA_SZAKASZ.tol), ALLOMAS_MUNKAK.length)
}

/** How far past the works walk's ends (route share) a camera that was on it still counts as on it, so a camera resting at an end never makes the markers blink. */
const SETA_KI = 0.004

/**
 * Whether the camera at route position `p` is on the works station's walk: from the first screen's rest (the station has formed) until the hand-over into Menetrend begins. The walk rests at every
 * screen, and every rest gets the markers of the screens in the picture (owner 2026-12-10, "elsőnél nincs is semmi hozzárendelve": at the first screen's rest, before, the markers waited for the
 * middle screen). `eddig`: it was on it a moment ago (the ends reach `SETA_KI` further).
 */
export function munkaSetan(p: number, eddig = false): boolean {
  if (!Number.isFinite(p)) return false
  const ki = eddig ? SETA_KI : 0
  return p >= munkaHely(0) - ki - 1e-9 && p < MUNKA_KIFELE + ki
}

/**
 * Whether the camera at route position `p` (the world's eased camera, not the scroll's target: the camera trails a fast scroll and a jump by up to a second) is at stop `id`: within `ERKEZES` of
 * the way to the previous stop before it, of the way to the next one after it. `eddig`: it was there a moment ago (the wider `ki` applies). A stop with no neighbour on a side has no room on that side.
 */
export function megerkezett(id: MegalloId, p: number, h: readonly Horgony[], eddig = false): boolean {
  const i = h.findIndex((x) => x.id === id)
  if (i < 0 || !Number.isFinite(p)) return false
  const sajat = h[i]!.p
  const ar = eddig ? ERKEZES.ki : ERKEZES.be
  const szomszed = p < sajat ? (h[i - 1]?.p ?? sajat) : (h[i + 1]?.p ?? sajat)
  return Math.abs(p - sajat) <= ar * Math.abs(szomszed - sajat) + 1e-9
}

/**
 * Whether the lit markers of the open area whose screens are out of the picture may wait at its edge: near stop `id` by the arrival share (`ERKEZES.be`, not the wider leaving one), and on the works
 * walk only while the camera does not rest at another screen. CI 2026-12-10: the leaving share reached into the rest of the screen before the stop's, where an edge tag lay on that screen's own lit tag.
 */
export function szeleVarhat(id: MegalloId, p: number, h: readonly Horgony[]): boolean {
  if (!megerkezett(id, p, h)) return false
  if (id !== 'bizonyitek') return true
  const k = munkaPihenoHely(p)
  return k === null || k === BIZONYITEK_KEPERNYO
}

/**
 * The stop the page is at in the touch layout (felulrol anchors): the last stop whose anchor is at or before the scroll offset plus `elore`. Between two anchors the screen shows the end of one stop's
 * card and then the next stop's window; the stop changes when the card's bottom edge (the next section's top) passes the middle of the screen: `elore` = half the screen minus the control bar.
 * The nearest-anchor rule of `aktualisMegallo` would keep naming the next stop while the visitor is still reading the last lines of a long card, or the one before while the next window is up.
 */
export function aktualisMegalloFolyam(y: number, h: readonly Horgony[], elore: number): MegalloId {
  if (h.length === 0) return 'nyitas'
  let ki = h[0]!
  for (const a of h) if (a.y <= y + Math.max(0, elore)) ki = a
  return ki.id
}

/**
 * The scroll offset at which the opening's words are gone (fully faded): before they reach the control bar (`szovegTeteje`: the document y of the top of the opening's text block, `fent`: the bar's
 * bottom edge), and before the next stop's label is pinned in the same corner (half way to the second anchor, where `aktualisMegallo` changes the stop): they are gone a quarter of the way earlier than either, because the opening's
 * picture (the pulse) sweeps through the same place as the camera moves on, and half-faded words over it are hard to read. The words are real page text that scrolls up over the world's picture: without
 * this they stood under the bar's name and keys, and under the docked label that comes in at the next stop. At least 48 px, so a window with no room still has a fade.
 */
export function nyitoVeg(szovegTeteje: number, fent: number, h: readonly Horgony[]): number {
  const fel = h.length > 1 ? (h[0]!.y + h[1]!.y) / 2 : Infinity
  return Math.max(48, 0.75 * Math.min(szovegTeteje - fent - 4, fel))
}

/** How much of the opening's words shows at scroll offset `y` (1: all, 0: gone): whole for the first 8 % of the way to `veg`, then a straight fade. */
export function nyitoLathato(y: number, veg: number): number {
  if (!(veg > 0)) return 1
  const t = Math.min(1, Math.max(0, y / veg))
  return Math.min(1, Math.max(0, (1 - t) / 0.92))
}

// Pure scroll-to-route math for the world home page: turns the measured stop positions and scroll offset into anchor y values,
// the camera's normalized route position (0..1), and the current stop id. Kept free of DOM globals so it runs directly in Node tests.
import { ALLOMAS_MUNKAK } from '../../content/munkak.ts'
import { FEJEZETEK, SZAKASZOK, munkaPl, type FejezetId } from '../../vilag/idovonal.ts'

/** The works station's stops, one per work in the station's order (src/content/munkak.ts `ALLOMAS_MUNKAK`). */
export const MUNKA_MEGALLOK = ALLOMAS_MUNKAK.map((id) => `munka-${id}` as const)
export type MunkaMegalloId = (typeof MUNKA_MEGALLOK)[number]
/**
 * The stops of the route in reading order (Látványpékség v1, owner decision 2026-12-03: Évek, Pályázat and the Partnerek name list left the route). `bemutatok` is the first scene's ribbon (the chapter
 * `gepadat`), `honlap` its block mosaic, the works are the works station's screens, `kapcsolat` the address.
 */
const MINDEN_MEGALLO = ['nyitas', 'bemutatok', 'honlap', ...MUNKA_MEGALLOK, 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

/** The home page's stops (scripts/vilag-panelek.test.mjs keeps this list equal to src/content/panelek.ts `MEGALLOK`). */
export const MEGALLOK: readonly MegalloId[] = MINDEN_MEGALLO

/** A chapter's rest position on the route. */
const nyugalom = (id: FejezetId): number => FEJEZETEK.find((f) => f.id === id)!.nyugalom

/** The works station's stretch of the route. */
const MUNKA_SZAKASZ = SZAKASZOK.find((s) => s.jelenet === 'munkak')!

/** Route position of a work's stop: where the station's camera rests at that work's screen (idovonal.ts `munkaPl`). */
export function munkaHely(k: number): number {
  return MUNKA_SZAKASZ.tol + (MUNKA_SZAKASZ.ig - MUNKA_SZAKASZ.tol) * munkaPl(k, MUNKA_MEGALLOK.length)
}

/** Where on the world's route (0..1) each stop puts the camera. */
export const MEGALLO_P: Readonly<Record<MegalloId, number>> = {
  nyitas: 0,
  bemutatok: nyugalom('gepadat'),
  honlap: nyugalom('honlap'),
  ...(Object.fromEntries(MUNKA_MEGALLOK.map((id, k) => [id, munkaHely(k)])) as Record<MunkaMegalloId, number>),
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

export function horgonyok(m: readonly MegalloMeret[], nezet: number, max: number, fent = 0): Horgony[] {
  if (m.length === 0) return []
  const celMax = Math.max(0, max)
  const felso = Math.max(0, fent)
  const szabad = Math.max(0, nezet - felso)
  const ki: Horgony[] = []
  for (let i = 0; i < m.length; i++) {
    const elem = m[i]!
    const nyers =
      elem.magassag <= szabad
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

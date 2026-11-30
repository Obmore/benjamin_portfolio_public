// Pure scroll-to-route math for the world home page: turns the measured stop positions and scroll offset into anchor y values,
// the camera's normalized route position (0..1), and the current stop id. Kept free of DOM globals so it runs directly in Node tests.
import { PALYAZAT_BE } from '../../content/kapcsolok.ts'
import { ATMENET_FEL, atmenetLista, fejezetLista, type FejezetId } from '../../vilag/idovonal.ts'

const MINDEN_MEGALLO = ['nyitas', 'gepadat', 'honlap', 'evek', 'palyazat', 'partnerek', 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

/** The home page's stops for the given Pályázat build switch (the same rule as src/content/panelek.ts `megallokLista`; scripts/vilag-panelek.test.mjs keeps the two lists equal). */
export function megallokLista(palyazat: boolean): readonly MegalloId[] {
  return palyazat ? MINDEN_MEGALLO : MINDEN_MEGALLO.filter((id) => id !== 'palyazat')
}

export const MEGALLOK: readonly MegalloId[] = megallokLista(PALYAZAT_BE)

// A chapter's rest position on the full route; the chapters before Pályázat keep every number in a build without it, so this one list serves both builds.
const nyugalom = (id: FejezetId): number => fejezetLista(true).find((f) => f.id === id)!.nyugalom
const kapcsolatAtmenetKezdet = (palyazat: boolean): number => atmenetLista(palyazat).at(-1)! - ATMENET_FEL
const PARTNEREK_RES = kapcsolatAtmenetKezdet(true) - 0.8

/** Route position of `partnerek`: the full build keeps the literal 0.8 because the computed value is 0.7999999999999999; without Pályázat it sits the same gap before Kapcsolat's hand-over start. */
export function partnerekHely(palyazat: boolean): number {
  return palyazat ? 0.8 : kapcsolatAtmenetKezdet(false) - PARTNEREK_RES
}

/** Where on the world's route (0..1) each stop puts the camera. */
export const MEGALLO_P: Readonly<Record<MegalloId, number>> = {
  nyitas: 0,
  gepadat: 0.15,
  honlap: nyugalom('honlap'),
  evek: nyugalom('evek'),
  palyazat: nyugalom('palyazat'),
  partnerek: partnerekHely(PALYAZAT_BE),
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

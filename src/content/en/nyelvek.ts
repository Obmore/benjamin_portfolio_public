import type { Nyelv } from '../nyelv.ts'
import { ANGOL_ELES, type AngolOldalId } from '../beallitasok.ts'
import { OLDALAK as HU, STATIKUS_OLDALAK as HU_STATIKUS } from '../oldalak.ts'
import { OLDALAK as EN, STATIKUS_OLDALAK as EN_STATIKUS } from './oldalak.ts'

// The two languages side by side: which Hungarian page is which English page. This module lives in the twin tree on purpose: imports made from src/content/en/ are never swapped, so `../oldalak` here is
// the Hungarian registry and `./oldalak` the English one in both builds. The language switch, the hreflang links and the sitemap read it.

export interface Par {
  id: AngolOldalId
  hu: string
  en: string
}

export const PAROK: readonly Par[] = [
  ...HU.map((o) => ({ id: o.id, hu: o.utvonal, en: EN.find((e) => e.id === o.id)!.utvonal })),
  { id: 'imprint', hu: HU_STATIKUS.find((o) => o.utvonal === '/impresszum/')!.utvonal, en: EN_STATIKUS[0].utvonal },
]

/**
 * The three words of the header's links in Hungarian, for the live build while an English page is not approved yet: the link then leads to the Hungarian page and carries the Hungarian word with lang="hu"
 * (src/site/utvonal.ts, `cel`; the English imprint's header always did this). They reach an English script only in that state: the live build replaces the condition by a constant and drops them otherwise.
 */
export const MAGYAR_NAV = { munkak: 'Munkák', csomagok: 'Csomagok', kapcsolat: 'Kapcsolat' } as const

/**
 * Whether the English page is part of the build: a preview build has all of them, the live build only the pages the owner has approved (src/content/beallitasok.ts, ANGOL_ELES). `kapu` is that list;
 * the tests pass their own, so the unapproved path stays covered after the owner has approved every page.
 */
export const angolElo = (id: AngolOldalId, eles: boolean, kapu: Readonly<Record<AngolOldalId, boolean>> = ANGOL_ELES): boolean => !eles || kapu[id]

/**
 * Where the visitor goes to read the page at `utvonal` (a page in the language `nyelv`) in the other language, or null when there is nowhere to go in this build.
 * `azonos` is false for a page that has no counterpart (the terms, the privacy notice): the link leads to the other language's home page then.
 */
export function masikNyelv(utvonal: string, nyelv: Nyelv, eles: boolean, kapu: Readonly<Record<AngolOldalId, boolean>> = ANGOL_ELES): { href: string; azonos: boolean } | null {
  const masik: Nyelv = nyelv === 'hu' ? 'en' : 'hu'
  const par = PAROK.find((p) => p[nyelv] === utvonal)
  const cel = par ?? PAROK.find((p) => p.id === 'fooldal')!
  if (masik === 'en' && !angolElo(cel.id, eles, kapu)) return null
  return { href: cel[masik], azonos: par !== undefined }
}

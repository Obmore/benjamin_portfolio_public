import type { AngolOldalId } from '../beallitasok.ts'
import type { Oldal as HuOldal, OldalId as HuOldalId } from '../oldalak.ts'

export { oldalElo } from '../oldalak.ts'

/** The ids of the pages that exist in English: the Hungarian ids minus the Hungarian-only pages (the CRA pre-screening has no English twin). */
export type OldalId = Extract<HuOldalId, AngolOldalId>
export interface Oldal extends Omit<HuOldal, 'id'> {
  id: OldalId
}

// The English pages (the Hungarian registry is src/content/oldalak.ts). Paths and templates mirror the Hungarian ones under /en/; the ids are the same, so every `utvonal(id)` lookup
// answers in the language of the build.
export const OLDALAK: readonly Oldal[] = [
  { id: 'fooldal', utvonal: '/en/', sablon: 'en/index.html' },
  { id: 'munkaim', utvonal: '/en/works/', sablon: 'en/works/index.html' },
  { id: 'csomagok', utvonal: '/en/packages/', sablon: 'en/packages/index.html' },
]

/** The English imprint: a hand-written page (en/imprint/index.html) of the English pass; it and the Hungarian /impresszum/ point at each other. */
export const STATIKUS_OLDALAK = [
  { utvonal: '/en/imprint/', sablon: 'en/imprint/index.html', hreflang: { hu: '/impresszum/', en: '/en/imprint/' } },
] as const

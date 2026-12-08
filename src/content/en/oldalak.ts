import type { Oldal } from '../oldalak'

export type { Oldal, OldalId } from '../oldalak'

// The English pages (the Hungarian registry is src/content/oldalak.ts). Paths and templates mirror the Hungarian ones under /en/; the ids are the same, so every `utvonal(id)` lookup
// answers in the language of the build.
export const OLDALAK: readonly Oldal[] = [
  { id: 'fooldal', utvonal: '/en/', sablon: 'en/index.html' },
  { id: 'munkaim', utvonal: '/en/works/', sablon: 'en/works/index.html' },
  { id: 'csomagok', utvonal: '/en/packages/', sablon: 'en/packages/index.html' },
]

export const STATIKUS_OLDALAK = [] as const

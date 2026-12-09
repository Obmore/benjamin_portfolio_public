// Az oldalak nyilvántartása. A vite.config.ts is betölti: ne használjon aliasokat és import.meta.env-et.

import { CRA_ELOZURES_ELES } from './beallitasok.ts'

export type OldalId = 'fooldal' | 'munkaim' | 'csomagok' | 'craElozures'

export interface Oldal {
  id: OldalId
  /** Az oldal útvonala, perjellel a végén. */
  utvonal: string
  /** A sablon a repó gyökeréhez képest. */
  sablon: string
  /** `false`: az éles build (ELES_BUILD=1) az oldalt nem építi, nem linkeli és nem sorolja fel a sitemapban (a kapcsoló: src/content/beallitasok.ts); az előnézeti build tartalmazza. Ha hiányzik, az oldal mindig él. */
  eles?: boolean
}

export const OLDALAK: readonly Oldal[] = [
  { id: 'fooldal', utvonal: '/', sablon: 'index.html' },
  // Munkák és évek (Benjámin jóváhagyott iránya, 2026-11-05; a /tapasztalat/ ebbe olvadt „Évek” szakaszként, PR 7): a főmenü „Munkák” linkje, a régi /tapasztalat/ és /cv/ címe átirányítás (src/content/atiranyitasok.ts). A négy régi ajánlatoldal (termékleírás, gépkönyv, lapszabászat, bemutatkozó oldal) a /megrendeles/ egy-egy paneljébe olvadt.
  { id: 'munkaim', utvonal: '/munkaim/', sablon: 'munkaim/index.html' },
  // A csomagok és árak oldala (főmenü): a régi, kézzel írt /megrendeles/ helyett React-oldal az új oldalkeretben (Benjámin döntése, 2026-11-05).
  { id: 'csomagok', utvonal: '/megrendeles/', sablon: 'megrendeles/index.html' },
  // CRA-előszűrés: csak magyarul (nincs angol iker), és az éles kapu (CRA_ELOZURES_ELES) dönti el, hogy az éles build tartalmazza-e.
  { id: 'craElozures', utvonal: '/cra-elozures/', sablon: 'cra-elozures/index.html', eles: CRA_ELOZURES_ELES },
]

/** Része-e az oldal ennek a buildnek: az előnézeti build mindegyiket tartalmazza, az éles csak azokat, amelyeknek nincs `eles: false` kapuja. */
export const oldalElo = (oldal: Oldal, eles: boolean): boolean => !eles || oldal.eles !== false

/** Statikus, nem React-oldalak, amelyek az élesbe és a sitemapbe is kerülnek. Az angol impresszum az angol menet oldala: src/content/en/oldalak.ts. */
export const STATIKUS_OLDALAK = [
  { utvonal: '/adatkezeles/', sablon: 'adatkezeles/index.html' },
  { utvonal: '/impresszum/', sablon: 'impresszum/index.html', hreflang: { hu: '/impresszum/', en: '/en/imprint/' } },
  { utvonal: '/aszf/', sablon: 'aszf/index.html' },
] as const

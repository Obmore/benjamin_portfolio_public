// Az oldalak nyilvántartása. A vite.config.ts is betölti: ne használjon aliasokat és import.meta.env-et.

import { CRA_ELOZURES_ELES } from './beallitasok.ts'

export type OldalId = 'fooldal' | 'weboldal' | 'mernoki' | 'kapcsolat' | 'craElozures'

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
  // Az új oldal két része és a kapcsolat (Benjámin döntése, 2026-12-14, „B · Műhelyasztal”, DESIGN.md; a harmadik rész, az „Egyedi rendszer”, 2026-12-15-én kikerült, a címe átirányítás): valódi útvonalak, # nélkül. A régi /munkaim/ és /megrendeles/ címe átirányítás
  // (src/content/atiranyitasok.ts): a munkák a részek oldalára, a csomagok a weboldal és a mérnöki részre kerültek.
  { id: 'weboldal', utvonal: '/weboldal/', sablon: 'weboldal/index.html' },
  { id: 'mernoki', utvonal: '/mernoki/', sablon: 'mernoki/index.html' },
  { id: 'kapcsolat', utvonal: '/kapcsolat/', sablon: 'kapcsolat/index.html' },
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
  // For consumers who buy a downloadable product on an online marketplace; Hungarian only (no English twin).
  { utvonal: '/vasarloi-tajekoztato/', sablon: 'vasarloi-tajekoztato/index.html' },
] as const

/** A public/demos/ azon oldalai, amelyeken nincs noindex (kereshető ajánlat, nem bemutató): a build ezeket is felveszi a sitemapba. A check:site mindkét irányban ellenőrzi. */
export const KERESHETO_DEMOK: readonly string[] = ['/demos/open-dental/']

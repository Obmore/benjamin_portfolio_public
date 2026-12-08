import { OLDALAK as HU_OLDALAK, STATIKUS_OLDALAK as HU_STATIKUS } from '../src/content/oldalak'
import { OLDALAK as EN_OLDALAK, STATIKUS_OLDALAK as EN_STATIKUS } from '../src/content/en/oldalak'

// Page lists for the e2e specs, derived from the page registries (Hungarian and English) so that a new page needs no test-list edit.
// Same rules as the build (vite.config.ts): every registry page is built (the e2e runs on the preview build, which has every English page too); the sitemap leaves out `sitemap: false`.
const noSitemap = (o: object) => 'sitemap' in o && o.sitemap === false
const OLDALAK = [...HU_OLDALAK, ...EN_OLDALAK]
const STATIKUS_OLDALAK = [...HU_STATIKUS, ...EN_STATIKUS]

/** React pages as URL paths, both languages. */
export const REGISTRY_PATHS: string[] = OLDALAK.map(o => o.utvonal)
/** The Hungarian and the English React pages apart. */
export const HU_PATHS: string[] = HU_OLDALAK.map(o => o.utvonal)
export const EN_PATHS: string[] = EN_OLDALAK.map(o => o.utvonal)
/** Hand-written HTML pages, both languages. */
export const STATIC_PAGES: string[] = STATIKUS_OLDALAK.map(o => o.utvonal)
/** Every built page. */
export const ALL_PATHS: string[] = [...REGISTRY_PATHS, ...STATIC_PAGES]
/** Indexable pages: the ones the sitemap lists. */
export const LIVE_PATHS: string[] = [
  ...OLDALAK.map(o => o.utvonal),
  ...STATIKUS_OLDALAK.filter(o => !noSitemap(o)).map(o => o.utvonal),
]
/** Template files relative to the repository root ('index.html', 'aszf/index.html', 'en/works/index.html', ...). */
export const TEMPLATES: string[] = [...OLDALAK.map(o => o.sablon), ...STATIKUS_OLDALAK.map(o => o.sablon)]

/** The demo pages and the return link of the strip at their top. */
export const DEMOS: Record<string, { label: string; href: string }> = {
  '/demos/adatgyujto/': { label: 'Vissza az ajánlathoz', href: '/megrendeles/#szolgaltatas-adatok' },
  '/demos/kezikonyv/': { label: 'Vissza az ajánlathoz', href: '/megrendeles/#szolgaltatas-gepkonyv' },
  '/demos/lapszabaszat/': { label: 'Vissza az ajánlathoz', href: '/megrendeles/#szolgaltatas-lapszabaszat' },
  '/demos/tudaslap/': { label: 'Ott Benjámin főoldala', href: '/' },
  '/demos/termekoldal-ellenorzo/': { label: 'Vissza az ajánlathoz', href: '/megrendeles/#szolgaltatas-termekleiras' },
}

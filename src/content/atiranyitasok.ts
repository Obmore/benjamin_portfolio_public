// The one list of removed or renamed URLs that keep working: the build writes one static stub page per entry (src/site/atiranyitas.ts).
// vite.config.ts loads this file: no aliases, no imports.

export interface Atiranyitas {
  /** The old path, with a leading and a trailing slash (the stub is written to <from>index.html). */
  from: string
  /** The new path with an optional #hash. */
  to: string
  /** The stub's title, as shown. */
  cim: string
  /** The visible link text, as shown. */
  link: string
  /** The stub's language, where it is not Hungarian (an old English address). */
  nyelv?: 'en'
}

// The new site (2026-12-14, „B · Műhelyasztal”): the packages page and the works page are gone. Their contents are on the part pages: the web packages and the web work on /weboldal/,
// the engineering packages and the Rollin work on /mernoki/. The third part (/egyedi/, "Egyedi rendszer") was taken out on 2026-12-15 (the owner's decision: Rollin was a software task): its address leads to /mernoki/. Every old address goes straight to its final page (no chain). The old #panel hashes are not carried over: no # in the address bar.
const MEGRENDELES = { cim: 'Átirányítás a csomagokhoz', link: 'Tovább a csomagokhoz' }
export const ATIRANYITASOK: readonly Atiranyitas[] = [
  { from: '/megrendeles/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/megrendelo/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/rendeles/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/megrendelés/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/termekleiras/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/bemutatkozo-oldal/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/gepkonyv/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz' },
  { from: '/lapszabaszat/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz' },
  { from: '/egyedi/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz' },
  { from: '/munkaim/', to: '/weboldal/', cim: 'Átirányítás a munkákhoz', link: 'Tovább a munkákhoz' },
  // The experience timeline ("Évek") left with the works page; the old addresses go to the home page.
  { from: '/tapasztalat/', to: '/', cim: 'Átirányítás a főoldalra', link: 'Tovább a főoldalra' },
  { from: '/cv/', to: '/', cim: 'Átirányítás a főoldalra', link: 'Tovább a főoldalra' },
  // The old English pages: to the English home page, which is live (the English part pages wait for the owner's approval: ANGOL_ELES).
  { from: '/en/works/', to: '/en/', cim: 'Redirecting to the home page', link: 'Continue to the home page', nyelv: 'en' },
  { from: '/en/packages/', to: '/en/', cim: 'Redirecting to the home page', link: 'Continue to the home page', nyelv: 'en' },
  { from: '/en/custom/', to: '/en/', cim: 'Redirecting to the home page', link: 'Continue to the home page', nyelv: 'en' },
]

/**
 * The list as one build writes it. The old English addresses lead to the English home page; in a live build where the English home page is not approved
 * (ANGOL_ELES.fooldal, so `/en/` is not built) they lead to the Hungarian home page instead, so no stub points at a missing page. `angolFooldal`: is /en/ built.
 */
export function atiranyitasokEpitesre(angolFooldal: boolean): readonly Atiranyitas[] {
  return angolFooldal ? ATIRANYITASOK : ATIRANYITASOK.map((a) => (a.nyelv === 'en' && a.to === '/en/' ? { ...a, to: '/' } : a))
}

// The one list of removed or renamed URLs that keep working: the build writes one static stub page per entry (src/site/atiranyitas.ts).
// vite.config.ts loads this file: no aliases, no imports.

/** The career site: the apex of the domain, a separate site with its own repository. An entry can lead there (an absolute `to`, see kulsoCel in src/site/atiranyitas.ts). */
export const KARRIER_HELYE = 'https://ottbenjamin.hu'

export interface Atiranyitas {
  /** The old path, with a leading and a trailing slash (the stub is written to <from>index.html). */
  from: string
  /** The new path with an optional #hash, or an address on the career site (KARRIER_HELYE, then a path; the visitor's query and hash are not carried there). */
  to: string
  /** The stub's title, as shown. */
  cim: string
  /** The visible link text, as shown. */
  link: string
  /** The stub's language, where it is not Hungarian (an old English address). */
  nyelv?: 'en'
  /** Old anchors of the removed page that have a new place: the incoming #hash → the path (with its own #hash, if any) that replaces `to`. */
  horgonyok?: Readonly<Record<string, string>>
}

// The anchors of the old pages (#szolgaltatas-<id> on the packages page, #munka-rollin on the works page, #kapcsolat on both) and where their content is now.
const ujHorgonyok = (weboldal: string, mernoki: string, kapcsolat: string): Readonly<Record<string, string>> => ({
  ...Object.fromEntries(['bemutatkozo', 'termekleiras', 'egyedi', 'uzemeltetes'].map((id) => [`#szolgaltatas-${id}`, `${weboldal}#${id}`])),
  ...Object.fromEntries(['gepkonyv', 'lapszabaszat', 'rendelolap', 'adatok', 'automatizalas'].map((id) => [`#szolgaltatas-${id}`, `${mernoki}#${id}`])),
  '#munka-rollin': `${mernoki}#munka-rollin`,
  '#kapcsolat': kapcsolat,
  // the works page's experience timeline: it is the career site's now, as /tapasztalat/
  '#evek': `${KARRIER_HELYE}/#palya`,
})
const HORGONYOK = ujHorgonyok('/weboldal/', '/mernoki/', '/kapcsolat/')
const HORGONYOK_EN = ujHorgonyok('/en/website/', '/en/engineering/', '/en/contact/')

// The new site (2026-12-14, „B · Műhelyasztal”): the packages page and the works page are gone. Their contents are on the part pages: the web packages and the web work on /weboldal/,
// the engineering packages and the Rollin work on /mernoki/. The third part (/egyedi/, "Egyedi rendszer") was taken out on 2026-12-15 (the owner's decision: Rollin was a software task): its address leads to /mernoki/. Every old address goes straight to its final page (no chain). The old #panel hashes are not carried over: no # in the address bar.
const MEGRENDELES = { cim: 'Átirányítás a csomagokhoz', link: 'Tovább a csomagokhoz', horgonyok: HORGONYOK }
export const ATIRANYITASOK: readonly Atiranyitas[] = [
  { from: '/megrendeles/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/megrendelo/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/rendeles/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/megrendelés/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/termekleiras/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/bemutatkozo-oldal/', to: '/weboldal/', ...MEGRENDELES },
  { from: '/gepkonyv/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz', horgonyok: HORGONYOK },
  { from: '/lapszabaszat/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz', horgonyok: HORGONYOK },
  { from: '/egyedi/', to: '/mernoki/', cim: 'Átirányítás a mérnöki megoldásokhoz', link: 'Tovább a mérnöki megoldásokhoz', horgonyok: HORGONYOK },
  { from: '/munkaim/', to: '/weboldal/', cim: 'Átirányítás a munkákhoz', link: 'Tovább a munkákhoz', horgonyok: HORGONYOK },
  // The experience timeline ("Évek") left with the works page. The CV and the experience belong to the career site (the owner's decision, 2026-12-21: "Karrier oldalra mutasson").
  // The exact places are the career site's own (its /tapasztalat/ and /cv/ stubs lead to the same anchors, so there is no loop): the experience to #palya, the CV to #kapcsolat.
  { from: '/tapasztalat/', to: `${KARRIER_HELYE}/#palya`, cim: 'Átirányítás a karrier-oldalra', link: 'Tovább a karrier-oldalra' },
  { from: '/cv/', to: `${KARRIER_HELYE}/#kapcsolat`, cim: 'Átirányítás a karrier-oldalra', link: 'Tovább a karrier-oldalra' },
  // The old English pages: to the English part pages, as their Hungarian pairs (a build without the English site sends them to the Hungarian ones, see atiranyitasokEpitesre below).
  { from: '/en/works/', to: '/en/website/', cim: 'Redirecting', link: 'Continue to the new page', nyelv: 'en', horgonyok: HORGONYOK_EN },
  { from: '/en/packages/', to: '/en/website/', cim: 'Redirecting', link: 'Continue to the new page', nyelv: 'en', horgonyok: HORGONYOK_EN },
  { from: '/en/custom/', to: '/en/engineering/', cim: 'Redirecting', link: 'Continue to the new page', nyelv: 'en', horgonyok: HORGONYOK_EN },
]

/**
 * The list as one build writes it. The old English addresses lead to the English part pages; in a live build where the English home page is not approved
 * (ANGOL_ELES.fooldal) they lead to the Hungarian pairs instead, so no stub points at a missing page. `angolFooldal`: is /en/ built.
 */
export function atiranyitasokEpitesre(angolFooldal: boolean): readonly Atiranyitas[] {
  const MAGYAR: Record<string, string> = { '/en/website/': '/weboldal/', '/en/engineering/': '/mernoki/' }
  return angolFooldal ? ATIRANYITASOK : ATIRANYITASOK.map((a) => (a.nyelv === 'en' ? { ...a, to: MAGYAR[a.to], horgonyok: HORGONYOK } : a))
}

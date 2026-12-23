// Kapcsolók, amelyekről Benjámin dönt. Az alapállapot az éles oldalon is érvényes, ezért ezek nem
// helyőrzők, hanem kikapcsolt funkciók.

// Látogatottságmérés (Umami Cloud, EU adatrégió; Benjámin döntése, 2026-11-10). Sütik nélkül méri az oldalmegtekintéseket,
// azt, hogy melyik gombtípusra kattintottak (data-esemeny: fo-gomb, email, demo), és azt, hogy a hosszú oldalakon melyik szakaszig jutottak el
// (data-szakasz; leolvasása: docs/latogatottsag-olvasasa.md). Csak az éles
// címen (ev.ottbenjamin.hu) töltődik be a szkript; helyi futtatás, előnézet és teszt semmit nem küld. A weboldal-azonosító
// nyilvános (minden oldalon ott van), nem titok. Kikapcsolás: null; ekkor az adatkezelési tájékoztatót is vissza kell írni.
export interface Analitika {
  szolgaltato: 'umami'
  szkript: string
  azonosito: string
}
export const ANALITIKA: Analitika | null = {
  szolgaltato: 'umami',
  szkript: 'https://cloud.umami.is/script.js',
  azonosito: 'f25856de-48a6-48dc-a6a8-c2611bd42fe5',
}

// Az angol oldalak éles kapuja (Benjámin döntése, 2026-12-08: az angol szöveget oldalanként ő hagyja jóvá). Az előnézeti build mindegyiket tartalmazza;
// az éles build (ELES_BUILD=1) csak a `true` oldalakat építi, és csak azokra mutat nyelvváltó, hreflang és sitemap-sor. Egy oldalt akkor kapcsolj `true`-ra,
// ha Benjámin az angol szövegét jóváhagyta. Az impresszum angol változata régóta él, ezért `true`.
// Az új oldal (2026-12-14) angol szövegét Benjámin 2026-12-14-én jóváhagyta („jóváhagyom!”, a PR 121 nyitott pontjaira): a főoldal és a három rész-oldal nyitva.
// Ha egy oldal zárva van, a régi angol címek (/en/works/, /en/packages/) a magyar főoldalra visznek, amíg az angol főoldal zárva van (src/content/atiranyitasok.ts).
export const ANGOL_ELES = {
  fooldal: true,
  weboldal: true,
  mernoki: true,
  kapcsolat: true,
  imprint: true,
} as const satisfies Record<string, boolean>
export type AngolOldalId = keyof typeof ANGOL_ELES

// A /cra-elozures/ oldal éles kapuja. Benjámin jóváhagyta a megnyitást (2026-12-09, a jogi átnézés után): az éles build (ELES_BUILD=1) építi az oldalt, linkeli a láblécből és a /megrendeles/ csomagsorából,
// és felsorolja a sitemapban. Az előnézeti build (ág, PR, `npm run build`) mindig tartalmazza. Visszazárás: `false`, az éles build ekkor sem oldalt, sem linket, sem sitemap-sort nem hagy.
export const CRA_ELOZURES_ELES = true

// Kapcsolók, amelyekről Benjámin dönt. Az alapállapot az éles oldalon is érvényes, ezért ezek nem
// helyőrzők, hanem kikapcsolt funkciók.

// Látogatottságmérés (Umami Cloud, EU adatrégió; Benjámin döntése, 2026-11-10). Sütik nélkül méri az oldalmegtekintéseket,
// és azt, hogy melyik gombtípusra kattintottak (data-esemeny: fo-gomb, email, telefon, demo, hivas, ajto). Csak az éles
// címen (ottbenjamin.hu) töltődik be a szkript; helyi futtatás, előnézet és teszt semmit nem küld. A weboldal-azonosító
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
export const ANGOL_ELES = {
  fooldal: true,
  munkaim: true,
  csomagok: true,
  imprint: true,
} as const satisfies Record<string, boolean>
export type AngolOldalId = keyof typeof ANGOL_ELES

// A /cra-elozures/ oldal éles kapuja (Benjámin jóváhagyásáig `false`). Az előnézeti build (ág, PR, `npm run build`) az oldalt és a rá mutató linkeket is tartalmazza; az éles build
// (ELES_BUILD=1) csak akkor építi, linkeli és sorolja fel a sitemapban, ha ez `true`. Az átállítás Benjámin döntése: ne állítsd át a jóváhagyása nélkül.
export const CRA_ELOZURES_ELES = false

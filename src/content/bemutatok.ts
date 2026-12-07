// A kipróbálható bemutatók kártyái (a Látványpékség v1 2. tétele, 2026-12-02): mire jó, mennyi idő alatt készül, ár, és az „Ilyet szeretnék a saját adatainkkal” gomb.
// A három meglévő bemutató neve és címe a src/content/munkak.ts-ből, a mondata a főoldali vezérlő szövegéből (src/content/fooldal.ts, FOOLDAL_MUNKAK) jön, a komponens olvassa
// őket (src/site/elemek/BemutatoKartyak.tsx): itt csak az áll, ami a kártyáké. Az új bemutató (Termékoldal-ellenőrző) mappája a public/demos/termekoldal-ellenorzo/.
//
// Az ár és az idő NEM itt él (Benjámin döntése, 2026-12-02: „Igen” a koordinátor javaslatára): a kártya a bemutatóhoz tartozó belépő csomagra mutat (`csomag`), az ára a
// src/content/belepok.ts-ből jön (ami a src/data/pricing.ts-t olvassa: fix belépő-ár, AAM), az ideje a csomag szegmensoldalának „ido” sorából (src/content/szegmensek/).
// Mindhárom csomag ideje megadva (Benjámin jóváhagyta, 2026-12-02); ahol egy csomagnak nincs (`ido: null`), az idő sora nem jelenik meg. A Gépadatok egy helyen bemutatónak nincs fix csomagja
// (az adatok feldolgozása óradíjas, előre egyeztetett felső kerettel), ezért a kártyáján nincs ár és idő: az „Ár” helyén a „Csomagok és árak” megfelelő pontjának linkje áll (a címke 2026-12-04-ig „Ársáv” volt; Benjámin jóváhagyta az „Ár”-ra cserét, mert minden kártyán fix ár áll).
// Kitalált ár nem kerülhet ki. Az új szövegek jóváhagyva (2026-12-02). Egy még nyitott ár vagy idő a src/content/kerdes.ts helyőrzője lehetne (előnézetben látszik, az éles build a kártyán nem áll le miatta,
// `ertekMegjelenik`); jelenleg nincs ilyen.
// Tiszta adatmodul (nincs DOM): a scripts/bemutatok.test.mjs Node-ban olvassa.
import { BELEPOK } from './belepok.ts'
import type { Ertek } from './kerdes.ts'
import type { Ar } from './kozos.ts'

/** A kártyák azonosítója: a public/demos alatti mappa neve. A sorrend a kártyák sorrendje. */
export const KARTYA_SORREND = ['termekoldal-ellenorzo', 'kezikonyv', 'lapszabaszat', 'adatgyujto'] as const
export type KartyaId = (typeof KARTYA_SORREND)[number]

export interface KartyaAdat {
  /** Csak az új bemutatónak: neve és mondata (a többi a munkák és a főoldal szövegéből jön). */
  nev?: string
  mireJo?: string
  /** Az új bemutató jelölése („Új”). */
  uj?: true
  /** A bemutatóhoz tartozó belépő csomag (src/content/belepok.ts); nincs, ha a bemutatóhoz nincs fix csomag. */
  csomag?: keyof typeof BELEPOK
  /** Csomag nélküli kártyán az „Ár” helyén álló link horgonya a „Csomagok és árak” oldalon (#szolgaltatas-<id>). */
  arHorgony?: string
}

export const KARTYAK: Record<KartyaId, KartyaAdat> = {
  'termekoldal-ellenorzo': {
    nev: 'Termékoldal-ellenőrző',
    mireJo: 'Kitalált termékeken mutatja, mi hiányzik egy termékoldalról, és hogyan néz ki javítva.',
    uj: true,
    csomag: 'webshop',
  },
  kezikonyv: { csomag: 'gepkonyv' },
  lapszabaszat: { csomag: 'lapszabaszat' },
  adatgyujto: { arHorgony: 'szolgaltatas-adatok' },
}

/** Az új bemutató képe (a public/work alatt, 16:10), a többié a munkak.ts-ben van. */
export const UJ_KEP = { alap: '/work/demo-termekoldal-ellenorzo', szelesseg: 1200, magassag: 750 } as const

export const KARTYA_SZOVEG = {
  cim: 'Kipróbálható bemutatók',
  /** Ú: the stop's short name in the world's chapter rail (Látványpékség v1, the home page's Bemutatók stop); the heading above is the approved one. */
  megallo: 'Bemutatók',
  bevezeto: 'Itt nem leírást olvas, hanem kipróbálja: minden kártya egy valódi bemutatóra mutat, kitalált adatokkal.',
  /** The same lead in the world's docked column (concept B, owner pick 2026-12-07, "Szalag"): the demos stand there as rows of an accordion, not as cards, so the word "kártya" would name nothing the visitor sees. Preview wording: it needs the owner's approval before it goes live. The plain page and /munkaim/ keep `bevezeto`. */
  bevezetoVilag: 'Itt nem leírást olvas, hanem kipróbálja: minden bemutató valódi, kitalált adatokkal.',
  fajta: 'Bemutató',
  uj: 'Új',
  ido: 'Idő',
  ar: 'Ár',
  proba: 'Kipróbálom',
  gomb: 'Ilyet szeretnék a saját adatainkkal',
  /** Ár nélkül élesedő kártyán az „Ár” helyén álló link felirata (a „Csomagok és árak” oldal címe, CSOMAGOK_OLDAL.cim) és címe. */
  arNelkul: { felirat: 'Csomagok és árak', href: '/megrendeles/' },
  /** A levél tárgya: a bemutató neve + ez. */
  targy: 'ilyet szeretnék a saját adatainkkal',
} as const

/**
 * What a card shows as its time and price: both from the demo's package (an amount of src/data/pricing.ts through belepok.ts, the time from the package's segment page, `szegmensIdo`),
 * none when the demo has no fixed package. A package without a stated time has no time row.
 */
export function kartyaErtekek(id: KartyaId, szegmensIdo: string | null = null): { ido: Ertek; ar: Ertek<Ar> } {
  const csomag = KARTYAK[id].csomag
  if (!csomag) return { ido: null, ar: null }
  return { ido: szegmensIdo, ar: BELEPOK[csomag].ar }
}

/** Egy kártya értéke a build fajtája szerint: előnézetben a helyőrző is látszik, éles buildben a helyőrző nem (a sor elmarad vagy a „Csomagok és árak” linkre vált). */
export function ertekMegjelenik<T>(ertek: Ertek<T>, eles: boolean): { fajta: 'ertek'; ertek: T } | { fajta: 'helyorzo'; kerdes: string } | { fajta: 'nincs' } {
  if (ertek === null) return { fajta: 'nincs' }
  if (typeof ertek === 'object' && ertek !== null && 'kerdes' in ertek) return eles ? { fajta: 'nincs' } : { fajta: 'helyorzo', kerdes: (ertek as { kerdes: string }).kerdes }
  return { fajta: 'ertek', ertek: ertek as T }
}

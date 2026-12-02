// A kipróbálható bemutatók kártyái (a Látványpékség v1 2. tétele, 2026-12-02): mire jó, mennyi idő alatt készül, „…-tól” ársáv, és az „Ilyet szeretnék a saját adatainkkal” gomb.
// A három meglévő bemutató neve és címe a src/content/munkak.ts-ből, a mondata a főoldali vezérlő szövegéből (src/content/fooldal.ts, FOOLDAL_MUNKAK) jön, a komponens olvassa
// őket (src/site/elemek/BemutatoKartyak.tsx): itt csak az áll, ami a kártyáké. Az új bemutató (Termékoldal-ellenőrző) mappája a public/demos/termekoldal-ellenorzo/.
//
// Az idő és az ársáv a tulajdonosé (Benjámin adja meg): addig helyőrző. Előnézetben „[KÉRDÉS: …]” látszik, az éles build (ELES_BUILD=1) viszont NEM áll le miatta: a kártya
// ár nélkül jelenik meg (az „Ársáv” helyén a „Csomagok és árak” oldal linkje áll), az idő sora elmarad. Kitalált ár nem kerülhet ki. Az ár forrása a src/data/pricing.ts
// (`ar.osszeg` egy AmountKey); a szöveg az összeg után áll, például „-tól” vagy „-tól, egyszeri díj”. Az új szövegek (jóváhagyásra várnak): a bevezető, a Termékoldal-ellenőrző mondata és a gombok.
// Tiszta adatmodul (nincs DOM): a scripts/bemutatok.test.mjs Node-ban olvassa.
import { kerdes, type Ertek } from './kerdes.ts'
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
  /** Mennyi idő alatt készül: szöveg, helyőrző, vagy null (a sor nem jelenik meg). */
  ido: Ertek
  /** „…-tól” ársáv: egy összeg a pricing.ts-ből, helyőrző, vagy null (a sor nem jelenik meg). */
  ar: Ertek<Ar>
}

const IDO_HELYORZO = kerdes('mennyi idő alatt készül egy ilyen (Benjámin adja meg)')
const AR_HELYORZO = kerdes('„…-tól” ársáv (Benjámin adja meg; az összeg a src/data/pricing.ts-ből jön)')

export const KARTYAK: Record<KartyaId, KartyaAdat> = {
  'termekoldal-ellenorzo': {
    nev: 'Termékoldal-ellenőrző',
    mireJo: 'Kitalált termékeken mutatja, mi hiányzik egy termékoldalról, és hogyan néz ki javítva.',
    uj: true,
    ido: IDO_HELYORZO,
    ar: AR_HELYORZO,
  },
  kezikonyv: { ido: IDO_HELYORZO, ar: AR_HELYORZO },
  lapszabaszat: { ido: IDO_HELYORZO, ar: AR_HELYORZO },
  adatgyujto: { ido: IDO_HELYORZO, ar: AR_HELYORZO },
}

/** Az új bemutató képe (a public/work alatt, 16:10), a többié a munkak.ts-ben van. */
export const UJ_KEP = { alap: '/work/demo-termekoldal-ellenorzo', szelesseg: 1200, magassag: 750 } as const

export const KARTYA_SZOVEG = {
  cim: 'Kipróbálható bemutatók',
  bevezeto: 'Itt nem leírást olvas, hanem kipróbálja: minden kártya egy valódi bemutatóra mutat, kitalált adatokkal.',
  fajta: 'Bemutató',
  uj: 'Új',
  ido: 'Idő',
  ar: 'Ársáv',
  proba: 'Kipróbálom',
  gomb: 'Ilyet szeretnék a saját adatainkkal',
  /** Ár nélkül élesedő kártyán az „Ársáv” helyén álló link felirata (a „Csomagok és árak” oldal címe, CSOMAGOK_OLDAL.cim) és címe. */
  arNelkul: { felirat: 'Csomagok és árak', href: '/megrendeles/' },
  /** A levél tárgya: a bemutató neve + ez. */
  targy: 'ilyet szeretnék a saját adatainkkal',
} as const

/** Egy kártya értéke a build fajtája szerint: előnézetben a helyőrző is látszik, éles buildben a helyőrző nem (a sor elmarad vagy a „Csomagok és árak” linkre vált). */
export function ertekMegjelenik<T>(ertek: Ertek<T>, eles: boolean): { fajta: 'ertek'; ertek: T } | { fajta: 'helyorzo'; kerdes: string } | { fajta: 'nincs' } {
  if (ertek === null) return { fajta: 'nincs' }
  if (typeof ertek === 'object' && ertek !== null && 'kerdes' in ertek) return eles ? { fajta: 'nincs' } : { fajta: 'helyorzo', kerdes: (ertek as { kerdes: string }).kerdes }
  return { fajta: 'ertek', ertek: ertek as T }
}

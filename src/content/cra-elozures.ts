import { kerdes, type Ertek, type Kerdes } from './kerdes'

// A /cra-elozures/ oldal („CRA-előszűrés”) szövege, csak magyarul (nincs angol iker). Az oldal szövege a Benjámin által megadott szöveg szó szerint;
// ami abban nem szerepel, az `kerdes('…')` mögött áll, és jóváhagyásra vár (előnézetben „[KÉRDÉS: …]”, az éles build leáll rajta).
// Az oldal éles kapuja: CRA_ELOZURES_ELES a src/content/beallitasok.ts-ben (alapértelmezett: zárva).
// Ár csak a src/data/pricing.ts-ből: „{ar:craPrescreen}” helyére a formázott összeg kerül (arakkal, src/site/util.tsx), mellette az „AAM (áfamentes)” jelölés.
// A szóhasználat szabályait (elnevezés, tiltott kifejezések) a scripts/check-cra-elozures.mjs ellenőrzi a kész oldalon.

const CIM = 'CRA-előszűrés hálózatra csatlakozó termékekhez'
const BEVEZETO =
  'Az EU kiberrezilienciai rendelete (CRA) a hálózatra vagy más eszközre kapcsolódó hardver- és szoftvertermékek gyártóira vonatkozik. A súlyos incidensek és a kihasznált sérülékenységek jelentési kötelezettsége 2026. szeptember 11. óta él, a fő követelmények 2027. december 11-től alkalmazandók.'

export const CRA_META = {
  cim: `${CIM} – Ott Benjámin`,
  // A leírás a bevezető első mondata, szó szerint (külön meta-szöveg jóváhagyásra vár).
  leiras: 'Az EU kiberrezilienciai rendelete (CRA) a hálózatra vagy más eszközre kapcsolódó hardver- és szoftvertermékek gyártóira vonatkozik.',
}

/** A minta-táblázat egy sora: terület, példa-megfigyelés, teendő (példa). */
export interface MintaSor {
  terulet: string
  megfigyeles: string
  teendo: string
}

export const CRA_OLDAL = {
  cim: CIM,
  bevezeto: BEVEZETO,
  /** A bevezető dátumai a ragjukkal egy sorban maradnak (a szöveg tartalma nem változik). */
  egysoros: ['2026. szeptember 11.', '2027. december 11-től'] as readonly string[],
  kinek: { cim: 'Kinek szól', szoveg: 'Kisebb gyártóknak, amelyek saját firmware-t fejlesztenek, és nincs külön biztonsági csapatuk.' },
  kap: {
    cim: 'Mit kap',
    szoveg:
      'Egy termékre: egyoldalas előzetes besorolást (melyik kategóriába eső termékről lehet szó), hiánylistát a firmware-ben és a dokumentációban (frissítés, szoftver-alkotrészlista, sérülékenység-bejelentési pont, jelentési folyamat), a három legfontosabb teendő sorrendjét, valamint két sablont: a műszaki dokumentáció vázát és a sérülékenység-bejelentési szabályt.',
  },
  nem: {
    cim: 'Mit nem',
    szoveg:
      'Ez nem tanúsítás, nem megfelelőségértékelés és nem jogi tanácsadás. A megfelelőségi nyilatkozat kiadása és a termék besorolásáért viselt felelősség a gyártóé.',
  },
  folyamat: {
    cim: 'Folyamat',
    lepesek: [
      'Megadják a termék alapadatait (rövid kérdőív).',
      'Két munkanapon belül átadom az első részt: az előzetes besorolást és a teendők témáit.',
      'Az első rész átadása után 8 munkanapig dönthetnek: ha írásban jelzik, hogy nem folytatják, nem fizetnek.',
      'Egyébként elkészül a második rész: hiánylista, a három legfontosabb teendő sorrendje és a sablonok. Az átbeszélés egy kör írásos kérdés-válasz, hívás nélkül; a második rész átadása után egy javítási kör van.',
    ],
  },
  idoAr: {
    cim: 'Időtartam és ár',
    ido: 'Összesen 5 munkanap munka az adatok megérkezésétől (az első rész 2 munkanap); a 8 munkanapos döntési idő ebbe nem számít bele.',
    // Az „Ár: …” sor: az összeg a pricing.ts-ből, az „AAM (áfamentes)” jelölés a komponensben áll (AFA).
    arElo: 'Ár:',
    ar: '{ar:craPrescreen}',
    arUtan: 'termékenként,',
    feltetel: 'Ha az első rész átadása után 8 munkanapon belül írásban jelzi, hogy nem folytatja, nem fizet.',
  },
  minta: {
    cim: 'Minta',
    szoveg: 'A lent álló példa egy kitalált termékre készült, nem élő megbízás: „Példa: Wi-Fi-s hőmérséklet-adatgyűjtő (kitalált termék)”.',
    // A kiemelt doboz felirata, a bevezető mondata és a táblázat felirata (caption).
    jelzes: 'kitalált termék, példa',
    bevezeto: 'A konkrét besorolás mindig a termék műszaki leírása alapján dől el, a CRA mellékletei szerint.',
    tablaCim: 'Példa: Wi-Fi-s hőmérséklet-adatgyűjtő (kitalált termék)',
    fejlec: { terulet: 'Terület', megfigyeles: 'Példa-megfigyelés', teendo: 'Teendő (példa)' },
    sorok: [
      {
        terulet: 'Besorolás',
        megfigyeles: 'Nem található a speciális kategóriák példái között; alapkategóriának tűnik (előzetes)',
        teendo: 'A besorolást a gyártó a műszaki leírás alapján megerősíti',
      },
      { terulet: 'Firmware-frissítés', megfigyeles: 'Nincs aláírt frissítés', teendo: 'Aláírt frissítés és biztonságos terjesztés' },
      { terulet: 'Szoftver-alkotrészlista (SBOM)', megfigyeles: 'Nincs', teendo: 'Generálás a build részeként' },
      {
        terulet: 'Sérülékenység-bejelentési pont',
        megfigyeles: 'Nincs közzétett kapcsolat és szabály',
        teendo: 'Kapcsolat és rövid bejelentési szabály közzététele',
      },
      { terulet: 'Jelentési folyamat', megfigyeles: 'Nincs kijelölt felelős a 24 és 72 órás határidőkre', teendo: 'Felelős és menet kijelölése' },
    ] as readonly MintaSor[],
  },
  kapcsolat: {
    cim: 'Kapcsolat',
    // Az e-mail-cím az alapadatok.ts-ből jön (VALLALKOZO.email); más elérhetőség nincs az oldalon.
    frissitesElo: 'Utolsó frissítés:',
    frissites: kerdes('az oldal frissítési dátuma') as Ertek,
  },
}

/**
 * A belépési pontok linkjeinek szövege (a láblécben és a /megrendeles/ oldalon): jóváhagyásra vár. A linkek csak akkor jelennek meg, ha az oldal része a buildnek (oldalElo, src/content/oldalak.ts):
 * az előnézeti buildben mindig, az élesben csak a kapu (CRA_ELOZURES_ELES) nyitása után.
 */
export const CRA_LINKEK: { lablec: Kerdes; csomagok: Kerdes } = {
  lablec: kerdes('lábléc-link szövege'),
  csomagok: kerdes('link szövege a Csomagok oldalon'),
}

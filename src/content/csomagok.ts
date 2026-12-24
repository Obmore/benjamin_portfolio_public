import type { Level } from './kozos'

// A /megrendeles/ oldal („Csomagok és árak”) szövege. Benjámin döntése, 2026-11-05: az oldal az új
// oldalkeretben épül újra. A szövegek szó szerint a korábbi megrendeles/index.html-ből és a Benjámin által
// jóváhagyott katalógusból (e2e/fixtures/catalog-approved.json) származnak; a négy belépő csomag neve, ára,
// terjedelme és levele a src/content/belepok.ts-ből és a szegmensfájlokból (src/content/szegmensek/*.ts) jön
// (az oldal React-komponense olvassa őket, itt nem ismétlődnek). Ár csak a src/data/pricing.ts-ből:
// „{ar:…}” helyére a formázott összeg kerül, és minden összeg mellett ott az „AAM (áfamentes)” jelölés.

export const CSOMAGOK_META = {
  cim: 'Csomagok és árak – Ott Benjámin',
  // A tulajdonos korábban jóváhagyott meta leírása, szó szerint.
  leiras:
    'Csomagok és árak: webes rendelőlap, bemutatkozó oldal, termékleírás és üzemeltetés fix díjjal, automatizálás és mérési adatok feldolgozása egyeztetett kerettel.',
}

export const CSOMAGOK_OLDAL = {
  // A főmenü felirata és az oldal H1-e.
  cim: 'Csomagok és árak',
  // A tulajdonos jóváhagyta (2026-11-18): mind a négy belépő csomag név szerint; a második mondat a tulajdonos korábban jóváhagyott szövege.
  bevezeto:
    'Fix áron rendelhet termékleírást, gépkönyvet, megrendelőlapot és bemutatkozó oldalt. Egyedi munkánál előbb megbeszéljük, mire van szüksége, és utána küldök ajánlatot.',
  // A szakaszcímek Benjámin megrendelése szerint (2026-11-05); a „Belépő csomag” megnevezés a főoldalon és a szegmensoldalakon is így áll.
  belepokCim: 'Belépő csomagok',
  // A tulajdonos jóváhagyta (2026-11-18): egyszer, a „Belépő csomagok” cím alatt, mind a négy csomagra érvényesen.
  belepokMondat: 'Nem kell semmit lecserélni: a mostani rendszere mellé kerül.',
  // A csoport neve: a tulajdonos korábban jóváhagyott megnevezése.
  tovabbiCim: 'További szolgáltatások',
  // A csomag adatlapjának fejsora és sorai (a tulajdonos jóváhagyta, 2026-11-18); az „Ár” a komponens alapértelmezett felirata.
  adatlap: { fej: 'Csomag', tartalom: 'Tartalom', hatarido: 'Határidő', ar: 'Ár' },
  // A jobb oszlop tényszavai (a korábbi szegmensoldalak és belépő kártyák szavai).
  tenyek: { kinek: 'Kinek való', tartalmaz: 'Mit tartalmaz', nemTartalmaz: 'Mit nem tartalmaz', kell: 'Mi kell Öntől' },
  // Az ár nélküli szolgáltatások ár-cellája (a tulajdonos jóváhagyta, 2026-11-18); az adatlap hiányzó árának szövegével egyezik. Mellette nincs AAM-jelölés.
  egyediAjanlat: 'Egyedi ajánlat',
}

/** The ÁSZF first-part point: the page's two links (the promise line and the foot) point at it. */
export const ASZF_ELSO_RESZ = '/aszf/#elso-resz'

/**
 * A táblázat lába (a tulajdonos jóváhagyta, 2026-11-18; az ÁSZF 3. és 8. pontja szerint; a fizetés első mondata a tulajdonos döntése, 2026-11-18: „Feltétel a tábla alatt”, az ÁSZF első rész pontja szerint): két bekezdés, az ár véglegességéről szóló az első, a fizetésről szóló a második.
 * A küszöb-helyőrző helyére a pricing.ts küszöbe kerül, AAM-jelölés nélkül; az „{aszf}” helyén az „ÁSZF” hivatkozás áll (az ÁSZF első rész pontjára: /aszf/#elso-resz). Az összeg és az utána álló „-os” nem törik.
 * A „{cra}” helyén csak a CRA-kártyát mutató oldalon áll a CRA_KARTYA.eloleg mondata (src/content/cra-elozures.ts), máshol semmi.
 */
export const CSOMAGOK_LAB = {
  dij: 'A díjat a munka előtt írásban rögzítem: csomagnál a fix díjat, egyedi munkánál az ajánlat összegét. Külön fizetendő például a domain és az új funkció.',
  fizetes:
    'A négy belépő csomagnál nem fizet, ha az első rész átadása után 8 munkanapon belül írásban jelzi, hogy nem folytatja. {kuszob:depositFrom}-os vagy nagyobb fix díjas csomagnál 50% előleg jár, a belépő csomagoknál csak az első rész elfogadása után. {cra}Részletek: {aszf}.',
  aszf: 'ÁSZF',
}

/**
 * „Mi marad Önnél?”: what the client keeps after the work, under the offers of both part pages (2026-12-24). Every sentence restates the terms and promises no more than they do: points 4 (usage notes),
 * 6 (90 days), 7 (files and backup), 9 (domain), 10 (rights) of aszf/index.html. A change there changes this too. „{aszf}”: the link to the terms.
 */
export const MARAD = {
  cim: 'Mi marad Önnél?',
  sorok: [
    { cim: 'Díjmentes hibajavítás 90 napig', szoveg: 'Az átadástól számítva kijavítom azokat a hibákat, amelyek miatt a megoldás nem a megállapodás szerint működik. Az Ön vagy más módosításából, illetve a nem általam üzemeltetett külső szolgáltatás változásából eredő hiba nem tartozik ide. A törvényes szavatossági jogai ettől függetlenül megmaradnak.' },
    { cim: 'A kész munka', szoveg: 'A honlapot vagy programot időkorlát nélkül használhatja, üzemeltetheti és módosíthatja. A programokhoz rövid használati leírást is adok.' },
    { cim: 'Az Önnek írt szövegek', szoveg: 'A termékleírásokat és a többi szöveget, amelyet Önnek írok, kizárólag Ön használhatja fel.' },
    { cim: 'Domain, fájlok, mentés', szoveg: 'A domain az Ön nevére szól. Ha az üzemeltetés megszűnik, kérésére díjmentesen átadom az oldal fájljait és a legutóbbi mentést, ha nincs lejárt tartozása.' },
  ],
  zaro: 'A felhasználási jogok a díj teljes megfizetésével válnak véglegessé. A pontos feltételek: {aszf}.',
}

/** Egy tartalmi blokk a szolgáltatás sorában, a jóváhagyott szöveg sorrendjében. */
export type Blokk =
  | { tipus: 'p'; szoveg: string }
  | { tipus: 'ul'; elemek: string[] }
  /** Egy sor szöveg „{ar:…}” összeggel és AAM-jelöléssel, szövegméretben. */
  | { tipus: 'arSor'; szoveg: string }
  /** A jóváhagyott díjmondat ott, ahol a munkának nincs előre adott ára: félkövéren. „{ar:…}” és mellette „{afa}”: a felmérés díja. */
  | { tipus: 'dij'; szoveg: string }
  /** Egy helyi bemutató linkje a szövegben (a felmérés mintája); csak akkor áll ott, ha a mappája ebben a buildben megvan. */
  | { tipus: 'minta'; felirat: string; mappa: string }

export interface Szolgaltatas {
  /** A horgony: #szolgaltatas-<id> (a régi horgonyok megmaradnak). */
  id: string
  cim: string
  /** A fejsor ár-cellája: „{ar:…}” és az utótag, a mondat záró pontja nélkül; ahol nincs összeg, a cella az „Egyedi ajánlat”. */
  ar?: string
  blokkok: Blokk[]
  /** Alsorok saját névvel és ár-cellával (a „Rendelőlap a saját táblázata szerint”, az „Üzemeltetés módosításokkal”). */
  alsorok?: { cim: string; ar: string; blokkok: Blokk[] }[]
  /** Az alsorok után, a hivatkozás előtt. */
  zaro?: Blokk[]
  /** A gomb felirata: fix díjnál azt mondja, mit kér a látogató (mint a belépő csomagok gombjai), egyedi munkánál „Kérjen ajánlatot”. A gomb levelet nyit, nem rendelést ad le. */
  gomb: string
}

// The three custom offers' first step, one text. What the visitor gets for the fee and the amount: the owner's yes of 2026-12-22; paid in advance, 5 working days, credited for 60 days: 2026-12-24 (the same terms in aszf/index.html, #muszaki-felmeres); the rest: 2026-12-21. „{afa}” is the VAT mark of the amount (VAT_LABEL, pricing.ts).
const FELMERES_DIJ =
  'Az első lépés a fizetős Műszaki felmérés: írásos összefoglaló a feladatról, a kockázatokról, a javasolt megoldásról, és arról, mi tartozik a munkába és mi nem. A felmérés díja {ar:technicalAssessment}, {afa}, ezt előre fizeti. A díj és a szükséges anyagok megérkezése után 5 munkanapon belül átadom az összefoglalót. A munka árát a felmérés után adom meg. Ha az átadástól számított 60 napon belül megrendeli a munkát, a felmérés díját beszámítom az árába.'

/** The sample of what the fee buys, on an invented example (public/demos/muszaki-felmeres). */
const FELMERES_MINTA: Blokk = { tipus: 'minta', felirat: 'Minta: ilyen összefoglalót kap (kitalált példa)', mappa: 'muszaki-felmeres' }

// Forrás: megrendeles/index.html (korábbi állapot) és e2e/fixtures/catalog-approved.json, A–F kártyák.
// A „Mit tartalmaz:” felvezetés és a felsorolás pontjai szó szerint. Az összeg a fejsor cellájában áll (a mondat záró pontja nélkül), az üzemeltetés két sora a vesszőnél szétválasztva.
export const TOVABBI_SZOLGALTATASOK: Szolgaltatas[] = [
  {
    id: 'rendelolap',
    cim: 'Webes rendelőlap vagy ajánlatkérő',
    ar: '{ar:orderForm} egyszeri díj',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'Ha a vevői ma Excel- vagy PDF-lapot töltenek le, kitöltik, majd e-mailben visszaküldik, ezt az Ön oldalán egy webes űrlap kiválthatja. A vevő az oldalon adja meg az adatokat, és a rajzot vagy más fájlt is feltölthet. Ön a kérést egyben, rendezetten kapja meg e-mailben. A megszokott Excel-lap ettől még megmaradhat azoknak, akik ahhoz szoktak.',
      },
      { tipus: 'p', szoveg: 'Mit tartalmaz:' },
      {
        tipus: 'ul',
        elemek: [
          'egy űrlap az Ön meglévő honlapjába építve, legfeljebb tíz mezővel',
          'fájlfeltöltés, például Excel-, PDF- vagy DXF-fájl',
          'visszaigazoló e-mail a vevőnek',
          'egy javítási kör',
        ],
      },
      { tipus: 'p', szoveg: 'Nem tartalmaz árkalkulációt, adatbázist és a meglévő rendszereivel való összekötést. Ezeket egyeztetés után külön árazom.' },
      { tipus: 'arSor', szoveg: 'Üzemeltetés kérésre havi {ar:hosting}.' },
      { tipus: 'p', szoveg: 'Általában három héten belül elkészül, miután megkaptam a mostani lapot és a mezők listáját.' },
    ],
    alsorok: [
      {
        cim: 'Rendelőlap a saját táblázata szerint',
        ar: '{ar:orderFormSheet} egyszeri díj',
        blokkok: [
          {
            tipus: 'p',
            szoveg:
              'Ha a beérkező kérésekkel táblázatban dolgozik tovább, minden kérés ugyanabban az oszloprendben, új sorként érkezik a saját online táblázatába, amelyet Excel-fájlként is letölthet. Így nem kell kézzel átmásolnia az adatokat. A táblázat formáját a mostani táblázata alapján állítom be.',
          },
        ],
      },
    ],
    gomb: 'Kérem a rendelőlapot',
  },
  {
    id: 'automatizalas',
    cim: 'Ismétlődő feladatok automatizálása',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'Ha valamit hetente vagy naponta ugyanúgy, kézzel végeznek, például táblázatokat másolnak össze, adatokat írnak át egyik helyről a másikra, vagy ugyanazt az e-mailt küldik ki sokszor, azt gyakran egy kis program is el tudja végezni. Excel-fájlokkal, CSV-exportokkal és e-mailekkel dolgozom, a programot Pythonban írom. A munka végén rövid leírást kap arról, hogyan kell használni.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Kérjen ajánlatot',
  },
  {
    id: 'adatok',
    cim: 'Mérési és műszaki adatok feldolgozása Pythonban',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'Villamosmérnökként és szoftverfejlesztőként mérési és műszaki adatokkal is dolgozom. Ha a műszerekből vagy rendszerekből exportált fájlokat ma kézzel rendezik és összesítik, ezt egy bármikor újra lefuttatható Python-program is elvégezheti. Az eredmény egy összesítő táblázat vagy grafikon, és egy rövid leírás.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Kérjen ajánlatot',
  },
  {
    id: 'egyedi',
    cim: 'Egyedi webes megoldás',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'Egyedi webes megoldást készítek, ha a rendelés vagy az ajánlatkérés számolást, állapotkövetést vagy saját kezelőfelületet igényel. Akkor is, ha egy belső nyilvántartást szeretne egyszerűbbé tenni. Ahol már létezik kész, megbízható megoldás, arra építek, és nem írok meg mindent az alapoktól. Írja le röviden, hogyan működik most. Átnézem, és egyeztetünk. A fizetős Műszaki felmérés után írásos ajánlatot küldök, benne a pontos tartalommal, az árral és a várható időtartammal. Nagyobb munkánál először egy kisebb, de már használható változat készül el.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Kérjen ajánlatot',
  },
  {
    id: 'uzemeltetes',
    cim: 'Üzemeltetés',
    ar: 'havi {ar:hosting}',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'Ha nem szeretne a tárhellyel és a technikai részletekkel foglalkozni, az oldal üzemeltetését átvállalom. Ez a webes csomagokhoz választható kiegészítő szolgáltatás.',
      },
      { tipus: 'ul', elemek: ['tárhely és biztonságos (https) kapcsolat', 'rendszeres mentés', 'működésfigyelés és javítás, ha az oldal leáll'] },
    ],
    alsorok: [
      {
        cim: 'Üzemeltetés módosításokkal',
        ar: 'havi {ar:hostingWithEdits}',
        blokkok: [
          {
            tipus: 'ul',
            elemek: [
              'minden, ami az üzemeltetésben szerepel',
              'havonta legfeljebb fél óra apró módosítás, például ár, nyitvatartás, szöveg vagy kép cseréje',
            ],
          },
        ],
      },
    ],
    zaro: [{ tipus: 'p', szoveg: 'A domain díja egyik csomagban sincs benne.' }],
    gomb: 'Kérem az üzemeltetést',
  },
]

// A levél váza az új kártyákon: ugyanaz a bevezető, mint a /munkaim/ oldalé
// (src/content/munkaim.ts, MUNKAIM_KAPCSOLAT). A tárgy a kártya címe, „Érdeklődés: ” előtaggal
// (a többi oldal tárgysorának mintájára, pl. „Érdeklődés: bemutatkozó oldal”).
const LEVEL_TORZS = 'Jó napot kívánok!\n\nEzzel kapcsolatban írok:\n\nÍgy működik most:\n\nCégünk és honlapunk:\n'

export function szolgaltatasLevel(cim: string): Level {
  return { targy: `Érdeklődés: ${cim}`, torzs: LEVEL_TORZS }
}

// A kapcsolati szakasz (a tulajdonos jóváhagyta, 2026-11-18). Az első mondat a régi „Mit írjak az első üzenetbe?” kérdés válaszának első mondata, szó szerint
// (a válasz többi része és a régi kérdések kimaradnak). A második, szintén jóváhagyott mondat (2026-12-16 óta) a „Hogyan dolgozom” 2. lépése (src/content/reszek.ts).
export const CSOMAGOK_KAPCSOLAT = {
  cim: 'Mit írjak az első üzenetbe?',
  szoveg: 'Írja le, hogyan dolgozik most, mi okoz nehézséget, és milyen eredményt szeretne.',
  // A Kapcsolat oldal levelének tárgya. 2026-12-24-ig „Megrendelés” volt: aki csak kérdezne, azt elriasztotta. Ugyanaz a szó, mint a kártyák leveleinek előtagja (szolgaltatasLevel).
  targy: 'Érdeklődés',
}

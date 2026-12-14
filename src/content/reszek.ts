// The words of the three part pages and the contact page of the new site (concept "B · Műhelyasztal", approved by the owner on 2026-12-14; DESIGN.md).
// DRAFT: the page titles, the first sentences and the section names below are drafts, shown on the preview only; the owner approves them before the pages go live.
// Everything else on these pages is the already approved wording, read from where it lives: the packages (src/content/szegmensek/*.ts, src/content/belepok.ts),
// the further services (src/content/csomagok.ts), the works (src/content/munkak.ts). Prices only from src/data/pricing.ts.
// The engineering list is the owner's choice of 2026-12-14 ("Mehet így"): QR manual, order form, machine data in Python, automation, CRA pre-screening.
// The English twin is src/content/en/reszek.ts.

export const RESZEK = {
  /** The way back to the workbench (DESIGN.md, section 2: a way out of every part). */
  vissza: 'Vissza az asztalhoz',
  /** The words of an offer sheet that are not the offer's own. */
  ajanlat: {
    /** The link to a demo that can be tried, when the offer has one. */
    kiprobal: 'Kipróbálom',
    /** The line before the steps after the entry package. */
    utana: 'Utána',
    /** A monthly fee in the steps after a package: "Havi" before the amount (never "/ hó" after it). */
    havi: 'Havi',
  },
  weboldal: {
    meta: {
      cim: 'Weboldal kisvállalkozásoknak – Ott Benjámin',
      leiras: 'Bemutatkozó oldal, termékleírás webshopba, egyedi webes megoldás és üzemeltetés kisvállalkozásoknak, fix áron vagy egyedi ajánlattal.',
    },
    kicker: 'Weboldal',
    h1: 'Weboldalak kisvállalkozásoknak.',
    lead: 'Bemutatkozó oldal, termékleírás és üzemeltetés fix áron. Ha egyedi megoldás kell, előbb megbeszéljük, mire van szüksége.',
    rajzAlt: 'A műhelyasztal laptopja; a képernyőjén egy általam készített weboldal.',
    ajanlatokCim: 'Csomagok és árak',
    munkakCim: 'Munkák',
  },
  mernoki: {
    meta: {
      cim: 'Mérnöki megoldások műszaki cégeknek – Ott Benjámin',
      leiras: 'Digitális gépkönyv QR-kóddal, webes rendelőlap, gépadatok feldolgozása Pythonban, ismétlődő feladatok automatizálása és CRA-előszűrés műszaki cégeknek.',
    },
    kicker: 'Mérnöki megoldások',
    h1: 'Mérnöki megoldások műszaki cégeknek.',
    lead: 'Gépkönyv QR-kóddal, webes rendelőlap, gépadatok Pythonban és automatizálás. Villamosmérnökként a mérésektől a webes felületig értem a feladatot.',
    rajzAlt: 'A műhelyasztal mérőműszere: a zajos jel belép, a tiszta kilép.',
    ajanlatokCim: 'Megoldások és árak',
    craCim: 'CRA-előszűrés',
    craSzoveg: 'Gyárt vagy forgalmaz digitális elemet tartalmazó terméket? Néhány kérdés alapján megmutatja, érintheti-e a kiberbiztonsági rendelet.',
  },
  egyedi: {
    meta: {
      cim: 'Egyedi rendszer: eszköz és szoftver egyben – Ott Benjámin',
      leiras: 'Ha a feladat a hardvertől a webes felületig ér: eszköz és szoftver egyben, egyedi ajánlattal. Példa: a Rollin töltőállomásai.',
    },
    kicker: 'Egyedi rendszer',
    h1: 'Eszköz és szoftver egyben.',
    lead: 'Ha a feladat az eszköztől a webes felületig ér, egyben gondolom végig. Ilyen volt a Rollin töltő- és dokkolóállomása.',
    rajzAlt: 'A műhelyasztal töltőoszlopa: mindkét kábel ide fut be.',
    peldaCim: 'Példa',
    ajanlatCim: 'Hogyan indul',
    ajanlatSzoveg:
      'Írja le röviden, hogyan működik most, és mit szeretne. Átnézem, egyeztetünk, és utána írásos ajánlatot küldök, benne a pontos tartalommal, az árral és a várható időtartammal.',
  },
  kapcsolat: {
    meta: {
      cim: 'Kapcsolat – Ott Benjámin',
      leiras: 'Írjon e-mailt: írja le, hogyan dolgozik most, mi okoz nehézséget, és milyen eredményt szeretne.',
    },
    kicker: 'Kapcsolat',
    h1: 'Írjon, és megbeszéljük.',
    emailCim: 'E-mail',
    linkedin: 'LinkedIn',
    partnerekCim: 'Akikkel dolgoztam',
    partnerek: ['Voltrack', 'Rollin Technologies', 'DomInterior', 'Lélek & Nyelv'],
  },
} as const

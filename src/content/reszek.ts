// The words of the two part pages and the contact page of the new site (concept "B · Műhelyasztal", approved by the owner on 2026-12-14; DESIGN.md).
// The page titles, the first sentences and the section names below were approved by the owner on 2026-12-14.
// Everything else on these pages is the already approved wording, read from where it lives: the packages (src/content/szegmensek/*.ts, src/content/belepok.ts),
// the further services (src/content/csomagok.ts), the works (src/content/munkak.ts). Prices only from src/data/pricing.ts.
// The engineering list is the owner's choice of 2026-12-14 ("Mehet így"): QR manual, order form, machine data in Python, automation, CRA pre-screening.
// The English twin is src/content/en/reszek.ts.

export const RESZEK = {
  /** The way back to the home page (DESIGN.md, section 2: a way out of every part). Until 2026-12-24 it said "asztalhoz" (the workbench): a first-time visitor does not know the workbench by that name. */
  vissza: 'Vissza a főoldalra',
  /** The words of an offer sheet that are not the offer's own. */
  ajanlat: {
    /** The link to a demo that can be tried, when the offer has one. */
    kiprobal: 'Kipróbálom',
    /** Under a demo's picture beside its offer. DRAFT (2026-12-29), waiting for the owner's approval. */
    demoKep: 'Bemutató, kitalált adatokkal',
    /** The line before the steps after the entry package. */
    utana: 'Utána',
    /** A monthly fee in the steps after a package: "Havi" before the amount (never "/ hó" after it). */
    havi: 'Havi',
    /**
     * The offer as a drawing's specification row ("B · Rajzlap" UI, owner-approved 2026-12-14): the contents table's head (sentence case) and the label of its
     * last row, which lists what the package does not contain. Its words: the text PR of 2026-12-22 (the owner approves it by its merge); the rows themselves are the approved package texts.
     */
    poz: 'Poz.',
    tartalmazza: 'Tartalmazza',
    nemTartalmazza: 'Nem tartalmazza:',
  },
  /**
   * The copy button beside the mail address: the request buttons only open a mail program, and a visitor who writes mail in the browser may have none set up. `kesz` replaces the label for
   * a few seconds; `hiba` shows where the browser refuses the copy (the address is then selected).
   */
  masolas: { gomb: 'Cím másolása', kesz: 'Kimásolva', hiba: 'A másolás nem sikerült, a cím ki van jelölve, másolja kézzel.' },
  weboldal: {
    meta: {
      cim: 'Weboldal kisvállalkozásoknak – Ott Benjámin',
      leiras: 'Bemutatkozó oldal, termékleírás webshopba, egyedi webes megoldás és üzemeltetés kisvállalkozásoknak, fix áron vagy egyedi ajánlattal.',
    },
    kicker: 'Weboldal',
    h1: 'Weboldalak kisvállalkozásoknak.',
    lead: 'Bemutatkozó oldal, termékleírás és üzemeltetés fix áron.',
    /** The end of the lead: the way down to the custom work (`link` leads to this page's #egyedi sheet), the third offer, screens below on a phone. */
    mas: { elo: 'Ha ', link: 'egyedi webes megoldás', utan: ' kell, például saját kezelőfelület vagy belső nyilvántartás, előbb megbeszéljük, mire van szüksége.' },
    // 2026-12-14: the laptop's screen shows a website being built (the owner's choice of screen), no longer a finished client site. Its words: the text PR of 2026-12-22 (the owner approves it by its merge).
    rajzAlt: 'A műhelyasztal laptopja; a képernyőjén egy készülő weboldal.',
    /** The parts list under the drawing: what its balloons 1 and 2 mark. DRAFT (2026-12-29), waiting for the owner's approval. */
    darabok: ['Mintaoldal, kitalált pékség', 'Laptop'],
    /** The same client page as a phone shows it, over the corner of its picture. DRAFT (2026-12-29), waiting for the owner's approval. */
    telefonAlt: 'Ugyanez az oldal telefonon.',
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
    lead: 'Gépkönyv QR-kóddal, webes rendelőlap, gépadatok feldolgozása Pythonban és automatizálás. Villamosmérnökként a mérésektől a webes felületig értem a feladatot.',
    /** The end of the lead: the way to the custom work, which is offered on the web page (`link` leads to its #egyedi sheet). The text PR of 2026-12-22. */
    mas: { elo: 'Más feladata van? ', link: 'Egyedi webes megoldást', utan: ' is készítek, például saját kezelőfelületet, állapotkövetést vagy belső nyilvántartást.' },
    // 2026-12-17: the arm pen plotter replaced the QR machine. Its words: the text PR of 2026-12-22 (the owner approves it by its merge).
    rajzAlt: 'A műhelyasztal tollplottere; a lapján egy rendszerterv: gép, adat, felület.',
    /** The parts list under the drawing: what its balloons 1 and 2 mark. DRAFT (2026-12-29), waiting for the owner's approval. */
    darabok: ['Rendszerterv, minta', 'Tollas rajzgép'],
    ajanlatokCim: 'Megoldások és árak',
    munkakCim: 'Munkák',
  },
  kapcsolat: {
    meta: {
      cim: 'Kapcsolat – Ott Benjámin',
      leiras: 'Írjon e-mailt: írja le, hogyan dolgozik most, mi okoz nehézséget, és milyen eredményt szeretne.',
    },
    kicker: 'Kapcsolat',
    h1: 'Írjon, és megbeszéljük.',
    partnerekCim: 'Akikkel dolgoztam',
    /**
     * Each partner with one line on the work, and a link where the owner gave one (2026-12-16: "Dominterior portfóliót fejlesztettem, mehetnek linkek is", the address
     * https://dominterior.hu/ and Voltrack's line "VPN hálózat üzemeltetés, AI fejlesztés", spelled here with the hyphens of Hungarian compounds). The Rollin, DomInterior and Lélek & Nyelv
     * lines are the facelift's, approved by the owner on 2026-12-16 (text card: "Mind mehet így"); Lélek & Nyelv agreed to its name and live link on 2026-11-06 (src/content/szegmensek/bemutatkozo.ts). Rollin's address is the one the
     * works section already links (src/content/munkak.ts). `nyelv`: the linked site's language, where it is Hungarian (hreflang).
     */
    partnerek: [
      { nev: 'Voltrack', sor: 'VPN-hálózat üzemeltetése, AI-fejlesztés' },
      { nev: 'Rollin Technologies', sor: 'szoftver szállodai roller- és kerékpárbérléshez (csapatmunka)', href: 'https://rollindocking.com/hotel' },
      { nev: 'DomInterior', sor: 'portfólióoldal fejlesztése', href: 'https://dominterior.hu/', nyelv: 'hu' },
      { nev: 'Lélek & Nyelv', sor: 'bemutatkozó oldal, tervezés és üzemeltetés', href: 'https://lelekesnyelv.hu/', nyelv: 'hu' },
    ],
    /**
     * Who the visitor talks to, and how the work goes (the facelift of 2026-12-16: the "bemutatkozás" and "hogyan dolgozom" of the owner's content list). The home page's name links here (#benjamin, `rolamHorgony`).
     * Written from the owner's own words in the survey (2026-12-16: "a rendetlen dolgot használható rendszerré rakom"; his process "megértés, rendbe rakás, egyszerűsödés"); approved by him on 2026-12-16 (text card: "Mind mehet így").
     * After the sentence stands the approved line on working alone (src/content/munkaim.ts, EVEK.zaro), and step 2 is the approved sentence that stood under the first-message question.
     * Steps 1 and 2 follow the paid assessment (the owner's decision of 2026-12-21) since the text PR of 2026-12-22.
     */
    /** The anchor of "Kivel beszél" (the home page's name links to it): the owner's name, the same in both languages (check:nyelv holds the pages' ids equal; the review of 2026-12-16 found the Hungarian #rolam in an English address). */
    rolamHorgony: 'benjamin',
    rolamCim: 'Kivel beszél',
    rolam: 'Ott Benjámin vagyok, villamosmérnök. Azt szeretem, amikor egy szétszórt, kézzel vitt munkából használható rendszer lesz, és utána tényleg használják.',
    lepesekCim: 'Hogyan dolgozom',
    lepesek: [
      { cim: 'Megértem', szoveg: 'Megnézem, hogyan dolgozik most, és hol akad el a munka. Egyedi munkánál ez a fizetős Műszaki felmérés.' },
      { cim: 'Rendbe rakom', szoveg: 'Nagyobb munkánál először egy kisebb, már használható változat készül.' },
      { cim: 'Egyszerűsítem', szoveg: 'Addig csiszolom, amíg magától megy.' },
    ],
  },
} as const

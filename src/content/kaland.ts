// The strings of the adventure world ("Kaland").
//
// Two kinds of string live here, marked as follows:
//   J  approved wording of the live site: IMPORTED from where it lives, never retyped, so the world and the page cannot drift apart.
//   Ú  wording typed here for the world (a proposal when it is written). Whether the owner has approved it is the list PANEL_UJ_SZOVEGEK in panelek.ts: empty now (he approved the strings that
//      were on it word for word on 2026-12-08, and the Menetrend heading and exit words on 2026-12-09). New or changed Ú wording goes on that list first and waits there for his approval. The world's bundle: the home page links it.
// A number that is data is never typed in a sentence: the readouts, the shift's clock times and the twin's range sentence are functions of src/content/mintak.ts.
import { HIVAS_LEVEL, VALASZIDO, VALLALKOZO, levelCim } from './alapadatok.ts'
import { JEL } from './fooldal.ts'
import { GEPADAT_MAX, GEPADAT_MIN, MINTAK, gepadatIdo } from './mintak.ts'
import { gepadatOlvasat, percOra, szam } from './gepadat-olvasat.ts'
import { RETEG } from './retegek.ts'

const NBSP = '\u{a0}'

const HONLAP_BLOKK_SABLON = '{sor}. sor, {oszlop}. oszlop: az eredeti kép {x0}\u{2013}{x1}. és {y0}\u{2013}{y1}. képpontja közötti terület átlagszíne.'

function sablonTolt(sablon: string, ertekek: Record<string, number>): string {
  return sablon.replace(/\{(\w+)\}/g, (_, k: string) => String(ertekek[k] ?? ''))
}

const HONLAP_PAR = JEL.nyito.parok.find((p) => p.id === 'honlap')
const GEPADAT_PAR = JEL.nyito.parok.find((p) => p.id === 'gepadat')
const GEPADAT_MUNKA = JEL.munkak.tetelek.find((m) => m.id === 'adatgyujto')
const HONLAP_MUNKA = JEL.munkak.tetelek.find((m) => m.id === 'lelek-es-nyelv')
if (!HONLAP_PAR || !GEPADAT_PAR || !GEPADAT_MUNKA || !HONLAP_MUNKA) throw new Error('kaland: the first screen no longer has the Honlap or the Gépadat pair')

if (typeof VALASZIDO !== 'string') throw new Error('kaland: the response time is no longer a plain sentence')

const { gepadat, honlap } = MINTAK
const EGYSEG = `${NBSP}${gepadat.egyseg}`
/** The shift as the demo labels it: from the first reading to the demo's own shift-change announcement. */
const MUSZAK = `${percOra(gepadat.kezdetPerc)}\u{2013}${percOra(gepadat.muszakValtas.perc)}`

export const KALAND = {
  /** Controls and states (section 4.1). All Ú. */
  vezerlok: {
    /** The world's region name; the canvas itself is aria-hidden and the twin is the accessible copy. */
    nev: 'Térbeli nézet',
    /** The exit key; `billentyu` is its keyboard sign, and `nev` starts with the visible label so speech-input users can say what they see (WCAG 2.5.3). */
    kilepes: { felirat: 'Sima nézet', nev: 'Sima nézet: kilépés a térbeli nézetből', billentyu: 'Esc' },
    nyugodt: { felirat: 'Nyugodt', nev: 'Nyugodt nézet' },
    ut: 'Az út',
    csuszka: 'Mélység (idő)',
    betoltes: 'Betöltés',
    hiba: 'A térbeli nézet most nem indult el. Az oldal így is teljes.',
    /** The way back inside the error box (distinct from the header's exit key so the two are never confused). */
    hibaKilepes: 'Vissza az oldalra',
  },
  /** Ú: the world home page (plan "Kaland: a világ mint főoldal", stage 1): the scroll hint, the key back into the world, the names of the two stops that are not chapters. */
  fooldal: {
    gorgess: 'Görgess',
    vissza: 'Vissza a világba',
    megallok: { nyitas: 'Kezdőlap' },
    /** Ú: the opening's picture (src/vilag/jelfutas.ts): the three stations' captions under it and what the probe says over each (a visual aid, aria-hidden; the H1 and the subline carry the words). */
    jelfutas: {
      cimkek: ['01 \u{b7} JEL', '02 \u{b7} ADAT', '03 \u{b7} OLDAL'] as const,
      szonda: ['JEL \u{b7} NYERS', 'ADAT \u{b7} TISZTA JEL', 'OLDAL \u{b7} A JEL VÉGE'] as const,
    },
  },
  /** Ú: the chapter games' page controls (stage 4): the labels of the panel controls. All Ú. */
  jatek: {
    /** The Honlap panel's sample button, original picture disclosure and block sentence. All Ú. */
    honlap: {
      gomb: 'Kérek egy mintát',
      kep: 'Az eredeti kép',
      sablon: HONLAP_BLOKK_SABLON,
      /** The block sentence: `sablon` filled with sor + 1, oszlop + 1 (rows and columns count from 1), t.x0, t.x1 - 1, t.y0, t.y1 - 1 (the first and last pixel). */
      blokk: (sor: number, oszlop: number, t: { x0: number; x1: number; y0: number; y1: number }): string =>
        sablonTolt(HONLAP_BLOKK_SABLON, { sor: sor + 1, oszlop: oszlop + 1, x0: t.x0, x1: t.x1 - 1, y0: t.y0, y1: t.y1 - 1 }),
    },
  },
  /**
   * The contact line the world never hides (the link at the foot of every chapter), and chapter 5, "Kapcsolat" (section 4.7). J: "Levelet írok", the address, the response time, the talk request and the
   * heading question are the live page's own, imported; the chapter's name is the page's own nav word. The address is real text and a real link here and in the twin: the particles of chapter 5 only draw it.
   */
  kapcsolat: {
    felirat: JEL.kapcsolat.link,
    href: `mailto:${VALLALKOZO.email}`,
    cim: JEL.nav.kapcsolat,
    /** The address (J). */
    adat: VALLALKOZO.email,
    /** The page's own heading question for its contact end (J). */
    mondat: JEL.kapcsolat.cim,
    valaszido: VALASZIDO,
    beszelgetes: { felirat: HIVAS_LEVEL.felirat, href: levelCim(HIVAS_LEVEL) },
    /**
     * Ú: the four-field form next to the mailto (Látványpékség v1, brief item 7). Version 1 composes the mail in the visitor's own mail program (nothing leaves the page, so no privacy notice is needed
     * yet); an endpoint comes later, the owner's decision. The labels, the button, the note, the sentence after the press and the mail's subject. The "Honnan hallott rólam?" field is optional.
     */
    urlap: {
      cim: 'Üzenet űrlappal',
      nev: 'Név',
      email: 'E-mail-cím',
      miben: 'Miben segíthetek?',
      honnan: 'Honnan hallott rólam?',
      nemKotelezo: 'nem kötelező',
      gomb: 'Levél összeállítása',
      megjegyzes: 'A levél a saját levelezőprogramjában nyílik meg, onnan Ön küldi el. Amíg el nem küldi, semmi nem kerül hozzám.',
      kesz: 'A levelezőprogramja megnyílik a kész levéllel. Ha nem, írjon a fenti címre.',
      targy: 'Megkeresés az oldalról',
    },
  },
  /** Chapter 1, "Gépadat" (section 4.3). The title, the simulated notice and the link are J; the sentence and the readout format are Ú. */
  gepadat: {
    cim: GEPADAT_PAR.kulcs,
    szimulalt: JEL.nyito.gepadat.szimulalt,
    mondat: `A bemutató ${gepadat.gep} gépének orsóhőmérséklete a délelőtti műszakban (${MUSZAK}), percenként.`,
    /** The live readout under the camera, "7:42 · 52,3 °C": the clock and the number come from the series. */
    olvasat: (i: number): string => gepadatOlvasat(i, gepadat.ertekek[i], gepadat.kezdetPerc),
    /**
     * The labels hung in the scene (all Ú): the clock of an hour, the value at an hour, the maximum and the minimum with their times, and the end of the run where the demo announces the
     * shift change. Every one is a function of the series; the twin lists the same strings (`ikerCim` and the lines hud.ts builds from these), so a label's fact is never only in the picture.
     */
    feliratok: {
      ora: (i: number): string => gepadatIdo(i),
      ertek: (i: number): string => `${szam(gepadat.ertekek[i])}${EGYSEG}`,
      csucs: (i: number): string => `csúcs ${szam(gepadat.ertekek[i])}${EGYSEG} \u{b7} ${gepadatIdo(i)}`,
      melypont: (i: number): string => `mélypont ${szam(gepadat.ertekek[i])}${EGYSEG} \u{b7} ${gepadatIdo(i)}`,
      muszakvaltas: `${percOra(gepadat.muszakValtas.perc)} műszakváltás`,
      /** The picture's dimension lines (they are the chapter 2 labels, kept with the others because they hang in the same scene): the blocks across and down. */
      szeles: `${honlap.racs.oszlop}${NBSP}blokk`,
      magas: `${honlap.racs.sor}${NBSP}blokk`,
    },
    /** The heading of the twin's list of those facts (Ú). */
    ikerCim: 'Az óránkénti mérések és a szélsőértékek',
    /** The twin's range sentence; both numbers are computed from the series. */
    ikerOsszegzes: `Az orsóhőmérséklet ${MUSZAK.replace('\u{2013}', ' és ')} között ${szam(GEPADAT_MIN)} és ${szam(GEPADAT_MAX)}${EGYSEG} között mozgott. ${JEL.nyito.gepadat.szimulalt}`,
    link: GEPADAT_MUNKA.link,
  },
  /** Chapter 2, "Honlap" (section 4.4). The title, the sentence, the alt text and the link are J; the sample note and the readout are Ú. */
  honlap: {
    cim: HONLAP_PAR.kulcs,
    mondat: HONLAP_PAR.mondat,
    alt: JEL.nyito.honlap.kep.alt,
    minta: 'A kép mintákból áll: mindegyik az oldalkép egy kis részének átlagszíne.',
    /** The twin's sentence for the two dimension lines drawn beside the picture (the same two strings as their labels) (Ú). */
    meretek: `A kép ${honlap.racs.oszlop}${NBSP}blokk széles és ${honlap.racs.sor}${NBSP}blokk magas.`,
    olvasat: `A kliens honlapja \u{b7} ${honlap.racs.oszlop} \u{d7} ${honlap.racs.sor} blokk \u{b7} ${honlap.racs.oszlop * honlap.racs.sor} minta`,
    link: HONLAP_MUNKA.link,
  },
  /**
   * Chapter 3, "Munkák": the works station (owner decision 2026-12-01, "A munkák a világban"). All J: the home page's own works in the controller's order (title, sentence, picture alt, the
   * "Próbálja ki" or live-site link: fooldal.ts FOOLDAL_MUNKAK), the section's own words, and the Rétegek sheet names for the layers a screen peels into.
   */
  munkak: {
    cim: JEL.nav.munkak,
    mondat: JEL.munkak.cim,
    tetelek: JEL.munkak.tetelek,
    retegek: RETEG.nevek,
    mind: JEL.munkak.mind,
  },
  /**
   * Chapter 4, "Menetrend" (Látványpékség v1, owner decision 2026-12-03; renamed from "Bizalom" on the owner's card pick 2026-12-09): the small scene of five nodes on a line, one per step of a job, which
   * forks after the last step (src/vilag/bizalom.ts). The chapter's name is the owner's pick; its heading is Ú, approved on 2026-12-09 (the stop's words are src/content/hat-megallo.ts `BIZALOM`, which takes these two from here,
   * so the hud and the page say the same).
   */
  bizalom: {
    cim: 'Menetrend',
    mondat: 'Öt lépés a levéltől a döntésig.',
  },
} as const

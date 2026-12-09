// The words of the three stops Látványpékség v1 adds to the route (owner decisions 2026-12-02 "Hat megálló, ahogy javaslom" and 2026-12-03 "A meglévő jelenetek"): Eset (the Lélek & Nyelv case),
// Bizonyíték (two areas, the proof of each, what it means for the customer; it stands where "Évek" stood) and Bizalom (who it is for and who it is not for, the way a job goes).
//
// Two kinds of string live here, as in kaland.ts:
//   J  approved wording of the live site, IMPORTED from where it lives and never retyped (src/content/munkak.ts, tapasztalat.ts, munkaim.ts, csomagok.ts, the segment pages), so this stop and the
//      page cannot drift apart. A sentence taken out of an approved paragraph is cut with `mondatok` (it throws if the paragraph changes shape, so a rewording fails the build, not the page).
//   Ú  wording typed here: the labels, the headings, the order, the composed lines. The owner approved them word for word on 2026-12-08; src/content/panelek.ts keeps the approval status of every one
//      (PANEL_UJ_SZOVEGEK is the list still waiting, PANEL_JOVAHAGYOTT the approved ones).
// No number is typed here: the price is an amount of src/data/pricing.ts (through belepok.ts), the time is the package page's own sentence, the eight working days are the approved fee sentence's own.
import { KARTYA_SZOVEG } from './bemutatok.ts'
import { BELEPOK } from './belepok.ts'
import { CSOMAGOK_LAB } from './csomagok.ts'
import { KALAND } from './kaland.ts'
import { ELO_FELIRAT, MUNKAK, teny, type MunkaId } from './munkak.ts'
import { EVEK } from './munkaim.ts'
import { BEMUTATKOZO } from './szegmensek/bemutatkozo.ts'
import { GEPKONYV, GYARTO_FELEL } from './szegmensek/gepkonyv.ts'
import { LAPSZABASZAT } from './szegmensek/lapszabaszat.ts'
import { TERMEKLEIRAS } from './szegmensek/termekleiras.ts'
import { TERULETEK } from './tapasztalat.ts'

/** The sentences of an approved paragraph, in order; `db` of them or an error. */
function mondatok(szoveg: string, db: number): string[] {
  const ki = szoveg.split(/(?<=\.)\s+/).filter(Boolean)
  if (ki.length !== db) throw new Error(`hat-megallo: a(z) "${szoveg.slice(0, 40)}…" bekezdés ${ki.length} mondat, ${db} kellene`)
  return ki
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Eset
const ESET_MUNKA = 'lelek-es-nyelv' as const satisfies MunkaId
const LELEK = MUNKAK.find((m) => m.id === ESET_MUNKA)
if (!LELEK?.feladat || !LELEK.amitCsinaltam || !LELEK.amitKap) throw new Error('hat-megallo: a /munkaim/ oldal Lélek & Nyelv blokkjának hiányzik a feladat, az „amit csináltam” vagy az „amit kap” sora')

/**
 * The case: one real client work, the Lélek & Nyelv site (the client's consent to the name, the picture and the live link is recorded, 2026-11-06). The three rows are the /munkaim/ page's own
 * approved sentences (J); their labels are Ú. There is no number and no quotation in the result row: there is no sourced value for either. A second case needs the client's written consent first.
 */
export const ESET = {
  /** Ú: the stop's short name in the rail and the label's lead word. */
  megallo: 'Példa',
  /** J: the kind of the work ("Ügyfélmunka"), the client's name as the work's facts hold it. */
  fajta: LELEK.fajta,
  cim: LELEK.nev,
  /** The three rows: Ú label, J sentence. */
  sorok: [
    { cimke: 'Kihívás', szoveg: LELEK.feladat },
    { cimke: 'Megoldás', szoveg: LELEK.amitCsinaltam },
    { cimke: 'Eredmény', szoveg: LELEK.amitKap },
  ] as const,
  /** The package that looks like this work: its name and price (an amount of pricing.ts) and its time (the package page's sentence). Ú: the "Ilyen csomag" label; the time label is the cards' own (J). */
  csomag: {
    cimke: 'Ilyen csomag',
    nev: BELEPOK.bemutatkozo.nev,
    ar: BELEPOK.bemutatkozo.ar,
    /** J: the cards' own "Idő" (src/content/bemutatok.ts, approved 2026-12-02). */
    idoCimke: KARTYA_SZOVEG.ido,
    ido: BEMUTATKOZO.belepo.ido,
  },
  /** Ú: the button that writes the mail (the package page's own prefilled mail); J: the live-site button and its address. */
  gomb: 'Ilyen oldalt szeretnék',
  level: BEMUTATKOZO.kapcsolat.level,
  elo: { felirat: ELO_FELIRAT, href: teny(ESET_MUNKA).href },
} as const

// ---------------------------------------------------------------------------------------------------------------------------------
// Bizonyíték
/** The proofs of each area, in the order the stop shows them: a demo to try, a team work, a client work (each opens on a click; the kind and the name are the work's own facts, J). */
const BIZONYITEKOK: Readonly<Record<string, readonly MunkaId[]>> = {
  villamosmernok: ['adatgyujto', 'rollin'],
  szoftverfejleszto: ['lelek-es-nyelv', 'lapszabaszat'],
}

interface Bizonyitek {
  id: MunkaId
  fajta: string
  nev: string
  href: string
  kulso: boolean
  /** The demo's data are simulated: its row says so (the notice of src/content/kaland.ts, J). */
  szimulalt: boolean
}

export interface Terulet {
  id: string
  /** J: the area's name, and its approved paragraph cut into the sentence that says what it is and the one that says what it means for the customer. */
  cim: string
  mit: string
  jelentes: string
  bizonyitekok: Bizonyitek[]
}

/**
 * The area of work, the proof and what it means for the customer ("Évek" without the years: Benjámin's decisions of 2026-11-04/05, no CV and no employer). Every sentence is approved text of the /munkaim/
 * "Évek" section (tapasztalat.ts, munkaim.ts); the headings and the column words are Ú.
 */
export const BIZONYITEK = {
  /** Ú: the stop's short name in the rail, its heading, and the two words over each area's lists. */
  megallo: 'Munkák',
  cim: 'Két terület, egy kéz.',
  bizonyitekCimke: 'Munkáim',
  jelentesCimke: 'Mit jelent Önnek',
  teruletek: TERULETEK.map((t): Terulet => {
    const [mit, jelentes] = mondatok(t.reszlet, 2)
    const lista = BIZONYITEKOK[t.id]
    if (!lista) throw new Error(`hat-megallo: a(z) ${t.id} területnek nincs bizonyítéka`)
    return {
      id: t.id,
      cim: t.cim,
      mit,
      jelentes,
      bizonyitekok: lista.map((id) => {
        const m = teny(id)
        return { id, fajta: m.fajta, nev: m.nev, href: m.href, kulso: m.href.startsWith('http'), szimulalt: id === 'adatgyujto' }
      }),
    }
  }),
  /** J: the closing sentence of the "Évek" section. */
  zaro: EVEK.zaro,
} as const

// ---------------------------------------------------------------------------------------------------------------------------------
// Bizalom
/** The portrait: only a real file may stand here. There is none yet, so the stop shows no portrait and no placeholder (the owner sends it; the suggested date is 2027-01-12). */
export const PORTRE: { fajl: string; alt: string; szelesseg: number; magassag: number } | null = null

/** The first sentence of an approved paragraph (a step's text: the ÁSZF-based sentence stays word for word). */
const elsoMondat = (szoveg: string): string => szoveg.split(/(?<=\.)\s+/)[0]!

/** The approved sentence about the decision after the first part (the ÁSZF's payment paragraph): the last step's line, and the note of the exit's "way out" in the world. */
const DONTES_MONDAT = elsoMondat(CSOMAGOK_LAB.fizetes)

/**
 * Who it is for (each segment's own addressee, J, and what it gets: Ú), who it is not for (the approved "I do not take this on" sentences, J, and one composed from the package's exclusions, Ú), and the five
 * steps of a job with their times. The steps' times and words are the approved ones where a sentence exists (the response time, the fixed fee before the work, the eight working days after the first part); the
 * rest is Ú. Telephone, CV and capacity do not appear: Benjámin's decisions.
 */
export const BIZALOM = {
  /** The stop's short name in the rail and its heading come from the world's strings (KALAND.bizalom): the hud names the chapter with them too. */
  megallo: KALAND.bizalom.cim,
  cim: KALAND.bizalom.mondat,
  kinekValoCimke: 'Kinek való',
  kinekNemCimke: 'Kinek nem',
  folyamatCimke: 'Hogyan megy',
  /** Who it is for: the addressee is J (the segment page's own word), what it gets is Ú. */
  kinekValo: [
    { kinek: TERMEKLEIRAS.hos.kinek, mit: 'termékleírás a meglévő adatokból' },
    { kinek: GEPKONYV.hos.kinek, mit: 'digitális gépkönyv QR-kóddal' },
    { kinek: LAPSZABASZAT.hos.kinek, mit: 'online megrendelőlap' },
    { kinek: BEMUTATKOZO.hos.kinek, mit: 'bemutatkozó oldal a tervtől az üzemeltetésig' },
  ] as const,
  /** Who it is not for: two approved sentences (J) and one composed from the package's exclusions (Ú). */
  kinekNem: [TERMEKLEIRAS.csomagMondatok[0]!, GYARTO_FELEL, 'Termékfotót, árazást vagy fordítást keres: a termékleírás-csomag nem tartalmazza.'] as readonly string[],
  /** The way a job goes: when (Ú), what (Ú) and a line (J where a sentence exists, Ú otherwise). */
  lepesek: [
    { mikor: '0. nap', cim: 'Levelet ír', szoveg: 'Röviden: mi működjön, és mi kerüljön képernyőre.' },
    // no line under step 2: "Nincs közvetítő: Ön velem beszél." repeated the closing sentence of the Bizonyíték stop right above it (owner list T5 (a), 2026-12-04)
    { mikor: 'A következő munkanap végéig', cim: 'Válaszolok' },
    // the time label follows the approved line under it, "E-mailben egyeztetett időpontra." (owner list T5 (b), 2026-12-04: it said "Ön választ időpontot")
    { mikor: 'Időpontot egyeztetünk', cim: '15 perces beszélgetés', szoveg: 'E-mailben egyeztetett időpontra.' },
    { mikor: 'A munka előtt', cim: 'Fix díjas ajánlat', szoveg: elsoMondat(CSOMAGOK_LAB.dij) },
    { mikor: 'Az első rész átadása után', cim: 'Első rész, majd döntés', szoveg: DONTES_MONDAT },
  ] as readonly { mikor: string; cim: string; szoveg?: string }[],
  /**
   * The exit after the last step (owner pick 2026-12-09, concept B "Menetrend kijárattal"): the line forks into the way on and the way out. The two words are Ú, approved on 2026-12-09; the note under the way out is the approved
   * sentence of the last step, word for word (it is drawn in the world only; the plain page and the phone show it once, under the step).
   */
  kijarat: { tovabb: 'Folytatjuk', megall: 'Nem folytatja', jegyzet: DONTES_MONDAT },
} as const

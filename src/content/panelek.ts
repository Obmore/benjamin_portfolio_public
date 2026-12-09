// The information panels of the world home page (stage 3): what each world stop's panel says, as data.
// Every string is imported from src/content/ (KALAND, JEL, the demo cards); nothing here is new wording. The components in src/site/fooldal/VilagMegallok.tsx only render these.
import { formatHuf } from '../data/pricing.ts'
import { NYELV } from './nyelv.ts'
import { KARTYA_SORREND, KARTYA_SZOVEG } from './bemutatok.ts'
import { kartyaSzovegek } from './bemutatok-kartya.ts'
import { JEL } from './fooldal.ts'
import { BIZALOM, BIZONYITEK, ESET } from './hat-megallo.ts'
import { KALAND } from './kaland.ts'

/**
 * The six stops of the route in reading order (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03): Nyitás, Bemutatók (the ribbon of the real trace), Eset (the Lélek & Nyelv block mosaic; the stop's
 * id stays `honlap`, like the chapter's and the game's), Bizonyíték (the works station's screens, one stop for the five), Bizalom (the small scene of five nodes) and Kapcsolat (the address).
 */
const MINDEN_MEGALLO = ['nyitas', 'bemutatok', 'honlap', 'bizonyitek', 'bizalom', 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

export const MEGALLOK: readonly MegalloId[] = MINDEN_MEGALLO

const G = KALAND.gepadat
const H = KALAND.honlap
const NBSP = ' '
const E = ESET
const B = BIZONYITEK
const Z = BIZALOM
/** The Eset package's price as the stop prints it (an amount of src/data/pricing.ts and the package's suffix). */
const ESET_AR = `${formatHuf(E.csomag.ar.osszeg, NYELV, NBSP)}${E.csomag.ar.utotag}`

/**
 * The Ú strings a panel renders: wording typed for the world that the owner has not approved yet. It was EMPTY from 2026-12-08, when the owner approved every string that had stood here word for word
 * (earlier approvals: the 2026-12-04 list, the Bemutatók column's lead on 2026-12-07, the five words of 2026-12-08; the rest on 2026-12-08 "Igen, mind jó szó szerint"). New or changed wording goes on this
 * list first, in the same commit, and moves to PANEL_JOVAHAGYOTT when the owner approves it. The preview may show what is on this list; a replay into the production repository waits until it is empty again.
 * scripts/vilag-panelek.test.mjs fails if a panel renders a string that is on neither list.
 * Since 2026-12-09 (the Menetrend stop, concept B): its heading and the two words of the exit. The stop's name "Menetrend" is the owner's own pick on a decision card and stays approved.
 */
export const PANEL_UJ_SZOVEGEK: readonly string[] = [Z.cim, Z.kijarat.tovabb, Z.kijarat.megall]

/** The approved strings the world panels render: the J strings imported from the live page's content, then the wording typed for the world that the owner approved (2026-12-04 .. 2026-12-08). Listed so the test can tell every rendered string's status. */
export const PANEL_JOVAHAGYOTT: readonly string[] = [
  // Wording typed for the world and approved by the owner (see PANEL_UJ_SZOVEGEK): the groups below kept their comments from the time they were proposals
  // the Bemutatók stop: its short name in the rail, and the caption of the ribbon behind the cards (what it is: the sentence is Ú, the simulated notice after it is J)
  KARTYA_SZOVEG.megallo,
  G.mondat,
  // the Bemutatók column's lead (concept B "Szalag", 2026-12-07): the docked accordion's variant of the cards' lead, which does not call the rows cards (world only; the page keeps the approved one)
  KARTYA_SZOVEG.bevezetoVilag,
  // the Eset stop (the Honlap stop's id): its short name, the three row labels (the sentences under them are the /munkaim/ page's own: J), the package label and the mail button
  E.megallo,
  ...E.sorok.map((r) => r.cimke),
  E.csomag.cimke,
  E.gomb,
  // the Bizonyíték stop: its short name, heading and the two words over each area's lists
  B.megallo,
  B.cim,
  B.bizonyitekCimke,
  B.jelentesCimke,
  // the Menetrend stop (it was Bizalom until 2026-12-09): its name (src/content/kaland.ts, the owner's pick), the three list headings, what each addressee gets, the composed "not for" line, and the steps' times, names and lines that are not approved sentences (its heading and the exit's two words are on PANEL_UJ_SZOVEGEK)
  Z.megallo,
  Z.kinekValoCimke,
  Z.kinekNemCimke,
  Z.folyamatCimke,
  ...Z.kinekValo.map((k) => k.mit),
  Z.kinekNem[2]!,
  ...Z.lepesek.flatMap((l) => [l.mikor, l.cim]),
  ...Z.lepesek.slice(0, 3).flatMap((l) => (l.szoveg ? [l.szoveg] : [])),
  // the Honlap game control: its button, the original picture summary, and the template of every sentence its output can show
  KALAND.jatek.honlap.gomb,
  KALAND.jatek.honlap.kep,
  KALAND.jatek.honlap.sablon,
  H.minta,
  H.meretek,
  // the Kapcsolat stop's form (brief item 7, version 1: the mail is composed in the visitor's own mail program)
  ...Object.values(KALAND.kapcsolat.urlap),
  // the Bemutatók stop: the cards' own wording, names, sentences, prices and times (src/content/bemutatok.ts, approved 2026-12-02), the ribbon's simulated-data notice and the line to the packages
  ...kartyaSzovegek(KARTYA_SORREND),
  G.szimulalt,
  JEL.partnerek.ajanlat,
  JEL.partnerek.link.felirat,
  // the Eset stop: the work's kind and name, the /munkaim/ page's three sentences, the package's name, price and time, and the live-site button
  E.fajta,
  E.cim,
  ...E.sorok.map((r) => r.szoveg),
  E.csomag.nev,
  ESET_AR,
  ...(typeof E.csomag.ido === 'string' ? [E.csomag.ido] : []),
  E.csomag.idoCimke,
  E.elo.felirat,
  // the Bizonyíték stop: each area's name and two approved sentences, each proof's kind and name, and the closing sentence of the "Évek" section
  ...B.teruletek.flatMap((t) => [t.cim, t.mit, t.jelentes, ...t.bizonyitekok.flatMap((b) => [b.fajta, b.nev])]),
  B.zaro,
  // the Bizalom stop: each addressee's own word, the two approved "not for" sentences, and the two approved step lines
  ...Z.kinekValo.map((k) => k.kinek),
  Z.kinekNem[0]!,
  Z.kinekNem[1]!,
  ...Z.lepesek.slice(3).flatMap((l) => (l.szoveg ? [l.szoveg] : [])),
  // the exit's note under "Nem folytatja": the last step's approved sentence again (the world draws it by the way out; the page shows it once)
  Z.kijarat.jegyzet,
]

// The information panels of the world home page (stage 3, docs/vilag-panelek.md §4): what each world stop's panel says, as data.
// Every string is imported from src/content/ (KALAND, JEL, the demo cards); nothing here is new wording. The components in src/site/fooldal/VilagMegallok.tsx only render these.
import { KARTYA_SORREND, KARTYA_SZOVEG } from './bemutatok.ts'
import { kartyaSzovegek } from './bemutatok-kartya.ts'
import { JEL } from './fooldal.ts'
import { KALAND } from './kaland.ts'
import { ALLOMAS_MUNKAK } from './munkak.ts'

/** The works station's stops, one per work in the station's order (src/content/munkak.ts `ALLOMAS_MUNKAK`). */
export const MUNKA_MEGALLOK = ALLOMAS_MUNKAK.map((id) => `munka-${id}` as const)
export type MunkaMegalloId = (typeof MUNKA_MEGALLOK)[number]
/** The stops of the route in reading order (Látványpékség v1, owner decision 2026-12-03: Évek, Pályázat and the Partnerek name list are not stops any more). */
const MINDEN_MEGALLO = ['nyitas', 'bemutatok', 'honlap', ...MUNKA_MEGALLOK, 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

export const MEGALLOK: readonly MegalloId[] = MINDEN_MEGALLO

const G = KALAND.gepadat
const H = KALAND.honlap
const M = KALAND.munkak
/** The works the station's stops show, in the station's order (each one is a work of the home page, so its words are the home page's own: J). */
const ALLOMAS_TETELEK = ALLOMAS_MUNKAK.map((id) => M.tetelek.find((t) => t.id === id)).filter((t) => t !== undefined)

/**
 * Every Ú string (a proposal the owner has not approved, see the header of kaland.ts) that a panel renders. Stage 7 (the live switch) is the owner's approval of exactly this list;
 * scripts/vilag-panelek.test.mjs fails if a panel renders an Ú string that is missing here.
 */
export const PANEL_UJ_SZOVEGEK: readonly string[] = [
  // the Bemutatók stop: its short name in the rail, and the caption of the ribbon behind the cards (what it is: the sentence is Ú, the simulated notice after it is J)
  KARTYA_SZOVEG.megallo,
  G.mondat,
  // the Honlap game control: its button, the original picture summary, and the template of every sentence its output can show
  KALAND.jatek.honlap.gomb,
  KALAND.jatek.honlap.kep,
  KALAND.jatek.honlap.sablon,
  H.minta,
  H.meretek,
  // the Kapcsolat stop's form (brief item 7, version 1: the mail is composed in the visitor's own mail program)
  ...Object.values(KALAND.kapcsolat.urlap),
]

/** The approved (J) strings the world panels render: imported from the live page's content, listed so the test can tell every rendered string's status. */
export const PANEL_JOVAHAGYOTT: readonly string[] = [
  // the Bemutatók stop: the cards' own wording, names, sentences, prices and times (src/content/bemutatok.ts, approved 2026-12-02), the ribbon's simulated-data notice and the line to the packages
  ...kartyaSzovegek(KARTYA_SORREND),
  G.szimulalt,
  JEL.partnerek.ajanlat,
  JEL.partnerek.link.felirat,
  H.cim,
  H.mondat,
  H.link.felirat,
  M.cim,
  ...ALLOMAS_TETELEK.flatMap((t) => [t.cim, t.mondat, t.link.felirat]),
]

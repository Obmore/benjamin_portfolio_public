// The information panels of the world home page (stage 3, docs/vilag-panelek.md §4): what each world stop's panel says, as data.
// Every string is imported from src/content/ (KALAND, JEL, EVEK); nothing here is new wording. The components in src/site/fooldal/Megallo.tsx only render these.
// The scene's hung labels and the old text twin (hud.ts `ikerEpit`) said the same facts; the panels are now the one accessible copy of them.
import { JEL } from './fooldal.ts'
import { KALAND } from './kaland.ts'
import { PALYAZAT_BE } from './kapcsolok.ts'
import { MINTAK } from './mintak.ts'
import { ALLOMAS_MUNKAK } from './munkak.ts'
import { PALYAZAT } from './palyazat.ts'

/** The works station's stops, one per work in the station's order (src/content/munkak.ts `ALLOMAS_MUNKAK`). */
export const MUNKA_MEGALLOK = ALLOMAS_MUNKAK.map((id) => `munka-${id}` as const)
export type MunkaMegalloId = (typeof MUNKA_MEGALLOK)[number]
/** The stops of the route in reading order (§4). `partnerek` has no scene of its own; it sits just before the hand-over into Kapcsolat begins (after the Pályázat rest, or after the Évek rest in a build without Pályázat; src/site/vilag-fooldal/utvonal.ts `partnerekHely`). */
const MINDEN_MEGALLO = ['nyitas', 'gepadat', 'honlap', ...MUNKA_MEGALLOK, 'evek', 'palyazat', 'partnerek', 'kapcsolat'] as const
export type MegalloId = (typeof MINDEN_MEGALLO)[number]

/** The stops of a build; without the Pályázat chapter every other stop in the same order. */
export function megallokLista(palyazat: boolean): readonly MegalloId[] {
  return palyazat ? MINDEN_MEGALLO : MINDEN_MEGALLO.filter((id) => id !== 'palyazat')
}

export const MEGALLOK: readonly MegalloId[] = megallokLista(PALYAZAT_BE)

const E = MINTAK.gepadat.ertekek
const N = E.length
/** The hour marks of the run, the same rule the route uses (src/vilag/palya.ts `oraIdx`; scripts/vilag-panelek.test.mjs keeps them equal): every full demo hour, then the last sample. */
const ORA_IDX: readonly number[] = [...E.map((_, i) => i).filter((i) => (MINTAK.gepadat.kezdetPerc + i) % 60 === 0), N - 1]
const I_MAX = E.indexOf(Math.max(...E))
const I_MIN = E.indexOf(Math.min(...E))

const f = KALAND.gepadat.feliratok
/**
 * The Gépadat panel's list: one line per hour (clock · value), the end of the run as the demo's shift change, then the maximum and the minimum with their times. The same strings as the scene's
 * hung labels. The two dimension labels (`szeles`, `magas`) are not here: they are facts of the picture and the Honlap panel says them in `KALAND.honlap.meretek` (§4, "Dimensions, one place").
 */
export const GEPADAT_SOROK: readonly string[] = [
  ...ORA_IDX.map((i) => (i === N - 1 ? f.muszakvaltas : `${f.ora(i)} \u{b7} ${f.ertek(i)}`)),
  f.csucs(I_MAX),
  f.melypont(I_MIN),
]

/** The indices behind the panel's list, exported only for the test that keeps them equal to the route's. */
export const GEPADAT_INDEXEK = { ora: ORA_IDX, max: I_MAX, min: I_MIN } as const

const G = KALAND.gepadat
const H = KALAND.honlap
const V = KALAND.evek
const P = PALYAZAT
const M = KALAND.munkak
/** The works the station's stops show, in the station's order (each one is a work of the home page, so its words are the home page's own: J). */
const ALLOMAS_TETELEK = ALLOMAS_MUNKAK.map((id) => M.tetelek.find((t) => t.id === id)).filter((t) => t !== undefined)

/**
 * Every Ú string (a proposal the owner has not approved, see the header of kaland.ts) that a panel renders. Stage 7 (the live switch) is the owner's approval of exactly this list;
 * scripts/vilag-panelek.test.mjs fails if a panel renders an Ú string that is missing here.
 */
export const PANEL_UJ_SZOVEGEK: readonly string[] = [
  G.mondat,
  G.ikerOsszegzes,
  G.ikerCim,
  ...GEPADAT_SOROK,
  // the Gépadat game control: its label, and the readout its output shows before any input (every other readout it can show has the same Ú format, KALAND.gepadat.olvasat)
  KALAND.jatek.gepadat,
  G.olvasat(0),
  // the Évek game control: its label, the value text of "no row", and the value text of each row, the Ú format KALAND.jatek.evek.sor
  KALAND.jatek.evek.felirat,
  KALAND.jatek.evek.nincs,
  ...V.sorok.map((s) => KALAND.jatek.evek.sor(s.ev, s.terulet)),
  // the Honlap game control: its button, the original picture summary, and the template of every sentence its output can show
  KALAND.jatek.honlap.gomb,
  KALAND.jatek.honlap.kep,
  KALAND.jatek.honlap.sablon,
  H.minta,
  H.meretek,
  V.mondat,
  // the Pályázat panel strings are listed only in a build that has the panel
  ...(PALYAZAT_BE ? [P.cim, P.vallalas, P.ikerCim, ...P.lapok.flatMap((l) => [l.cim, l.mondat]), P.hatar, P.level.nev] : []),
]

/** The approved (J) strings the world panels render: imported from the live page's content, listed so the test can tell every rendered string's status. */
export const PANEL_JOVAHAGYOTT: readonly string[] = [
  G.cim,
  G.link.felirat,
  H.cim,
  H.mondat,
  H.link.felirat,
  M.cim,
  ...ALLOMAS_TETELEK.flatMap((t) => [t.cim, t.mondat, t.link.felirat]),
  V.cim,
  V.tablazat.felirat,
  V.tablazat.ev,
  V.tablazat.terulet,
  ...V.sorok.flatMap((s) => [s.ev, s.terulet]),
  V.zaro,
  JEL.munkak.mind.felirat,
  ...(PALYAZAT_BE ? [P.level.felirat] : []),
]

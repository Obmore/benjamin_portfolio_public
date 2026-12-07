// The contract of the world's chapter mini-games (docs/brief/4-jatekos-reteg.md 2.2): the one file the world, the home page's game module and the copy station all import.
// No imports, no code that runs: importing it can never pull the lazy world into the page, nor the page into the world.

export type JatekId = 'gepadat' | 'honlap' | 'munkak' | 'kapcsolat'

/**
 * One game state change: which game, which item (`null`: nothing chosen, the chapter's default fact), and which side made it (each side ignores its own, so nothing echoes).
 * `munkak`: the world's works station sends the index of the screen a visitor clicked (the station's order, src/content/munkak.ts `ALLOMAS_MUNKAK`); the page scrolls to that work's stop.
 * `munkak` from the page (`forras: 'lap'`): the screens the visitor points at (a Bizonyíték marker or row under the mouse or in focus): `kijeloltek` lists their indices, the world lets the others dim; an empty list or `i: null` ends it.
 * `elonezet`: a preview, not a choice (the world only, Gépadat only: a mouse resting on the ribbon names item `i`; `i: null` ends the preview). The page shows the preview's fact and keeps
 * its control's value; when the preview ends it shows the control's own fact again.
 */
export interface JatekEsemeny {
  jatek: JatekId
  i: number | null
  forras: 'lap' | 'vilag'
  elonezet?: true
  kijeloltek?: readonly number[]
}

/** The name of the DOM event (a CustomEvent on `document` whose `detail` is a `JatekEsemeny`). */
export const JATEK_ESEMENY = 'vilag:jatek'

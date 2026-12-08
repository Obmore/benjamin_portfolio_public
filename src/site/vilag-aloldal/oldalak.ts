// The subpages' live worlds (owner pick 2026-12-08, concept B "Olvasó út"): what each page's world shows. A page names its world with `data-al-vilag` on its root (src/site/pages/).
// The route numbers are copies of the engine's (src/vilag/idovonal.ts), so the controller's own script does not carry the engine's route module; scripts/vilag-aloldal.test.mjs keeps them equal.

/** The route positions the pages use: the Gépadat chapter's rest, the Bizalom chapter's rest, and the works station's stretch with the walk's first and last screen in its own progress. */
export const UTVONAL = {
  gepadat: 0.15,
  bizalom: 0.775,
  munkak: { tol: 0.395, ig: 0.675, a: 0.25, b: 0.74 },
} as const

/** The route position where the works station's camera rests at screen `k` of `db` (the home page's Munkák stops use the same, src/site/vilag-fooldal/utvonal.ts). */
export function munkaP(k: number, db: number): number {
  const m = UTVONAL.munkak
  const i = Math.min(Math.max(Math.round(k), 0), Math.max(db - 1, 0))
  const pl = db <= 1 ? m.a : m.a + ((m.b - m.a) * i) / (db - 1)
  return m.tol + (m.ig - m.tol) * pl
}

/**
 * A subpage's world: the world's object whose parts the page's stops light (`TargyHely.reszek`: the Bizalom line's nodes, the works station's screens), where on the route the camera rests at
 * the page's head and at each part, and where a part's marker stands (a node: its centre; a screen: its anchor, the middle of its top edge).
 */
export interface AloldalVilag {
  targy: 'bizalom' | 'bizonyitek'
  fejP: number
  reszP: (i: number, db: number) => number
  jelolo: 'kozep' | 'horgony'
}

export const ALOLDAL_VILAGOK: Readonly<Record<string, AloldalVilag>> = {
  // /megrendeles/: the Bizalom stop's line, one node per entry of the page's rail, at the chapter's rest place.
  csomagok: { targy: 'bizalom', fejP: UTVONAL.bizalom, reszP: () => UTVONAL.bizalom, jelolo: 'kozep' },
  // /munkaim/: the demo machine's trace at the head (the Gépadat chapter), then the works station, its camera at the screen of the demo or the work being read.
  munkaim: { targy: 'bizonyitek', fejP: UTVONAL.gepadat, reszP: munkaP, jelolo: 'horgony' },
}

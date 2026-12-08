// The subpages' live worlds (owner's word 2026-12-08: the still page's layout, its world less still): what each page's head shows. A page names its world with `data-al-vilag` on its root
// (src/site/pages/). The route numbers are copies of the engine's (src/vilag/idovonal.ts), so the controller's own script does not carry the engine's route module; scripts/vilag-aloldal.test.mjs
// keeps them equal.

/** The route positions the pages use: the Gépadat chapter's rest and the Bizalom chapter's rest. */
export const UTVONAL = {
  gepadat: 0.15,
  bizalom: 0.775,
} as const

/** A subpage's world: the world's object in the head's picture (`TargyHely`: the Bizalom line, the demo machine's trace) and where on the route the camera rests. */
export interface AloldalVilag {
  targy: 'bizalom' | 'gepadat'
  fejP: number
}

export const ALOLDAL_VILAGOK: Readonly<Record<string, AloldalVilag>> = {
  // /megrendeles/: the Bizalom stop's line under the head's rail, one node per entry of the rail, at the chapter's rest place.
  csomagok: { targy: 'bizalom', fejP: UTVONAL.bizalom },
  // /munkaim/: the demo machine's trace in the head's picture (the Gépadat chapter).
  munkaim: { targy: 'gepadat', fejP: UTVONAL.gepadat },
}

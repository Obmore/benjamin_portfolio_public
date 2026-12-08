// The subpages' live worlds (owner pick 2026-12-08, concept B "Olvasó út"): what each page's world shows. A page names its world with `data-al-vilag` on its root (src/site/pages/).

/** A subpage's world: where on the route the camera rests (0 to 1) and the world's object whose parts the page's stops light (the parts are the object's nodes, `TargyHely.reszek`). */
export interface AloldalVilag {
  p: number
  targy: 'bizalom'
}

export const ALOLDAL_VILAGOK: Readonly<Record<string, AloldalVilag>> = {
  // /megrendeles/: the Bizalom stop's line, one node per entry of the page's rail. `p` is the chapter's rest place (src/vilag/idovonal.ts FEJEZETEK; scripts/vilag-aloldal.test.mjs keeps them equal).
  csomagok: { p: 0.775, targy: 'bizalom' },
}

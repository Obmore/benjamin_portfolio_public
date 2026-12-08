// The motion key's word: the home page's control bar (vilag-sav.ts) and the subpages' live world (src/site/vilag-aloldal/) name it the same. In a module of its own, like hang.ts, so that a
// subpage's world script does not pull in the home page's texts.
import { HANG } from './hang'

/** 'Mozgás' is the owner's approved word (2026-12-08, "Igen, mind jó szó szerint"); its state words 'be' and 'ki' are the sound key's, approved with it and once more on their own as "Mozgás be/ki" (2026-12-08, "mehet"). */
export const MOZGAS = {
  felirat: 'Mozgás',
  allapot: HANG.allapot,
} as const

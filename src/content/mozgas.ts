// The motion key's word: the home page's control bar (vilag-sav.ts) and the subpages' live world (src/site/vilag-aloldal/) name it the same. In a module of its own, like hang.ts, so that a
// subpage's world script does not pull in the home page's texts.
import { HANG } from './hang'

/** 'Mozgás' is new and shown on the preview only until the owner approves it (vilag-sav.ts); its state words are the sound key's, approved with it. */
export const MOZGAS = {
  felirat: 'Mozgás',
  allapot: HANG.allapot,
} as const

// The sound key's words: the world's own controls (kaland.ts `vezerlok`) and the home page's control bar (vilag-sav.ts) name it the same. In a module of their own so that the bar's script does
// not pull in the whole adventure text (kaland.ts brings mintak.ts, retegek.ts and sorozatok.ts with it: about 5.6 KB gzip in the first load of the home page).
/** Ú, as the rest of kaland.ts `vezerlok` (typed here; the owner approved the wording on 2026-12-08, "Igen, mind jó szó szerint"; unchanged by the move). */
export const HANG = {
  felirat: 'Hang',
  /** The visible state word of the sound key. */
  allapot: { be: 'be', ki: 'ki' },
} as const

// The theme choice's key and valid values, DOM-free so the build side (jel-fej.ts, vite.config.ts) can import them; the behaviour is the head snippet's (src/site/jel-fej.ts).

/** The localStorage key of the visitor's theme choice. */
export const TEMA_KULCS = 'jel-tema'
/** The two valid values of the stored choice. */
export const TEMA_ERTEKEK = ['sotet', 'vilagos'] as const
export type Tema = (typeof TEMA_ERTEKEK)[number]
/** The theme a visitor sees until they pick one where the system has no preference, and on a page without script (the owner's default of 2026-12-16: the light "Cianotípia"). */
export const TEMA_ALAP: Tema = 'vilagos'
/**
 * Whether a visitor who has picked nothing sees the theme of their system (prefers-color-scheme) instead of TEMA_ALAP. On since the owner's word of 2026-12-17. The switch then stores
 * a pick only while it differs from the system's theme (a press back to the system's theme removes it), so a visitor is never pinned to a theme they did not choose.
 */
export const TEMA_RENDSZER = true
/** The baked pictures that exist once per theme (the part stills, scripts/allokep.mjs): each theme and its file-name suffix. A page puts one <img> per theme, marked `data-tema-kep`. */
export const TEMA_KEPEK: readonly (readonly [Tema, string])[] = [
  ['vilagos', ''],
  ['sotet', '-sotet'],
]
/** The click target of the theme switch (the title block's button): the head snippet listens for clicks on it on every page. */
export const TEMA_VALTO = 'data-tema-valto'
/** The window event the head snippet sends after the theme changed (a press, another tab, a return from the back/forward cache); `detail` is the new theme. */
export const TEMA_ESEMENY = 'jel-tema'

/** The localStorage key of the visitor's palette choice. */
export const PALETTA_KULCS = 'jel-paletta'
/** The palettes; the first is the default (the one the token file's base rules carry and the one a page without script shows). */
export const PALETTAK = ['cianotipia', 'aranypor', 'smaragd'] as const
export type Paletta = (typeof PALETTAK)[number]
export const PALETTA_ALAP: Paletta = PALETTAK[0]

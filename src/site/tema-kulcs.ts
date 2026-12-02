// The theme choice's key and valid values, DOM-free so the build side (jel-fej.ts, vite.config.ts) can import them; the behaviour is in tema-tar.ts.

/** The localStorage key of the visitor's theme choice. */
export const TEMA_KULCS = 'jel-tema'
/** The two valid values of the stored choice. */
export const TEMA_ERTEKEK = ['sotet', 'vilagos'] as const
export type Tema = (typeof TEMA_ERTEKEK)[number]
/** What the visitor picks for light and dark: one of the two themes, or "rendszer" (nothing stored: the page follows the system). */
export type Mod = Tema | 'rendszer'
/** The picker's order. */
export const MODOK: readonly Mod[] = ['rendszer', 'vilagos', 'sotet']

/** The localStorage key of the visitor's palette choice. */
export const PALETTA_KULCS = 'jel-paletta'
/** The palettes; the first is the default (the one the token file's base rules carry and the one a page without script shows). */
export const PALETTAK = ['aranypor', 'cianotipia', 'smaragd'] as const
export type Paletta = (typeof PALETTAK)[number]
export const PALETTA_ALAP: Paletta = PALETTAK[0]

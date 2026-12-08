// The language of this build. The Hungarian pass builds the site as it is; the English pass (`vite build --mode en`, scripts/lib/nyelv-csere.mjs) reads the English twin of this file
// (src/content/en/nyelv.ts) and of every other content module that has one, so code that must behave differently per language asks `NYELV` instead of carrying both languages.
export type Nyelv = 'hu' | 'en'
export const NYELV: Nyelv = 'hu'

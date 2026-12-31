// The pictures of the two machines that carry words: one per language. The laptop's sample page and the plotter's sheet are in Hungarian in the model (public/vilag/asztal.glb); an English page
// lays its own pictures over them in the 3D scene and asks for its own files in the line drawing and in the part pages' stills.
import { NYELV } from '@/content/nyelv'

const EN = NYELV === 'en'
type Resz = 'weboldal' | 'mernoki'

/** A part page's still (scripts/allokep.mjs), without its size and extension; `tema`: the theme's own part of the name ('' or '-sotet'). */
export const alloKep = (resz: string, tema: string) => `/allo/${resz}${EN ? '-en' : ''}${tema}`
/** The plotter's sheet in the line drawing (scripts/modellek/lapterv.mjs). */
export const LAPTERV = EN ? '/work/lapterv-en.webp' : '/work/lapterv.webp'
/** What the 3D scene shows instead of the model's own pictures. */
export const MODELL_KEPEK: Partial<Record<Resz, string>> | undefined = EN ? { weboldal: '/work/kepernyo-weboldal-en.webp', mernoki: '/work/lapterv-en-2x.webp' } : undefined

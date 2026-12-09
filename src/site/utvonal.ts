import { NYELV } from '../content/nyelv'
import { ANGOL_ELES, type AngolOldalId } from '../content/beallitasok'
import { OLDALAK, type OldalId } from '../content/oldalak'
import { PAROK, masikNyelv as masik } from '../content/en/nyelvek'

/** The live build (ELES_BUILD=1), a constant of the build (vite.config.ts, `define`): an undefined name (a script or test outside Vite) is the preview build. */
const ELES = typeof __ELES__ !== 'undefined' && __ELES__

/**
 * Where a link to the page `id` goes, in the language of this build, with an optional `#anchor` (the registry src/content/oldalak.ts, or its English twin in the English pass).
 * Content and components ask for pages by id, never by a hard-coded path: /munkaim/ and /en/works/ are the same page in two languages.
 * `hu` is true when the link must leave the language: in the live build an English page the owner has not approved yet (ANGOL_ELES) is not built, so the link goes to the Hungarian page
 * instead of to an address that does not exist. A link text that is a word of the page's own language is set in Hungarian then, with lang="hu" (see JelFejlec).
 */
export function cel(id: OldalId, horgony = ''): { href: string; hu: boolean } {
  const oldal = OLDALAK.find((o) => o.id === id)
  if (!oldal) throw new Error(`utvonal: no page "${id}" in this build`)
  if (NYELV === 'en' && ELES && Object.hasOwn(ANGOL_ELES, id) && !ANGOL_ELES[id as AngolOldalId]) return { href: `${PAROK.find((p) => p.id === id)!.hu}${horgony}`, hu: true }
  return { href: `${oldal.utvonal}${horgony}`, hu: false }
}

/** The address of the page `id` in this build's language (see `cel`). */
export const utvonal = (id: OldalId, horgony = ''): string => cel(id, horgony).href

/**
 * Props for a link whose `href` came from a content module as a plain string: `hrefLang="hu"` when it leaves the language (the live build, an English page the owner has not approved yet: see `cel`).
 * A link to an approved page, a link in the Hungarian build and every other address get nothing.
 */
export function nyelvhatar(href: string): { hrefLang?: 'hu' } {
  if (NYELV !== 'en' || !ELES) return {}
  const ut = href.split('#')[0]
  return PAROK.some((p) => p.hu === ut && !ANGOL_ELES[p.id]) ? { hrefLang: 'hu' } : {}
}

/** The language switch's target for the page at `utvonal` in this build's language (see masikNyelv in src/content/en/nyelvek.ts); `eles`: the live build. */
export function masikNyelv(oldal: string, eles: boolean): { href: string; azonos: boolean } | null {
  return masik(oldal, NYELV, eles)
}

import { NYELV } from '../content/nyelv'
import { OLDALAK, type OldalId } from '../content/oldalak'
import { masikNyelv as masik } from '../content/en/nyelvek'

/**
 * The address of a page of the site in the language of this build (the registry src/content/oldalak.ts, or its English twin in the English pass), with an optional `#anchor`.
 * Content and components ask for pages by id, never by a hard-coded path: /munkaim/ and /en/works/ are the same page in two languages.
 */
export function utvonal(id: OldalId, horgony = ''): string {
  const oldal = OLDALAK.find((o) => o.id === id)
  if (!oldal) throw new Error(`utvonal: no page "${id}" in this build`)
  return `${oldal.utvonal}${horgony}`
}

/** The language switch's target for the page at `utvonal` in this build's language (see masikNyelv in src/content/en/nyelvek.ts); `eles`: the live build. */
export function masikNyelv(oldal: string, eles: boolean): { href: string; azonos: boolean } | null {
  return masik(oldal, NYELV, eles)
}

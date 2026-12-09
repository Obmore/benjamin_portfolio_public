import type * as HU from '../alapadatok'
import type { Iker } from '../iker'
import type { Ertek } from '../kerdes'

// English twin of ../alapadatok.ts. The legal facts (registered name, seat, numbers, address) are the same as the Hungarian module's (the display name `nev` is the same two words in English order): the English imprint states them the same way, and scripts/nyelv-ikrek.test.mjs
// fails if one of them differs. They are written out here, not spread from the Hungarian object, so the English files carry no Hungarian profession or country word.
// SITE_URL and TELEFON are written here too, not re-exported: the bundler keeps a whole module that is imported by value when one of its statements might have a side effect (the Hungarian
// module's TIPUSTABLA reads a property of VALLALKOZO), and with it the Hungarian profession and country words. scripts/nyelv-ikrek.test.mjs fails if these values differ from the Hungarian ones.
export const SITE_URL = 'https://ottbenjamin.hu'
export const TELEFON: Ertek<{ kijelzett: string; href: string }> = null

export const VALLALKOZO: Iker<typeof HU.VALLALKOZO> = {
  /** The English pages show the name in English order (owner's choice, 2026-12-08); the registered forms below keep the registry's Hungarian order. */
  nev: 'Benjámin Ott',
  /** The legal name is Hungarian by law ("egyéni vállalkozó" = sole proprietor); the English imprint gives it with lang="hu". */
  jogiNev: 'Ott Benjámin egyéni vállalkozó',
  rovidNev: 'Ott Benjámin e.v.',
  szakma: 'electrical engineer and embedded systems developer',
  helyszin: 'Hungary',
  helyszinOn: 'in Hungary',
  nyilvantartasiSzam: '59492319',
  adoszam: '90312599-1-40',
  email: 'ott.benjamin.ev@ottbenjamin.hu',
  linkedin: 'https://www.linkedin.com/in/benjaminottee',
  szekhely: { utca: 'Kossuth utca 32.', iranyitoszam: '8944', telepules: 'Sárhida' },
}

export const TERULET = 'data collection, communication'

export const TIPUSTABLA = [
  ['Type', VALLALKOZO.szakma],
  ['Area', TERULET],
  ['Location', VALLALKOZO.helyszin],
] as const

export const NYILVANTARTO: Ertek = 'National Tax and Customs Administration'

export const VALASZIDO: Ertek = 'I reply by the end of the next working day.'

export const HIVAS_LEVEL = {
  felirat: 'Request a 15-minute call',
  targy: '15-minute call',
  torzs: 'Hello,\n\nI would like to ask for a 15-minute call. Please send me two possible times.\n\nOur company and website:\n',
} as const

/** A pre-filled e-mail in the visitor's own mail program (mailto). Written here, not re-exported: the Hungarian function reads the Hungarian object, and with it the Hungarian profession and country words would come into the English files. */
export function levelCim(level: { targy: string; torzs?: string }): string {
  const body = level.torzs === undefined ? '' : `&body=${encodeURIComponent(level.torzs)}`
  return `mailto:${VALLALKOZO.email}?subject=${encodeURIComponent(level.targy)}${body}`
}

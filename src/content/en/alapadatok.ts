import type { Ertek } from '../kerdes'
import { VALLALKOZO as HU_VALLALKOZO } from '../alapadatok'

// English twin of ../alapadatok.ts. The legal facts (name, seat, numbers, address) are the Hungarian module's own, spread unchanged: the English imprint states them the same way.
export { SITE_URL, TELEFON, levelCim } from '../alapadatok'

export const VALLALKOZO = {
  ...HU_VALLALKOZO,
  szakma: 'electrical engineer, software developer',
  helyszin: 'Hungary',
  helyszinOn: 'in Hungary',
} as const

export const TERULET = 'data collection, communication'

export const NYILVANTARTO: Ertek = 'National Tax and Customs Administration'

export const VALASZIDO: Ertek = 'I reply by the end of the next working day.'

export const HIVAS_LEVEL = {
  felirat: 'Request a 15-minute call',
  targy: '15-minute call',
  torzs: 'Hello,\n\nI would like to ask for a 15-minute call. Please send me two possible times.\n\nOur company and website:\n',
} as const

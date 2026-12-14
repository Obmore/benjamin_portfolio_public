import type * as HU from '../asztal'
import type { Iker } from '../iker'

// English twin of ../asztal.ts. DRAFT for the owner's approval: not live until he approves the English home page (ANGOL_ELES).
export type { Ajto, AjtoId } from '../asztal'

export const ASZTAL: Iker<typeof HU.ASZTAL> = {
  meta: {
    cim: 'Benjámin Ott – websites and engineering solutions',
    leiras:
      'Websites for small businesses and engineering solutions for technical companies: digital machine manuals, order forms, machine data, automation. Benjámin Ott, electrical engineer.',
  },
  kicker: 'Benjámin Ott · electrical engineer',
  h1: ['Websites for small businesses.', 'Engineering solutions for technical companies.'],
  lead: 'Choose the one that is yours.',
  ajtok: [
    { id: 'weboldal', resz: 'Website', cim: 'I need a website', leiras: 'Introduction site, product texts, hosting. Work and fixed prices.' },
    { id: 'egyedi', resz: 'Custom system', cim: 'Device and software in one', leiras: 'like the Rollin stations' },
    { id: 'mernoki', resz: 'Engineering solutions', cim: 'I have a technical task', leiras: 'Machine manual, order form, machine data, automation, CRA pre-screening.' },
  ],
  fejlec: { kapcsolat: 'Contact' },
  szunet: { megallit: 'Motion: pause', indit: 'Motion: play' },
  rajzAlt: 'A night workbench: a laptop, a charging pillar and a measuring instrument, joined by a cable.',
}

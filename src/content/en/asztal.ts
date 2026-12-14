import type * as HU from '../asztal'
import type { Iker } from '../iker'

// English twin of ../asztal.ts. Approved by the owner on 2026-12-14 (ANGOL_ELES.fooldal).
export type { Ajto, AjtoId } from '../asztal'

export const ASZTAL: Iker<typeof HU.ASZTAL> = {
  meta: {
    cim: 'Benjámin Ott – websites and engineering solutions',
    leiras:
      'Websites for small businesses and engineering solutions for technical companies: digital machine manuals, order forms, machine data, automation. Benjámin Ott, electrical engineer.',
  },
  kicker: { nev: 'Benjámin Ott', foglalkozas: 'electrical engineer' },
  h1: ['Websites for small businesses.', 'Engineering solutions for technical companies.'],
  lead: 'Choose the one that is yours.',
  ajtok: [
    { id: 'weboldal', resz: 'Website', cim: 'I need a website', leiras: 'Introduction site, product texts, hosting. Work and fixed prices.', kod: 'W-01' },
    { id: 'egyedi', resz: 'Custom system', cim: 'Device and software in one', leiras: 'like the Rollin stations', kod: 'E-03' },
    { id: 'mernoki', resz: 'Engineering solutions', cim: 'I have a technical task', leiras: 'Machine manual, order form, machine data, automation, CRA pre-screening.', kod: 'M-02' },
  ],
  // Drafts of the "B · Rajzlap" UI (2026-12-14), not yet approved: the parts list's head, the codes, the motion control's visible words.
  tetelek: { tetel: 'Item', megnevezes: 'Description' },
  fejlec: { kapcsolat: 'Contact', kod: 'K-00' },
  szunet: { nev: 'Motion: pause', felirat: 'Motion', be: 'ON', szunet: 'PAUSED' },
  rajzAlt: 'A night workbench: a laptop, a charging pillar and a measuring instrument, joined by a cable.',
}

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
  // The facelift's lines (2026-12-16), approved by the owner on 2026-12-16 (text card: "Mind mehet így"): the owner's sentence as the title, the plainer engineering door line.
  h1: ['I build websites and custom software for companies where an off-the-shelf solution is not enough.'],
  lead: 'Choose the one that is yours.',
  ajtok: [
    { id: 'weboldal', resz: 'Website', cim: 'I need a website', leiras: 'Introduction site, product texts, hosting, custom web solutions.', kod: 'W-01' },
    { id: 'mernoki', resz: 'Engineering solutions', cim: 'I have a technical task', leiras: 'Custom software for technical companies: digital machine manuals, web order forms, automation.', kod: 'M-02' },
  ],
  bizonyitek: { cim: 'I have worked with', nevek: 'Rollin Technologies (teamwork), DomInterior, Lélek & Nyelv' },
  // "B · Rajzlap" UI (2026-12-14), the text PR of 2026-12-22 (the owner approves it by its merge): the parts list's head, the codes, the motion control's visible words.
  tetelek: { tetel: 'Item', megnevezes: 'Description' },
  fejlec: { kapcsolat: 'Contact', kod: 'K-00' },
  szunet: { nev: 'Motion: pause', felirat: 'Motion', be: 'ON', szunet: 'PAUSED' },
  // The twin of the theme switch's Hungarian words, approved by the owner on 2026-12-17.
  tema: { nev: 'Theme: dark', felirat: 'Theme', vilagos: 'LIGHT', sotet: 'DARK' },
  // The twin of the Hungarian line: the text PR of 2026-12-22 (the owner approves it by its merge).
  rajzAlt: 'A workbench: a laptop and a pen plotter drawing a system plan, joined by a cable.',
}

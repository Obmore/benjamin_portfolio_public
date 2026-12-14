// The words of the new home page, the night workbench (concept "B · Műhelyasztal", approved by the owner on 2026-12-14; DESIGN.md).
// DRAFT: the words are the concept's draft, shown on the preview only; the owner approves the final wording before the page goes live.
// The engineering door's list is the owner's choice of 2026-12-14 ("Mehet így"): QR manual, order form, machine data, automation, CRA pre-screening.
// The English twin is src/content/en/asztal.ts.

export type AjtoId = 'weboldal' | 'mernoki' | 'egyedi'

export interface Ajto {
  id: AjtoId
  /** The part's name: the label over the door and the header link. */
  resz: string
  /** The door's own words: what the visitor says about themselves. */
  cim: string
  /** One line of what is behind the door. */
  leiras: string
}

export const ASZTAL = {
  meta: {
    cim: 'Ott Benjámin – weboldalak és mérnöki megoldások',
    leiras:
      'Weboldalak kisvállalkozásoknak és mérnöki megoldások műszaki cégeknek: digitális gépkönyv, rendelőlap, gépadat, automatizálás. Ott Benjámin villamosmérnök.',
  },
  kicker: 'Ott Benjámin · villamosmérnök',
  /** The first screen's sentence, in two lines: the one piece of real text a visitor reads at once. */
  h1: ['Weboldalak kisvállalkozásoknak.', 'Mérnöki megoldások műszaki cégeknek.'] as const,
  lead: 'Válassza ki, melyik az Öné.',
  ajtok: [
    { id: 'weboldal', resz: 'Weboldal', cim: 'Weboldalt szeretnék', leiras: 'Bemutatkozó oldal, termékleírás, üzemeltetés. Munkák és fix árak.' },
    { id: 'egyedi', resz: 'Egyedi rendszer', cim: 'Eszköz és szoftver egyben', leiras: 'mint a Rollin állomásai' },
    { id: 'mernoki', resz: 'Mérnöki megoldások', cim: 'Műszaki feladatom van', leiras: 'Gépkönyv, rendelőlap, gépadat, automatizálás, CRA‑előszűrés.' },
  ] as const satisfies readonly Ajto[],
  /** The header: the home link's name, the navigation's name, the highlighted contact button. */
  fejlec: { kapcsolat: 'Kapcsolat' },
  /** The pause of the signal on the cable (WCAG 2.2.2): its name in both states. */
  szunet: { megallit: 'Mozgás: szünet', indit: 'Mozgás: indítás' },
  /** The drawing's text alternative: what the picture shows, for a screen reader (the picture itself is decoration beside the doors, which carry the meaning). */
  rajzAlt: 'Éjszakai műhelyasztal: egy laptop, egy töltőoszlop és egy mérőműszer, kábellel összekötve.',
} as const

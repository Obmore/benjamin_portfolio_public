// The words of the new home page, the night workbench (concept "B · Műhelyasztal", approved by the owner on 2026-12-14; DESIGN.md).
// The words below were approved by the owner on 2026-12-14 ("jóváhagyom!" on the open points of the rebuild PR).
// The engineering door's list is the owner's choice of 2026-12-14 ("Mehet így"): QR manual, order form, machine data, automation, CRA pre-screening.
// The theme switch's labels (`tema`: "Téma", VILÁGOS, SÖTÉT) were approved by the owner on 2026-12-17 with the dark set.
// The English twin is src/content/en/asztal.ts.

export type AjtoId = 'weboldal' | 'mernoki'

export interface Ajto {
  id: AjtoId
  /** The part's name: the label over the door and the header link. */
  resz: string
  /** The door's own words: what the visitor says about themselves. */
  cim: string
  /** One line of what is behind the door. */
  leiras: string
  /** The door's code on its cable-marker tag and on its part's offers (W-01.1, …): a drawing's position code ("B · Rajzlap" UI, 2026-12-14; the text PR of 2026-12-22 (the owner approves it by its merge)). */
  kod: string
}

export const ASZTAL = {
  meta: {
    cim: 'Ott Benjámin – weboldalak és mérnöki megoldások',
    leiras:
      'Weboldalak kisvállalkozásoknak és mérnöki megoldások műszaki cégeknek: digitális gépkönyv, rendelőlap, gépadat, automatizálás. Ott Benjámin villamosmérnök.',
  },
  /** The line over the sentence: the name in bold, then the trade ("B · Rajzlap": sentence case, no uppercase kicker; the words are the approved kicker's). */
  kicker: { nev: 'Ott Benjámin', foglalkozas: 'villamosmérnök' },
  /**
   * The first screen's sentence: the one piece of real text a visitor reads at once. One line per item (a block each).
   * The owner's own sentence ("Egy mondatban", chosen 2026-12-16: "legyen ez"); its place as the home page's title is item 1 of the facelift, which he chose on 2026-12-16 ("Mind a 9").
   */
  h1: ['Weboldalt és egyedi szoftvert készítek cégeknek, ahol a kész megoldás nem elég.'] as const,
  lead: 'Válassza ki, melyik az Öné.',
  ajtok: [
    // The web door's line names the custom work too (2026-12-24): the title promises custom software, and an office or a shop has to see which door leads to it.
    { id: 'weboldal', resz: 'Weboldal', cim: 'Weboldalt szeretnék', leiras: 'Bemutatkozó oldal, termékleírás, üzemeltetés és egyedi webes megoldás, például belső nyilvántartás.', kod: 'W-01' },
    // The engineering door's line: the facelift's plainer words for a business owner, approved by the owner on 2026-12-16 (text card: "Mind mehet így").
    { id: 'mernoki', resz: 'Mérnöki megoldások', cim: 'Műszaki feladatom van', leiras: 'Egyedi szoftver műszaki cégeknek: digitális gépkönyv, webes rendelőlap, automatizálás.', kod: 'M-02' },
  ] as const satisfies readonly Ajto[],
  /**
   * One line of proof under the doors (2026-12-24; before it the home page named no work at all): the partners the contact page links, in the words approved there (src/content/reszek.ts,
   * `partnerek`; Rollin was teamwork, so it says so). `cim` leads to the contact page. After it stands the answer time (VALASZIDO, src/content/alapadatok.ts).
   */
  bizonyitek: { cim: 'Akikkel dolgoztam', nevek: 'Rollin Technologies (csapatmunka), DomInterior, Lélek & Nyelv' },
  /** The parts list's head row over the doors (a drawing's parts list, "B · Rajzlap" UI, 2026-12-14; the words: the text PR of 2026-12-22 (the owner approves it by its merge)). Sentence case. */
  tetelek: { tetel: 'Tétel', megnevezes: 'Megnevezés' },
  /** The header: the home link's name, the navigation's name, the highlighted contact button. */
  /** `kod`: the contact tag's code ("B · Rajzlap" UI, 2026-12-14; the text PR of 2026-12-22 (the owner approves it by its merge)). */
  fejlec: { kapcsolat: 'Kapcsolat', kod: 'K-00' },
  /**
   * The pause of the signal on the cable (WCAG 2.2.2), the title block's left cell: a toggle button whose accessible name stays `nev` (approved) and whose pressed state is the pause.
   * Visible: the schematic switch, `felirat` and the state's code, `be` or `szunet` ("B · Rajzlap" UI, 2026-12-14; the text PR of 2026-12-22 (the owner approves it by its merge)).
   */
  szunet: { nev: 'Mozgás: szünet', felirat: 'Mozgás', be: 'BE', szunet: 'SZÜNET' },
  /**
   * The theme switch beside the motion control (the owner's pick of 2026-12-17: the title block, "A"): a toggle button whose accessible name is `nev` and whose pressed state is the
   * dark theme. Visible: a changeover switch, `felirat` and the theme's code, `vilagos` or `sotet` (approved by the owner on 2026-12-17 with the dark set).
   */
  tema: { nev: 'Téma: sötét', felirat: 'Téma', vilagos: 'VILÁGOS', sotet: 'SÖTÉT' },
  /** The drawing's text alternative: what the picture shows, for a screen reader (the picture itself is decoration beside the doors, which carry the meaning). */
  // 2026-12-17: the arm pen plotter replaced the QR machine. The words: the text PR of 2026-12-22 (the owner approves it by its merge).
  rajzAlt: 'Műhelyasztal: egy laptop és egy tollplotter, amely egy rendszertervet rajzol, kábellel összekötve.',
} as const

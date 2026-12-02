// Public contract between the world home page controller and the unified control bar.

import type { Tema } from '../tema-kulcs.ts'

/** One stop of the home page's route, in document order. Stops that name the same `fejezet` (the works station's five works) are one key of the rail: the first of them. */
export interface SavMegallo { id: string; cim: string; fejezet?: string }
/** What the bar needs from the world home page (the page's controller implements it). */
export interface SavVezerlo {
  megallok(): readonly SavMegallo[]
  aktualis(): string                    // the id of the stop the visitor is at
  ugrik(id: string): void               // scrolls the page to that stop
  simaNezet(): void                     // leaves the world: the plain page
  szunet(be: boolean): void             // true = the world stands still (WCAG 2.2.2)
  szunetel(): boolean
  hang(be: boolean): Promise<boolean>   // resolves with whether the sound is on
  hangBe(): boolean
  figyel(cb: () => void): () => void    // cb runs when the stop, the pause, the sound or the theme changes; returns an unsubscribe
  tema?: { allit(t: Tema): void }       // the page applies a theme (light or dark; the bar's "Téma" menu has stored the choice); the bar shows the menu only when present
}
export interface SavHely { szulo: Element; elott: Node | null }   // where the bar is inserted: szulo.insertBefore(gyoker, elott)
export interface Sav { gyoker: HTMLElement; frissit(): void; megsemmisit(): void }

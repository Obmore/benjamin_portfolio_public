// The strings of world chapter 4, "Pályázat" (kaland-szovegek section 4.6), kept out of KALAND so a build without the chapter carries none of them.
// Preview only until the owner confirms it (decision D9; the switch is src/content/kapcsolok.ts): import this module only on paths guarded by `PALYAZAT_BE`.
import { levelCim } from './alapadatok.ts'
import { szolgaltatasLevel } from './csomagok.ts'
import { JEL } from './fooldal.ts'

/**
 * The one sentence of chapter 4 that can be swapped (kaland-szovegek.md 4.6, D2): he writes and submits the application and carries the technical part and the documentation through the whole path.
 * If his EV's registered activities turn out not to cover writing and submitting, the narrow sentence below takes its place, and the sheets "Megírás" and "Beadás" go with it.
 */
export const PALYAZAT_VALLALAS = 'Pályázatnál az egész utat vállalom: megírom a pályázatot, beadom, és a műszaki részt meg a dokumentációt végigviszem.'
export const PALYAZAT_VALLALAS_SZUK = 'Pályázatnál a műszaki részt és a dokumentációt viszem végig az egész úton. A pályázatot nem én írom, és nem én adom be.'

/**
 * Chapter 4, "Pályázat" (section 4.6). All Ú: it is released only when the owner has checked his EV's activities and approved these strings (D9). One sentence is the swap (`PALYAZAT_VALLALAS`);
 * the narrow fallback is `PALYAZAT_VALLALAS_SZUK`. The sheets follow the sentence's own order (writing, submitting, the technical part, the documentation); there is no sheet for anything he did not name,
 * no call, no sum, no odds, no fee, no price, nothing about outside help.
 */
export const PALYAZAT = {
  cim: 'Pályázat',
  vallalas: PALYAZAT_VALLALAS,
  lapok: [
    { cim: 'Megírás', mondat: 'Megírom a pályázatot.' },
    { cim: 'Beadás', mondat: 'Beadom a pályázatot.' },
    { cim: 'Műszaki rész', mondat: 'A műszaki részt elkészítem.' },
    { cim: 'Dokumentáció', mondat: 'A műszaki dokumentációt az egész úton elkészítem.' },
  ],
  hatar: 'Hogy a pályázat nyer-e, azt a kiíró dönti. Nyerést nem ígérek.',
  /** The mail link of the chapter: the page's "Levelet írok" with the subject pattern of the service cards ("Érdeklődés: …"). */
  level: { felirat: JEL.kapcsolat.link, nev: 'Levelet írok a pályázatról', href: levelCim(szolgaltatasLevel('pályázat')) },
  /** The twin's heading of the list of sheets. */
  ikerCim: 'A pályázat lapjai',
} as const

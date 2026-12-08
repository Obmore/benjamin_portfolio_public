import { VALLALKOZO } from './alapadatok'
import { JEL } from './fooldal'
import { HANG } from './hang'
import { MOZGAS } from './mozgas'
import { TEMA_HU } from './tema'

/** The world home page's control bar (plan "Kaland: a világ mint főoldal", stage 2). The menu words and the switch names are the site's own; 'Sima nézet' is the owner-approved label of the plain-view key (2026-11-30); 'Menü', 'Mozgás', the two group names and the words of the "Téma" menu (src/content/tema.ts) are new and shown on the preview only until the owner approves them. */
export const VILAG_SAV = {
  /** The site's name, the first thing in the bar (the owner's name as the basic data hold it). */
  marka: VALLALKOZO.nev,
  sima: 'Sima nézet',
  menuGomb: 'Menü',
  menuNev: 'Fő navigáció',
  menu: [
    { felirat: JEL.nav.munkak, href: '/munkaim/' },
    { felirat: JEL.nav.csomagok, href: '/megrendeles/' },
    { felirat: JEL.nav.kapcsolat, href: '#kapcsolat' },
  ],
  kulcsokNev: 'A nézet beállításai',
  fejezetekNev: 'Fejezetek',
  mozgas: MOZGAS.felirat,
  hang: HANG.felirat,
  tema: TEMA_HU,
  allapot: HANG.allapot,
} as const

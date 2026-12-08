import type * as HU from '../vilag-sav'
import type { Iker } from '../iker'
import { VALLALKOZO } from './alapadatok'
import { JEL } from './fooldal'
import { HANG } from './hang'
import { MOZGAS } from './mozgas'
import { TEMA } from './tema'
import { utvonal } from '../../site/utvonal'

// English twin of ../vilag-sav.ts: the world home page's control bar.
export const VILAG_SAV: Iker<typeof HU.VILAG_SAV> = {
  marka: VALLALKOZO.nev,
  sima: 'Plain view',
  menuGomb: 'Menu',
  menuNev: 'Main navigation',
  menu: [
    { felirat: JEL.nav.munkak, href: utvonal('munkaim') },
    { felirat: JEL.nav.csomagok, href: utvonal('csomagok') },
    { felirat: JEL.nav.kapcsolat, href: '#kapcsolat' },
  ],
  kulcsokNev: 'View settings',
  fejezetekNev: 'Chapters',
  mozgas: MOZGAS.felirat,
  hang: HANG.felirat,
  tema: TEMA,
  allapot: HANG.allapot,
}

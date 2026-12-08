import { CNC1_HOMERSEKLET, PANEL_HOSSZAK, QR_MODULOK, QR_SOR0, SOROZATOK as HU_SOROZATOK } from '../sorozatok'

// English twin of ../sorozatok.ts: the numbers are the Hungarian module's own; only the sampling steps are English.
export { CNC1_HOMERSEKLET, PANEL_HOSSZAK, QR_MODULOK, QR_SOR0 }

export const SOROZATOK = {
  gepadat: { ...HU_SOROZATOK.gepadat, lepes: '1 minute' },
  gepkonyv: { ...HU_SOROZATOK.gepkonyv, lepes: '1 module' },
  rendeles: HU_SOROZATOK.rendeles,
}

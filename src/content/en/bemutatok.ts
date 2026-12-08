import { KARTYAK as HU_KARTYAK, type KartyaAdat, type KartyaId } from '../bemutatok'
import { utvonal } from '../../site/utvonal'

// English twin of ../bemutatok.ts (the demo cards). The ids, the order, the packages and the picture are the Hungarian module's; the wording is English. The demos themselves stay Hungarian.
// kartyaErtekek and ertekMegjelenik need no twin: the Hungarian module's functions read the English belepok.ts through the swap.
export { KARTYA_SORREND, UJ_KEP, ertekMegjelenik, kartyaErtekek } from '../bemutatok'

export const KARTYAK: Record<KartyaId, KartyaAdat> = {
  ...HU_KARTYAK,
  'termekoldal-ellenorzo': {
    ...HU_KARTYAK['termekoldal-ellenorzo'],
    nev: 'Product page checker',
    mireJo: 'Uses made-up products to show what a product page is missing, and what it looks like once fixed.',
  },
}

export const KARTYA_SZOVEG = {
  cim: 'Demos you can try',
  megallo: 'Demos',
  bevezeto: 'Here you do not read a description, you try it: every card points to a real demo with made-up data. The demos are in Hungarian.',
  bevezetoVilag: 'Here you do not read a description, you try it: every demo is real, with made-up data. The demos are in Hungarian.',
  fajta: 'Demo',
  uj: 'New',
  ido: 'Time',
  ar: 'Price',
  proba: 'Try it',
  gomb: 'I would like this with our own data',
  arNelkul: { felirat: 'Packages and prices', href: utvonal('csomagok') },
  targy: 'I would like this with our own data',
} as const

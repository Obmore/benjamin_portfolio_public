import type * as HU from '../keret'
import type { Iker } from '../iker'
import { VALLALKOZO } from './alapadatok'

// English twin of ../keret.ts. The labels are the ones the English imprint already had (owner-approved proposals of the design system, 5.1); the terms and the privacy notice are Hungarian only.
export type { LablecBejegyzes, LablecKulcs } from '../keret'

export const KERET: Iker<typeof HU.KERET> = {
  ugras: 'Skip to content',
  fonav: 'Pages',
  fooldal: `${VALLALKOZO.nev} home page`,
  nyelv: {
    csoport: 'Language',
    hu: { felirat: 'HU', nev: 'HU – magyar' },
    en: { felirat: 'EN', nev: 'EN – English' },
  },
  csomagokLink: { felirat: 'Packages and prices', nyelvJelzo: 'Hungarian' },
  lablec: {
    lista: [
      { kulcs: 'impresszum', href: '/en/imprint/', felirat: 'Imprint' },
      { kulcs: 'aszf', href: '/aszf/', felirat: 'Terms (Hungarian)', hrefLang: 'hu' },
      { kulcs: 'adatkezeles', href: '/adatkezeles/', felirat: 'Privacy notice (Hungarian)', hrefLang: 'hu' },
    ],
    szekhely: 'Registered seat',
    nyilvantartasi: 'Registration number',
    ado: 'Tax number',
    jogi: 'Legal information',
    fel: 'Back to the top',
    // `keszitette`, `jelmondat` and `lap`: the "B · Rajzlap" UI (2026-12-14); the words: the text PR of 2026-12-22 (the owner approves it by its merge).
    // `lapok` and `kelt`: the Rajzlap plan of 2026-12-15 ("Dokumentumok", "Kelt"), approved by the owner on 2026-12-15.
    fejlec: { keszitette: 'Made by', jelmondat: 'Motto', lapok: 'Documents', lap: 'Sheet', kelt: 'Dated' },
  },
  // The English of the approved Hungarian slogan: the text PR of 2026-12-22 (the owner approves it by its merge).
  jelmondat: 'From the signal to the browser.',
}

import { VALLALKOZO } from './alapadatok'

// The words of the shared header and footer (src/site/fooldal/Fejlec.tsx, Lablec.tsx): the skip link, the navigation's name, the home link's name, the legal links and the labels of the provider data.
// The English twin (src/content/en/keret.ts) carries the English page's own links: its imprint is English, the terms and the privacy notice are Hungarian only and say so.

/** The footer entry that is the page itself is plain text there (design system 5.16). */
export type LablecKulcs = 'impresszum' | 'aszf' | 'adatkezeles' | 'vasarloi'

export interface LablecBejegyzes {
  kulcs: LablecKulcs
  href: string
  felirat: string
  /** The language of the page the link goes to, where it differs from the page's own. */
  hrefLang?: string
  /** An entry of the Hungarian footer only: marked `data-csak-hu`, which the language check leaves out of the pair comparison. */
  csakHu?: true
}

export const KERET = {
  ugras: 'Ugrás a tartalomra',
  fonav: 'Fő navigáció',
  fooldal: `${VALLALKOZO.nev}, főoldal`,
  /** The language switch (the pair in the header): the group's name, and per language the visible label and the accessible name (it starts with the visible text, WCAG 2.5.3). */
  nyelv: {
    csoport: 'Nyelv',
    hu: { felirat: 'HU', nev: 'HU – magyar' },
    en: { felirat: 'EN', nev: 'EN – English' },
  },
  /** The legal pages' related link to the packages page (the English imprint's template, <!--keret:csomagoklink:en-->): its words, and what is added when the link leaves the language. */
  csomagokLink: { felirat: 'Csomagok és árak', nyelvJelzo: 'angolul' },
  lablec: {
    lista: [
      { kulcs: 'impresszum', href: '/impresszum/', felirat: 'Impresszum' },
      { kulcs: 'aszf', href: '/aszf/', felirat: 'ÁSZF' },
      { kulcs: 'adatkezeles', href: '/adatkezeles/', felirat: 'Adatkezelési tájékoztató' },
      { kulcs: 'vasarloi', href: '/vasarloi-tajekoztato/', felirat: 'Vásárlói tájékoztató', csakHu: true },
    ] as readonly LablecBejegyzes[],
    szekhely: 'Székhely',
    nyilvantartasi: 'Nyilvántartási szám',
    ado: 'Adószám',
    jogi: 'Jogi információk és további oldalak',
    fel: 'Az elejére',
    /**
     * The footer as a drawing's title block ("B · Rajzlap" UI, owner-approved 2026-12-14): the cells' captions (`keszitette`, `jelmondat` and `lap`: the text PR of 2026-12-22 (the owner approves it by its merge); sans, sentence case since 2026-12-16)
     * and the sheet number of the five workbench pages ("Lap 1 / 5"; the legal pages carry none).
     * `kelt`: the caption of the first cell where nothing moves (its value is the build's month, "2026-12"), and `lapok` now "Dokumentumok" (was "Lapok", so that "Lap n / 5"
     * is not mistaken for it): both from the Rajzlap plan of 2026-12-15 ("Kisebb pontok", 3), approved by the owner on 2026-12-15.
     */
    fejlec: { keszitette: 'Készítette', jelmondat: 'Jelmondat', lapok: 'Dokumentumok', lap: 'Lap', kelt: 'Kelt' },
  },
  /** The slogan (approved): the title block's motto and the drawing's dimension line under the desk. */
  jelmondat: 'A jeltől a böngészőig.',
}

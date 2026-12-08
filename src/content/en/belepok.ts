import type * as HU from '../belepok'

// English twin of ../belepok.ts: the same four entry packages with the same price keys (the amounts come from src/data/pricing.ts), the names and suffixes in English.
export const BELEPOK = {
  webshop: { nev: 'Product-description trial', ar: { osszeg: 'productDescriptionsTrial', utotag: ' / 20 products' } },
  gepkonyv: { nev: 'One machine, one manual', ar: { osszeg: 'machineManualEntry', utotag: ' / 1 machine' } },
  lapszabaszat: { nev: 'Your own order form', ar: { osszeg: 'orderFormSheet', utotag: ' one-off fee' } },
  bemutatkozo: { nev: 'Company profile site', ar: { osszeg: 'introSite', utotag: ' one-off fee' } },
} as const satisfies { [K in keyof typeof HU.BELEPOK]: { nev: string; ar: { osszeg: (typeof HU.BELEPOK)[K]['ar']['osszeg']; utotag: string } } }

import { BELEPOK } from '../belepok'
import { levelCim } from '../alapadatok'
import type { Level } from '../../kozos'
import type { Szegmens } from '../../szegmensek/tipus'

// English twin of ../../szegmensek/termekleiras.ts. The descriptions themselves are written in Hungarian (the shops are Hungarian), and the page says so; so is the sample behind the demo link.

/** The free gap list message (the row's link). */
const LEVEL_HIANYLISTA: Level = {
  targy: 'Free list of missing descriptions for our webshop',
  torzs: 'Hello,\n\nOur webshop address:\n\nPlatform (UNAS, Shoprenter, WooCommerce or other):\n\nWe have roughly this many products:\n',
}

export const TERMEKLEIRAS: Szegmens = {
  id: 'termekleiras',
  hos: {
    kinek: 'For webshops',
    cim: 'Product pages without descriptions? I write them for your current webshop.',
    gomb: { felirat: 'I would like the 20-product trial' },
    garancia: 'First part: the first 5 product descriptions.',
    masodlagos: { felirat: 'I would like a free list of missing descriptions first', href: levelCim(LEVEL_HIANYLISTA) },
  },
  demo: {
    mappa: 'termekoldal-ellenorzo',
    href: '/demos/termekoldal-ellenorzo/',
    felirat: 'Sample: a product page before and after (in Hungarian)',
    cim: 'product page checker demo',
  },
  belepo: {
    ...BELEPOK.webshop,
    leiras: 'Descriptions for 20 products in a uniform structure, in Hungarian, in a file ready to upload.',
    ido: 'Usually ready within two weeks after I receive the product data.',
    tartalmaz: [
      'Descriptions for 20 products in a uniform structure, in Hungarian.',
      'Written from your own materials and the manufacturer’s technical data.',
      'The descriptions in a file, ready to upload to the webshop.',
      'Your approval before the upload, with one round of corrections.',
      'Text descriptions (alt text) for the images of the 20 products as well.',
    ],
    nemTartalmaz: ['the upload (you do that)', 'product photos, pricing, translation'],
    kell: ['the list of the 20 products', 'your existing texts and your own materials', 'the manufacturers’ data sheets'],
  },
  lepcsok: [
    { nev: 'The other products', szoveg: 'After the trial I send a written quote for the further products. Whether you continue is up to you.', ar: undefined },
  ],
  csomagMondatok: ['If you are looking for accessibility compliance or an audit, I do not take that on.'],
  kapcsolat: {
    level: {
      targy: 'Product description trial, 20 products',
      torzs: 'Hello,\n\nI would like the 20-product trial.\n\nOur webshop address:\n\nPlatform (UNAS, Shoprenter, WooCommerce or other):\n',
    },
  },
}

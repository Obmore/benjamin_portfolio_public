import { BELEPOK } from '../belepok'
import type { Szegmens } from '../../szegmensek/tipus'

// English twin of ../../szegmensek/bemutatkozo.ts. The reference site (lelekesnyelv.hu) is a Hungarian-language client site and keeps its brand name; the client agreed to the name, the screenshot and the live link (2026-11-06).
export const BEMUTATKOZO: Szegmens = {
  id: 'bemutatkozo',
  hos: {
    kinek: 'For small businesses and professionals',
    cim: 'No good website yet? I build your company profile site.',
    gomb: { felirat: 'I would like my company profile site' },
    garancia: 'First part: the design of the site.',
    masodlagos: { felirat: 'See the live site', href: 'https://lelekesnyelv.hu/' },
  },
  demo: {
    href: 'https://lelekesnyelv.hu/',
    cim: 'Lélek & Nyelv',
  },
  belepo: {
    ...BELEPOK.bemutatkozo,
    leiras: 'A company profile site of up to six sections, built from your texts and photos and easy to read on a phone.',
    ido: 'Usually ready within three weeks after I receive the texts and the photos.',
    tartalmaz: [
      'Up to six content sections, for example introduction, services, work, contact.',
      'At least six and at most ten photos, which you hand over and are entitled to use.',
      'A way for visitors to contact you.',
      'Basic search setup: page title and description for Google results, and registering the site in Google Search Console.',
      'One round of corrections.',
    ],
    nemTartalmaz: ['writing the texts', 'the domain fee (paid separately)', 'more than six content sections, more than ten photos', 'hosting and operation (on request, for a monthly fee)'],
    kell: [
      'the texts you want to see on the site',
      'at least six and at most ten photos that you are entitled to use',
      'the domain: you pay for it, and it is registered in your name',
    ],
  },
  lepcsok: [
    {
      nev: 'Hosting and operation',
      szoveg: 'On request I take over the hosting and the secure (https) connection, the regular backups and the monitoring, and I fix the site if it goes down.',
      ar: { osszeg: 'hosting', utotag: ' / month' },
    },
    {
      nev: 'Hosting and operation with edits',
      szoveg: 'Everything included in hosting and operation, and up to half an hour of small edits a month, for example changing a price, opening hours, text or an image.',
      ar: { osszeg: 'hostingWithEdits', utotag: ' / month' },
    },
  ],
  csomagMondatok: [],
  kapcsolat: {
    level: {
      targy: 'Enquiry: company profile site',
      torzs: 'Hello,\n\nI would like a company profile site.\n\nThis is what I do:\n\nDo I already have a website (address):\n',
    },
  },
}

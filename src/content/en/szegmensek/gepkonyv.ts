import { BELEPOK } from '../belepok'
import { GEPRENDELET } from '../jogszabalyok'
import { nagybetuvel } from '../kozos'
import type { Szegmens } from '../../szegmensek/tipus'

// English twin of ../../szegmensek/gepkonyv.ts. The sample manual behind the demo link is Hungarian, and the link says so.
const RENDELET_ALKALMAZAS = `${nagybetuvel(GEPRENDELET.nev)} applies ${GEPRENDELET.alkalmazasTol}.`
const RENDELET_10_EV = 'The manual must stay available online for the expected lifetime of the machine, and for at least 10 years from the date the machine is placed on the market.'
export const GYARTO_FELEL = 'The manufacturer is responsible for compliance; I do not take that over.'

export const GEPKONYV: Szegmens = {
  id: 'gepkonyv',
  hos: {
    kinek: 'For machine manufacturers',
    cim: 'Which PDF is the valid one? The QR code on the machine shows you.',
    gomb: { felirat: 'I would like the manual of the first machine' },
    garancia: 'First part: the first chapter of the machine’s manual.',
  },
  demo: {
    mappa: 'kezikonyv',
    href: '/demos/kezikonyv/',
    cim: 'Try the manual of the sample machine (demo in Hungarian)',
  },
  belepo: {
    ...BELEPOK.gepkonyv,
    leiras: 'The existing manual of one machine type online, in a form that opens from a QR code.',
    ido: 'Usually ready within 3–4 weeks after I receive the machine data.',
    tartalmaz: [
      'The existing PDF manual of one machine type online, split into chapters and readable on a phone.',
      'A QR code that leads from the machine to this manual.',
      'A downloadable and printable version.',
      'Versions with dates: it is clear which one is valid.',
      'One language, up to 40 pages, one round of corrections.',
    ],
    nemTartalmaz: ['writing or legally reviewing the text of the manual', 'proof of conformity', 'further languages and machine types (quoted separately)'],
    kell: ['the existing manual of one machine type as a PDF', 'the name of the machine type and the list of languages'],
  },
  lepcsok: [
    { nev: 'The other machine types', szoveg: 'A written quote based on the number of machine types and languages.', ar: undefined },
    {
      nev: 'Hosting and operation',
      szoveg: 'The manuals stay available online; under the regulation they must stay available for at least 10 years. Uploading a new edition is separate work.',
      ar: { osszeg: 'hosting', utotag: ' / month' },
    },
  ],
  csomagMondatok: [`${RENDELET_ALKALMAZAS} ${RENDELET_10_EV} ${GYARTO_FELEL}`],
  kapcsolat: {
    level: {
      targy: 'Digital manual – first machine',
      torzs: 'Hello,\n\nI would like the digital manual of the first machine.\n\nMachine type:\n\nCurrent manual (PDF, paper, languages):\n\nHow many machine types are involved:\n',
    },
  },
}

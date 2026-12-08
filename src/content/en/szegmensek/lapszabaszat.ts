import { BELEPOK } from '../belepok'
import type { Szegmens } from '../../szegmensek/tipus'

// English twin of ../../szegmensek/lapszabaszat.ts. The sample page behind the demo link is Hungarian, and the link says so.
export const LAPSZABASZAT: Szegmens = {
  id: 'lapszabaszat',
  hos: {
    kinek: 'For panel-cutting shops',
    cim: 'Cutting orders that nobody has to retype.',
    gomb: { felirat: 'I would like my own order form' },
    garancia: 'First part: the draft of the order form.',
  },
  demo: {
    mappa: 'lapszabaszat',
    href: '/demos/lapszabaszat/',
    cim: 'Try the order form of the sample shop (demo in Hungarian)',
  },
  belepo: {
    ...BELEPOK.lapszabaszat,
    leiras: 'The sample shop’s order form, set up with your data and built into your existing website.',
    ido: 'Usually ready within 2–3 weeks, after we have talked it through.',
    tartalmaz: [
      'Your list of materials and your edge-banding options among the selectable items.',
      'Your production rules: finished size, grain direction, whether a part can be rotated.',
      'An Excel file following your current template.',
      'The form goes onto your existing website, next to the way you take orders now.',
    ],
    nemTartalmaz: ['automatic pricing, cutting optimisation, production approval', 'connection to another program (quoted separately)'],
    kell: [
      'your current order form or an old order, without personal data',
      'the list of materials and the edge-banding options',
      'the Excel template you work in today',
    ],
  },
  lepcsok: [
    {
      nev: 'Connection to another program',
      szoveg: 'If the order also has to reach your cutting software or another system, I send a separate written quote for that.',
      ar: undefined,
    },
  ],
  csomagMondatok: [],
  kapcsolat: {
    level: {
      targy: 'Own order form – panel-cutting shop',
      torzs:
        'Hello,\n\nCutting orders reach us like this now (phone, email, Excel sheet):\n\nWe work with these materials and edge banding:\n\nOur company and website:\n',
    },
  },
}

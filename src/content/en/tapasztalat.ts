import type * as HU from '../tapasztalat'
import type { Iker } from '../iker'
import { utvonal } from '../../site/utvonal'

// English twin of ../tapasztalat.ts (the "Years" section of the works page).
export { evSzoveg } from '../tapasztalat'

export const TERULETEK: Iker<typeof HU.TERULETEK> = [
  {
    id: 'villamosmernok',
    cim: 'Electrical engineer',
    reszlet:
      'I do electrical engineering and project management on industrial and energy projects: industrial communication, data collection, remote monitoring. For a machine manufacturer or a plant this means I understand the language of the machine, the measurement data and the technical documentation, so less explanation is needed to get the work started.',
    link: { felirat: 'Digital machine manual for machine manufacturers', href: utvonal('csomagok', '#szolgaltatas-gepkonyv') },
  },
  {
    id: 'szoftverfejleszto',
    cim: 'Software developer',
    reszlet:
      'I develop web interfaces and server-side systems. For a small business this means getting the order form, the company profile site or the data-collection interface from one pair of hands: the same person works on it from the design to the working site.',
    link: { felirat: 'Online order form for panel-cutting shops', href: utvonal('csomagok', '#szolgaltatas-lapszabaszat') },
  },
]

export const IDOVONAL: Iker<typeof HU.IDOVONAL> = [
  { kezdet: 2026, terulet: 'Electronics development' },
  { kezdet: 2025, terulet: 'Electrical engineering and project management on industrial and energy projects: industrial communication, data collection, remote monitoring' },
  { kezdet: 2024, terulet: 'Sole proprietor' },
  { kezdet: 2023, veg: 2025, terulet: 'Software development: web interfaces and server side' },
  { kezdet: 2023, veg: 2025, terulet: 'Telecommunications research and development, and measurements' },
]

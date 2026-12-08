import type * as HU from '../retegek'
import type { Blokk, LapNev, LapTartalom } from '../retegek'
import type { Iker } from '../iker'
import { CNC1_HOMERSEKLET, QR_SOR0, SOROZATOK } from './sorozatok'
import { fmt, HOM_NYUGALOM } from '../../site/fooldal/jelalak'
import { utvonal } from '../../site/utvonal'

// English twin of ../retegek.ts ("Layers": what the sheets of a stack hold). The numbers are the demos' own (the Hungarian module names the file and line of each); the labels are English renderings of the demos' Hungarian labels.
export { SOROZATOK }
export type { LapNev, RetegPar, Blokk, LapTartalom } from '../retegek'

export const RETEG: Iker<typeof HU.RETEG> = {
  kulcs: 'Taken apart',
  szakasz: 'Layers',
  nevek: { adat: 'Data', szabaly: 'Rule', felulet: 'Interface' } satisfies Record<LapNev, string>,
  jel: 'Signal',
  mintavetel: 'Sampling',
  minta: 'Samples',
  rajzolt: 'A drawn curve, with no measurement behind it.',
  erdeklodes: 'Ask about this',
  kertCim: 'Requested address',
  nincsFelulet: 'There is no interface at this address.',
}

/** The same three headings the offer page renders for the package's lists (CSOMAGOK_OLDAL.tenyek in ./csomagok.ts). */
export const BELEPO_CIMEK = { tartalmaz: 'What it includes', nem: 'What it does not include', kell: 'What I need from you' } as const

const RENDELES_TETELEK = [
  { azon: 'BL-01', megn: 'Side panel', hossz: '720', szel: '400', db: '2', forg: false, vekony: [1, 0, 'SAMPLE-WHITE'] as const, vastag: [0, 0, ''] as const },
  { azon: 'BL-02', megn: 'Shelf', hossz: '564', szel: '380', db: '3', forg: true, vekony: [0, 0, ''] as const, vastag: [1, 0, 'SAMPLE-WHITE'] as const },
]
const elDb = (n: number): string => `${n} ${n === 1 ? 'edge' : 'edges'}`
function tetel(i: number): Blokk[] {
  const t = RENDELES_TETELEK[i]!
  const el = (cim: string, v: readonly [number, number, string], e: number): Blokk[] =>
    v[0] || v[1] || v[2]
      ? [
          { t: 'szoveg', s: cim, halk: true },
          {
            t: 'sorok',
            sorok: [
              ...(v[0] ? [{ cimke: 'Length edges', ertek: elDb(v[0]) }] : []),
              ...(v[1] ? [{ cimke: 'Width edges', ertek: elDb(v[1]) }] : []),
              ...(v[2] ? [{ cimke: 'Edge banding colour code', ertek: v[2], e }] : []),
            ],
          },
        ]
      : []
  return [
    { t: 'cim', s: `Item ${String(i + 1).padStart(2, '0')}` },
    {
      t: 'sorok',
      sorok: [
        { cimke: 'Board ID', ertek: t.azon },
        { cimke: 'Name, processing', ertek: t.megn, e: 2 },
        { cimke: 'Length, grain direction (mm)', ertek: t.hossz },
        { cimke: 'Width (mm)', ertek: t.szel },
        { cimke: 'Pieces', ertek: t.db },
      ],
    },
    ...(t.forg ? [{ t: 'sorok', sorok: [{ cimke: 'Can be rotated, which changes the grain direction', ertek: '', e: 1 }] } satisfies Blokk] : []),
    ...el('0.4 or 0.8 mm edge banding', t.vekony, 3),
    ...el('2 mm ABS edge banding', t.vastag, 3),
  ]
}

const GK = {
  modell: 'MV-200 band saw',
  gyarto: ['Minta Gépgyár Kft.', 'Demo – a made-up machine and manufacturer'],
  egysegek: { 'MV200-0001': { v: '1.2', gyartva: 'Mar 2025' }, 'MV200-0002': { v: '1.3', gyartva: 'Oct 2026' } },
  kiadasok: [
    { v: '1.3', datum: '15 Sep 2026' },
    { v: '1.2', datum: '10 Feb 2025' },
    { v: '1.1', datum: '3 Jun 2024' },
    { v: '1.0', datum: '15 Jan 2024' },
  ],
}

const GD = {
  nev: 'CNC-1',
  tipus: 'CNC machining centre',
  allapot: 'Running',
  hom: { cimke: 'Spindle temperature', hatar: 'limit: 70 °C' },
  aram: { cimke: 'Current draw', ertek: '11.9 A', hatar: 'limit: 18 A' },
  ciklus: { cimke: 'Cycles / hour', ertek: '25' },
  darab: { cimke: 'Parts this shift', ertek: '23' },
  szimulalt: 'The data is simulated.',
}

export const PAROK_LAPOK: typeof HU.PAROK_LAPOK = {
  honlap: { alak: 'p', adatFej: utvonal('csomagok'), labl: { felirat: 'Packages and prices', href: utvonal('csomagok') } },
  rendeles: {
    alak: 'l',
    adat: {
      fej: '',
      labl: { felirat: 'Try it', href: '/demos/lapszabaszat/' },
      blokkok: [
        { t: 'sorok', sorok: [{ cimke: 'Order name or code', ertek: 'Hallway cabinet – trial' }, { cimke: 'Material colour code, name', ertek: 'White furniture board – SAMPLE' }] },
        { t: 'oszlopok', oszlopok: [tetel(0), tetel(1)] },
      ],
    },
    szabaly: {
      fej: '2 items',
      blokkok: [
        { t: 'osszes', cimke: 'Summary', szam: '5', felirat: 'parts' },
        { t: 'sorok', sorok: [{ cimke: 'Net finished area', ertek: '1.219 m²' }, { cimke: '0.4 / 0.8 mm edge banding', ertek: '1.44 m' }, { cimke: '2 mm ABS edge banding', ertek: '1.692 m' }] },
        { t: 'szoveg', s: 'Calculated from the finished sizes, without cutting loss or allowance. This is not a quote.', halk: true, e: 1 },
      ],
    },
  },
  gepkonyv: {
    alak: 'p',
    adat: {
      fej: '/demos/kezikonyv/',
      labl: { felirat: 'Try it', href: '/demos/kezikonyv/' },
      blokkok: [
        { t: 'szoveg', s: `${GK.gyarto[0]}\n${GK.gyarto[1]}`, halk: true },
        { t: 'cim', s: GK.modell },
        {
          t: 'sorok',
          sorok: [
            { cimke: 'Serial number', ertek: 'MV200-0001' },
            { cimke: 'Manual', ertek: `v${GK.egysegek['MV200-0001'].v}` },
            { cimke: 'Issued', ertek: GK.kiadasok[1]!.datum },
            { cimke: 'Manufactured', ertek: GK.egysegek['MV200-0001'].gyartva },
          ],
        },
        { t: 'cim', s: 'MV200-0002', e: 1 },
        { t: 'sorok', e: 1, sorok: [{ cimke: 'Manual', ertek: `v${GK.egysegek['MV200-0002'].v}` }, { cimke: 'Manufactured', ertek: GK.egysegek['MV200-0002'].gyartva }] },
        { t: 'cim', s: 'Issued' },
        { t: 'lista', elemek: GK.kiadasok.map((k, i) => ({ s: `v${k.v}  ${k.datum}`, mono: true, ...(i > 0 ? { e: 5 - i } : {}) })) },
      ],
    },
    szabaly: {
      fej: '29 bit',
      blokkok: [
        { t: 'sorok', sorok: [{ cimke: RETEG.mintavetel, ertek: '1 module' }, { cimke: RETEG.minta, ertek: String(QR_SOR0.length) }] },
        { t: 'qr' },
        { t: 'cim', s: 'This edition belongs to this serial number.' },
        { t: 'szoveg', s: `MV200-0001 → v${GK.egysegek['MV200-0001'].v}`, mono: true, e: 1 },
      ],
    },
  },
  gepadat: {
    alak: 'l',
    adat: {
      fej: '/demos/adatgyujto/',
      labl: { felirat: 'Try it', href: '/demos/adatgyujto/' },
      blokkok: [
        { t: 'osszes', cimke: GD.nev, szam: GD.tipus, felirat: GD.allapot },
        {
          t: 'sorok',
          sorok: [
            { cimke: GD.hom.cimke, ertek: `${fmt(HOM_NYUGALOM)} °C`, halk: { s: ` / ${GD.hom.hatar}` }, elo: true },
            { cimke: GD.aram.cimke, ertek: GD.aram.ertek, halk: { s: ` / ${GD.aram.hatar}` } },
            { cimke: GD.ciklus.cimke, ertek: GD.ciklus.ertek },
            { cimke: GD.darab.cimke, ertek: GD.darab.ertek },
          ],
        },
        { t: 'szoveg', s: GD.szimulalt, halk: true },
      ],
    },
    szabaly: {
      fej: `${fmt(HOM_NYUGALOM)} °C`,
      blokkok: [
        { t: 'sorok', sorok: [{ cimke: RETEG.mintavetel, ertek: '1 minute' }, { cimke: RETEG.minta, ertek: String(CNC1_HOMERSEKLET.length) }] },
        { t: 'mintak' },
        { t: 'szoveg', s: GD.szimulalt, halk: true },
      ],
    },
  },
}

export function honlapLapok(belepo: { tartalmaz: readonly (string | null | { kerdes: string })[]; kell: readonly string[]; nemTartalmaz: readonly string[] }): { adat: LapTartalom; szabaly: LapTartalom } {
  const sz = belepo.tartalmaz.filter((p): p is string => typeof p === 'string')
  const e = [1, 2, 0, 0, 0]
  const n = belepo.nemTartalmaz.length
  return {
    adat: {
      fej: PAROK_LAPOK.honlap.adatFej,
      labl: PAROK_LAPOK.honlap.labl,
      blokkok: [{ t: 'cim', s: BELEPO_CIMEK.tartalmaz }, { t: 'lista', elemek: sz.map((s, i) => ({ s, ...(e[i] ? { e: e[i]! } : {}) })) }],
    },
    szabaly: {
      fej: '',
      blokkok: [
        { t: 'sorok', sorok: [{ cimke: RETEG.jel, ertek: RETEG.rajzolt }] },
        { t: 'cim', s: BELEPO_CIMEK.kell },
        { t: 'lista', elemek: belepo.kell.map((s) => ({ s })) },
        { t: 'cim', s: BELEPO_CIMEK.nem },
        { t: 'lista', elemek: belepo.nemTartalmaz.map((s, i) => ({ s, e: n - i })) },
      ],
    },
  }
}

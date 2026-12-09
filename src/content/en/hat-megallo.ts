import type * as HU from '../hat-megallo'
import type { Iker } from '../iker'
import type { Terulet } from '../hat-megallo'
import type { MunkaId } from '../munkak'
import { KARTYA_SZOVEG } from './bemutatok'
import { BELEPOK } from './belepok'
import { CSOMAGOK_LAB } from './csomagok'
import { KALAND } from './kaland'
import { ELO_FELIRAT, MUNKAK, teny } from './munkak'
import { EVEK } from './munkaim'
import { BEMUTATKOZO } from './szegmensek/bemutatkozo'
import { GEPKONYV, GYARTO_FELEL } from './szegmensek/gepkonyv'
import { LAPSZABASZAT } from './szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from './szegmensek/termekleiras'
import { TERULETEK } from './tapasztalat'

// English twin of ../hat-megallo.ts (the words of the Example, Works and Trust stops). The sentences taken from approved paragraphs are cut the same way, and the cut throws if a paragraph changes shape.

function mondatok(szoveg: string, db: number): string[] {
  const ki = szoveg.split(/(?<=\.)\s+/).filter(Boolean)
  if (ki.length !== db) throw new Error(`hat-megallo (en): the paragraph "${szoveg.slice(0, 40)}…" has ${ki.length} sentences, ${db} expected`)
  return ki
}

const ESET_MUNKA = 'lelek-es-nyelv' as const satisfies MunkaId
const LELEK = MUNKAK.find((m) => m.id === ESET_MUNKA)
if (!LELEK?.feladat || !LELEK.amitCsinaltam || !LELEK.amitKap) throw new Error('hat-megallo (en): the Lélek & Nyelv block of the works page lacks the task, the "what I did" or the "what you get" row')

export const ESET: Iker<typeof HU.ESET> = {
  megallo: 'Example',
  fajta: LELEK.fajta,
  cim: LELEK.nev,
  sorok: [
    { cimke: 'Challenge', szoveg: LELEK.feladat },
    { cimke: 'Solution', szoveg: LELEK.amitCsinaltam },
    { cimke: 'Result', szoveg: LELEK.amitKap },
  ] as const,
  csomag: {
    cimke: 'A package like this',
    nev: BELEPOK.bemutatkozo.nev,
    ar: BELEPOK.bemutatkozo.ar,
    idoCimke: KARTYA_SZOVEG.ido,
    ido: BEMUTATKOZO.belepo.ido,
  },
  gomb: 'I want a site like this',
  level: BEMUTATKOZO.kapcsolat.level,
  elo: { felirat: ELO_FELIRAT, href: teny(ESET_MUNKA).href },
}

const BIZONYITEKOK: Readonly<Record<string, readonly MunkaId[]>> = {
  villamosmernok: ['adatgyujto', 'rollin'],
  szoftverfejleszto: ['lelek-es-nyelv', 'lapszabaszat'],
}

export const BIZONYITEK: Iker<typeof HU.BIZONYITEK> = {
  megallo: 'Works',
  cim: 'Two fields, one pair of hands.',
  bizonyitekCimke: 'My work',
  jelentesCimke: 'What it means for you',
  teruletek: TERULETEK.map((t): Terulet => {
    const [mit, jelentes] = mondatok(t.reszlet, 2)
    const lista = BIZONYITEKOK[t.id]
    if (!lista) throw new Error(`hat-megallo (en): the area ${t.id} has no proof`)
    return {
      id: t.id,
      cim: t.cim,
      mit: mit!,
      jelentes: jelentes!,
      bizonyitekok: lista.map((id) => {
        const m = teny(id)
        return { id, fajta: m.fajta, nev: m.nev, href: m.href, kulso: m.href.startsWith('http'), szimulalt: id === 'adatgyujto' }
      }),
    }
  }),
  zaro: EVEK.zaro,
}

export const PORTRE: { fajl: string; alt: string; szelesseg: number; magassag: number } | null = null

const elsoMondat = (szoveg: string): string => szoveg.split(/(?<=\.)\s+/)[0]!

const DONTES_MONDAT = elsoMondat(CSOMAGOK_LAB.fizetes)

export const BIZALOM: Iker<typeof HU.BIZALOM> = {
  megallo: KALAND.bizalom.cim,
  cim: KALAND.bizalom.mondat,
  kinekValoCimke: 'Who it is for',
  kinekNemCimke: 'Who it is not for',
  folyamatCimke: 'How it goes',
  kinekValo: [
    { kinek: TERMEKLEIRAS.hos.kinek, mit: 'product descriptions from your existing data' },
    { kinek: GEPKONYV.hos.kinek, mit: 'a digital machine manual with a QR code' },
    { kinek: LAPSZABASZAT.hos.kinek, mit: 'an online order form' },
    { kinek: BEMUTATKOZO.hos.kinek, mit: 'a company profile site, from the design to the operation' },
  ] as const,
  kinekNem: [TERMEKLEIRAS.csomagMondatok[0]!, GYARTO_FELEL, 'If you are looking for product photos, pricing or translation: the product description package does not include them.'] as readonly string[],
  lepesek: [
    { mikor: 'Day 0', cim: 'You write', szoveg: 'In short: what should work, and what should end up on the screen.' },
    { mikor: 'By the end of the next working day', cim: 'I reply' },
    { mikor: 'We agree a time', cim: 'A 15-minute talk', szoveg: 'At a time agreed by email.' },
    { mikor: 'Before the work', cim: 'A fixed-fee quote', szoveg: elsoMondat(CSOMAGOK_LAB.dij) },
    { mikor: 'After the first part is delivered', cim: 'First part, then a decision', szoveg: DONTES_MONDAT },
  ] as readonly { mikor: string; cim: string; szoveg?: string }[],
  kijarat: { tovabb: 'We continue', megall: 'You do not continue', jegyzet: DONTES_MONDAT },
}

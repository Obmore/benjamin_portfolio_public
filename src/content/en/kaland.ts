import type * as HU from '../kaland'
import type { Iker } from '../iker'
import { HIVAS_LEVEL, VALASZIDO, VALLALKOZO, levelCim } from './alapadatok'
import { JEL } from './fooldal'
import { GEPADAT_MAX, GEPADAT_MIN, MINTAK, gepadatIdo } from './mintak'
import { HANG } from './hang'
import { gepadatOlvasat, percOra, szam } from './gepadat-olvasat'
import { RETEG } from './retegek'

// English twin of ../kaland.ts: the strings of the 3D world. The structure and the functions mirror the original; the numbers are functions of the samples (./mintak), so they are the same in both languages.
const NBSP = '\u{a0}'

const HONLAP_BLOKK_SABLON = 'Row {sor}, column {oszlop}: the average colour of the area of the original picture between pixels {x0}\u{2013}{x1} horizontally and {y0}\u{2013}{y1} vertically.'

function sablonTolt(sablon: string, ertekek: Record<string, number>): string {
  return sablon.replace(/\{(\w+)\}/g, (_, k: string) => String(ertekek[k] ?? ''))
}

const HONLAP_PAR = JEL.nyito.parok.find((p) => p.id === 'honlap')
const GEPADAT_PAR = JEL.nyito.parok.find((p) => p.id === 'gepadat')
const GEPADAT_MUNKA = JEL.munkak.tetelek.find((m) => m.id === 'adatgyujto')
const HONLAP_MUNKA = JEL.munkak.tetelek.find((m) => m.id === 'lelek-es-nyelv')
if (!HONLAP_PAR || !GEPADAT_PAR || !GEPADAT_MUNKA || !HONLAP_MUNKA) throw new Error('kaland (en): the first screen no longer has the website pair or the machine-data pair')

if (typeof VALASZIDO !== 'string') throw new Error('kaland (en): the response time is no longer a plain sentence')

const { gepadat, honlap } = MINTAK
const EGYSEG = `${NBSP}${gepadat.egyseg}`
const MUSZAK = `${percOra(gepadat.kezdetPerc)}\u{2013}${percOra(gepadat.muszakValtas.perc)}`

export const KALAND: Iker<typeof HU.KALAND> = {
  vezerlok: {
    nev: '3D view',
    kilepes: { felirat: 'Plain view', nev: 'Plain view: leave the 3D view', billentyu: 'Esc' },
    hang: HANG.felirat,
    hangAllapot: HANG.allapot,
    nyugodt: { felirat: 'Calm', nev: 'Calm view' },
    ut: 'The route',
    csuszka: 'Depth (time)',
    betoltes: 'Loading',
    hiba: 'The 3D view did not start just now. The page is complete without it.',
    hibaKilepes: 'Back to the page',
  },
  fooldal: {
    gorgess: 'Scroll',
    vissza: 'Back to the world',
    megallok: { nyitas: 'Home' },
    jelfutas: {
      cimkek: ['01 \u{b7} SIGNAL', '02 \u{b7} DATA', '03 \u{b7} PAGE'] as const,
      szonda: ['SIGNAL \u{b7} RAW', 'DATA \u{b7} CLEAN SIGNAL', 'PAGE \u{b7} END OF THE SIGNAL'] as const,
    },
  },
  jatek: {
    honlap: {
      gomb: 'I would like a sample',
      kep: 'The original picture',
      sablon: HONLAP_BLOKK_SABLON,
      blokk: (sor: number, oszlop: number, t: { x0: number; x1: number; y0: number; y1: number }): string =>
        sablonTolt(HONLAP_BLOKK_SABLON, { sor: sor + 1, oszlop: oszlop + 1, x0: t.x0, x1: t.x1 - 1, y0: t.y0, y1: t.y1 - 1 }),
    },
  },
  kapcsolat: {
    felirat: JEL.kapcsolat.link,
    href: `mailto:${VALLALKOZO.email}`,
    cim: JEL.nav.kapcsolat,
    adat: VALLALKOZO.email,
    mondat: JEL.kapcsolat.cim,
    valaszido: VALASZIDO,
    beszelgetes: { felirat: HIVAS_LEVEL.felirat, href: levelCim(HIVAS_LEVEL) },
    urlap: {
      cim: 'Message with a form',
      nev: 'Name',
      email: 'Email address',
      miben: 'How can I help?',
      honnan: 'Where did you hear about me?',
      nemKotelezo: 'optional',
      gomb: 'Compose the email',
      megjegyzes: 'The email opens in your own mail program, and you send it from there. Nothing reaches me until you send it.',
      kesz: 'Your mail program opens with the finished email. If it does not, write to the address above.',
      targy: 'Enquiry from the site',
    },
  },
  gepadat: {
    cim: GEPADAT_PAR.kulcs,
    szimulalt: JEL.nyito.gepadat.szimulalt,
    mondat: `The spindle temperature of the demo machine ${gepadat.gep} during the morning shift (${MUSZAK}), once a minute.`,
    olvasat: (i: number): string => gepadatOlvasat(i, gepadat.ertekek[i]!, gepadat.kezdetPerc),
    feliratok: {
      ora: (i: number): string => gepadatIdo(i),
      ertek: (i: number): string => `${szam(gepadat.ertekek[i]!)}${EGYSEG}`,
      csucs: (i: number): string => `peak ${szam(gepadat.ertekek[i]!)}${EGYSEG} \u{b7} ${gepadatIdo(i)}`,
      melypont: (i: number): string => `low ${szam(gepadat.ertekek[i]!)}${EGYSEG} \u{b7} ${gepadatIdo(i)}`,
      muszakvaltas: `${percOra(gepadat.muszakValtas.perc)} shift change`,
      szeles: `${honlap.racs.oszlop}${NBSP}blocks`,
      magas: `${honlap.racs.sor}${NBSP}blocks`,
    },
    ikerCim: 'The hourly readings and the extremes',
    ikerOsszegzes: `Between ${MUSZAK.replace('\u{2013}', ' and ')} the spindle temperature ranged from ${szam(GEPADAT_MIN)} to ${szam(GEPADAT_MAX)}${EGYSEG}. ${JEL.nyito.gepadat.szimulalt}`,
    link: GEPADAT_MUNKA.link,
  },
  honlap: {
    cim: HONLAP_PAR.kulcs,
    mondat: HONLAP_PAR.mondat,
    alt: JEL.nyito.honlap.kep.alt,
    minta: 'The picture is made of samples: each one is the average colour of a small part of the page image.',
    meretek: `The picture is ${honlap.racs.oszlop}${NBSP}blocks wide and ${honlap.racs.sor}${NBSP}blocks high.`,
    olvasat: `The client’s website \u{b7} ${honlap.racs.oszlop} \u{d7} ${honlap.racs.sor} blocks \u{b7} ${honlap.racs.oszlop * honlap.racs.sor} samples`,
    link: HONLAP_MUNKA.link,
  },
  munkak: {
    cim: JEL.nav.munkak,
    mondat: JEL.munkak.cim,
    tetelek: JEL.munkak.tetelek,
    retegek: RETEG.nevek,
    mind: JEL.munkak.mind,
  },
  bizalom: {
    cim: 'Trust',
    mondat: 'Who it is for, and how it goes.',
  },
}

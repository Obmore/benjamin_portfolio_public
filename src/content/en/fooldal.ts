import type * as HU from '../fooldal'
import type { Iker } from '../iker'
import { HIVAS_LEVEL, TIPUSTABLA, VALLALKOZO } from './alapadatok'
import { altKell, ELO_FELIRAT, ROLLIN_KEP_ALT, teny } from './munkak'
import type { MunkaId } from '../munkak'
import { HOM_NYUGALOM, fmt } from '../../site/fooldal/jelalak'
import { utvonal } from '../../site/utvonal'

// English twin of ../fooldal.ts (every string of the home page). The structure, the keys and the numbers are the Hungarian module's; the wording is English. The builder code below mirrors the original.
export type { ParId } from '../fooldal'

export const META: Iker<typeof HU.META> = {
  cim: 'Benjámin Ott – custom websites and technical software',
  leiras: 'Electrical engineer and embedded systems developer: custom websites and technical software, from the signal to the browser. Work and demos you can try.',
}

type MunkaJel = 'qr' | 'panel' | 'temp' | 'speech' | 'charge'

interface FooldalSzoveg {
  cim?: string
  mondat: string
  alt?: string
  jel: MunkaJel
}

const FOOLDAL_MUNKAK = {
  kezikonyv: {
    cim: 'Machine manual with a QR code (demo)',
    mondat: 'The QR code on the machine opens the machine’s own manual, in the edition that belongs to its serial number.',
    alt: 'Demo: the machine manual with a QR code, the operating manual of the sample company Minta Gépgyár with a QR code on the data plate.',
    jel: 'qr',
  },
  lapszabaszat: {
    cim: 'Panel-cutting order form (demo)',
    mondat: 'The customer enters the items, the summary adds them up at once, and the finished form is downloaded in Excel.',
    alt: 'Demo: a panel-cutting order form with the items being entered.',
    jel: 'panel',
  },
  adatgyujto: {
    cim: 'Machine data in one place (demo)',
    mondat: 'On the cards of three machines you see the temperature, the current draw, the cycle count and the part count in one place.',
    alt: 'Demo: machine data in one place, on cards with status, part count and last fault.',
    jel: 'temp',
  },
  rollin: {
    mondat: 'Hotel scooter and bicycle rental with docking and charging stations. I worked in a team on the web interface, the server and the station software.',
    alt: ROLLIN_KEP_ALT,
    jel: 'charge',
  },
  'lelek-es-nyelv': {
    mondat: 'A profile site for a mental-health counsellor and English teacher, from the design to the operation.',
    alt: 'The profile website of Lélek & Nyelv.',
    jel: 'speech',
  },
} satisfies Partial<Record<MunkaId, FooldalSzoveg>>

const JEL_MUNKAK = (Object.keys(FOOLDAL_MUNKAK) as (keyof typeof FOOLDAL_MUNKAK)[]).map((id) => {
  const t = teny(id)
  const m: FooldalSzoveg = FOOLDAL_MUNKAK[id]
  const kulso = t.href.startsWith('http')
  return {
    id,
    cim: m.cim ?? t.nev,
    mondat: m.mondat,
    kep: t.kep && { fajl: `${t.kep.alap.replace('/work/', '')}${t.kep.egyfajl ? '' : '-1200'}.webp`, alt: altKell(t, m.alt) },
    jel: m.jel,
    link: { felirat: kulso ? ELO_FELIRAT : 'Try it', href: t.href, kulso },
  }
})

const JEL_OLVASAT: Record<MunkaJel, string> = { qr: '29 bit', panel: '', temp: `${fmt(HOM_NYUGALOM)} °C`, speech: '', charge: '' }

const ELO_WEBOLDAL_SZAM = 'one'

const NYITO_PAROK = [
  { id: 'honlap', kulcs: 'Website', munka: 'lelek-es-nyelv', jel: 'speech', olvasat: JEL_OLVASAT.speech, fejOlvasat: teny('lelek-es-nyelv').href.replace(/^https?:\/\//, '').replace(/\/$/, '') },
  { id: 'rendeles', kulcs: 'Order', munka: 'lapszabaszat', jel: 'panel', olvasat: '', fejOlvasat: teny('lapszabaszat').href },
  { id: 'gepkonyv', kulcs: 'Manual', munka: 'kezikonyv', jel: 'qr', olvasat: JEL_OLVASAT.qr, fejOlvasat: JEL_OLVASAT.qr },
  { id: 'gepadat', kulcs: 'Machine data', munka: 'adatgyujto', jel: 'temp', olvasat: JEL_OLVASAT.temp, fejOlvasat: JEL_OLVASAT.temp },
] as const satisfies readonly { id: string; kulcs: string; munka: keyof typeof FOOLDAL_MUNKAK; jel: MunkaJel; olvasat: string; fejOlvasat: string }[]

export const JEL: Iker<typeof HU.JEL> = {
  kicker: `${VALLALKOZO.nev} \u{b7} ${VALLALKOZO.szakma}`,
  h1: { sorok: ['Custom websites', 'and technical', 'software.'] as const },
  alcim: {
    elso: 'From signal to browser.',
    tovabb: `Demos you can try for a machine manual, a panel-cutting order and machine data, plus ${ELO_WEBOLDAL_SZAM} live website.`,
  },
  akciok: {
    weboldal: { felirat: 'I need a website', href: utvonal('csomagok', '#szolgaltatas-bemutatkozo') },
    szoftver: { felirat: 'I need technical software', href: '#kapcsolat' },
  },
  nyito: {
    kulcsok: { nev: 'Choose an example' },
    kijelzo: 'Browser',
    parok: NYITO_PAROK.map((p) => ({ ...p, mondat: FOOLDAL_MUNKAK[p.munka].mondat })),
    honlap: {
      fej: 'Package',
      cim: 'Company profile site',
      sorok: [
        ['Contents', 'Up to six sections, built from your texts and photos, easy to read on a phone.'],
        ['Delivery time', 'Usually ready within three weeks, once I have the texts and the photos.'],
      ] as const,
      kep: { fajl: 'lelek-es-nyelv-telefon.webp', szelesseg: 780, magassag: 928, alt: FOOLDAL_MUNKAK['lelek-es-nyelv'].alt },
    },
    rendeles: {
      fej: 'Order form',
      cim: 'Item 01',
      sorok: [
        ['Board ID', 'BL-01'],
        ['Length, grain direction (mm)', '720'],
        ['Width (mm)', '400'],
        ['Pieces', '2'],
      ] as const,
      kep: { fajl: 'demo-lapszabaszat-kijelzo.webp', szelesseg: 1165, magassag: 960, alt: 'Demo: the panel-cutting order form filled in, with the summary on the right.' },
    },
    gepkonyv: {
      fej: 'Data plate',
      cim: 'MV-200 band saw',
      sorok: [
        ['Serial number', 'MV200-0001'],
        ['Manual', 'v1.2'],
        ['Issued', '10 Feb 2025'],
      ] as const,
      qrCimke: 'The code on the machine',
      qrAlt: 'QR code: the address of the machine manual demo.',
      kep: { fajl: 'demo-kezikonyv-telefon.webp', szelesseg: 780, magassag: 928, alt: 'Demo: the first screen of the QR-code machine manual on a phone.' },
    },
    gepadat: {
      eszkoz: { legenda: 'Machine data', kerdes: 'Query', valasz: 'Response', tipus: 'BUS-3' },
      gep: { nev: 'CNC-1', tipus: 'CNC machining centre', allapot: 'Running' },
      cellak: [
        ['Spindle temperature', 'temp', ''],
        ['Current draw', '', '11.9 A'],
        ['Cycles / hour', '', '25'],
        ['Parts this shift', '', '23'],
      ] as const,
      szimulalt: 'The data is simulated.',
      alt: 'The temperature curve of the machine card.',
    },
    savAlt: 'The signal of the selected example on the wire: the curve runs into the browser’s display.',
  },
  futas: { fut: 'Run', all: 'Stop', egyszeri: 'Single capture', nev: 'Run / Stop: play the waveform' },
  nav: { munkak: 'Works', csomagok: 'Packages', kapcsolat: 'Contact' },
  munkak: {
    cim: 'Open it, click it, try it',
    reszlet: 'The detail',
    skala: 'M 5:1',
    mind: { felirat: 'All works', href: utvonal('munkaim') },
    kabelAlt: 'The signal of the selected work on the cable: the curve runs into the connector at the bottom of the controller.',
    tipustabla: TIPUSTABLA,
    tipustablaNev: 'Nameplate',
    elso: 2,
    tetelek: JEL_MUNKAK,
    olvasat: JEL_OLVASAT,
    tervezett: { cim: 'Next: yours.', fej: 'Planned', link: { felirat: 'Contact', href: '#kapcsolat' } },
  },
  partnerek: {
    cim: 'Who I have worked with',
    nevek: ['Voltrack', 'Rollin Technologies', 'DomInterior', 'Lélek & Nyelv'],
    ajanlat: 'For a specific task I also offer a fixed-price package. The packages and prices are on a separate page.',
    link: { felirat: 'Packages and prices', href: utvonal('csomagok') },
  },
  kapcsolat: {
    cim: 'What should work, and what should end up on the screen?',
    masolas: 'Copy',
    link: 'Email me',
    beszelgetes: HIVAS_LEVEL.felirat,
    kimasolva: 'Copied',
    hiba: 'Error',
    allapotHiba: 'Copying failed. The address is selected: copy it by hand.',
  },
}

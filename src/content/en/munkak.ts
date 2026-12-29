import { TENYEK as HU_TENYEK, type MunkaId } from '../munkak'

// English twin of ../munkak.ts. The facts (ids, addresses, picture files and sizes) are the Hungarian module's own; the names and the page's sentences are English.
export { ALLOMAS_MUNKAK, altKell, technikaCimkek } from '../munkak'

interface Forras {
  id: string
  nev: string
  fajta: string
  href: string
  kep: { alap: string; szelesseg: number; magassag: number; egyfajl?: true } | null
}

export const ELO_FELIRAT = 'View the live site'
export const ROLLIN_KEP_ALT = 'The Rollin charging station with five docked electric scooters.'

const NEV: Record<MunkaId, string> = {
  kezikonyv: 'Machine manual with a QR code',
  lapszabaszat: 'Panel-cutting order form',
  adatgyujto: 'Machine data in one place',
  rollin: 'Rollin Technologies',
  'lelek-es-nyelv': 'Lélek & Nyelv',
}
const FAJTA: Record<MunkaId, string> = { kezikonyv: 'Demo', lapszabaszat: 'Demo', adatgyujto: 'Demo', rollin: 'Team project', 'lelek-es-nyelv': 'Client work' }

export const TENYEK: readonly Forras[] = HU_TENYEK.map((t) => ({ ...t, nev: NEV[t.id], fajta: FAJTA[t.id] }))

export function teny(id: MunkaId): Forras {
  const t = TENYEK.find((x) => x.id === id)
  if (!t) throw new Error(`Unknown work: ${id}`)
  return t
}

const KEP_ARANY = 1.6

interface MunkaimSzoveg {
  sorok: string[]
  feladat?: string
  amitCsinaltam?: string
  amitKap?: string
  technika?: string
  gomb: string
  alt: string
}

const MUNKAIM_SZOVEG = {
  'lelek-es-nyelv': {
    sorok: ['Profile site for a mental-health counsellor and English teacher'],
    feladat: 'Build a profile site for the two services of a mental-health counsellor and English teacher.',
    amitCsinaltam: 'I designed and built the site, wrote its texts, set up the domain and hosting, and I have run it ever since.',
    amitKap: 'Visitors learn about the two service areas, how the work together goes, and how to get in touch. Your own profile site could look like this too. For this job I also wrote the texts; for the Company profile site package you provide them.',
    technika: 'React, Tailwind CSS, Vite.',
    gomb: ELO_FELIRAT,
    alt: 'The opening screen of the Lélek & Nyelv site (in Hungarian): a headline reading “Biztos tér. Bátrabb hang.” (“A safe space. A braver voice.”), a short introduction below it, and a button.',
  },
  rollin: {
    // The label above already says "Team project" (fajta): the line no longer repeats it (2026-12-16; both lines approved by the owner on 2026-12-16 (text card: "Mind mehet így")).
    sorok: ['At a former employer', 'Electric scooter and bicycle rental for hotels'],
    // The twin of the Hungarian line: the text PR of 2026-12-22 (the owner approves it by its merge).
    feladat: 'Software for the hotel rental of electric scooters and bicycles: the rental software and the program that runs the docking stations.',
    amitCsinaltam: 'In the team I worked on two pieces of software: the rental software (web interface, server-side system, remote control of the electric bicycles) and the station software running on a Raspberry Pi.',
    amitKap: 'The front desk can start the unlocking from the software. Locking a returned vehicle, ending the rental and charging happen automatically.',
    technika: 'React, TypeScript, .NET, Azure, Raspberry Pi, Python.',
    gomb: ELO_FELIRAT,
    alt: ROLLIN_KEP_ALT,
  },
} satisfies Partial<Record<MunkaId, MunkaimSzoveg>>

function cimke(href: string): string {
  if (!/^https?:\/\//.test(href)) return href
  return new URL(href).hostname
}

export const MUNKAK = /* @__PURE__ */ (Object.keys(MUNKAIM_SZOVEG) as (keyof typeof MUNKAIM_SZOVEG)[]).map((id) => {
  const t = teny(id)
  const { alt, gomb, ...mezok }: MunkaimSzoveg = MUNKAIM_SZOVEG[id]
  if (!t.kep) throw new Error(`/en/works/: the work needs a picture: ${id}`)
  const arany = t.kep.szelesseg / t.kep.magassag
  if (Math.abs(arany - KEP_ARANY) > 0.005) throw new Error(`/en/works/: the picture is not 16:10: ${id} (${t.kep.szelesseg} × ${t.kep.magassag})`)
  return { id, nev: t.nev, fajta: t.fajta, cim: cimke(t.href), ...mezok, elo: { felirat: gomb, href: t.href }, kep: { ...t.kep, alt } }
})

export const SAJAT_HONLAP = {
  cim: 'This website',
  szoveg: 'I designed and built this website too.',
  technika: 'Vite, TypeScript.',
  // DRAFT (2026-12-29), waiting for the owner's approval
  adatlap: {
    sugo: 'Your browser measured this just now, on this page:',
    elsoSzoveg: 'First text on the screen',
    fajlok: 'Files downloaded',
    fajlokErtek: '{db}, {kb} KB',
    fajlokTar: '{db}, from the cache',
    suti: 'Cookies',
    mas: 'Files requested from another address',
    meres: 'visitor statistics',
    masNincs: 'none',
  },
}

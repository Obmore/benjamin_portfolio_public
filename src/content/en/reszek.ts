import type * as HU from '../reszek'
import type { Iker } from '../iker'

// English twin of ../reszek.ts. Approved by the owner on 2026-12-14 (ANGOL_ELES open for the four part pages).

export const RESZEK: Iker<typeof HU.RESZEK> = {
  vissza: 'Back to the workbench',
  ajanlat: {
    kiprobal: 'Try it',
    utana: 'After that',
    havi: 'Monthly',
    // Drafts of the "B · Rajzlap" UI (2026-12-14), not yet approved.
    poz: 'Pos.',
    tartalmazza: 'Contains',
    nemTartalmazza: 'Does not contain:',
  },
  weboldal: {
    meta: {
      cim: 'Websites for small businesses – Benjámin Ott',
      leiras: 'An introduction site, product texts for a web shop, custom web solutions and hosting for small businesses, at a fixed price or by a custom quote.',
    },
    kicker: 'Website',
    h1: 'Websites for small businesses.',
    lead: 'An introduction site, product texts and hosting at fixed prices. If you need something custom, we first talk through what you need.',
    rajzAlt: 'The workbench laptop; its screen shows a website being built.',
    ajanlatokCim: 'Packages and prices',
    munkakCim: 'Work',
  },
  mernoki: {
    meta: {
      cim: 'Engineering solutions for technical companies – Benjámin Ott',
      leiras: 'Digital machine manuals with a QR code, online order forms, machine data processed in Python, automated routine tasks and a CRA pre-screening for technical companies.',
    },
    kicker: 'Engineering solutions',
    h1: 'Engineering solutions for technical companies.',
    lead: 'Machine manuals with a QR code, online order forms, machine data in Python and automation. As an electrical engineer I understand the task from the measurement to the web page.',
    // Draft of 2026-12-17, the twin of the Hungarian line: not yet approved by the owner.
    rajzAlt: 'The workbench pen plotter; its sheet carries a system plan: machine, data, screen.',
    ajanlatokCim: 'Solutions and prices',
    craCim: 'CRA pre-screening',
    munkakCim: 'Work',
    craSzoveg: 'Do you make or sell a product with digital elements? A few questions show whether the Cyber Resilience Act may apply to it.',
  },
  kapcsolat: {
    meta: {
      cim: 'Contact – Benjámin Ott',
      leiras: 'Write an email: describe how you work now, what causes difficulty and what result you would like.',
    },
    kicker: 'Contact',
    h1: 'Write, and we will talk it through.',
    linkedin: 'LinkedIn',
    partnerekCim: 'I have worked with',
    // The lines are the facelift's (2026-12-16), approved by the owner on 2026-12-16 (text card: "Mind mehet így"); the names and links are the Hungarian page's.
    partnerek: [
      { nev: 'Voltrack', sor: 'VPN network operation, AI development' },
      { nev: 'Rollin Technologies', sor: 'software for hotel scooter and bike rental (teamwork)', href: 'https://rollindocking.com/hotel' },
      { nev: 'DomInterior', sor: 'portfolio site development', href: 'https://dominterior.hu/', nyelv: 'hu' },
      { nev: 'Lélek & Nyelv', sor: 'profile site, design and hosting', href: 'https://lelekesnyelv.hu/', nyelv: 'hu' },
    ],
    // The facelift's lines (2026-12-16), approved by the owner on 2026-12-16 (text card: "Mind mehet így"), like the Hungarian ones; step 2 is the approved sentence that stood under the first-message question.
    // The step titles drop the "I" of the Hungarian verbs: English step headings read as plain verbs.
    rolamHorgony: 'benjamin',
    rolamCim: 'Who you are talking to',
    rolam: 'I am Benjámin Ott, an electrical engineer. I like it when scattered, manual work turns into a usable system that people then actually use.',
    lepesekCim: 'How I work',
    lepesek: [
      { cim: 'Understand', szoveg: 'I look at how you work today and where things get stuck.' },
      { cim: 'Put in order', szoveg: 'A smaller, already usable version comes first.' },
      { cim: 'Simplify', szoveg: 'I keep refining it until it runs by itself.' },
    ],
  },
}

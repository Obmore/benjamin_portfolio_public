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
  reszlet: 'Detail',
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
    rajzAlt: 'The workbench instrument: the noisy signal goes in, the clean one comes out.',
    ajanlatokCim: 'Solutions and prices',
    craCim: 'CRA pre-screening',
    craSzoveg: 'Do you make or sell a product with digital elements? A few questions show whether the Cyber Resilience Act may apply to it.',
  },
  egyedi: {
    meta: {
      cim: 'Custom system: device and software in one – Benjámin Ott',
      leiras: 'When the task reaches from the hardware to the web interface: device and software in one, by a custom quote. An example: the Rollin charging stations.',
    },
    kicker: 'Custom system',
    h1: 'Device and software in one.',
    lead: 'When the task reaches from the device to the web interface, I think it through as one. The Rollin charging and docking station was such a task.',
    rajzAlt: 'The workbench charging pillar, cabled to the laptop.',
    peldaCim: 'Example',
    ajanlatCim: 'How it starts',
    ajanlatSzoveg:
      'Describe briefly how it works now and what you would like. I look it over, we talk it through, and then I send a written quote with the exact scope, the price and the expected time.',
  },
  kapcsolat: {
    meta: {
      cim: 'Contact – Benjámin Ott',
      leiras: 'Write an email: describe how you work now, what causes difficulty and what result you would like.',
    },
    kicker: 'Contact',
    h1: 'Write, and we will talk it through.',
    emailCim: 'Email',
    linkedin: 'LinkedIn',
    partnerekCim: 'I have worked with',
    partnerek: ['Voltrack', 'Rollin Technologies', 'DomInterior', 'Lélek & Nyelv'],
  },
}

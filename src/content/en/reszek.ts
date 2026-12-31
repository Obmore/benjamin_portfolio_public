import type * as HU from '../reszek'
import type { Iker } from '../iker'

// English twin of ../reszek.ts. Approved by the owner on 2026-12-14 (ANGOL_ELES open for the four part pages).

export const RESZEK: Iker<typeof HU.RESZEK> = {
  vissza: 'Back to the home page',
  ajanlat: {
    // says so on the page, as the samples' links do: the demos are in Hungarian
    kiprobal: 'Try it (in Hungarian)',
    utana: 'After that',
    havi: 'Monthly',
    // The contents table's words: the text PR of 2026-12-22 (the owner approves it by its merge).
    poz: 'No.',
    tartalmazza: 'Includes',
    nemTartalmazza: 'Not included:',
    // DRAFT (2026-12-29), waiting for the owner's approval
    demoKep: 'Demo with made-up data, in Hungarian',
  },
  masolas: { gomb: 'Copy address', kesz: 'Copied', hiba: 'Copying failed. The address is selected: copy it by hand.' },
  weboldal: {
    meta: {
      cim: 'Websites for small businesses – Benjámin Ott',
      leiras: 'An introduction site, product texts for a web shop, custom web solutions and hosting for small businesses, at a fixed price or by a custom quote.',
    },
    kicker: 'Website',
    h1: 'Websites for small businesses.',
    lead: 'An introduction site, product texts and hosting at fixed prices.',
    mas: { elo: 'If you need ', link: 'a custom web solution', utan: ', for example an interface of your own or an internal record, we first talk through what you need.' },
    rajzAlt: 'The workbench laptop; its screen shows a website being built.',
    // DRAFT (2026-12-29), waiting for the owner's approval
    darabok: ['Sample page, a made-up bakery', 'Laptop'],
    telefonAlt: 'The same page on a phone.',
    ajanlatokCim: 'Packages and prices',
    munkakCim: 'Work',
  },
  mernoki: {
    meta: {
      cim: 'Engineering solutions for technical companies – Benjámin Ott',
      leiras: 'Digital machine manuals with a QR code, online order forms, machine data processed in Python and automated routine tasks for technical companies.',
    },
    kicker: 'Engineering solutions',
    h1: 'Engineering solutions for technical companies.',
    lead: 'Machine manuals with a QR code, online order forms, machine data in Python and automation. As an electrical engineer I understand the task from the measurement to the web page.',
    mas: { elo: 'Do you have a different task? I also build ', link: 'custom web solutions', utan: ', for example an interface of your own, status tracking or an internal record.' },
    // The twin of the Hungarian line: the text PR of 2026-12-22 (the owner approves it by its merge).
    rajzAlt: 'The workbench pen plotter; its sheet carries a system plan: machine, data, interface.',
    // DRAFT (2026-12-29), waiting for the owner's approval
    darabok: ['System plan, a sample', 'Pen plotter'],
    ajanlatokCim: 'Solutions and prices',
    munkakCim: 'Work',
  },
  kapcsolat: {
    meta: {
      cim: 'Contact – Benjámin Ott',
      leiras: 'Write an email: describe how you work now, what causes difficulty and what result you would like.',
    },
    kicker: 'Contact',
    h1: 'Write, and we will talk it through.',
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
      { cim: 'Understand', szoveg: 'I look at how you work today and where things get stuck. For custom work this is the paid Technical assessment.' },
      { cim: 'Put in order', szoveg: 'For a bigger job, a smaller, already usable version comes first.' },
      { cim: 'Simplify', szoveg: 'I keep refining it until it runs by itself.' },
    ],
  },
}

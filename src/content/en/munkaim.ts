import type * as HU from '../munkaim'
import type { Iker } from '../iker'

// English twin of ../munkaim.ts (the text of the works page).
export const MUNKAIM_META: Iker<typeof HU.MUNKAIM_META> = {
  cim: 'Works – Ott Benjámin',
  leiras: 'Finished work seen through a small business: what the task was, what I did, and what the client gets from it. With live sites and demos you can try.',
}

export const MUNKAIM_OLDAL: Iker<typeof HU.MUNKAIM_OLDAL> = {
  cim: 'Works and years',
  kiemelt: 'years',
  bevezeto: 'For each piece of work I describe what the task was, what I did, and what a small business gets from it. Where there is a live site, you can open it.',
  munkakCim: 'Finished work',
  cimkek: { feladat: 'The task', amitCsinaltam: 'What I did', amitKap: 'What you get', technika: 'Technology:' },
}

export const EVEK: Iker<typeof HU.EVEK> = {
  cim: 'Years',
  tablazat: { felirat: 'Years', ev: 'Year', terulet: 'Area' },
  zaro: 'I work as a sole proprietor, on my own: you talk to me, there is no middleman, and the person you agree the work with is the person who does it.',
}

export const ROLLIN_KEP: Iker<typeof HU.ROLLIN_KEP> = {
  fenykep: 'Photo',
  alairas: 'Photo from rollindocking.com.',
}

export const MUNKAIM_KAPCSOLAT: Iker<typeof HU.MUNKAIM_KAPCSOLAT> = {
  cim: 'Want similar work?',
  szoveg: 'Tell me what you would like built. A few sentences are enough: I will look it over and write back with what I suggest.',
  targy: 'Enquiry: from your works page',
}

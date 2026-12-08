import { MINTAK as HU_MINTAK } from '../mintak'

// English twin of ../mintak.ts: the samples (numbers, the picture's block means) are the Hungarian module's own, the functions are re-exported; only the demo's label strings are English.
export { GEPADAT_MIN, GEPADAT_MAX, gepadatIdo, honlapRGBA, blokkRacs, honlapSorrend, blokkAtlag } from '../mintak'
export type { Blokkok, BlokkTeglalap } from '../mintak'

export const MINTAK = {
  gepadat: {
    ...HU_MINTAK.gepadat,
    jel: 'Spindle temperature',
    lepes: '1 minute',
    muszakValtas: { perc: HU_MINTAK.gepadat.muszakValtas.perc, szoveg: 'Shift change: afternoon, 14:00–22:00. The shift report has restarted.' },
  },
  honlap: HU_MINTAK.honlap,
} as const

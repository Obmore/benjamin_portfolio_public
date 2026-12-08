import type { TemaSzoveg } from '../tema'

// English twin of ../tema.ts: the words of the "Theme" menu. The three palette names stay proper names.
export type { TemaSzoveg } from '../tema'

export const TEMA: TemaSzoveg = {
  gomb: 'Theme',
  panel: 'Theme settings',
  paletta: 'Colours',
  mod: 'Appearance',
  palettak: { aranypor: 'Aranypor', cianotipia: 'Cianotípia', smaragd: 'Smaragd' },
  modok: { rendszer: 'System', vilagos: 'Light', sotet: 'Dark' },
}

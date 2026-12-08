import type { Mod, Paletta } from '../site/tema-kulcs.ts'

/**
 * The words of the "Téma" menu (the header key that replaces "Sötét mód", the world bar's key, the English imprint). New text of 2026-12-02, approved by the owner on 2026-12-04
 * (the "Téma" menu). The three palette names are proper names and stay the same in English.
 */
export interface TemaSzoveg {
  /** The key's label and name. */
  gomb: string
  /** The name of the group of controls the key opens. */
  panel: string
  /** The legend of the palette choice. */
  paletta: string
  /** The legend of the light / dark choice. */
  mod: string
  palettak: Record<Paletta, string>
  modok: Record<Mod, string>
}

export const TEMA_HU: TemaSzoveg = {
  gomb: 'Téma',
  panel: 'Téma beállításai',
  paletta: 'Színek',
  mod: 'Megjelenés',
  palettak: { aranypor: 'Aranypor', cianotipia: 'Cianotípia', smaragd: 'Smaragd' },
  modok: { rendszer: 'Rendszer', vilagos: 'Világos', sotet: 'Sötét' },
}

/** The English imprint (the only English page). */
export const TEMA_EN: TemaSzoveg = {
  gomb: 'Theme',
  panel: 'Theme settings',
  paletta: 'Colours',
  mod: 'Appearance',
  palettak: { aranypor: 'Aranypor', cianotipia: 'Cianotípia', smaragd: 'Smaragd' },
  modok: { rendszer: 'System', vilagos: 'Light', sotet: 'Dark' },
}

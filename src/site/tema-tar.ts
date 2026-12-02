// The theme behaviour the home page (src/site/fooldal/tema.ts), the other pages (src/site/keret.ts) and the world's bar (src/site/vilag-sav/sav.ts) share: the stored choices (palette and
// light / dark, with blocked-storage handling), "chosen during this visit", following the system, the browser's theme-color, the event the world listens to, and the "Téma" menu that
// makes the choices. The head snippet (src/site/jel-fej.ts) runs before any module, so it carries an inline copy of the read and takes only the keys and the valid values from
// tema-kulcs.ts (DOM-free, so the build side can import them without the DOM types).

import type { TemaSzoveg } from '../content/tema.ts'
import { MODOK, PALETTA_ALAP, PALETTA_KULCS, PALETTAK, TEMA_ERTEKEK, TEMA_KULCS, type Mod, type Paletta, type Tema } from './tema-kulcs.ts'
export type { Mod, Paletta, Tema }

// Set when the visitor chose a theme during this visit: from then on the page no longer follows the system (also with a blocked storage).
let valasztott = false

/** The stored choice, or null when there is none, it is not a valid value, or the storage is blocked. */
function taroltTema(): Tema | null {
  try {
    const t = localStorage.getItem(TEMA_KULCS)
    return TEMA_ERTEKEK.find((v) => v === t) ?? null
  } catch {
    return null // blocked storage: nothing is stored
  }
}

/** What the menu shows for light and dark: the stored theme, or "rendszer" when there is none. */
export function taroltMod(): Mod {
  return taroltTema() ?? 'rendszer'
}

/** The theme the system asks for now. */
export function rendszerTema(): Tema {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'sotet' : 'vilagos'
}

/** Remembers the visitor's choice (and that it was made this visit); a blocked or full storage only means it is not kept. */
export function tarolTema(t: Tema): void {
  valasztott = true
  try {
    localStorage.setItem(TEMA_KULCS, t)
  } catch {
    /* blocked or full storage: the choice just is not kept */
  }
}

/** The menu's choice: a theme is remembered; "rendszer" forgets the stored one, so the page follows the system again (also for the rest of this visit). */
export function tarolMod(m: Mod): void {
  if (m !== 'rendszer') return tarolTema(m)
  valasztott = false
  try {
    localStorage.removeItem(TEMA_KULCS)
  } catch {
    /* blocked storage: nothing was stored */
  }
}

/** The palette the page shows (the head snippet put it on <html> before the first paint; the default one when it is missing or not valid). */
export function aktualisPaletta(): Paletta {
  const p = document.documentElement.getAttribute('data-paletta')
  return PALETTAK.find((v) => v === p) ?? PALETTA_ALAP
}

/** Remembers the visitor's palette; a blocked or full storage only means it is not kept. */
export function tarolPaletta(p: Paletta): void {
  try {
    localStorage.setItem(PALETTA_KULCS, p)
  } catch {
    /* blocked or full storage: the choice just is not kept */
  }
}

/** Calls `fn` when the system theme changes, only while the visitor has made no choice this visit and none is stored. */
export function kovesdARendszert(fn: (t: Tema) => void, signal?: AbortSignal): void {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!valasztott && taroltTema() === null) fn(e.matches ? 'sotet' : 'vilagos')
  }, { signal })
}

/** The browser's theme-color follows the page (every meta that has a media query), in the paper colour the page has now. */
function bongeszoSzin(): void {
  const papir = getComputedStyle(document.documentElement).getPropertyValue('--papir').trim()
  if (!papir) return
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"][media]')) m.content = papir
}

/**
 * The page's colours have changed (a palette or a theme was put on <html>): the browser's theme-color follows, and a `jel-tema` event tells whoever draws with the tokens, the world
 * and the menus, to read them again.
 */
export function temaValtott(): void {
  bongeszoSzin()
  window.dispatchEvent(new Event('jel-tema'))
}

/** Puts the palette on <html> at once (the colours fade in the 160 ms of .tsec) and tells the page. */
export function palettaAlkalmaz(p: Paletta): void {
  document.documentElement.setAttribute('data-paletta', p)
  temaValtott()
}

export interface TemaMenu {
  /** The panel the key opens (already inserted after the key). */
  panel: HTMLElement
  /** Closes the panel without moving the focus. */
  zar(): void
}

let menuSzam = 0

/**
 * The "Téma" menu: a disclosure. `gomb` (inside a `position: relative` parent) opens a panel inserted right after it with two groups of radio buttons: the palette (the three names,
 * each with its swatch) and light / dark / system. A choice applies at once and is remembered; the panel stays open. Light / dark is applied by the page (`modAllit` gets the theme
 * the choice means: "rendszer" gives the system's), because each page turns its sections its own way; the palette is put on <html> here. The panel closes with Escape (the focus goes
 * back to the key), with a click or a focus outside, and with the key again. The radios follow every `jel-tema` event, so a second menu on the page stays in step.
 */
export function temaMenu(gomb: HTMLButtonElement, szoveg: TemaSzoveg, modAllit: (t: Tema) => void, signal?: AbortSignal): TemaMenu {
  const id = `tmenu-${++menuSzam}`
  const panel = document.createElement('div')
  panel.className = 'tmenu'
  panel.id = id
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', szoveg.panel)
  panel.hidden = true

  function csoport<T extends string>(felirat: string, nev: string, ertekek: readonly T[], cimkek: Record<T, string>, minta: boolean, valt: (v: T) => void): Map<T, HTMLInputElement> {
    const keret = document.createElement('fieldset')
    keret.className = 'tmenu-cs'
    const cim = document.createElement('legend')
    cim.textContent = felirat
    keret.append(cim)
    const radiok = new Map<T, HTMLInputElement>()
    for (const v of ertekek) {
      const sor = document.createElement('label')
      sor.className = 'tmenu-o'
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = `${id}-${nev}`
      radio.value = v
      radio.addEventListener('change', () => { if (radio.checked) valt(v) }, { signal })
      sor.append(radio)
      if (minta) {
        const sw = document.createElement('span')
        sw.className = 'tmenu-sw'
        sw.setAttribute('data-paletta', v)
        sw.setAttribute('aria-hidden', 'true')
        sor.append(sw)
      }
      const szo = document.createElement('span')
      szo.className = 'tmenu-n'
      szo.textContent = cimkek[v]
      sor.append(szo)
      keret.append(sor)
      radiok.set(v, radio)
    }
    panel.append(keret)
    return radiok
  }

  const palettak = csoport(szoveg.paletta, 'paletta', PALETTAK, szoveg.palettak, true, (p) => {
    tarolPaletta(p)
    palettaAlkalmaz(p)
  })
  const modok = csoport(szoveg.mod, 'mod', MODOK, szoveg.modok, false, (m) => {
    tarolMod(m)
    modAllit(m === 'rendszer' ? rendszerTema() : m)
  })

  const mintaGomb = gomb.querySelector('.tmenu-sw')
  const frissit = (): void => {
    const p = aktualisPaletta()
    const m = taroltMod()
    for (const [v, r] of palettak) r.checked = v === p
    for (const [v, r] of modok) r.checked = v === m
    mintaGomb?.setAttribute('data-paletta', p)
  }
  window.addEventListener('jel-tema', frissit, { signal })
  frissit()

  const nyitva = (): boolean => !panel.hidden
  // The header may be a stacking context of its own (the page's view transition names it), which would keep the panel under the sections that follow it: while the menu is open the header lifts itself (tema-menu.css).
  const fejlec = gomb.closest('header')
  const allit = (be: boolean): void => {
    panel.hidden = !be
    gomb.setAttribute('aria-expanded', String(be))
    fejlec?.toggleAttribute('data-tmenu-nyitva', be)
  }
  gomb.setAttribute('aria-controls', id)
  gomb.setAttribute('aria-expanded', 'false')
  gomb.after(panel)
  gomb.addEventListener('click', () => allit(!nyitva()), { signal })
  const bent = (n: EventTarget | null): boolean => n instanceof Node && (panel.contains(n) || gomb.contains(n))
  document.addEventListener('pointerdown', (e) => { if (nyitva() && !bent(e.target)) allit(false) }, { signal })
  const fokuszKint = (e: FocusEvent): void => { if (nyitva() && e.relatedTarget && !bent(e.relatedTarget)) allit(false) }
  panel.addEventListener('focusout', fokuszKint, { signal })
  gomb.addEventListener('focusout', fokuszKint, { signal })
  // Escape closes it wherever the focus is, in the key or the panel; the focus goes back to the key
  const escape = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !nyitva()) return
    e.stopPropagation() // the world bar's own Escape (closing its menu) must not also run
    allit(false)
    gomb.focus()
  }
  gomb.addEventListener('keydown', escape, { signal })
  panel.addEventListener('keydown', escape, { signal })
  return { panel, zar: () => allit(false) }
}

import fs from 'node:fs'
import { expect, type Locator, type Page } from '@playwright/test'

// Helpers for the "Téma" menu (src/site/tema-tar.ts) and for the token file's values per palette and theme.

export type Mod = 'rendszer' | 'vilagos' | 'sotet'
export type Paletta = 'aranypor' | 'cianotipia' | 'smaragd'
export const PALETTAK: readonly Paletta[] = ['aranypor', 'cianotipia', 'smaragd']
export const MODOK: readonly Mod[] = ['rendszer', 'vilagos', 'sotet']

/** The header's key (the page's header; the world bar's key is `.vsav-tema`). */
export const KULCS = '.tkey'
export const SAV_KULCS = '.vsav-tema'

/** Opens the menu when it is closed and returns its panel. `kulcs` is the selector of the key that opens it. */
export async function temaMenuNyit(page: Page, kulcs: string = KULCS): Promise<Locator> {
  const gomb = page.locator(kulcs)
  await expect(gomb).toBeEnabled()
  if ((await gomb.getAttribute('aria-expanded')) !== 'true') await gomb.click()
  const panel = page.locator(`#${await gomb.getAttribute('aria-controls')}`)
  await expect(panel).toBeVisible()
  return panel
}

/** Chooses light, dark or system in the menu (opening it first). */
export async function modValaszt(page: Page, mod: Mod, kulcs: string = KULCS): Promise<void> {
  const panel = await temaMenuNyit(page, kulcs)
  await panel.locator(`input[value="${mod}"]`).check()
}

/** Chooses a palette in the menu (opening it first). */
export async function palettaValaszt(page: Page, paletta: Paletta, kulcs: string = KULCS): Promise<void> {
  const panel = await temaMenuNyit(page, kulcs)
  await panel.locator(`input[value="${paletta}"]`).check()
}

/** Seeds the visitor's stored choices before the page's own scripts run (null = nothing stored). */
export async function tarolt(page: Page, tema: Mod | null, paletta: Paletta | null): Promise<void> {
  await page.addInitScript(([t, p]) => {
    try {
      if (t && t !== 'rendszer') localStorage.setItem('jel-tema', t)
      if (p) localStorage.setItem('jel-paletta', p)
    } catch { /* blocked storage */ }
  }, [tema, paletta] as const)
}

export const rootTema = (page: Page) => page.locator('html').getAttribute('data-tema')
export const rootPaletta = (page: Page) => page.locator('html').getAttribute('data-paletta')

// ---- the token file ----
const css = fs.readFileSync(new URL('../../src/site/fooldal/jel-tokens.css', import.meta.url), 'utf8')
const block = (open: string): string => {
  const at = css.indexOf(open)
  if (at < 0) throw new Error(`token rule not found: ${open}`)
  return css.slice(at, css.indexOf('}', at))
}
/** The declarations of a palette's light or dark rule. */
export function tokenBlock(paletta: Paletta, tema: 'vilagos' | 'sotet'): string {
  if (paletta === 'aranypor') return block(tema === 'vilagos' ? ':root:not([data-tema="sotet"]),:root [data-tema="vilagos"]{' : ':root[data-tema="sotet"],:root [data-tema="sotet"]{')
  const p = `:root[data-paletta="${paletta}"]`
  return block(tema === 'vilagos' ? `${p}:not([data-tema="sotet"]),${p} [data-tema="vilagos"]{` : `${p}[data-tema="sotet"],${p} [data-tema="sotet"]{`)
}
/** One token's lower-case hex value of a palette's light or dark rule. */
export function token(paletta: Paletta, tema: 'vilagos' | 'sotet', nev: string): string {
  const m = new RegExp(`--${nev}:(#[0-9a-f]{6});`, 'i').exec(tokenBlock(paletta, tema))
  if (!m) throw new Error(`--${nev} is not a hex token of ${paletta} ${tema}`)
  return m[1]!.toLowerCase()
}
/** A computed `rgb(...)` as lower-case #rrggbb. */
export const hex = (rgb: string): string => '#' + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')

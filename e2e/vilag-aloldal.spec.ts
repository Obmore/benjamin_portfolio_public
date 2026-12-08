import { expect, test, type Page } from '@playwright/test'
import type { Proba, Vilag } from '../src/vilag/tipusok'

// The live world behind /megrendeles/ (owner pick 2026-12-08, concept B "Olvasó út"; src/site/vilag-aloldal/): the head script's gate (megrendeles/index.html) puts the world's layout on before
// the first paint, the controller loads the world engine in background mode, frames the Bizalom line under the head's rail and then, as the visitor reads, beside the docked column (from 1100 px)
// or in the window above each stop (below), and lights the node of the stop being read. Chromium on SwiftShader, admitted through window.__vilagProba: this proves the wiring, the geometry and
// the fallbacks, never a GPU's frame times or the look on a real screen.
test.describe.configure({ timeout: 240_000 })

/** The controller's test face (src/site/vilag-aloldal/vilag-aloldal.ts `VilagAloldal`; that module imports the build's virtual modules, so the spec states it). */
interface VilagAloldal {
  vilag(): Vilag | null
  aktualis(): number
  kiemelt(): number | null
  mod(): 'fej' | 'dokk' | 'ablak'
}

declare global {
  interface Window {
    __vilagProba?: Proba
    __vilagAloldal?: VilagAloldal
  }
}

const OLDAL = '/megrendeles/'
const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function eszkoz(page: Page, proba: Proba = { szoftveres: true }): Promise<void> {
  await page.addInitScript((p) => {
    window.__vilagProba = p
    Object.defineProperty(Navigator.prototype, 'deviceMemory', { configurable: true, get: () => 8 })
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { configurable: true, get: () => 8 })
  }, proba)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

async function vilagNyitva(page: Page): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('al-vilag-kesz'), { timeout: 120_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagAloldal?.vilag()?.allapot().fazis), { timeout: 60_000 }).toBe('nyitva')
}

/** The line's nodes as the world reports them (centres of their boxes, CSS px of the viewport). */
async function csomopontok(page: Page): Promise<{ i: number; x: number; y: number }[]> {
  return page.evaluate(() =>
    (window.__vilagAloldal?.vilag()?.allapot().targyak.find((t) => t.id === 'bizalom')?.reszek ?? []).map((r) => ({ i: r.i, x: (r.doboz.x0 + r.doboz.x1) / 2, y: (r.doboz.y0 + r.doboz.y1) / 2 })),
  )
}

/** Puts a stop's top under the bar, the place it is read at. */
async function megallohoz(page: Page, sel: string): Promise<void> {
  await page.evaluate((s) => {
    const sav = document.querySelector('.al-sav')!.getBoundingClientRect().bottom
    const el = document.querySelector(s)!
    window.scrollTo({ top: Math.round(el.getBoundingClientRect().top + scrollY - sav - 24), behavior: 'instant' })
  }, sel)
}

test.describe('a wide screen (1440 x 900, mouse)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('A1: the world opens behind the page, aria-hidden; at the head the six live nodes stand under the six rail labels and the still picture gives way', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await expect(html(page)).toHaveClass(osztaly('al-vilag-var'))
    await vilagNyitva(page)
    const gyoker = page.locator('.vilag[data-hatter]')
    await expect(gyoker).toHaveAttribute('aria-hidden', 'true')
    await expect(gyoker).toHaveAttribute('inert', '')
    await expect(page.locator('#top')).not.toHaveAttribute('inert')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => window.__vilagAloldal!.mod())).toBe('fej')
    await expect(page.locator('.sin-svg')).toHaveCSS('opacity', '0', { timeout: 5_000 })

    const cimkek = await page.locator('.sin-lista > li').evaluateAll((l) =>
      l.map((li) => {
        const r = li.getBoundingClientRect()
        return { x: r.left + r.width / 2, lent: r.bottom }
      }),
    )
    expect(cimkek).toHaveLength(6)
    await expect.poll(async () => (await csomopontok(page)).length, { timeout: 30_000 }).toBe(6)
    // the framing settles in a step or two (the controller corrects it from the world's report once the page is still)
    await expect
      .poll(async () => {
        const n = await csomopontok(page)
        return Math.max(...n.map((c) => Math.abs(c.x - cimkek[c.i]!.x)))
      }, { timeout: 20_000 })
      .toBeLessThan(6)
    const n = await csomopontok(page)
    // each node right under its label: below the label's text, within the label's own link box (which runs down to the node)
    for (const c of n) expect(Math.abs(c.y - (cimkek[c.i]!.lent - 18))).toBeLessThan(8)
    // nothing lit at the head
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toBeNull()
  })

  test('A2: reading a package docks the page: the free area is beside the column, the package\'s node is lit and its tag carries its number, name and price from the page', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    await megallohoz(page, '[data-al-megallo="1"]')
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.mod())).toBe('dokk')
    await expect(html(page)).toHaveClass(osztaly('al-vilag-dokk'))
    expect(await page.evaluate(() => window.__vilagAloldal!.kiemelt())).toBe(1)
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toEqual([1])

    const oszlop = await page.locator('[data-al-megallo="1"] .cs-par').evaluate((el) => el.getBoundingClientRect().right)
    // the nodes stand right of the column (the frame is centred on the free area, the line's ends may run under the veil)
    await expect.poll(async () => Math.min(...(await csomopontok(page)).map((c) => c.x)), { timeout: 10_000 }).toBeGreaterThan(oszlop)

    const cimke = page.locator('.alv-cimke')
    await expect(cimke).toBeVisible()
    const nev = (await page.locator('#szolgaltatas-gepkonyv .adl-cim').textContent())!.trim()
    const ar = (await page.locator('#szolgaltatas-gepkonyv .adl-ossz').textContent())!.trim()
    await expect(cimke.locator('.alv-cimke-szam')).toHaveText('02')
    await expect(cimke.locator('.alv-cimke-nev')).toHaveText(nev)
    await expect(cimke.locator('.alv-cimke-ar')).toContainText(ar)
    // the tag stands in the free area, clear of the column
    const t = await cimke.boundingBox()
    expect(t!.x).toBeGreaterThan(oszlop)
    expect(t!.x + t!.width).toBeLessThanOrEqual(1440)

    // the last stops: "További szolgáltatások" lights node 5, the foot of the page "Kapcsolat", node 6
    await megallohoz(page, '#egyeb-szolgaltatasok')
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.kiemelt())).toBe(4)
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.kiemelt())).toBe(5)
    await expect(cimke.locator('.alv-cimke-nev')).toHaveText('Kapcsolat')
    await expect(cimke.locator('.alv-cimke-ar')).toHaveCount(0)
  })

  test('A3: a rail label under the pointer lights its node; a click on a node is a click on the rail\'s own jump link; the "Mozgás" key stills the world and starts it again', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    await page.locator('.sin-lista > li').nth(2).locator('a').hover()
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toEqual([2])
    await page.mouse.move(5, 300)
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toBeNull()

    await megallohoz(page, '[data-al-megallo="0"]')
    const jelolo = page.locator('.alv-jelolo[data-i="3"]')
    await expect(jelolo).toBeVisible()
    await jelolo.click()
    await expect(page).toHaveURL(/#szolgaltatas-bemutatkozo$/)
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.kiemelt()), { timeout: 10_000 }).toBe(3)

    const kulcs = page.locator('[data-alv-mozgas]')
    await expect(kulcs).toBeEnabled()
    await expect(kulcs).toHaveAttribute('aria-checked', 'true')
    await expect(kulcs).toHaveAccessibleName(/^Mozgás/)
    await kulcs.click()
    await expect(kulcs).toHaveAttribute('aria-checked', 'false')
    await expect(kulcs.locator('.alv-szo')).toHaveText('ki')
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().nyugodt)).toBe(true)
    await kulcs.click()
    await expect(kulcs).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().nyugodt)).toBe(false)
    // the two keys stay apart: the pause opens no menu, and the "Téma" key is still the one that does
    await expect(kulcs).not.toHaveAttribute('aria-controls', /.+/)
    await expect(page.locator('.tkey')).toHaveCount(1)
    await expect(page.locator('.tkey')).toBeEnabled()
    await page.locator('.tkey').click()
    await expect(page.locator('.tkey')).toHaveAttribute('aria-expanded', 'true')
  })

  test('A4: the world file never arrives: after the deadline the page is the still page again (no world layout, the still picture, no key)', async ({ page }) => {
    await eszkoz(page, { szoftveres: true, letoltesHatarido: 1_500 })
    await page.route('**/vilag/vilag-*.js', () => {
      /* held: never answered */
    })
    await page.goto(OLDAL)
    await expect(html(page)).toHaveClass(osztaly('al-vilag-var'))
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'), { timeout: 20_000 })
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('.sin-svg')).toHaveCSS('opacity', '1')
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
    // the still layout: the packages stand beside their text again
    const par = await page.locator('[data-al-megallo="0"] .cs-par').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
    expect(par).toBe(2)
  })

  test('A4b: the world\'s own script never loads (blocked): the page script takes the layout off at once', async ({ page }) => {
    await eszkoz(page, { szoftveres: true })
    await page.route('**/assets/vilag-aloldal-futtat-*.js', (route) => route.abort())
    await page.goto(OLDAL)
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'), { timeout: 5_000 })
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
    const par = await page.locator('[data-al-megallo="0"] .cs-par').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
    expect(par).toBe(2)
  })

  test('A5: reduced motion keeps the still page from the start', async ({ page }) => {
    await page.addInitScript(() => {
      window.__vilagProba = { szoftveres: true }
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(OLDAL)
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'))
    await page.waitForTimeout(1_500)
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
  })
})

test.describe('a phone (390 x 844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('T1: each stop has a window onto the world above it; the window in view frames the line and lights its stop\'s node; nothing is wider than the screen', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    // the bar's first row holds the name and both keys (the "Téma" key as its swatch, the pause key without be/ki), and the bar scrolls away with the page
    const sav = await page.locator('.al-sav').evaluate((el) => Array.from(el.querySelectorAll<HTMLElement>('.al-marka, [data-alv-mozgas], .tkey')).map((k) => k.getBoundingClientRect()))
    for (const r of sav) {
      expect(r.right).toBeLessThanOrEqual(390)
      expect(r.top).toBe(sav[0].top)
    }
    await expect(page.locator('[data-alv-mozgas] .alv-szo')).toBeHidden()
    await expect(page.locator('.al-sav')).toHaveCSS('position', 'relative')

    const elso = page.locator('[data-al-megallo="2"]')
    const ablak = await elso.evaluate((el) => parseFloat(getComputedStyle(el).marginTop))
    expect(ablak).toBeGreaterThan(150)
    // the window of the second package in the middle of the screen
    await page.evaluate((h) => {
      const el = document.querySelector('[data-al-megallo="2"]')!
      window.scrollTo({ top: Math.round(el.getBoundingClientRect().top + scrollY - h / 2 - innerHeight / 2), behavior: 'instant' })
    }, ablak)
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.mod())).toBe('ablak')
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.kiemelt())).toBe(2)
    const top = await elso.evaluate((el) => el.getBoundingClientRect().top)
    // the line stands in the window: between the window's top and the stop's block
    await expect
      .poll(async () => {
        const n = await csomopontok(page)
        return n.length === 6 && n.every((c) => c.y > top - ablak && c.y < top && c.x > 0 && c.x < 390)
      }, { timeout: 20_000 })
      .toBe(true)
    // the stop's block is painted: the world shows only in the windows
    expect(await elso.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  })
})

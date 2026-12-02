import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { hex, KULCS, modValaszt, MODOK, PALETTAK, palettaValaszt, rootPaletta, rootTema, tarolt, temaMenuNyit, token, type Mod, type Paletta } from './support/tema'

// The "Téma" menu (src/site/tema-tar.ts) on the pages that carry the shared header: how it opens and closes, what it offers, that its choices hold on every page and in the first frame, the English
// imprint's words, the page without script, and that no palette or theme breaks the accessibility scan.

const OLDALAK = ['/megrendeles/', '/munkaim/', '/impresszum/', '/aszf/', '/adatkezeles/']
const papirNow = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--papir').trim())

test.describe('the menu', () => {
  test.use({ colorScheme: 'light' })

  test('the key is a disclosure: it names its panel, opens it, closes it with Escape (focus back), with a click outside and when the focus leaves', async ({ page }) => {
    await page.goto('/impresszum/')
    const key = page.locator(KULCS)
    await expect(key).toBeEnabled()
    await expect(key).toHaveAttribute('aria-expanded', 'false')
    const id = await key.getAttribute('aria-controls')
    expect(id).toMatch(/^tmenu-\d+$/)
    const panel = page.locator(`#${id}`)
    await expect(panel).toBeHidden()
    await expect(panel).toHaveAttribute('role', 'group')
    await expect(panel).toHaveAttribute('aria-label', 'Téma beállításai')

    await key.click()
    await expect(panel).toBeVisible()
    await expect(key).toHaveAttribute('aria-expanded', 'true')
    // the content: two named groups, the three palettes and light / dark / system, one chosen in each
    await expect(panel.locator('fieldset legend')).toHaveText(['Színek', 'Megjelenés'])
    await expect(panel.locator('fieldset').first().locator('label')).toHaveText(['Aranypor', 'Cianotípia', 'Smaragd'])
    await expect(panel.locator('fieldset').nth(1).locator('label')).toHaveText(['Rendszer', 'Világos', 'Sötét'])
    await expect(panel.locator('input:checked')).toHaveCount(2)
    // every row is a 44 px target
    for (const label of await panel.locator('label').all()) expect((await label.boundingBox())!.height).toBeGreaterThanOrEqual(44)

    await key.click()
    await expect(panel).toBeHidden()

    await key.click()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(key).toBeFocused()

    await key.click()
    await page.mouse.click(5, 300)
    await expect(panel).toBeHidden()
    await expect(key).toHaveAttribute('aria-expanded', 'false')

    // Tab out of the last radio: the panel closes (the focus is on the next focusable thing after it, not trapped)
    await key.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeVisible()
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab')
    await expect(panel).toBeHidden()
  })

  test('the panel opens over the page and stays on screen at the widths of the site', async ({ page }) => {
    for (const width of [320, 360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/megrendeles/')
      const panel = await temaMenuNyit(page)
      const box = (await panel.boundingBox())!
      expect(box.x, `${width}: left edge`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `${width}: right edge`).toBeLessThanOrEqual(width)
      // it is the topmost thing at its own centre (no section of the page paints over it)
      const top = await panel.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + 30); return !!t && el.contains(t) })
      expect(top, `${width}: on top`).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}: no horizontal scroll`).toBe(true)
    }
  })

  test('the English imprint has its own words', async ({ page }) => {
    await page.goto('/en/imprint/')
    const key = page.locator(KULCS)
    await expect(key).toHaveAccessibleName('Theme')
    const panel = await temaMenuNyit(page)
    await expect(panel).toHaveAttribute('aria-label', 'Theme settings')
    await expect(panel.locator('legend')).toHaveText(['Colours', 'Appearance'])
    await expect(panel.locator('fieldset').nth(1).locator('label')).toHaveText(['System', 'Light', 'Dark'])
    await expect(panel.locator('fieldset').first().locator('label')).toHaveText(['Aranypor', 'Cianotípia', 'Smaragd'])
  })
})

test.describe('choices hold on every page and in the first frame', () => {
  test.use({ colorScheme: 'light' })

  for (const [paletta, mod] of [['cianotipia', 'sotet'], ['smaragd', 'vilagos'], ['aranypor', 'sotet']] as [Paletta, Mod][]) {
    test(`${paletta} and ${mod}, chosen on one page, are what every other page paints from its first frame`, async ({ page }) => {
      await page.goto('/impresszum/')
      await palettaValaszt(page, paletta)
      await modValaszt(page, mod)
      await expect.poll(() => rootTema(page)).toBe(mod)
      expect(await rootPaletta(page)).toBe(paletta)
      for (const url of [...OLDALAK, '/', '/en/imprint/', '/nincs-ilyen']) {
        await page.goto(url, { waitUntil: 'commit' })
        // the head snippet has run by the time the document element is parsed: the attributes are there before the body paints
        await page.waitForFunction(() => document.documentElement.hasAttribute('data-paletta'))
        expect(await rootPaletta(page), url).toBe(paletta)
        expect(await rootTema(page), url).toBe(mod)
        expect(hex(await papirNow(page)), url).toBe(token(paletta, mod as 'vilagos' | 'sotet', 'papir'))
      }
    })
  }

  test('the page without script shows the default palette and follows the system theme; the key is not offered', async ({ browser }) => {
    for (const scheme of ['light', 'dark'] as const) {
      const ctx = await browser.newContext({ javaScriptEnabled: false, colorScheme: scheme })
      const page = await ctx.newPage()
      await page.goto('/impresszum/')
      await expect(page.locator(KULCS)).toBeHidden()
      expect(await page.locator('html').getAttribute('data-paletta')).toBeNull()
      expect(hex(await papirNow(page)), scheme).toBe(token('aranypor', scheme === 'dark' ? 'sotet' : 'vilagos', 'papir'))
      await ctx.close()
    }
  })

  test('a second tab sees the choice made in the first one on its next load', async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: 'light' })
    const a = await ctx.newPage()
    await a.goto('/aszf/')
    await palettaValaszt(a, 'smaragd')
    const b = await ctx.newPage()
    await b.goto('/adatkezeles/')
    expect(await rootPaletta(b)).toBe('smaragd')
    await ctx.close()
  })
})

// Every palette and every theme passes the accessibility scan with the menu open and, on the legal page, closed.
test.describe('accessibility in every palette and theme', () => {
  for (const paletta of PALETTAK) {
    for (const mod of MODOK.filter((m) => m !== 'rendszer')) {
      test(`axe: ${paletta}, ${mod}: the home page with the menu open and a legal page`, async ({ page }) => {
        test.setTimeout(90_000)
        await tarolt(page, mod, paletta)
        await page.goto('/impresszum/')
        expect((await new AxeBuilder({ page }).analyze()).violations, 'legal page').toEqual([])
        await page.goto('/')
        await expect(page.locator('html')).toHaveClass(/jel-vege/)
        await temaMenuNyit(page)
        expect((await new AxeBuilder({ page }).analyze()).violations, 'home page, menu open').toEqual([])
      })
    }
  }
})

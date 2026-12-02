import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const DEMO = '/demos/termekoldal-ellenorzo/'
const BADGE = 'Bemutató – kitalált bolt és termékek, mintaadatok'
const CTA = 'Ilyet szeretnék a saját adatainkkal'

// Every request that leaves the preview server, and every script error.
function watch(page: Page, baseURL: string | undefined) {
  const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin
  const foreign: string[] = []
  const errors: string[] = []
  page.on('request', (req) => {
    if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== origin) foreign.push(req.url())
  })
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return { foreign, errors }
}

const sum = (page: Page) => page.locator('.sum b').allTextContents()

test.describe('termékoldal-ellenőrző demo', () => {
  test('opens on the LED floodlight with both views, four gaps before and none after', async ({ page, baseURL }) => {
    const seen = watch(page, baseURL)
    await page.goto(DEMO)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termékoldal-ellenőrző')
    await expect(page.locator('.demo-badge')).toHaveText(BADGE)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
    await expect(page.locator('.notice')).toContainText('Ellenőrzőlista, nem jogi minősítés')
    expect(await sum(page)).toEqual(['4', '4', '0'])
    await expect(page.locator('#pane-elotte')).toBeVisible()
    await expect(page.locator('#pane-utana')).toBeVisible()
    await expect(page.locator('#cl-elotte li')).toHaveCount(4)
    await expect(page.locator('#cl-elotte b.bad')).toHaveCount(4)
    await expect(page.locator('#cl-utana b.good')).toHaveCount(4)
    // every corrected value carries its source; the numbers on the markers match the list
    await expect(page.locator('#shop-utana .src')).toHaveCount(4)
    await expect(page.locator('#shop-elotte .n.bad')).toHaveText(['4', '1', '2', '3'])
    expect(seen.foreign).toEqual([])
    expect(seen.errors).toEqual([])
  })

  test('the drill has one item that does not apply, so only three are checked', async ({ page }) => {
    await page.goto(DEMO)
    await page.getByRole('button', { name: 'Ütvefúró' }).click()
    expect(await sum(page)).toEqual(['3', '2', '0'])
    await expect(page.locator('#cl-elotte li').nth(2)).toContainText('nem releváns ennél a terméknél')
    await expect(page.locator('#cl-elotte b.bad')).toHaveCount(2)
    // an item that was fine before has no source mark after, only the corrected ones have
    await expect(page.locator('#shop-utana .src')).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Ütvefúró' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'LED reflektor' })).toHaveAttribute('aria-pressed', 'false')
  })

  test('the pump has three gaps; the view switch shows one pane or both', async ({ page }) => {
    await page.goto(DEMO)
    await page.getByRole('button', { name: 'Szivattyú' }).click()
    expect(await sum(page)).toEqual(['4', '3', '0'])
    await page.getByRole('button', { name: 'Előtte' }).click()
    await expect(page.locator('#pane-elotte')).toBeVisible()
    await expect(page.locator('#pane-utana')).toBeHidden()
    await page.getByRole('button', { name: 'Utána' }).click()
    await expect(page.locator('#pane-elotte')).toBeHidden()
    await expect(page.locator('#pane-utana')).toBeVisible()
    await page.getByRole('button', { name: 'Mindkettő' }).click()
    await expect(page.locator('#pane-elotte')).toBeVisible()
    await expect(page.locator('#pane-utana')).toBeVisible()
  })

  test('a change is announced and the choice is in the address, so it can be shared', async ({ page }) => {
    await page.goto(DEMO)
    await page.getByRole('button', { name: 'Ütvefúró' }).click()
    await expect(page.locator('#allapot')).toHaveText('Akkumulátoros ütvefúró: 3 ellenőrzött tétel, 2 hiányzott, a javítás után 0 hiányzik.')
    await page.getByRole('button', { name: 'Utána' }).click()
    expect(page.url()).toContain('?termek=utvefuro&nezet=utana')
    await page.goto(`${DEMO}?termek=szivattyu&nezet=elotte`)
    expect(await sum(page)).toEqual(['4', '3', '0'])
    await expect(page.locator('#pane-utana')).toBeHidden()
    // an unknown value falls back to the defaults
    await page.goto(`${DEMO}?termek=semmi&nezet=semmi`)
    expect(await sum(page)).toEqual(['4', '4', '0'])
    await expect(page.locator('#pane-utana')).toBeVisible()
  })

  test('the switches keep their keyboard focus after a choice', async ({ page }) => {
    await page.goto(DEMO)
    const gomb = page.getByRole('button', { name: 'Szivattyú' })
    await gomb.focus()
    await page.keyboard.press('Enter')
    await expect(gomb).toBeFocused()
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
  })

  test('the call to action says the approved words and opens a mail to the contact address', async ({ page }) => {
    await page.goto(DEMO)
    // the owner's layer has the same call to action; it is inside a closed details until opened
    await page.getByText('Mit kap ebből a webshop?').click()
    const gombok = page.getByRole('link', { name: CTA })
    await expect(gombok).toHaveCount(2)
    for (const g of await gombok.all()) {
      const href = (await g.getAttribute('href')) ?? ''
      expect(href.startsWith('mailto:ott.benjamin.ev@ottbenjamin.hu?subject=')).toBe(true)
    }
  })

  test('no gap is shown by colour alone and the page has no serious or critical axe findings', async ({ page }) => {
    for (const q of ['', '?termek=utvefuro&nezet=utana', '?termek=szivattyu&nezet=elotte']) {
      await page.goto(DEMO + q)
      await page.locator('#owner').evaluate((d) => ((d as HTMLDetailsElement).open = true))
      const found = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(found.map((v) => v.id), q).toEqual([])
    }
    await page.goto(DEMO)
    for (const t of await page.locator('#shop-elotte .gap').allTextContents()) expect(t).toContain('hiányzik')
  })

  test('on a phone nothing is wider than the screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    for (const q of ['', '?termek=utvefuro', '?termek=szivattyu&nezet=utana']) {
      await page.goto(DEMO + q)
      const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(scroll, q).toBeLessThanOrEqual(width)
    }
  })
})

import { expect, test, type Page } from '@playwright/test'
import { MEGALLOK } from '../src/site/vilag-fooldal/utvonal'

// The English world (the `/en/` home page, built from the English twins of the content, with its own copy of the world's script) and the language pair in the world's bar.
// Chromium on SwiftShader: world mode is admitted via `window.__vilagProba = { szoftveres: true }`. What it proves: the English world opens, its bar carries the pair that leads to the
// Hungarian home (and the Hungarian bar the one that leads to /en/), nothing a visitor reads at any stop has a Hungarian word in it, and on a phone the bar keeps the menu key on the screen.
// What it cannot: how the words sound to an English reader (the owner approves the English page by page), or a real GPU or phone.
test.describe.configure({ timeout: 300_000 })

const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)
const fazis = (page: Page) => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null)

async function vilagNyit(page: Page, url: string): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(url)
  await expect(page.locator('html')).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => fazis(page), { timeout: 150_000 }).toBe('nyitva')
}

/** Words with Hungarian letters that may stand in the English world (case-insensitive): names of people, places, clients, a palette and the demos' made-up names. */
const ENGEDELYEZETT = /^(?:benjámin|ott|lélek|nyelv|sárhida|kossuth|cianotípia|rollin|gépgyár|minta|voltrack|dominterior)$/i
const MAGYAR_SZO = /[\p{L}]*[áéíóöőúüű][\p{L}]*/giu

/** The words with Hungarian letters in what the visitor reads or hears of the page now: the text, and the alt, aria-label, title and placeholder texts. */
async function magyarSzavak(page: Page): Promise<string[]> {
  const szoveg = await page.evaluate(() => {
    const t = [document.body.innerText]
    for (const e of document.querySelectorAll('[aria-label],[alt],[title],[placeholder]')) for (const a of ['aria-label', 'alt', 'title', 'placeholder']) t.push(e.getAttribute(a) ?? '')
    return t.join('\n')
  })
  return [...new Set((szoveg.match(MAGYAR_SZO) ?? []).filter((s) => !ENGEDELYEZETT.test(s)))]
}

test('the English world opens at /en/ and its bar carries the pair that leads to the Hungarian home page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await vilagNyit(page, '/en/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  const par = page.locator('.vsav-nyelv')
  await expect(par).toHaveCount(1)
  await expect(par.locator('[aria-current="true"]')).toHaveText('EN')
  const masik = par.getByRole('link', { name: 'HU – magyar' })
  await expect(masik).toHaveAttribute('href', '/')
  const doboz = (await masik.boundingBox())!
  expect(doboz.height, 'the link is the 44 px of the key').toBeGreaterThanOrEqual(43.5)
})

test('the Hungarian world has the pair too, and it leads to the English home page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await vilagNyit(page, '/')
  const par = page.locator('.vsav-nyelv')
  await expect(par).toHaveCount(1)
  await expect(par.locator('[aria-current="true"]')).toHaveText('HU')
  await expect(par.getByRole('link', { name: 'EN – English' })).toHaveAttribute('href', '/en/')
})

test('no word of the English world is Hungarian at any stop of the route', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await vilagNyit(page, '/en/')
  const megallok = await page.evaluate(() => [...document.querySelectorAll('[data-vilag-megallo]')].map((e) => ({ id: e.getAttribute('data-vilag-megallo')!, top: e.getBoundingClientRect().top + window.scrollY })))
  expect(megallok.map((m) => m.id).sort(), 'the stops of the route').toEqual([...MEGALLOK].sort())
  const lattak = new Map<string, string[]>()
  const nez = async (hol: string) => {
    await page.waitForTimeout(1200)
    for (const szo of await magyarSzavak(page)) lattak.set(szo, [...(lattak.get(szo) ?? []), hol])
  }
  await nez('opening')
  for (const m of megallok) {
    await page.evaluate((t) => window.scrollTo({ top: t, behavior: 'instant' }), m.top)
    await nez(m.id)
  }
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await nez('end')
  expect(Object.fromEntries(lattak), 'Hungarian words and the stops where they show').toEqual({})
})

test.describe('a phone: the bar keeps its menu key on the screen', () => {
  for (const [url, nyelv] of [['/', 'Hungarian'], ['/en/', 'English']] as const) {
    for (const width of [320, 360, 390]) {
      test(`${nyelv} world at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 })
        await vilagNyit(page, url)
        const m = await page.evaluate(() => {
          const r = (s: string) => document.querySelector<HTMLElement>(s)?.getBoundingClientRect()
          return { menu: r('.vsav-menu-gomb'), par: r('.vsav-nyelv'), marka: r('.vsav-marka'), tulcsordul: document.documentElement.scrollWidth - innerWidth }
        })
        expect(m.menu, 'the menu key is there').toBeTruthy()
        expect(m.menu!.right, 'the menu key is inside the screen').toBeLessThanOrEqual(width)
        expect(m.menu!.left, 'the menu key is inside the screen').toBeGreaterThanOrEqual(0)
        expect(m.par!.right, 'the pair is inside the screen').toBeLessThanOrEqual(width)
        expect(m.par!.right, 'the pair does not run under the menu key').toBeLessThanOrEqual(m.menu!.left + 0.5)
        expect(m.tulcsordul, 'no sideways scroll').toBeLessThanOrEqual(0)
      })
    }
  }
})

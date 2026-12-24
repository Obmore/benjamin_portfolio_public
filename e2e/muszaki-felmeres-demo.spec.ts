import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The sample of the paid Technical assessment on an invented example (public/demos/muszaki-felmeres/): says that it is invented, has the template's nine points, and every custom offer links it.
const DEMO = '/demos/muszaki-felmeres/'
const PONTOK = [
  'A feladat',
  'Mit néztem meg',
  'Megállapítások',
  'Kockázatok',
  'Javasolt megoldás',
  'Mi tartozik a munkába, és mi nem',
  'A megvalósítás javasolt elfogadási feltételei',
  'Megvalósítási változatok',
  'Nyitott kérdések',
]

test.describe('technical assessment sample', () => {
  test('says on the first screen that it is invented, is not indexed, and has the nine points in order', async ({ page, baseURL }) => {
    const idegen: string[] = []
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL ?? 'http://127.0.0.1:4173').origin) idegen.push(r.url())
    })
    await page.goto(DEMO)
    await expect(page.locator('.kitalalt')).toBeInViewport()
    await expect(page.locator('.kitalalt')).toContainText('Kitalált példa.')
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
    await expect(page.locator('h2')).toHaveText(['Összefoglaló', ...PONTOK.map((p, i) => `0${i + 1} ${p}`), 'Következő lépés'])
    // no amount: prices come from src/data/pricing.ts only, and this file is copied as it is
    expect(await page.locator('body').innerText()).not.toMatch(/\d\s?Ft\b/)
    expect(idegen).toEqual([])
  })

  for (const [width, height] of [[320, 568], [1280, 800]] as const) {
    test(`at ${width}: no sideways scroll and no accessibility error`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto(DEMO)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
    })
  }

  test('every offer that starts with the assessment links the sample, in both languages', async ({ page }) => {
    for (const [ut, lapok] of [['/weboldal/', ['egyedi']], ['/mernoki/', ['adatok', 'automatizalas']], ['/en/website/', ['egyedi']], ['/en/engineering/', ['adatok', 'automatizalas']]] as const) {
      await page.goto(ut)
      for (const id of lapok) await expect(page.locator(`#${id} a[href="${DEMO}"]`), `${ut}#${id}`).toHaveCount(1)
    }
  })
})

import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Small touches in world mode (2026-12-07: the cue's hairline (three runs only), the hero pill's arrow that nudges on hover, and the phone's chapter rail that fades at its edges and starts and ends clear of the
// fade; 2026-12-09: a scrolling card never scrolls sideways; the markers' tags stand still at a rest of the camera: e2e/vilag-jelolok-nyugalom.spec.ts). Chromium on SwiftShader, the world admitted through the CI hook. Observed on computed styles and boxes, never on screenshots.
test.describe.configure({ timeout: 300_000 })

async function vilagNyit(page: Page, viewport: { width: number; height: number }): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize(viewport)
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

test('the cue has a 48 px hairline whose amber head runs three times only, and the hero pill\'s arrow nudges on hover', async ({ page }) => {
  await vilagNyit(page, { width: 1440, height: 900 })

  const cue = await page.locator('.vf-gorgess').evaluate((e) => {
    const s = getComputedStyle(e, '::after')
    return { content: s.content, szelesseg: s.width, magassag: s.height, nev: s.animationName, ismetles: s.animationIterationCount, idotartam: s.animationDuration }
  })
  expect(cue.content).not.toBe('none')
  expect(cue.szelesseg).toBe('48px')
  expect(cue.magassag).toBe('1px')
  expect(cue.nev).toBe('vf-gorgess-fej')
  // three runs of 1.4 s (4.2 s: under the five seconds WCAG 2.2.2 allows), never an endless one
  expect(cue.ismetles).toBe('3')
  expect(cue.idotartam).toBe('1.4s')

  const nyil = page.locator('#nyitas .acts-gomb .jp-nyil svg')
  await expect(nyil).toHaveCSS('transform', 'none')
  await page.locator('#nyitas .acts-gomb').hover()
  await expect(nyil, 'on hover the arrow moves 2 px right and 2 px up, along its own direction').toHaveCSS('transform', 'matrix(1, 0, 0, 1, 2, -2)')
  await page.mouse.move(2, 2)
  await expect(nyil).toHaveCSS('transform', 'none')
})

test('phone: the chapter rail fades at both edges, and its first and last word stand clear of the fade at rest', async ({ page }) => {
  await vilagNyit(page, { width: 390, height: 844 })
  const sin = page.locator('.vsav-fejezetek ol')
  await expect(sin).toBeVisible()
  const mask = await sin.evaluate((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage)
  expect(mask, 'the rail has an edge mask').toContain('linear-gradient')

  const mertek = await sin.evaluate((ol) => {
    const ob = ol.getBoundingClientRect()
    const elemek = [...ol.querySelectorAll('li')]
    ol.scrollLeft = 0
    const elso = elemek[0].getBoundingClientRect().left - ob.left
    ol.scrollLeft = ol.scrollWidth
    const utolso = ob.right - elemek[elemek.length - 1].getBoundingClientRect().right
    return { szeles: ol.scrollWidth, ablak: ol.clientWidth, elso, utolso }
  })
  // the rail is wider than the screen (that is why it fades), and at both ends its words start 26 px in, where the fade is over
  expect(mertek.szeles).toBeGreaterThan(mertek.ablak)
  expect(mertek.elso).toBeGreaterThanOrEqual(25)
  expect(mertek.utolso).toBeGreaterThanOrEqual(25)
})

test('a label that scrolls (a short screen) scrolls up and down only', async ({ page }) => {
  await vilagNyit(page, { width: 1024, height: 560 })
  // the Eset label (the stop 'honlap') does not fit a 560 px screen: it scrolls in its own height, and only there (a fraction of a pixel of width overflow had brought a second bar)
  await page.evaluate(() => window.__vilagFooldal!.ugrik('honlap'))
  await expect
    .poll(() => page.evaluate((cel) => { const f = window.__vilagFooldal; const p = f?.vilag()?.allapot().p ?? null; return f?.aktualis() === 'honlap' && p !== null && Math.abs(p - cel) <= 0.01 }, MEGALLO_P.honlap), { timeout: 120_000, intervals: [300] })
    .toBe(true)
  const kartya = page.locator('.vf-cimke.vf-eset[data-cimke="be"]:not([data-szellem])')
  await expect(kartya).toBeVisible({ timeout: 60_000 })
  await expect
    .poll(() => kartya.evaluate((e) => { const s = getComputedStyle(e); return `${s.overflowX}/${s.overflowY}` }), { timeout: 60_000, intervals: [300] })
    .toBe('hidden/auto')
  const merettek = await kartya.evaluate((e) => ({ magas: e.scrollHeight, ablak: e.clientHeight }))
  expect(merettek.magas, 'the label has more to read than it shows').toBeGreaterThan(merettek.ablak)
})

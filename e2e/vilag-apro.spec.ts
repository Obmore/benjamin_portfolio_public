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

test('phone: the chapter rail keeps the dots and draws only the stop in view', async ({ page }) => {
  await vilagNyit(page, { width: 390, height: 844 })
  const sin = page.locator('.vsav-fejezetek ol')
  await expect(sin).toBeVisible()
  const mask = await sin.evaluate((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage)
  expect(mask, 'the rail has an edge mask').toContain('linear-gradient')

  const mertek = await sin.evaluate((ol) => {
    const gombok = [...ol.querySelectorAll<HTMLElement>('button.vsav-fejezet')]
    const aktualis = gombok.filter((g) => g.getAttribute('aria-current') === 'step')
    const tobbi = gombok.filter((g) => g.getAttribute('aria-current') !== 'step')
    const nev = (g: HTMLElement) => parseFloat(getComputedStyle(g).fontSize)
    const pont = (g: HTMLElement) => {
      const s = getComputedStyle(g, '::after')
      return parseFloat(s.width) > 0 && s.content !== 'none'
    }
    const r = aktualis[0]?.getBoundingClientRect()
    return {
      egy: aktualis.length,
      olvashato: aktualis.length === 1 && nev(aktualis[0]!) >= 10,
      rejtett: tobbi.every((g) => nev(g) === 0),
      pontok: gombok.every(pont),
      bent: !!r && r.left >= -1 && r.right <= ol.clientWidth + ol.getBoundingClientRect().left + 1,
    }
  })
  expect(mertek.egy, 'one stop is current').toBe(1)
  expect(mertek.olvashato, 'the current name is drawn').toBe(true)
  expect(mertek.rejtett, 'the other names are not drawn').toBe(true)
  expect(mertek.pontok, 'every stop keeps its dot').toBe(true)
  expect(mertek.bent, 'the current name stays in the rail').toBe(true)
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

import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), fourth step: the Eset stop. The label is the same short docked column as at Bizonyíték and Bizalom (top left under the control bar, a fluid width,
// no leader line, no scroll inside it) with the case, the package and the two buttons in it; the mosaic's sentences and the Honlap game control are one block, shut at first (owner choice 2026-12-07:
// "Zárt blokk az oszlopban"), under the original picture's name. One world load; the geometry is read at two sizes (1280 x 720 is the tightest), as in e2e/vilag-jelolok.spec.ts. Chromium on SwiftShader, the world
// admitted through the CI hook. The game itself is tested in e2e/vilag-jatek.spec.ts. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]'
const GOMB = '#vilag-honlap .vf-szakasz-gomb'

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** Jumps to the Eset stop (or, `ugras` false, only checks that the visitor is still there) and waits until the route is at the stop. */
async function esethez(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('honlap'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'honlap' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.honlap),
      { timeout: 60_000 },
    )
    .toBe(true)
}

/** The label's box, and whether it scrolls inside itself. */
const doboz = (page: Page) =>
  page.locator(CIMKE).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x, y: r.y, w: r.width, right: r.right, bottom: r.bottom, gorget: e.scrollHeight - e.clientHeight }
  })

test('Eset label: a short docked column at every size, the case whole in it, the game block shut at first and opening on its heading', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await esethez(page)

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await esethez(page, false)
    await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-dokk', '')
    await expect(page.locator('html')).toHaveAttribute('data-cimke-oldal', 'bal')
    const d = await doboz(page)
    expect(Math.abs(d.x - 16)).toBeLessThanOrEqual(1)
    expect(d.y).toBeGreaterThanOrEqual(56)
    expect(d.bottom).toBeLessThanOrEqual(h - 15)
    expect(d.w / w).toBeGreaterThan(0.18)
    expect(d.w / w).toBeLessThan(0.3)
    expect(d.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    // the whole case is in the picture without scrolling: the three rows, the package, the mail button and the live link
    for (const sel of ['.vf-sorok', '.vf-adat', '.vf-cta', '.vf-kartya-akciok .lnk']) {
      const b = await page.locator(`${CIMKE} ${sel}`).first().boundingBox()
      expect(b, sel).not.toBeNull()
      expect(b!.y + b!.height, sel).toBeLessThanOrEqual(d.bottom)
    }
    // the game block is one section, shut: its heading is a button, the control inside is not shown
    await expect(page.locator(GOMB)).toHaveCount(1)
    await expect(page.locator(GOMB)).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#vilag-honlap-minta')).toBeHidden()
    // the picture stands clear of the label (the world was given the free area beside it)
    const targy = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'honlap')?.doboz ?? null)
    expect(targy).not.toBeNull()
    expect(targy!.x0).toBeGreaterThanOrEqual(d.right)
    // the type grows with the screen: 13.4 px at 1280, 15.4 at 1920
    const betu = await page.locator(CIMKE).evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(betu).toBeGreaterThanOrEqual(13)
    if (w >= 1920) expect(betu).toBeGreaterThan(14.5)
  }

  // the heading opens the block: the control and the original picture show, the label stays docked in the picture
  await page.locator(GOMB).click()
  await expect(page.locator(GOMB)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#vilag-honlap-minta')).toBeVisible()
  await expect(page.locator('#vilag-honlap .vf-kep img')).toBeVisible()
  const nyitva = await doboz(page)
  expect(Math.abs(nyitva.x - 16)).toBeLessThanOrEqual(1)
  expect(nyitva.bottom).toBeLessThanOrEqual(1080 - 15)
  expect(nyitva.gorget, 'the open block fits the label at 1920 x 1080 too').toBeLessThanOrEqual(1)
  // the control works from here: a press writes the block's sentence and the world pins the block
  await page.locator('#vilag-honlap-minta').click()
  await expect(page.locator('[data-jatek="honlap"] output')).not.toHaveText('')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().jatek.i)).not.toBeNull()
  // and shuts again on the same heading
  await page.locator(GOMB).click()
  await expect(page.locator(GOMB)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#vilag-honlap-minta')).toBeHidden()
})

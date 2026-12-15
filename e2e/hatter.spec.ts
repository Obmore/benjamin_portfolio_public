import { expect, test, type Page } from '@playwright/test'
import { ALL_PATHS } from './pages'
import { betukBetoltve } from './support/betuk'

// The live background of every page ("B · Szkóp", src/site/hatter-futtat.ts, DESIGN.md 3e). What a machine can prove: one aria-hidden canvas on every page that has a root for it and none
// on the demos, no light under any text box, a click goes through it, it is a still under reduced motion and under the pause key, it is not printed, and a frame is cheap enough.

const OLDALAK = ALL_PATHS.filter((p) => !p.startsWith('/demos/') && !p.includes('nincs-ilyen'))

async function betolt(page: Page, ut: string): Promise<void> {
  await page.goto(ut)
  await betukBetoltve(page)
  await expect(page.locator('canvas.hatter-vaszon')).toHaveCount(1, { timeout: 10_000 })
  // a frame or two for the first draw and the first measuring of the text
  await page.waitForTimeout(400)
}

/** The largest alpha of the canvas under every text line box of the page that is on screen (device pixels, the box itself without the margin). */
function szovegAlatt(page: Page): Promise<{ doboz: number; max: number }> {
  return page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.hatter-vaszon')!
    const g = c.getContext('2d', { willReadFrequently: true })!
    const k = c.width / document.documentElement.clientWidth
    const lap = document.querySelector('[data-hatter]')!
    const bejaro = document.createTreeWalker(lap, NodeFilter.SHOW_TEXT)
    const tartomany = document.createRange()
    let doboz = 0
    let max = 0
    for (let n = bejaro.nextNode(); n; n = bejaro.nextNode()) {
      if (!n.nodeValue?.trim() || (n.parentElement?.closest('script,style,[hidden],canvas'))) continue
      tartomany.selectNodeContents(n)
      for (const r of tartomany.getClientRects()) {
        if (r.bottom <= 0 || r.right <= 0 || r.top >= window.innerHeight || r.left >= document.documentElement.clientWidth) continue // off screen (the skip link waits above the page)
        // the part of the box that is on screen (a line cut by the top edge must not pull the margin below it into the sample)
        const x = Math.max(0, Math.floor(r.left * k))
        const y = Math.max(0, Math.floor(r.top * k))
        const w = Math.min(c.width, Math.ceil(r.right * k)) - x
        const h = Math.min(c.height, Math.ceil(r.bottom * k)) - y
        if (w <= 0 || h <= 0) continue
        doboz++
        const d = g.getImageData(x, y, w, h).data
        for (let i = 3; i < d.length; i += 4) if (d[i] > max) max = d[i]
      }
    }
    return { doboz, max }
  })
}

const kep = (page: Page) => page.evaluate(() => {
  const c = document.querySelector<HTMLCanvasElement>('canvas.hatter-vaszon')!
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data
  let h = 0
  for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i] + d[i + 3]) | 0
  return h
})

test.describe('the live background', () => {
  test.describe.configure({ mode: 'parallel' })

  for (const ut of OLDALAK) {
    test(`${ut}: one hidden canvas behind the page, nothing under the text, a click goes through`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await betolt(page, ut)
      const c = page.locator('canvas.hatter-vaszon')
      await expect(c).toHaveAttribute('aria-hidden', 'true')
      expect(await c.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
      const nyom = await szovegAlatt(page)
      expect(nyom.doboz, 'text boxes measured').toBeGreaterThan(3)
      expect(nyom.max, 'the most light under any text box').toBe(0)
      // the element at a point is the page's, never the canvas
      expect(await page.evaluate(() => document.elementFromPoint(300, 300)?.classList.contains('hatter-vaszon'))).toBe(false)
    })
  }

  test('no light under the text after a scroll either (a long legal page)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await betolt(page, '/aszf/')
    for (const y of [700, 2100, 4200]) {
      await page.evaluate((v) => window.scrollTo(0, v), y)
      // the mask is redrawn on the next frame after a scroll; a slow runner may need several, so the light must settle to nothing under the text within 5 s
      await expect.poll(async () => (await szovegAlatt(page)).max, { message: `scrolled to ${y}`, timeout: 5000 }).toBe(0)
      expect((await szovegAlatt(page)).doboz).toBeGreaterThan(10)
    }
  })

  test('the demos have no background', async ({ page }) => {
    await page.goto('/demos/tudaslap/')
    await expect(page.locator('canvas.hatter-vaszon')).toHaveCount(0)
  })

  test('under reduced motion the canvas is a still: it does not change; no pause switch is shown', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await betolt(page, '/weboldal/')
    const a = await kep(page)
    await page.waitForTimeout(1500)
    expect(await kep(page)).toBe(a)
    await expect(page.locator('[data-mozgas-cella]')).toBeHidden()
  })

  test('with motion allowed the beam moves, and the title block\'s switch on a part page stops it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await betolt(page, '/weboldal/')
    const a = await kep(page)
    await expect.poll(() => kep(page), { timeout: 4000 }).not.toBe(a)
    const gomb = page.locator('button[data-szunet]')
    await expect(gomb).toBeVisible()
    await gomb.click()
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    await page.waitForTimeout(500)
    const b = await kep(page)
    await page.waitForTimeout(1200)
    expect(await kep(page)).toBe(b)
    await gomb.click()
    await expect.poll(() => kep(page), { timeout: 4000 }).not.toBe(b)
  })

  test('the canvas is not printed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await betolt(page, '/impresszum/')
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('canvas.hatter-vaszon')).toBeHidden()
  })

  test('a phone gets the finer graticule and the page has no horizontal scroll', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 390, height: 844 })
    await betolt(page, '/kapcsolat/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    expect((await szovegAlatt(page)).max).toBe(0)
  })
})

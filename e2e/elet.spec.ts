import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The life of the flat pictures (src/site/elet-futtat.ts; DESIGN.md section 4, the owner's pick "A + C" of 2026-12-15): a part page's still forms out of particles, and where the SVG drawing
// is what shows (a phone) a 2D layer gives it the packet, the rings and the dust. Both stand under reduced motion and the pause key, and the still is never lost.

// the light theme's still (the system is light here); the dark one is hidden (e2e/tema.spec.ts)
const alloOpacity = (page: Page) => page.locator('img.rh-allo[data-tema-kep="vilagos"]').evaluate((el) => Number(getComputedStyle(el).opacity))

async function hook(page: Page): Promise<void> {
  // a slow runner may reach the script later than the real 1.8 s limit
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { alloMs: 60_000 }
  })
}

for (const oldal of ['/weboldal/', '/mernoki/']) {
  test(`${oldal}: the still forms out of particles, then the picture itself shows and the particles are gone`, async ({ page }) => {
    await hook(page)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(oldal)
    await expect(page.locator('.elet-allo-vaszon')).toHaveCount(1, { timeout: 20_000 })
    // while they form the still is not there yet; the page's own text is
    expect(await alloOpacity(page)).toBeLessThan(1)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('.elet-allo-vaszon')).toHaveCount(0, { timeout: 20_000 })
    await expect.poll(() => alloOpacity(page), { timeout: 10_000 }).toBe(1)
  })
}

test('a part page on a phone forms the still too (a touch screen has no flight, the page opens with it)', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await hook(page)
  await page.goto('/weboldal/')
  await expect(page.locator('.elet-allo-vaszon')).toHaveCount(1, { timeout: 20_000 })
  await expect(page.locator('.elet-allo-vaszon')).toHaveCount(0, { timeout: 20_000 })
  await expect.poll(() => alloOpacity(page), { timeout: 10_000 }).toBe(1)
  await context.close()
})

test('under reduced motion the still is there at once and nothing forms', async ({ page }) => {
  await hook(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/weboldal/')
  await page.waitForTimeout(800)
  expect(await page.locator('.elet-allo-vaszon').count()).toBe(0)
  expect(await alloOpacity(page)).toBe(1)
})

test('a script that never runs costs only the effect: the still shows by itself at about 2.6 s', async ({ page }) => {
  await page.route(/elet-futtat-[\w-]+\.js/, (r) => r.abort())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/mernoki/')
  await expect.poll(() => alloOpacity(page), { timeout: 8_000 }).toBe(1)
})

test('on a phone the drawing has a life of its own: the 2D layer runs over it, and the pause key stops it', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('.rajz-keret[data-elet="be"]')).toHaveCount(1, { timeout: 20_000 })
  await expect(page.locator('.elet-vaszon')).toHaveCount(1)
  // the layer draws: some pixel of its canvas is not empty after a moment
  await expect
    .poll(
      () =>
        page.locator('.elet-vaszon').evaluate((c: HTMLCanvasElement) => {
          const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
          for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true
          return false
        }),
      { timeout: 10_000 },
    )
    .toBe(true)
  await page.locator('button[data-szunet]').click()
  await expect(page.locator('.rajz-keret[data-elet]')).toHaveCount(0, { timeout: 5_000 })
  await context.close()
})

test('under reduced motion the drawing has no layer running', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/')
  await page.waitForTimeout(1200)
  await expect(page.locator('.rajz-keret[data-elet]')).toHaveCount(0)
  await context.close()
})

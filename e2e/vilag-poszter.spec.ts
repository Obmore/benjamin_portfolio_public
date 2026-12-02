import { expect, test, type Page } from '@playwright/test'

// The world's side of the first-screen contract (the poster itself is e2e/poszter.spec.ts): where the 3D world runs (a desktop: motion allowed, a fine hovering pointer) the poster is not shown,
// the "Hang" key starts off and no audio context is made until it is pressed, and the scroll is the browser's own (no wheel or touch handler takes it over).
// Chromium on SwiftShader: the world is admitted via `window.__vilagProba = { szoftveres: true }`.
test.describe.configure({ timeout: 240_000 })

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function vilagNyit(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
    const w = window as unknown as { __hang: { db: number } }
    w.__hang = { db: 0 }
    const Eredeti = window.AudioContext
    if (Eredeti) {
      window.AudioContext = class extends Eredeti {
        constructor(...a: ConstructorParameters<typeof AudioContext>) {
          super(...a)
          w.__hang.db++
        }
      } as typeof AudioContext
    }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis), { timeout: 120_000 }).toBe('nyitva')
}

test('W1: where the world runs, the poster is not part of the page and the world classes are on', async ({ page }) => {
  await vilagNyit(page)
  await expect(html(page)).toHaveClass(osztaly('vilag-var'))
  await expect(html(page)).not.toHaveClass(osztaly('poszter-var'))
  await expect(page.locator('.poszter')).toBeHidden()
})

test('W2: the sound is off at load and while the visitor scrolls: the key says off and no audio context was made', async ({ page }) => {
  await vilagNyit(page)
  const kulcs = page.locator('[data-vilag-sav] button', { hasText: /hang/i }).first()
  await expect(kulcs).toBeVisible()
  await expect(kulcs).toHaveAttribute('aria-checked', 'false')
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, 900)
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => (window as unknown as { __hang: { db: number } }).__hang.db), 'no AudioContext before the key is pressed').toBe(0)
  await expect(kulcs).toHaveAttribute('aria-checked', 'false')
})

test('W3: no scroll hijack: a wheel event can be cancelled by no handler, the page scrolls natively, and nothing snaps or traps the scroll', async ({ page }) => {
  await vilagNyit(page)
  const g = await page.evaluate(() => {
    const e = new WheelEvent('wheel', { deltaY: 200, bubbles: true, cancelable: true })
    document.querySelector('main')!.dispatchEvent(e)
    const t = document.createEvent('Event')
    t.initEvent('touchmove', true, true)
    document.querySelector('main')!.dispatchEvent(t)
    const stil = (el: Element) => getComputedStyle(el)
    return {
      wheelCancelled: e.defaultPrevented,
      touchCancelled: t.defaultPrevented,
      snap: [document.documentElement, document.body].map((el) => stil(el).scrollSnapType),
      overscroll: [document.documentElement, document.body].map((el) => stil(el).overscrollBehaviorY),
      overflow: [document.documentElement, document.body].map((el) => stil(el).overflowY),
    }
  })
  expect(g.wheelCancelled).toBe(false)
  expect(g.touchCancelled).toBe(false)
  expect(g.snap).toEqual(['none', 'none'])
  expect(g.overscroll.every((v) => v === 'auto')).toBe(true)
  expect(g.overflow.every((v) => v !== 'hidden')).toBe(true)
  const y0 = await page.evaluate(() => scrollY)
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, 700)
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10_000 }).toBeGreaterThan(y0 + 300)
})

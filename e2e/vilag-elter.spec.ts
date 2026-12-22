import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The foreground layout and the object hand-off (owner's pick "A · Átlós, gép elöl" of 2026-12-16; src/vilag/index.ts, src/site/jel-fej.ts, src/site/asztal/asztal.ts, resz.css; DESIGN.md section 4).
// 1. Both objects stand whole on the stage, with room around them, at three window sizes, at rest and at the four extremes of the mouse sway. The engineering object (the plotter since 2026-12-17) is the bigger of the two.
// 2. Leaving the home page for a part page with a view transition, the picked object's picture and the part page's still are one named pair (`obj`): the still shows at once, nothing forms from particles,
//    and the overlay draws in when the transition has ended. Without a transition (a direct address, reduced motion) nothing changes: the formation runs as it did.
// Chromium on SwiftShader through the CI hook. What this cannot prove is how the move feels on a real GPU or a phone.

type Resz = 'weboldal' | 'mernoki'
interface Doboz {
  x0: number
  y0: number
  x1: number
  y1: number
}
interface VilagAblak {
  __vilag?: { reszDoboz: (r: Resz) => Doboz; elet: () => { kileng: number } }
  __obj?: boolean
  __vt?: boolean
}

test.describe.configure({ timeout: 120_000 })

async function indit(page: Page, meret: { width: number; height: number }): Promise<void> {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize(meret)
  await page.goto('/')
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1, { timeout: 45_000 })
}

/** The stage's size and both parts' boxes in CSS pixels of the stage. */
const mereset = (page: Page) =>
  page.evaluate(() => {
    const v = (window as VilagAblak).__vilag!
    const s = document.querySelector<HTMLElement>('.jelenet3d')!
    return { w: s.clientWidth, h: s.clientHeight, weboldal: v.reszDoboz('weboldal'), mernoki: v.reszDoboz('mernoki') }
  })
const ures = (d: Doboz, w: number, h: number) => Math.min(d.x0, d.y0, w - d.x1, h - d.y1)

const MERETEK = [
  { width: 1235, height: 680 },
  { width: 1516, height: 683 },
  { width: 1920, height: 1080 },
]
/** The room every object keeps from the stage's edge, in CSS pixels (measured 2026-12-16: the tightest is about 45 px; the old layout left the machine about 70 px at 1516). */
const MIN_RES = 30
/** The mouse corners that turn the camera to its extremes: the sway is clamped at +-1 on each axis. */
const SAROK = [
  [0.99, 0.02],
  [0.99, 0.98],
  [0.02, 0.02],
  [0.02, 0.98],
]

for (const meret of MERETEK) {
  test(`both objects stay whole on the stage with room around them, at rest and at the sway's extremes, ${meret.width}x${meret.height}`, async ({ page }) => {
    await indit(page, meret)
    const nyugalom = await mereset(page)
    expect(ures(nyugalom.weboldal, nyugalom.w, nyugalom.h), 'laptop at rest').toBeGreaterThan(MIN_RES)
    expect(ures(nyugalom.mernoki, nyugalom.w, nyugalom.h), 'plotter at rest').toBeGreaterThan(MIN_RES)
    // the plotter is in front: at least as large as the laptop, and the two boxes do not overlap side by side
    const terulet = (d: Doboz) => (d.x1 - d.x0) * (d.y1 - d.y0)
    expect(terulet(nyugalom.mernoki)).toBeGreaterThanOrEqual(terulet(nyugalom.weboldal))
    expect(nyugalom.weboldal.x1).toBeLessThan(nyugalom.mernoki.x0)
    for (const [fx, fy] of SAROK) {
      await page.mouse.move(meret.width * fx, meret.height * fy, { steps: 4 })
      await expect.poll(async () => (await page.evaluate(() => (window as VilagAblak).__vilag!.elet().kileng)) > 0.078, { timeout: 20_000 }).toBe(true)
      const m = await mereset(page)
      expect(ures(m.weboldal, m.w, m.h), `laptop, mouse at ${fx},${fy}`).toBeGreaterThan(MIN_RES)
      expect(ures(m.mernoki, m.w, m.h), `plotter, mouse at ${fx},${fy}`).toBeGreaterThan(MIN_RES)
    }
  })
}

// ---------- the object hand-off ----------

/**
 * Records, on every page the test opens, whether a transition was running into it and whether the pair `obj` was part of it (the pseudo-element's animation exists once the transition
 * is ready). `PageRevealEvent` is where the browser has cross-document view transitions at all: a browser without them skips the tests below.
 */
async function figyelAtmenet(page: Page): Promise<void> {
  await page.addInitScript(() => {
    addEventListener('pagereveal', (e) => {
      const vt = (e as Event & { viewTransition?: { ready: Promise<void> } | null }).viewTransition
      if (!vt) return
      ;(window as VilagAblak).__vt = true
      void vt.ready.then(() => {
        ;(window as VilagAblak).__obj = document.getAnimations().some((a) => String((a.effect as KeyframeEffect | null)?.pseudoElement).includes('(obj)'))
      })
    })
  })
}

test('a click on the plotter\'s row flies and then hands the stage\'s object over to the part page\'s still: no particle formation, the overlay draws in after the transition', async ({ page }) => {
  await figyelAtmenet(page)
  await indit(page, { width: 1516, height: 683 })
  test.skip(!(await page.evaluate(() => 'PageSwapEvent' in window)), 'this browser has no cross-document view transitions')
  await page.locator('.ajto-mernoki a').click()
  await page.waitForURL('**/mernoki/', { timeout: 30_000 })
  const html = page.locator('html')
  // set before the first frame; "ki" once the transition has ended
  await expect(html).toHaveAttribute('data-vonnan', /^(be|ki)$/)
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__vt === true)).toBe(true)
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__obj), { timeout: 10_000 }).toBe(true)
  // the still is there at once and no canvas of particles is ever made
  expect(Number(await page.locator('img.rh-allo[data-tema-kep="vilagos"]').evaluate((el) => getComputedStyle(el).opacity))).toBe(1)
  expect(await page.locator('.elet-allo-vaszon').count()).toBe(0)
  await expect(html).toHaveAttribute('data-vonnan', 'ki', { timeout: 10_000 })
  await expect(page.locator('.rh-rajz')).toHaveAttribute('data-mz', 'fut', { timeout: 10_000 })
  expect(await page.locator('.elet-allo-vaszon').count()).toBe(0)
  // the name is only for the transition: nothing keeps it afterwards
  expect(await page.locator('.rh-rajz').evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe('none')
})

test('the hand-off is there without the 3D scene too: from the drawing on a phone-sized home page', async ({ page }) => {
  await figyelAtmenet(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  test.skip(!(await page.evaluate(() => 'PageSwapEvent' in window)), 'this browser has no cross-document view transitions')
  await page.locator('.ajto-weboldal a').click()
  await page.waitForURL('**/weboldal/', { timeout: 30_000 })
  await expect(page.locator('html')).toHaveAttribute('data-vonnan', /^(be|ki)$/)
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__obj), { timeout: 10_000 }).toBe(true)
  expect(await page.locator('.elet-allo-vaszon').count()).toBe(0)
})

test('without a transition nothing is handed over: a direct address, the way back and a page that is not a part keep their ways', async ({ page }) => {
  await figyelAtmenet(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1516, height: 683 })
  // a direct address: no referrer, no flag, the particles form as before
  await page.goto('/mernoki/')
  expect(await page.locator('html').getAttribute('data-vonnan')).toBeNull()
  await expect(page.locator('.elet-allo-vaszon')).toHaveCount(1, { timeout: 20_000 })
  // the way back to the home page: no flag there, and the home stage's box carries no name
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/', { timeout: 30_000 })
  expect(await page.locator('html').getAttribute('data-vonnan')).toBeNull()
  expect(await page.locator('.rajz-keret').evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe('none')
  // from the home page to a page that is not a part: the stage is not named
  await page.locator('a[href="/kapcsolat/"]').first().click()
  await page.waitForURL('**/kapcsolat/', { timeout: 30_000 })
  expect(await page.evaluate(() => (window as VilagAblak).__obj ?? false)).toBe(false)
})

test('under reduced motion there is no transition at all: the still shows at once as it always did and the flag is never set', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1516, height: 683 })
  await page.goto('/')
  await page.locator('.ajto-mernoki a').click()
  await page.waitForURL('**/mernoki/', { timeout: 30_000 })
  expect(await page.locator('html').getAttribute('data-vonnan')).toBeNull()
  expect(Number(await page.locator('img.rh-allo[data-tema-kep="vilagos"]').evaluate((el) => getComputedStyle(el).opacity))).toBe(1)
  expect(await page.locator('.elet-allo-vaszon').count()).toBe(0)
})

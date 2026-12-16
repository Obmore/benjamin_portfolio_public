import { expect, test, type Page } from '@playwright/test'
import { ALL_PATHS } from './pages'

// The background of every page (DESIGN.md 3e): a still graticule drawn by CSS alone (`.muhely::before`, muhely.css). The facelift of 2026-12-16 took the sweeping beam out
// ("Mind a 9, sugár ki"). What a machine can prove: every page that has the sheet has the grid and no canvas or script for it, the demos have none, a click goes through,
// the grid is the same at any time (nothing moves), it is not printed, a phone gets the finer grid, and only the home page carries the motion control.

const OLDALAK = ALL_PATHS.filter((p) => !p.startsWith('/demos/'))

/** The graticule's computed style: the `::before` of the sheet. */
function racs(page: Page) {
  return page.evaluate(() => {
    const lap = document.querySelector('.muhely')
    if (!lap) return null
    const s = getComputedStyle(lap, '::before')
    // two layers (the vertical and the horizontal hairlines) share one size and one position: the first stands for both
    return { kep: s.backgroundImage, meret: s.backgroundSize.split(',')[0].trim(), kijelzes: s.display, esemeny: s.pointerEvents, z: s.zIndex, atlatszo: s.opacity, tartalom: s.content }
  })
}

test.describe('the background', () => {
  test.describe.configure({ mode: 'parallel' })

  for (const ut of OLDALAK) {
    test(`${ut}: a still grid behind the page, no canvas and no background script, a click goes through`, async ({ page }) => {
      const kerest: string[] = []
      page.on('request', (r) => kerest.push(r.url()))
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(ut)
      const r = await racs(page)
      expect(r, 'the sheet').not.toBeNull()
      expect(r!.tartalom).toBe('""')
      expect(r!.kep, 'two hairline gradients').toMatch(/linear-gradient.*linear-gradient/)
      expect(r!.meret).toBe('96px 96px')
      expect(r!.esemeny).toBe('none')
      expect(r!.z).toBe('-1')
      expect(Number(r!.atlatszo)).toBeLessThan(1)
      await expect(page.locator('canvas.hatter-vaszon')).toHaveCount(0)
      expect(kerest.filter((u) => /hatter/.test(u)), 'no background script is loaded').toEqual([])
      // the element at a point is the page's: the pseudo-element takes no hit
      expect(await page.evaluate(() => document.elementFromPoint(300, 300)?.closest('.muhely') !== null)).toBe(true)
    })
  }

  test('the demos have no grid', async ({ page }) => {
    await page.goto('/demos/tudaslap/')
    await expect(page.locator('.muhely')).toHaveCount(0)
  })

  test('nothing moves in it: the grid is the same a second later, with motion allowed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/weboldal/')
    const a = await racs(page)
    const anim = () => page.evaluate(() => document.getAnimations().filter((x) => (x.effect as KeyframeEffect | null)?.pseudoElement === '::before' && (x.effect as KeyframeEffect).target?.classList.contains('muhely')).length)
    expect(await anim()).toBe(0)
    await page.waitForTimeout(1000)
    expect(await racs(page)).toEqual(a)
  })

  test('from 1100 px the grid starts at the sheet\'s frame; under it, it fills the page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/kapcsolat/')
    const hely = () => page.evaluate(() => {
      const s = getComputedStyle(document.querySelector('.muhely')!, '::before')
      return { bal: s.left, fent: s.top, pozicio: s.backgroundPosition.split(',')[0].trim() }
    })
    expect(await hely()).toEqual({ bal: '12px', fent: '12px', pozicio: '0px 0px' })
    await page.setViewportSize({ width: 1000, height: 800 })
    expect((await hely()).bal).toBe('0px')
  })

  test('the grid is not printed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/impresszum/')
    await page.emulateMedia({ media: 'print' })
    expect((await racs(page))!.kijelzes).toBe('none')
  })

  test('a phone gets the finer grid and the page has no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/kapcsolat/')
    expect((await racs(page))!.meret).toBe('39px 39px')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })

  test('the motion control stands only where something keeps moving: the home page; the other sheets show "Kelt"', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('footer button[data-szunet]')).toHaveCount(1)
    for (const ut of ['/weboldal/', '/mernoki/', '/kapcsolat/', '/aszf/', '/cra-elozures/', '/nincs-ilyen']) {
      await page.goto(ut)
      await expect(page.locator('footer [data-mozgas-cella]'), ut).toHaveCount(0)
      await expect(page.locator('footer .ml-kelt'), ut).toBeVisible()
    }
  })
})

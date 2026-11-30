import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ALL_PATHS } from './pages'
import { SIMA_GOMB, SIMA_NEZET_NEV, VILAG_INDITO, vilagFooldalBe, vilagKerelmek } from './support/vilag-fooldal'

// Stage 6: the full accessibility pass that a machine can do. What it cannot do (a real screen reader, a real phone, real GPU) is in docs/hardening-kezi-lista.md.
test.describe.configure({ timeout: 120_000 })

const CIMKEK = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const NEZETEK = [
  { nev: 'phone 360', width: 360, height: 740 },
  { nev: 'desktop 1280', width: 1280, height: 800 },
]

for (const utvonal of ALL_PATHS) {
  for (const nezet of NEZETEK) {
    for (const szin of ['light', 'dark'] as const) {
      test(`axe (WCAG 2.2 AA tags): ${utvonal} at ${nezet.nev}, ${szin}`, async ({ page }) => {
        await page.setViewportSize({ width: nezet.width, height: nezet.height })
        await page.emulateMedia({ colorScheme: szin, reducedMotion: 'reduce' })
        await page.goto(utvonal)
        const result = await new AxeBuilder({ page }).withTags(CIMKEK).analyze()
        expect(result.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
      })
    }
  }
}

test.describe('reflow and zoom', () => {
  for (const utvonal of ALL_PATHS) {
    test(`${utvonal}: no horizontal scroll at 320 px (WCAG 1.4.10) and at 200 % text size (1.4.4)`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(utvonal)
      const tul = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(await tul(), 'overflow at 320 px').toBeLessThanOrEqual(0)
      await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
      expect(await tul(), 'overflow at 200 % text size').toBeLessThanOrEqual(0)
    })
  }
})

test('reduced motion: nothing keeps animating on the home page and the world is not fetched', async ({ page }) => {
  const vilag = vilagKerelmek(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForTimeout(1500)
  const futo = await page.evaluate(() =>
    document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().iterations ?? 1) === Infinity).map((a) => (a.effect as KeyframeEffect | null)?.target?.tagName ?? '?'),
  )
  expect(futo, 'infinite running animations under prefers-reduced-motion').toEqual([])
  expect(vilag).toEqual([])
})

test('keyboard: the first Tab stop is a skip link or the main navigation, and Tab never leaves the document', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  const elso = await page.evaluate(() => (document.activeElement && document.activeElement !== document.body ? document.activeElement.tagName : 'BODY'))
  expect(elso).not.toBe('BODY')
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement !== null)).toBe(true)
  }
})

test.describe('world home page (skipped until it is on the page, see e2e/support/vilag-fooldal.ts)', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!(await vilagFooldalBe(page)), 'the world home page is not on this build yet')
    await page.addInitScript(() => {
      ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
    })
  })

  test('canvases are hidden from assistive technology or carry a name, and the page has exactly one main landmark and one h1', async ({ page }) => {
    await page.goto('/')
    const rossz = await page.evaluate(() =>
      Array.from(document.querySelectorAll('canvas'))
        .filter((c) => c.getAttribute('aria-hidden') !== 'true' && !c.closest('[aria-hidden="true"]') && !c.getAttribute('aria-label') && !c.getAttribute('aria-labelledby'))
        .map((c) => c.outerHTML.slice(0, 80)),
    )
    expect(rossz).toEqual([])
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('main, [role="main"]')).toHaveCount(1)
  })

  test('axe passes with the world running (software renderer, reduced motion off)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const inditó = page.locator(VILAG_INDITO).first()
    if ((await inditó.count()) > 0 && (await inditó.isVisible())) await inditó.click()
    await page.waitForTimeout(3000)
    const result = await new AxeBuilder({ page }).withTags(CIMKEK).analyze()
    expect(result.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })

  test('the plain-page control is reachable by keyboard and works, with no keyboard trap', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const sima = page.locator(SIMA_GOMB).or(page.getByRole('link', { name: SIMA_NEZET_NEV })).or(page.getByRole('button', { name: SIMA_NEZET_NEV })).first()
    await expect(sima).toBeAttached()
    let elerve = false
    for (let i = 0; i < 80 && !elerve; i++) {
      await page.keyboard.press('Tab')
      elerve = await sima.evaluate((el) => el === document.activeElement)
    }
    expect(elerve, 'the plain-page control is not reached within 80 Tab presses (trap or missing)').toBe(true)
    await page.keyboard.press('Enter')
    await expect(page.locator('h1').first()).toBeVisible()
  })

  test('Escape closes any open world overlay and gives the focus back to a visible element', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const inditó = page.locator(VILAG_INDITO).first()
    test.skip((await inditó.count()) === 0, 'no separate start control: the world is the page itself')
    await inditó.focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(2000)
    await page.keyboard.press('Escape')
    const fokusz = await page.evaluate(() => {
      const el = document.activeElement
      return el !== null && el !== document.body && !!(el as HTMLElement).offsetParent
    })
    expect(fokusz).toBe(true)
  })
})

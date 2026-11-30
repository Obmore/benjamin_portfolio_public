import { expect, test } from '@playwright/test'
import { SIMA_GOMB, SIMA_NEZET_NEV, VILAG_INDITO, kapcsolatAlbol, vilagFooldalBe, vilagKerelmek } from './support/vilag-fooldal'

// Stage 6: slow-connection behaviour of the home page and (once it lands) of the world home page, incl. the 2G world-download item deferred from stage 1.
// The numbers here are PROVISIONAL guards, loose on purpose (a shared CI runner is noisy); the real throttled-phone look is step 4 of docs/hardening-kezi-lista.md.
test.describe.configure({ timeout: 120_000 })

const SLOW_3G = { offline: false, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8, latency: 400 }

test('1. on a throttled Slow 3G line the home page shows its heading within 15 s and fetches no world file', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP network emulation exists only in Chromium; Firefox and WebKit are covered by the unthrottled specs and the manual list')
  const vilag = vilagKerelmek(page)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', SLOW_3G)
  const t0 = Date.now()
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 })
  const ms = Date.now() - t0
  test.info().annotations.push({ type: 'slow-3g heading visible (ms)', description: String(ms) })
  await page.waitForTimeout(3000)
  expect(vilag, 'no /vilag/ request on a Slow 3G first load (the warm-up rule refuses 3g and below)').toEqual([])
})

for (const kapcsolat of [
  { nev: '2g', saveData: false, effectiveType: '2g' },
  { nev: 'slow-2g', saveData: false, effectiveType: 'slow-2g' },
  { nev: 'save-data on 4g', saveData: true, effectiveType: '4g' },
]) {
  test(`2. ${kapcsolat.nev}: the home page is complete and the world is not downloaded by itself`, async ({ page }) => {
    await kapcsolatAlbol(page, kapcsolat)
    const vilag = vilagKerelmek(page)
    await page.goto('/')
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('main, [role="main"]').first()).toBeVisible()
    await page.mouse.wheel(0, 1500)
    await page.waitForTimeout(3000)
    expect(vilag).toEqual([])
  })
}

test.describe('world home page (skipped until it is on the page, see e2e/support/vilag-fooldal.ts)', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!(await vilagFooldalBe(page)), 'the world home page is not on this build yet')
  })

  // Stage 6 decision: on 2G and slow-2g the plain page IS the experience (src/vilag/kapu.ts LASSU_KAPCSOLAT): no world, no start control, nothing of the world fetched.
  // The CI hook is set, so the gate would otherwise admit the software renderer: the connection alone keeps the world out. One page load per connection type. (The former test 4, "on 2G the visitor can still ask for the world", went with this decision.)
  for (const effectiveType of ['2g', 'slow-2g']) {
    test(`3. on ${effectiveType} the home page is the plain page: no world mode, no start control, nothing of the world fetched`, async ({ page }) => {
      await page.addInitScript(() => {
        ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
      })
      await kapcsolatAlbol(page, { saveData: false, effectiveType })
      const vilag = vilagKerelmek(page)
      await page.goto('/')
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(2000)
      expect(vilag, 'the world must not download itself on 2G').toEqual([])
      expect(await page.evaluate(() => [...document.documentElement.classList].filter((c) => c.startsWith('vilag-')))).toEqual([])
      await expect(page.locator(VILAG_INDITO), 'the plain page is the 2G experience: no separate start control').toHaveCount(0)
    })
  }

  test('5. a world file that fails to load leaves the plain page usable, without an uncaught error', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
    })
    const hibak: string[] = []
    page.on('pageerror', (e) => hibak.push(e.message))
    await page.route('**/vilag/**', (route) => route.abort('failed'))
    await page.goto('/')
    const inditó = page.locator(VILAG_INDITO).first()
    if ((await inditó.count()) > 0 && (await inditó.isVisible())) await inditó.click().catch(() => {})
    await page.waitForTimeout(2000)
    await expect(page.locator('h1').first()).toBeVisible()
    expect(hibak).toEqual([])
    // The fallback stays reachable: the plain-page control exists or the page is already plain.
    const sima = page.locator(SIMA_GOMB).or(page.getByRole('link', { name: SIMA_NEZET_NEV })).or(page.getByRole('button', { name: SIMA_NEZET_NEV }))
    expect((await sima.count()) > 0 || (await page.locator('main').count()) > 0).toBe(true)
  })

  // Deferred from stage 1 (PR #14), built in stage 6: a world download that stalls ends in the plain page (src/site/vilag-fooldal/hatarido.ts, 20 s by default).
  // The CI hook shortens the deadline to 3 s so the shard does not wait the full 20 s; scripts/vilag-kemenyites.test.mjs holds the default under the 45 s this test allows.
  test('6. a world download that stalls forever ends in the plain page within 45 s', async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript(() => {
      ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, letoltesHatarido: 3000 }
      ;(window as unknown as { __sima: boolean }).__sima = false
      window.addEventListener('vilagfooldal:sima', () => {
        ;(window as unknown as { __sima: boolean }).__sima = true
      })
    })
    // A request that is accepted and then never answered: the connection neither fails nor finishes.
    await page.route('**/vilag/**', () => new Promise<void>(() => {}))
    const hibak: string[] = []
    page.on('pageerror', (e) => hibak.push(e.message))
    await page.goto('/')
    await expect.poll(() => page.evaluate(() => (window as unknown as { __sima: boolean }).__sima), { timeout: 45_000, message: 'the page must go plain by itself' }).toBe(true)
    await expect(page.locator('h1').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.classList.contains('vilag-fooldal')), 'the world layout is gone').toBe(false)
    expect(hibak).toEqual([])
  })
})

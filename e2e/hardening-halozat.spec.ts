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

  test('3. on 2G nothing of the world is fetched until the visitor asks, and the plain page is whole meanwhile', async ({ page }) => {
    await kapcsolatAlbol(page, { saveData: false, effectiveType: '2g' })
    const vilag = vilagKerelmek(page)
    await page.goto('/')
    await expect(page.locator('h1').first()).toBeVisible()
    await page.waitForTimeout(5000)
    expect(vilag, 'the world must not download itself on 2G').toEqual([])
  })

  test('4. on 2G the visitor can still ask for the world, and then it downloads exactly once', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
    })
    await kapcsolatAlbol(page, { saveData: false, effectiveType: '2g' })
    const vilag = vilagKerelmek(page)
    await page.goto('/')
    const inditó = page.locator(VILAG_INDITO).first()
    test.skip((await inditó.count()) === 0, 'no start control on 2G in this build: if that is the decision, the plain page is the 2G experience (record it in the stage 6 PR)')
    await inditó.click()
    const js = (): number => vilag.filter((p) => /^\/vilag\/vilag-[\w-]{8}\.js$/.test(p)).length
    await expect.poll(js, { timeout: 60_000 }).toBe(1)
    await page.waitForTimeout(1500)
    expect(js(), 'the world script is requested exactly once').toBe(1)
  })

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

  // Deferred from stage 1 (PR #14): if the world download stalls on a slow or stuck connection, the plain page never starts, because nothing times the download out.
  // This test states the wanted behaviour and is OFF until stage 6 builds the timeout: run it with VILAG_TIMEOUT_FALLBACK=1, and delete the env gate when the fix lands.
  // The limit is PROVISIONAL (owner to confirm); the event name is the one stage 1 dispatches when the page goes plain.
  test('6. a world download that stalls forever ends in the plain page within 45 s', async ({ page }) => {
    test.skip(process.env.VILAG_TIMEOUT_FALLBACK !== '1', 'known gap from stage 1: no timeout fallback yet (set VILAG_TIMEOUT_FALLBACK=1 once stage 6 builds it)')
    test.setTimeout(90_000)
    await page.addInitScript(() => {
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
    expect(hibak).toEqual([])
  })
})

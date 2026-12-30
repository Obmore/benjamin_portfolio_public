import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Every request for a picture of the finished works. */
function munkaKepek(page: Page): string[] {
  const lista: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/work/')) lista.push(r.url())
  })
  return lista
}

/** The Network Information API as a slow or data-saving line reports it. */
async function kapcsolatAlbol(page: Page, k: { saveData: boolean; effectiveType: string }): Promise<void> {
  await page.addInitScript((k) => {
    Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: k.saveData, effectiveType: k.effectiveType, addEventListener() {}, removeEventListener() {} }) })
  }, k)
}

// Stage 6: slow-connection behaviour of the home page: the sentence is there early, the drawing works, and what stands below the first screen is not fetched ahead of its time.
// The numbers here are PROVISIONAL guards, loose on purpose (a shared CI runner is noisy); the real throttled-phone look is step 4 of docs/hardening-kezi-lista.md.
test.describe.configure({ timeout: 120_000 })

const SLOW_3G = { offline: false, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8, latency: 400 }

test('1. on a throttled Slow 3G line the home page shows its heading within 15 s and does not fetch the works\' pictures yet', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP network emulation exists only in Chromium; Firefox and WebKit are covered by the unthrottled specs and the manual list')
  // CDP throttling does not change navigator.connection, so the line also reports itself as 3g, as Chromium's estimator does on such a line.
  await kapcsolatAlbol(page, { saveData: false, effectiveType: '3g' })
  const kepek = munkaKepek(page)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', SLOW_3G)
  const t0 = Date.now()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 })
  const ms = Date.now() - t0
  test.info().annotations.push({ type: 'slow-3g heading visible (ms)', description: String(ms) })
  await page.waitForTimeout(3000)
  expect(kepek, 'the works stand far below the first screen of a phone').toEqual([])
})

for (const kapcsolat of [
  { nev: '2g', saveData: false, effectiveType: '2g' },
  { nev: 'save-data on 4g', saveData: true, effectiveType: '4g' },
]) {
  test(`2. ${kapcsolat.nev}: the home page is complete, and its drawing answers the slider`, async ({ page }) => {
    await kapcsolatAlbol(page, kapcsolat)
    await page.goto('/')
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('[data-sor]')).toHaveAttribute('data-kesz', '')
    await page.locator('#sor-fok').fill('84')
    await expect(page.locator('[data-sor]')).toHaveAttribute('data-riaszt', '')
    const kep = page.locator('.fm img').first()
    await kep.scrollIntoViewIfNeeded()
    await expect.poll(() => kep.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true)
  })
}

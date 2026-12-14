import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Every request for a world file (none until the new world lands: the page must never fetch one on a slow line). */
function vilagKerelmek(page: Page): string[] {
  const lista: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/vilag/')) lista.push(r.url())
  })
  return lista
}

/** Admit the 3D workbench as CI can run it (software renderer), so that the connection rules, not the automation rule, keep it out. */
async function vilagEngedve(page: Page): Promise<void> {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
  })
}

/** The Network Information API as a slow or data-saving line reports it. */
async function kapcsolatAlbol(page: Page, k: { saveData: boolean; effectiveType: string }): Promise<void> {
  await page.addInitScript((k) => {
    Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: k.saveData, effectiveType: k.effectiveType, addEventListener() {}, removeEventListener() {} }) })
  }, k)
}

// Stage 6: slow-connection behaviour of the home page: the 3D workbench is admitted as in CI (e2e/vilag-muhely3d.spec.ts), and the line keeps it out.
// The numbers here are PROVISIONAL guards, loose on purpose (a shared CI runner is noisy); the real throttled-phone look is step 4 of docs/hardening-kezi-lista.md.
test.describe.configure({ timeout: 120_000 })

const SLOW_3G = { offline: false, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8, latency: 400 }

test('1. on a throttled Slow 3G line the home page shows its heading within 15 s and fetches no world file', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP network emulation exists only in Chromium; Firefox and WebKit are covered by the unthrottled specs and the manual list')
  // CDP throttling does not change navigator.connection, so the line also reports itself as 3g, as Chromium's estimator does on such a line.
  await vilagEngedve(page)
  await kapcsolatAlbol(page, { saveData: false, effectiveType: '3g' })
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
  expect(vilag, 'no /vilag/ request on a Slow 3G first load (the gate refuses 3g and below)').toEqual([])
})

for (const kapcsolat of [
  { nev: '2g', saveData: false, effectiveType: '2g' },
  { nev: 'slow-2g', saveData: false, effectiveType: 'slow-2g' },
  { nev: 'save-data on 4g', saveData: true, effectiveType: '4g' },
]) {
  test(`2. ${kapcsolat.nev}: the home page is complete and the world is not downloaded by itself`, async ({ page }) => {
    await vilagEngedve(page)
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

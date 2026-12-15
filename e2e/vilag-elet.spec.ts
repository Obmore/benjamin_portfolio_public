import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The ambient life of the 3D workbench (src/vilag/index.ts; DESIGN.md sections 3c and 4, the owner's pick "A + C" of 2026-12-15): the particles sparkle, the signal's packet runs, dust rises,
// the camera sways with the mouse; all of it stands under reduced motion and the pause key, and from tier 1 down the dust and the sway go. Chromium on SwiftShader through the CI hook;
// what this cannot prove is the frame time on a real GPU.

interface Elet {
  aktiv: boolean
  por: boolean
  kileng: number
  jel: number
}
interface VilagAblak {
  __vilag?: { elet: () => Elet; szintMeres: (ms: number) => void; szint: () => number; keretek: () => number }
}

test.describe.configure({ timeout: 90_000 })

async function indit(page: Page, reduced = false): Promise<void> {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true }
  })
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1, { timeout: 45_000 })
}
const elet = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag!.elet())

test('with motion allowed the scene lives: the dust shows, the packet runs and the camera sways with the mouse', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 20_000 }).toBe(true)
  expect((await elet(page)).por).toBe(true)
  const a = (await elet(page)).jel
  await expect.poll(async () => (await elet(page)).jel, { timeout: 20_000 }).not.toBe(a)
  // the sway: a mouse far to the right turns the camera, and it comes back when the mouse is at the centre again
  await page.mouse.move(1400, 100)
  await expect.poll(async () => (await elet(page)).kileng, { timeout: 20_000 }).toBeGreaterThan(0.02)
  await page.mouse.move(720, 450)
  await expect.poll(async () => (await elet(page)).kileng, { timeout: 20_000 }).toBeLessThan(0.01)
})

test('under reduced motion nothing lives: no dust, no sway, no packet, and the scene draws no new frame', async ({ page }) => {
  await indit(page, true)
  await page.mouse.move(1400, 100)
  await page.waitForTimeout(600)
  const e = await elet(page)
  expect(e.aktiv).toBe(false)
  expect(e.por).toBe(false)
  expect(e.kileng).toBe(0)
  const k = await page.evaluate(() => (window as VilagAblak).__vilag!.keretek())
  await page.waitForTimeout(1200)
  expect(await page.evaluate(() => (window as VilagAblak).__vilag!.keretek())).toBe(k)
})

test('the pause key brings the scene back to its still form in one frame: no dust, the camera at rest', async ({ page }) => {
  await indit(page)
  await page.mouse.move(1400, 100)
  await expect.poll(async () => (await elet(page)).kileng, { timeout: 20_000 }).toBeGreaterThan(0.02)
  await page.locator('button[data-szunet]').click()
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(false)
  const e = await elet(page)
  expect(e.por).toBe(false)
  expect(e.kileng).toBe(0)
  // and back again
  await page.locator('button[data-szunet]').click()
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(true)
})

test('tier 1 keeps the sparkle and the packet but drops the dust and the sway; tier 2 is the still form', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 20_000 }).toBe(true)
  const lep = async (db: number) => {
    // a window of 90 gaps after the first 30 are thrown away; two bad windows step one tier
    await page.evaluate((n) => {
      for (let i = 0; i < n; i++) (window as VilagAblak).__vilag!.szintMeres(80)
    }, db)
  }
  await lep(30 + 90 * 2 + 2)
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__vilag!.szint())).toBe(1)
  await page.mouse.move(1400, 100)
  await page.waitForTimeout(500)
  const e = await elet(page)
  expect(e.por).toBe(false)
  expect(e.kileng).toBeLessThan(0.01)
  expect(e.aktiv).toBe(true)
  await lep(30 + 90 * 2 + 2)
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__vilag!.szint())).toBe(2)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(false)
})

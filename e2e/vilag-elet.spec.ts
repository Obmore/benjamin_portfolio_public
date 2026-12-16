import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The ambient life of the 3D workbench (src/vilag/index.ts; DESIGN.md sections 3c and 4, the owner's pick "A + C" of 2026-12-15): the particles sparkle, the signal's packet runs, dust rises,
// the camera sways with the mouse, and the machine reads its plate (item 10 of the owner's "Mind a 10" of 2026-12-16); all of it stands under reduced motion and the pause key, and from tier 1 down the dust and the sway go. Chromium on SwiftShader through the CI hook;
// what this cannot prove is the frame time on a real GPU.

interface Elet {
  aktiv: boolean
  por: boolean
  kileng: number
  jel: number
  /** The band of light on the machine, 0..1 while it reads its plate, -1 otherwise. */
  sav: number
}
interface VilagAblak {
  __vilag?: {
    elet: () => Elet
    szintMeres: (ms: number) => void
    szint: () => number
    keretek: () => number
    olvas: () => void
    olvasas: () => { aktiv: boolean; fok: number; db: number }
  }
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

// ---------- item 10: the machine reads its plate (a cyan line crosses the data plate, 600 ms, once on the packet's arrival and again on a hover) ----------
const olvasas = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag!.olvasas())
/** Asks for a reading and watches the frames for a second: did it run, how far, how many readings in all. */
const olvas = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ latott: boolean; legtobbFok: number; legtobbSav: number; db: number; vegen: boolean }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.olvas()
        let latott = false
        let legtobbFok = 0
        let legtobbSav = -1
        const t0 = performance.now()
        const kor = () => {
          const o = v.olvasas()
          if (o.aktiv) latott = true
          legtobbFok = Math.max(legtobbFok, o.fok)
          legtobbSav = Math.max(legtobbSav, v.elet().sav)
          if (performance.now() - t0 > 1800) kesz({ latott, legtobbFok, legtobbSav, db: o.db, vegen: !o.aktiv })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )

test('the machine reads its plate once by itself when the packet arrives, and then only on a request (a hover)', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await olvasas(page)).db, { timeout: 30_000 }).toBe(1)
  // longer than a whole cycle of the signal (3.6 s): no second reading without a request
  await page.waitForTimeout(4_500)
  expect((await olvasas(page)).db).toBe(1)
  // a request: it runs (the line crosses the plate, from 0 to the end), ends by itself and counts
  const r = await olvas(page)
  expect(r.latott).toBe(true)
  expect(r.legtobbFok).toBeGreaterThan(0.2)
  // the band of light runs up the machine with the reading (from the base, 0 to 1) and is gone when it ends
  expect(r.legtobbSav).toBeGreaterThan(0.2)
  expect(r.vegen).toBe(true)
  expect(r.db).toBe(2)
  expect((await olvasas(page)).fok).toBe(0)
  expect((await elet(page)).sav).toBe(-1)
})

test('hovering the machine\'s row asks for a reading', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await olvasas(page)).db, { timeout: 30_000 }).toBe(1)
  await page.waitForTimeout(800)
  await page.locator('.ajto-mernoki a').hover()
  await expect.poll(async () => (await olvasas(page)).db, { timeout: 10_000 }).toBe(2)
})

test('under reduced motion and on the pause key there is no reading', async ({ page }) => {
  await indit(page, true)
  const r = await olvas(page)
  expect(r.latott).toBe(false)
  expect(r.legtobbSav).toBe(-1)
  expect(r.db).toBe(0)
  await page.close()
})

test('the pause key stops a reading and no new one starts', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await olvasas(page)).db, { timeout: 30_000 }).toBeGreaterThan(0)
  await page.locator('button[data-szunet]').click()
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(false)
  await expect.poll(async () => (await olvasas(page)).aktiv, { timeout: 5_000 }).toBe(false)
  const db = (await olvasas(page)).db
  const r = await olvas(page)
  expect(r.latott).toBe(false)
  expect(r.db).toBe(db)
})

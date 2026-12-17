import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The ambient life of the 3D workbench (src/vilag/index.ts; DESIGN.md sections 3c and 4, the owner's pick "A + C" of 2026-12-15): the particles sparkle, the signal's packet runs, dust rises,
// the camera sways with the mouse, and the plotter draws its arrow and dips its pen (item 10 of the owner's "Mind a 10" of 2026-12-16, the plotter since 2026-12-17); all of it stands under reduced
// motion and the pause key, and from tier 1 down the dust and the sway go. Chromium on SwiftShader through the CI hook;
// what this cannot prove is the frame time on a real GPU.

interface Elet {
  aktiv: boolean
  por: boolean
  kileng: number
  jel: number
  /** The extra packet a click on the cable sends: its place 0..1.5 on the way, -1 when there is none. */
  kulon: number
}
interface Toll {
  aktiv: boolean
  fajta: 'rajz' | 'kopp' | 'kalib' | ''
  fok: number
  /** How far the pen is down: 0 lifted, 1 on the paper. */
  le: number
  db: number
  /** The arrow is on the sheet. */
  rajzolt: boolean
  /** The strip of paper still covers the arrow. */
  takar: boolean
}
interface VilagAblak {
  __vilag?: {
    elet: () => Elet
    szintMeres: (ms: number) => void
    szint: () => number
    keretek: () => number
    koppint: () => void
    toll: () => Toll
    repul: (resz: 'weboldal' | 'mernoki') => void
    repules: () => { resz: string; fok: number } | null
    visszaall: (azonnal?: boolean) => void
    kalibral: () => void
    kabelPont: (u: number) => { x: number; y: number }
    jelol: (resz: 'weboldal' | 'mernoki' | '') => void
    emeles: (resz: 'weboldal' | 'mernoki') => { y: number; jel: number }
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

// ---------- item 10: the plotter draws (the sheet's last arrow, 600 ms, once on the packet's arrival) and dips its pen (200 ms, on a hover) ----------
const toll = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag!.toll())
/** Asks for a dip and watches the frames for a second: did it run, how far, how deep the pen went, how many pen motions in all. */
const koppint = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ latott: boolean; legtobbFok: number; legmelyebb: number; db: number; vegen: boolean; le: number }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.koppint()
        let latott = false
        let legtobbFok = 0
        let legmelyebb = 0
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          if (o.aktiv && o.fajta === 'kopp') latott = true
          legtobbFok = Math.max(legtobbFok, o.fok)
          legmelyebb = Math.max(legmelyebb, o.le)
          if (performance.now() - t0 > 1200) kesz({ latott, legtobbFok, legmelyebb, db: o.db, vegen: !o.aktiv, le: o.le })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )

test('the plotter draws its arrow once by itself when the packet arrives, and after that dips its pen only on a request (a hover)', async ({ page }) => {
  await indit(page)
  // before the packet: the arrow is under the strip of paper, the pen lifted
  const elotte = await toll(page)
  expect(elotte.rajzolt).toBe(false)
  expect(elotte.takar).toBe(true)
  expect(elotte.le).toBe(0)
  // a dip asked for before the drawing is ignored
  const korai = await koppint(page)
  expect(korai.latott).toBe(false)
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 30_000 }).toBe(true)
  const utana = await toll(page)
  expect(utana.db).toBe(1)
  expect(utana.takar).toBe(false)
  // longer than a whole cycle of the signal (3.6 s): no second motion without a request
  await page.waitForTimeout(4_500)
  expect((await toll(page)).db).toBe(1)
  // a request: the pen goes down and comes back up, the motion ends by itself and counts
  const r = await koppint(page)
  expect(r.latott).toBe(true)
  expect(r.legtobbFok).toBeGreaterThan(0.2)
  expect(r.legmelyebb).toBeGreaterThan(0.3)
  expect(r.vegen).toBe(true)
  expect(r.le).toBe(0)
  expect(r.db).toBe(2)
  expect((await toll(page)).fok).toBe(0)
})

test('the draw is seen running: it starts when the packet reaches the plotter, the pen comes down and the strip wipes away under it', async ({ page }) => {
  await indit(page)
  const { lepesek, jel } = await page.evaluate(
    () =>
      new Promise<{ lepesek: { le: number; takar: boolean }[]; jel: number | null }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        const ki: { le: number; takar: boolean }[] = []
        let jel: number | null = null
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          if (o.aktiv && o.fajta === 'rajz') {
            if (jel === null) jel = v.elet().jel
            ki.push({ le: o.le, takar: o.takar })
          }
          if (o.rajzolt || performance.now() - t0 > 30_000) kesz({ lepesek: ki, jel })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  // the packet's place on the cable at the draw's first frame: at the plotter's end (0.95 there, the draw starts a little before it arrives)
  expect(jel).not.toBeNull()
  expect(jel!).toBeGreaterThanOrEqual(0.92)
  expect(jel!).toBeLessThanOrEqual(1)
  expect(lepesek.length).toBeGreaterThan(0)
  expect(Math.max(...lepesek.map((l) => l.le))).toBeGreaterThan(0.3)
  expect(lepesek.some((l) => l.takar)).toBe(true)
  const vege = await toll(page)
  expect(vege.takar).toBe(false)
  expect(vege.le).toBe(0)
})

test('hovering the plotter\'s row dips the pen', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 30_000 }).toBe(true)
  await page.waitForTimeout(800)
  await page.locator('.ajto-mernoki a').hover()
  await expect.poll(async () => (await toll(page)).db, { timeout: 10_000 }).toBe(2)
})

test('under reduced motion the arrow is on the sheet from the start and the pen never moves', async ({ page }) => {
  await indit(page, true)
  const t = await toll(page)
  expect(t.rajzolt).toBe(true)
  expect(t.takar).toBe(false)
  const r = await koppint(page)
  expect(r.latott).toBe(false)
  expect(r.legmelyebb).toBe(0)
  expect(r.db).toBe(0)
  await page.close()
})

test('the pause key finishes the drawing, stops a pen motion, and no new one starts', async ({ page }) => {
  await indit(page)
  await page.locator('button[data-szunet]').click()
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(false)
  // the still form: the arrow on the sheet, the pen at rest, whether or not the draw had come
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 5_000 }).toBe(true)
  const t = await toll(page)
  expect(t.aktiv).toBe(false)
  expect(t.takar).toBe(false)
  expect(t.le).toBe(0)
  const r = await koppint(page)
  expect(r.latott).toBe(false)
  expect(r.db).toBe(t.db)
})

test('reduced motion switched on before the draw finishes the drawing, and switching it off again neither takes it back nor draws it twice', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the packet came before the check (a very slow start)')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 5_000 }).toBe(true)
  const kesz = await toll(page)
  expect(kesz.takar).toBe(false)
  expect(kesz.aktiv).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // longer than a whole cycle of the signal: the packet passes the plotter again
  await page.waitForTimeout(4_500)
  const utana = await toll(page)
  expect(utana.rajzolt).toBe(true)
  expect(utana.takar).toBe(false)
  expect(utana.db).toBe(kesz.db)
})

test('tier 2 before the draw shows the finished drawing at once', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the packet came before the check (a very slow start)')
  await page.evaluate(() => {
    for (let i = 0; i < 2 * (30 + 90 * 2 + 2); i++) (window as VilagAblak).__vilag!.szintMeres(80)
  })
  await expect.poll(() => page.evaluate(() => (window as VilagAblak).__vilag!.szint())).toBe(2)
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 5_000 }).toBe(true)
  const t = await toll(page)
  expect(t.takar).toBe(false)
  expect(t.aktiv).toBe(false)
  expect(t.le).toBe(0)
})

test('a pick before the draw: the pen draws the arrow inside the flight, so the sheet is handed over drawn', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the packet came before the check (a very slow start)')
  const r = await page.evaluate(
    () =>
      new Promise<{ repulesben: boolean; legtobbFok: number; vegen: Toll; repules: number }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.repul('mernoki')
        let repulesben = false
        let legtobbFok = 0
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          const f = v.repules()
          if (o.aktiv && o.fajta === 'rajz' && f) repulesben = true
          legtobbFok = Math.max(legtobbFok, o.fok)
          if (o.rajzolt || performance.now() - t0 > 5_000) kesz({ repulesben, legtobbFok, vegen: o, repules: f?.fok ?? -1 })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  expect(r.repulesben).toBe(true)
  expect(r.legtobbFok).toBeGreaterThan(0.2)
  expect(r.vegen.rajzolt).toBe(true)
  expect(r.vegen.takar).toBe(false)
  expect(r.vegen.db).toBe(1)
})

test('a pick of the laptop before the draw leaves the plotter\'s arrow for the packet: no draw in that flight or on the way back', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the packet came before the check (a very slow start)')
  const r = await page.evaluate(
    () =>
      new Promise<{ rajzRepulesben: boolean; vegen: Toll }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.repul('weboldal')
        let rajzRepulesben = false
        let vissza = false
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          if (o.aktiv && o.fajta === 'rajz' && v.repules()) rajzRepulesben = true
          // cancelled early, as Esc does: the camera comes home
          if (!vissza && performance.now() - t0 > 150) {
            vissza = true
            v.visszaall()
          }
          if ((vissza && !v.repules()) || performance.now() - t0 > 5_000) kesz({ rajzRepulesben, vegen: o })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  // (no count check here: the packet may reach the plotter in the frame the camera is home again, and that draw is the right one)
  expect(r.rajzRepulesben).toBe(false)
  // the packet still brings the draw afterwards
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 30_000 }).toBe(true)
  expect((await toll(page)).db).toBe(1)
})

// ---- the owner's ask of 2026-12-17 ("Mind (1-12)"): the pick-up of a lit object, the idle homing of the plotter's arm, and a packet sent by a click on the cable

test('a lit object is picked up off the desk while it is lit (its corner marks drawn on the desk) and set down when the light goes', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 20_000 }).toBe(true)
  const emel = (r: 'weboldal' | 'mernoki') => page.evaluate((r) => (window as VilagAblak).__vilag!.emeles(r), r)
  expect(await emel('mernoki')).toEqual({ y: 0, jel: 0 })
  await page.evaluate(() => (window as VilagAblak).__vilag!.jelol('mernoki'))
  // 1.4 cm in 220 ms; held while it is lit, and only the lit one
  await expect.poll(async () => (await emel('mernoki')).y, { timeout: 5_000 }).toBeCloseTo(0.014, 4)
  expect((await emel('mernoki')).jel).toBe(1)
  await page.waitForTimeout(600)
  expect((await emel('mernoki')).y).toBeCloseTo(0.014, 4)
  expect((await emel('weboldal')).y).toBe(0)
  await page.evaluate(() => (window as VilagAblak).__vilag!.jelol(''))
  await expect.poll(async () => emel('mernoki'), { timeout: 5_000 }).toEqual({ y: 0, jel: 0 })
})

test('a flight cut at once (the back/forward cache) sets a lifted object down at once', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 20_000 }).toBe(true)
  await page.evaluate(() => (window as VilagAblak).__vilag!.jelol('weboldal'))
  await expect.poll(async () => (await page.evaluate(() => (window as VilagAblak).__vilag!.emeles('weboldal'))).y, { timeout: 5_000 }).toBeGreaterThan(0.01)
  const r = await page.evaluate(() => {
    const v = (window as VilagAblak).__vilag!
    v.repul('weboldal')
    v.visszaall(true)
    return v.emeles('weboldal')
  })
  expect(r).toEqual({ y: 0, jel: 0 })
})

test('under reduced motion a lit object is not lifted (its corner marks show at once)', async ({ page }) => {
  await indit(page, true)
  await page.evaluate(() => (window as VilagAblak).__vilag!.jelol('weboldal'))
  await expect.poll(async () => (await page.evaluate(() => (window as VilagAblak).__vilag!.emeles('weboldal'))).jel, { timeout: 5_000 }).toBe(1)
  expect((await page.evaluate(() => (window as VilagAblak).__vilag!.emeles('weboldal'))).y).toBe(0)
})

test('the idle homing: the arm runs home, the pen taps, and the arm comes back, once; reduced motion never runs it', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 30_000 }).toBe(true)
  await page.waitForTimeout(800)
  const r = await page.evaluate(
    () =>
      new Promise<{ latott: boolean; legmelyebb: number; vegen: Toll }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.kalibral()
        let latott = false
        let legmelyebb = 0
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          if (o.aktiv && o.fajta === 'kalib') {
            latott = true
            legmelyebb = Math.max(legmelyebb, o.le)
          }
          if ((latott && !o.aktiv) || performance.now() - t0 > 8_000) kesz({ latott, legmelyebb, vegen: o })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  // (the tap's depth is not checked: on a software renderer a frame can step over the 0.12-long tap, see TOLL_LEPES)
  expect(r.latott).toBe(true)
  expect(r.vegen.le).toBe(0)
  expect(r.vegen.db).toBe(2)
  expect(r.vegen.rajzolt).toBe(true)
})

test('a light during the homing sends the arm straight back, and the hover\'s dip follows', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 30_000 }).toBe(true)
  await page.waitForTimeout(800)
  const r = await page.evaluate(
    () =>
      new Promise<{ fokLit: number; fokUtana: number[]; kopp: boolean; vegen: Toll }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.kalibral()
        let fokLit = -1
        const fokUtana: number[] = []
        let kopp = false
        const t0 = performance.now()
        const kor = () => {
          const o = v.toll()
          if (fokLit >= 0 && o.aktiv && o.fajta === 'kalib') fokUtana.push(o.fok)
          // lit away from rest, and past a third of the homing: the return's first frame moves at most a third (TOLL_LEPES), so its progress is surely below this
          if (fokLit < 0 && o.aktiv && o.fajta === 'kalib' && o.fok >= 0.36) {
            fokLit = o.fok
            v.jelol('mernoki')
          }
          if (o.aktiv && o.fajta === 'kopp') kopp = true
          if ((kopp && !o.aktiv) || performance.now() - t0 > 20_000) kesz({ fokLit, fokUtana, kopp, vegen: o })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  // the homing was cut where it was: its progress starts again from 0 for the 300 ms return (not the rest of its own 1.7 s course), and the return goes on from there to its end.
  // (Counted in progress, not in milliseconds: on a software renderer CI's frames can be over 300 ms, so the return's time says little.)
  expect(r.fokLit).toBeGreaterThanOrEqual(0.36)
  expect(r.fokUtana.length).toBeGreaterThan(0)
  expect(r.fokUtana[0]).toBeLessThan(r.fokLit)
  for (let i = 1; i < r.fokUtana.length; i++) expect(r.fokUtana[i]).toBeGreaterThanOrEqual(r.fokUtana[i - 1])
  expect(r.kopp).toBe(true)
  expect(r.vegen.le).toBe(0)
  expect(r.vegen.db).toBe(3)
})

test('under reduced motion the idle homing does not run', async ({ page }) => {
  await indit(page, true)
  await page.evaluate(() => (window as VilagAblak).__vilag!.kalibral())
  await page.waitForTimeout(2_500)
  const o = await toll(page)
  expect(o.aktiv).toBe(false)
  expect(o.fajta).not.toBe('kalib')
  expect(o.le).toBe(0)
})

test('a click on the cable sends one more packet along it; a click beside it does not', async ({ page }) => {
  await indit(page)
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 20_000 }).toBe(true)
  const p = await page.evaluate(() => (window as VilagAblak).__vilag!.kabelPont(0.5))
  // 40 px beside the cable: nothing
  await page.mouse.click(p.x, p.y - 40)
  await page.waitForTimeout(300)
  expect((await elet(page)).kulon).toBe(-1)
  await page.mouse.click(p.x, p.y)
  await expect.poll(async () => (await elet(page)).kulon, { timeout: 5_000 }).toBeGreaterThanOrEqual(0)
  // 1.4 s along the cable, then it is gone (the life steps at most 64 ms a frame, so on a software renderer with 300 ms frames on CI the 1.5 of the way take ~33 frames, 10 s and more)
  await expect.poll(async () => (await elet(page)).kulon, { timeout: 30_000 }).toBe(-1)
})

test('under reduced motion a click on the cable sends nothing', async ({ page }) => {
  await indit(page, true)
  const p = await page.evaluate(() => (window as VilagAblak).__vilag!.kabelPont(0.5))
  await page.mouse.click(p.x, p.y)
  await page.waitForTimeout(500)
  expect((await elet(page)).kulon).toBe(-1)
})

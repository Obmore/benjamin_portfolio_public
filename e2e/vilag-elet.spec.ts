import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The ambient life of the 3D workbench (src/vilag/index.ts; DESIGN.md sections 3c and 4, the owner's pick "A + C" of 2026-12-15): the particles sparkle, the signal's packet runs, dust rises,
// the camera sways with the mouse, and the workbench works (motion 13, the owner's pick of 2026-12-21: the laptop builds its page, the plotter draws the plan and dips its pen on a light); all of
// it stands under reduced motion and the pause key, and from tier 1 down the dust and the sway go. The work's order in time is checked on the line drawing (e2e/epul.spec.ts), which shares it.
// Chromium on SwiftShader through the CI hook; what this cannot prove is the frame time on a real GPU.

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
  /** The plan is on the sheet. */
  rajzolt: boolean
  /** Blank paper still covers some of the plan. */
  takar: boolean
}
interface Kep {
  aktiv: boolean
  ms: number
  db: number
  /** The finished page stands on the laptop. */
  kesz: boolean
}
interface VilagAblak {
  __vilag?: {
    elet: () => Elet
    szintMeres: (ms: number) => void
    szint: () => number
    keretek: () => number
    koppint: () => void
    toll: () => Toll
    kep: () => Kep
    jatszd: (resz: 'weboldal' | 'mernoki') => void
    all: (resz: 'weboldal' | 'mernoki', ms: number | null) => void
    repul: (resz: 'weboldal' | 'mernoki') => void
    repules: () => { resz: string; fok: number } | null
    visszaall: (azonnal?: boolean) => void
    kalibral: () => void
    kabelPont: (u: number) => { x: number; y: number }
    kepPont: (x: number, y: number) => { x: number; y: number }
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

// ---------- motion 13: the workbench at work (about 3 s, once when the scene has arrived, and again on a rest on the row), and the pen's dip (200 ms, on a light) ----------
const toll = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag!.toll())
const kep = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag!.kep())
/** The first play is not waited for: both halves are let go into their finished form (a play takes at least 52 frames, 15 s on CI's software renderer). */
const keszre = (page: Page) =>
  page.evaluate(() => {
    const v = (window as VilagAblak).__vilag!
    v.all('weboldal', null)
    v.all('mernoki', null)
  })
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

test('the workbench works once by itself when the scene has arrived, both halves together, and after that the pen dips only on a request (a light)', async ({ page }) => {
  await indit(page)
  // before the work: a blank screen, a blank sheet, the pen lifted
  const elotte = await toll(page)
  expect(elotte.rajzolt).toBe(false)
  expect(elotte.takar).toBe(true)
  expect((await kep(page)).kesz).toBe(false)
  // the whole of it, frame by frame
  const r = await page.evaluate(
    () =>
      new Promise<{ egyutt: boolean[]; le: number; takart: boolean; kopp: boolean; fokok: number[]; kepMs: number[] }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        const ki = { egyutt: [] as boolean[], le: 0, takart: false, kopp: false, fokok: [] as number[], kepMs: [] as number[] }
        const t0 = performance.now()
        const kor = () => {
          const [o, k] = [v.toll(), v.kep()]
          if (o.aktiv && o.fajta === 'rajz') {
            // the laptop's half is 100 ms shorter, so they are compared up to its last frames
            if (o.fok < 0.9) ki.egyutt.push(k.aktiv)
            ki.le = Math.max(ki.le, o.le)
            ki.takart ||= o.takar
            ki.fokok.push(o.fok)
            ki.kepMs.push(k.ms)
            // a dip asked for in the middle of the draw is ignored
            v.koppint()
          }
          if (o.aktiv && o.fajta === 'kopp' && !o.rajzolt) ki.kopp = true
          if ((o.rajzolt && k.kesz) || performance.now() - t0 > 60_000) kesz(ki)
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  expect(r.egyutt.length).toBeGreaterThan(3)
  expect(r.egyutt.every(Boolean)).toBe(true)
  expect(r.le).toBe(1)
  expect(r.takart).toBe(true)
  expect(r.kopp).toBe(false)
  for (const sor of [r.fokok, r.kepMs]) for (let i = 1; i < sor.length; i++) expect(sor[i]).toBeGreaterThanOrEqual(sor[i - 1])
  const utana = await toll(page)
  expect(utana.db).toBe(1)
  expect(utana.takar).toBe(false)
  expect(utana.le).toBe(0)
  expect(await kep(page)).toMatchObject({ aktiv: false, db: 1, kesz: true })
  // longer than a whole cycle of the signal (3.6 s): no second motion without a request
  await page.waitForTimeout(4_500)
  expect((await toll(page)).db).toBe(1)
  expect((await kep(page)).db).toBe(1)
  // a request: the pen goes down and comes back up, the motion ends by itself and counts
  const k = await koppint(page)
  expect(k.latott).toBe(true)
  expect(k.legtobbFok).toBeGreaterThan(0.2)
  expect(k.legmelyebb).toBeGreaterThan(0.3)
  expect(k.vegen).toBe(true)
  expect(k.le).toBe(0)
  expect(k.db).toBe(2)
  expect((await toll(page)).fok).toBe(0)
})

for (const [resz, sor] of [['mernoki', '.ajto-mernoki a'], ['weboldal', '.ajto-weboldal a']] as const) {
  test(`a mouse that rests on the row of ${resz} plays its half again, the other one stands; a mouse that only passes over it does not`, async ({ page }) => {
    await indit(page)
    await keszre(page)
    const [t0, k0] = [await toll(page), await kep(page)]
    const doboz = (await page.locator(sor).boundingBox())!
    const [x, y] = [doboz.x + doboz.width / 2, doboz.y + doboz.height / 2]
    // over it and away in one go (in the page, so that a slow runner cannot turn it into a rest)
    await page.locator(sor).evaluate((a) => {
      a.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
      a.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    })
    await page.waitForTimeout(700)
    expect((await kep(page)).db).toBe(k0.db)
    expect((await toll(page)).rajzolt).toBe(true)
    await page.mouse.move(x, y)
    if (resz === 'weboldal') {
      await expect.poll(async () => (await kep(page)).db, { timeout: 15_000 }).toBe(k0.db + 1)
      expect((await toll(page)).db).toBe(t0.db)
      await expect.poll(async () => (await kep(page)).kesz, { timeout: 45_000 }).toBe(true)
    } else {
      // the light's dip first, then the draw
      await expect.poll(async () => (await toll(page)).fajta, { timeout: 15_000 }).toBe('rajz')
      expect((await toll(page)).db).toBeGreaterThan(t0.db)
      expect((await kep(page)).db).toBe(k0.db)
      const db = (await toll(page)).db
      await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 45_000 }).toBe(true)
      // the mouse is still there: it plays once for a rest, not in a loop
      await page.waitForTimeout(1_000)
      expect(await toll(page)).toMatchObject({ db, takar: false, le: 0, aktiv: false })
    }
  })
}

/** The strongest red (0-255) in a box of the laptop's picture (the picture's own pixels) as it stands on the screen: the picture's empty ground stays under 60, the web part's orange is over 150 and the reading's blue over 120. */
async function voros(page: Page, x0: number, y0: number, x1: number, y1: number): Promise<number> {
  const s = await page.evaluate(([a, b, c, d]) => {
    const v = (window as VilagAblak).__vilag!
    // the screen stands aslant: the upright box inside its four corners
    const [q, r, t, u] = [v.kepPont(a, b), v.kepPont(c, b), v.kepPont(a, d), v.kepPont(c, d)]
    const [x, y] = [Math.max(q.x, t.x), Math.max(q.y, r.y)]
    return { x, y, width: Math.min(r.x, u.x) - x, height: Math.min(t.y, u.y) - y }
  }, [x0, y0, x1, y1])
  const png = await page.screenshot({ clip: s })
  return page.evaluate(async (b64) => {
    const b = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
    const c = new OffscreenCanvas(b.width, b.height).getContext('2d')!
    c.drawImage(b, 0, 0)
    const p = c.getImageData(0, 0, b.width, b.height).data
    let m = 0
    for (let i = 0; i < p.length; i += 4) m = Math.max(m, p[i])
    return m
  }, png.toString('base64'))
}

test('the finished screen carries no speck of the lid\'s back: between the reading and its curve, where the badge\'s points used to come through, the picture is empty', async ({ page }) => {
  await indit(page, true)
  expect(await voros(page, 900, 486, 1300, 640)).toBeLessThan(90)
  // (the measure sees the reading)
  expect(await voros(page, 530, 310, 1300, 440)).toBeGreaterThan(120)
})

test('the wireframe: nothing of it before its time, then outlines with an empty inside', async ({ page }) => {
  await indit(page, true)
  const all = (ms: number) => page.evaluate((t) => (window as VilagAblak).__vilag!.all('weboldal', t), ms)
  await all(400)
  await page.waitForTimeout(300)
  expect(await voros(page, 482, 70, 1400, 600)).toBeLessThan(90)
  await all(1_600)
  await page.waitForTimeout(300)
  // the reading and the chart: the reading's outline, and inside both the blank ground
  expect(await voros(page, 496, 270, 1200, 370)).toBeGreaterThan(150)
  expect(await voros(page, 550, 320, 1400, 440)).toBeLessThan(90)
  expect(await voros(page, 550, 590, 1400, 880)).toBeLessThan(90)
})

test('a scene that cannot come leaves the drawing, and the drawing does the work', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true }
  })
  await page.route('**/vilag/asztal.glb', (r) => r.abort())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('[data-epul]')).toHaveCount(2, { timeout: 45_000 })
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(0)
})

test('a context lost while the model is still loading leaves the drawing too, not an empty stage', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true }
  })
  await page.route('**/vilag/asztal.glb', async (r) => {
    await page.locator('.jelenet3d-vaszon').evaluate((v) => (v as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
    await r.continue()
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('[data-epul]')).toHaveCount(2, { timeout: 45_000 })
  await expect(page.locator('.rajz-keret.van-3d, .jelenet3d-vaszon')).toHaveCount(0)
})

test('a replay asked for while the motion is off is forgotten, not kept for later', async ({ page }) => {
  await indit(page, true)
  await page.locator('.ajto-mernoki a').hover()
  await page.evaluate(() => (window as VilagAblak).__vilag!.jatszd('mernoki'))
  await page.waitForTimeout(600)
  const { db } = await toll(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForTimeout(1_500)
  expect((await toll(page)).db).toBe(db)
})

for (const resz of ['weboldal', 'mernoki'] as const) {
  test(`Enter on the row of ${resz} in the middle of its play leaves with the finished objects`, async ({ page }) => {
    await indit(page)
    await keszre(page)
    // (this listener is younger than the page's own, so it sees what the browser is about to take a picture of)
    await page.evaluate(() => {
      const v = (window as VilagAblak).__vilag!
      addEventListener('pageswap', () => sessionStorage.setItem('kilepes', JSON.stringify({ kep: v.kep(), toll: v.toll() })))
    })
    await page.keyboard.press('Tab')
    await page.locator(`.ajto-${resz} a`).focus()
    await expect.poll(async () => (resz === 'weboldal' ? (await kep(page)).aktiv : (await toll(page)).fajta === 'rajz'), { timeout: 15_000, intervals: [50] }).toBe(true)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(resz === 'weboldal' ? '/weboldal/' : '/mernoki/')
    const k = JSON.parse((await page.evaluate(() => sessionStorage.getItem('kilepes')))!) as { kep: Kep; toll: Toll }
    expect(k.kep).toMatchObject({ aktiv: false, kesz: true })
    expect(k.toll).toMatchObject({ aktiv: false, rajzolt: true, takar: false, le: 0 })
  })
}

test('under reduced motion the plan is on the sheet and the page on the screen from the start, and the pen never moves', async ({ page }) => {
  await indit(page, true)
  const t = await toll(page)
  expect(t.rajzolt).toBe(true)
  expect(t.takar).toBe(false)
  expect(await kep(page)).toMatchObject({ aktiv: false, db: 0, kesz: true })
  await page.evaluate(() => {
    for (const r of ['weboldal', 'mernoki'] as const) (window as VilagAblak).__vilag!.jatszd(r)
  })
  const r = await koppint(page)
  expect(r.latott).toBe(false)
  expect(r.legmelyebb).toBe(0)
  expect(r.db).toBe(0)
  expect(await kep(page)).toMatchObject({ aktiv: false, db: 0, kesz: true })
  await page.close()
})

test('the pause key finishes the plan and the page, stops a pen motion, and no new one starts', async ({ page }) => {
  await indit(page)
  await page.locator('button[data-szunet]').click()
  await expect.poll(async () => (await elet(page)).aktiv, { timeout: 10_000 }).toBe(false)
  // the still form: the plan on the sheet, the page on the screen, the pen at rest, whether or not the work had begun
  await expect.poll(async () => (await toll(page)).rajzolt, { timeout: 5_000 }).toBe(true)
  const t = await toll(page)
  expect(t.aktiv).toBe(false)
  expect(t.takar).toBe(false)
  expect(t.le).toBe(0)
  const k = await kep(page)
  expect(k).toMatchObject({ aktiv: false, kesz: true })
  await page.evaluate(() => {
    for (const r of ['weboldal', 'mernoki'] as const) (window as VilagAblak).__vilag!.jatszd(r)
  })
  const r = await koppint(page)
  expect(r.latott).toBe(false)
  expect(r.db).toBe(t.db)
  expect((await kep(page)).db).toBe(k.db)
})

test('reduced motion switched on during the first work finishes it, and switching it off again neither takes the plan back nor draws it twice', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the work was over before the check (a very slow start)')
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

test('tier 2 before or during the draw shows the finished plan at once', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the work was over before the check (a very slow start)')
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

test('a pick before the draw: the pen draws the plan inside the flight, so the sheet is handed over drawn', async ({ page }) => {
  await indit(page)
  const elotte = await toll(page)
  test.skip(elotte.rajzolt, 'the work was over before the check (a very slow start)')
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

test('a pick of the laptop: its page is finished inside the flight, so the screen is handed over finished', async ({ page }) => {
  await indit(page)
  const elotte = await kep(page)
  test.skip(elotte.kesz, 'the work was over before the check (a very slow start)')
  const r = await page.evaluate(
    () =>
      new Promise<{ repulesben: boolean; vegen: Kep; fok: number }>((kesz) => {
        const v = (window as VilagAblak).__vilag!
        v.repul('weboldal')
        let repulesben = false
        const t0 = performance.now()
        const kor = () => {
          const k = v.kep()
          const f = v.repules()
          if (k.aktiv && f) repulesben = true
          if (k.kesz || performance.now() - t0 > 30_000) kesz({ repulesben, vegen: k, fok: f?.fok ?? -1 })
          else requestAnimationFrame(kor)
        }
        requestAnimationFrame(kor)
      }),
  )
  expect(r.repulesben).toBe(true)
  expect(r.vegen).toMatchObject({ aktiv: false, db: 1, kesz: true })
  // the camera is still there, on the laptop
  expect(r.fok).toBeGreaterThan(0)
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
  await keszre(page)
  await page.waitForTimeout(800)
  const { db } = await toll(page)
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
  expect(r.vegen.db).toBe(db + 1)
  expect(r.vegen.rajzolt).toBe(true)
})

test('a light during the homing sends the arm straight back, and the hover\'s dip follows', async ({ page }) => {
  await indit(page)
  await keszre(page)
  await page.waitForTimeout(800)
  const { db } = await toll(page)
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
  expect(r.vegen.db).toBe(db + 2)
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
  // 40 px beside the cable (it runs steeply there): nothing
  await page.mouse.click(p.x - 40, p.y)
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

test('a damaged message stands on the cable of the scene: no packet runs meanwhile, the laptop\'s reading goes pale, and then the signal sets out again', async ({ page }) => {
  await indit(page, true)
  const kek = () => voros(page, 530, 310, 1300, 440)
  const jel = page.locator('.uzenet-hiba')
  await expect(jel).toBeHidden()
  const elotte = await kek()
  await page.locator('[data-ront]').click()
  await expect(jel).toBeVisible()
  // in the middle of the cable (nothing moves here, so at once), and the pale ink of a held value on the laptop (more red than the blue has)
  const [p, k] = await page.evaluate(() => {
    const r = document.querySelector('.uzenet-hiba')!.getBoundingClientRect()
    const q = (window as VilagAblak).__vilag!.kabelPont(0.5)
    return [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }, { x: q.x, y: q.y }] as const
  })
  expect(Math.hypot(p.x - k.x, p.y - k.y)).toBeLessThan(3)
  await expect.poll(kek, { timeout: 3_000 }).toBeGreaterThan(elotte + 15)
  await expect(jel).toBeHidden({ timeout: 8_000 })
  await expect.poll(kek, { timeout: 5_000 }).toBeLessThan(elotte + 10)
})

// ---------- a calm grain (DESIGN.md section 4, the owner's note of 2026-12-22 that the motions "crackle") ----------
/** Two pictures of the stage some time apart: the share of the pixels (per mille) in the box that changed strongly. */
async function ugrasok(page: Page, doboz: { x: number; y: number; width: number; height: number }, ms: number): Promise<number> {
  const a = await page.screenshot({ clip: doboz })
  await page.waitForTimeout(ms)
  const b = await page.screenshot({ clip: doboz })
  return page.evaluate(
    async (kepek) => {
      const [p, q] = await Promise.all(
        kepek.map(async (b64) => {
          const k = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
          const c = new OffscreenCanvas(k.width, k.height).getContext('2d')!
          c.drawImage(k, 0, 0)
          return c.getImageData(0, 0, k.width, k.height).data
        }),
      )
      let n = 0
      for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i + 2] - q[i + 2]) > 60) n++
      return (4000 * n) / p.length
    },
    [a.toString('base64'), b.toString('base64')],
  )
}

test('while the scene is on the stage the page answers the mouse at once: no transition runs beside it', async ({ page }) => {
  await indit(page)
  const ido = (valaszto: string, al?: string) => page.locator(valaszto).first().evaluate((e, a) => getComputedStyle(e, a).transitionDuration, al)
  const sor = page.locator('.ajto-mernoki a')
  await sor.hover()
  await expect(page.locator('.lapkeret span.mz-jel')).toHaveCount(2)
  expect(await ido('.lapkeret span.mz-jel')).toBe('0s')
  expect(await ido('.ajto-mernoki a', '::after')).toBe('0s')
  expect(await ido('.ajto-mernoki a .ballon')).toBe('0s')
  expect(await ido('.ajto-mernoki a .cimke')).toBe('0s')
  // the end state is the same as with the transition (e2e/mozdulat.spec.ts, 04)
  expect(await sor.evaluate((el) => getComputedStyle(el, '::after').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)')
})

test('the grain of a lit object stands still: its points do not jump about on the surface', async ({ page }) => {
  await indit(page)
  // the first play is let pass at once: it is not what is measured, and on a slow runner (2026-12-30) waiting for it took 32 of the test's 90 seconds
  await page.evaluate(() => (['weboldal', 'mernoki'] as const).forEach((r) => (window as VilagAblak).__vilag!.all(r, null)))
  await expect.poll(async () => (await kep(page)).kesz, { timeout: 60_000 }).toBe(true)
  await page.evaluate(() => (window as VilagAblak).__vilag!.jelol('weboldal'))
  await expect.poll(async () => (await page.evaluate(() => (window as VilagAblak).__vilag!.emeles('weboldal'))).jel, { timeout: 20_000 }).toBe(1)
  // the laptop's keyboard; three goes, because the packet brightens the laptop as it passes. Measured: 1-2 per mille now, 17-21 with the jitter of 2026-12-15
  const [p, q] = await page.evaluate(() => [(window as VilagAblak).__vilag!.kepPont(100, 1130), (window as VilagAblak).__vilag!.kepPont(1100, 1130)])
  const doboz = { x: Math.round(p.x), y: Math.round(p.y), width: Math.round(q.x - p.x), height: 40 }
  const mert = [await ugrasok(page, doboz, 350), await ugrasok(page, doboz, 350), await ugrasok(page, doboz, 350)]
  expect(Math.min(...mert), JSON.stringify(mert)).toBeLessThan(8)
})

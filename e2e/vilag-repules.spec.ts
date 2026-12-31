import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The camera flight and the quality tiers of the 3D workbench (src/vilag/index.ts, src/site/asztal/asztal.ts; DESIGN.md sections 4 and 4a). Chromium on SwiftShader, admitted
// through the CI hook. A software GPU is always slow, so the tier meter's own clock is switched off (`keziMero`) and the tests feed it fake frame times.

type Resz = 'weboldal' | 'mernoki'
interface VilagAblak {
  __vilag?: {
    kiemelt: () => Resz | ''
    repules: () => { resz: Resz; fok: number } | null
    szint: () => 0 | 1 | 2 | 3
    szintMeres: (ms: number) => void
    keretek: () => number
    ekranFeny: (r: Resz) => number
  }
}

test.describe.configure({ timeout: 90_000 })

/** `tartas`: the flight's navigation timer in ms; a test that looks at the flight itself holds the page for long (a slow runner would race the 560 ms), the timing test keeps the real one. */
async function indit(page: Page, opt: { reduced?: boolean; tartas?: number; ut?: string } = {}): Promise<void> {
  await page.addInitScript((tartas) => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true, ...(tartas ? { repulesMs: tartas } : {}) }
  }, opt.tartas)
  await page.emulateMedia({ reducedMotion: opt.reduced ? 'reduce' : 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(opt.ut ?? '/')
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1, { timeout: 45_000 })
}
/** Marks a flight in `window.name`, which survives a same-origin navigation: after a plain link the new page reads an empty name. */
const figyel = (page: Page) =>
  page.evaluate(() => {
    const v = (window as unknown as { __vilag: { repul: (r: string) => void } }).__vilag
    const eredeti = v.repul
    window.name = ''
    v.repul = (r) => {
      window.name = 'repult'
      eredeti(r)
    }
  })
/** A plain click as an event of the page itself (a Playwright click waits for actionability and can take seconds on a slow runner). */
const kattint = (page: Page, resz: Resz) =>
  page.locator(`a[data-resz="${resz}"]`).evaluate((el) => el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true })))
const repules = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag?.repules() ?? null)
const szint = (page: Page) => page.evaluate(() => (window as VilagAblak).__vilag?.szint() ?? 3)

test('a plain click on a row flies the camera and the page opens when the flight has ended, not before', async ({ page }) => {
  await indit(page)
  // the whole measurement happens inside the page (a slow runner makes Playwright's own round trips longer than the timer): the click, the state 100 ms later, and the moment the page is left
  const kozben = await page.locator('a[data-resz="mernoki"]').evaluate(async (el) => {
    const t0 = performance.now()
    addEventListener('beforeunload', () => (window.name = `ms:${Math.round(performance.now() - t0)}`))
    el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }))
    await new Promise((r) => setTimeout(r, 100))
    return { resz: (window as unknown as VilagAblak).__vilag?.repules()?.resz ?? null, url: location.pathname }
  })
  expect(kozben).toEqual({ resz: 'mernoki', url: '/' })
  await page.waitForURL('**/mernoki/', { timeout: 10_000 })
  const ms = Number((await page.evaluate(() => window.name)).replace('ms:', ''))
  // the timer is 560 ms (REPULES_MS), so the page is left no earlier than that; later only when the runner is busy
  expect(ms).toBeGreaterThanOrEqual(550)
})

test('the flight narrows the camera on the part: the chosen part stays lit, the others fall dark', async ({ page }) => {
  await indit(page, { tartas: 30_000 })
  await kattint(page, 'weboldal')
  await expect.poll(() => repules(page).then((r) => (r ? r.fok : -1)), { timeout: 20_000 }).toBeGreaterThan(0.1)
  expect(await page.evaluate(() => (window as VilagAblak).__vilag?.kiemelt())).toBe('weboldal')
  // the balloons of the drawing go out (the class that the stylesheet fades in 200 ms), and the scene is the only thing on the stage
  await expect(page.locator('.jelenet3d')).toHaveClass(/\brepul\b/)
})

test('in a flight the other objects\' screens fall dark with their particles, the chosen one stays; a cancel brings them back', async ({ page }) => {
  await indit(page, { tartas: 30_000 })
  const feny = (r: Resz) => page.evaluate((x) => (window as VilagAblak).__vilag!.ekranFeny(x), r)
  expect(await feny('mernoki')).toBe(1)
  await kattint(page, 'weboldal')
  await expect.poll(() => feny('mernoki'), { timeout: 20_000 }).toBeLessThan(0.3)
  expect(await feny('weboldal')).toBe(1)
  await page.keyboard.press('Escape')
  await expect.poll(() => feny('mernoki'), { timeout: 20_000 }).toBeGreaterThan(0.95)
})

test('Esc cancels a flight: the camera comes home and the page stays', async ({ page }) => {
  await indit(page, { tartas: 30_000 })
  await kattint(page, 'mernoki')
  await expect.poll(() => repules(page).then((r) => r?.resz), { timeout: 20_000 }).toBe('mernoki')
  await page.keyboard.press('Escape')
  await expect.poll(() => repules(page), { timeout: 10_000 }).toBeNull()
  await page.waitForTimeout(900)
  expect(page.url()).toMatch(/\/$/)
  await expect(page.locator('.jelenet3d-ballonok')).toHaveCSS('opacity', '1')
})

test('a second click cancels a flight', async ({ page }) => {
  await indit(page)
  const sor = page.locator('a[data-resz="weboldal"]')
  // both clicks as events of the page itself, 150 ms apart (a Playwright click waits for actionability and can outlast the 560 ms timer on a slow runner)
  const kozben = await sor.evaluate(async (el) => {
    const katt = () => el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }))
    katt()
    await new Promise((r) => setTimeout(r, 150))
    const repul = (window as unknown as { __vilag: { repules: () => { resz: string } | null } }).__vilag.repules()?.resz ?? null
    katt()
    return repul
  })
  expect(kozben).toBe('weboldal')
  await expect.poll(() => repules(page), { timeout: 15_000 }).toBeNull()
  await page.waitForTimeout(900)
  expect(page.url()).toMatch(/\/$/)
})

test('Enter on a row is a plain, instant link: no flight', async ({ page }) => {
  await indit(page)
  await page.locator('a[data-resz="mernoki"]').focus()
  await figyel(page)
  await page.keyboard.press('Enter')
  await page.waitForURL('**/mernoki/', { timeout: 15_000 })
  expect(await page.evaluate(() => window.name)).toBe('')
})

test('Ctrl-click opens the part in a new tab and the scene does not fly', async ({ page, context }) => {
  await indit(page)
  await figyel(page)
  const nyilik = context.waitForEvent('page')
  await page.locator('a[data-resz="mernoki"]').click({ modifiers: ['Control'], noWaitAfter: true })
  const uj = await nyilik
  await uj.waitForLoadState('domcontentloaded')
  expect(uj.url()).toMatch(/\/mernoki\/$/)
  expect(await repules(page)).toBeNull()
  expect(await page.evaluate(() => window.name)).toBe('')
  expect(page.url()).toMatch(/\/$/)
})

test('under reduced motion a click is a plain link: no flight', async ({ page }) => {
  await indit(page, { reduced: true })
  await figyel(page)
  await page.locator('a[data-resz="weboldal"]').click({ noWaitAfter: true })
  await page.waitForURL('**/weboldal/', { timeout: 15_000 })
  expect(await page.evaluate(() => window.name)).toBe('')
})

test('with the pause key on, a click is a plain link: no flight', async ({ page }) => {
  await indit(page)
  await page.locator('[data-szunet]').click({ noWaitAfter: true })
  await figyel(page)
  await page.locator('a[data-resz="weboldal"]').click({ noWaitAfter: true })
  await page.waitForURL('**/weboldal/', { timeout: 15_000 })
  expect(await page.evaluate(() => window.name)).toBe('')
})

test('the navigation is a timer of its own: it happens although no frame is drawn (a hidden tab, a slow machine)', async ({ page }) => {
  await indit(page)
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0
  })
  await page.locator('a[data-resz="mernoki"]').click({ noWaitAfter: true })
  await page.waitForURL('**/mernoki/', { timeout: 15_000 })
})

test('a return from the back-forward cache resets the scene', async ({ page }) => {
  await indit(page, { tartas: 30_000 })
  await kattint(page, 'mernoki')
  await expect.poll(() => repules(page).then((r) => r?.resz), { timeout: 20_000 }).toBe('mernoki')
  // stop the navigation, then deliver what a bfcache restore delivers
  await page.evaluate(() => {
    window.stop()
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect.poll(() => repules(page), { timeout: 15_000 }).toBeNull()
  await expect(page.locator('.jelenet3d-ballonok')).toHaveCSS('opacity', '1')
})

test('tiers: two bad windows in a row step down to 1 and 2, only down; at 2 a click is a plain link', async ({ page }) => {
  await indit(page)
  expect(await szint(page)).toBe(0)
  // the first 30 frames are never counted, a gap over 100 ms never counts, one bad window is not enough
  await page.evaluate(() => {
    const m = (window as VilagAblak).__vilag!
    for (let i = 0; i < 30 + 90; i++) m.szintMeres(i < 30 ? 500 : 70)
    for (let i = 0; i < 20; i++) m.szintMeres(130)
  })
  expect(await szint(page)).toBe(0)
  await page.evaluate(() => {
    const m = (window as VilagAblak).__vilag!
    for (let i = 0; i < 90; i++) m.szintMeres(70)
  })
  expect(await szint(page)).toBe(1)
  // tier 1: the pixel ratio is 1 and half the particles are drawn; the page still works
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1)
  await page.evaluate(() => {
    const m = (window as VilagAblak).__vilag!
    for (let i = 0; i < 30 + 180; i++) m.szintMeres(70)
  })
  expect(await szint(page)).toBe(2)
  await figyel(page)
  await page.locator('a[data-resz="weboldal"]').click({ noWaitAfter: true })
  await page.waitForURL('**/weboldal/', { timeout: 15_000 })
  expect(await page.evaluate(() => window.name)).toBe('')
})

test('tiers: a display held at 30 fps (33 ms gaps) is not slow, and a good window clears the count', async ({ page }) => {
  await indit(page)
  await page.evaluate(() => {
    const m = (window as VilagAblak).__vilag!
    for (let i = 0; i < 30 + 90 * 5; i++) m.szintMeres(33)
    for (let i = 0; i < 90; i++) m.szintMeres(70) // one bad window ...
    for (let i = 0; i < 90; i++) m.szintMeres(16) // ... a good one ...
    for (let i = 0; i < 90; i++) m.szintMeres(70) // ... and one bad again: still not two in a row
  })
  expect(await szint(page)).toBe(0)
})

test('tier 3: a lost WebGL context takes the scene away at once and the SVG drawing and the links work', async ({ page }) => {
  await indit(page)
  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.jelenet3d canvas')!
    c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  })
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(0, { timeout: 5000 })
  await expect(page.locator('.rajz [data-ballon="weboldal"]')).toBeVisible()
  await page.locator('a[data-resz="mernoki"]').click({ noWaitAfter: true })
  await page.waitForURL('**/mernoki/', { timeout: 15_000 })
})

test('the English scene lays its own pictures over the model\'s on the screen and on the sheet, the Hungarian one asks for none; without them the scene comes all the same', async ({ page }) => {
  const kert: string[] = []
  page.on('request', (r) => kert.push(new URL(r.url()).pathname))
  const EN_KEPEK = ['/work/kepernyo-weboldal-en.webp', '/work/lapterv-en-2x.webp']
  await indit(page, { reduced: true })
  expect(EN_KEPEK.filter((k) => kert.includes(k))).toEqual([])
  await indit(page, { reduced: true, ut: '/en/' })
  expect(EN_KEPEK.filter((k) => !kert.includes(k))).toEqual([])
  for (const k of EN_KEPEK) await page.route(`**${k}`, (r) => r.abort())
  await indit(page, { reduced: true, ut: '/en/' })
})

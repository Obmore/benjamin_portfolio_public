import { expect, test, type Page } from '@playwright/test'
import type { Proba, Vilag } from '../src/vilag/tipusok'

// The live world behind /megrendeles/ and /munkaim/ (owner's word 2026-12-08: the still page's layout, its world less still; src/site/vilag-aloldal/): the head script's gate puts "al-vilag-var" on
// before the first paint, the controller loads the world engine in background mode and frames it where the head's still picture was (the Bizalom line under the rail's labels, the demo machine's
// trace in its box); the page keeps its layout, the picture leaves with the head, and the ground's dust drifts. Chromium on SwiftShader, admitted through window.__vilagProba: this proves the
// wiring, the geometry and the fallbacks, never a GPU's frame times or the look on a real screen.
test.describe.configure({ timeout: 240_000 })

/** The controller's test face (src/site/vilag-aloldal/vilag-aloldal.ts `VilagAloldal`; that module imports the build's virtual modules, so the spec states it). */
interface VilagAloldal {
  vilag(): Vilag | null
  kiemelt(): number | null
}

declare global {
  interface Window {
    __vilagProba?: Proba
    __vilagAloldal?: VilagAloldal
  }
}

const OLDAL = '/megrendeles/'
const MUNKAIM = '/munkaim/'
const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function eszkoz(page: Page, proba: Proba = { szoftveres: true }): Promise<void> {
  await page.addInitScript((p) => {
    window.__vilagProba = p
    Object.defineProperty(Navigator.prototype, 'deviceMemory', { configurable: true, get: () => 8 })
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { configurable: true, get: () => 8 })
  }, proba)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

async function vilagNyitva(page: Page): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('al-vilag-kesz'), { timeout: 120_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagAloldal?.vilag()?.allapot().fazis), { timeout: 60_000 }).toBe('nyitva')
}

/** The line's nodes as the world reports them (centres of their boxes, CSS px of the viewport). */
async function csomopontok(page: Page): Promise<{ i: number; x: number; y: number }[]> {
  return page.evaluate(() =>
    (window.__vilagAloldal?.vilag()?.allapot().targyak.find((t) => t.id === 'bizalom')?.reszek ?? []).map((r) => ({ i: r.i, x: (r.doboz.x0 + r.doboz.x1) / 2, y: (r.doboz.y0 + r.doboz.y1) / 2 })),
  )
}

/** The frame the world draws into now (CSS px of the viewport; null: its whole canvas). */
const keret = (page: Page) => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().keret)

/** A pseudo-element's or an element's computed property. */
const stilus = (page: Page, sel: string, prop: string, pseudo: string | null = null) =>
  page.locator(sel).first().evaluate((el, [p, ps]) => getComputedStyle(el, ps).getPropertyValue(p!), [prop, pseudo] as const)

test.describe('/megrendeles/ on a wide screen (1440 x 900, mouse)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('A1: the world opens behind the page, aria-hidden; the six live nodes stand under the six rail labels and the still line gives way', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await expect(html(page)).toHaveClass(osztaly('al-vilag-var'))
    await vilagNyitva(page)
    const gyoker = page.locator('.vilag[data-hatter]')
    await expect(gyoker).toHaveAttribute('aria-hidden', 'true')
    await expect(gyoker).toHaveAttribute('inert', '')
    await expect(page.locator('#top')).not.toHaveAttribute('inert')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('.sin-svg')).toHaveCSS('opacity', '0', { timeout: 5_000 })

    const cimkek = await page.locator('.sin-lista > li').evaluateAll((l) =>
      l.map((li) => {
        const r = li.getBoundingClientRect()
        return { x: r.left + r.width / 2, lent: r.bottom }
      }),
    )
    expect(cimkek).toHaveLength(6)
    await expect.poll(async () => (await csomopontok(page)).length, { timeout: 30_000 }).toBe(6)
    // the framing settles in a step or two (the controller corrects it from the world's report once the page is still)
    await expect
      .poll(async () => {
        const n = await csomopontok(page)
        return Math.max(...n.map((c) => Math.abs(c.x - cimkek[c.i]!.x)))
      }, { timeout: 20_000 })
      .toBeLessThan(6)
    const n = await csomopontok(page)
    // each node right under its label: below the label's text, within the label's own link box (which runs down to the node)
    for (const c of n) expect(Math.abs(c.y - (cimkek[c.i]!.lent - 18))).toBeLessThan(8)
    // nothing lit at the head
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toBeNull()
  })

  test('A2: the page keeps its still layout; the ground keeps its dust and bokeh over the world, drifting; the picture leaves with the head and never comes back as the whole canvas', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    // the packages stand beside their text, the price table is a table, the bar scrolls with the page
    expect(await page.locator('.cs-par').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2)
    expect(await stilus(page, '.cs-tabla', 'display')).toBe('table')
    expect(await stilus(page, '.al-sav', 'position')).not.toBe('sticky')
    // the ground: its own paper gives way to the world's, its dust and bokeh stay and move
    await expect(page.locator('.al-talaj')).toHaveCSS('opacity', '1')
    expect(await stilus(page, '.al-talaj', 'background-image')).toBe('none')
    expect(await stilus(page, '.al-talaj', 'animation-name', '::before')).toBe('alv-por')
    expect(await stilus(page, '.al-talaj', 'animation-name', '::after')).toBe('alv-boke')
    expect(await stilus(page, '.al-por', 'animation-name')).toBe('alv-por')

    // the head's picture rides with the page: a scroll moves the world's frame by the same amount
    const elotte = await keret(page)
    expect(elotte).not.toBeNull()
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }))
    await expect.poll(async () => Math.abs(elotte!.y0 - (await keret(page))!.y0 - 200)).toBeLessThan(2)
    // far down the page the frame waits above the screen (never the whole canvas behind the text), and the world fades out under the picture's foot
    await page.locator('#kapcsolat').scrollIntoViewIfNeeded()
    await expect.poll(async () => (await keret(page))?.y1 ?? 1e9).toBeLessThan(0)
    expect(await stilus(page, '.page.al', 'background-image', '::before')).toContain('linear-gradient')
  })

  test('A3: a rail label under the pointer lights its node; the "Mozgás" key stills the world and the ground and starts them again; the "Téma" key stays its own', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    await page.locator('.sin-lista > li').nth(2).locator('a').hover()
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toEqual([2])
    expect(await page.evaluate(() => window.__vilagAloldal!.kiemelt())).toBe(2)
    await page.mouse.move(5, 300)
    await expect.poll(() => page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().munkak.emel)).toBeNull()

    const kulcs = page.locator('[data-alv-mozgas]')
    await expect(kulcs).toBeEnabled()
    await expect(kulcs).toHaveAttribute('aria-checked', 'true')
    await expect(kulcs).toHaveAccessibleName(/^Mozgás/)
    await kulcs.click()
    await expect(kulcs).toHaveAttribute('aria-checked', 'false')
    await expect(kulcs.locator('.alv-szo')).toHaveText('ki')
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().nyugodt)).toBe(true)
    await expect(html(page)).toHaveClass(osztaly('alv-all'))
    expect(await stilus(page, '.al-talaj', 'animation-play-state', '::before')).toBe('paused')
    await kulcs.click()
    await expect(kulcs).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate(() => window.__vilagAloldal!.vilag()!.allapot().nyugodt)).toBe(false)
    expect(await stilus(page, '.al-talaj', 'animation-play-state', '::before')).toBe('running')
    // the two keys stay apart: the pause opens no menu, and the "Téma" key is still the one that does
    await expect(kulcs).not.toHaveAttribute('aria-controls', /.+/)
    await expect(page.locator('.tkey')).toHaveCount(1)
    await expect(page.locator('.tkey')).toBeEnabled()
    await page.locator('.tkey').click()
    await expect(page.locator('.tkey')).toHaveAttribute('aria-expanded', 'true')
  })

  test('A4: the world file never arrives: after the deadline the page is the still page again (the still picture, the still ground, no key)', async ({ page }) => {
    await eszkoz(page, { szoftveres: true, letoltesHatarido: 1_500 })
    await page.route('**/vilag/vilag-*.js', () => {
      /* held: never answered */
    })
    await page.goto(OLDAL)
    await expect(html(page)).toHaveClass(osztaly('al-vilag-var'))
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'), { timeout: 20_000 })
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('.sin-svg')).toHaveCSS('opacity', '1')
    expect(await stilus(page, '.al-talaj', 'background-image')).not.toBe('none')
    expect(await stilus(page, '.al-talaj', 'animation-name', '::before')).toBe('none')
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
  })

  test('A4b: the world\'s own script never loads (blocked): the page script takes the class off at once', async ({ page }) => {
    await eszkoz(page, { szoftveres: true })
    await page.route('**/assets/vilag-aloldal-futtat-*.js', (route) => route.abort())
    await page.goto(OLDAL)
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'), { timeout: 5_000 })
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
    await expect(page.locator('.sin-svg')).toHaveCSS('opacity', '1')
  })

  test('A5: reduced motion keeps the still page from the start', async ({ page }) => {
    await page.addInitScript(() => {
      window.__vilagProba = { szoftveres: true }
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(OLDAL)
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'))
    await page.waitForTimeout(1_500)
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('[data-alv-mozgas]')).toBeHidden()
  })
})

test.describe('/megrendeles/ on a phone (390 x 844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('T1: the line runs live in the head\'s picture, the rail\'s list stays under it; the bar\'s first row holds the name and both keys; nothing is wider than the screen', async ({ page }) => {
    await eszkoz(page)
    await page.goto(OLDAL)
    await vilagNyitva(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    // the bar's first row holds the name and both keys (the "Téma" key as its swatch, the pause key without be/ki)
    const sav = await page.locator('.al-sav').evaluate((el) => Array.from(el.querySelectorAll<HTMLElement>('.al-marka, [data-alv-mozgas], .tkey')).map((k) => k.getBoundingClientRect()))
    for (const r of sav) {
      expect(r.right).toBeLessThanOrEqual(390)
      expect(r.top).toBe(sav[0].top)
    }
    await expect(page.locator('[data-alv-mozgas] .alv-szo')).toBeHidden()

    // the six nodes stand in the still picture's place, above the rail's list
    const kep = (await page.locator('.sin-svg').boundingBox())!
    const lista = (await page.locator('.sin-lista').boundingBox())!
    await expect
      .poll(async () => {
        const n = await csomopontok(page)
        return n.length === 6 && n.every((c) => c.x > 0 && c.x < 390 && c.y > kep.y - 24 && c.y < lista.y)
      }, { timeout: 20_000 })
      .toBe(true)
  })
})

test.describe('/munkaim/ on a wide screen (1440 x 900, mouse)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('M1: the demo machine\'s trace runs live in the head picture\'s box; the page keeps its still layout; far down the picture waits above the screen', async ({ page }) => {
    await eszkoz(page)
    await page.goto(MUNKAIM)
    await expect(html(page)).toHaveClass(osztaly('al-vilag-var'))
    await vilagNyitva(page)
    await expect(page.locator('.vilag[data-hatter]')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('.gk-svg')).toHaveCSS('opacity', '0', { timeout: 5_000 })
    await expect(page.locator('.gk-cimke').first()).toHaveCSS('opacity', '0')
    const kep = (await page.locator('.gk-svg').boundingBox())!
    await expect
      .poll(async () => {
        const k = await keret(page)
        return k ? Math.max(Math.abs(k.x0 - kep.x), Math.abs(k.x1 - kep.x - kep.width), Math.abs(k.y0 - kep.y), Math.abs(k.y1 - kep.y - kep.height)) : 999
      }, { timeout: 20_000 })
      .toBeLessThan(3)
    // the demo cards two to a row, the works beside their text, as on the still page
    expect(await page.locator('.bk-lista').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBeGreaterThan(1)
    expect(await stilus(page, '.al-talaj', 'animation-name', '::before')).toBe('alv-por')
    await page.locator('#evek').scrollIntoViewIfNeeded()
    await expect.poll(async () => (await keret(page))?.y1 ?? 1e9).toBeLessThan(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440)
  })

  test('M2: the world\'s own script never loads (blocked): the page script takes the class off at once and the readings\' picture is back', async ({ page }) => {
    await eszkoz(page, { szoftveres: true })
    await page.route('**/assets/vilag-aloldal-futtat-*.js', (route) => route.abort())
    await page.goto(MUNKAIM)
    await expect(html(page)).not.toHaveClass(osztaly('al-vilag-var'), { timeout: 5_000 })
    await expect(page.locator('.vilag')).toHaveCount(0)
    await expect(page.locator('.gk-svg')).toHaveCSS('opacity', '1')
  })
})

test.describe('/munkaim/ on a phone (390 x 844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('M3: the trace runs live in the head picture\'s box; the cards keep their places (no gaps opened between them); nothing is wider than the screen', async ({ page }) => {
    await eszkoz(page)
    await page.goto(MUNKAIM)
    await vilagNyitva(page)
    const kep = (await page.locator('.gk-svg').boundingBox())!
    await expect
      .poll(async () => {
        const k = await keret(page)
        return k ? Math.max(Math.abs(k.x0 - kep.x), Math.abs(k.y0 - kep.y), Math.abs(k.y1 - kep.y - kep.height)) : 999
      }, { timeout: 20_000 })
      .toBeLessThan(3)
    // the page's own spacing (64 px between works), no window onto the world (those were 176 px or more)
    for (const sel of ['#bemutato-lapszabaszat', '#munka-rollin']) expect(parseFloat(await stilus(page, sel, 'margin-top'))).toBeLessThanOrEqual(64)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})

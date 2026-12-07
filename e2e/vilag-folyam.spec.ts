import { expect, test, type Page } from '@playwright/test'
import type { Proba } from '../src/vilag/tipusok'

// The world on touch devices, the flow layout (owner pick 2026-12-06, "Oldallal haladó kártya"): the first try of the world on phones (#36) put each stop's label in a pinned box with a scroll of its
// own, so a swipe that began on it moved the card and not the page ("telefonon ez szétesik teljesen"). Here every stop is a window onto the world with its card in the page's own flow
// (src/site/fooldal/vilag-elrendezes.css `vf-folyam`; the label layer is not built). The proof is a finger: CDP Input.dispatchTouchEvent swipes that begin ON the card, each of which must scroll the PAGE;
// a scrollTo call (which is what let #36 through) only positions the page here. Chromium on SwiftShader: this proves the wiring and the geometry, never a phone's frame times.
test.describe.configure({ timeout: 240_000 })

declare global {
  interface Window {
    __vilagProba?: Proba
  }
}

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function eszkoz(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
    Object.defineProperty(Navigator.prototype, 'deviceMemory', { configurable: true, get: () => 8 })
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { configurable: true, get: () => 8 })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

async function vilagNyitva(page: Page): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis), { timeout: 120_000 }).toBe('nyitva')
}

/** Puts the page where a stop's anchor is (the section's top under the control bar), the place the stop's card is meant to stand at. */
async function megallohoz(page: Page, id: string): Promise<void> {
  await page.evaluate((i) => {
    const sav = document.querySelector('.vsav')!.getBoundingClientRect().bottom
    const el = document.querySelector(`[data-vilag-megallo="${i}"]`)!
    window.scrollTo({ top: Math.round(el.getBoundingClientRect().top + scrollY - sav), behavior: 'instant' })
  }, id)
  await page.waitForTimeout(300)
}

const p = (page: Page) => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().p)

/** Waits until the camera has come to rest (it eases to the route position the scroll asks for): the same position twice, half a second apart. */
async function nyugszik(page: Page): Promise<number> {
  let elozo = -1
  await expect
    .poll(async () => {
      const most = await p(page)
      const nyugodt = Math.abs(most - elozo) < 0.0005
      elozo = most
      return nyugodt
    }, { timeout: 40_000, intervals: [500] })
    .toBe(true)
  return elozo
}
const gorgetes = (page: Page) => page.evaluate(() => Math.round(scrollY))

/** A swipe with a finger, up the screen by `d` px from (x, y0), as the browser gets it from the touch screen. */
async function huzas(page: Page, x: number, y0: number, d: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0, id: 1 }] })
  for (let s = 1; s <= 14; s++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (d * s) / 14, id: 1 }] })
    await page.waitForTimeout(16)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
  await page.waitForTimeout(900)
}

test.describe('a phone (390 x 844, touch): the flow layout', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('F1: no card is pinned or scrolls in itself; every swipe that begins on a card moves the page and the camera', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vf-folyam'))
    await expect(html(page), 'the label layer is not built').not.toHaveClass(osztaly('vf-cimkek'))
    expect(await page.locator('.vf-vezeto').count()).toBe(0)

    // geometry: every card is an ordinary block of the page, with no scroll box anywhere inside the stops
    const kartyak = await page.evaluate(() => {
      const ki: Record<string, unknown>[] = []
      for (const el of document.querySelectorAll<HTMLElement>('.vf-panel, #kapcsolat > .in')) {
        const cs = getComputedStyle(el)
        ki.push({ id: el.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo'), position: cs.position, maxHeight: cs.maxHeight, overflowY: cs.overflowY, overflowX: cs.overflowX })
      }
      return ki
    })
    expect(kartyak.length, 'five cards: Bemutatók, Eset, Bizonyíték, Bizalom, Kapcsolat').toBe(5)
    for (const k of kartyak) {
      expect(k.position, `${String(k.id)}: not pinned`).toBe('relative')
      expect(k.maxHeight, `${String(k.id)}: no max-height`).toBe('none')
      expect([k.overflowY, k.overflowX], `${String(k.id)}: no overflow box`).toEqual(['visible', 'visible'])
    }
    const gorgetok = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-vilag-megallo] *')).filter((el) => {
        const cs = getComputedStyle(el)
        return /(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)
      }).length,
    )
    expect(gorgetok, 'no element inside a stop scrolls in itself (the Bemutatók cards stand one under the other)').toBe(0)

    // at a stop's anchor the world stands in the window and the card's top edge is where the window ends; the camera frames the stop's object into the window
    for (const id of ['bemutatok', 'honlap', 'bizonyitek', 'bizalom', 'kapcsolat']) {
      await megallohoz(page, id)
      const m = await page.evaluate((i) => {
        const kartya = document.querySelector<HTMLElement>(`[data-vilag-megallo="${i}"] .vf-panel, #${i} > .in`)!
        const a = window.__vilagFooldal!.vilag()!.allapot()
        return { teteje: kartya.getBoundingClientRect().top, ih: innerHeight, keret: a.keret, sav: document.querySelector('.vsav')!.getBoundingClientRect().bottom }
      }, id)
      expect(m.teteje, `${id}: the card's top edge is at about 57 % of the screen`).toBeGreaterThan(m.ih * 0.5)
      expect(m.teteje, `${id}: the card's top edge is at about 57 % of the screen`).toBeLessThan(m.ih * 0.65)
      // the camera director eases to the new frame (all four sides), so it is waited for
      await expect
        .poll(async () => {
          const f = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)
          return f !== null && f.y1 <= m.teteje && f.y0 >= Math.floor(m.sav) - 1
        }, { timeout: 30_000, message: `${id}: the frame comes to the window above the card` })
        .toBe(true)
      const k = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)
      expect(k!.y1, `${id}: the frame ends at the card, a little short of it`).toBeGreaterThan(m.teteje - 40)
      expect(k!.y0, `${id}: the frame starts under the control bar`).toBeGreaterThanOrEqual(Math.floor(m.sav) - 1)
    }

    // the stop the page is at (the chapter rail, the frame) follows the card on screen: the Eset card read to its last screen is still Eset, and the next stop is current once that card ends above the middle
    const hol = await page.evaluate(() => {
      const sec = document.querySelector<HTMLElement>('[data-vilag-megallo="honlap"]')!
      const kovetkezo = document.querySelector<HTMLElement>('[data-vilag-megallo="bizonyitek"]')!
      return { alja: sec.getBoundingClientRect().bottom + scrollY, kovetkezo: kovetkezo.getBoundingClientRect().top + scrollY, ih: innerHeight }
    })
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(hol.alja - hol.ih * 0.7))
    await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.aktualis()), { message: 'the Eset card ends below the middle of the screen: still Eset' }).toBe('honlap')
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(hol.alja - hol.ih * 0.3))
    await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.aktualis()), { message: 'the Eset card ends above the middle of the screen: the next stop' }).toBe('bizonyitek')

    // the fingers: from the Bemutatók stop on, four swipes that begin on the card; the point under the finger has no scroller above it, and every swipe moves the page and the camera on
    await megallohoz(page, 'bemutatok')
    const alatta = await page.evaluate(() => {
      let el = document.elementFromPoint(200, 700)
      const lanc: string[] = []
      let kartyan = false
      while (el && el !== document.documentElement) {
        const cs = getComputedStyle(el)
        if (el.classList.contains('vf-panel')) kartyan = true
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) lanc.push(el.tagName)
        el = el.parentElement
      }
      return { kartyan, lanc }
    })
    expect(alatta.kartyan, 'the finger is on the card').toBe(true)
    expect(alatta.lanc, 'no scroller between the finger and the page').toEqual([])
    let y = await gorgetes(page)
    let pp = await nyugszik(page)
    for (let i = 0; i < 4; i++) {
      await huzas(page, 200, 700, 400)
      const y1 = await gorgetes(page)
      expect(y1, `swipe ${i + 1} on the card moves the page`).toBeGreaterThan(y + 250)
      y = y1
      await expect.poll(() => p(page), { timeout: 20_000, message: `swipe ${i + 1} moves the camera` }).toBeGreaterThan(pp + 0.01)
      pp = await nyugszik(page)
    }
    // and one that begins on the world's window above the card
    await megallohoz(page, 'honlap')
    const y2 = await gorgetes(page)
    await huzas(page, 200, 300, 250)
    expect(await gorgetes(page), 'a swipe on the world window moves the page').toBeGreaterThan(y2 + 150)
  })

  test('F2: when the world gives up the flow flag goes with it: the plain page and the poster come back', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vf-folyam'))
    await page.evaluate(() => window.__vilagFooldal!.vilag()!.bezar('letra'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
    await expect(html(page)).not.toHaveClass(osztaly('vf-folyam'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-var'))
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
    // the plain page's own sections are back, laid out as they always were
    const pos = await page.evaluate(() => getComputedStyle(document.querySelector('.vf-panel')!).position)
    expect(pos).not.toBe('sticky')
  })
})

test.describe('a tablet (820 x 1180, touch): the card keeps to the left of the chapter rail', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true })

  test('F3: the flow layout on a tablet', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vf-folyam'))
    for (const id of ['bemutatok', 'bizonyitek', 'kapcsolat']) {
      await megallohoz(page, id)
      const g = await page.evaluate((i) => {
        const kartya = document.querySelector<HTMLElement>(`[data-vilag-megallo="${i}"] .vf-panel, #${i} > .in`)!.getBoundingClientRect()
        const sin = document.querySelector('.vsav-fejezetek')!.getBoundingClientRect()
        return { jobb: kartya.right, bal: kartya.left, sin: sin.left, w: innerWidth }
      }, id)
      expect(g.jobb, `${id}: the card ends before the rail`).toBeLessThanOrEqual(g.sin - 4)
      expect(g.bal, `${id}: the card has its margin`).toBeGreaterThanOrEqual(16)
    }
    await megallohoz(page, 'bemutatok')
    const y = await gorgetes(page)
    await huzas(page, 300, 900, 500)
    expect(await gorgetes(page), 'a swipe on the card moves the page').toBeGreaterThan(y + 300)
  })
})

test.describe('a desktop (mouse): the pinned label layer is unchanged', () => {
  test('F4: no flow flag, the label layer is there', async ({ page }) => {
    await page.addInitScript(() => {
      window.__vilagProba = { szoftveres: true }
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).not.toHaveClass(osztaly('vf-folyam'))
    await expect(html(page)).toHaveClass(osztaly('vf-cimkek'))
  })
})

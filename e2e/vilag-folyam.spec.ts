import { expect, test, type Page } from '@playwright/test'
import type { Proba } from '../src/vilag/tipusok'
import { jelfutasElrendezes } from '../src/vilag/jelfutas'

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

  test('F6: the Menetrend stop on a phone: the picture\'s five nodes carry their numbers (no label, no markers), the card numbers the same steps and shows the exit', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vf-folyam'))
    // no marker layer on a touch screen; the numbers layer is hidden away from the stop
    await expect(page.locator('.vf-jelolok')).toHaveCount(0)
    await megallohoz(page, 'bizalom')
    await nyugszik(page)
    await expect(page.locator('.vf-sorszamok')).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('.vf-sorszamok')).toHaveAttribute('aria-hidden', 'true')
    expect(await page.locator('.vf-sorszamok').evaluate((e) => getComputedStyle(e).pointerEvents), 'a touch goes through to the picture').toBe('none')
    await expect(page.locator('.vf-sorszam')).toHaveCount(5)
    expect(await page.locator('.vf-sorszam').allTextContents()).toEqual(['1', '2', '3', '4', '5'])
    await expect(page.locator('.vf-sorszam[data-fokusz]')).toHaveCount(1)
    // each number stands on its node (the world's anchor for the part), left to right, in the window above the card
    const reszek = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'bizalom')!.reszek!.filter((r) => r.id.startsWith('lepes-')))
    const jelek = await page.locator('.vf-sorszam').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width } }))
    const keret = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret!)
    expect(jelek.map((j) => j.x)).toEqual([...jelek.map((j) => j.x)].sort((a, b) => a - b))
    for (const [i, j] of jelek.entries()) {
      expect(Math.abs(j.x - reszek[i]!.horgony!.x), `number ${i + 1} is on its node`).toBeLessThan(3)
      expect(Math.abs(j.y - reszek[i]!.horgony!.y)).toBeLessThan(3)
      expect(j.y, 'in the window above the card').toBeGreaterThanOrEqual(keret.y0)
      expect(j.y).toBeLessThanOrEqual(keret.y1)
      expect(j.w, 'a circle big enough to read').toBeGreaterThanOrEqual(22)
    }
    // the card: the same five steps numbered in circles, then the exit's two ways (the way out's note is not drawn twice), then the two lists
    const kartya = await page.evaluate(() => {
      const k = document.querySelector('[data-vilag-megallo="bizalom"]')!
      const lepesek = [...k.querySelectorAll('.vf-lepesek > li')].map((li) => getComputedStyle(li, '::before').content)
      const kijarat = [...k.querySelectorAll('.vf-kijarat > li')].map((li) => ({ stilus: getComputedStyle(li).borderTopStyle, szoveg: li.querySelector('strong')?.textContent, jegyzet: getComputedStyle(li.querySelector('.vf-jegyzet') ?? li).display }))
      const mondat = k.querySelector('.vf-jegyzet')!.textContent!
      return { lepesek, kijarat, mondatDarab: (k.textContent!.match(new RegExp(mondat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length, latszik: (k as HTMLElement).innerText.split(mondat).length - 1 }
    })
    expect(kartya.lepesek, 'five steps, each numbered by the list\'s counter (a counter is not resolved in a computed style)').toEqual(Array(5).fill('counter(vf-lepes)'))
    expect(kartya.kijarat.map((x) => x.stilus)).toEqual(['solid', 'dashed'])
    expect(kartya.kijarat[1]!.jegyzet, 'the way out\'s note is hidden in the card').toBe('none')
    expect(kartya.latszik, 'the approved sentence is read once on the card').toBe(1)
    // away from the stop the numbers are gone
    await megallohoz(page, 'kapcsolat')
    await nyugszik(page)
    await expect(page.locator('.vf-sorszam')).toHaveCount(0)
  })

  // The 2026-12-09 visual review: as the Menetrend card scrolled up over the picture the five numbers stayed on top of it and printed on its heading ("Öt lépés a levéltől a döntésig.") and, at 320 px, on its
  // text, for about a third of a swipe. The numbers are part of the picture: the card passes over them as it passes over the world.
  test('F7: the Menetrend numbers stay in the picture: over the window they show, and the card covers them as it scrolls up over the picture', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    await megallohoz(page, 'bizalom')
    await nyugszik(page)
    await expect(page.locator('.vf-sorszam')).toHaveCount(5, { timeout: 30_000 })
    // at the stop the numbers stand in the window, over the world: the filled one (the focus) paints its own colour where it stands
    await page.waitForTimeout(400)
    const fokusz = await page.locator('.vf-sorszam[data-fokusz]').evaluate((e) => {
      const b = e.getBoundingClientRect()
      return { x: Math.round(b.x + b.width / 2 - 7), y: Math.round(b.y + b.height / 2), szin: getComputedStyle(e).backgroundColor }
    })
    const kep = await page.screenshot({ clip: { x: fokusz.x, y: fokusz.y, width: 1, height: 1 } })
    const rgb = await page.evaluate(async (b64) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = 1
      const cx = c.getContext('2d')!
      cx.drawImage(img, 0, 0)
      return [...cx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
    }, kep.toString('base64'))
    const elvart = fokusz.szin.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number)
    for (const [i, c] of rgb.entries()) expect(Math.abs(c - elvart[i]!), `the focus number shows over the picture (${rgb} vs ${fokusz.szin})`).toBeLessThanOrEqual(6)
    // Hit testing follows the paint order: for this check only the numbers take the hit (the layer lets every touch through to the picture). Wherever a number's centre is inside the card's box,
    // the card must be what is on top there.
    await page.addStyleTag({ content: '.vf-sorszamok, .vf-sorszam { pointer-events: auto !important; }' })
    // The five nodes stand on one level; the card's top passes that level some 200 px of scroll past the stop, a little before the route leaves the stop and the numbers go. Scroll it 24 and 64 px past.
    const kezdet = await gorgetes(page)
    const szint = await page.evaluate(() => {
      const k = document.querySelector('[data-vilag-megallo="bizalom"] .vf-panel')!.getBoundingClientRect()
      const ys = [...document.querySelectorAll('.vf-sorszam')].map((e) => { const b = e.getBoundingClientRect(); return b.y + b.height / 2 })
      return { kartya: k.top, szam: Math.max(...ys) }
    })
    expect(szint.kartya, 'at the stop the card starts under the numbers').toBeGreaterThan(szint.szam + 12)
    let fedett = 0
    for (const tul of [24, 64]) {
      const d = Math.round(szint.kartya - szint.szam + tul)
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), kezdet + d)
      await nyugszik(page)
      await page.waitForTimeout(300)
      const szamok = await page.evaluate(() => {
        const k = document.querySelector('[data-vilag-megallo="bizalom"] .vf-panel')!.getBoundingClientRect()
        return [...document.querySelectorAll<HTMLElement>('.vf-sorszam')].map((e) => {
          const b = e.getBoundingClientRect()
          const x = b.x + b.width / 2
          const y = b.y + b.height / 2
          const cel = document.elementFromPoint(x, y)
          return { szam: e.textContent, alatta: y > k.top + 2 && y < k.bottom && x > k.left && x < k.right, szamFent: !!cel?.closest('.vf-sorszamok'), kartyaFent: !!cel?.closest('.vf-panel') }
        })
      })
      for (const s of szamok) {
        if (!s.alatta) continue
        fedett++
        expect(s.szamFent, `scrolled ${d} px past the stop: number ${s.szam} is under the card, not on it`).toBe(false)
        expect(s.kartyaFent, `scrolled ${d} px past the stop: the card is on top where number ${s.szam} stands`).toBe(true)
      }
    }
    expect(fedett, 'the card did scroll over some of the numbers (else the check above proved nothing)').toBeGreaterThan(0)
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

test.describe('small and short phones, held upright (touch): nothing hangs off the screen, the opening text clears the picture', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  // A real phone is often 360 px wide and, with its browser bars, 640 to 700 px high; an old small one is 320. The top row (name, plain-page key, menu key) hung off the screen at 320 px and touched its edge at 360 px;
  // and on a short screen the opening's kicker and headline lay over the world's first picture (which stands in the top third) and could not be read.
  test('F5: the top row fits, the opening text starts under the picture, no sideways overflow', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    for (const [w, h] of [
      [320, 568],
      [360, 640],
      [360, 740],
      [390, 664],
      [430, 932],
    ] as const) {
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForTimeout(600)
      const g = await page.evaluate(() => {
        const r = (s: string) => document.querySelector<HTMLElement>(s)!.getBoundingClientRect()
        return { menu: r('.vsav-menu-gomb').right, marka: r('.vsav-marka').left, kick: r('#nyitas .kick').top, h1: r('#nyitas .h1').bottom, acts: r('#nyitas .acts').top, sw: document.documentElement.scrollWidth, iw: innerWidth }
      })
      expect(g.iw, `${w}x${h}: the viewport is the size asked for`).toBe(w)
      expect(g.sw, `${w}x${h}: no sideways overflow`).toBeLessThanOrEqual(w)
      expect(g.menu, `${w}x${h}: the menu key keeps a margin to the screen's edge`).toBeLessThanOrEqual(w - 8)
      expect(g.marka, `${w}x${h}: the name keeps a margin to the screen's left edge`).toBeGreaterThanOrEqual(8)
      // the world's first picture ends about 35 % down the screen and its loose specks a little further (in the light themes the kicker stood in them at 36 %): the opening text starts under 38 % (+ 8 px)
      expect(g.kick, `${w}x${h}: the kicker starts under the picture`).toBeGreaterThanOrEqual(Math.floor(h * 0.38) + 8 - 2)
      // the key button is on the first screen on the common sizes (it may reach the fold on the smallest)
      if (h >= 640) expect(g.acts, `${w}x${h}: the key button starts on the first screen`).toBeLessThan(h - 16)
    }
  })
})

// The 2026-12-09 phone review: here the opening's words do not fade as the page moves (they scroll away in the flow), and from the first swipe the camera is on its way to the next stop, whose drawing passed
// right behind the headline and the lead (at 320 x 568, 40 % of the lead's pixels under 4.5:1). A veil of the page's paper comes up behind the block once the page has moved, and goes at the top: at rest the
// first picture stands behind the words as before. The pixel contrast is measured in the PR; here the veil's own state.
test.describe('the opening on a small phone while the page moves (touch)', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })

  test('F8: a paper veil stands behind the opening once the page has moved, and not at rest', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/')
    await vilagNyitva(page)
    const fatyol = () =>
      page.evaluate(() => {
        const c = getComputedStyle(document.querySelector('#nyitas > .in')!, '::before')
        return { tartalom: c.content, atlatszo: Number(c.opacity), z: c.zIndex, hatter: c.backgroundColor, y: Math.round(scrollY) }
      })
    const nyugalom = await fatyol()
    expect(nyugalom.tartalom).toBe('""')
    expect(nyugalom.z, 'behind the words, in the opening\'s own layer').toBe('-1')
    expect(nyugalom.atlatszo, 'at rest the first picture stands behind the words, as approved').toBe(0)
    expect(nyugalom.hatter, 'the scrim\'s own paper, 86 %').toMatch(/(\/ 0\.86\)|, 0\.86\))$/)
    await huzas(page, 160, 450, 312)
    await expect.poll(async () => (await fatyol()).atlatszo, { message: 'after a swipe the veil is up' }).toBe(1)
    expect((await fatyol()).y).toBeGreaterThan(24)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect.poll(async () => (await fatyol()).atlatszo, { message: 'back at the top it is gone' }).toBe(0)
  })
})

// The same review: a tablet on its side (the touch layout) kept the opening on the section's bottom, so the English kicker stood in the signal's specks (1024 x 768: 11 % of its pixels under 4.5:1). It now keeps
// the picture's room as the pointer layout does (e2e/vilag-jelfutas.spec.ts J8); a phone on its side keeps its own layout.
test.describe('a tablet on its side (1024 x 768, touch): the opening keeps the picture\'s room', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })

  test('F9: the kicker starts under the dust, the headline keeps two lines, the key buttons end on the first screen; a phone on its side is unchanged', async ({ page }) => {
    await eszkoz(page)
    await page.goto('/en/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vf-folyam'))
    for (const [w, h] of [
      [1024, 768],
      [1180, 820],
    ] as const) {
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForTimeout(600)
      const g = await page.evaluate(() => {
        const r = (s: string) => document.querySelector<HTMLElement>(s)!.getBoundingClientRect()
        const h1 = document.querySelector<HTMLElement>('#nyitas .h1')!
        return { kick: r('#nyitas .kick').top, h1: h1.getBoundingClientRect().height, sor: parseFloat(getComputedStyle(h1).lineHeight), acts: r('#nyitas .acts').bottom, ih: innerHeight, iw: document.documentElement.clientWidth }
      })
      const e = jelfutasElrendezes(g.iw / g.ih)
      expect(g.kick, `${w}x${h}: the kicker starts under the picture's dust`).toBeGreaterThanOrEqual((e.yAlap + e.amp + 0.02) * h - 1)
      expect(Math.round(g.h1 / g.sor), `${w}x${h}: the English headline has two lines`).toBe(2)
      expect(g.acts, `${w}x${h}: the key buttons end on the first screen`).toBeLessThanOrEqual(h)
    }
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(600)
    expect(await page.locator('#nyitas').evaluate((e) => getComputedStyle(e).paddingTop), 'a phone on its side keeps its own opening').toBe('16px')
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

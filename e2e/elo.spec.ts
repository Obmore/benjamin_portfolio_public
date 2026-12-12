import { expect, test, type Page } from '@playwright/test'

// The plain home page is alive (2026-12-05): the first screen plays its four pairs by itself once, a lit reading head stands on the lane at a phone's width, and the stops' content fades up as it
// arrives (src/site/fooldal/elo.css, nyito.ts `armAuto`, main.ts `eloKer`). It is for a visitor who allows motion and is on the plain page; an automated browser gets none of it unless a test opts
// in with window.__eloProba, so every other spec keeps the page it always measured.
// The touch test uses real touch events (CDP Input.dispatchTouchEvent): the world on phones (#36) passed a check that only called scrollTo and fell apart under a finger, so a finger is what proves
// that nothing here takes a swipe.

declare global {
  interface Window {
    __eloProba?: { kezdet?: number; kozt?: number }
    __parNaplo?: { par: string | null; live: string | null }[]
  }
}

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function opt(page: Page, proba: { kezdet?: number; kozt?: number } | null): Promise<void> {
  if (proba) await page.addInitScript((p) => { window.__eloProba = p }, proba)
}

/**
 * Logs every change of the opening's pair (`data-par`) and of the readout's `aria-live` from the first parse on, in the page itself. The first pair stands for only AUTO.first ms (the test's `kezdet`)
 * once the self-play is armed, and an assertion polls at its own pace (100 ms, then 250, 500, 1000), so a test that reads the pair "right after" the load class is a race with the runner's speed: the
 * log is what a slow runner cannot miss.
 */
async function parNaplo(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const naplo: { par: string | null; live: string | null }[] = []
    window.__parNaplo = naplo
    const kovet = () => {
      const par = document.querySelector('.opening')?.getAttribute('data-par') ?? null
      const live = document.querySelector('.readout')?.getAttribute('aria-live') ?? null
      const utolso = naplo.at(-1)
      if (par !== null && (!utolso || utolso.par !== par || utolso.live !== live)) naplo.push({ par, live })
    }
    new MutationObserver(kovet).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-par', 'aria-live'] })
  })
}

const par = (page: Page) => page.locator('.opening').getAttribute('data-par')
const readoutLive = (page: Page) => page.locator('.readout').getAttribute('aria-live')
/** The animations that run on a scroll or view timeline (not on the document clock). */
const gorgetesAnimaciok = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.timeline && a.timeline.constructor.name !== 'DocumentTimeline').length)

test.describe('a phone (390 x 844, touch) that allows motion', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('E1: the first screen plays its pairs once, returns to Honlap and stays; the readout is silent meanwhile', async ({ page }) => {
    await opt(page, { kezdet: 300, kozt: 500 })
    await parNaplo(page)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('elo-var'))
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    await expect.poll(() => par(page), { timeout: 20_000, intervals: [100] }).toBe('gepadat')
    await expect.poll(() => par(page), { timeout: 10_000, intervals: [100] }).toBe('honlap')
    await expect.poll(() => readoutLive(page), { timeout: 10_000 }).toBe('polite')
    // what the page showed, from the log: each pair once, in the keys' order, then Honlap again, the readout silent until the play has stopped
    const naplo = await page.evaluate(() => window.__parNaplo ?? [])
    const lathatott = naplo.map((n) => n.par).filter((p, i, a) => p !== a[i - 1])
    expect(lathatott, 'each pair once, then back to Honlap').toEqual(['honlap', 'rendeles', 'gepkonyv', 'gepadat', 'honlap'])
    const vege = naplo.findLastIndex((n) => n.par === 'honlap' && n.live === 'polite')
    const jatek = naplo.slice(naplo.findIndex((n) => n.par === 'rendeles'), vege)
    expect(jatek.length).toBeGreaterThanOrEqual(2)
    expect(jatek.every((n) => n.live === 'off'), 'the readout is silent while the pairs play').toBe(true)
    await page.waitForTimeout(1500)
    expect(await par(page), 'it ends on Honlap and stays').toBe('honlap')
  })

  test('E2: the first touch ends the self-play for good', async ({ page }) => {
    await opt(page, { kezdet: 300, kozt: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    await expect.poll(() => par(page), { timeout: 10_000 }).toBe('rendeles')
    await page.touchscreen.tap(200, 120)
    await page.waitForTimeout(2500)
    expect(await par(page), 'no further change after the touch').toBe('rendeles')
    expect(await readoutLive(page)).toBe('polite')
  })

  test('E3: the reading head stands on the lane and the content has view-timeline reveals; a real swipe still scrolls the page', async ({ page }) => {
    await opt(page, { kezdet: 60_000, kozt: 60_000 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('elo-var'))
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    const fej = await page.evaluate(() => {
      const cs = getComputedStyle(document.body, '::after')
      return { position: cs.position, left: parseFloat(cs.left), w: parseFloat(cs.width), pe: cs.pointerEvents }
    })
    expect(fej.position).toBe('fixed')
    expect(fej.pe, 'the head takes no touch').toBe('none')
    expect(fej.left + fej.w / 2, 'centred on the lane (24 px at a phone)').toBeCloseTo(24, 0)
    expect(await gorgetesAnimaciok(page), 'the scroll-linked reveals and the head\'s pulse run on the scroll').toBeGreaterThan(5)

    const cdp = await page.context().newCDPSession(page)
    let y = await page.evaluate(() => Math.round(scrollY))
    for (let i = 0; i < 4; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700, id: 1 }] })
      for (let s = 1; s <= 14; s++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 700 - (400 * s) / 14, id: 1 }] })
        await page.waitForTimeout(16)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(900)
      const y1 = await page.evaluate(() => Math.round(scrollY))
      expect(y1, `swipe ${i + 1} moves the page`).toBeGreaterThan(y + 250)
      y = y1
    }
  })

  test('E4: reduced motion gets none of it', async ({ page }) => {
    await opt(page, { kezdet: 300, kozt: 500 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    await expect(html(page)).not.toHaveClass(osztaly('elo-var'))
    await page.waitForTimeout(2500)
    expect(await par(page)).toBe('honlap')
    expect(await readoutLive(page)).toBe('polite')
    expect(await gorgetesAnimaciok(page)).toBe(0)
    expect(await page.evaluate(() => getComputedStyle(document.body, '::after').content)).toBe('none')
  })

  test('E5: an automated browser that did not opt in gets the page as it was', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    await expect(html(page)).not.toHaveClass(osztaly('elo-var'))
    await page.waitForTimeout(3500)
    expect(await par(page)).toBe('honlap')
    expect(await gorgetesAnimaciok(page)).toBe(0)
  })
})

test.describe('a desktop width on the plain page', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('E6: the reveals run, the reading head is a phone-width thing only', async ({ page }) => {
    await opt(page, { kezdet: 60_000, kozt: 60_000 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('elo-var'))
    await expect(html(page)).toHaveClass(osztaly('jel-vege'), { timeout: 30_000 })
    expect(await page.evaluate(() => getComputedStyle(document.body, '::after').content)).toBe('none')
    expect(await gorgetesAnimaciok(page)).toBeGreaterThan(5)
  })
})

import { expect, test, type Page } from '@playwright/test'
import type { Proba } from '../src/vilag/tipusok'

// The world on touch devices (2026-12-05): a phone or a tablet that allows motion and is not weak gets the 3D world on its light tier, behind the same gate and quality ladder as a desktop;
// a weak touch device (under 4 GB of memory or under 4 cores, where the browser says so) and a visitor who asked for less motion keep the poster; a world that gives up on a phone leaves
// the poster page behind (src/site/main.ts posztertKer). The poster itself is e2e/poszter.spec.ts, the desktop side e2e/vilag-poszter.spec.ts.
// Chromium on SwiftShader: the world is admitted via `window.__vilagProba = { szoftveres: true }`; the runner's own core count is replaced, because the weak-device rule reads it.
// What this proves: the wiring (who gets what, the light tier, the native touch scroll, the way back). What it cannot prove: a phone's GPU frame times, thermals, Safari.
test.describe.configure({ timeout: 240_000 })

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

declare global {
  interface Window {
    __vilagProba?: Proba
  }
}

/** The device the page sees: the memory and the cores a browser would report (undefined = not reported), the software renderer admitted. */
async function eszkoz(page: Page, e: { memoria?: number | null; magok?: number | null }): Promise<void> {
  await page.addInitScript(({ memoria, magok }) => {
    window.__vilagProba = { szoftveres: true }
    const allit = (nev: string, ertek: number | null | undefined) => {
      if (ertek === undefined) return
      Object.defineProperty(Navigator.prototype, nev, { configurable: true, get: () => (ertek === null ? undefined : ertek) })
    }
    allit('deviceMemory', memoria)
    allit('hardwareConcurrency', magok)
  }, { memoria: e.memoria, magok: e.magok })
}

/** Counts the requests for the world's file. */
function vilagKeresek(page: Page): { db: number } {
  const szamlalo = { db: 0 }
  page.on('request', (r) => {
    if (/\/vilag\/vilag-[^/]+\.js/.test(r.url())) szamlalo.db++
  })
  return szamlalo
}

async function vilagNyitva(page: Page): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis), { timeout: 120_000 }).toBe('nyitva')
}

test.describe('a phone (390 x 844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('P1: a phone that is not weak gets the world on the light tier, scrolls it natively, and the poster is back when the world gives up', async ({ page }) => {
    await eszkoz(page, { memoria: 8, magok: 8 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'touch emulation reports no fine hovering pointer').toBe(false)
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vilag-var'))
    await expect(html(page)).not.toHaveClass(osztaly('poszter-var'))
    await expect(page.locator('.poszter')).toBeHidden()

    const a = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot())
    expect(a.szint, 'a touch device starts on the light tier').toBe('konnyu')
    expect(a.db, 'the light tier draws 30,000 particles').toBeLessThanOrEqual(30_000)
    expect(a.retegek.tukor, 'no mirror on a phone').toBe(false)

    // the world's box does not follow the browser's toolbars: as tall as the largest viewport (here, with no toolbars, the viewport itself)
    const kocka = await page.evaluate(() => ({ h: document.querySelector('.vilag')!.getBoundingClientRect().height, ih: innerHeight }))
    expect(Math.abs(kocka.h - kocka.ih)).toBeLessThanOrEqual(1)
    // (the computed `bottom` of a fixed box resolves to 0 here whichever rule sized it, so the rule itself is looked up in the stylesheets)
    const lvhSzabaly = await page.evaluate(() => {
      const keres = (list: CSSRuleList): boolean =>
        Array.from(list).some((r) => {
          if (r instanceof CSSStyleRule) return r.selectorText.includes('.vilag[data-hatter]') && r.style.height.includes('100lvh')
          return 'cssRules' in r ? keres((r as CSSGroupingRule).cssRules) : false
        })
      return Array.from(document.styleSheets).some((sh) => {
        try {
          return keres(sh.cssRules)
        } catch {
          return false
        }
      })
    })
    expect(lvhSzabaly, 'the background box is sized by 100lvh, not by the sliding toolbars').toBe(true)

    // the page's own scroll moves the camera (no handler takes it over)
    const p0 = a.p
    await page.evaluate(() => window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.3)))
    await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().p), { timeout: 20_000 }).toBeGreaterThan(p0 + 0.05)

    // the quality ladder ran out: the plain page, with the poster a phone gets
    await page.evaluate(() => window.__vilagFooldal!.vilag()!.bezar('letra'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
    await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.locator('.poszter .pz-svg')).toBeVisible()
    await expect(page.locator('h1')).toBeVisible()
  })

  test('P2: a weak phone (2 GB of memory) keeps the poster and never asks for the world', async ({ page }) => {
    const keres = vilagKeresek(page)
    await eszkoz(page, { memoria: 2, magok: 8 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-var'))
    await expect(page.locator('.poszter .pz-svg')).toBeVisible()
    await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
    await page.waitForTimeout(1000)
    expect(keres.db, 'the world file is not requested').toBe(0)
  })

  test('P3: a phone with fewer than 4 cores keeps the poster; a browser that reports no memory and enough cores (an iPhone) is admitted', async ({ page }) => {
    const keres = vilagKeresek(page)
    await eszkoz(page, { memoria: null, magok: 3 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-var'))
    await page.waitForTimeout(500)
    expect(keres.db).toBe(0)

    const masik = await page.context().newPage()
    await masik.addInitScript(() => {
      window.__vilagProba = { szoftveres: true }
      Object.defineProperty(Navigator.prototype, 'deviceMemory', { configurable: true, get: () => undefined })
      Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { configurable: true, get: () => 6 })
    })
    await masik.emulateMedia({ reducedMotion: 'no-preference' })
    await masik.goto('/')
    await expect(html(masik)).toHaveClass(osztaly('vilag-var'))
    await expect(html(masik)).not.toHaveClass(osztaly('poszter-var'))
  })

  test('P4: a phone that asks for reduced motion keeps the poster and never asks for the world', async ({ page }) => {
    const keres = vilagKeresek(page)
    await eszkoz(page, { memoria: 8, magok: 8 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
    await expect(html(page)).not.toHaveClass(osztaly('vilag-var'))
    await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
    await page.waitForTimeout(1000)
    expect(keres.db).toBe(0)
  })
})

test.describe('a tablet (820 x 1180, touch)', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true })

  test('T1: a tablet also starts on the light tier, and the "Sima nézet" key leaves the poster page', async ({ page }) => {
    await eszkoz(page, { memoria: 8, magok: 8 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await vilagNyitva(page)
    await expect(html(page)).toHaveClass(osztaly('vilag-var'))
    const a = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot())
    expect(a.szint, 'wider than a phone, but a touch device: light').toBe('konnyu')
    expect(a.retegek.tukor).toBe(false)

    await page.evaluate(() => window.__vilagFooldal!.simaNezet())
    await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
    await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
    await expect(html(page)).toHaveClass(osztaly('poszter-var'))
  })
})

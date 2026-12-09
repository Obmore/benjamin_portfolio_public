import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { vilagKerelmek } from './support/vilag-fooldal'

// The poster (src/site/fooldal/Poszter.tsx, poszter.css): the Jelfutás picture as a still, for the visitors the 3D world is not for: a phone or a tablet (the main pointer is not a fine hovering
// one) and a visitor who asked for less motion. The first screen is static HTML (the H1, the subline, the action) and stays the first paint; the world's files are never asked for.
// Automated browsers get the plain page unless a test opts in (window.__vilagProba, as for the world), so the opt-in is made here. The world's side of the contract (the poster is hidden where the
// world runs, the page has no sound, the scroll is the browser's) is e2e/vilag-poszter.spec.ts.
test.describe.configure({ timeout: 60_000 })

const html = (page: Page) => page.locator('html')

async function nyit(page: Page, { szinek = 'light' as 'light' | 'dark', mozgas = 'no-preference' as 'reduce' | 'no-preference' } = {}): Promise<string[]> {
  const vilagKeres = vilagKerelmek(page)
  await page.addInitScript(() => {
    window.__vilagProba = {}
    const v = { lcp: [] as { t: number; tag: string }[], cls: 0 }
    ;(window as unknown as { __vit: typeof v }).__vit = v
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) v.lcp.push({ t: e.startTime, tag: (e as PerformanceEntry & { element?: Element }).element?.tagName ?? '' })
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) v.cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.emulateMedia({ reducedMotion: mozgas, colorScheme: szinek })
  await page.goto('/')
  await expect(html(page)).toHaveClass(/(^|\s)jel-kesz(\s|$)/, { timeout: 15_000 })
  return vilagKeres
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('P1: the page is in poster mode, the world is never asked for, and the 3D world classes are absent', async ({ page }) => {
    const vilagKeres = await nyit(page)
    await expect(html(page)).toHaveClass(/(^|\s)poszter-var(\s|$)/)
    await expect(html(page)).not.toHaveClass(/vilag-var|vilag-fooldal/)
    await page.waitForTimeout(1500)
    expect(vilagKeres, 'no file of the world is requested').toEqual([])
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches), 'touch emulation reports no fine hovering pointer').toBe(false)
  })

  test('P2: the first screen holds the poster, the H1, the subline and the action, all static HTML', async ({ page }) => {
    await nyit(page)
    const g = await page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect()
      const p = document.querySelector('.poszter')!
      return {
        vh: innerHeight,
        poszter: r('.poszter .pz-in'),
        h1: r('#nyitas .h1'),
        sub: r('#nyitas .sub'),
        akcio: r('#nyitas .acts-gomb'),
        rejtett: p.getAttribute('aria-hidden'),
        kep: p.querySelectorAll('img, canvas, video').length,
        jelSzoveg: document.querySelector('#nyitas .h1')?.textContent?.trim(),
      }
    })
    expect(g.rejtett, 'the poster is decorative').toBe('true')
    expect(g.kep, 'the poster is markup, not an image, canvas or video').toBe(0)
    expect(g.poszter.width, 'the picture runs edge to edge on a phone').toBeGreaterThanOrEqual(388)
    expect(g.poszter.height).toBeGreaterThan(100)
    for (const [nev, b] of Object.entries({ h1: g.h1, sub: g.sub, akcio: g.akcio })) expect(b.bottom, `${nev} is on the first screen`).toBeLessThanOrEqual(g.vh)
    expect(g.poszter.bottom, 'the picture is above the text').toBeLessThanOrEqual(g.h1.top)
    expect(g.akcio.height, 'the action is a touch target').toBeGreaterThanOrEqual(44)
    expect(g.jelSzoveg).toBeTruthy()
  })

  test('P3: the first paint is not the poster or any 3D: the largest paint is a section background or text, never an image, canvas or SVG; the layout does not shift', async ({ page }) => {
    await nyit(page)
    await page.waitForTimeout(1500)
    const v = await page.evaluate(() => (window as unknown as { __vit: { lcp: { t: number; tag: string }[]; cls: number } }).__vit)
    expect(v.lcp.length).toBeGreaterThan(0)
    const utolso = v.lcp[v.lcp.length - 1]!
    expect(['IMG', 'CANVAS', 'VIDEO', 'svg', 'SVG'], `the LCP element is ${utolso.tag}`).not.toContain(utolso.tag)
    expect(utolso.t, 'an unthrottled run: far inside the 2.5 s target').toBeLessThan(2500)
    expect(v.cls, 'layout shift stays inside the 0.1 target').toBeLessThanOrEqual(0.1)
  })

  test('P4: the poster follows the page\'s tokens: the line is the ink, the dust the signal colours, and a changed token repaints it', async ({ page }) => {
    await nyit(page)
    const olvas = () =>
      page.evaluate(() => {
        const szin = (v: string) => {
          const e = document.createElement('i')
          e.style.color = `var(${v})`
          document.querySelector('#nyitas')!.append(e) // the token scope the poster is painted in (a section may carry its own set)
          const c = getComputedStyle(e).color
          e.remove()
          return c
        }
        const s = (k: string) => getComputedStyle(document.querySelector(k)!).stroke
        return {
          vonal: s('.pz-vonal'),
          tinta: szin('--tinta'),
          nyers: s('.pz-n1'),
          jel: szin('--jel'),
          tiszta: s('.pz-t'),
          forro: szin('--jel-forro'),
        }
      })
    const a = await olvas()
    expect(a.vonal).toBe(a.tinta)
    expect(a.nyers).toBe(a.jel)
    expect(a.tiszta).toBe(a.forro)
    await page.evaluate(() => document.querySelector<HTMLElement>('#nyitas')!.style.setProperty('--jel', 'rgb(1, 150, 80)')) // the sections carry their own token scope (data-tema)
    // the sections ease their colour tokens (keret.css --td), so the new value arrives within a moment
    await expect.poll(async () => (await olvas()).nyers, { message: 'a palette that changes --jel repaints the dust' }).toBe('rgb(1, 150, 80)')
  })

  for (const szinek of ['light', 'dark'] as const) {
    test(`P5 (${szinek}): the page in poster mode passes the full axe pass, and the poster adds no landmark, no tab stop and no text to read`, async ({ page }) => {
      await nyit(page, { szinek })
      const eredmeny = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(eredmeny.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
      const poszter = await page.evaluate(() => {
        const p = document.querySelector('.poszter')!
        return { fokusz: p.querySelectorAll('a, button, input, select, textarea, [tabindex]').length, rejtett: p.getAttribute('aria-hidden'), foldrajz: p.querySelectorAll('title, desc').length }
      })
      expect(poszter).toEqual({ fokusz: 0, rejtett: 'true', foldrajz: 0 })
    })
  }
})

test.describe('with reduced motion on a desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('P6: the poster stands in for the picture; the world is not asked for; nothing on the poster moves', async ({ page }) => {
    const vilagKeres = await nyit(page, { mozgas: 'reduce' })
    await expect(html(page)).toHaveClass(/(^|\s)poszter-var(\s|$)/)
    await page.waitForTimeout(1500)
    expect(vilagKeres).toEqual([])
    await expect(page.locator('.poszter .pz-svg')).toBeVisible()
    const mozog = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.('.poszter')).length)
    expect(mozog, 'no animation or transition on the poster').toBe(0)
    const akcio = await page.locator('#nyitas .acts-gomb').boundingBox()
    expect(akcio!.y + akcio!.height, 'the action is still on the first screen of a laptop').toBeLessThanOrEqual(900)
  })
})

test.describe('a desktop with motion and a fine pointer, in the plain page (automation without the opt-in)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('P7: no poster: the plain page keeps its own first screen, and no poster element is shown', async ({ page }) => {
    await page.goto('/')
    await expect(html(page)).toHaveClass(/(^|\s)jel-kesz(\s|$)/, { timeout: 15_000 })
    await expect(html(page)).not.toHaveClass(/poszter-var/)
    await expect(page.locator('.poszter')).toBeHidden()
  })
})

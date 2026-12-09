import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// "B Rugó" (owner pick 2026-12-08): the glass on the world's cards and the springs of its transitions. What is tested is what the code decides, in computed styles and in the page's own records, never in
// pixels or in frame times (SwiftShader proves neither): the label is glass (a blur, a 20 px radius, a translucent fill) and goes solid where the visitor asks for contrast; the label that leaves is a
// copy that is inert, hidden from assistive technology, without ids, and gone after its exit; the label that arrives runs the spring; the theme turns as a circle from the Téma key and leaves nothing
// behind. One world load per test, Chromium on SwiftShader, the world admitted through the CI hook.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]:not([data-szellem])'

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

async function megalloba(page: Page, id: keyof typeof MEGALLO_P): Promise<void> {
  await page.evaluate((i) => window.__vilagFooldal!.ugrik(i), id)
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P[id]),
      { timeout: 60_000 },
    )
    .toBe(true)
}

/** The label's paint, as computed. `alfa` is the fill's alpha (the computed colour is rgba() or color(srgb … / a)). */
const festes = (page: Page) =>
  page.locator(CIMKE).evaluate((e) => {
    const s = getComputedStyle(e)
    const m = /\/\s*([\d.]+)\s*\)|rgba\([^)]*,\s*([\d.]+)\)/.exec(s.backgroundColor)
    return { szuro: s.backdropFilter || '', sugar: s.borderTopLeftRadius, alfa: m ? Number(m[1] ?? m[2]) : 1 }
  })

test('the docked label is glass, and solid where the visitor asks for contrast', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-dokk', '')
  const uveg = await festes(page)
  expect(uveg.szuro).toContain('blur(26px)')
  expect(uveg.sugar).toBe('20px')
  expect(uveg.szuro, 'the glass shifts the tone of what it blurs (uveg-kontraszt.test.mjs holds the contrast for it)').toMatch(/brightness\((0\.72|1\.06)\)/)
  expect(uveg.alfa, 'a translucent fill').toBeLessThan(0.8)
  expect(uveg.alfa, 'but one the text can stand on').toBeGreaterThan(0.5)
  const tag = await page.evaluate(() => {
    const t = document.querySelector('.vf-jelolo-cimke')
    return t ? getComputedStyle(t).backdropFilter : 'nincs'
  })
  if (tag !== 'nincs') expect(tag).toContain('blur(18px)')

  await page.emulateMedia({ reducedMotion: 'no-preference', contrast: 'more' })
  // A busy runner (the world renders in software, two workers) can hold the page's main thread for seconds: the same generous wait as the other polls of this file, not the 5 s default.
  await expect.poll(async () => (await festes(page)).szuro, { timeout: 30_000 }).toBe('none')
  expect((await festes(page)).alfa, 'the fill is the sheet itself').toBe(1)
})

test('the label that leaves is an inert copy that goes by itself; the one that arrives runs the spring', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  await page.evaluate(() => {
    const w = window as unknown as { __szellemek: { inert: boolean; rejtett: string | null; idk: number; dokk: boolean }[]; __erkezes: string[][] }
    w.__szellemek = []
    w.__erkezes = []
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n instanceof HTMLElement && n.hasAttribute('data-szellem')) {
            w.__szellemek.push({ inert: n.inert, rejtett: n.getAttribute('aria-hidden'), idk: n.querySelectorAll('[id]').length + (n.id ? 1 : 0), dokk: n.hasAttribute('data-cimke-dokk') })
          }
        }
        if (m.type === 'attributes' && m.attributeName === 'data-cimke' && m.target instanceof HTMLElement && m.target.getAttribute('data-cimke') === 'be' && !m.target.hasAttribute('data-szellem')) {
          w.__erkezes.push(m.target.getAnimations().map((a) => (a as CSSAnimation).animationName))
        }
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-cimke'] })
  })
  await megalloba(page, 'bizonyitek')
  await expect.poll(() => page.evaluate(() => (window as unknown as { __szellemek: unknown[] }).__szellemek.length), { timeout: 30_000 }).toBeGreaterThan(0)
  const adat = await page.evaluate(() => {
    const w = window as unknown as { __szellemek: { inert: boolean; rejtett: string | null; idk: number; dokk: boolean }[]; __erkezes: string[][] }
    return { szellemek: w.__szellemek, erkezes: w.__erkezes }
  })
  for (const sz of adat.szellemek) {
    expect(sz.inert, 'the copy takes no focus and no click').toBe(true)
    expect(sz.rejtett).toBe('true')
    expect(sz.idk, 'no id twice in the page').toBe(0)
    expect(sz.dokk, 'it is the docked label that left').toBe(true)
  }
  expect(adat.erkezes.flat(), 'the arriving label rises on the spring').toContain('vf-uveg-be')
  await expect(page.locator('[data-szellem]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator(CIMKE)).toHaveCount(1)
})

test('the theme turns as a circle from the Téma key and leaves nothing behind', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  const elotte = await page.evaluate(() => document.documentElement.getAttribute('data-tema'))
  const uj = elotte === 'sotet' ? 'vilagos' : 'sotet'
  await page.evaluate(() => {
    const w = window as unknown as { __kor: { be: boolean; tr: string; tx: string } }
    w.__kor = { be: false, tr: '', tx: '' }
    new MutationObserver(() => {
      const r = document.documentElement
      if (r.hasAttribute('data-tema-atmenet') && !w.__kor.be) {
        const s = getComputedStyle(r)
        w.__kor = { be: true, tr: s.getPropertyValue('--tr'), tx: s.getPropertyValue('--tx') }
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema-atmenet'] })
  })
  await page.locator('.vsav-tema').click()
  await page.locator(`.vsav .tmenu .tmenu-o:has(input[value="${uj}"])`).click()
  await expect(page.locator('html')).toHaveAttribute('data-tema', uj, { timeout: 30_000 })
  await expect(page.locator('html')).not.toHaveAttribute('data-tema-atmenet', /.*/, { timeout: 30_000 })
  const kor = await page.evaluate(() => (window as unknown as { __kor: { be: boolean; tr: string; tx: string } }).__kor)
  expect(kor.be, 'the circle was started (a browser with view transitions)').toBe(true)
  expect(parseFloat(kor.tr), 'its radius reaches the farthest corner').toBeGreaterThan(600)
  expect(parseFloat(kor.tx)).toBeGreaterThan(0)
  const rest = await page.evaluate(() => ({ stil: document.documentElement.getAttribute('style') ?? '', fut: document.documentElement.hasAttribute('data-tema-atmenet') }))
  expect(rest.stil).not.toMatch(/--(tx|ty|tr)/)
  expect(rest.fut).toBe(false)
})

import { expect, test, type Page } from '@playwright/test'

// Small touches of 2026-12-07 on the plain pages (the world's own are in e2e/vilag-apro.spec.ts): the link of a row stands as wide as its words, and the selection and the page scrollbar take the palette's tokens.
// Observed on computed styles and boxes, never on screenshots.

async function home(page: Page, viewport: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.tkey')).toBeEnabled()
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the link in a data row stands as wide as its words, on the row's baseline (${viewport.width} px)`, async ({ page }) => {
    await home(page, viewport)
    // the "ÁR" row of a card that has no price of its own holds a text link
    const sorok = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('.vf-megallok .vf-adat li > a.lnk')].map((a) => {
        const szo = document.createRange()
        szo.selectNodeContents(a)
        const t = szo.getBoundingClientRect()
        const c = a.parentElement!.querySelector('.vf-cimke-szo')!.getBoundingClientRect()
        return { szelesseg: a.getBoundingClientRect().width, szoSzelesseg: t.width, cimkeKozep: c.top + c.height / 2, szoKozep: t.top + t.height / 2 }
      }),
    )
    expect(sorok.length, 'the plain home page has a row with a text link').toBeGreaterThan(0)
    for (const s of sorok) {
      expect(s.szelesseg, 'the underline stops at the words (it ran across the whole cell, 342 px under a 129 px word)').toBeLessThanOrEqual(s.szoSzelesseg + 2)
      expect(Math.abs(s.cimkeKozep - s.szoKozep), 'the row label stands level with the words of the link').toBeLessThanOrEqual(6)
    }
  })
}

test('the selection is the signal pen at 40 % under the ink, and the page scrollbar takes the soft ink on the paper', async ({ page }) => {
  await home(page, { width: 1280, height: 900 })
  const mert = await page.evaluate(() => {
    const szin = (token: string, tulajdonsag: 'color' | 'backgroundColor'): string => {
      const e = document.createElement('i')
      e.style[tulajdonsag] = `var(--${token})`
      document.body.append(e)
      const v = getComputedStyle(e)[tulajdonsag]
      e.remove()
      return v
    }
    const h1 = document.querySelector('h1')!
    const sel = getComputedStyle(h1, '::selection')
    return {
      hatter: sel.backgroundColor,
      szoveg: sel.color,
      tinta: szin('tinta', 'color'),
      jel: szin('jel', 'backgroundColor'),
      scrollbar: getComputedStyle(document.documentElement).scrollbarColor,
      tintaHalk: szin('tinta-halk', 'color'),
      papir: szin('papir', 'backgroundColor'),
    }
  })
  expect(mert.szoveg, 'the selected text keeps the ink').toBe(mert.tinta)
  // the pen at 40 %: the same channels as --jel, alpha 0.4 (the computed form of a color-mix over transparent)
  const csatornak = (s: string): number[] => (s.match(/[\d.]+/g) ?? []).map(Number)
  const [r, g, b] = csatornak(mert.jel)
  const [sr, sg, sb, sa] = csatornak(mert.hatter)
  const eltes = (a: number, c: number): number => Math.abs(a - c)
  expect(sa, `selection background ${mert.hatter}`).toBeCloseTo(0.4, 1)
  // computed colours are 0-255 for rgb() and 0-1 for color(srgb ...)
  const skala = mert.hatter.startsWith('color(') ? 255 : 1
  expect(eltes(sr * skala, r) + eltes(sg * skala, g) + eltes(sb * skala, b), `selection background ${mert.hatter} against --jel ${mert.jel}`).toBeLessThanOrEqual(3)
  expect(mert.scrollbar).toBe(`${mert.tintaHalk} ${mert.papir}`)
})

import { test, expect } from '@playwright/test'

// The demos load without a jump (UI review 2026-12-09: adatgyujto 0.34 at 768 px, kezikonyv 0.17 at 1024 px, tudaslap 0.16 at 320 px, termekoldal-ellenorzo 0.09 at 390 px). Their pages are
// painted before the deferred app.js fills them: the footer now waits, hidden, until the page is filled (public/demos/<x>/style.css), and the owner's panel of kezikonyv is opened before the
// first paint on a wide screen. The fallback face shown before a web font arrives (kezikonyv, tudaslap) is set to that font's size on Arial and on Arial's metric clones (Liberation Sans,
// Arimo), so a machine without Arial (Linux, the CI's container) does not reflow when the font comes (CI 2026-12-10: tudaslap 0.061 at 320 px; a cloud machine with Inter hid it). Every
// layout shift of the first 3 s is summed (an emulated phone marks every shift as following input, so that flag is not read), and a failure names what moved; the bound leaves room for the
// small rest of a font swap.
const DEMOK = ['adatgyujto', 'kezikonyv', 'lapszabaszat', 'muszaki-felmeres', 'open-dental', 'termekoldal-ellenorzo', 'tudaslap']
const MERETEK = [[320, 568], [390, 844], [768, 1024], [1024, 768], [1440, 900]] as const

for (const d of DEMOK) {
  test(`${d}: no layout jump while it loads, from a phone to a wide screen`, async ({ browser }) => {
    const ugras: string[] = []
    for (const [w, h] of MERETEK) {
      const telefon = w < 1024
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: telefon, hasTouch: telefon })
      await ctx.addInitScript(() => {
        // the sum, and what moved (for the failure message: the CI's fonts differ from a cloud or desktop machine's, so a shift may show only there)
        const t = window as unknown as { __ugras: number; __mi: string[] }
        t.__ugras = 0
        t.__mi = []
        type Forras = { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as unknown as { value: number; startTime: number; sources?: Forras[] }[]) {
            t.__ugras += e.value
            if (e.value < 0.005) continue
            const nev = (n?: Node | null) => (n instanceof Element ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList[0] ? '.' + n.classList[0] : '') : n?.nodeName ?? '?')
            t.__mi.push(`${Math.round(e.startTime)} ms ${e.value.toFixed(3)}: ` + (e.sources ?? []).map((f) => `${nev(f.node)} ${Math.round(f.previousRect.y)}>${Math.round(f.currentRect.y)}`).join(', '))
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
      const page = await ctx.newPage()
      await page.goto(`/demos/${d}/`)
      await page.waitForTimeout(3000)
      const { cls, mi } = await page.evaluate(() => {
        const t = window as unknown as { __ugras: number; __mi: string[] }
        return { cls: t.__ugras, mi: t.__mi }
      })
      if (cls > 0.05) ugras.push(`${w}x${h}: ${cls.toFixed(3)} (${mi.join('; ')})`)
      await ctx.close()
    }
    expect(ugras, `${d}: summed layout shift above 0.05`).toEqual([])
  })
}

// The strip (src/site/visszasav.ts) and the demo under it stand on one left edge: the strip had a 1280 px grid of its own, 20 to 160 px off the demos' columns.
test('the return strip starts on the demo\'s own left edge', async ({ page }) => {
  const TARTALOM: Record<string, string> = { 'muszaki-felmeres': 'main > *' }
  const elter: string[] = []
  for (const w of [390, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 900 })
    for (const d of DEMOK) {
      await page.goto(`/demos/${d}/`)
      const [sav, lap] = await page.evaluate((s) => {
        const jel = document.querySelector('#ob-sav')!.shadowRoot!.querySelector('.m')!
        return [jel.getBoundingClientRect().left, document.querySelector(s)!.getBoundingClientRect().left]
      }, TARTALOM[d] ?? 'h1')
      if (Math.abs(sav - lap) > 1) elter.push(`${d} ${w}: ${sav} / ${lap}`)
    }
  }
  expect(elter).toEqual([])
})

import { test, expect } from '@playwright/test'

// The demos load without a jump (UI review 2026-12-09: adatgyujto 0.34 at 768 px, kezikonyv 0.17 at 1024 px, tudaslap 0.16 at 320 px, termekoldal-ellenorzo 0.09 at 390 px). Their pages are
// painted before the deferred app.js fills them: the footer now waits, hidden, until the page is filled (public/demos/<x>/style.css), and the owner's panel of kezikonyv is opened before the
// first paint on a wide screen. Every layout shift of the first 3 s is summed (an emulated phone marks every shift as following input, so that flag is not read); the bound leaves room for a
// late web font, which is not part of this fix.
const DEMOK = ['adatgyujto', 'kezikonyv', 'lapszabaszat', 'termekoldal-ellenorzo', 'tudaslap']
const MERETEK = [[320, 568], [390, 844], [768, 1024], [1024, 768], [1440, 900]] as const

for (const d of DEMOK) {
  test(`${d}: no layout jump while it loads, from a phone to a wide screen`, async ({ browser }) => {
    const ugras: string[] = []
    for (const [w, h] of MERETEK) {
      const telefon = w < 1024
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: telefon, hasTouch: telefon })
      await ctx.addInitScript(() => {
        const t = window as unknown as { __ugras: number }
        t.__ugras = 0
        new PerformanceObserver((l) => { for (const e of l.getEntries()) t.__ugras += (e as unknown as { value: number }).value }).observe({ type: 'layout-shift', buffered: true })
      })
      const page = await ctx.newPage()
      await page.goto(`/demos/${d}/`)
      await page.waitForTimeout(3000)
      const cls = await page.evaluate(() => (window as unknown as { __ugras: number }).__ugras)
      if (cls > 0.05) ugras.push(`${w}x${h}: ${cls.toFixed(3)}`)
      await ctx.close()
    }
    expect(ugras, `${d}: summed layout shift above 0.05`).toEqual([])
  })
}

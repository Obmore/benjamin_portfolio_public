import { expect, test as alap } from '@playwright/test'

// A phone places its letters on fractions of a pixel; a headless Linux Chromium rounds every advance to whole pixels, breaks other lines and so measures a jump no phone has.
const test = alap.extend<object, object>({
  launchOptions: [async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--font-render-hinting=none'] }), { scope: 'worker' }],
})

// The web font comes after the text on a slow line, and the text must not break into other lines when it does (src/site/fonts.css, the fallback faces by weight and width; resz.css, line
// lengths in em). Before, with Arial as the fallback, /cra-elozures/ moved by 0.17 and /aszf/ by 0.12 on a phone (measured 2026-12-29); Google's limit is 0.1.
test('a late web font does not move the page on a phone', async ({ browser }) => {
  const ugras: string[] = []
  for (const ut of ['/', '/weboldal/', '/mernoki/', '/kapcsolat/', '/aszf/', '/cra-elozures/', '/en/website/', '/en/engineering/']) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    await ctx.addInitScript(() => {
      const t = window as unknown as { __ugras: number }
      t.__ugras = 0
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { value: number }[]) t.__ugras += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const page = await ctx.newPage()
    // the small file (latin-ext) comes in first, as on a real slow line: a width in ch would jump in between
    await page.route('**/fonts/*.woff2', async (r) => {
      await new Promise((ok) => setTimeout(ok, r.request().url().includes('archivo-latin.') ? 1100 : 600))
      await r.continue()
    })
    await page.goto(ut)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    const cls = await page.evaluate(() => (window as unknown as { __ugras: number }).__ugras)
    if (cls > 0.1) ugras.push(`${ut}: ${cls.toFixed(3)}`)
    await ctx.close()
  }
  expect(ugras).toEqual([])
})

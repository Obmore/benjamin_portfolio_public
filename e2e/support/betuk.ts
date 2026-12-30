import type { Page } from '@playwright/test'

/**
 * Wait until the site's web fonts are really in use before a width is measured.
 * `document.fonts.ready` alone can resolve before a face has started to load (a slow runner), and the fallback font is wider, so a layout
 * measurement would then see a width no visitor keeps. Asking for the faces by name starts and awaits them.
 */
export async function betukBetoltve(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 16px Archivo'),
      document.fonts.load('600 16px Archivo'),
      document.fonts.load('700 16px Archivo'),
      document.fonts.load('500 11px "Martian Mono"'),
    ])
    await document.fonts.ready
  })
}

/**
 * The same faces a tenth wider, as a system that rounds every letter to whole pixels draws them (the CI runner does; most development machines
 * do not). A layout that only fits the narrow drawing passes at home and overlaps there. A constructed sheet, so the page's own policy allows it.
 */
export async function szelesBetuk(page: Page): Promise<void> {
  await page.evaluate(() => {
    const lap = new CSSStyleSheet()
    lap.replaceSync('.sor-kezelo *, .sor-lepesek, .sor-uzenet, .ajto p, .ajto span { letter-spacing: .055em }')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, lap]
  })
}

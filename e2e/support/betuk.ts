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

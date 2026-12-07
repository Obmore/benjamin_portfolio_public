import type { Page } from '@playwright/test'

// Helpers of the hardening specs (e2e/hardening-*.spec.ts): the plain-page controls, the world's requests and a fake connection.

/** The plain-page button (`data-vilag-sima`). */
export const SIMA_GOMB = '[data-vilag-sima]'

/** The link or button that switches to the plain page (the fallback). The approved wording is "Sima nézet" (owner, 2026-11-30). */
export const SIMA_NEZET_NEV = /sima (nézet|oldal)/i

/** Records the pathnames of every request under /vilag/ the page makes. */
export function vilagKerelmek(page: Page): string[] {
  const kerelmek: string[] = []
  page.on('request', (r) => {
    const { pathname } = new URL(r.url())
    if (pathname.startsWith('/vilag/')) kerelmek.push(pathname)
  })
  return kerelmek
}

/** Makes `navigator.connection` report the given values before any script of the page runs (Chromium reads it natively; elsewhere this adds it). */
export async function kapcsolatAlbol(page: Page, kapcsolat: { saveData: boolean; effectiveType: string }): Promise<void> {
  await page.addInitScript((k) => {
    Object.defineProperty(navigator, 'connection', { get: () => k, configurable: true })
  }, kapcsolat)
}

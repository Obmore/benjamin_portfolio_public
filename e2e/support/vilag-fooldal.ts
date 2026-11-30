import type { Page } from '@playwright/test'

// Stage 6 (hardening) switch: do the world-as-home-page specs run?
//
// The hardening specs (e2e/hardening-*.spec.ts) have two kinds of tests. The ordinary ones run on every page that exists today. The "world home page" ones are written against the contract of the
// plan (the world IS the home page, the plain page is the fallback) and stay skipped until the feature is on the page under test. Switch, in this order:
//   1. env VILAG_FOOLDAL=1 forces them on (VILAG_FOOLDAL=0 forces them off), e.g. `VILAG_FOOLDAL=1 npx playwright test hardening`;
//   2. otherwise they run when the static HTML of `/` carries the marker below.
// When stage 1 lands: put `data-vilag-fooldal` on the element that holds the world's canvas (or change VILAG_FOOLDAL_JELZO and VILAG_INDITO to the real selectors, in this one file), then the
// specs switch themselves on, and any selector that does not fit the real markup is fixed here rather than in each spec.

/** Marker in the static HTML of `/` that says the world is the home page (stage 1, PR #14, uses this name). */
export const VILAG_FOOLDAL_JELZO = 'data-vilag-fooldal'

/** The element that starts or opens the world on demand (today's entry button; stage 1 may rename it). */
export const VILAG_INDITO = '[data-vilag-belepo], [data-vilag-inditas]'

/** The plain-page button of stage 1 (PR #14: `data-vilag-sima`). */
export const SIMA_GOMB = '[data-vilag-sima]'

/** The link or button that switches to the plain page (the fallback). Assumed accessible name; change here if the approved wording differs ("Sima nézet" vs "Sima oldal" is still undecided). */
export const SIMA_NEZET_NEV = /sima (nézet|oldal)/i

export async function vilagFooldalBe(page: Page): Promise<boolean> {
  if (process.env.VILAG_FOOLDAL === '1') return true
  if (process.env.VILAG_FOOLDAL === '0') return false
  const valasz = await page.request.get('/')
  if (!valasz.ok()) return false
  return (await valasz.text()).includes(VILAG_FOOLDAL_JELZO)
}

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

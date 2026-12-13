import { expect, test } from '@playwright/test'

// Stage 5 of the world home page: leaving the world for a subpage is one short move, not a jump or a flash (src/site/lapcsere.css, src/site/vilag-fooldal/vilag-fooldal.css).
// The world's canvas is a view-transition snapshot of its own, so the cross-document page turn moves it on its own; the new page carries the rule.
// Chromium on SwiftShader with the CI hook, as in e2e/vilag-fooldal.spec.ts. What it cannot prove: how the move looks on a GPU, Safari's transition.
test.describe.configure({ timeout: 240_000 })

test('from a world panel to a subpage the page turns with a view transition and the world leaves as its own snapshot', async ({ page }) => {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
    // the old page records what it hands over; the new page records what it receives (sessionStorage survives the navigation)
    window.addEventListener('pageswap', (e) => {
      const vt = (e as Event & { viewTransition: unknown }).viewTransition
      const nevek = [...document.querySelectorAll<HTMLElement>('*')].map((el) => getComputedStyle(el).viewTransitionName).filter((n) => n && n !== 'none')
      sessionStorage.setItem('e2e-pageswap', JSON.stringify({ vt: !!vt, nevek }))
    })
    window.addEventListener('pagereveal', (e) => {
      if (location.pathname !== '/') sessionStorage.setItem('e2e-pagereveal', String(!!(e as Event & { viewTransition: unknown }).viewTransition))
    })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
  expect(await page.locator('.vilag').evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe('vilag')

  // the open Bemutatók row's line to the packages is a same-origin link to a page of the site (the package sentence itself left this stop)
  await page.evaluate(() => window.__vilagFooldal!.ugrik('bemutatok'))
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.aktualis()), { timeout: 30_000 }).toBe('bemutatok')
  await page.locator('#vilag-bemutato-adatgyujto .vf-adat a').click()
  await expect(page).toHaveURL(/\/megrendeles\//)
  await expect(page.locator('h1')).toBeVisible()
  const atadva = JSON.parse((await page.evaluate(() => sessionStorage.getItem('e2e-pageswap'))) ?? 'null') as { vt: boolean; nevek: string[] } | null
  expect(atadva?.vt, 'the old page hands a view transition over').toBe(true)
  expect(atadva?.nevek).toContain('vilag')
  expect(await page.evaluate(() => sessionStorage.getItem('e2e-pagereveal'))).toBe('true')
  // the new page carries the world's exit move, under the motion rule
  const szabaly = await page.evaluate(() =>
    [...document.styleSheets].some((s) => {
      try {
        return [...s.cssRules].some((r) => r instanceof CSSMediaRule && r.conditionText.includes('prefers-reduced-motion: no-preference') && r.cssText.includes('::view-transition-old(vilag)'))
      } catch {
        return false
      }
    }),
  )
  expect(szabaly).toBe(true)
})

test('under reduced motion there is no world and no page-turn transition to the subpage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    window.addEventListener('pageswap', (e) => sessionStorage.setItem('e2e-vt', String(!!(e as Event & { viewTransition: unknown }).viewTransition)))
  })
  await page.goto('/')
  await expect(page.locator('.vilag')).toHaveCount(0)
  await page.locator('a[href="/munkaim/"]:visible').first().click()
  await expect(page).toHaveURL(/\/munkaim\/$/)
  expect(await page.evaluate(() => sessionStorage.getItem('e2e-vt'))).toBe('false')
})

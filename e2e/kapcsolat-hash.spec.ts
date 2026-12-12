import { expect, test, type Page } from '@playwright/test'

// `#kapcsolat` stays on the links and on the section. After a click, or after arriving from another page, the address bar drops it
// (history.replaceState in src/site/main.ts and src/site/keret.ts) while the section stays in view and keeps the focus.
// Without script the browser's own jump remains, hash and all.

const HASH_MS = 15_000

async function uresHash(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => location.hash), { timeout: HASH_MS }).toBe('')
}

async function szakasz(page: Page): Promise<void> {
  const cel = page.locator('#kapcsolat')
  await expect(cel).toBeVisible()
  await expect(cel).toBeInViewport()
  await expect.poll(() => page.evaluate(() => {
    const section = document.getElementById('kapcsolat')
    const aktiv = document.activeElement
    return !!section && !!aktiv && (aktiv === section || section.contains(aktiv))
  }), { timeout: HASH_MS }).toBe(true)
}

async function nincsKereszt(page: Page, link: string): Promise<void> {
  expect(await page.title()).not.toContain('#')
  const a = page.locator(link)
  expect(await a.innerText()).not.toContain('#')
  const cim = await a.getAttribute('title')
  const nev = await a.getAttribute('aria-label')
  expect(cim ?? '').not.toContain('#')
  expect(nev ?? '').not.toContain('#')
}

for (const motion of ['no-preference', 'reduce'] as const) {
  test.describe(`the contact hash leaves the address bar (${motion})`, () => {
    test.use({ reducedMotion: motion })

    test('a click on the home page', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('#nyitas')).toBeVisible()
      const link = 'header.hdr nav a[data-sec="kapcsolat"]'
      await expect(page.locator(link)).toHaveAttribute('href', '#kapcsolat')
      await nincsKereszt(page, link)
      await page.locator(link).click()
      await uresHash(page)
      await szakasz(page)
      await expect(page.locator(link)).toHaveAttribute('href', '#kapcsolat')
      expect(new URL(page.url()).pathname).toBe('/')
    })

    test('arriving from a subpage', async ({ page }) => {
      await page.goto('/aszf/')
      const link = 'header.fejlec nav a[href="/#kapcsolat"]'
      await expect(page.locator(link)).toHaveAttribute('href', '/#kapcsolat')
      await nincsKereszt(page, link)
      await page.locator(link).click()
      await uresHash(page)
      await szakasz(page)
      const url = new URL(page.url())
      expect(url.pathname).toBe('/')
      expect(url.hash).toBe('')
      await expect(page.locator('header.hdr nav a[data-sec="kapcsolat"]')).toHaveAttribute('href', '#kapcsolat')
    })

    test('the English home page', async ({ page }) => {
      await page.goto('/en/')
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      const link = 'header.hdr nav a[data-sec="kapcsolat"]'
      await expect(page.locator(link)).toHaveText('Contact')
      await expect(page.locator(link)).toHaveAttribute('href', '#kapcsolat')
      await nincsKereszt(page, link)
      await page.locator(link).click()
      await uresHash(page)
      await szakasz(page)
      const url = new URL(page.url())
      expect(url.pathname).toBe('/en/')
      expect(url.hash).toBe('')
    })
  })
}

test('a different fragment is left in the address bar', async ({ page }) => {
  await page.goto('/megrendeles/#kapcsolat-email')
  await expect(page.locator('html')).toHaveAttribute('data-sima', '')
  await expect(page.locator('#kapcsolat-email')).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#kapcsolat-email')
  await page.goto('/aszf/#elso-resz')
  await expect(page.locator('html')).toHaveAttribute('data-sima', '')
  await expect(page.locator('#elso-resz')).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#elso-resz')
})

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false })

  test('a subpage link to /#kapcsolat still lands on the contact section', async ({ page }) => {
    await page.goto('/aszf/')
    await page.locator('header.fejlec nav a[href="/#kapcsolat"]').click()
    await expect(page.locator('#kapcsolat')).toBeVisible()
    const url = new URL(page.url())
    expect(url.pathname).toBe('/')
    expect(url.hash).toBe('#kapcsolat')
    const hely = await page.locator('#kapcsolat').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.top < window.innerHeight && r.bottom > 0
    })
    expect(hely).toBe(true)
  })
})

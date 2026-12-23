import { expect, test } from '@playwright/test'

// Visitor analytics (src/site/meres.ts): on localhost nothing is sent, and a click on a data-esemeny element reports its value.

test('on localhost no analytics script is injected and no request goes to umami.is', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('/')
  await page.waitForLoadState('load')
  await page.waitForTimeout(500)
  expect(requests.filter((url) => /umami/i.test(url))).toEqual([])
  await expect(page.locator('script[data-website-id]')).toHaveCount(0)
})

test('a click on a data-esemeny link calls umami.track with its value and the link keeps its default action', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const w = window as unknown as { umami: { track: (name: string) => void }; __esemenyek: string[] }
    w.__esemenyek = []
    w.umami = { track: (name) => void w.__esemenyek.push(name) }
  })
  await page.goto('/kapcsolat/')
  const link = page.locator('a[data-esemeny="email"]:visible').first() // the contact page's address
  const name = await link.getAttribute('data-esemeny')
  // A bubbling listener records whether the default action is still allowed, then cancels it so the test stays on the page.
  await page.evaluate(() => {
    const w = window as unknown as { __alapertelmezett: boolean[] }
    w.__alapertelmezett = []
    document.addEventListener('click', (e) => {
      w.__alapertelmezett.push(!e.defaultPrevented)
      e.preventDefault()
    })
  })
  await link.click()
  expect(await page.evaluate(() => (window as unknown as { __esemenyek: string[] }).__esemenyek)).toEqual([name])
  expect(await page.evaluate(() => (window as unknown as { __alapertelmezett: boolean[] }).__alapertelmezett)).toEqual([true])
  // A click outside any data-esemeny element reports nothing.
  await page.locator('h1').first().click()
  expect(await page.evaluate(() => (window as unknown as { __esemenyek: string[] }).__esemenyek)).toEqual([name])
  expect(errors).toEqual([])
})

test('a click works without umami loaded (blocked or not yet ready)', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/kapcsolat/')
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()))
  await page.locator('a[data-esemeny="email"]:visible').first().click()
  expect(errors).toEqual([])
})

// The reading depth: the events of a whole read, per page, in page order (docs/latogatottsag-olvasasa.md lists the same names).
const SZAKASZOK: Record<string, string[]> = {
  '/weboldal/': ['munkak', 'bemutatkozo', 'termekleiras', 'egyedi', 'uzemeltetes', 'vege'].map((s) => `weboldal/${s}`),
  '/mernoki/': ['munkak', 'gepkonyv', 'lapszabaszat', 'rendelolap', 'adatok', 'automatizalas', 'cra', 'vege'].map((s) => `mernoki/${s}`),
  '/cra-elozures/': ['kinek', 'mit-kap', 'mit-nem', 'folyamat', 'ido-es-ar', 'minta', 'kapcsolat'].map((s) => `cra/${s}`),
  '/en/website/': ['munkak', 'bemutatkozo', 'termekleiras', 'egyedi', 'uzemeltetes', 'vege'].map((s) => `en/weboldal/${s}`),
  '/en/engineering/': ['munkak', 'gepkonyv', 'lapszabaszat', 'rendelolap', 'adatok', 'automatizalas', 'vege'].map((s) => `en/mernoki/${s}`),
  // one screen each: whoever leaves here simply opens no other page, so nothing is sent
  '/': [],
  '/kapcsolat/': [],
}
const figyel = (page: import('@playwright/test').Page, gpc = false) =>
  page.addInitScript((jel) => {
    const w = window as unknown as { umami: { track: (name: string) => void }; __esemenyek: string[] }
    w.__esemenyek = []
    w.umami = { track: (name) => void w.__esemenyek.push(name) }
    if (jel) Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { value: true })
  }, gpc)
const esemenyek = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __esemenyek: string[] }).__esemenyek)

for (const [ut, vart] of Object.entries(SZAKASZOK)) {
  test(`${ut}: scrolled to its end, the page reports each section once, in page order`, async ({ page }) => {
    await figyel(page)
    await page.goto(ut)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    if (vart.length) await expect.poll(() => esemenyek(page)).toEqual(vart)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(1300)
    expect(await esemenyek(page)).toEqual(vart)
  })
}

test('on a phone: the top of the page reports nothing, the first offer reports itself and what is above it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await figyel(page)
  await page.goto('/weboldal/')
  await page.waitForTimeout(1300)
  expect(await esemenyek(page)).toEqual([])
  await page.evaluate(() => document.getElementById('bemutatkozo')!.scrollIntoView())
  await expect.poll(() => esemenyek(page)).toEqual(['weboldal/munkak', 'weboldal/bemutatkozo'])
})

test('with Global Privacy Control the reading depth is not even watched', async ({ page }) => {
  await figyel(page, true)
  await page.goto('/weboldal/')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1300)
  expect(await esemenyek(page)).toEqual([])
})

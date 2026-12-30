import { expect, test } from '@playwright/test'

// The way from the home page to a part page and back (src/site/asztal/asztal.ts, src/site/elet-futtat.ts): what the part page needs is asked for before the click, and the way back link takes the
// browser's own step back, so the page comes back as it was left.

test('the part page, its stylesheet and its still are asked for at the press, before the click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const kert: string[] = []
  page.on('request', (r) => kert.push(new URL(r.url()).pathname))
  await page.locator('a[data-resz="mernoki"]').dispatchEvent('pointerdown', { pointerType: 'touch' })
  await expect.poll(() => kert.includes('/mernoki/') && kert.some((u) => /^\/allo\/mernoki-[12]x\.webp$/.test(u)) && kert.some((u) => u.endsWith('.css'))).toBe(true)
  // once is enough: only what the press asks for is counted
  const lape = () => kert.filter((u) => u === '/mernoki/' || u.startsWith('/allo/') || u.endsWith('.css')).length
  const db = lape()
  await page.locator('a[data-resz="mernoki"]').dispatchEvent('pointerdown', { pointerType: 'touch' })
  await page.waitForTimeout(300)
  expect(lape()).toBe(db)
})

test('the way back link takes the step back where the visitor came from the home page, and is a plain link elsewhere', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const hely = () => page.evaluate(() => (window as unknown as { navigation?: { currentEntry: { index: number } } }).navigation?.currentEntry.index)
  await page.goto('/')
  test.skip((await hely()) === undefined, 'this browser has no Navigation API: the link is a plain link')
  const elso = (await hely())!
  await page.locator('a[data-resz="weboldal"]').click()
  await page.waitForURL('**/weboldal/')
  expect(await hely()).toBe(elso + 1)
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/')
  expect(await hely()).toBe(elso)
  await page.goto('/mernoki/')
  await page.goto('/weboldal/')
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/')
  expect(await hely()).toBe(elso + 3)
})

test('a visitor who came with a query in the address (a campaign) gets the same step back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?utm_source=proba')
  test.skip(!(await page.evaluate(() => 'navigation' in window)), 'this browser has no Navigation API: the link is a plain link')
  await page.locator('a[data-resz="mernoki"]').click()
  await page.waitForURL('**/mernoki/')
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/' && u.search === '?utm_source=proba')
})

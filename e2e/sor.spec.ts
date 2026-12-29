import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The bolder home page's stage at work (src/site/asztal/sor.ts, src/site/sor-futtat.ts): what the visitor does reaches the machine, the pen and the laptop. How it looks is the owner's eye.

const nyit = async (page: Page, mozgas: 'reduce' | 'no-preference' = 'reduce') => {
  await page.emulateMedia({ reducedMotion: mozgas })
  await page.goto('/')
  await expect(page.locator('[data-sor]')).toHaveAttribute('data-kesz', '')
}
const allas = (page: Page) => page.locator('[data-sor]').evaluate((e) => ({ fok: e.querySelector('[data-fok]')!.textContent!, bordak: e.querySelectorAll('.sor-borda[data-tele]').length, kar: e.querySelector('[data-kar]')!.getAttribute('transform')! }))
const bajtok = (s: string) => s.split(' ').map((h) => parseInt(h, 16))

for (const mozgas of ['reduce', 'no-preference'] as const)
  test(`the pulled temperature reaches the ribs, the pen and the laptop (${mozgas})`, async ({ page }) => {
    await nyit(page, mozgas)
    const elotte = await allas(page)
    await page.locator('#sor-fok').fill('84')
    await expect(page.locator('.sor-csuszka output')).toHaveText('84 °C')
    await expect(page.locator('[data-fok]')).toHaveText(/^8[345],\d °C$/)
    await expect(page.locator('.sor-allapot')).toHaveText('Riasztás')
    await expect(page.locator('[data-sor]')).toHaveAttribute('data-riaszt', '')
    const utana = await allas(page)
    expect(utana.bordak).toBeGreaterThan(elotte.bordak)
    await expect.poll(async () => (await allas(page)).kar).not.toBe(elotte.kar)
  })

test('a damaged message is found, the last good value stays, and the next good one clears it', async ({ page }) => {
  for (const meret of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(meret)
    await nyit(page)
    const elotte = await allas(page)
    const [uzenet, itelet] = [page.locator('[data-bajtok]'), page.locator('.sor-itelet')]
    const jo = bajtok((await uzenet.textContent())!)
    await page.locator('[data-ront]').click()
    await expect(itelet).toHaveText('A program észrevette a hibát, az utolsó jó érték marad.')
    const rossz = bajtok((await uzenet.textContent())!)
    // one bit, no more
    expect(jo.map((b, i) => (b ^ rossz[i]!).toString(2).replaceAll('0', '')).join('')).toBe('1')
    expect((await allas(page)).fok).toBe(elotte.fok)
    await expect(page.locator('.sor-laptop [data-kor]')).toHaveText('Utolsó jó érték, 1 üzenet óta')
    await expect(itelet).toHaveText('Az ellenőrző összeg egyezik.', { timeout: 6000 })
  }
})

test('left alone it measures by itself; under reduced motion it stands still', async ({ page }) => {
  await nyit(page, 'no-preference')
  const uzenet = page.locator('[data-bajtok]')
  const elso = (await uzenet.textContent())!
  await expect(uzenet).not.toHaveText(elso, { timeout: 8000 })
  await nyit(page)
  const all = (await uzenet.textContent())!
  await page.waitForTimeout(3500)
  await expect(uzenet).toHaveText(all)
})

test('the link leads to the chain, and both finished works stand under the first screen', async ({ page }) => {
  await nyit(page)
  await expect(page.locator('.fm-munka')).toHaveCount(2)
  expect(await page.locator('.fm').evaluate((e) => e.getBoundingClientRect().top)).toBeGreaterThan(500)
  await page.locator('.sor-kezelo > a').click()
  await expect(page).toHaveURL('/mernoki/#lanc')
})

test('without a script the drawing is whole, and the controls that need one are not shown', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('.sor-rajz')).toBeVisible()
  await expect(page.locator('#sor-fok')).toBeHidden()
  await expect(page.locator('[data-ront]')).toBeHidden()
  await context.close()
})

for (const [w, h] of [[1280, 631], [1366, 650], [1440, 789], [1440, 900], [1920, 955], [390, 844], [412, 839]] as const)
  test(`the slider and the two doors stand on the first screen at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await nyit(page)
    for (const s of ['#sor-fok', '.ajto-weboldal', '.ajto-mernoki']) expect(await page.locator(s).evaluate((e) => e.getBoundingClientRect().bottom), s).toBeLessThanOrEqual(h)
  })

import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

// The measurement chain on the engineering page (src/site/asztal/Lanc.tsx, src/site/lanc-futtat.ts), the demo's screen beside its offer and the site's own data sheet on the web page
// (src/site/adatlap-futtat.ts). The arithmetic has its own test (scripts/lanc.test.mjs); this one checks what a visitor does. What it cannot judge is how it looks: that is the owner's eye.

const nyit = async (page: Page, mozgas: 'reduce' | 'no-preference' = 'reduce') => {
  await page.emulateMedia({ reducedMotion: mozgas })
  await page.goto('/mernoki/')
  await expect(page.locator('[data-lanc]')).toHaveAttribute('data-kesz', '')
  await page.locator('.lanc-lap').scrollIntoViewIfNeeded()
}
const szamlalo = (page: Page, i: number) => page.locator(`[data-szamlalo="${i}"]`)
const kapcs = (page: Page, k: string) => page.locator(`[data-kapcs="${k}"]`)
/** A bit of the reading's high byte: changed, the value is 819.2 °C off. */
const LYUK = '.lanc-lyuk[data-b="3"][data-n="5"]'

test('a changed hole is caught by the check sum, and goes through when the check is off', async ({ page }) => {
  await nyit(page)
  await page.locator(LYUK).click()
  await expect(page.locator('.lanc-itelet')).toHaveAttribute('data-itelet', 'eldobva')
  await expect(page.locator('.lanc-kijelzo [data-most]')).toHaveText(/^5\d,\d °C$/) // the last good value
  await expect(szamlalo(page, 1)).toHaveText('1')
  await expect(page.locator('[data-kor]')).toHaveText('Utolsó jó érték, 1 üzenet óta')
  await kapcs(page, 'ellenorzes').click()
  await expect(page.locator('.lanc-itelet')).toHaveAttribute('data-itelet', 'hamis')
  await expect(page.locator('.lanc-kijelzo [data-most]')).toHaveText(/^8\d\d,\d °C$/)
  await expect(page.locator('.lanc-kijelzo')).toHaveAttribute('data-riaszt', '')
  // the same hole again: the message is whole, the alarm ends
  await kapcs(page, 'ellenorzes').click()
  await page.locator(LYUK).click()
  await expect(page.locator('.lanc-itelet')).toHaveAttribute('data-itelet', 'jo')
  await expect(page.locator('.lanc-kijelzo')).not.toHaveAttribute('data-riaszt')
})

test('a changed hole is a new message: a good reading that was taken stays taken', async ({ page }) => {
  await nyit(page)
  for (const fok of ['71', '68', '67']) await page.locator('#lanc-fok').fill(fok)
  await expect(page.locator('.lanc-kijelzo .lanc-allapot')).toHaveText('Rendben')
  await page.locator(LYUK).click()
  await expect(page.locator('.lanc-kijelzo [data-most]')).toHaveText('67,0 °C')
  await expect(page.locator('.lanc-kijelzo .lanc-allapot')).toHaveText('Rendben')
  await expect(szamlalo(page, 0)).toHaveText('4')
})

test('an answer to another question is dropped without the check sum, too', async ({ page }) => {
  await nyit(page)
  await kapcs(page, 'ellenorzes').click()
  await page.locator('.lanc-lyuk[data-b="0"][data-n="4"]').click()
  await expect(page.locator('.lanc-itelet')).toHaveText('Nem erre a kérdésre jött válasz. Eldobva.')
  await expect(szamlalo(page, 2)).toHaveText('0')
})

test('noise starts the measuring, and after three dropped messages in a row the old value no longer says that all is well', async ({ page }) => {
  // every random number the same: every message is damaged, and always in one bit
  await page.addInitScript(() => (Math.random = () => 0.3))
  await nyit(page)
  await kapcs(page, 'zavar').click()
  await expect(kapcs(page, 'meres')).toHaveAttribute('aria-pressed', 'true')
  const allapot = page.locator('.lanc-kijelzo .lanc-allapot')
  await expect(page.locator('[data-kor]')).toHaveText('Utolsó jó érték, 1 üzenet óta')
  await expect(allapot).toHaveText('Nincs friss adat', { timeout: 8000 })
  await kapcs(page, 'zavar').click()
  await expect(allapot).toHaveText('Rendben', { timeout: 6000 })
  await expect(page.locator('[data-kor]')).toHaveText('Friss érték')
})

test('on a phone the reading stays in view beside what the finger touches', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await nyit(page)
  const sor = page.locator('.lanc-ragado')
  for (const s of ['#lanc-fok', LYUK, '[data-kapcs="zavar"]']) {
    await page.locator(s).evaluate((e) => e.scrollIntoView({ block: 'center' }))
    // the whole 44 px line; a scroll that ends between two pixels may cut less than one off its edge (CI, 2026-12-29: 0.34 px)
    await expect(sor).toBeInViewport({ ratio: 0.98 })
  }
  await page.locator('#lanc-fok').fill('90')
  await expect(sor).toHaveText(/90,0 °C\s*Riasztás/)
})

test('the slider sets the machine, and the alarm follows with its two limits', async ({ page }) => {
  await nyit(page)
  const csuszka = page.locator('#lanc-fok')
  for (const [fok, riaszt] of [[70, false], [71, true], [68, true], [67, false]] as const) {
    await csuszka.fill(String(fok))
    await expect(page.locator('.lanc-kijelzo [data-most]')).toHaveText(`${fok},0 °C`)
    expect(await page.locator('.lanc-kijelzo').evaluate((e) => e.hasAttribute('data-riaszt'))).toBe(riaszt)
  }
})

test('measuring runs by itself only where motion is allowed, and its switch stops it', async ({ page }) => {
  await nyit(page, 'no-preference')
  await expect(kapcs(page, 'meres')).toHaveAttribute('aria-pressed', 'true')
  await expect(szamlalo(page, 0)).not.toHaveText('0', { timeout: 6000 })
  await kapcs(page, 'meres').click()
  const all = await szamlalo(page, 0).textContent()
  await page.waitForTimeout(1500)
  await expect(szamlalo(page, 0)).toHaveText(all!)
})

test('under reduced motion it stands until the visitor starts it', async ({ page }) => {
  await nyit(page)
  await expect(kapcs(page, 'meres')).toHaveAttribute('aria-pressed', 'false')
  await page.waitForTimeout(1500)
  await expect(szamlalo(page, 0)).toHaveText('0')
  await kapcs(page, 'meres').click()
  await expect(szamlalo(page, 0)).not.toHaveText('0', { timeout: 6000 })
})

test('the tape is one Tab stop, and the arrows walk on it', async ({ page }) => {
  await nyit(page)
  await expect(page.locator('.lanc-lyuk')).toHaveCount(56)
  await expect(page.locator('.lanc-lyuk[tabindex="0"]')).toHaveCount(1)
  await page.locator('.lanc-lyuk').first().focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await expect(page.locator('.lanc-lyuk[data-b="1"][data-n="6"]')).toBeFocused()
  await expect(page.locator('.lanc-lyuk[data-b="1"][data-n="6"]')).toHaveAttribute('data-hibas', '')
  // the end of a row is an end
  await page.locator('.lanc-lyuk[data-b="6"][data-n="7"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.lanc-lyuk[data-b="6"][data-n="7"]')).toBeFocused()
})

test('without script the chain is a whole picture and offers no control that does nothing', async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false })
  const page = await c.newPage()
  await page.goto('/mernoki/')
  await expect(page.locator('.lanc-kijelzo [data-most]')).toHaveText(/^\d+,\d °C$/)
  await expect(page.locator('.lanc-kapcsolok')).toBeHidden()
  await expect(page.locator('#lanc-fok')).toBeHidden()
  await page.goto('/weboldal/')
  await expect(page.locator('[data-adatlap]')).toBeHidden()
  await c.close()
})

test('a demo\'s screen stands beside its offer and leads to the demo; the keyboard meets only the text link', async ({ page }) => {
  await page.goto('/mernoki/')
  const kepek = page.locator('.aj-demo a')
  expect(await kepek.evaluateAll((e) => e.map((a) => a.getAttribute('href')))).toEqual(['/demos/kezikonyv/', '/demos/lapszabaszat/', '/demos/adatgyujto/'])
  for (const kep of await kepek.all()) {
    await expect(kep).toHaveAttribute('tabindex', '-1')
    const href = await kep.getAttribute('href')
    await expect(page.locator(`.aj-link[href="${href}"]`)).toHaveCount(1)
    await kep.scrollIntoViewIfNeeded()
    await expect.poll(() => kep.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  }
})

test('the site\'s own data sheet shows what this browser measured, and no cookie and no other server', async ({ page }) => {
  await page.goto('/weboldal/')
  const lap = page.locator('[data-adatlap]')
  await lap.scrollIntoViewIfNeeded()
  await expect(lap).toBeVisible()
  await expect(lap.locator('[data-ertek="0"]')).toHaveText(/^\d+,\d\d s$/)
  await expect(lap.locator('[data-ertek="1"]')).toHaveText(/^\d+ db, \d+ KB$/)
  await expect(lap.locator('[data-ertek="2"]')).toHaveText('0')
  await expect(lap.locator('[data-ertek="3"]')).toHaveText('nincs')
  // files from the cache: the true size or none, never a small sum
  const elso = await lap.locator('[data-ertek="1"]').textContent()
  await page.reload()
  await expect(lap).toHaveAttribute('data-kesz', '')
  const masodik = (await lap.locator('[data-ertek="1"]').textContent())!
  if (masodik !== elso) expect(masodik).toMatch(/^\d+ db, gyorsítótárból$/)
})

test('the home page\'s note on the cable: a true question and answer, a new answer when the signal arrives, and the way to the chain', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const valasz = page.locator('[data-uzenet] [data-valasz]')
  await expect(page.locator('.uzenet-sorok code').first()).toHaveText('01 03 00 00 00 01 84 0A')
  const elso = await valasz.textContent()
  await expect(valasz).not.toHaveText(elso!, { timeout: 12_000 })
  // the value beside the bytes is the one the bytes carry
  const [bajtok, fok] = await page.locator('[data-uzenet]').evaluate((e) => [e.querySelector('[data-valasz]')!.textContent!, e.querySelector('[data-fok]')!.textContent!])
  const b = bajtok.split(' ').map((h) => parseInt(h, 16))
  expect(fok).toBe(`${((b[3]! * 256 + b[4]!) / 10).toFixed(1).replace('.', ',')} °C`)
  // and the laptop on the drawing shows the same one (both read in one step, so no new answer comes between)
  const [jegyzet, laptop] = await page.evaluate(() => ['[data-fok]', '.r-elo-ertek'].map((q) => document.querySelector(q)!.textContent))
  expect(laptop).toBe(jegyzet)
  await expect(page.locator('.uzenet-sorok span')).toHaveText(['kérdés', 'válasz'])
  await page.locator('[data-uzenet] a').click()
  await expect(page).toHaveURL('/mernoki/#lanc')
  await expect(page.locator('#lanc-cim')).toBeInViewport()
})

test('one press on the home page damages a bit: the note finds it, keeps the last good value, and goes on by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const meret of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(meret)
    await page.goto('/')
    const [fok, valasz, itelet] = ['[data-fok]', '[data-valasz]', '.uzenet-itelet'].map((s) => page.locator(`[data-uzenet] ${s}`)) as [Locator, Locator, Locator]
    const [f, v] = [await fok.textContent(), await valasz.textContent()]
    const [laptop, jel, all, csomag] = ['.r-elo-ertek', '.r-elo-jel', '.r-hiba', '.r-jel'].map((s) => page.locator(`svg.rajz ${s}`)) as [Locator, Locator, Locator, Locator]
    await expect(laptop).toHaveText(f!)
    await expect(all).toBeHidden()
    await page.locator('[data-ront]').click()
    await expect(itelet).toHaveText('A program észrevette a hibát, az utolsó jó érték marad.')
    await expect(valasz.locator('b')).toHaveCount(1)
    // one bit, no more
    const bajtok = (s: string) => s.split(' ').map((h) => parseInt(h, 16))
    const most = bajtok((await valasz.textContent())!)
    expect(bajtok(v!).map((b, i) => (b ^ most[i]!).toString(2).replaceAll('0', '')).join('')).toBe('1')
    await expect(fok).toHaveText(f!)
    // the drawing says the same: the message stands crossed out on the cable, no packet runs, and the laptop keeps the last good value and says so
    await expect(all).toBeVisible()
    await expect(csomag).toBeHidden()
    await expect(laptop).toHaveText(f!)
    await expect(jel).toHaveText('Az utolsó jó érték')
    await expect(itelet).toHaveText('Az ellenőrző összeg egyezik.', { timeout: 6000 })
    await expect(valasz.locator('b')).toHaveCount(0)
    await expect(all).toBeHidden()
    await expect(jel).toHaveText('A rajzgép motorja')
    await expect(laptop).toHaveText((await fok.textContent())!)
  }
})

test('the home page\'s note stands still under reduced motion, and on a phone it stands under the two doors', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const valasz = page.locator('[data-uzenet] [data-valasz]')
  const elso = await valasz.textContent()
  const [ajto, uzenet] = await Promise.all(['.ajto-mernoki', '[data-uzenet]'].map((s) => page.locator(s).evaluate((e) => e.getBoundingClientRect().top)))
  expect(uzenet).toBeGreaterThan(ajto!)
  await page.waitForTimeout(2500)
  await expect(valasz).toHaveText(elso!)
})

test('on a small drawing the caption and the way to the chain stand off the objects and their balloons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [w, h, cim] of [[768, 954, '/'], [1000, 900, '/en/'], [1024, 700, '/en/'], [600, 960, '/en/'], [600, 900, '/en/']] as const) {
    await page.setViewportSize({ width: w, height: h })
    await page.goto(cim)
    await expect(page.locator('.uzenet button')).toBeHidden()
    // the laptop shows a number here too, so the caption that calls it simulated stays with the link
    // (only where the drawing's box is under 200 px tall is there no room for it under the sentence)
    const alacsony = h === 900 && w === 600
    await expect(page.locator('.uzenet-cim')).toBeVisible({ visible: !alacsony })
    for (const mi of alacsony ? ['.uzenet a'] : ['.uzenet-cim', '.uzenet a']) {
      const fed = await page.locator(mi).evaluate((a) => {
        const l = a.getBoundingClientRect()
        const range = document.createRange()
        const szavak = [...document.querySelectorAll('.hos > *')].flatMap((e) => (range.selectNodeContents(e), [...range.getClientRects()]))
        const targyak = [...document.querySelectorAll('.rajz-keret > .rajz :is([data-targy], .r-ballon-kor), .ajto')].map((e) => e.getBoundingClientRect())
        return [...szavak, ...targyak].filter((r) => r.left < l.right && r.right > l.left && r.top < l.bottom && r.bottom > l.top).length
      })
      expect(fed, `${mi} ${cim} ${w}x${h}`).toBe(0)
    }
  }
})

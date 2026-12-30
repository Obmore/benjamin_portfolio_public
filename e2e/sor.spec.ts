import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { betukBetoltve, szelesBetuk } from './support/betuk'

// The home page's drawing at work (src/site/asztal/sor.ts, src/site/sor-futtat.ts): what the visitor does reaches the machine, the unit and the laptop. How it looks is the owner's eye.

const nyit = async (page: Page, mozgas: 'reduce' | 'no-preference' = 'reduce') => {
  await page.emulateMedia({ reducedMotion: mozgas })
  await page.goto('/')
  await expect(page.locator('[data-sor]')).toHaveAttribute('data-kesz', '')
}
const allas = (page: Page) => page.locator('[data-sor]').evaluate((e) => ({ fok: e.querySelector('[data-fok]')!.textContent!, bordak: e.querySelectorAll('.sor-borda[data-tele]').length }))
const bajtok = (s: string) => s.split(' ').map((h) => parseInt(h, 16))

for (const mozgas of ['reduce', 'no-preference'] as const)
  test(`the pulled temperature reaches the ribs and the laptop (${mozgas})`, async ({ page }) => {
    await nyit(page, mozgas)
    const elotte = await allas(page)
    await page.locator('#sor-fok').fill('84')
    await expect(page.locator('.sor-csuszka output')).toHaveText('84 °C')
    await expect(page.locator('[data-fok]')).toHaveText(/^8[345],\d °C$/)
    await expect(page.locator('.sor-allapot')).toHaveText('Riasztás')
    await expect(page.locator('[data-sor]')).toHaveAttribute('data-riaszt', '')
    const utana = await allas(page)
    expect(utana.bordak).toBeGreaterThan(elotte.bordak)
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

test('a good message goes over both cables, a damaged one stops at the unit', async ({ page }) => {
  await nyit(page, 'no-preference')
  // where the message's first byte is, by the stage's own units: before the unit, or past it
  const hol = () =>
    page.evaluate(() => {
      const k = document.querySelector('.sor-csomag rect')!
      if (getComputedStyle(k).visibility !== 'visible') return ''
      const [x, a, b] = [k, ...document.querySelectorAll('.sor-egyseg .sor-ob, .sor-laptop .sor-kijelzo')].map((e) => { const r = e!.getBoundingClientRect(); return r.left + r.width / 2 })
      return x! < a! ? 'egy' : x! < b! ? 'ket' : 'tul'
    })
  await expect.poll(hol, { timeout: 8000, intervals: [40] }).toBe('egy')
  await expect.poll(hol, { timeout: 4000, intervals: [40] }).toBe('ket')
  await page.locator('[data-ront]').click()
  await expect(page.locator('[data-sor]')).toHaveAttribute('data-hibas', '')
  const utak = new Set<string>()
  for (let i = 0; i < 20; i++) {
    utak.add(await hol())
    await page.waitForTimeout(60)
  }
  expect([...utak]).toEqual([''])
  // nor does a byte stay on the way
  expect(await page.locator('.sor-csomag rect').evaluateAll((l) => l.filter((e) => getComputedStyle(e).visibility === 'visible').length)).toBe(0)
})

// The three captions read as one sentence over the drawing; the letters a tenth wider, as some systems draw them.
for (const [ut, w, h] of [['/', 320, 568], ['/en/', 320, 568], ['/', 390, 664], ['/en/', 390, 844], ['/', 600, 900], ['/en/', 600, 900], ['/en/', 768, 1024], ['/', 1000, 700], ['/en/', 1100, 600], ['/en/', 1366, 650], ['/', 1440, 900], ['/', 1920, 1080]] as const)
  test(`every caption of the drawing stands clear of the objects, the cables and the other words: ${ut} ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await page.goto(ut)
    await betukBetoltve(page)
    for (const betu of ['plain', 'wide']) {
      if (betu === 'wide') await szelesBetuk(page)
      const baj = await page.evaluate(() => {
        const szavak = [...document.querySelectorAll<HTMLElement>('.sor-lepesek span, .sor-uzenet')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible')
        const doboz = szavak.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() })
        const szin = document.querySelector('.sor-szin')!.getBoundingClientRect()
        const ki: string[] = []
        szavak.forEach((e, i) => {
          const b = doboz[i]!
          const nev = e.textContent!.trim()
          if (b.left < 4 || b.right > innerWidth - 4 || b.top < szin.top || b.bottom > szin.bottom + 1) ki.push(`${nev}: outside`)
          doboz.forEach((c, j) => { if (j > i && b.left < c.right && c.left < b.right && b.top < c.bottom && c.top < b.bottom) ki.push(`${nev}: over a word`) })
          // the word's own area, probed every 4 px against the outlines and the cables that show
          for (const t of document.querySelectorAll<SVGPathElement>('.sor-motor > .sor-test, .sor-egyseg > .sor-test, .sor-laptop > .sor-test, .sor-kabel')) {
            if (!t.getClientRects().length) continue
            const m = t.getScreenCTM()!.inverse()
            let er = false
            for (let x = b.left; x <= b.right && !er; x += 4) for (let y = b.top + 3; y <= b.bottom - 3 && !er; y += 4) { const p = new DOMPoint(x, y).matrixTransform(m); er = t.isPointInFill(p) }
            if (er) ki.push(`${nev}: over ${t.parentElement!.getAttribute('class')} ${t.getAttribute('class')}`)
          }
        })
        return ki
      })
      expect(baj, `${betu} letters`).toEqual([])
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
  await page.locator('.sor-lanc').click()
  await expect(page).toHaveURL('/mernoki/#lanc')
})

test('without a script the drawing is whole, and the controls that need one are not shown', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('.sor-rajz')).toBeVisible()
  await expect(page.locator('#sor-fok')).toBeHidden()
  await expect(page.locator('[data-ront]')).toBeHidden()
  await expect(page.locator('[data-meres]')).toBeHidden()
  await context.close()
})

for (const [w, h] of [[1280, 631], [1366, 650], [1440, 789], [1440, 900], [1920, 955], [390, 844], [412, 839]] as const)
  test(`the slider and the two doors stand on the first screen at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await nyit(page)
    await betukBetoltve(page)
    for (const s of ['#sor-fok', '.ajto-weboldal', '.ajto-mernoki']) expect(await page.locator(s).evaluate((e) => e.getBoundingClientRect().bottom), s).toBeLessThanOrEqual(h)
  })

// A low phone (an iPhone with its browser's bars): the drawing gives way, and the first door is whole on the first screen; the second one starts under it.
for (const [ut, w, h] of [['/', 390, 664], ['/en/', 390, 664], ['/', 375, 667], ['/en/', 375, 667], ['/', 393, 660]] as const)
  test(`the slider and the first door stand on the first screen of a low phone: ${ut} ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    for (const mozgas of ['reduce', 'no-preference'] as const) {
      await page.emulateMedia({ reducedMotion: mozgas })
      await page.goto(ut)
      await betukBetoltve(page)
      for (const s of ['#sor-fok', '.ajto-weboldal']) expect(await page.locator(s).evaluate((e) => e.getBoundingClientRect().bottom), s).toBeLessThanOrEqual(h)
    }
  })

// The words on the laptop are drawn in the display's own units, so their size on the screen is the drawing's scale times theirs (DESIGN.md 3b: nothing under 11 px). The longest state is measured too.
for (const [w, h] of [[320, 568], [390, 664], [390, 844], [600, 900], [768, 1024], [864, 700], [900, 700], [1000, 700], [1100, 600], [1280, 631], [1366, 650], [1366, 768], [1440, 860], [1440, 900], [1920, 1080], [2560, 1440]] as const)
  test(`every word on the laptop is at least 11 px, inside the display and over no other at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    for (const ut of ['/', '/en/']) {
      await page.goto(ut)
      await betukBetoltve(page)
      const m = await page.evaluate(() => {
        const T = JSON.parse(document.querySelector<HTMLElement>('[data-sor]')!.dataset.sor!) as Record<string, string>
        const szo = document.querySelector('.sor-allapot')!
        const kor = document.querySelector('[data-kor]')!
        const ki: { szo: string; px: number; kilog: boolean; fed: boolean }[] = []
        for (const [allapot, kora] of [[T.rendben, T.friss], [T.riasztas, T.friss], [T.riasztas, T.regi!.replace('{n}', '2')], [T.nincsFriss, T.regi!.replace('{n}', '12')]] as const) {
          szo.textContent = allapot!
          kor.textContent = kora!
          const feliratok = [...document.querySelectorAll<SVGTextElement>('.sor-kep text')].filter((t) => getComputedStyle(t).visibility === 'visible' && t.getClientRects().length)
          const alap = document.querySelector<SVGPathElement>('.sor-kijelzo')!
          const vissza = alap.getScreenCTM()!.inverse()
          // each word's box in the display's own units
          const dobozok = feliratok.map((t) => {
            const b = t.getBBox()
            const m = vissza.multiply(t.getScreenCTM()!)
            const [p, q] = [new DOMPoint(b.x, b.y).matrixTransform(m), new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(m)]
            return { x0: p.x, y0: p.y, x1: q.x, y1: q.y }
          })
          feliratok.forEach((t, i) => {
            const c = t.getScreenCTM()!
            const d = dobozok[i]!
            ki.push({
              szo: t.textContent!,
              px: parseFloat(getComputedStyle(t).fontSize) * Math.sqrt(Math.abs(c.a * c.d - c.b * c.c)),
              kilog: d.x0 < 0 || d.x1 > 1000 || d.y1 > 625,
              // two words on one line; the lines' own boxes may touch (ascenders and descenders)
              fed: dobozok.some((e, j) => j !== i && Math.min(e.x1, d.x1) - Math.max(e.x0, d.x0) > 0 && Math.min(e.y1, d.y1) - Math.max(e.y0, d.y0) > 0.45 * Math.min(e.y1 - e.y0, d.y1 - d.y0)),
            })
          })
        }
        return ki
      })
      expect(m.length).toBeGreaterThanOrEqual(8)
      expect(m.filter((x) => x.px < 11 || x.kilog || x.fed), ut).toEqual([])
    }
  })

test('the switch beside the slider stops the drawing and starts it again, and goes with the page\'s own pause key', async ({ page }) => {
  await nyit(page, 'no-preference')
  const [meres, uzenet, oldal] = [page.locator('[data-meres]'), page.locator('[data-bajtok]'), page.locator('footer button[data-szunet]')]
  const all = async () => {
    const most = (await uzenet.textContent())!
    await page.waitForTimeout(3200)
    await expect(uzenet).toHaveText(most)
  }
  await expect(meres).toHaveAttribute('aria-pressed', 'true')
  await meres.click()
  await expect(meres).toHaveAttribute('aria-pressed', 'false')
  await all()
  // stopped by the visitor, it still answers him
  await page.locator('#sor-fok').fill('84')
  await expect(page.locator('.sor-allapot')).toHaveText('Riasztás')
  await meres.click()
  const elso = (await uzenet.textContent())!
  await expect(uzenet).not.toHaveText(elso, { timeout: 8000 })
  // the page's pause key shows on it, and switched on it lets that go
  await oldal.evaluate((e: HTMLElement) => e.click())
  await expect(meres).toHaveAttribute('aria-pressed', 'false')
  await meres.click()
  await expect(meres).toHaveAttribute('aria-pressed', 'true')
  await expect(oldal).toHaveAttribute('aria-pressed', 'false')
  await nyit(page)
  await expect(meres).toBeHidden()
})

test('on a phone the keyboard goes down the page: the slider, the doors, the link to the chain; turned wide, the doors come first', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await nyit(page)
  const sorrend = () =>
    page.evaluate(() => {
      const l = ['#sor-fok', '.ajto-weboldal a', '.ajto-mernoki a', '.sor-lanc'].map((s) => ({ s, e: document.querySelector(s)! }))
      const lapon = [...l].sort((a, b) => (a.e.compareDocumentPosition(b.e) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).map((x) => x.s)
      const szemre = [...l].sort((a, b) => a.e.getBoundingClientRect().top - b.e.getBoundingClientRect().top).map((x) => x.s)
      return { lapon, szemre }
    })
  const tel = await sorrend()
  expect(tel.lapon).toEqual(['#sor-fok', '.ajto-weboldal a', '.ajto-mernoki a', '.sor-lanc'])
  expect(tel.lapon).toEqual(tel.szemre)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect.poll(async () => (await sorrend()).lapon).toEqual(['.ajto-weboldal a', '.ajto-mernoki a', '#sor-fok', '.sor-lanc'])
})

for (const [ut, w] of ['/', '/en/'].flatMap((u) => [320, 375, 600, 1000, 1100, 1280, 1360, 1440].map((w) => [u, w] as const)))
  test(`the slider's name, its value and the switch stand clear of each other: ${ut} ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 })
    await page.goto(ut)
    await betukBetoltve(page)
    for (const [mozgas, betu] of [['no-preference', 'plain'], ['reduce', 'plain'], ['reduce', 'wide'], ['no-preference', 'wide']] as const) {
      if (betu === 'wide') await szelesBetuk(page)
      await page.emulateMedia({ reducedMotion: mozgas })
      const fed = await page.evaluate(() => {
        // the words themselves, not their boxes: a name that does not break may run out of its cell
        const d = ['label', 'output', 'input', '.sor-kapcs']
          .map((s) => {
            const r = document.createRange()
            const e = document.querySelector(`.sor-csuszka ${s}`)!
            if (s === 'input') r.selectNode(e)
            else r.selectNodeContents(e)
            return { s, b: r.getBoundingClientRect() }
          })
          .filter((x) => x.b.width)
        return d.flatMap((x, i) => d.slice(i + 1).filter((y) => x.b.left < y.b.right + 4 && y.b.left < x.b.right + 4 && x.b.top < y.b.bottom - 1 && y.b.top < x.b.bottom - 1).map((y) => `${x.s} ${y.s}`))
      })
      expect(fed, `${mozgas}, ${betu} letters`).toEqual([])
    }
  })

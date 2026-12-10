import { chromium, expect, test, type Page } from '@playwright/test'

// Small touches of 2026-12-07 on the plain pages (the world's own are in e2e/vilag-apro.spec.ts): the link of a row stands as wide as its words, and the selection and the page scrollbar take the palette's tokens;
// and of 2026-12-09 ("B Jelvonal" and the one hand for hover): the scrollbar colours, the room of the bar on every page, the controls' colours that settle in 120 ms, the keyboard ring that snaps in, the demo card's pen rule.
// Observed on computed styles and boxes; the Jelvonal bar, which has no box, on the pixels of a screenshot read back through a canvas.

async function home(page: Page, viewport: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.tkey')).toBeEnabled()
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the link in a data row stands as wide as its words, on the row's baseline (${viewport.width} px)`, async ({ page }) => {
    await home(page, viewport)
    // the "ÁR" row of a card that has no price of its own holds a text link
    const sorok = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('.vf-megallok .vf-adat li > a.lnk')].map((a) => {
        const szo = document.createRange()
        szo.selectNodeContents(a)
        const t = szo.getBoundingClientRect()
        const c = a.parentElement!.querySelector('.vf-cimke-szo')!.getBoundingClientRect()
        return { szelesseg: a.getBoundingClientRect().width, szoSzelesseg: t.width, cimkeKozep: c.top + c.height / 2, szoKozep: t.top + t.height / 2 }
      }),
    )
    expect(sorok.length, 'the plain home page has a row with a text link').toBeGreaterThan(0)
    for (const s of sorok) {
      expect(s.szelesseg, 'the underline stops at the words (it ran across the whole cell, 342 px under a 129 px word)').toBeLessThanOrEqual(s.szoSzelesseg + 2)
      expect(Math.abs(s.cimkeKozep - s.szoKozep), 'the row label stands level with the words of the link').toBeLessThanOrEqual(6)
    }
  })
}

test('the selection is the signal pen at 40 % under the ink', async ({ page }) => {
  await home(page, { width: 1280, height: 900 })
  const mert = await page.evaluate(() => {
    const szin = (token: string, tulajdonsag: 'color' | 'backgroundColor'): string => {
      const e = document.createElement('i')
      e.style[tulajdonsag] = `var(--${token})`
      document.body.append(e)
      const v = getComputedStyle(e)[tulajdonsag]
      e.remove()
      return v
    }
    const h1 = document.querySelector('h1')!
    const sel = getComputedStyle(h1, '::selection')
    return {
      hatter: sel.backgroundColor,
      szoveg: sel.color,
      tinta: szin('tinta', 'color'),
      jel: szin('jel', 'backgroundColor'),
    }
  })
  expect(mert.szoveg, 'the selected text keeps the ink').toBe(mert.tinta)
  // the pen at 40 %: the same channels as --jel, alpha 0.4 (the computed form of a color-mix over transparent)
  const csatornak = (s: string): number[] => (s.match(/[\d.]+/g) ?? []).map(Number)
  const [r, g, b] = csatornak(mert.jel)
  const [sr, sg, sb, sa] = csatornak(mert.hatter)
  const eltes = (a: number, c: number): number => Math.abs(a - c)
  expect(sa, `selection background ${mert.hatter}`).toBeCloseTo(0.4, 1)
  // computed colours are 0-255 for rgb() and 0-1 for color(srgb ...)
  const skala = mert.hatter.startsWith('color(') ? 255 : 1
  expect(eltes(sr * skala, r) + eltes(sg * skala, g) + eltes(sb * skala, b), `selection background ${mert.hatter} against --jel ${mert.jel}`).toBeLessThanOrEqual(3)
})

test('the page scrollbar is the soft ink on a clear track, and keeps the size of the browser\'s own bar (the colours only: a size or a part would move the page\'s breakpoints)', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 800 },
    { width: 430, height: 800 },
  ]) {
    await home(page, viewport)
    const m = await page.evaluate(() => {
      const e = document.createElement('i')
      e.style.color = 'var(--tinta-halk)'
      document.body.append(e)
      const tintaHalk = getComputedStyle(e).color
      e.remove()
      const cs = getComputedStyle(document.documentElement)
      return { szin: cs.scrollbarColor, szelesseg: cs.scrollbarWidth, tintaHalk, kozotte: document.documentElement.clientWidth === innerWidth }
    })
    expect(m.szin, `the thumb is the soft ink (${viewport.width} px)`).toMatch(new RegExp(`^${m.tintaHalk.replace(/[()]/g, '\\$&')}`))
    expect(m.szelesseg, `the size is the browser's own (${viewport.width} px)`).toBe('auto')
    expect(m.kozotte, `the page width is the window width, no reserved gutter (${viewport.width} px)`).toBe(true)
  }
})

test('a short page keeps the room of its bar: the 404 page stands where the other pages stand', async ({}, testInfo) => {
  // a headless browser hides the bars by default and so would show no difference: this browser draws them (the project's own launch options, with that one default taken off)
  const bongeszo = await chromium.launch({ ...testInfo.project.use.launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] })
  try {
    const page = await (await bongeszo.newContext({ viewport: { width: 1440, height: 1200 }, baseURL: String(testInfo.project.use.baseURL) })).newPage()
    const x = async (url: string): Promise<number> => {
      await page.goto(url)
      await page.evaluate(() => document.fonts.ready)
      return page.evaluate(() => Math.round(document.querySelector('h1')!.getBoundingClientRect().left))
    }
    const imprint = await x('/impresszum/')
    const nincs = await x('/404.html')
    const tallPage = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)
    expect(tallPage, 'the 404 page is shorter than the window (that is what is tested)').toBe(false)
    // (a bar-less 404 stood 7.5 px further right, half of the 15 px bar; the two pages' own layouts differ by under a pixel)
    expect(Math.abs(nincs - imprint), `404 h1 (${nincs}) and the imprint h1 (${imprint}) start at the same x`).toBeLessThanOrEqual(2)
  } finally {
    await bongeszo.close()
  }
})

test('where the browser draws a classic bar (Windows, Linux), the bar is the Jelvonal at the browser\'s own width: a hairline rail and a soft-ink pen, the signal pen when held, nothing moves', async ({ baseURL }, testInfo) => {
  // 2026-12-09 "the scrollbar stayed stock in Brave and Edge": the two colours alone kept Chromium's own bar (arrows, the system's shape). This browser draws its bars (the default that hides them is taken off), as Chromium on Windows does.
  const bongeszo = await chromium.launch({ ...testInfo.project.use.launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] })
  try {
    for (const [colorScheme, url] of [['dark', '/adatkezeles/'], ['light', '/munkaim/']] as const) {
      const page = await (await bongeszo.newContext({ viewport: { width: 1280, height: 800 }, colorScheme, reducedMotion: 'reduce', baseURL })).newPage()
      await page.goto(url)
      await page.evaluate(() => document.fonts.ready)
      // the head snippet measured the browser's own bar and gated the parts on it
      const mert = await page.evaluate(() => {
        const r = document.documentElement
        const tok = (v: string): string => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c }
        // a scrolling box of the page (a card), to hold its bar to the same rule
        const doboz = document.createElement('div')
        doboz.id = 'sav-proba'
        doboz.style.cssText = 'position:fixed;left:40px;top:120px;width:200px;height:300px;overflow-y:auto;z-index:99;background:var(--papir)'
        doboz.innerHTML = '<p style="height:900px;margin:0"></p>'
        document.body.append(doboz)
        const meret = () => ({ lap: r.clientWidth, doboz: doboz.clientWidth, h1: document.querySelector('h1')!.getBoundingClientRect().left })
        const vele = meret()
        r.removeAttribute('data-sav')
        const nelkule = meret()
        r.setAttribute('data-sav', '')
        return { sav: r.getAttribute('data-sav'), szelesseg: r.style.getPropertyValue('--sav'), sajat: innerWidth - nelkule.lap, vele, nelkule, halk: tok('--tinta-halk'), jel: tok('--jel') }
      })
      expect(mert.sav, `the parts are on (${colorScheme})`).toBe('')
      expect(mert.sajat, 'the browser draws a classic bar here').toBeGreaterThan(0)
      expect(mert.szelesseg, 'the parts take the measured width of the browser\'s own bar').toBe(`${mert.sajat}px`)
      expect(mert.vele, 'the page, a scrolling box and the heading stand exactly where they stand with the browser\'s own bar').toEqual(mert.nelkule)

      // the pixels (a screenshot read back through a canvas): at rest a pen of 3 px or so in the soft ink, held a wider one in the signal pen
      const keppontok = async (clip: { x: number; y: number; width: number; height: number }): Promise<number[][]> => {
        const kep = (await page.screenshot({ clip })).toString('base64')
        return page.evaluate(async ({ kep, w, h }) => {
          const img = new Image()
          img.src = `data:image/png;base64,${kep}`
          await img.decode()
          const c = new OffscreenCanvas(w, h).getContext('2d')!
          c.drawImage(img, 0, 0)
          const d = c.getImageData(0, 0, w, h).data
          return Array.from({ length: w }, (_, x) => [d[(x + Math.floor(h / 2) * w) * 4], d[(x + Math.floor(h / 2) * w) * 4 + 1], d[(x + Math.floor(h / 2) * w) * 4 + 2]])
        }, { kep, w: clip.width, h: clip.height })
      }
      const rgb = (s: string): number[] => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
      const toll = (sor: number[][], szin: string): number => sor.filter((p) => p.every((v, i) => Math.abs(v - rgb(szin)[i]!) <= 6)).length
      const w = mert.sajat
      // the page's own bar, near its top (the page is at its start, so the thumb is there)
      const nyugalom = await keppontok({ x: 1280 - w, y: 20, width: w, height: 9 })
      expect(toll(nyugalom, mert.halk), `the resting thumb is a pen of the soft ink (${colorScheme}): ${JSON.stringify(nyugalom)}`).toBeGreaterThanOrEqual(2)
      expect(toll(nyugalom, mert.halk), 'and a narrow one').toBeLessThanOrEqual(4)
      await page.mouse.move(1280 - w / 2, 24)
      await expect.poll(async () => toll(await keppontok({ x: 1280 - w, y: 20, width: w, height: 9 }), mert.jel), { message: `the held thumb is the signal pen, wider (${colorScheme})` }).toBeGreaterThanOrEqual(8)
      await page.mouse.move(640, 400)
      // the box's bar: the same pen, its rail one bar-width short of the box's ends
      const doboz = (await page.locator('#sav-proba').boundingBox())!
      const dobozSor = await keppontok({ x: Math.round(doboz.x + doboz.width - w), y: Math.round(doboz.y + w + 10), width: w, height: 9 })
      expect(toll(dobozSor, mert.halk), `the box's thumb is the same pen (${colorScheme}): ${JSON.stringify(dobozSor)}`).toBeGreaterThanOrEqual(2)
      expect(toll(dobozSor, mert.halk)).toBeLessThanOrEqual(4)
      await page.context().close()
    }
  } finally {
    await bongeszo.close()
  }
})

test('where the bars are overlays or hidden (a phone, a Mac, this headless browser), nothing is measured and only the colours are set', async ({ page }) => {
  await home(page, { width: 1280, height: 800 })
  const m = await page.evaluate(() => ({ sav: document.documentElement.hasAttribute('data-sav'), szelesseg: document.documentElement.style.getPropertyValue('--sav'), bar: innerWidth - document.documentElement.clientWidth }))
  expect(m).toEqual({ sav: false, szelesseg: '', bar: 0 })
})

const KEZEK = '.vsav-kulcs, .vf-cta, .nyelv-masik, .tkey, .ank-a, .mb-gomb, .mb-cta, .adl-gomb, .alv-mozgas'

test('the controls that switch on hover settle their colours in 120 ms, and under reduced motion in 120 ms without the ring', async ({ page }) => {
  for (const mozgas of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion: mozgas })
    await page.goto('/munkaim/')
    await page.evaluate(() => document.fonts.ready)
    const mert = await page.evaluate((sel) => {
      const lista = [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getBoundingClientRect().width > 0)
      return lista.map((e) => {
        const s = getComputedStyle(e)
        return { osztaly: e.className, tulajdonsag: s.transitionProperty, ido: s.transitionDuration, kimeneti: s.outlineOffset, ujSzin: s.outlineColor }
      })
    }, KEZEK)
    expect(mert.length, `the subpage has controls of the family (${mozgas})`).toBeGreaterThan(3)
    for (const m of mert) {
      expect(m.tulajdonsag, `${m.osztaly} (${mozgas}) fades its background and border`).toContain('background-color')
      expect(m.tulajdonsag).toContain('border-color')
      expect(m.ido.split(',')[0]!.trim(), `${m.osztaly} (${mozgas}) takes 120 ms`).toBe('0.12s')
      if (mozgas === 'reduce') expect(m.tulajdonsag, `${m.osztaly}: no ring motion under reduced motion`).not.toContain('outline')
    }
  }
})

test('the keyboard ring snaps in from 9 px to 3 px where motion is allowed, and is the plain 3 px ring under reduced motion', async ({ page }) => {
  for (const [mozgas, tav] of [['no-preference', '9px'], ['reduce', '3px']] as const) {
    await page.emulateMedia({ reducedMotion: mozgas })
    await page.goto('/munkaim/')
    await page.evaluate(() => document.fonts.ready)
    const chip = page.locator('.ank-a').first()
    const nyugalom = await chip.evaluate((e) => getComputedStyle(e).outlineOffset)
    expect(nyugalom, `at rest (${mozgas})`).toBe(mozgas === 'reduce' ? '0px' : tav)
    await page.keyboard.press('Tab')
    await chip.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true }))
    await expect.poll(() => chip.evaluate((e) => getComputedStyle(e).outlineOffset), { timeout: 3000 }).toBe('3px')
    const gyuru = await chip.evaluate((e) => ({ szin: getComputedStyle(e).outlineColor, vastagsag: getComputedStyle(e).outlineWidth, stilus: getComputedStyle(e).outlineStyle }))
    expect(gyuru.vastagsag, `ring width (${mozgas})`).toBe('3px')
    expect(gyuru.stilus).toBe('solid')
    expect(gyuru.szin, 'the ring is the link blue, not transparent').not.toBe('rgba(0, 0, 0, 0)')
  }
})

test('M2: a demo card draws a 3 px signal rule down its left edge on hover or keyboard focus, and has none under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/munkaim/')
  await page.evaluate(() => document.fonts.ready)
  const kartya = page.locator('li.bk-k').first()
  await kartya.scrollIntoViewIfNeeded()
  const alap = await kartya.evaluate((e) => {
    const s = getComputedStyle(e, '::before')
    return { kartyaPoz: getComputedStyle(e).position, tartalom: s.content, szel: s.width, poz: s.position, takar: s.opacity, klikk: s.pointerEvents }
  })
  expect(alap.kartyaPoz).toBe('relative')
  expect(alap.tartalom).not.toBe('none')
  expect(alap.szel).toBe('3px')
  expect(alap.poz).toBe('absolute')
  expect(alap.takar, 'invisible at rest').toBe('0')
  expect(alap.klikk, 'never takes a click').toBe('none')
  const dob = await kartya.boundingBox()
  await page.mouse.move(dob!.x + dob!.width / 2, dob!.y + 140)
  await expect.poll(() => kartya.evaluate((e) => getComputedStyle(e, '::before').opacity), { timeout: 3000 }).toBe('1')
  const futas = await kartya.evaluate((e) => ({ nev: getComputedStyle(e, '::before').animationName, ido: getComputedStyle(e, '::before').animationDuration }))
  expect(futas.nev).toBe('al-toll')
  expect(futas.ido).toBe('0.24s')
  // the card did not move
  const utana = await kartya.boundingBox()
  expect(Math.abs(utana!.x - dob!.x) + Math.abs(utana!.y - dob!.y), 'the card stays where it is').toBeLessThan(0.5)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/munkaim/')
  await page.evaluate(() => document.fonts.ready)
  const csokkentett = await page.locator('li.bk-k').first().evaluate((e) => getComputedStyle(e, '::before').content)
  expect(csokkentett, 'no rule at all under reduced motion').toBe('none')
})

import { chromium, expect, test, type Page } from '@playwright/test'

// Small touches of 2026-12-07 on the plain pages (the world's own are in e2e/vilag-apro.spec.ts): the link of a row stands as wide as its words, and the selection and the page scrollbar take the palette's tokens;
// and of 2026-12-09 ("B Jelvonal" and the one hand for hover): the scrollbar parts, the room of the bar on every page, the controls' colours that settle in 120 ms, the keyboard ring that snaps in, the demo card's pen rule.
// Observed on computed styles and boxes, never on screenshots.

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

test('the selection is the signal pen at 40 % under the ink, and the page scrollbar is the soft ink as a pen-stroke on a hairline rail (Firefox: the thin standard bar in the same colours)', async ({ page }) => {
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
      scrollbar: getComputedStyle(document.documentElement).scrollbarColor,
      scrollbarSzelesseg: getComputedStyle(document.documentElement).scrollbarWidth,
      reszek: CSS.supports('selector(::-webkit-scrollbar)'),
      tintaHalk: szin('tinta-halk', 'color'),
      papir: szin('papir', 'backgroundColor'),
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
  if (mert.reszek) {
    // Chrome and Safari draw the parts: the standard properties stay at auto (set, they would switch the parts off); the parts' own rules are read in the next test (a headless browser draws no bar to ask)
    expect(mert.scrollbar).toBe('auto')
  } else {
    expect(mert.scrollbarSzelesseg).toBe('thin')
    expect(mert.scrollbar).toMatch(new RegExp(`^${mert.tintaHalk.replace(/[()]/g, '\\$&')}`))
  }
})

test('below 1280 px the browser keeps the size of its own bar, in the soft ink (the full bar takes 12 px of width, and the breakpoints below are tight)', async ({ page }) => {
  await home(page, { width: 1024, height: 800 })
  const m = await page.evaluate(() => {
    const e = document.createElement('i')
    e.style.color = 'var(--tinta-halk)'
    document.body.append(e)
    const tintaHalk = getComputedStyle(e).color
    e.remove()
    const cs = getComputedStyle(document.documentElement)
    return { szin: cs.scrollbarColor, szelesseg: cs.scrollbarWidth, tintaHalk, kozotte: document.documentElement.clientWidth === innerWidth }
  })
  expect(m.szin, 'the thumb is the soft ink').toMatch(new RegExp(`^${m.tintaHalk.replace(/[()]/g, '\\$&')}`))
  expect(m.szelesseg, 'the size is the browser\'s own').toBe('auto')
  expect(m.kozotte, 'the page width is the window width (no reserved gutter)').toBe(true)
})

test('the thumb is held in the signal pen: the page bar and the scrolling cards (parts: Chrome and Safari)', async ({ page }) => {
  await home(page, { width: 1280, height: 900 })
  const reszek = await page.evaluate(() => CSS.supports('selector(::-webkit-scrollbar)'))
  test.skip(!reszek, 'this browser draws the standard bar, which has no hold state')
  // the headless browser draws no bar to point at, so the rules themselves are read: the held states of both bars say the signal pen, the resting ones the soft ink
  const szabalyok = await page.evaluate(() => {
    const talalt: { sel: string; szoveg: string }[] = []
    const keres = (rules: CSSRuleList): void => {
      for (const r of Array.from(rules)) {
        // (a style rule is a grouping rule too, since nesting: it is read first)
        if (r instanceof CSSStyleRule) {
          if (/scrollbar-(thumb|track)/.test(r.selectorText)) talalt.push({ sel: r.selectorText, szoveg: r.cssText })
        } else if (r instanceof CSSGroupingRule) keres(r.cssRules)
      }
    }
    for (const sheet of Array.from(document.styleSheets)) keres(sheet.cssRules)
    return talalt
  })
  const sinSzabaly = szabalyok.filter((r) => /scrollbar-track/.test(r.sel) && /linear-gradient/.test(r.szoveg) && /:root/.test(r.sel))
  expect(sinSzabaly.length, 'the page bar runs on a hairline rail (a gradient with the soft ink at 40 %)').toBeGreaterThan(0)
  expect(sinSzabaly[0]!.szoveg).toContain('var(--tinta-halk)')
  // (the rules that only change the thumb's size say no colour)
  // (the browser writes `.jel-oldal *::part` as `.jel-oldal ::part`)
  const szinesek = szabalyok.filter((r) => /scrollbar-thumb/.test(r.sel) && /background-color: var\(/.test(r.szoveg))
  const tart = szinesek.filter((r) => /:hover|:active/.test(r.sel))
  const nyugalmi = szinesek.filter((r) => !/:hover|:active/.test(r.sel))
  expect(tart.length, 'held-thumb rules exist').toBeGreaterThan(0)
  for (const r of tart) expect(r.szoveg, `held: ${r.sel}`).toContain('var(--jel)')
  expect(tart.some((r) => /^:root/.test(r.sel)), 'the page bar has one').toBe(true)
  expect(tart.some((r) => /^\.jel-oldal /.test(r.sel)), 'the scrolling cards have one').toBe(true)
  expect(nyugalmi.length).toBeGreaterThan(0)
  for (const r of nyugalmi) expect(r.szoveg, `resting: ${r.sel}`).toContain('var(--tinta-halk)')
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
    expect(nincs, '404 h1 and the imprint h1 start at the same x').toBe(imprint)
  } finally {
    await bongeszo.close()
  }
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

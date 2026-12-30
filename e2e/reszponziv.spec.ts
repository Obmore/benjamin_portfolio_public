import { expect, test, type Page } from '@playwright/test'
import { ALL_PATHS, DEMOS } from './pages'
import { betukBetoltve } from './support/betuk'

// The whole site is responsive (the owner's ask of 2026-12-15; DESIGN.md "Responsive"). Every page, in twelve views from a 320 px phone to a 2560 px screen, with a
// landscape phone and a 200 % zoom (720 × 450 CSS px at device scale 2): no horizontal scroll, every control at least 24 × 24 px (WCAG 2.5.8; a link inside a sentence
// is exempt), text never under the type scale's smallest style (11 px, a demo's invented client look included), and a cable tag on one line
// inside the screen. Then the home sheet's fit: on every screen whose shorter side is at least 600 px the whole sheet, header to title block, shows without a scrollbar.

const NEZETEK = [
  { nev: '320', width: 320, height: 640 },
  { nev: '360', width: 360, height: 740 },
  { nev: '390', width: 390, height: 844 },
  { nev: 'fekvő telefon', width: 844, height: 390 },
  { nev: '200 % nagyítás', width: 720, height: 450, dsf: 2 },
  { nev: '768', width: 768, height: 1024 },
  { nev: '1024', width: 1024, height: 768 },
  { nev: '1280', width: 1280, height: 800 },
  { nev: '1366', width: 1366, height: 657 },
  { nev: '1440', width: 1440, height: 900 },
  { nev: '1920', width: 1920, height: 1080 },
  { nev: '2560', width: 2560, height: 1440 },
] as const

const OLDALAK = [...new Set([...ALL_PATHS, ...Object.keys(DEMOS), '/nincs-ilyen-oldal/'])]

interface Meres {
  tul: number
  kicsi: string[]
  minBetu: number
  minHol: string
  cimkek: string[]
}

function meres(page: Page): Promise<Meres> {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth
    const sel = (e: Element) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')
    const kicsi: string[] = []
    for (const e of document.querySelectorAll('a[href], button, input, select, textarea, summary, [role=button]')) {
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const cs = getComputedStyle(e)
      if (cs.visibility === 'hidden') continue
      // a link inside a sentence is exempt (WCAG 2.5.8 "inline")
      const mondatban = cs.display === 'inline' && /^(P|LI|TD|DD|SPAN|SMALL|EM|STRONG)$/.test(e.parentElement?.tagName ?? '')
      if (!mondatban && (r.height < 24 || r.width < 24)) kicsi.push(`${sel(e)} ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    let minBetu = 99
    let minHol = ''
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (tw.nextNode()) {
      const n = tw.currentNode
      if (!n.textContent?.trim()) continue
      const e = n.parentElement
      if (!e || e.closest('svg')) continue
      if (!e.getBoundingClientRect().width) continue
      const f = parseFloat(getComputedStyle(e).fontSize)
      if (f < minBetu) {
        minBetu = f
        minHol = sel(e)
      }
    }
    const cimkek: string[] = []
    for (const c of document.querySelectorAll<HTMLElement>('.cimke')) {
      const r = c.getBoundingClientRect()
      if (!r.width) continue
      const egySor = getComputedStyle(c).whiteSpace === 'nowrap'
      if (c.scrollWidth > c.clientWidth + 1 || r.right > W + 1 || (egySor && r.height > 60)) cimkek.push(`${(c.textContent ?? '').trim().slice(0, 40)} (${Math.round(r.right)} > ${W})`)
    }
    return { tul: document.documentElement.scrollWidth - W, kicsi, minBetu, minHol, cimkek }
  })
}

for (const n of NEZETEK) {
  test(`every page at ${n.nev}: no sideways scroll, 24 px targets, the smallest text style, tags inside the screen`, async ({ browser }) => {
    test.setTimeout(120_000)
    const mobil = n.width < 500 || n.height < 500
    const context = await browser.newContext({
      viewport: { width: n.width, height: n.height },
      deviceScaleFactor: 'dsf' in n ? n.dsf : 1,
      hasTouch: n.width < 1100 && !('dsf' in n),
      isMobile: mobil && !('dsf' in n),
    })
    const page = await context.newPage()
    const hibak: string[] = []
    for (const ut of OLDALAK) {
      await page.goto(ut, { waitUntil: 'load' })
      await betukBetoltve(page)
      const m = await meres(page)
      if (m.tul > 0) hibak.push(`${ut}: scrolls sideways by ${m.tul} px`)
      if (m.kicsi.length) hibak.push(`${ut}: small targets ${m.kicsi.slice(0, 4).join(', ')}`)
      if (m.minBetu < 11) hibak.push(`${ut}: ${m.minBetu} px text at ${m.minHol}`)
      if (m.cimkek.length) hibak.push(`${ut}: tag does not fit: ${m.cimkek.join(', ')}`)
    }
    await context.close()
    expect(hibak).toEqual([])
  })
}

// ---------- the home sheet fits the screen ----------
const KIFER = [
  [1280, 631],
  [1366, 657],
  [1536, 730],
  [1440, 789],
  [1440, 860],
  [1920, 955],
  [2560, 1305],
  [1024, 704],
  [820, 1106],
  [1100, 600],
  [768, 954],
  [912, 1300],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  // the link preview's size and two neighbours: the longer English sentence ran the doors into the title block here
  [1200, 630],
  [1280, 640],
  [1200, 700],
] as const

test.describe('the home sheet fits the screen', () => {
  for (const [ut, width, height] of ['/', '/en/'].flatMap((u) => KIFER.map(([w, h]) => [u, w, h] as const))) {
    test(`${ut} ${width}×${height}: header to title block without a scrollbar, the drawing's box has room, no text under its style`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto(ut)
      await betukBetoltve(page)
      const m = await page.evaluate(() => {
        const d = document.documentElement
        const ml = document.querySelector('.ml')!.getBoundingClientRect()
        const keret = document.querySelector('.rajz-keret')!.getBoundingClientRect()
        const betu = [...document.querySelectorAll('.muhely *')]
          .filter((e) => !e.closest('svg') && e.getBoundingClientRect().width && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent?.trim()))
          .map((e) => parseFloat(getComputedStyle(e).fontSize))
        // nothing of the stage runs past it (into the title block) and the drawing overlaps neither the sentence nor the doors: a fixed-height grid
        // does not grow the page when its content is too tall, so the scroll height alone would not see it
        const szinpad = document.querySelector('.szinpad')!.getBoundingClientRect()
        const doboz = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const kilog = ['.hos', '.tetelek', '.rajz-keret'].filter((s) => doboz(s).bottom > szinpad.bottom + 0.5)
        const fed = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
        const atfed = ['.hos', '.tetelek'].filter((s) => fed(doboz(s), keret))
        return { le: d.scrollHeight - innerHeight, oldalra: d.scrollWidth - d.clientWidth, alja: ml.bottom - innerHeight, keret: [keret.width, keret.height], min: Math.min(...betu), kilog, atfed }
      })
      expect(m.kilog, 'runs past the stage into the title block').toEqual([])
      expect(m.atfed, 'the drawing overlaps').toEqual([])
      expect(m.le, 'vertical over-scroll').toBeLessThanOrEqual(0)
      expect(m.oldalra, 'sideways').toBeLessThanOrEqual(0)
      expect(m.alja, 'title block inside the screen').toBeLessThanOrEqual(0.5)
      expect(Math.min(...m.keret), "the drawing's box").toBeGreaterThan(160)
      expect(m.min).toBeGreaterThanOrEqual(11)
    })
  }

  test('a big screen grows the sheet (h1 over 48 px at 1920 × 1080)', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/')
    const h1 = await page.locator('h1').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(h1).toBeGreaterThan(48)
    expect(h1).toBeLessThanOrEqual(72)
  })

  test('the reference sheet (1440 × 860) has the 48 px h1', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 860 })
    await page.goto('/')
    await expect(page.locator('h1')).toHaveCSS('font-size', '48px')
  })

  test('a phone and a 200 % zoom scroll in the flowing layout, never clip', async ({ browser }) => {
    for (const [width, height, dsf] of [
      [390, 844, 3],
      [720, 450, 2],
    ] as const) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf })
      const page = await context.newPage()
      await page.goto('/')
      const m = await page.evaluate(() => ({
        le: document.documentElement.scrollHeight - innerHeight,
        rejt: [...document.querySelectorAll('.muhely, .szinpad, main')].map((e) => getComputedStyle(e).overflowY).filter((o) => o !== 'visible'),
      }))
      expect(m.le).toBeGreaterThan(0)
      expect(m.rejt).toEqual([])
      await context.close()
    }
  })
})

// The contact sheet fits the screen as the home sheet does (the owner's ask of 2026-12-16: "a kapcsolat oldal is férjen ki egy oldalra rezponzívan, telón persze nem kell"):
// on the same screens, header to title block without a scrollbar, in both languages; a phone scrolls in one column.
test.describe('the contact sheet fits the screen', () => {
  // the last three: low windows where the address stands under the title, not beside it (the review of 2026-12-22 found the reply time on the English title there)
  for (const [width, height] of [...KIFER, [1100, 640], [1200, 660], [1280, 670]] as const) {
    test(`${width}×${height}: /kapcsolat/ and /en/contact/ show header to title block without a scrollbar`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      for (const ut of ['/kapcsolat/', '/en/contact/']) {
        await page.goto(ut)
        await betukBetoltve(page)
        const m = await page.evaluate(() => {
          const d = document.documentElement
          const betu = [...document.querySelectorAll('main *')]
            .filter((e) => e.getBoundingClientRect().width && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent?.trim()))
            .map((e) => parseFloat(getComputedStyle(e).fontSize))
          // the bodies of the blocks (each block's second child) on one row of the grid start on one line however their headings wrap (the review of 2026-12-16)
          const tetek = [...document.querySelectorAll('.kapcs-racs > div > :nth-child(2)')].map((e) => Math.round(e.getBoundingClientRect().top))
          const sorok = innerWidth >= 1000 ? [tetek] : [tetek.slice(0, 2), tetek.slice(2)]
          return {
            le: d.scrollHeight - innerHeight,
            oldalra: d.scrollWidth - d.clientWidth,
            alja: document.querySelector('.ml')!.getBoundingClientRect().bottom - innerHeight,
            min: Math.min(...betu),
            // the mail address on one line (it never breaks after the @ on a screen wider than a phone)
            cimSorai: document.querySelector('.kapcs-email a > span')!.getClientRects().length,
            // the reply time lies on nothing: neither on the title nor on the back link nor on the address
            valaszon: ['.kapcs h1', '.kapcs .vissza', '.kapcs-email a'].filter((s) => {
              const a = document.querySelector('.kapcs-valasz')!.getBoundingClientRect()
              const b = document.querySelector(s)!.getBoundingClientRect()
              return a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1
            }),
            // nor does the copy button, which shares the row with the reply time on a low screen
            gombon: ['.kapcs h1', '.kapcs .vissza', '.kapcs-email a', '.kapcs-valasz'].filter((s) => {
              const a = document.querySelector('.kapcs-email .masolas')!.getBoundingClientRect()
              const b = document.querySelector(s)!.getBoundingClientRect()
              return a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1
            }),
            elcsuszik: sorok.map((r) => Math.max(...r) - Math.min(...r)),
          }
        })
        expect(m.le, `${ut}: vertical over-scroll`).toBeLessThanOrEqual(0)
        expect(m.oldalra, `${ut}: sideways`).toBeLessThanOrEqual(0)
        expect(m.alja, `${ut}: title block inside the screen`).toBeLessThanOrEqual(0.5)
        expect(m.min, ut).toBeGreaterThanOrEqual(11)
        expect(m.cimSorai, `${ut}: the mail address on one line`).toBe(1)
        expect(m.valaszon, `${ut}: the reply time lies on`).toEqual([])
        expect(m.gombon, `${ut}: the copy button lies on`).toEqual([])
        expect(Math.max(...m.elcsuszik), `${ut}: the blocks' bodies start on one line`).toBeLessThanOrEqual(1)
      }
    })
  }

  test('a phone scrolls the contact page in one column, in the page order', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/kapcsolat/')
    const m = await page.evaluate(() => ({
      le: document.documentElement.scrollHeight - innerHeight,
      bal: ['.kapcs-uzenet', '.kapcs-rolam', '.kapcs-hogyan', '.kapcs-partner'].map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().left)),
    }))
    expect(m.le).toBeGreaterThan(0)
    expect(new Set(m.bal).size).toBe(1)
  })
})

// From 600 to 1099 px the title block is a band on the home page and the contact sheet: the first cell, then two tidy rows (Készítette | Jelmondat over Dokumentumok | Lap),
// no cell alone on a row and no empty bordered gap, the first cell's caption on the first row's line (the review of 2026-12-16 found Lap alone and an empty cell at 768 and 1024 px).
test.describe('the title block band below 1100 px', () => {
  for (const [w, h] of [[600, 900], [768, 1024], [1024, 768], [1099, 800]] as const) {
    for (const ut of ['/', '/kapcsolat/', '/en/contact/'] as const) {
      test(`${ut} at ${w}×${h}: two tidy rows beside the first cell`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h })
        await page.goto(ut)
        await betukBetoltve(page)
        const m = await page.evaluate(() => {
          const r = (s: string) => document.querySelector(s)!.getBoundingClientRect()
          const [elso, tabla, kesz, jel, lapok, lap] = ['.ml-elso', '.ml-tabla', '.ml-keszitette', '.ml-jelmondat', '.ml-lapok', '.ml-lap'].map(r)
          // the first cell shows "Kelt" or, on the home page where something moves, the motion switch: its top stands on the first row's caption line
          const elsoTeteje = [...document.querySelectorAll('.ml-elso > *')].map((e) => e.getBoundingClientRect()).find((b) => b.height)!.top
          return {
            sor1: [kesz.top, jel.top].map(Math.round), sor2: [lapok.top, lap.top].map(Math.round),
            balrol: Math.round(kesz.left - elso.right), jobbra: Math.round(tabla.right - Math.max(jel.right, lap.right)), alul: Math.round(tabla.right - lap.right),
            kelt: Math.round(elsoTeteje - document.querySelector('.ml-keszitette .ml-cimke')!.getBoundingClientRect().top),
          }
        })
        expect(new Set(m.sor1).size, 'Készítette and Jelmondat on one row').toBe(1)
        expect(new Set(m.sor2).size, 'Dokumentumok and Lap on one row').toBe(1)
        expect(m.sor2[0]).toBeGreaterThan(m.sor1[0])
        expect(Math.abs(m.balrol), 'no gap after the first cell').toBeLessThanOrEqual(1)
        expect(Math.abs(m.jobbra), 'the rows reach the right edge').toBeLessThanOrEqual(1)
        expect(Math.abs(m.alul), 'Lap ends the second row').toBeLessThanOrEqual(1)
        expect(Math.abs(m.kelt), "the first cell's caption on the first row's line").toBeLessThanOrEqual(2)
      })
    }
  }
})

// The header stays inside its band. From 1100 px the sheet's frame hairline runs 12 px inside the top edge (zone numbers above it): the header's controls (mark, parts, the Kapcsolat tag,
// HU · EN) must stand below that line and above the header's own bottom rule, in every height (a 56 px header let the 40 px tag cross the hairline on a 1536 × 864 screen, 2026-12-15).
test.describe('the header band', () => {
  for (const [w, h] of [[1100, 600], [1280, 720], [1366, 657], [1366, 768], [1440, 860], [1536, 864], [1600, 900], [1920, 1080], [2560, 1440]] as const) {
    for (const ut of ['/', '/mernoki/', '/kapcsolat/'] as const) {
      test(`${ut} at ${w}×${h}: nothing in the header crosses the frame line or the header's bottom`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h })
        await page.goto(ut)
        await betukBetoltve(page)
        const m = await page.evaluate(() => {
          const kopf = document.querySelector('header')!.getBoundingClientRect()
          return [...document.querySelectorAll('header a, header button')].map((e) => {
            const r = e.getBoundingClientRect()
            return { nev: (e.textContent ?? '').trim().slice(0, 20), top: r.top, bottom: r.bottom, kopfAlja: kopf.bottom }
          }).filter((x) => x.bottom > x.top)
        })
        expect(m.length).toBeGreaterThan(3)
        for (const x of m) {
          expect(x.top, `${x.nev}: the top is below the frame line (12 px + its 1 px)`).toBeGreaterThanOrEqual(13)
          expect(x.bottom, `${x.nev}: the bottom is above the header's bottom rule`).toBeLessThanOrEqual(x.kopfAlja)
        }
      })
    }
  }
})

// At 1100-1339 px the five documents did not fit on one row, and what wrapped stood out of the title block's grid (found 2026-12-29). The English page has three: there one row is enough, and a
// second one runs into the line of proof above it.
test('the home title block keeps its cells in two rows or one, clear of the text above it, the sheet number beside the documents', async ({ page }) => {
  const hiba: string[] = []
  for (const ut of ['/', '/en/']) {
    await page.goto(ut)
    await betukBetoltve(page)
    for (const w of [1100, 1200, 1280, 1339, 1340, 1366, 1440, 1600])
      for (const h of [600, 719, 720, 800, 900]) {
        await page.setViewportSize({ width: w, height: h })
        const [lapok, lap, tabla, ajtok, biz] = await page.evaluate(() =>
          ['.ml-lapok', '.ml-lap', '.ml-tabla', '.ajtok', '.bizonyitek'].map((s) => document.querySelector(s)!.getBoundingClientRect().toJSON() as DOMRect),
        )
        if (Math.abs(lapok.top - lap.top) > 1 || Math.abs(lap.right - tabla.right) > 1) hiba.push(`${ut} ${w}x${h}: ${lapok.top}/${lap.top}, ${lap.right}/${tabla.right}`)
        if (Math.max(ajtok.bottom, biz.bottom) > tabla.top) hiba.push(`${ut} ${w}x${h}: the text (${Math.max(ajtok.bottom, biz.bottom)}) runs into the title block (${tabla.top})`)
      }
  }
  expect(hiba).toEqual([])
})

// "off-the-shelf" stood alone on a line of the English main sentence at every width: the rule that sets the sentence as a block caught the compound's own span too (found 2026-12-29).
test('a compound of the main sentence stays whole and in its line', async ({ page }) => {
  await page.goto('/en/')
  await betukBetoltve(page)
  const szo = page.locator('h1 .nb')
  await expect(szo).toHaveText(['off-the-shelf'])
  await expect(szo).toHaveCSS('display', 'inline')
  for (const w of [360, 390, 768, 844, 1100, 1280, 1440]) {
    await page.setViewportSize({ width: w, height: 800 })
    expect(await szo.evaluate((e) => e.getClientRects().length), `${w} px`).toBe(1)
  }
})

test('on a phone the drawing under the sentence does not cover it: the words can be selected and the list pressed', async ({ page }) => {
  for (const width of [320, 390, 500]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const fedi = await page.evaluate(() =>
      ['.hos-lead', '.ajto a'].filter((s) => {
        const e = document.querySelector(s)!
        e.scrollIntoView({ block: 'center' })
        const r = e.getBoundingClientRect()
        return [0.1, 0.5, 0.9].some((k) => !e.contains(document.elementFromPoint(r.left + 20, r.top + r.height * k)))
      }),
    )
    expect(fedi, `${width} px`).toEqual([])
  }
})

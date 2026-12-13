import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { KARTYA_SORREND, KARTYA_SZOVEG } from '../src/content/bemutatok'
import { kartyaSzovegek } from '../src/content/bemutatok-kartya'
import { KALAND } from '../src/content/kaland'
import { MEGALLOK, MEGALLO_P, type MegalloId } from '../src/site/vilag-fooldal/utvonal'

// Stage 3 of the world home page: the information panels and their rhythm. The stops are the stage-1 sections
// (src/site/fooldal/VilagMegallok.tsx and the Nyitás and Kapcsolat sections); their layout is in the page's own stylesheet (fooldal/vilag-elrendezes.css),
// so it is there from the first paint. Chromium on SwiftShader, the world admitted through the CI hook, as in e2e/vilag-fooldal.spec.ts.
test.describe.configure({ timeout: 240_000 })

/** The panels: the label of each of the stops Bemutatók, Eset, Bizonyíték and Bizalom, and the one page section that is a panel in world mode (the opening is a first screen, not a sticky panel). */
const PANEL = '.vf-panel, #kapcsolat > .in'

// Window.__vilagProba and Window.__vilagFooldal are declared by e2e/vilag-fooldal.spec.ts (one global declaration for the e2e project).

async function vilagNyit(page: Page, elotte?: (page: Page) => Promise<void>): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await elotte?.(page)
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The visible text of main (what a sighted reader and, as the hidden parts are display: none, a screen reader get). */
const fooSzoveg = (page: Page) => page.locator('main#tartalom').evaluate((m) => (m as HTMLElement).innerText.replace(/\s+/g, ' '))
const ny = (s: string) => s.replace(/\s+/g, ' ')
const elofordul = (szoveg: string, minta: string) => szoveg.split(ny(minta)).length - 1

/**
 * Opacity, no backdrop filter, no clipping, and axe colour contrast of every panel in the theme the page is in. Every panel is a stop's label now: the label layer fades the labels of the
 * stops the visitor is not at (that opacity is the layer's, not the label's), so the check takes the fading off while it reads, and puts it back.
 */
async function panelekFedok(page: Page): Promise<void> {
  await page.evaluate(() => document.documentElement.classList.remove('vf-cimkek'))
  try {
    await panelekFedokMost(page)
  } finally {
    await page.evaluate(() => document.documentElement.classList.add('vf-cimkek'))
  }
}

async function panelekFedokMost(page: Page): Promise<void> {
  const panelek = await page.locator(PANEL).evaluateAll((els) =>
    els.map((e) => {
      const s = getComputedStyle(e)
      return { hatter: s.backgroundColor, szuro: s.backdropFilter, tulcsord: s.overflow, attetszo: s.opacity }
    }),
  )
  // one panel per stop after the opening: the label of each of the five stops with a label, and the Kapcsolat section
  expect(panelek).toHaveLength(MEGALLOK.length - 1)
  for (const p of panelek) {
    expect(p.hatter).toMatch(/^rgb\(/) // rgb(), not rgba(): alpha 1
    expect(p.szuro === 'none' || p.szuro === '').toBe(true)
    expect(p.tulcsord).toBe('visible')
    expect(p.attetszo).toBe('1')
  }
  const r = await new AxeBuilder({ page }).include('.vf-megallok').include('#kapcsolat').withRules(['color-contrast']).analyze()
  expect(r.violations).toEqual([])
}

// One world load for every wide-screen check (each world load is the costly part on the CI's software renderer).
test('wide screen: stops in order, one fact once, opaque panels with contrast, gaps between stops, the camera at each chapter', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number }
    w.__cls = 0
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await vilagNyit(page, (p) => p.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' }))

  await test.step('no layout jump on load: the world layout is there from the first paint (CLS <= 0.1)', async () => {
    await page.waitForTimeout(1_000) // the world's first frame plus one second
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThanOrEqual(0.1)
  })

  await test.step('the stops are in route order, each with one heading, one H1', async () => {
    const ids = await page.locator('main#tartalom [data-vilag-megallo]').evaluateAll((els) => els.map((e) => e.getAttribute('data-vilag-megallo')))
    expect(ids).toEqual([...MEGALLOK])
    await expect(page.locator('h1')).toHaveCount(1)
    for (const id of MEGALLOK.slice(1)) await expect(page.locator(`[data-vilag-megallo="${id}"] h2`)).toHaveCount(1)
  })

  await test.step('opaque, unclipped panels pass axe contrast (light)', () => panelekFedok(page))

  await test.step('at each chapter the camera is at that chapter while its panel is in view', async () => {
    for (const id of ['bemutatok', 'honlap'] as const) {
      await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
      await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.aktualis()), { timeout: 30_000 }).toBe(id)
      // the stop is current as soon as the smooth scroll passes the midpoint; the panel is in view once the scroll has ended
      await expect
        .poll(async () => {
          const r = await page.locator(`#vilag-${id} .vf-panel`).boundingBox()
          return r !== null && r.y >= 0 && r.y + r.height <= 720
        }, { timeout: 30_000, message: `the ${id} panel is in view` })
        .toBe(true)
    }
  })

  // The old rhythm (a gap after each panel where no panel is in view) gave way on 2026-12-01 to the label layer (owner decision "A munkák a világban"): the current stop's label is pinned
  // in a room of its own and the world draws its object beside it, never under it. e2e/vilag-fooldal.spec.ts checks that at every stop.

  await test.step('one fact, one place: the simulated-data notice once, every card string of the build in the Bemutatók panel', async () => {
    for (const d of await page.locator('.vf-reszlet').all()) await d.evaluate((e) => ((e as HTMLDetailsElement).open = true))
    // the Eset game block (the sentences about the mosaic's size are in it) is shut at first in the world's accordion: opened here, the test is about where the text stands, not about what a visitor has opened
    await page.locator('#vilag-honlap .vf-szakasz-gomb[aria-expanded="false"]').evaluateAll((els) => els.forEach((e) => (e as HTMLElement).click()))
    // the Bemutatók rows are the world's accordion, one open at a time: each is read while it is open (a shut row's text is display: none, not on the screen). The Gépadatok row starts open, so a click would shut it.
    const sorok: string[] = []
    for (const g of await page.locator('#vilag-bemutatok .vf-szakasz-gomb').all()) {
      if ((await g.getAttribute('aria-expanded')) === 'false') await g.click()
      await expect(g).toHaveAttribute('aria-expanded', 'true')
      sorok.push(await page.locator('#vilag-bemutatok').evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ')))
    }
    const szoveg = await fooSzoveg(page)
    // once in the Bemutatók note under the demos and once in the Bizonyíték row of the same demo (each notice stands next to the demo it is about)
    expect(elofordul(szoveg, KALAND.gepadat.szimulalt)).toBe(2)
    // the small labels of a card are set in capitals (innerText gives them as drawn), so the comparison ignores case. In the docked column the page's lead is replaced by the world's own (the rows are not cards)
    // and the new demo's mark is drawn from the heading's `data-uj` (generated content: not in the text; e2e/vilag-bemutatok.spec.ts checks it)
    const bemutatok = `${szoveg} ${sorok.join(' ')}`.toLowerCase()
    expect(bemutatok).toContain(ny(KARTYA_SZOVEG.bevezetoVilag).toLowerCase())
    for (const s of kartyaSzovegek(KARTYA_SORREND).filter((x) => x !== KARTYA_SZOVEG.bevezeto && x !== KARTYA_SZOVEG.uj)) expect(bemutatok, `the card string "${s}"`).toContain(ny(s).toLowerCase())
    for (const s of [KALAND.gepadat.feliratok.szeles, KALAND.gepadat.feliratok.magas]) expect(elofordul(szoveg, s)).toBe(1)
  })
})

test('dark theme: opaque, unclipped panels pass axe contrast', async ({ page }) => {
  await vilagNyit(page, (p) => p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' }))
  await panelekFedok(page)
})

/** Waits until the stop's label is pinned, the world has the stop's object on screen (every stop has one) and the camera is at the stop; returns the label, the object and the world's frame. */
async function telefonCimke(page: Page, id: MegalloId) {
  type D = { x0: number; y0: number; x1: number; y1: number }
  let ki: { cimke: D; doboz: D | null; keret: D | null; savAlja: number } | null = null
  let elozo = ''
  await expect
    .poll(
      async () => {
        ki = await page.evaluate(
          ({ m, cel }) => {
            const a = window.__vilagFooldal?.vilag()?.allapot()
            const el = document.querySelector<HTMLElement>(`[data-vilag-megallo="${m}"] .vf-cimke`)
            const t = a?.targyak.find((x) => x.id === m) ?? null
            if (!a || !el || el.dataset.cimke !== 'be' || !t || Math.abs(a.p - cel) > 1e-3) return null
            if (!a.keret || Object.values(a.keret).some((v) => Math.abs(v - Math.round(v)) > 1e-6)) return null
            const r = el.getBoundingClientRect()
            return { cimke: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }, doboz: t ? t.doboz : null, keret: a.keret, savAlja: document.querySelector('[data-vilag-sav]')?.getBoundingClientRect().bottom ?? 0 }
          },
          { m: id, cel: MEGALLO_P[id] },
        )
        // at rest: the same answer on two reads (the label is placed one frame after the world's boxes change)
        const most = JSON.stringify(ki)
        const all = ki !== null && most === elozo
        elozo = most
        return all ? 'kitett' : 'meg nem'
      },
      { timeout: 45_000, message: `the label of ${id} is pinned` },
    )
    .toBe('kitett')
  return ki!
}

test('on a phone each label stands in the band at the bottom, off its object, the world keeps the room above it, the details are closed, nothing overflows', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await vilagNyit(page)
  for (const d of await page.locator('.vf-reszlet').all()) expect(await d.evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false)
  for (const id of ['bemutatok', 'honlap', 'kapcsolat'].filter((x) => MEGALLOK.includes(x as MegalloId)) as MegalloId[]) {
    await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
    const c = await telefonCimke(page, id)
    const ki = JSON.stringify(c)
    expect(Math.abs(c.cimke.y1 - (740 - 16)), `${id}: the label ends 16 px above the bottom: ${ki}`).toBeLessThanOrEqual(1)
    expect(c.cimke.y0, `${id}: below the control bar: ${ki}`).toBeGreaterThanOrEqual(c.savAlja - 0.5)
    const f = c.keret!
    expect(f.y1 - f.y0, `${id}: the world keeps at least a third of the room under the bar: ${ki}`).toBeGreaterThanOrEqual((740 - c.savAlja) / 3 - 1)
    if (c.doboz) {
      const d = c.doboz
      const fedi = c.cimke.x0 < d.x1 - 0.5 && d.x0 < c.cimke.x1 - 0.5 && c.cimke.y0 < d.y1 - 0.5 && d.y0 < c.cimke.y1 - 0.5
      expect(fedi, `${id}: the label does not cover its object: ${ki}`).toBe(false)
    }
  }
  const m = await page.evaluate(() => ({ g: document.documentElement.scrollWidth, s: document.documentElement.clientWidth }))
  expect(m.g).toBeLessThanOrEqual(m.s)
})
test('the plain page shows the four stops as ordinary sections, in order, without the world-only parts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)vilag-var(\s|$)/)
  await expect(page.locator('.vf-megallok')).toBeVisible()
  const ids = ['bemutatok', 'honlap', 'bizonyitek', 'bizalom']
  for (const id of ids) {
    const szakasz = page.locator(`.vf-megallo[data-vilag-megallo="${id}"]`)
    await expect(szakasz, `${id} is a section of the plain page`).toBeVisible()
    await expect(szakasz.locator('h2')).toBeVisible()
  }
  // in reading order, after the opening and before the plain page's own sections and the contact end
  const sorrend = await page.evaluate(() =>
    ['#nyitas', ...['bemutatok', 'honlap', 'bizonyitek', 'bizalom'].map((id) => `.vf-megallo[data-vilag-megallo="${id}"]`), '#kapcsolat'].map((q) => document.querySelector(q)!.getBoundingClientRect().top + window.scrollY),
  )
  expect([...sorrend].sort((x, y) => x - y)).toEqual(sorrend)
  // the parts that only explain the world's picture stay hidden: the Honlap game control and the sentences about the mosaic
  for (const el of await page.locator('.vf-megallok [data-vilag-csak]').all()) await expect(el).toBeHidden()
  await expect(page.locator('#vilag-honlap .vf-honlap')).toBeHidden()
  // one card is open (Gépadatok): its mail button is a link. The other three stay shut, and each still shows its try link. The package sentence left this section and stays in Partnerek.
  await expect(page.locator('#vilag-bemutatok .vf-kartya').first()).toHaveAttribute('id', 'vilag-bemutato-adatgyujto')
  await expect(page.locator('#vilag-bemutato-adatgyujto .vf-cta')).toBeVisible()
  await expect(page.locator('#vilag-bemutato-adatgyujto .vf-kartya-szov')).not.toHaveAttribute('data-zarva')
  for (const id of ['termekoldal-ellenorzo', 'kezikonyv', 'lapszabaszat']) {
    await expect(page.locator(`#vilag-bemutato-${id} .vf-kartya-szov`)).toHaveAttribute('data-zarva', '')
    await expect(page.locator(`#vilag-bemutato-${id} .vf-cta`)).toBeHidden()
    await expect(page.locator(`#vilag-bemutato-${id} .vf-kartya-akciok .lnk`)).toBeVisible()
  }
  await expect(page.locator('#vilag-bemutatok')).not.toContainText('Egy konkrét feladathoz')
  await expect(page.locator('#partnerek .offtxt')).toContainText('Egy konkrét feladathoz')
  // the Példa stop: the result row is open, the challenge and the solution stay shut, and the mail button and the live link stay
  const sorok = page.locator('#vilag-honlap .vf-sor')
  await expect(sorok).toHaveCount(3)
  await expect(sorok.nth(0)).toHaveJSProperty('open', false)
  await expect(sorok.nth(1)).toHaveJSProperty('open', false)
  await expect(sorok.nth(2)).toHaveJSProperty('open', true)
  await expect(sorok.nth(0).locator('p')).toBeHidden()
  await expect(sorok.nth(2).locator('p')).toBeVisible()
  await expect(page.locator('#vilag-honlap .vf-cta')).toBeVisible()
  await expect(page.locator('#vilag-honlap .vf-kartya-akciok .lnk')).toBeVisible()
  await expect(page.locator('#munkak')).toBeVisible()
})
test('the plain Munkák stop opens the first area and keeps the other on the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const teruletek = page.locator('#vilag-bizonyitek .vf-terulet')
  await expect(teruletek).toHaveCount(2)
  const nyitott = teruletek.first()
  const zart = teruletek.nth(1)
  await expect(nyitott).not.toHaveAttribute('data-zarva')
  await expect(zart).toHaveAttribute('data-zarva', '')
  await expect(nyitott.locator(':scope > .vf-jegyzet')).toBeVisible()
  await expect(nyitott.locator('li[data-munka]').first()).toHaveAttribute('data-munka', 'adatgyujto')
  await expect(zart.locator('h3')).toBeVisible()
  await expect(zart.locator('li[data-munka]').first()).toHaveAttribute('data-munka', 'lelek-es-nyelv')
  const linkek = zart.locator('.vf-bizonyitekok a')
  await expect(linkek).toHaveCount(2)
  for (const link of await linkek.all()) {
    await expect(link).toBeVisible()
    const doboz = await link.boundingBox()
    expect(doboz?.height ?? 0).toBeGreaterThanOrEqual(24)
  }
  const rejtettMondatok = zart.locator(':scope > p:not(.vf-cimke-szo)')
  await expect(rejtettMondatok).toHaveCount(2)
  for (const mondat of await rejtettMondatok.all()) await expect(mondat).toBeHidden()
  await expect(page.locator('#vilag-bizonyitek .vf-zaro')).toBeHidden()
})
test('the plain page has no horizontal overflow with the stops at 360, 390 and 768 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [360, 390, 768]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const m = await page.evaluate(() => ({ g: document.documentElement.scrollWidth, s: document.documentElement.clientWidth }))
    expect(m.g, `${width}px`).toBeLessThanOrEqual(m.s)
  }
})

import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { KALAND as KALAND_ALAP } from '../src/content/kaland'
import { GEPADAT_SOROK } from '../src/content/panelek'
import { PALYAZAT } from '../src/content/palyazat'
import { MEGALLOK, MUNKA_MEGALLOK } from '../src/site/vilag-fooldal/utvonal'
// the Pályázat chapter left KALAND for src/content/palyazat.ts, the build switch; the tests below read it as KALAND.palyazat as before
const KALAND = { ...KALAND_ALAP, palyazat: PALYAZAT }

// Stage 3 of the world home page: the information panels and their rhythm (docs/vilag-panelek.md §8). The stops are the stage-1 sections
// (src/site/fooldal/VilagMegallok.tsx and the Nyitás, Partnerek, Kapcsolat sections); their layout is in the page's own stylesheet (fooldal/vilag-elrendezes.css),
// so it is there from the first paint. Chromium on SwiftShader, the world admitted through the CI hook, as in e2e/vilag-fooldal.spec.ts.
test.describe.configure({ timeout: 240_000 })

/** The panels: the four chapter panels, the works' labels and the two page sections that are panels in world mode (the opening is a first screen, not a sticky panel). */
const PANEL = '.vf-panel, #partnerek > .in, #kapcsolat > .in'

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

/** Opacity, no backdrop filter, no clipping, and axe colour contrast of every panel in the theme the page is in. */
async function panelekFedok(page: Page): Promise<void> {
  const panelek = await page.locator(PANEL).evaluateAll((els) =>
    els.map((e) => {
      const s = getComputedStyle(e)
      return { hatter: s.backgroundColor, szuro: s.backdropFilter, tulcsord: s.overflow, attetszo: s.opacity }
    }),
  )
  // the four chapter panels, the two page sections, and one label per work (each work's label is a panel while the label layer does not pin it)
  expect(panelek).toHaveLength(6 + MUNKA_MEGALLOK.length)
  for (const p of panelek) {
    expect(p.hatter).toMatch(/^rgb\(/) // rgb(), not rgba(): alpha 1
    expect(p.szuro === 'none' || p.szuro === '').toBe(true)
    expect(p.tulcsord).toBe('visible')
    expect(p.attetszo).toBe('1')
  }
  const r = await new AxeBuilder({ page }).include('.vf-megallok').include('#partnerek').include('#kapcsolat').withRules(['color-contrast']).analyze()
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
    await page.waitForTimeout(1_000) // the world's first frame plus one second (docs/vilag-panelek.md §8 test 12)
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThanOrEqual(0.1)
  })

  await test.step('the stops are in route order, each with one heading, one H1', async () => {
    const ids = await page.locator('main#tartalom [data-vilag-megallo]').evaluateAll((els) => els.map((e) => e.getAttribute('data-vilag-megallo')))
    expect(ids).toEqual([...MEGALLOK])
    await expect(page.locator('h1')).toHaveCount(1)
    // a work's stop is one article of the works section (its h2 is the section's): its heading is an h3
    for (const id of MEGALLOK.slice(1)) await expect(page.locator(`[data-vilag-megallo="${id}"] ${id.startsWith('munka-') ? 'h3' : 'h2'}`)).toHaveCount(1)
  })

  await test.step('opaque, unclipped panels pass axe contrast (light)', () => panelekFedok(page))

  await test.step('at each chapter the camera is at that chapter while its panel is in view', async () => {
    for (const id of ['gepadat', 'honlap', 'evek', 'palyazat'] as const) {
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

  await test.step('between two stops there is a stretch where no panel is in the reading zone', async () => {
    const reses = await page.evaluate(async (sel) => {
      const h = innerHeight
      const zona = [0.2 * h, 0.6 * h]
      const kezd = document.getElementById('vilag-gepadat')!.offsetTop
      const vege = document.getElementById('kapcsolat')!.offsetTop
      const panelek = [...document.querySelectorAll(sel)]
      const res: number[] = []
      for (let y = kezd; y < vege; y += 60) {
        scrollTo({ top: y, behavior: 'instant' })
        // layout only: the boxes are read synchronously after the scroll, no frame needed
        const ures = panelek.every((e) => {
          const r = e.getBoundingClientRect()
          return r.bottom <= zona[0] || r.top >= zona[1]
        })
        if (ures) res.push(y)
      }
      let db = 0
      for (let i = 0; i < res.length; i++) if (i === 0 || res[i] - res[i - 1] > 60) db++
      return db
    }, PANEL)
    expect(reses, 'a gap after each of the five panels before Kapcsolat').toBeGreaterThanOrEqual(5)
  })

  await test.step('one fact, one place: the range sentence and the simulated-data notice once, every hung label in the panels', async () => {
    for (const d of await page.locator('.vf-reszlet').all()) await d.evaluate((e) => ((e as HTMLDetailsElement).open = true))
    const szoveg = await fooSzoveg(page)
    expect(elofordul(szoveg, KALAND.gepadat.ikerOsszegzes)).toBe(1)
    expect(elofordul(szoveg, KALAND.gepadat.szimulalt)).toBe(1)
    for (const s of GEPADAT_SOROK) expect(szoveg, `the hung label "${s}"`).toContain(ny(s))
    for (const s of [KALAND.gepadat.feliratok.szeles, KALAND.gepadat.feliratok.magas]) expect(elofordul(szoveg, s)).toBe(1)
    for (const s of KALAND.evek.sorok) expect(szoveg).toContain(ny(s.terulet))
    for (const l of KALAND.palyazat.lapok) expect(szoveg).toContain(ny(l.mondat))
  })
})

test('dark theme: opaque, unclipped panels pass axe contrast', async ({ page }) => {
  await vilagNyit(page, (p) => p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' }))
  await panelekFedok(page)
})

test('on a phone each panel takes at most 45 % of the screen, the details are closed, links are 44 px tall, nothing overflows', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await vilagNyit(page)
  for (const d of await page.locator('.vf-reszlet').all()) expect(await d.evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false)
  for (const id of ['gepadat', 'honlap', 'evek', 'palyazat', 'partnerek', 'kapcsolat'] as const) {
    const panel = page.locator(id === 'partnerek' || id === 'kapcsolat' ? `#${id} > .in` : `#vilag-${id} .vf-panel`)
    await panel.scrollIntoViewIfNeeded()
    const r = (await panel.boundingBox())!
    expect(r.height, `${id} panel height`).toBeLessThanOrEqual(0.45 * 740 + 1)
  }
  for (const a of await page.locator('.vf-link a').all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  const m = await page.evaluate(() => ({ g: document.documentElement.scrollWidth, s: document.documentElement.clientWidth }))
  expect(m.g).toBeLessThanOrEqual(m.s)
})

test('the plain page keeps the panels out of sight and shows the plain sections', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)vilag-var(\s|$)/)
  await expect(page.locator('.vf-megallok')).toBeHidden()
  await expect(page.locator('#munkak')).toBeVisible()
})

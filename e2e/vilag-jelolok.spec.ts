import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), first and second step: the Bizonyíték stop. The label is a docked column (top left under the control bar, a fluid width, no inner scroll) with its two
// areas as an accordion, one open at a time (harmonika-lap.ts); pointing at a shut area's heading points at its works in the world. Each proof row of the stop's label gets a marker on its screen of the works station (a ring on the
// screen's top edge, a stem and a tag), pointing at a marker or at its row points at the other and lets the world dim the other screens, a click on a marker is a click on the row's link.
// Owner decision 2026-12-08: the works stand on the world's cards only. The docked label does not draw the proof list or the word over it (they are visually hidden, one pixel, and stay in the page for the keyboard and
// the screen reader), the markers of the area that is open keep their tags (the kind, the name, an arrow for what the click does, the demo's simulated-data note), a work of the open area whose screen is out of the
// picture waits at the picture's edge, the lit tags keep clear of each other and of every ring, and a row link the keyboard reaches lights its marker with the focus ring.
// One world load for every check (each world load is the costly part on the CI's software renderer). The CI runner is about 4.6 times slower than a developer machine here (a 68 s run took
// more than 300 s there), and every window resize makes the world draw frames at the new size and ease the camera again: so the geometry is read at two widths only (1280 and 1920), the
// largest width (2560) is used only for the type size (a CSS value that needs no settled world; it and the accordion are the second test of this file), and the steps that move the page (Tab) come last. Chromium on SwiftShader, the world admitted
// through the CI hook, as in e2e/vilag-panelek.spec.ts. Geometry is tested with numbers (getBoundingClientRect, allapot()), never with pixels.
test.describe.configure({ timeout: 600_000 })

/** The headings of the Bizonyíték label's two areas (the stop's accordion buttons; Bizalom has its own, e2e/vilag-jelolok-bizalom.spec.ts). */
const BIZ_GOMB = '[data-vilag-megallo="bizonyitek"] .vf-szakasz-gomb'

type Doboz = { x0: number; y0: number; x1: number; y1: number }

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The Bizonyíték parts the world hands the page, read until two reads 300 ms apart agree (the camera eases, SwiftShader frames are slow). */
async function reszek(page: Page): Promise<{ i: number; id: string; doboz: Doboz; horgony: { x: number; y: number } | null; fokusz: boolean }[]> {
  let elozo = ''
  let ertek = ''
  await expect
    .poll(
      async () => {
        const r = await page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().targyak.find((t) => t.id === 'bizonyitek')?.reszek ?? [])
        ertek = JSON.stringify(r)
        const egyezik = ertek === elozo && r.length > 0
        elozo = ertek
        return egyezik
      },
      { timeout: 90_000, intervals: [300] },
    )
    .toBe(true)
  return JSON.parse(ertek)
}

/** Jumps to the Bizonyíték stop (or, `ugras` false, only checks that the visitor is still there) and waits until the route is at the stop. */
async function bizonyitekhez(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('bizonyitek'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'bizonyitek' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.bizonyitek),
      { timeout: 60_000 },
    )
    .toBe(true)
}

/**
 * Where a marker's ring stands, once the layer rests: the markers are placed once per rest of the camera and are out of sight (`data-mozog`) while it moves (an area that opens or shuts changes the
 * label's size, the world frames its picture again and the camera moves), so the place is read when the layer shows and two reads 300 ms apart agree.
 */
async function gyuruKozep(page: Page, id: string): Promise<{ x: number; y: number }> {
  let elozo = ''
  let ertek = ''
  await expect
    .poll(
      async () => {
        const most = await page.evaluate((m) => {
          const g = document.querySelector<HTMLElement>('body > .vf-jelolok')
          const e = document.querySelector(`.vf-jelolo[data-munka="${m}"] .vf-jelolo-gyuru`)
          if (!g || g.hidden || g.hasAttribute('data-mozog') || !e) return null
          const r = e.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }, id)
        elozo = ertek
        ertek = JSON.stringify(most)
        return most !== null && ertek === elozo
      },
      { timeout: 60_000, intervals: [300] },
    )
    .toBe(true)
  return JSON.parse(ertek) as { x: number; y: number }
}

test('Bizonyíték markers: on the screens at every width, pointing links marker, row and world, a click is the row link', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  // the layer is not there before the stop. It is hidden once the camera has left any stop that carries markers; on a software renderer that rest can take longer than the default 5 s poll.
  await expect(page.locator('.vf-jelolok')).toBeHidden({ timeout: 60_000 })
  await bizonyitekhez(page)
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    // a resize keeps the visitor at the stop (the anchors move under an unchanged scroll offset; the page scrolls with them), no new jump
    await page.setViewportSize({ width: w, height: h })
    await bizonyitekhez(page, false)
    const r = await reszek(page)
    expect(r.length).toBeGreaterThanOrEqual(3)
    expect(r.filter((x) => x.fokusz)).toHaveLength(1)
    const keret = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)
    const cimke = await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => e.getBoundingClientRect().toJSON() as { x: number; y: number; right: number; bottom: number })
    const fokusz = r.find((x) => x.fokusz)!
    // the label is a short column docked at the top left under the control bar: a fluid width, whole in the picture, no scroll inside it, one area open of the two
    const dokk = await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => ({ x: e.getBoundingClientRect().x, y: e.getBoundingClientRect().y, w: e.getBoundingClientRect().width, bottom: e.getBoundingClientRect().bottom, gorget: e.scrollHeight - e.clientHeight }))
    expect(Math.abs(dokk.x - 16)).toBeLessThanOrEqual(1)
    expect(dokk.y).toBeGreaterThanOrEqual(56)
    expect(dokk.bottom).toBeLessThanOrEqual(h - 15)
    expect(dokk.w / w).toBeGreaterThan(0.18)
    expect(dokk.w / w).toBeLessThan(0.3)
    expect(dokk.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    expect(await page.locator(BIZ_GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['true', 'false'])
    expect(await page.locator('.vf-terulet:not([data-zarva])').count()).toBe(1)
    // the focused screen's marker: its ring stands on the screen's anchor, its tag is inside the screen and clear of the pinned label
    // (the marker itself is a 0 x 0 point at the anchor; its ring and tag are what shows)
    await expect(page.locator(`.vf-jelolo[data-munka="${fokusz.id}"] .vf-jelolo-gyuru`)).toBeVisible({ timeout: 30_000 })
    await expect(page.locator(`.vf-jelolo[data-munka="${fokusz.id}"] .vf-jelolo-cimke`)).toBeVisible({ timeout: 30_000 })
    const kozep = await gyuruKozep(page, fokusz.id)
    expect(Math.abs(kozep.x - fokusz.horgony!.x)).toBeLessThan(3)
    expect(Math.abs(kozep.y - fokusz.horgony!.y)).toBeLessThan(3)
    const tag = await page.locator(`.vf-jelolo[data-munka="${fokusz.id}"] .vf-jelolo-cimke`).evaluate((e) => e.getBoundingClientRect().toJSON() as { x: number; y: number; right: number; bottom: number; width: number })
    expect(tag.x).toBeGreaterThanOrEqual(0)
    expect(tag.right).toBeLessThanOrEqual(w)
    expect(tag.y).toBeGreaterThanOrEqual(0)
    expect(tag.bottom).toBeLessThanOrEqual(h)
    const kulon = tag.right <= cimke.x || tag.x >= cimke.right || tag.bottom <= cimke.y || tag.y >= cimke.bottom
    expect(kulon).toBe(true)
    // the label does not draw the proofs: the open area's list and the word over it are one visually hidden pixel (the rows stay in the page), the shut area's are not displayed at all
    const rejtve = await page.locator('.vf-terulet:not([data-zarva]) :is(.vf-bizonyitekok, .vf-bizonyitekok-szo)').evaluateAll((els) =>
      els.map((e) => {
        const b = e.getBoundingClientRect()
        return { w: b.width, h: b.height, pozicio: getComputedStyle(e).position }
      }),
    )
    expect(rejtve).toHaveLength(2)
    for (const x of rejtve) expect(x).toEqual({ w: 1, h: 1, pozicio: 'absolute' })
    expect(await page.locator('.vf-terulet:not([data-zarva]) li[data-munka] a').count()).toBe(2)
    // both works of the open area keep their tags lit: the kind, the name, the arrow of what the click does (↗ opens a new tab, → goes on in this one), the demo's note under its name
    const nyitottak = await page.locator('.vf-terulet:not([data-zarva]) li[data-munka]').evaluateAll((els) => els.map((e) => e.getAttribute('data-munka')!))
    expect(nyitottak).toHaveLength(2)
    for (const id of nyitottak) {
      const jelolo = page.locator(`.vf-jelolo[data-munka="${id}"]`)
      await expect(jelolo).toHaveAttribute('data-nyitott', '')
      await expect(jelolo.locator('.vf-jelolo-cimke')).toHaveCSS('opacity', '1')
      const nyil = await jelolo.evaluate((e) => ({ kulso: e.hasAttribute('data-kulso'), jel: getComputedStyle(e.querySelector('.vf-jelolo-nev')!, '::after').content }))
      expect(nyil.jel).toBe(nyil.kulso ? '"↗"' : '"→"')
      const sorSzoveg = await page.locator(`.vf-terulet:not([data-zarva]) li[data-munka="${id}"]`).evaluate((e) => ({ jegyzet: e.querySelector('.vf-jegyzet')?.textContent?.trim() ?? '', kulso: e.querySelector('a')?.getAttribute('target') === '_blank' }))
      expect(nyil.kulso, 'a link that opens a new tab gets ↗').toBe(sorSzoveg.kulso)
      if (sorSzoveg.jegyzet) await expect(jelolo.locator('.vf-jelolo-jegyzet')).toHaveText(sorSzoveg.jegyzet)
      else await expect(jelolo.locator('.vf-jelolo-jegyzet')).toHaveCount(0)
    }
    // the lit tags keep clear of each other and of every ring (the tags and rings of markers that show)
    const dobozok = await page.locator('.vf-jelolo:not([hidden])').evaluateAll((els) =>
      els.map((e) => {
        const c = e.querySelector('.vf-jelolo-cimke')!.getBoundingClientRect()
        const g = e.querySelector('.vf-jelolo-gyuru')!.getBoundingClientRect()
        return { id: (e as HTMLElement).dataset.munka!, lit: getComputedStyle(e.querySelector('.vf-jelolo-cimke')!).opacity === '1', c: { x0: c.x, y0: c.y, x1: c.right, y1: c.bottom }, g: { x0: g.x, y0: g.y, x1: g.right, y1: g.bottom } }
      }),
    )
    const metszi = (a: Doboz, b: Doboz) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
    for (const a of dobozok.filter((x) => x.lit)) {
      for (const b of dobozok) {
        if (b.id !== a.id) expect(metszi(a.c, b.g), `the tag of ${a.id} covers the ring of ${b.id} at ${w}`).toBe(false)
        if (b.id !== a.id && b.lit) expect(metszi(a.c, b.c), `the tags of ${a.id} and ${b.id} overlap at ${w}`).toBe(false)
      }
    }
    // every visible ring is inside the free area the world was given (never under the label, never on the control bar)
    const gyuruk = await page.locator('.vf-jelolo:not([hidden]) .vf-jelolo-gyuru').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as { x: number; y: number; width: number }))
    expect(gyuruk.length).toBeGreaterThanOrEqual(1)
    for (const g of gyuruk) {
      expect(g.x + g.width / 2).toBeGreaterThanOrEqual((keret?.x0 ?? 0) - 1)
      expect(g.x + g.width / 2).toBeLessThanOrEqual((keret?.x1 ?? w) + 1)
      expect(g.width).toBeGreaterThanOrEqual(22)
    }
    // the type grows with the screen: 13 px at the smallest, more at the larger widths
    const betu = await page.locator('.vf-jelolok').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(betu).toBeGreaterThanOrEqual(13)
    if (w >= 1920) expect(betu).toBeGreaterThan(14.5)
  }

  // pointing at the focused screen's marker (the page is still at 1920 x 1080 and settled): its row and its area light up, the world dims the other screens
  const r = await reszek(page)
  const fokusz = r.find((x) => x.fokusz)!
  const kozep = await gyuruKozep(page, fokusz.id)
  await page.mouse.move(kozep.x, kozep.y)
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('data-emelt', '')
  await expect(page.locator(`.vf-bizonyitekok li[data-munka="${fokusz.id}"]`)).toHaveAttribute('data-emel', '')
  await expect(page.locator(`.vf-jelolo[data-munka="${fokusz.id}"]`)).toHaveAttribute('data-emel', '')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.emel), { timeout: 30_000 }).toEqual([fokusz.i])
  await expect
    .poll(() => page.evaluate((i) => {
      const s = window.__vilagFooldal!.vilag()!.allapot().munkak.suly
      return s.every((v, k) => (k === i ? v > 0.99 : v < 0.45))
    }, fokusz.i), { timeout: 30_000 })
    .toBe(true)
  // moving away ends it; the world's light comes back
  await page.mouse.move(1500, 150)
  await expect(page.locator('.vf-jelolok')).not.toHaveAttribute('data-emelt', '')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.emel), { timeout: 30_000 }).toBeNull()
  await expect
    .poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.suly.every((v) => v > 0.99)), { timeout: 30_000 })
    .toBe(true)

  // pointing at the row (the other direction; the row is not drawn, so it is the keyboard that reaches it, below), and at an area's heading (both of its works)
  const sor = page.locator(`.vf-bizonyitekok li[data-munka="${fokusz.id}"] a`)
  await sor.focus()
  await expect(page.locator(`.vf-jelolo[data-munka="${fokusz.id}"]`)).toHaveAttribute('data-emel', '')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.emel), { timeout: 30_000 }).toEqual([fokusz.i])
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await expect(page.locator('.vf-jelolok')).not.toHaveAttribute('data-emelt', '')
  // a row whose screen is out of the picture (under the label, past the edge): its marker waits at the picture's edge, inside the free area, with an arrow to its side
  // (a work that no row lists, the QR-code manual, has no row to open: its marker shows only on its screen)
  const rejtett = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.vf-jelolo')].find((e) => e.hidden && document.querySelector(`.vf-bizonyitekok li[data-munka="${e.dataset.munka}"]`))?.dataset.munka ?? null)
  if (rejtett) {
    // (its row may be in the shut area: the heading opens it)
    const zart = page.locator(`.vf-terulet[data-zarva]:has(li[data-munka="${rejtett}"]) .vf-szakasz-gomb`)
    if ((await zart.count()) > 0) await zart.click()
    // (a work of the open area stays at the edge without being pointed at)
    await page.mouse.move(1500, 150)
    const szel = page.locator(`.vf-jelolo[data-munka="${rejtett}"]`)
    await expect(szel).toHaveAttribute('data-szelen', /^[bj]$/)
    await expect(szel.locator('.vf-jelolo-cimke')).toBeVisible()
    const k = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)
    const g = await gyuruKozep(page, rejtett)
    expect(g.x).toBeGreaterThanOrEqual((k?.x0 ?? 0) - 1)
    expect(g.x).toBeLessThanOrEqual((k?.x1 ?? 1920) + 1)
  }
  await page.locator('.vf-terulet-cim').first().hover()
  await expect.poll(() => page.evaluate(() => (window.__vilagFooldal!.vilag()!.allapot().munkak.emel ?? []).length), { timeout: 30_000 }).toBeGreaterThanOrEqual(1)
  await expect(page.locator('.vf-terulet').first()).toHaveAttribute('data-emel', '')
  await page.mouse.move(1500, 150)

  // the focused screen's area is the open one again (the accordion has its own test below): its row is what the keyboard step focuses
  if ((await page.locator(BIZ_GOMB).nth(0).getAttribute('aria-expanded')) === 'false') await page.locator(BIZ_GOMB).nth(0).click()
  await page.mouse.move(1500, 150)

  // a click on a marker is a click on its row's link (the link's own handler runs; the test only counts it and keeps the page here)
  const hely = await gyuruKozep(page, fokusz.id)
  await page.evaluate((id) => {
    const a = document.querySelector(`.vf-bizonyitekok li[data-munka="${id}"] a`)!
    ;(window as unknown as { __kattintas: number }).__kattintas = 0
    a.addEventListener('click', (e) => {
      e.preventDefault()
      ;(window as unknown as { __kattintas: number }).__kattintas++
    })
  }, fokusz.id)
  await page.mouse.click(hely.x, hely.y)
  await expect.poll(() => page.evaluate(() => (window as unknown as { __kattintas: number }).__kattintas), { timeout: 30_000 }).toBe(1)
  // with Ctrl (or the middle button) the marker keeps the browser's meaning of the link: a new tab at the row link's address, this page stays (the 2026-12-07 review, H-06)
  const href = await page.evaluate((id) => (document.querySelector(`.vf-bizonyitekok li[data-munka="${id}"] a`) as HTMLAnchorElement).href, fokusz.id)
  const ujLapIgeret = page.context().waitForEvent('page')
  await page.keyboard.down('Control')
  await page.mouse.click(hely.x, hely.y)
  await page.keyboard.up('Control')
  const ujLap = await ujLapIgeret
  await expect.poll(() => ujLap.url(), { timeout: 30_000 }).toBe(href)
  await ujLap.close()
  expect(await page.evaluate(() => (window as unknown as { __kattintas: number }).__kattintas)).toBe(1)
  await page.mouse.move(1500, 150)

  // the keyboard: the row links are not drawn, a Tab from the open area's heading reaches the first one; it points at its marker too, which carries the focus ring (the row has none to show), and the markers
  // are out of the Tab order and hidden from assistive technology
  await page.locator(BIZ_GOMB).nth(0).focus()
  await page.keyboard.press('Tab')
  const elsoId = await page.evaluate(() => document.activeElement?.closest('.vf-terulet:not([data-zarva]) li[data-munka]')?.getAttribute('data-munka') ?? null)
  expect(elsoId, 'Tab goes from the heading to the first proof link of the open area').not.toBeNull()
  await expect(page.locator(`.vf-jelolo[data-munka="${elsoId}"]`)).toHaveAttribute('data-emel', '')
  await expect(page.locator(`.vf-jelolo[data-munka="${elsoId}"]`)).toHaveAttribute('data-billentyu', '')
  await expect(page.locator(`.vf-jelolo[data-munka="${elsoId}"] .vf-jelolo-gyuru`)).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator('.vf-jelolo[data-billentyu]')).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('aria-hidden', 'true')
  const tabindexek = await page.locator('.vf-jelolo').evaluateAll((els) => els.map((e) => e.getAttribute('tabindex')))
  expect(tabindexek.length).toBeGreaterThanOrEqual(3)
  expect(tabindexek.every((t) => t === '-1')).toBe(true)
  for (let n = 0; n < 3; n++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('.vf-jelolok') ?? null)).toBeNull()
  }

  // away from the stop the layer is gone and the world's light is back (a Tab into a later stop's label may have moved the page already; the jump is the same). Kapcsolat has no markers (Bizalom has its own, e2e/vilag-jelolok-bizalom.spec.ts)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.evaluate(() => window.__vilagFooldal!.ugrik('kapcsolat'))
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 60_000 }).toBe('kapcsolat')
  await expect(page.locator('.vf-jelolok')).toBeHidden()
})

// The accordion and the type at the widest screen are their own test with their own world load: one test with everything took 6.6 minutes on a busy CI shard (3.0 on a quiet one) and ended in the last, cheap
// step on a 5 s poll; two tests of half the work each keep every test far from its limit, and they run in parallel.
test('Bizonyíték label: the two areas are an accordion, one open at a time, the markers and the world follow, and the type grows with the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await bizonyitekhez(page)
  await reszek(page)
  const gomb = page.locator(BIZ_GOMB)
  const emelt = () => page.evaluate(() => (window.__vilagFooldal!.vilag()!.allapot().munkak.emel ?? []).length)
  // one area open at a time; a click on the shut one's heading opens it and shuts the other; pointing at a shut area's heading lights its works in the world and its heading
  expect(await gomb.evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['true', 'false'])
  await expect(page.locator('.vf-terulet').nth(1).locator('.vf-bizonyitekok')).toBeHidden()
  await gomb.nth(1).hover()
  await expect(page.locator('.vf-terulet').nth(1)).toHaveAttribute('data-emel', '')
  await expect.poll(emelt, { timeout: 30_000 }).toBeGreaterThanOrEqual(1)
  await gomb.nth(1).click()
  await expect(gomb.nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(gomb.nth(0)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.vf-terulet').nth(0).locator('.vf-bizonyitekok')).toBeHidden()
  // the markers' tags follow the open area: its works are lit, the shut area's are not
  const ids = (n: number) => page.locator('.vf-terulet').nth(n).locator('li[data-munka]').evaluateAll((els) => els.map((e) => e.getAttribute('data-munka')!))
  for (const id of await ids(1)) await expect(page.locator(`.vf-jelolo[data-munka="${id}"]`)).toHaveAttribute('data-nyitott', '')
  for (const id of await ids(0)) await expect(page.locator(`.vf-jelolo[data-munka="${id}"]`)).not.toHaveAttribute('data-nyitott', '')
  expect(await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1)
  await gomb.nth(0).click()
  await expect(gomb.nth(0)).toHaveAttribute('aria-expanded', 'true')
  for (const id of await ids(0)) await expect(page.locator(`.vf-jelolo[data-munka="${id}"]`)).toHaveAttribute('data-nyitott', '')
  for (const id of await ids(1)) await expect(page.locator(`.vf-jelolo[data-munka="${id}"]`)).not.toHaveAttribute('data-nyitott', '')
  await page.mouse.move(1500, 150)

  // the widest screen: only the type size is read (13.4 px at 1280, 15.4 at 1920, 17.3 at 2560); a short window keeps the software renderer's frames small
  await page.setViewportSize({ width: 2560, height: 720 })
  await expect.poll(() => page.locator('.vf-jelolok').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), { timeout: 60_000 }).toBeGreaterThan(16.5)
})

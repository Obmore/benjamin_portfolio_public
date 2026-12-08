import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), third step: the Bizalom stop. The five steps of "Hogyan megy" stand on the five nodes of the world's line as markers (the step's time and name; a
// step has no link, so its marker only points), and the label is the same short docked column as at Bizonyíték with its three blocks as an accordion, the steps open at first. Pointing at a marker or at a
// step points at the other and lets the world dim the other four nodes; with the steps shut, the marker still stands on its node and lights the shut heading. One world load, the geometry read at two sizes
// (1280 x 720 is the tightest for the open steps), as in e2e/vilag-jelolok.spec.ts. Chromium on SwiftShader, the world admitted through the CI hook. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

type Doboz = { x0: number; y0: number; x1: number; y1: number }

/** The three headings of the Bizalom label (who it is for, who it is not for, how a job goes) and the steps' block. */
const GOMB = '[data-vilag-megallo="bizalom"] .vf-szakasz-gomb'
const LEPESEK = '[data-vilag-megallo="bizalom"] .vf-lepesek'

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The nodes' boxes the world hands the page, read until two reads 300 ms apart agree (the camera eases, SwiftShader frames are slow). */
async function reszek(page: Page): Promise<{ i: number; id: string; doboz: Doboz; horgony: { x: number; y: number } | null; fokusz: boolean }[]> {
  let elozo = ''
  let ertek = ''
  await expect
    .poll(
      async () => {
        const r = await page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().targyak.find((t) => t.id === 'bizalom')?.reszek ?? [])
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

/** Jumps to the Bizalom stop (or, `ugras` false, only checks that the visitor is still there) and waits until the route is at the stop. */
async function bizalomhoz(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('bizalom'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'bizalom' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.bizalom),
      { timeout: 60_000 },
    )
    .toBe(true)
}

const gyuruKozep = (page: Page, id: string) =>
  page.locator(`.vf-jelolo[data-munka="${id}"] .vf-jelolo-gyuru`).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })

const emelt = (page: Page) => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.emel)

/** The first five eased weights (one per node): the pointed one is full, the others fall back; or, none pointed, all full. */
const sulyok = (page: Page, i: number | null) =>
  page.evaluate((k) => {
    const s = window.__vilagFooldal!.vilag()!.allapot().munkak.suly.slice(0, 5)
    return s.length === 5 && s.every((v, n) => (k === null ? v > 0.99 : n === k ? v > 0.99 : v < 0.45))
  }, i)

test('Bizalom markers: the five steps on the five nodes at every size, pointing links marker, step and world, the accordion keeps the markers', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  // the layer is not there before the stop
  await expect(page.locator('.vf-jelolok')).toBeHidden()
  await bizalomhoz(page)

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await bizalomhoz(page, false)
    const r = await reszek(page)
    expect(r.map((x) => x.id)).toEqual(['lepes-0', 'lepes-1', 'lepes-2', 'lepes-3', 'lepes-4'])
    expect(r.filter((x) => x.fokusz).map((x) => x.i)).toEqual([0])
    const keret = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)

    // the label: a short column docked at the top left under the control bar, a fluid width, no scroll inside it, the steps open and the two lists shut
    const dokk = await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => ({ x: e.getBoundingClientRect().x, y: e.getBoundingClientRect().y, w: e.getBoundingClientRect().width, right: e.getBoundingClientRect().right, bottom: e.getBoundingClientRect().bottom, gorget: e.scrollHeight - e.clientHeight }))
    expect(Math.abs(dokk.x - 16)).toBeLessThanOrEqual(1)
    expect(dokk.y).toBeGreaterThanOrEqual(56)
    expect(dokk.bottom).toBeLessThanOrEqual(h - 15)
    expect(dokk.w / w).toBeGreaterThan(0.18)
    expect(dokk.w / w).toBeLessThan(0.3)
    expect(dokk.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['false', 'false', 'true'])
    await expect(page.locator(LEPESEK)).toBeVisible()

    // five markers, one on each node, all in the picture, left to right in the steps' order, each ring on its node's anchor, none a link
    await expect(page.locator('.vf-jelolo')).toHaveCount(5)
    expect(await page.locator('.vf-jelolo[hidden]').count()).toBe(0)
    expect(await page.locator('.vf-jelolo[data-pontos]').count(), 'a step has no link: every marker only points').toBe(5)
    const xs: number[] = []
    for (const x of r) {
      const k = await gyuruKozep(page, x.id)
      xs.push(k.x)
      expect(Math.abs(k.x - x.horgony!.x)).toBeLessThan(3)
      expect(Math.abs(k.y - x.horgony!.y)).toBeLessThan(3)
      expect(k.x).toBeGreaterThanOrEqual((keret?.x0 ?? 0) - 1)
      expect(k.x).toBeLessThanOrEqual((keret?.x1 ?? w) + 1)
    }
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    // the focused node's tag is whole in the picture and clear of the label
    const tag = await page.locator('.vf-jelolo[data-munka="lepes-0"] .vf-jelolo-cimke').evaluate((e) => e.getBoundingClientRect().toJSON() as { x: number; y: number; right: number; bottom: number })
    expect(tag.x).toBeGreaterThanOrEqual(0)
    expect(tag.right).toBeLessThanOrEqual(w)
    expect(tag.y).toBeGreaterThanOrEqual(0)
    expect(tag.bottom).toBeLessThanOrEqual(h)
    expect(tag.right <= dokk.x || tag.x >= dokk.right || tag.bottom <= dokk.y || tag.y >= dokk.bottom).toBe(true)
    // the type grows with the screen
    const betu = await page.locator('.vf-jelolok').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(betu).toBeGreaterThanOrEqual(13)
    if (w >= 1920) expect(betu).toBeGreaterThan(14.5)
  }

  // pointing at the fourth node's marker (the page is at 1920 x 1080 and settled): its step lights, the world dims the other four nodes
  const kozep = await gyuruKozep(page, 'lepes-3')
  await page.mouse.move(kozep.x, kozep.y)
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('data-emelt', '')
  await expect(page.locator('.vf-lepesek li[data-munka="lepes-3"]')).toHaveAttribute('data-emel', '')
  await expect(page.locator('.vf-jelolo[data-munka="lepes-3"]')).toHaveAttribute('data-emel', '')
  expect(await emelt(page)).toEqual([3])
  await expect.poll(() => sulyok(page, 3), { timeout: 30_000 }).toBe(true)
  // moving away ends it; the world's light comes back
  await page.mouse.move(1500, 150)
  await expect(page.locator('.vf-jelolok')).not.toHaveAttribute('data-emelt', '')
  await expect.poll(() => emelt(page)).toBeNull()
  await expect.poll(() => sulyok(page, null), { timeout: 30_000 }).toBe(true)

  // pointing at a step (the other direction): its marker and its node light
  await page.locator('.vf-lepesek li[data-munka="lepes-1"]').hover()
  await expect(page.locator('.vf-jelolo[data-munka="lepes-1"]')).toHaveAttribute('data-emel', '')
  await expect.poll(() => emelt(page)).toEqual([1])
  await expect.poll(() => sulyok(page, 1), { timeout: 30_000 }).toBe(true)
  await page.mouse.move(1500, 150)
  await expect.poll(() => emelt(page)).toBeNull()

  // the accordion: one block open at a time; opening the first shuts the steps, the five markers stay on their nodes, and a marker lights the shut heading of the steps
  await page.locator(GOMB).nth(0).click()
  await expect(page.locator(GOMB).nth(0)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator(GOMB).nth(2)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator(LEPESEK)).toBeHidden()
  await expect(page.locator('[data-vilag-megallo="bizalom"] .vf-bizalom-listak > div').nth(0).locator('li').first()).toBeVisible()
  expect(await page.locator('.vf-jelolo[hidden]').count()).toBe(0)
  expect(await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1)
  const k2 = await gyuruKozep(page, 'lepes-2')
  await page.mouse.move(k2.x, k2.y)
  await expect(page.locator('[data-vilag-megallo="bizalom"] .vf-folyamat')).toHaveAttribute('data-emel', '')
  await expect.poll(() => emelt(page)).toEqual([2])
  await page.mouse.move(1500, 150)
  // pointing at the shut steps' heading lights the whole line (all five nodes)
  await page.locator(GOMB).nth(2).hover()
  await expect.poll(async () => (await emelt(page))?.length ?? 0).toBe(5)
  // a click on it opens the steps again and shuts the list; a click on the open block shuts all three
  await page.locator(GOMB).nth(2).click()
  expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['false', 'false', 'true'])
  await expect(page.locator(LEPESEK)).toBeVisible()
  await page.locator(GOMB).nth(2).click()
  expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['false', 'false', 'false'])
  await page.locator(GOMB).nth(2).click()
  await page.mouse.move(1500, 150)

  // the markers are out of the Tab order and hidden from assistive technology; the steps themselves are a plain ordered list
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('aria-hidden', 'true')
  const tabindexek = await page.locator('.vf-jelolo').evaluateAll((els) => els.map((e) => e.getAttribute('tabindex')))
  expect(tabindexek).toEqual(['-1', '-1', '-1', '-1', '-1'])
  expect(await page.locator('.vf-lepesek > li').count()).toBe(5)

  // away from the stop the steps' markers are gone (the next stop with markers builds its own)
  await page.evaluate(() => window.__vilagFooldal!.ugrik('bizonyitek'))
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 60_000 }).toBe('bizonyitek')
  await expect(page.locator('.vf-jelolo[data-munka^="lepes-"]')).toHaveCount(0)
  await expect.poll(() => emelt(page)).toBeNull()

  // last, as it ends the world: the "Sima nézet" key at a stop lands on that stop's own section of the plain page, not on the works section (the 2026-12-07 review, V-02)
  await page.locator('button[data-vilag-sima]').click()
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect
    .poll(() => page.evaluate(() => Math.round(document.getElementById('vilag-bizonyitek')!.getBoundingClientRect().top)), { message: 'the plain Bizonyíték section is at the top', timeout: 30_000 })
    .toBeLessThanOrEqual(120)
  expect(await page.evaluate(() => document.getElementById('vilag-bizonyitek')!.getBoundingClientRect().top)).toBeGreaterThanOrEqual(-2)
})

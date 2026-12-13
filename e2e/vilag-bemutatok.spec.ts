import { expect, test, type Page } from '@playwright/test'
import { KARTYA_SZOVEG } from '../src/content/bemutatok'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), sixth step, "Szalag": the Bemutatók stop. The ribbon of the real trace stays the stop's object; the label is the same short docked column as at the other
// stops (top left under the control bar, a fluid width, no leader line, no scroll inside it) and the four demos are the rows of an accordion: one open (the demo whose trace the ribbon draws), the others shut to a
// numbered heading, the new demo with its mark. The lead is the world's variant without the word "kártya". One world load; the geometry is read at two sizes (1280 x 720 is the tightest), as in
// e2e/vilag-eset.spec.ts. Chromium on SwiftShader, the world admitted through the CI hook. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]:not([data-szellem])'
const GOMBOK = '#vilag-bemutatok .vf-szakasz-gomb'

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** Jumps to the Bemutatók stop (or, `ugras` false, only checks that the visitor is still there) and waits until the route is at the stop. */
async function bemutatokhoz(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('bemutatok'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'bemutatok' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.bemutatok),
      { timeout: 60_000 },
    )
    .toBe(true)
}

/** The label's box, and whether it scrolls inside itself. */
const doboz = (page: Page) =>
  page.locator(CIMKE).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x, y: r.y, w: r.width, right: r.right, bottom: r.bottom, gorget: e.scrollHeight - e.clientHeight }
  })

/**
 * The label's box once it has stopped moving: the same on two reads with at least five drawn world frames between them. After a resize or a click the label grows, shrinks and docks over a number of
 * frames, and a software frame takes a good fraction of a second, so a read in the middle of that is not the settled geometry (the scroll check once read 65 px that way, while the settled label has none).
 * Time is not the measure (two reads 150 ms apart can sit inside one frame): frames are.
 */
async function dobozMegallt(page: Page) {
  const kocka = () => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().kepkockak)
  const kerek = (d: Awaited<ReturnType<typeof doboz>>) => JSON.stringify(Object.values(d).map((v) => Math.round(v * 100)))
  let elozo = await doboz(page)
  let kockaElozo = await kocka()
  for (let i = 0; i < 80; i++) {
    await expect.poll(kocka, { timeout: 30_000, intervals: [100] }).toBeGreaterThanOrEqual(kockaElozo + 5)
    kockaElozo = await kocka()
    const most = await doboz(page)
    if (kerek(most) === kerek(elozo)) return most
    elozo = most
  }
  throw new Error(`the label does not settle: ${JSON.stringify(elozo)}`)
}

/** Which demo rows are open, by the demo's id. */
const nyitottak = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#vilag-bemutatok .vf-kartya')].filter((li) => !li.querySelector('.vf-kartya-szov')!.hasAttribute('data-zarva')).map((li) => li.id.replace('vilag-bemutato-', '')))

test('Bemutatók label: a short docked column with the demos as an accordion, the Gépadatok row open at first, one row open at a time', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await bemutatokhoz(page)

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await bemutatokhoz(page, false)
    await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-dokk', '')
    await expect(page.locator('html')).toHaveAttribute('data-cimke-oldal', 'bal')
    const d = await dobozMegallt(page)
    expect(Math.abs(d.x - 16)).toBeLessThanOrEqual(1)
    expect(d.y).toBeGreaterThanOrEqual(56)
    expect(d.bottom).toBeLessThanOrEqual(h - 15)
    expect(d.w / w).toBeGreaterThan(0.18)
    expect(d.w / w).toBeLessThan(0.3)
    expect(d.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    // the type grows with the screen: 13.4 px at 1280, 15.4 at 1920
    const betu = await page.locator(CIMKE).evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(betu).toBeGreaterThanOrEqual(13)
    if (w >= 1920) expect(betu).toBeGreaterThan(14.5)
    // the ribbon stands clear of the label (the world was given the free area beside it)
    const targy = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'bemutatok')?.doboz ?? null)
    expect(targy).not.toBeNull()
    expect(targy!.x0).toBeGreaterThanOrEqual(d.right)
  }

  // the lead is the column's own: no word "kártya", and the page's lead is not shown beside it
  const vezeto = page.locator(`${CIMKE} .vf-bev-vilag`)
  await expect(vezeto).toBeVisible()
  await expect(vezeto).toHaveText(KARTYA_SZOVEG.bevezetoVilag)
  await expect(page.locator(`${CIMKE} .vf-bev-lap`)).toBeHidden()
  expect(KARTYA_SZOVEG.bevezetoVilag).not.toMatch(/kártya/i)

  // four rows, each heading a button; the Gépadatok row (the ribbon's own demo) is the one open
  await expect(page.locator(GOMBOK)).toHaveCount(4)
  expect(await nyitottak(page)).toEqual(['adatgyujto'])
  await expect(page.locator('#vilag-bemutatok .vf-kartya').first()).toHaveAttribute('id', 'vilag-bemutato-adatgyujto')
  await expect(page.locator('#vilag-bemutato-adatgyujto .vf-szakasz-gomb')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#vilag-bemutato-kezikonyv .vf-szakasz-gomb')).toHaveAttribute('aria-expanded', 'false')
  // a shut row shows its name and the try link; the sentence, the price and the mail button stay shut. The open row has its sentence and its mail button.
  await expect(page.locator('#vilag-bemutato-kezikonyv h3')).toBeVisible()
  await expect(page.locator('#vilag-bemutato-kezikonyv .vf-kartya-akciok .lnk')).toBeVisible()
  await expect(page.locator('#vilag-bemutato-kezikonyv .vf-cta')).toBeHidden()
  await expect(page.locator('#vilag-bemutato-kezikonyv .vf-adat')).toBeHidden()
  await expect(page.locator('#vilag-bemutato-adatgyujto .vf-cta')).toBeVisible()
  const proba = await page.locator('#vilag-bemutato-kezikonyv .vf-kartya-akciok .lnk').boundingBox()
  const cimkeDoboz = await page.locator(CIMKE).boundingBox()
  expect(proba, 'the shut row\'s try link has a box').not.toBeNull()
  expect(cimkeDoboz, 'the label has a box').not.toBeNull()
  expect(proba!.x, 'the try link starts inside the label').toBeGreaterThanOrEqual(cimkeDoboz!.x - 1)
  expect(proba!.x + proba!.width, 'the try link ends inside the label').toBeLessThanOrEqual(cimkeDoboz!.x + cimkeDoboz!.width + 1)
  expect(proba!.height, 'the try link keeps a 24 px target').toBeGreaterThanOrEqual(24)
  // the new demo's mark stands at its heading (drawn from `data-uj`), the others have none; the rows are numbered
  const jel = await page.evaluate(() => {
    const uj = document.querySelector('#vilag-bemutato-termekoldal-ellenorzo h3')!
    const regi = document.querySelector('#vilag-bemutato-kezikonyv h3')!
    return { uj: getComputedStyle(uj, '::after').content, regi: getComputedStyle(regi, '::after').content, szam: getComputedStyle(uj, '::before').content }
  })
  expect(jel.uj).toBe(`"${KARTYA_SZOVEG.uj}"`)
  expect(jel.regi).toBe('none')
  expect(jel.szam, 'the rows are numbered by a counter').toContain('counter(bemutato)')

  // another heading opens its row and shuts the first (one at a time); every part of it is inside the label and the label does not scroll, at 1280 x 720 too
  await page.setViewportSize({ width: 1280, height: 720 })
  await bemutatokhoz(page, false)
  for (const id of ['termekoldal-ellenorzo', 'lapszabaszat', 'kezikonyv', 'adatgyujto']) {
    await page.locator(`#vilag-bemutato-${id} .vf-szakasz-gomb`).click()
    await expect(page.locator(`#vilag-bemutato-${id} .vf-szakasz-gomb`)).toHaveAttribute('aria-expanded', 'true')
    expect(await nyitottak(page)).toEqual([id])
    const d = await dobozMegallt(page)
    expect(d.gorget, `no scroll inside the label with ${id} open`).toBeLessThanOrEqual(1)
    expect(d.bottom).toBeLessThanOrEqual(720 - 15)
    for (const sel of ['.vf-cta', '.vf-kartya-akciok .lnk']) {
      const b = await page.locator(`#vilag-bemutato-${id} ${sel}`).first().boundingBox()
      expect(b, `${id} ${sel}`).not.toBeNull()
      expect(b!.y + b!.height, `${id} ${sel}`).toBeLessThanOrEqual(d.bottom)
    }
  }

  // the open row's own heading shuts it again, and the label stays docked at the same place
  await page.locator('#vilag-bemutato-adatgyujto .vf-szakasz-gomb').click()
  expect(await nyitottak(page)).toEqual([])
  const zart = await dobozMegallt(page)
  expect(Math.abs(zart.x - 16)).toBeLessThanOrEqual(1)
  expect(zart.gorget).toBeLessThanOrEqual(1)
  // the note under the rows stays: the simulated-data notice. The package sentence left this stop.
  await expect(page.locator(`${CIMKE} .vf-jegyzet`)).toHaveCount(1)
  await expect(page.locator(`${CIMKE} .vf-jegyzet`)).toContainText('Az adatok szimuláltak.')
  await expect(page.locator('#vilag-bemutatok')).not.toContainText('Egy konkrét feladathoz')
})

import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), fifth step: the Kapcsolat stop. Its label stays in the band under the address the world draws (`data-cimke-alul`, no docked column and no markers:
// the address is already the world's own object), but it is no longer a fixed 640 px box with 18 px type: the width and the type follow the screen as at the other stops, the heading takes one line when the window is wide (two at
// 1280 px) and nothing scrolls inside. One world load; the geometry is read at two sizes (1280 x 720 is the tightest), as in e2e/vilag-jelolok.spec.ts. Chromium on SwiftShader, the world admitted through the CI hook.
// The address field, the copy key and the form are tested in the plain-page and contact specs. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]'

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** Jumps to the Kapcsolat stop (or, `ugras` false, only waits until the route is at the stop again after a resize). */
async function kapcsolathoz(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('kapcsolat'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'kapcsolat' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.kapcsolat),
      { timeout: 60_000 },
    )
    .toBe(true)
}

test('Kapcsolat label: in the band under the address, fluid width and type, the heading on one line when wide (two at 1280 px), nothing scrolls inside', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await kapcsolathoz(page)

  const mert: Array<{ w: number; box: number; betu: number }> = []
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await kapcsolathoz(page, false)
    await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-alul', '')
    const d = await page.locator(CIMKE).evaluate((e) => {
      const r = e.getBoundingClientRect()
      const fs = parseFloat(getComputedStyle(e).fontSize)
      const cim = e.querySelector('h2')!
      return { x: r.x, y: r.y, w: r.width, right: r.right, bottom: r.bottom, gorget: e.scrollHeight - e.clientHeight, fs, cimMagas: cim.getBoundingClientRect().height, cimSor: parseFloat(getComputedStyle(cim).lineHeight) }
    })
    // fluid, not the old fixed 640 px: about a third of the window, a little over 30 % of it at the widest
    expect(d.w / w).toBeGreaterThan(0.28)
    expect(d.w / w).toBeLessThan(0.42)
    // still in the band: its left edge on the left edge of the address the world draws (not centred in the window: measured 92 px left of centre at 1920), its foot at the bottom edge of the window (16 px clear of it was
    // measured), wholly in the picture
    const targy = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'kapcsolat')?.doboz ?? null)
    expect(targy).not.toBeNull()
    expect(Math.abs(d.x - targy!.x0), `label left ${d.x} against the address box left ${targy!.x0}`).toBeLessThanOrEqual(12)
    expect(d.bottom).toBeLessThanOrEqual(h - 8)
    expect(d.bottom).toBeGreaterThan(h - 48)
    expect(d.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    // the heading is one line from 1920 px on (as measured) and at most two at 1280 px, where the label is narrowest
    expect(d.cimMagas).toBeLessThanOrEqual(d.cimSor * (w >= 1920 ? 1.1 : 2.1))
    // the whole contact end is in the picture: the address field, the answer-time line, the two links and the form summary
    for (const sel of ['.cmz-mondat', '.cmz-linkek', 'summary']) {
      const b = await page.locator(`${CIMKE} ${sel}`).first().boundingBox()
      expect(b, sel).not.toBeNull()
      expect(b!.y + b!.height, sel).toBeLessThanOrEqual(d.bottom)
    }
    // the contact line (src/site/elemek/masolo.ts) is a short stub before the address field, not a line from the window's left edge: the world hides the header, whose lane had read as x 0 and drew the line
    // from the edge of the window as soon as the window was resized
    await expect
      .poll(async () => (await page.locator(`${CIMKE} .cmz-nod`).first().boundingBox())?.x ?? -9999, { message: 'the contact line starts near the label', timeout: 30_000 })
      .toBeGreaterThan(d.x - 60)
    mert.push({ w, box: d.w, betu: d.fs })
  }

  // the type and the box grow with the screen (13.4 px / 15.4 px), not the old fixed 18 px
  expect(mert[0].betu).toBeGreaterThanOrEqual(13)
  expect(mert[0].betu).toBeLessThan(15)
  expect(mert[1].betu).toBeGreaterThan(14.5)
  expect(mert[1].betu).toBeLessThan(17)
  expect(mert[1].box).toBeGreaterThan(mert[0].box + 150)

  // at the stop itself the label is not lifted (the lift is for the end of the page only)
  await expect(page.locator(CIMKE)).toHaveCSS('translate', 'none')

  // where the page ends the footer (206 px tall, opaque) rises into the window under the pinned label. The label is lifted by the overlap, with 16 px of air under it, so its field, its copy key, its two
  // links and the form row stay whole; it never goes higher than 24 px under the address the world draws. At 1920 x 1080 the room is enough (nothing is cut); at 1280 x 720 it is not: the field, the key and
  // the two links stay whole, only the form row is cut at the footer's top edge, so the footer's legal links can still be reached. Last, as it moves the page.
  const lablecAllapot = (): Promise<{
    footerTop: number
    top: number
    bottom: number
    targyAlja: number
    clip: string
    mezoBottom: number
    gombBottom: number
    linkekBottom: number
    urlapBottom: number
    vonalY1: number | null
    impresszumLathato: boolean
  }> =>
    page.evaluate(() => {
      const c = document.querySelector<HTMLElement>('.vf-cimke[data-cimke="be"]')!
      const r = c.getBoundingClientRect()
      const bottomOf = (sel: string): number => c.querySelector(sel)!.getBoundingClientRect().bottom
      const vonal = document.querySelector<SVGLineElement>('svg.vf-vezeto line')
      const sv = document.querySelector<SVGElement>('svg.vf-vezeto')
      const a = document.querySelector<HTMLElement>('footer.tsec a[href="/impresszum/"]')!
      const ar = a.getBoundingClientRect()
      const fent = document.elementFromPoint(ar.x + ar.width / 2, ar.y + ar.height / 2)
      return {
        footerTop: document.querySelector('footer.tsec')!.getBoundingClientRect().top,
        top: r.top,
        bottom: r.bottom,
        targyAlja: window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'kapcsolat')!.doboz.y1,
        clip: getComputedStyle(c).clipPath,
        mezoBottom: bottomOf('.cmz-mezo'),
        gombBottom: bottomOf('.cmz-gomb'),
        linkekBottom: bottomOf('.cmz-linkek'),
        urlapBottom: bottomOf('summary'),
        vonalY1: vonal && sv && sv.style.display !== 'none' ? Number(vonal.getAttribute('y1')) : null,
        impresszumLathato: !!fent && a.contains(fent),
      }
    })
  const vegeLap = async (): Promise<void> => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1), { timeout: 30_000 }).toBe(true)
  }

  // 1920 x 1080 (the loop's last size): lifted whole, nothing cut
  await vegeLap()
  await expect
    .poll(async () => {
      const a = await lablecAllapot()
      return a.bottom <= a.footerTop - 15 && a.clip === 'none'
    }, { message: 'at 1920 x 1080 the label stands whole above the footer', timeout: 60_000 })
    .toBe(true)
  const nagy = await lablecAllapot()
  expect(nagy.urlapBottom, 'the form row is whole').toBeLessThanOrEqual(nagy.footerTop)
  expect(nagy.top, 'not into the address the world draws').toBeGreaterThanOrEqual(nagy.targyAlja + 23)
  expect(nagy.impresszumLathato, 'the footer link is reachable').toBe(true)
  if (nagy.vonalY1 !== null) expect(Math.abs(nagy.vonalY1 - nagy.top), 'the leader line leaves the lifted label').toBeLessThanOrEqual(2)

  // 1280 x 720: the field, the key and the two links whole, the form row cut at the footer's edge
  await page.setViewportSize({ width: 1280, height: 720 })
  await kapcsolathoz(page)
  await vegeLap()
  await expect
    .poll(async () => (await lablecAllapot()).clip, { message: 'at 1280 x 720 the form row is still cut at the footer', timeout: 60_000 })
    .toMatch(/inset/)
  await expect
    .poll(async () => {
      const a = await lablecAllapot()
      return a.linkekBottom <= a.footerTop
    }, { message: 'at 1280 x 720 the two links stand whole above the footer', timeout: 60_000 })
    .toBe(true)
  const kicsi = await lablecAllapot()
  expect(kicsi.mezoBottom).toBeLessThanOrEqual(kicsi.footerTop)
  expect(kicsi.gombBottom).toBeLessThanOrEqual(kicsi.footerTop)
  expect(kicsi.top, 'not into the address the world draws').toBeGreaterThanOrEqual(kicsi.targyAlja + 23)
  expect(kicsi.impresszumLathato, 'the footer link is reachable').toBe(true)
  if (kicsi.vonalY1 !== null) expect(Math.abs(kicsi.vonalY1 - kicsi.top), 'the leader line leaves the lifted label').toBeLessThanOrEqual(2)

  // a keyboard visitor coming back from the footer (Shift+Tab) lands on the cut form row: the page goes back up until it is whole above the footer, and the stop stays Kapcsolat (the 2026-12-07
  // review, H-01/A-02: the focused summary was 15 % visible, the fields under it 0 %)
  await page.locator('footer.tsec a').first().focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator(`${CIMKE} summary`)).toBeFocused()
  await expect
    .poll(async () => {
      const a = await lablecAllapot()
      return a.urlapBottom <= a.footerTop - 1 && a.clip === 'none'
    }, { message: 'the focused form row stands whole above the footer', timeout: 30_000 })
    .toBe(true)
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('kapcsolat')

  // form mode: at the stop, the open form folds the address rows away and the label rises under the control bar, so every field and the send key are in sight with nothing scrolling inside
  // (the 2026-12-07 review, V-01: at 1280 x 720 the band held 403 px of the 821 px label and only "Név" showed). Closing it brings the rows and the band back.
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await kapcsolathoz(page)
    await page.locator(`${CIMKE} summary`).click()
    await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-urlap', '')
    await expect
      .poll(
        () =>
          page.locator(CIMKE).evaluate((e) => {
            const r = e.getBoundingClientRect()
            const g = e.querySelector('form button[type="submit"]')!.getBoundingClientRect()
            const sav = document.querySelector('[data-vilag-sav]')!.getBoundingClientRect().bottom
            return Math.abs(r.top - (sav + 16)) <= 2 && e.scrollHeight - e.clientHeight <= 1 && g.bottom <= r.bottom && r.bottom <= innerHeight - 8
          }),
        { message: `${w} x ${h}: the open form stands whole under the control bar`, timeout: 30_000 },
      )
      .toBe(true)
    await expect(page.locator(`${CIMKE} .cmz-mezo`)).toBeHidden()
    // where the room under the form is a third of the screen or more (1920 x 1080), the world draws the address there, under the form; at 1280 x 720 it stays under the label
    if (w >= 1920) {
      await expect
        .poll(
          async () => {
            const also = await page.locator(CIMKE).evaluate((e) => e.getBoundingClientRect().bottom)
            const t = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((x) => x.id === 'kapcsolat')?.doboz ?? null)
            return t !== null && t.y0 >= also
          },
          { message: 'the address stands under the open form', timeout: 30_000 },
        )
        .toBe(true)
    }
    await page.locator(`${CIMKE} summary`).click()
    await expect(page.locator(CIMKE)).not.toHaveAttribute('data-cimke-urlap', '')
    await expect(page.locator(`${CIMKE} .cmz-mezo`)).toBeVisible()
  }
})

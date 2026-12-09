import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// The Kapcsolat stop (concept B, step 5, then the owner's pick "Egy lemez" of 2026-12-07 after "the end is still not good"). Its label is the contact end's GROUND PLATE: full width, flush with the bottom of the window (so
// the world frames the address above it), the same ground and the same text column as the footer, which it goes on into at the end of the page. The address field is out of sight (the drawn address and the footer's imprint
// line are the two places the address stands), the copy key and the two mail links are one row of keys at the right, the heading, the reply promise and the form summary at the left. The open form is the card as before
// ("Űrlap-mód"). One world load; the geometry is read at two sizes (1280 x 720 is the tightest), as in e2e/vilag-jelolok.spec.ts. Chromium on SwiftShader, the world admitted through the CI hook.
// The copy key's behaviour and the form are tested in the plain-page and contact specs. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]:not([data-szellem])'

/** The chapter rail, the pinned plate and the control bar, as laid out (the rail's lift is a translate: in its box). */
const sinEsLemez = (page: Page) =>
  page.evaluate(() => {
    const sin = document.querySelector('.vsav-fejezetek')!.getBoundingClientRect()
    const lemez = document.querySelector('.vf-cimke[data-cimke="be"][data-cimke-lemez]:not([data-szellem])')?.getBoundingClientRect() ?? null
    return { sinTeteje: sin.top, sinAlja: sin.bottom, lemezTeteje: lemez ? lemez.top : null, savAlja: document.querySelector('.vsav')!.getBoundingClientRect().bottom }
  })

/** The rail stands clear of the plate (16 px) and under the control bar (2026-12-09 desktop review: at 1280 x 720 it ran 103 px down over the plate at the page's end, 1024 x 640 by 2 px at the stop). */
async function sinTisztan(page: Page, hol: string): Promise<void> {
  await expect
    .poll(
      async () => {
        const g = await sinEsLemez(page)
        return g.lemezTeteje !== null && g.sinAlja <= g.lemezTeteje - 15 && g.sinTeteje >= g.savAlja + 15 ? 'tiszta' : JSON.stringify(g)
      },
      { message: `${hol}: the chapter rail ends clear of the plate and starts under the control bar`, timeout: 30_000 },
    )
    .toBe('tiszta')
}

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

test('Kapcsolat plate: full width, flush with the window bottom under the address, the footer\'s ground and text column, the keys at the right, nothing scrolls inside', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await kapcsolathoz(page)

  const mert: Array<{ w: number; betu: number }> = []
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await kapcsolathoz(page, false)
    await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-alul', '')
    const d = await page.locator(CIMKE).evaluate((e) => {
      const r = e.getBoundingClientRect()
      const cs = getComputedStyle(e)
      const box = (sel: string): { x: number; y: number; right: number; bottom: number; w: number; h: number } => {
        const b = e.querySelector(sel)!.getBoundingClientRect()
        return { x: b.x, y: b.y, right: b.right, bottom: b.bottom, w: b.width, h: b.height }
      }
      const fdata = document.querySelector('footer.tsec .fdata')!.getBoundingClientRect()
      const lablec = getComputedStyle(document.querySelector('footer.tsec')!)
      return {
        x: r.x,
        y: r.y,
        w: r.width,
        bottom: r.bottom,
        gorget: e.scrollHeight - e.clientHeight,
        fs: parseFloat(cs.fontSize),
        bg: cs.backgroundColor,
        lablecBg: lablec.backgroundColor,
        fdataX: fdata.x,
        szel: innerWidth - document.documentElement.clientWidth,
        cim: box('h2'),
        mondat: box('.cmz-mondat'),
        gomb: box('.cmz-gomb'),
        link1: box('.cmz-linkek .lnk:nth-of-type(1)'),
        link2: box('.cmz-linkek .lnk:nth-of-type(2)'),
        urlap: box('summary'),
        vezeto: getComputedStyle(document.querySelector('svg.vf-vezeto')!).display,
      }
    })
    const ablak = w - d.szel
    // a full-width plate, flush with the bottom of the window (not lifted: the lift is for the end of the page only)
    expect(Math.abs(d.x), 'plate left edge').toBeLessThanOrEqual(1)
    expect(Math.abs(d.w - ablak), `plate ${d.w} px wide in a ${ablak} px window`).toBeLessThanOrEqual(1)
    expect(Math.abs(d.bottom - h), 'plate foot at the window bottom').toBeLessThanOrEqual(1)
    expect(d.gorget, 'no scroll inside the plate').toBeLessThanOrEqual(1)
    // the footer's ground (one plate with it) and its text column (the heading's left edge is the legal lines' left edge)
    expect(d.bg, 'the plate has the footer\'s ground').toBe(d.lablecBg)
    expect(Math.abs(d.cim.x - d.fdataX), `heading left ${d.cim.x} against the footer text ${d.fdataX}`).toBeLessThanOrEqual(2)
    // the world's address stands wholly above the plate (the plate has no leader line: it stands right under the address)
    const targy = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'kapcsolat')?.doboz ?? null)
    expect(targy).not.toBeNull()
    expect(d.y, 'not into the address the world draws').toBeGreaterThanOrEqual(targy!.y1 + 23)
    expect(d.vezeto, 'no leader line').toBe('none')
    // the heading, the reply promise and the form summary at the left; the copy key and the two mail links one row of 44 px keys at the right, in the same text column on both sides
    expect(d.cim.right).toBeLessThanOrEqual(d.gomb.x)
    expect(d.mondat.right).toBeLessThanOrEqual(d.gomb.x)
    expect(Math.abs(d.gomb.y - d.link1.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(d.link1.y - d.link2.y)).toBeLessThanOrEqual(1)
    expect(d.gomb.h).toBeGreaterThanOrEqual(44)
    expect(d.link1.h).toBeGreaterThanOrEqual(44)
    expect(d.gomb.right).toBeLessThanOrEqual(d.link1.x)
    expect(d.link1.right).toBeLessThanOrEqual(d.link2.x)
    expect(Math.abs(ablak - d.link2.right - d.cim.x), 'the keys end where the text column ends (the same distance from the right)').toBeLessThanOrEqual(2)
    for (const b of [d.cim, d.mondat, d.gomb, d.link1, d.link2, d.urlap]) expect(b.bottom).toBeLessThanOrEqual(d.bottom)
    // the address field is out of sight: the drawn address and the footer are where it stands; the copy key stays, described by it
    await expect(page.locator(`${CIMKE} .cmz-cim`)).toBeHidden()
    await expect(page.locator(`${CIMKE} .cmz-gomb`)).toBeVisible()
    await expect(page.locator(`${CIMKE} .cmz-svg`)).toBeHidden()
    mert.push({ w, betu: d.fs })
  }

  // the type grows with the screen (13.4 px / 15.4 px)
  expect(mert[0].betu).toBeGreaterThanOrEqual(13)
  expect(mert[0].betu).toBeLessThan(15)
  expect(mert[1].betu).toBeGreaterThan(14.5)
  expect(mert[1].betu).toBeLessThan(17)

  // at the stop itself the plate is not lifted (the lift is for the end of the page only)
  await expect(page.locator(CIMKE)).toHaveCSS('translate', 'none')

  // where the page ends the footer (about 160 px tall, opaque) rises into the window and the plate goes up with it, flush: no air and no cut at either size (the card it replaced was cut at 1280 x 720), the plate still
  // under the address the world draws, the footer's legal links reachable and the "Az elejére" link at the end that takes the visitor back to the opening. Last, as it moves the page.
  const lablecAllapot = (): Promise<{
    footerTop: number
    top: number
    bottom: number
    targyAlja: number
    clip: string
    gombBottom: number
    linkekBottom: number
    urlapBottom: number
    impresszumLathato: boolean
    felLathato: boolean
  }> =>
    page.evaluate(() => {
      const c = document.querySelector<HTMLElement>('.vf-cimke[data-cimke="be"]:not([data-szellem])')!
      const r = c.getBoundingClientRect()
      const bottomOf = (sel: string): number => c.querySelector(sel)!.getBoundingClientRect().bottom
      const eleres = (a: HTMLElement | null): boolean => {
        if (!a) return false
        const ar = a.getBoundingClientRect()
        if (ar.width === 0 || ar.height === 0) return false
        const fent = document.elementFromPoint(ar.x + ar.width / 2, ar.y + ar.height / 2)
        return !!fent && a.contains(fent)
      }
      return {
        footerTop: document.querySelector('footer.tsec')!.getBoundingClientRect().top,
        top: r.top,
        bottom: r.bottom,
        targyAlja: window.__vilagFooldal!.vilag()!.allapot().targyak.find((t) => t.id === 'kapcsolat')!.doboz.y1,
        clip: getComputedStyle(c).clipPath,
        gombBottom: bottomOf('.cmz-gomb'),
        linkekBottom: bottomOf('.cmz-linkek'),
        urlapBottom: bottomOf('summary'),
        impresszumLathato: eleres(document.querySelector<HTMLElement>('footer.tsec a[href="/impresszum/"]')),
        felLathato: eleres(document.querySelector<HTMLElement>('footer.tsec a.vf-fel')),
      }
    })
  const vegeLap = async (): Promise<void> => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1), { timeout: 30_000 }).toBe(true)
  }

  for (const [w, h] of [
    [1920, 1080],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await kapcsolathoz(page)
    await vegeLap()
    // flush on the footer: the plate's foot is the footer's top edge (to a px), and nothing of the plate is cut (a clip of at most the px it runs under the footer)
    await expect
      .poll(
        async () => {
          const a = await lablecAllapot()
          return Math.abs(a.bottom - a.footerTop) <= 1.5 && (a.clip === 'none' || /^inset\(-40px -40px [0-2]px( -40px)?\)$/.test(a.clip))
        },
        { message: `${w} x ${h}: the plate stands flush on the footer, whole`, timeout: 60_000 },
      )
      .toBe(true)
    const a = await lablecAllapot()
    expect(a.urlapBottom, 'the form row is whole').toBeLessThanOrEqual(a.footerTop + 1)
    expect(a.linkekBottom).toBeLessThanOrEqual(a.footerTop + 1)
    expect(a.gombBottom).toBeLessThanOrEqual(a.footerTop + 1)
    expect(a.top, 'not into the address the world draws').toBeGreaterThanOrEqual(a.targyAlja + 23)
    expect(a.impresszumLathato, 'the footer link is reachable').toBe(true)
    expect(a.felLathato, 'the "Az elejére" link is reachable').toBe(true)
    await sinTisztan(page, `${w} x ${h}, the page's end`)
    // E1 (owner 2026-12-08, "pár animáció még"): the plate arrives in the label's own language: the label's 3 px pen line (its ::before, no fade gradient any more) draws across the top, and the promise, the
    // copy key and the two link keys fade in after the heading, 60 ms apart, from 140 ms on (computed style: the animations themselves are over by now; they run once, on arrival)
    const toll = await page.locator(CIMKE).evaluate((e) => {
      const c = getComputedStyle(e, '::before')
      return { tartalom: c.content, nev: c.animationName, magas: c.height }
    })
    expect(toll.tartalom).toBe('""')
    expect(toll.nev).toBe('vf-cimke-toll, vf-cimke-ki')
    expect(toll.magas).toBe('3px')
    const lepcso = await page.locator(CIMKE).evaluate((e) =>
      ['.cmz-mondat', '.cmz-sor', '.cmz-linkek .lnk:nth-of-type(1)', '.cmz-linkek .lnk:nth-of-type(2)'].map((q) => {
        const c = getComputedStyle(e.querySelector(q)!)
        return [c.animationName, c.animationDelay, c.animationFillMode, c.animationDuration]
      }),
    )
    expect(lepcso).toEqual([
      ['vf-cimke-blokk', '0.14s', 'backwards', '0.16s'],
      ['vf-cimke-blokk', '0.26s', 'backwards', '0.16s'],
      ['vf-cimke-blokk', '0.32s', 'backwards', '0.16s'],
      ['vf-cimke-blokk', '0.38s', 'backwards', '0.16s'],
    ])
  }

  // E3: the arrow of "Az elejére" steps up while the link is pointed at (two clicks, 120 ms) and back; E2: a key of the plate drops 2 px while it is pressed and comes back (80 ms, the colour change kept)
  const fel = page.locator('footer.tsec a.vf-fel')
  await expect(fel.locator('> span')).toHaveCSS('transition-duration', '0.12s')
  await expect(fel.locator('> span')).toHaveCSS('translate', 'none')
  await fel.hover()
  await expect(fel.locator('> span')).toHaveCSS('translate', '0px -3px')
  await page.mouse.move(2, 2)
  await expect(fel.locator('> span')).toHaveCSS('translate', 'none')
  const kulcs = page.locator(`${CIMKE} .cmz-linkek .lnk`).first()
  await expect(kulcs).toHaveCSS('transition-property', 'translate, color')
  await expect(kulcs).toHaveCSS('transition-duration', '0.08s, 0.12s')
  const doboz = (await kulcs.boundingBox())!
  await page.mouse.move(doboz.x + doboz.width / 2, doboz.y + doboz.height / 2)
  await page.mouse.down()
  await expect(kulcs).toHaveCSS('translate', '0px 2px')
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect(kulcs).toHaveCSS('translate', 'none')

  // "Az elejére" takes the visitor back to the opening
  await page.locator('footer.tsec a.vf-fel').click()
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { message: 'the link goes back to the opening', timeout: 60_000 }).toBe('nyitas')
  await expect.poll(() => page.locator('.vsav-fejezetek').evaluate((e) => e.style.getPropertyValue('--vf-sin-fel')), { message: 'without the plate the rail is back in its place' }).toBe('')

  // a keyboard visitor coming back from the footer (Shift+Tab) lands on the form summary, the last control of the plate, and it is whole above the footer (the 2026-12-07 review, H-01/A-02)
  await kapcsolathoz(page)
  await vegeLap()
  await page.locator('footer.tsec a').first().focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator(`${CIMKE} summary`)).toBeFocused()
  await expect
    .poll(async () => {
      const a = await lablecAllapot()
      return a.urlapBottom <= a.footerTop + 1
    }, { message: 'the focused form row stands whole above the footer', timeout: 30_000 })
    .toBe(true)
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('kapcsolat')

  // a short laptop window: at the stop itself the plate reached the rail's foot (by 2 px)
  await page.setViewportSize({ width: 1024, height: 640 })
  await kapcsolathoz(page)
  await sinTisztan(page, '1024 x 640, at the stop')

  // a window under 700 px wide has no room for the plate (three keys and a heading): the label stays the card, 16 px clear of the bottom, as at the other stops
  await page.setViewportSize({ width: 640, height: 900 })
  await kapcsolathoz(page)
  await expect(page.locator(CIMKE)).not.toHaveAttribute('data-cimke-lemez', '')
  const szuk = await page.locator(CIMKE).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { w: r.width, bottom: r.bottom }
  })
  expect(szuk.w).toBeLessThan(640)
  expect(Math.abs(szuk.bottom - (900 - 16)), 'the card stands 16 px above the window bottom').toBeLessThanOrEqual(2)

  // form mode: at the stop, the open form folds the address rows away and the label is the card again, risen under the control bar, so every field and the send key are in sight with nothing scrolling inside
  // (the 2026-12-07 review, V-01: at 1280 x 720 the band held 403 px of the 821 px label and only "Név" showed). Closing it brings the plate back.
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
    await expect(page.locator(`${CIMKE} .cmz-gomb`)).toBeHidden()
    // the card, not the plate: it is narrower than the window
    expect(await page.locator(CIMKE).evaluate((e) => e.getBoundingClientRect().width)).toBeLessThan(w * 0.6)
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
    await expect(page.locator(`${CIMKE} .cmz-gomb`)).toBeVisible()
  }
})

import { expect, test, type Page } from '@playwright/test'
import { modValaszt, palettaValaszt, SAV_KULCS, temaMenuNyit } from './support/tema'
import AxeBuilder from '@axe-core/playwright'
import { MEGALLOK, MEGALLO_P, type MegalloId } from '../src/site/vilag-fooldal/utvonal'

// Stage 2 fixed control bar on the world home page (contract K1-K10).
// Chromium on SwiftShader: world mode is admitted via `window.__vilagProba = { szoftveres: true }`.
test.describe.configure({ timeout: 240_000 })

/** The rail's keys: one per stop (the six stops of the route; no stop shares a chapter key since the works station is the one Bizonyíték stop). */
const SIN = [...MEGALLOK]

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function szoftveresEngedely(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
}

const fazis = (page: Page) => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null)

async function vilagNyit(page: Page): Promise<void> {
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => fazis(page), { timeout: 120_000 }).toBe('nyitva')
}

async function simaVege(page: Page): Promise<void> {
  await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect(page.locator('.vilag')).toHaveCount(0)
  const csak = page.locator('[data-vilag-csak]')
  expect(await csak.count()).toBeGreaterThan(0)
  for (const el of await csak.all()) await expect(el).toBeHidden()
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  expect(await page.evaluate(() => typeof window.__vilagFooldal)).toBe('undefined')
  await expect(page.locator('#munkak')).toBeVisible()
  expect(await page.locator('#retegek').evaluate((el) => getComputedStyle(el).display)).not.toBe('none')
}

async function animaciokVege(page: Page): Promise<void> {
  await page.waitForFunction(
    () => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity),
    undefined,
    { timeout: 30_000 },
  )
}

async function helyen(page: Page, id: MegalloId): Promise<void> {
  const cel = MEGALLO_P[id]
  await expect
    .poll(
      async () => {
        const a = await page.evaluate(() => {
          const f = window.__vilagFooldal
          return { aktualis: f?.aktualis() ?? null, p: f?.vilag()?.allapot().p ?? null }
        })
        return a.aktualis === id && a.p !== null && Math.abs(a.p - cel) <= 0.02 ? 'ott' : JSON.stringify(a)
      },
      { timeout: 30_000, message: `the stop ${id} at p ${cel}` },
    )
    .toBe('ott')
}

async function megallt(page: Page, id: MegalloId): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(
          (m) =>
            new Promise<string>((kesz) => {
              const elotte = window.scrollY
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  const aktualis = window.__vilagFooldal?.aktualis() ?? null
                  kesz(aktualis === m && window.scrollY === elotte ? 'all' : JSON.stringify({ aktualis, elotte, utana: window.scrollY }))
                }),
              )
            }),
          id,
        ),
      { timeout: 30_000, message: `the scroll settles at the stop ${id}` },
    )
    .toBe('all')
}

test('K1: the control bar sits after the skip link and Sima nézet is the second Tab stop', async ({ page }) => {
  await vilagNyit(page)
  const sav = page.locator('div.vsav[data-vilag-sav]')
  await expect(sav).toHaveCount(1)
  expect(
    await page.evaluate(() => document.querySelector('a.ugras')?.nextElementSibling?.matches('div.vsav[data-vilag-sav]') ?? false),
    'the bar sits right after the skip link',
  ).toBe(true)
  const sima = sav.locator('[data-vsav="sima"][data-vilag-sima]')
  await expect(sima).toBeVisible()
  await expect(sima).toHaveText('Sima nézet')

  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.activeElement?.matches('a.ugras') ?? false), 'first Tab stop is the skip link').toBe(true)
  await page.keyboard.press('Tab')
  expect(
    await page.evaluate(() => document.activeElement?.matches('[data-vilag-sav] [data-vsav="sima"][data-vilag-sima]') ?? false),
    'second Tab stop is the bar Sima nézet button',
  ).toBe(true)
})

test('K3: the bar replaces the header navigation in world mode and Kapcsolat moves to the stop', async ({ page }) => {
  await vilagNyit(page)
  await expect(page.locator('header.hdr')).toBeHidden()
  const nav = page.getByRole('navigation', { name: 'Fő navigáció', exact: true })
  await expect(nav).toHaveCount(1)
  expect(await nav.evaluate((el) => Boolean(el.closest('[data-vilag-sav]')))).toBe(true)
  const linkek = await nav.locator('a').evaluateAll((els) =>
    els.map((el) => ({ szoveg: el.textContent?.trim() ?? '', href: el.getAttribute('href') })),
  )
  expect(linkek).toEqual([
    { szoveg: 'Munkák', href: '/munkaim/' },
    { szoveg: 'Csomagok', href: '/megrendeles/' },
    { szoveg: 'Kapcsolat', href: '#kapcsolat' },
  ])

  await nav.locator('a', { hasText: 'Kapcsolat' }).click()
  await helyen(page, 'kapcsolat')
  await megallt(page, 'kapcsolat')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'))
  expect(await fazis(page)).toBe('nyitva')
})

test('K6: the chapter rail lists the six stops in order, one key each, jumps on click and tracks scroll', async ({ page }) => {
  await vilagNyit(page)
  const gombok = page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet')
  const ids = await gombok.evaluateAll((els) => els.map((el) => el.getAttribute('data-megallo')))
  const megallokIds = await page.evaluate(() => window.__vilagFooldal!.megallok().map((m) => m.id))
  expect(megallokIds).toEqual([...MEGALLOK])
  expect(ids).toEqual(SIN)

  // the Bizonyíték stop (the works' wall) is one key of its own
  await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), 'bizonyitek' as MegalloId)
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe('bizonyitek')
  await expect(page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[data-megallo="bizonyitek"]')).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[aria-current="step"]')).toHaveCount(1)

  const harmadikId = SIN[2]
  const harmadik = gombok.nth(2)
  await harmadik.click()
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe(harmadikId)
  await expect(harmadik).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[aria-current="step"]')).toHaveCount(1)

  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await expect(page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[data-megallo="kapcsolat"]')).toHaveAttribute('aria-current', 'step', {
    timeout: 30_000,
  })
  await expect(page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[aria-current="step"]')).toHaveCount(1)
})

test('K7: the pause switch drives the world controller and reflects its state, and the bar has no sound key', async ({ page }) => {
  await vilagNyit(page)
  const mozgas = page.locator('[data-vilag-sav] [data-vsav="mozgas"]')
  await expect(mozgas).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.szunetel())).toBe(false)

  await mozgas.click()
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.szunetel())).toBe(true)
  await expect(mozgas).toHaveAttribute('aria-checked', 'false')

  await mozgas.click()
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal!.szunetel())).toBe(false)
  await expect(mozgas).toHaveAttribute('aria-checked', 'true')

  await expect(page.locator('[data-vilag-sav] [data-vsav="hang"]'), 'the bar has no sound key').toHaveCount(0)
})

test('K10: a chapter-rail jump moves the focus to the stop and the next Tab does not scroll back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await vilagNyit(page)
  const id: MegalloId = 'bemutatok'
  const gomb = page.locator(`[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[data-megallo="${id}"]`)
  await gomb.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe(id)
  await megallt(page, id)
  const fokuszaMegallon = await page.evaluate(
    (m) => document.activeElement === document.querySelector(`[data-vilag-megallo="${m}"]`),
    id,
  )
  expect(fokuszaMegallon, 'the focus moved to the stop').toBe(true)

  const horgony = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Tab')
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            new Promise<string>((kesz) => {
              const elotte = window.scrollY
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  kesz(window.scrollY === elotte ? 'all' : JSON.stringify({ elotte, utana: window.scrollY }))
                }),
              )
            }),
        ),
      { timeout: 30_000, message: 'the scroll settles after Tab' },
    )
    .toBe('all')
  const utana = await page.evaluate(() => window.scrollY)
  expect(utana, `Tab did not scroll back to the top (scrollY=${utana}, horgony=${horgony})`).toBeGreaterThanOrEqual(horgony - 2)

  // The anchors come from the stop sections, not from their sticky panels: a jump back to a passed stop lands where a forward jump lands.
  await test.step('a rail jump back from the bottom lands where the jump from the top landed', async () => {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await megallt(page, 'nyitas')
    await gomb.click()
    await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe(id)
    await megallt(page, id)
    const y1 = await page.evaluate(() => window.scrollY)

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await megallt(page, 'kapcsolat')

    await gomb.click()
    await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe(id)
    await megallt(page, id)
    const y2 = await page.evaluate(() => window.scrollY)
    expect(Math.abs(y2 - y1), `the second jump lands at the first (y1=${y1}, y2=${y2})`).toBeLessThanOrEqual(2)
  })
})

// The 2026-12-09 desktop review (WCAG 2.4.3, 2.4.7): from the chapter rail's last key the next Tab reaches the opening's first button, but the browser scrolled only until the button showed, where the
// opening's words had already faded out: the focused button was at opacity 0. The next Tabs went into the Bemutatók card, which stood plain at the bottom of the screen with the world still at the
// opening. A keyboard focus in a stop the visitor is not at now takes the page to that stop's anchor (vilag-fooldal.ts).
test('K11: Tab past the chapter rail lands on the opening with its words in sight, and into the next stop with its label pinned', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await page.locator('.vsav-fejezet[data-megallo="bizonyitek"]').click()
  await helyen(page, 'bizonyitek')
  const fokusz = () =>
    page.evaluate(() => {
      const a = document.activeElement
      if (!(a instanceof HTMLElement)) return null
      let atlatszo = 1
      for (let e: HTMLElement | null = a; e; e = e.parentElement) atlatszo *= Number(getComputedStyle(e).opacity)
      const r = a.getBoundingClientRect()
      return {
        megallo: a.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') ?? null,
        rogzitve: a.closest('.vf-cimke')?.getAttribute('data-cimke') === 'be',
        atlatszo,
        kepen: r.top >= 0 && r.bottom <= innerHeight,
        aktualis: window.__vilagFooldal?.aktualis() ?? null,
        y: Math.round(scrollY),
      }
    })
  await page.locator('.vsav-fejezet[data-megallo="kapcsolat"]').focus()
  await page.keyboard.press('Tab')
  await expect.poll(async () => (await fokusz())?.megallo, { message: 'the next Tab stop after the rail is in the opening' }).toBe('nyitas')
  await expect
    .poll(async () => {
      const f = await fokusz()
      return f && f.aktualis === 'nyitas' && f.y <= 1 && f.atlatszo >= 0.99 && f.kepen ? 'latszik' : JSON.stringify(f)
    }, { message: 'the page is back at the opening and the focused button is in sight, not faded out', timeout: 30_000 })
    .toBe('latszik')
  // on through the opening's buttons into the Bemutatók card
  for (let i = 0; i < 4 && (await fokusz())?.megallo === 'nyitas'; i++) await page.keyboard.press('Tab')
  await expect
    .poll(async () => {
      const f = await fokusz()
      return f && f.megallo === 'bemutatok' && f.aktualis === 'bemutatok' && f.rogzitve && f.kepen ? 'kituzve' : JSON.stringify(f)
    }, { message: 'the focus in the Bemutatók card takes the page to the stop: the card is the pinned label and the control is in sight', timeout: 30_000 })
    .toBe('kituzve')
})

test('K8: below 700 px the menu opens and closes with the Menü button and Escape', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await vilagNyit(page)
  const menu = page.locator('[data-vilag-sav] [data-vsav="menu"]')
  const linkek = page.locator('[data-vilag-sav] nav a')
  await expect(menu).toBeVisible()
  await expect(menu).toHaveText('Menü')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(linkek).toHaveCount(3)
  for (const l of await linkek.all()) await expect(l).toBeHidden()

  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  for (const l of await linkek.all()) await expect(l).toBeVisible()

  // the Téma panel opening in the menu does not move the "Mozgás" key beside its key (UI review 2026-12-09: it dropped 178 px to the panel's middle)
  const mozgas = page.locator('[data-vilag-sav] [data-vsav="mozgas"]')
  const elotte = await mozgas.boundingBox()
  await temaMenuNyit(page, SAV_KULCS)
  const utana = await mozgas.boundingBox()
  expect(Math.abs(utana!.y - elotte!.y), 'the Mozgás key stays on its row').toBeLessThan(2)
  await page.locator(SAV_KULCS).click()
  await expect(page.locator(SAV_KULCS)).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')

  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  for (const l of await linkek.all()) await expect(l).toBeHidden()
  await expect(menu).toBeFocused()
})

test('K5: every exit from world mode removes the control bar and its style and restores the header', async ({ page }) => {
  test.setTimeout(3 * 240_000)
  const sav = page.locator('[data-vilag-sav]')
  const stilus = page.locator('style[data-vilag-sav-stilus]')
  const hdr = page.locator('header.hdr')

  await test.step('a lost WebGL context', async () => {
    await page.goto('about:blank')
    await vilagNyit(page)
    await expect(sav).toHaveCount(1)
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('.vilag canvas.vilag-vaszon')!.getContext('webgl2')!
      gl.getExtension('WEBGL_lose_context')!.loseContext()
    })
    await simaVege(page)
    await expect(sav).toHaveCount(0)
    await expect(stilus).toHaveCount(0)
    await expect(hdr).toBeVisible()
  })

  await test.step('location.hash = #munkak', async () => {
    await page.goto('about:blank')
    await vilagNyit(page)
    await expect(sav).toHaveCount(1)
    await page.evaluate(() => {
      location.hash = '#munkak'
    })
    await simaVege(page)
    await expect(sav).toHaveCount(0)
    await expect(stilus).toHaveCount(0)
    await expect(hdr).toBeVisible()
  })

  await test.step('the bar Sima nézet button', async () => {
    await page.goto('about:blank')
    await vilagNyit(page)
    await expect(sav).toHaveCount(1)
    await sav.locator('[data-vsav="sima"]').click()
    await simaVege(page)
    await expect(sav).toHaveCount(0)
    await expect(stilus).toHaveCount(0)
    await expect(hdr).toBeVisible()
  })
})

test('K4: the bar\'s Téma menu: light / dark flips the theme, the palette changes at once and the world follows it; both are stored and survive a reload; Escape closes it', async ({ page }) => {
  test.setTimeout(2 * 240_000)
  await vilagNyit(page)
  const kulcs = page.locator('[data-vilag-sav] .vsav-tema')
  await expect(kulcs).toHaveAttribute('aria-expanded', 'false')
  await expect(kulcs).toBeVisible()
  const elotte = await html(page).getAttribute('data-tema')
  const uj = elotte === 'sotet' ? 'vilagos' : 'sotet'
  const toll = () => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().szinek.toll)

  const panel = await temaMenuNyit(page, SAV_KULCS)
  await expect(kulcs).toHaveAttribute('aria-expanded', 'true')
  await modValaszt(page, uj, SAV_KULCS)
  await expect.poll(() => html(page).getAttribute('data-tema')).toBe(uj)
  expect(await page.evaluate(() => localStorage.getItem('jel-tema'))).toBe(uj)

  const tollElotte = await toll()
  await palettaValaszt(page, 'smaragd', SAV_KULCS)
  await expect(html(page)).toHaveAttribute('data-paletta', 'smaragd')
  expect(await page.evaluate(() => localStorage.getItem('jel-paletta'))).toBe('smaragd')
  // the world reads the tokens again and eases to them: its pen colour (--jel, linear light) ends at Smaragd's green, away from the gold it had
  await expect.poll(async () => (await toll()).map((v) => v.toFixed(3)).join()).not.toBe(tollElotte.map((v) => v.toFixed(3)).join())
  await expect.poll(async () => { const t = await toll(); return t[1]! > t[0]! && t[1]! > t[2]! }, { timeout: 10_000 }).toBe(true)

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(kulcs).toHaveAttribute('aria-expanded', 'false')
  await expect(kulcs).toBeFocused()

  await page.reload()
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => fazis(page), { timeout: 120_000 }).toBe('nyitva')
  await expect(html(page)).toHaveAttribute('data-tema', uj)
  await expect(html(page)).toHaveAttribute('data-paletta', 'smaragd')
  const panel2 = await temaMenuNyit(page, SAV_KULCS)
  await expect(panel2.locator(`input[value="${uj}"]`)).toBeChecked()
  await expect(panel2.locator('input[value="smaragd"]')).toBeChecked()
  const t = await toll()
  expect(t[1]!, 'the world starts in the stored palette').toBeGreaterThan(t[0]!)
})

test('axe passes with the control bar at 1280x720 and with the mobile menu open at 360x740', async ({ page }) => {
  test.setTimeout(2 * 240_000)
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  await expect(page.locator('[data-vilag-sav]')).toBeVisible()
  await animaciokVege(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('about:blank')
  await vilagNyit(page)
  await animaciokVege(page)
  const menu = page.locator('[data-vilag-sav] [data-vsav="menu"]')
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await animaciokVege(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('K9: at 768x1024 and 1280x800 the chapter rail does not overlap the top row', async ({ page }) => {
  test.setTimeout(2 * 240_000)
  for (const meret of [
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    await test.step(`${meret.width}x${meret.height}`, async () => {
      await page.setViewportSize(meret)
      await page.goto('about:blank')
      await vilagNyit(page)
      await animaciokVege(page)
      const fejezetek = page.locator('[data-vilag-sav] .vsav-fejezetek')
      const sor = page.locator('[data-vilag-sav] .vsav-sor')
      await expect(fejezetek).toBeVisible()
      await expect(sor).toBeVisible()
      const m = await page.evaluate(() => {
        const sav = document.querySelector<HTMLElement>('[data-vilag-sav]')!
        const sorRect = sav.querySelector<HTMLElement>('.vsav-sor')!.getBoundingClientRect()
        const fejezetekRect = sav.querySelector<HTMLElement>('.vsav-fejezetek')!.getBoundingClientRect()
        return {
          pozicio: getComputedStyle(sav).position,
          sorAlja: sorRect.bottom,
          fejezetekTeteje: fejezetekRect.top,
        }
      })
      expect(m.pozicio, `the bar is position: fixed: ${JSON.stringify(m)}`).toBe('fixed')
      expect(m.fejezetekTeteje, `the rail is at or below the top row: ${JSON.stringify(m)}`).toBeGreaterThanOrEqual(m.sorAlja)
    })
  }
})

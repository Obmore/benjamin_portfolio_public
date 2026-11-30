import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { KALAND } from '../src/content/kaland'
import { MINTAK } from '../src/content/mintak'
import { JATEK_ESEMENY } from '../src/site/jatek-esemeny'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'
import { SZONDA_TAV } from '../src/vilag/feliratok'

// Stage 4b of the world home page: the chapter mini-games (docs/brief/4-jatekos-reteg.md 4; this file covers Gépadat (4.1) and Évek (4.3)).
// Chromium on SwiftShader with the world admitted through the CI hook as in e2e/vilag-fooldal.spec.ts.
// CI time is the constraint (all world specs share one shard): every world-on test runs on ONE world load,
// a serial group whose beforeAll opens the page, with a reset between tests, and later games add their tests to that group;
// the world-off case is the only other page load.
test.describe.configure({ timeout: 240_000 })

const N = MINTAK.gepadat.ertekek.length
const PERC = 102
const CSUSZKA = '[data-jatek="gepadat"] input[type="range"]'
const KIIRAS = '[data-jatek="gepadat"] output'
const EVEK_CSUSZKA = '[data-jatek="evek"] input[type="range"]'
const EVEK_SOROK = '#vilag-evek .vf-evek tbody tr'
const PANEL_VAGY_VEZERLO = 'a, button, input, select, textarea, label, details, .vf-panel, [data-vilag-megallo] > .in'

// Window.__vilagProba and Window.__vilagFooldal are declared by e2e/vilag-fooldal.spec.ts (one global declaration for the e2e project).

/** Opens the home page in world mode through the CI hook and waits until the world is open. */
async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect
    .poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 })
    .toBe('nyitva')
}

/** Jumps to a game's stop and waits until the page names it current and the camera reaches its route position. */
async function ugrikOda(page: Page, id: 'gepadat' | 'evek'): Promise<void> {
  const cel = MEGALLO_P[id]
  await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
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

/** Reads the active game id and pinned item index from the world state, or null when no world is running. */
function jatek(page: Page): Promise<{ id: string | null; i: number | null } | null> {
  return page.evaluate(() => {
    const j = window.__vilagFooldal?.vilag()?.allapot().jatek
    return j ? { id: j.id, i: j.i } : null
  })
}

/** Dispatches the game contract event on document from the test. */
async function kuld(page: Page, jatekId: 'gepadat' | 'evek', i: number | null, forras: 'lap' | 'vilag'): Promise<void> {
  await page.evaluate(
    ({ esemeny, id, ertek, honnan }) => {
      document.dispatchEvent(new CustomEvent(esemeny, { detail: { jatek: id, i: ertek, forras: honnan } }))
    },
    { esemeny: JATEK_ESEMENY, id: jatekId, ertek: i, honnan: forras },
  )
}

/** Resets both games in the world and the panels through the game contract, and jumps to the Gépadat stop. */
async function alaphelyzet(page: Page): Promise<void> {
  await page.evaluate(() => window.__vilagFooldal!.szunet(false))
  for (const id of ['gepadat', 'evek'] as const) {
    await kuld(page, id, null, 'lap')
    await kuld(page, id, null, 'vilag')
  }
  await ugrikOda(page, 'gepadat')
  await expect.poll(async () => (await jatek(page))?.i).toBeNull()
  await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
  await expect(page.locator(EVEK_CSUSZKA)).toHaveValue('0')
  await expect(page.locator(EVEK_SOROK + '[data-kiemelt]')).toHaveCount(0)
}

/** Returns the screen centre of `.vilag-szonda-gyuru` when `.vilag-szonda` has computed opacity >= 0.5, else null. */
function gyuru(page: Page): Promise<{ x: number; y: number } | null> {
  return page.evaluate(() => {
    const szonda = document.querySelector<HTMLElement>('.vilag-szonda')
    const kor = document.querySelector<HTMLElement>('.vilag-szonda-gyuru')
    if (!szonda || !kor) return null
    const opacity = Number.parseFloat(window.getComputedStyle(szonda).opacity)
    if (!Number.isFinite(opacity) || opacity < 0.5) return null
    const r = kor.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return null
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
}

/** Polls until the probe ring centre is present and stationary within 0.5 px across two animation frames. */
async function allo(page: Page): Promise<{ x: number; y: number }> {
  let kozep: { x: number; y: number } | null = null
  await expect
    .poll(async () => {
      const elotte = await gyuru(page)
      if (!elotte) return false
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => resolve())
            })
          }),
      )
      const utana = await gyuru(page)
      if (!utana) return false
      if (Math.hypot(utana.x - elotte.x, utana.y - elotte.y) > 0.5) return false
      kozep = utana
      return true
    })
    .toBe(true)
  return kozep!
}

/** Dispatches a primary touch tap on the element at (x, y) and returns whether it hit a panel/control or the world. */
function koppint(page: Page, x: number, y: number): Promise<'panel' | 'vilag'> {
  return page.evaluate(
    ({ px, py, szelekt }) => {
      const el = document.elementFromPoint(px, py)
      if (!el) return 'vilag'
      const o: PointerEventInit = {
        pointerId: 41,
        pointerType: 'touch',
        isPrimary: true,
        clientX: px,
        clientY: py,
        bubbles: true,
        cancelable: true,
        composed: true,
      }
      el.dispatchEvent(new PointerEvent('pointerdown', o))
      el.dispatchEvent(new PointerEvent('pointerup', o))
      return el.closest(szelekt) ? 'panel' : 'vilag'
    },
    { px: x, py: y, szelekt: PANEL_VAGY_VEZERLO },
  )
}

test.describe('the chapter games on one world load', () => {
  test.describe.configure({ mode: 'serial' })
  let page: Page

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
    await vilagNyit(page)
  })

  test.afterAll(async () => {
    await page.close()
  })

  test.beforeEach(async () => {
    await alaphelyzet(page)
  })

  test('Gépadat: the range runs over the minutes of the run, set from the data, and starts on the first minute with nothing pinned', async () => {
    const csuszka = page.getByLabel(KALAND.jatek.gepadat)
    const kiiras = page.locator(KIIRAS)
    await expect(csuszka).toHaveAttribute('type', 'range')
    await expect(csuszka).toHaveAttribute('min', '0')
    await expect(csuszka).toHaveAttribute('max', String(N - 1))
    await expect(csuszka).toHaveValue('0')
    const elso = KALAND.gepadat.olvasat(0)
    await expect(csuszka).toHaveAttribute('aria-valuetext', elso)
    await expect(kiiras).toHaveText(elso)
    await expect(kiiras).toHaveAttribute('aria-live', 'off')
    expect((await jatek(page))?.i).toBeNull()
  })

  test('Gépadat by keyboard: Home, then ArrowRight × 102, names minute 102 in the panel and pins it in the world', async () => {
    const csuszka = page.locator(CSUSZKA)
    await csuszka.focus()
    await page.keyboard.press('Home')
    for (let k = 0; k < PERC; k++) {
      await page.keyboard.press('ArrowRight')
    }
    const szoveg = KALAND.gepadat.olvasat(PERC)
    await expect(page.locator(KIIRAS)).toHaveText(szoveg)
    await expect(csuszka).toHaveAttribute('aria-valuetext', szoveg)
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await expect.poll(() => gyuru(page)).not.toBeNull()
  })

  test('Gépadat by touch: a tap on the ring of minute 102 pins minute 102, and the panel follows', async () => {
    await page.locator(CSUSZKA).evaluate((el: HTMLInputElement, ertek: number) => {
      el.value = String(ertek)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, PERC)
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    const c = await allo(page)
    await kuld(page, 'gepadat', null, 'lap')
    await kuld(page, 'gepadat', null, 'vilag')
    await expect.poll(async () => (await jatek(page))?.i).toBeNull()
    await expect.poll(() => gyuru(page)).toBeNull()
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
    expect(await koppint(page, c.x, c.y)).toBe('vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await expect(page.locator(CSUSZKA)).toHaveValue(String(PERC))
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(PERC))
  })

  test('Gépadat by touch: a tap on the world off the ribbon clears the pin, and the panel goes back to its default', async () => {
    await page.locator(CSUSZKA).evaluate((el: HTMLInputElement, ertek: number) => {
      el.value = String(ertek)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, PERC)
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    const c = await allo(page)
    // The left edge beside the panel; the ribbon of this stop lies right of the middle of the screen, scripts/vilag-jatek.test.mjs puts minute 102 there.
    const pont = await page.evaluate((szelekt) => {
      for (const y of [160, 240, 320, 400, 480]) {
        for (const x of [8, 24, 40]) {
          const el = document.elementFromPoint(x, y)
          if (el && !el.closest(szelekt)) return { x, y }
        }
      }
      return null
    }, PANEL_VAGY_VEZERLO)
    expect(pont, 'a world point beside the panel').not.toBeNull()
    expect(Math.hypot(pont!.x - c.x, pont!.y - c.y)).toBeGreaterThan(SZONDA_TAV)
    expect(await koppint(page, pont!.x, pont!.y)).toBe('vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: null })
    await expect.poll(() => gyuru(page)).toBeNull()
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
    await expect(page.locator(CSUSZKA)).toHaveValue('0')
  })

  test('Évek: the range runs over the periods from the data; at 4 it highlights row 4 and lane 3, and the table keeps its text', async () => {
    await ugrikOda(page, 'evek')
    const sorok = page.locator(EVEK_SOROK)
    const tabla = page.locator('#vilag-evek .vf-evek')
    const elotte = await tabla.evaluate((el) => el.textContent)
    const csuszka = page.getByLabel(KALAND.jatek.evek.felirat, { exact: true })
    await expect(csuszka).toHaveAttribute('type', 'range')
    await expect(csuszka).toHaveAttribute('min', '0')
    await expect(csuszka).toHaveAttribute('max', String(KALAND.evek.sorok.length))
    await expect(csuszka).toHaveValue('0')
    await expect(csuszka).toHaveAttribute('aria-valuetext', KALAND.jatek.evek.nincs)
    await expect(sorok).toHaveCount(KALAND.evek.sorok.length)
    await csuszka.focus()
    await page.keyboard.press('Home')
    for (let k = 0; k < 4; k++) {
      await page.keyboard.press('ArrowRight')
    }
    const sor = KALAND.evek.sorok[3]
    await expect(csuszka).toHaveValue('4')
    await expect(csuszka).toHaveAttribute('aria-valuetext', KALAND.jatek.evek.sor(sor.ev, sor.terulet))
    await expect(sorok.nth(3)).toHaveAttribute('data-kiemelt', '')
    await expect(page.locator(EVEK_SOROK + '[data-kiemelt]')).toHaveCount(1)
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: 3 })
    expect(await tabla.evaluate((el) => el.textContent)).toBe(elotte)
    await page.locator('#vilag-evek details').evaluate((el: HTMLDetailsElement) => {
      el.open = true
    })
    expect((await new AxeBuilder({ page }).include('#vilag-evek').analyze()).violations).toEqual([])
  })

  test('Évek: a mouse over a table row highlights that lane in the world, a touch does not, and leaving gives the range\'s choice back', async () => {
    await ugrikOda(page, 'evek')
    const sorok = page.locator(EVEK_SOROK)
    // Synthetic events, like koppint: a real hover could scroll the page, and the scroll moves the camera.
    await sorok.nth(2).dispatchEvent('pointerenter', { pointerType: 'touch', isPrimary: true })
    await expect(page.locator(EVEK_SOROK + '[data-kiemelt]')).toHaveCount(0)
    await sorok.nth(1).dispatchEvent('pointerenter', { pointerType: 'mouse', isPrimary: true })
    await expect(sorok.nth(1)).toHaveAttribute('data-kiemelt', '')
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: 1 })
    await sorok.nth(1).dispatchEvent('pointerleave', { pointerType: 'mouse', isPrimary: true })
    await expect(page.locator(EVEK_SOROK + '[data-kiemelt]')).toHaveCount(0)
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: null })
    await expect(page.locator(EVEK_CSUSZKA)).toHaveValue('0')
  })
})

test('Gépadat without a running world: the range still writes the sentence', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  // The world module never arrives: the panels are shown, the engine never runs; the handler leaves the request pending on purpose.
  await page.route('**/vilag/**', () => {})
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  const csuszka = page.locator(CSUSZKA)
  const kiiras = page.locator(KIIRAS)
  // The page module is its own async script: retry until its listener answers; Home then End so the value changes every round.
  await expect(async () => {
    await csuszka.press('Home')
    await csuszka.press('End')
    await expect(kiiras).toHaveText(KALAND.gepadat.olvasat(N - 1), { timeout: 1_000 })
  }).toPass({ timeout: 30_000 })
  await csuszka.press('Home')
  await expect(kiiras).toHaveText(KALAND.gepadat.olvasat(0))
  expect(await page.evaluate(() => window.__vilagFooldal?.vilag() ?? null)).toBeNull()
})

import { expect, test, type Page } from '@playwright/test'
import { KALAND } from '../src/content/kaland'
import { MINTAK } from '../src/content/mintak'
import { JATEK_ESEMENY } from '../src/site/jatek-esemeny'

// Stage 4b of the world home page: the chapter mini-games (docs/brief/4-jatekos-reteg.md 4; this file starts with Gépadat, 4.1).
// Chromium on SwiftShader with the world admitted through the CI hook as in e2e/vilag-fooldal.spec.ts.
// CI time is the constraint (all world specs share one shard): every world-on test runs on ONE world load,
// a serial group whose beforeAll opens the page, with a reset between tests, and later games add their tests to that group;
// the world-off case is the only other page load.
test.describe.configure({ timeout: 240_000 })

const N = MINTAK.gepadat.ertekek.length
const PERC = 102
const GEPADAT_P = 0.15
const CSUSZKA = '[data-jatek="gepadat"] input[type="range"]'
const KIIRAS = '[data-jatek="gepadat"] output'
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

/** Jumps to the Gépadat stop and waits until the page names it current and the camera reaches its route position. */
async function ugrikOda(page: Page): Promise<void> {
  await page.evaluate(() => window.__vilagFooldal!.ugrik('gepadat'))
  await expect
    .poll(
      async () => {
        const a = await page.evaluate(() => {
          const f = window.__vilagFooldal
          return { aktualis: f?.aktualis() ?? null, p: f?.vilag()?.allapot().p ?? null }
        })
        return a.aktualis === 'gepadat' && a.p !== null && Math.abs(a.p - GEPADAT_P) <= 0.02 ? 'ott' : JSON.stringify(a)
      },
      { timeout: 30_000, message: `the stop gepadat at p ${GEPADAT_P}` },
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

/** Dispatches the Gépadat game contract event on document from the test. */
async function kuld(page: Page, i: number | null, forras: 'lap' | 'vilag'): Promise<void> {
  await page.evaluate(
    ({ esemeny, ertek, honnan }) => {
      document.dispatchEvent(new CustomEvent(esemeny, { detail: { jatek: 'gepadat', i: ertek, forras: honnan } }))
    },
    { esemeny: JATEK_ESEMENY, ertek: i, honnan: forras },
  )
}

/** Resets the world and panel state between tests through the game contract and jumps to the Gépadat stop. */
async function alaphelyzet(page: Page): Promise<void> {
  await page.evaluate(() => window.__vilagFooldal!.szunet(false))
  await kuld(page, null, 'lap')
  await kuld(page, null, 'vilag')
  await ugrikOda(page)
  await expect.poll(async () => (await jatek(page))?.i).toBeNull()
  await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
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
    await kuld(page, null, 'lap')
    await kuld(page, null, 'vilag')
    await expect.poll(async () => (await jatek(page))?.i).toBeNull()
    await expect.poll(() => gyuru(page)).toBeNull()
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
    expect(await koppint(page, c.x, c.y)).toBe('vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await expect(page.locator(CSUSZKA)).toHaveValue(String(PERC))
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(PERC))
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

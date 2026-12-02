import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { KALAND } from '../src/content/kaland'
import { MINTAK, honlapRGBA } from '../src/content/mintak'
import { JATEK_ESEMENY } from '../src/site/jatek-esemeny'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'
import { SZONDA_TAV } from '../src/vilag/feliratok'
import { NEM_VILAG, blokkKepponton, honlapSorozat, honlapSorrend } from '../src/vilag/jatek'

// Stage 4b of the world home page: the chapter mini-games (docs/brief/4-jatekos-reteg.md 4; this file covers Gépadat (4.1), Honlap (4.2), Évek (4.3) and Kapcsolat (4.4)).
// Chromium on SwiftShader with the world admitted through the CI hook as in e2e/vilag-fooldal.spec.ts.
// CI time is the constraint (all world specs share one shard): every world-on test runs on ONE world load,
// a serial group whose beforeAll opens the page, with a reset between tests, and later games add their tests to that group
// (a second running world on another worker starves both on the software renderer, so no world-on test runs outside it);
// the only other page loads are the two cases without a running world: a world that fails to start, and a world module that never arrives.
test.describe.configure({ timeout: 240_000 })

const N = MINTAK.gepadat.ertekek.length
const PERC = 102
const CSUSZKA = '[data-jatek="gepadat"] input[type="range"]'
const KIIRAS = '[data-jatek="gepadat"] output'
const EVEK_CSUSZKA = '[data-jatek="evek"] input[type="range"]'
const EVEK_SOROK = '#vilag-evek .vf-evek tbody tr'
const HONLAP_GOMB = '#vilag-honlap-minta'
const HONLAP_KIIRAS = '[data-jatek="honlap"] output'
const HONLAP_KEP = '#vilag-honlap .vf-kep img'
const HONLAP_KERET = '#vilag-honlap .vf-kep-keret'
const HONLAP_RESZLET = '#vilag-honlap details'
const KAPCSOLAT_LINK = '#kapcsolat .cmz-linkek a[data-esemeny="email"]'
const HO = MINTAK.honlap
const SORREND = honlapSorrend(honlapRGBA(), HO.racs.oszlop, HO.racs.sor)
const blokkSzoveg = (b: { sor: number; oszlop: number }): string =>
  KALAND.jatek.honlap.blokk(b.sor, b.oszlop, blokkKepponton(b.sor, b.oszlop, HO.kep.szelesseg, HO.kep.magassag, HO.racs.oszlop))
const EVEK_KIIRAS = '[data-jatek="evek"] output'
/** What the world counts as page, not world: the world's own selector (src/vilag/jatek.ts), so a point under the control bar or a panel is never taken for a world point. */
const PANEL_VAGY_VEZERLO = NEM_VILAG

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
async function ugrikOda(page: Page, id: 'gepadat' | 'honlap' | 'evek' | 'kapcsolat'): Promise<void> {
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
async function kuld(page: Page, jatekId: 'gepadat' | 'honlap' | 'evek' | 'kapcsolat', i: number | null, forras: 'lap' | 'vilag'): Promise<void> {
  await page.evaluate(
    ({ esemeny, id, ertek, honnan }) => {
      document.dispatchEvent(new CustomEvent(esemeny, { detail: { jatek: id, i: ertek, forras: honnan } }))
    },
    { esemeny: JATEK_ESEMENY, id: jatekId, ertek: i, honnan: forras },
  )
}

/** Resets all four games in the world and the panels through the game contract, and jumps to the Gépadat stop. */
async function alaphelyzet(page: Page): Promise<void> {
  await page.evaluate(() => window.__vilagFooldal!.szunet(false))
  for (const id of ['gepadat', 'evek', 'honlap'] as const) {
    await kuld(page, id, null, 'lap')
    await kuld(page, id, null, 'vilag')
  }
  await expect.poll(() => replay(page), { timeout: 5_000 }).toBe(0)
  await expect(page.locator(KAPCSOLAT_LINK)).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 5_000 })
  await ugrikOda(page, 'gepadat')
  await expect.poll(async () => (await jatek(page))?.i).toBeNull()
  await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
  await expect(page.locator(EVEK_CSUSZKA)).toHaveValue('0')
  await expect(page.locator(EVEK_SOROK + '[data-kiemelt]')).toHaveCount(0)
  await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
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

/** Reads the Honlap burst strength from the world state, or null when no world is running. */
function burst(page: Page): Promise<number | null> {
  return page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().jatek.burst ?? null)
}

/**
 * Clicks the Kapcsolat copy key and watches the world's replay from inside the page, in the same evaluate as the click, and resolves with the largest replay progress seen (0 when none
 * within `ms`). The replay is a 0.7 s wall-clock window: a Playwright round trip after the click (a separate evaluate per poll) can land after it on a slow runner and then never sees it.
 * A timer in the page samples every few milliseconds, whatever the frame rate. The click is the one `locator.dispatchEvent('click')` makes.
 */
function masolasReplay(page: Page, ms = 5_000): Promise<number> {
  return page.evaluate(
    (hatar) =>
      new Promise<number>((resolve) => {
        document.querySelector('#kapcsolat .cmz-gomb')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true }))
        const t0 = performance.now()
        let legtobb = 0
        const mintaz = (): void => {
          legtobb = Math.max(legtobb, window.__vilagFooldal?.vilag()?.allapot().jatek.replay ?? 0)
          if (legtobb > 0 || performance.now() - t0 > hatar) resolve(legtobb)
          else setTimeout(mintaz, 4)
        }
        mintaz()
      }),
    ms,
  )
}

/** Reads the Kapcsolat replay progress from the world state, or null when no world is running. */
function replay(page: Page): Promise<number | null> {
  return page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().jatek.replay ?? null)
}

/** Dispatches a primary touch tap at (x, y) and returns what it hit and the peak burst across the next 10 animation frames. */
function koppintCsucs(page: Page, x: number, y: number): Promise<{ hol: 'panel' | 'vilag'; csucs: number }> {
  return page.evaluate(
    async ({ px, py, szelekt }) => {
      const el = document.elementFromPoint(px, py)
      if (!el) return { hol: 'vilag' as const, csucs: 0 }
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
      const hol: 'panel' | 'vilag' = el.closest(szelekt) ? 'panel' : 'vilag'
      let csucs = 0
      for (let f = 0; f < 10; f++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const b = window.__vilagFooldal?.vilag()?.allapot().jatek.burst ?? 0
        if (b > csucs) csucs = b
      }
      return { hol, csucs }
    },
    { px: x, py: y, szelekt: PANEL_VAGY_VEZERLO },
  )
}

/** Clicks the Honlap button until the stationary probe ring stands on an uncovered world point, and returns its centre and cell index. */
async function kepPont(page: Page): Promise<{ c: { x: number; y: number }; i: number }> {
  const gomb = page.locator(HONLAP_GOMB)
  for (let k = 0; k < 20; k++) {
    await gomb.dispatchEvent('click')
    const c = await allo(page)
    const szabad = await page.evaluate(
      ({ px, py, szelekt }) => {
        const el = document.elementFromPoint(px, py)
        return Boolean(el && !el.closest(szelekt))
      },
      { px: c.x, py: c.y, szelekt: PANEL_VAGY_VEZERLO },
    )
    if (szabad) {
      const i = (await jatek(page))?.i ?? null
      expect(i).not.toBeNull()
      return { c, i: i! }
    }
  }
  throw new Error('no uncovered Honlap block found within 20 presses')
}

/** A screen segment or box in viewport CSS px, as the world's test aids report it (`allapot().jatek.cim` and `.savok`). */
type Szakasz = { x0: number; y0: number; x1: number; y1: number }

/**
 * Polls until the world reports the Kapcsolat address box (`cim`) or the Évek lanes' high channels (`savok`) and that reading stands still:
 * read in two consecutive animation frames inside one evaluate, every coordinate agreeing within 0.5 px, like `allo` does for the probe ring.
 * The camera may still glide when `ugrikOda` returns and a pause can move it once, and a tap is hit-tested a frame later, so a point taken from a moving reading can miss.
 * Returns the second reading as a list: one box for `cim`, one entry per lane for `savok` (null for a lane with an end behind the camera).
 */
async function alloGeo(page: Page, mezo: 'cim' | 'savok'): Promise<(Szakasz | null)[]> {
  let geo: (Szakasz | null)[] | null = null
  await expect
    .poll(
      async () => {
        geo = await page.evaluate(async (m) => {
          const olvas = (): (Szakasz | null)[] | null => {
            const j = window.__vilagFooldal?.vilag()?.allapot().jatek
            if (!j) return null
            if (m === 'cim') return j.cim ? [j.cim] : null
            return j.savok ? [...j.savok] : null
          }
          const elotte = olvas()
          await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => resolve())
            })
          })
          const utana = olvas()
          if (!elotte || !utana || elotte.length !== utana.length) return null
          for (const [k, b] of utana.entries()) {
            const a = elotte[k]
            if (!a || !b) {
              if (a !== b) return null
              continue
            }
            if (Math.max(Math.abs(a.x0 - b.x0), Math.abs(a.y0 - b.y0), Math.abs(a.x1 - b.x1), Math.abs(a.y1 - b.y1)) > 0.5) return null
          }
          return utana
        }, mezo)
        return geo !== null
      },
      // the same bound as ugrikOda's wait for the camera: on the software renderer two frames can take a good part of a second
      { timeout: 30_000, message: `the world's ${mezo} reading standing still across two frames` },
    )
    .toBe(true)
  return geo!
}

/** Distance in CSS px from (px, py) to the segment s, measured like the engine's lane hit test (`szakaszTav` in src/vilag/jatek.ts). */
function szakaszTav(px: number, py: number, s: Szakasz): number {
  const dx = s.x1 - s.x0
  const dy = s.y1 - s.y0
  const l2 = dx * dx + dy * dy
  const t = l2 > 0 ? Math.min(1, Math.max(0, ((px - s.x0) * dx + (py - s.y0) * dy) / l2)) : 0
  return Math.hypot(px - (s.x0 + t * dx), py - (s.y0 + t * dy))
}

/** How much nearer, in CSS px, a tap point must be to its own lane than to any other lane: the engine's `savAt` takes the nearest lane. */
const SAV_ELONY = 4

/** Waits until the Kapcsolat address box is on screen and stands still, and returns an uncovered world point on its horizontal midline. */
async function cimPont(page: Page): Promise<{ x: number; y: number }> {
  const [cim] = await alloGeo(page, 'cim')
  const pont = await page.evaluate(
    ({ c, szelekt }) => {
      const y = (c.y0 + c.y1) / 2
      for (let k = 1; k <= 19; k++) {
        const x = c.x0 + ((c.x1 - c.x0) * k) / 20
        const el = document.elementFromPoint(x, y)
        if (el && !el.closest(szelekt)) return { x, y }
      }
      return null
    },
    { c: cim!, szelekt: PANEL_VAGY_VEZERLO },
  )
  expect(pont, 'an uncovered world point on the drawn address').not.toBeNull()
  return pont!
}

/** What a long press hit and whether its contextmenu was prevented. */
type Nyomas = { hol: 'panel' | 'vilag'; tiltva: boolean }

/** The window while a test lags the frame clock: the page's own requestAnimationFrame, kept to restore. */
type RafAblak = { __rafEredeti?: typeof window.requestAnimationFrame }

/**
 * Dispatches a 500 ms touch long press with contextmenu at (x, y) and returns what it hit and whether contextmenu was prevented.
 * With `replayUtan`, the same evaluate then awaits one animation frame and also returns the Kapcsolat replay progress read in that frame's callback:
 * the world's frame loop requested its frame before that callback, so the loop's replay end check has run by then (a read in a later evaluate races the 0.7 s replay).
 */
function hosszuNyomas(page: Page, x: number, y: number): Promise<Nyomas>
function hosszuNyomas(page: Page, x: number, y: number, opciok: { replayUtan: true }): Promise<Nyomas & { replay: number }>
function hosszuNyomas(page: Page, x: number, y: number, opciok?: { replayUtan: true }): Promise<Nyomas & { replay?: number }> {
  return page.evaluate(
    async ({ px, py, szelekt, replayUtan }) => {
      const el = document.elementFromPoint(px, py)
      if (!el) return replayUtan ? { hol: 'vilag' as const, tiltva: false, replay: 0 } : { hol: 'vilag' as const, tiltva: false }
      const o: PointerEventInit = {
        pointerId: 42,
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
        clientX: px,
        clientY: py,
        bubbles: true,
        cancelable: true,
        composed: true,
      }
      el.dispatchEvent(new PointerEvent('pointerdown', o))
      await new Promise<void>((resolve) => setTimeout(resolve, 500))
      const menu = new MouseEvent('contextmenu', {
        clientX: px,
        clientY: py,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
      el.dispatchEvent(menu)
      el.dispatchEvent(new PointerEvent('pointerup', o))
      const eredmeny = { hol: el.closest(szelekt) ? ('panel' as const) : ('vilag' as const), tiltva: menu.defaultPrevented }
      if (!replayUtan) return eredmeny
      const replay = await new Promise<number>((resolve) => {
        requestAnimationFrame(() => resolve(window.__vilagFooldal?.vilag()?.allapot().jatek.replay ?? 0))
      })
      return { ...eredmeny, replay }
    },
    { px: x, py: y, szelekt: PANEL_VAGY_VEZERLO, replayUtan: opciok?.replayUtan === true },
  )
}

/** Installs a stub clipboard on navigator so copy actions succeed without browser permission prompts. */
async function masolasEngedve(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.resolve() },
      configurable: true,
    })
  })
}

/** Dispatches a mouse pointermove on the element at (x, y), as a mouse coming to rest there, and returns whether it is over a panel/control or the world. */
function egerMozdul(page: Page, x: number, y: number): Promise<'panel' | 'vilag'> {
  return page.evaluate(
    ({ px, py, szelekt }) => {
      const el = document.elementFromPoint(px, py)
      if (!el) return 'vilag'
      el.dispatchEvent(
        new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: px, clientY: py, bubbles: true, cancelable: true, composed: true }),
      )
      return el.closest(szelekt) ? 'panel' : 'vilag'
    },
    { px: x, py: y, szelekt: PANEL_VAGY_VEZERLO },
  )
}

/** Sets a range control from the page side, as a visitor's input does. */
async function csuszkaAllit(page: Page, szelektor: string, ertek: number): Promise<void> {
  await page.locator(szelektor).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, ertek)
}

/** Pins minute PERC from the page, pauses the world, reads the stationary ring's centre, then clears both sides: the screen point of minute PERC with nothing pinned. */
async function percPont(page: Page): Promise<{ x: number; y: number }> {
  await csuszkaAllit(page, CSUSZKA, PERC)
  await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
  await page.evaluate(() => window.__vilagFooldal!.szunet(true))
  const c = await allo(page)
  await kuld(page, 'gepadat', null, 'lap')
  await kuld(page, 'gepadat', null, 'vilag')
  await expect.poll(async () => (await jatek(page))?.i).toBeNull()
  await expect.poll(() => gyuru(page)).toBeNull()
  await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
  return c
}

/** A world point at the left edge beside the Gépadat panel, away from the ribbon (it lies right of the middle at this stop, scripts/vilag-jatek.test.mjs). */
async function szelPont(page: Page): Promise<{ x: number; y: number }> {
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
  return pont!
}

/**
 * Waits until the world reports the Évek lanes' screen segments and they stand still, and returns an uncovered on-screen world point on one lane's high channel with that lane's index.
 * A point counts only when it is at least SAV_ELONY px nearer its own lane than every other reported lane, so the engine's nearest-lane hit test picks that lane.
 */
async function savPont(page: Page): Promise<{ k: number; x: number; y: number }> {
  const savok = await alloGeo(page, 'savok')
  const jeloltek: { k: number; x: number; y: number }[] = []
  for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    for (const [k, s] of savok.entries()) {
      if (!s) continue
      const x = s.x0 + (s.x1 - s.x0) * t
      const y = s.y0 + (s.y1 - s.y0) * t
      const sajat = szakaszTav(x, y, s)
      if (savok.every((m, j) => j === k || !m || szakaszTav(x, y, m) - sajat >= SAV_ELONY)) jeloltek.push({ k, x, y })
    }
  }
  const pont = await page.evaluate(
    ({ lista, szelekt }) => {
      for (const p of lista) {
        if (p.x < 2 || p.y < 2 || p.x > innerWidth - 2 || p.y > innerHeight - 2) continue
        const el = document.elementFromPoint(p.x, p.y)
        if (el && !el.closest(szelekt)) return p
      }
      return null
    },
    { lista: jeloltek, szelekt: PANEL_VAGY_VEZERLO },
  )
  expect(pont, 'an uncovered world point on an Évek lane, clearly nearer that lane than any other').not.toBeNull()
  return pont!
}

test.describe('the chapter games on one world load', () => {
  test.describe.configure({ mode: 'serial' })
  let context: BrowserContext
  let page: Page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
    page = await context.newPage()
    await vilagNyit(page)
  })

  test.afterAll(async () => {
    await context.close()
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
    // Two software-GL worlds on two workers starve each other: 102 presses on a continuously drawing world took about 2 s each.
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    try {
      await page.keyboard.press('Home')
      for (let k = 0; k < PERC; k++) {
        await page.keyboard.press('ArrowRight')
      }
      const szoveg = KALAND.gepadat.olvasat(PERC)
      await expect(page.locator(KIIRAS)).toHaveText(szoveg)
      await expect(csuszka).toHaveAttribute('aria-valuetext', szoveg)
    } finally {
      await page.evaluate(() => window.__vilagFooldal!.szunet(false))
    }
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

  test('Gépadat by mouse: a mouse resting on the ribbon names its minute on the page without pinning it; leaving the ribbon, the window or the focus gives the default reading back', async () => {
    const c = await percPont(page)
    const kiiras = page.locator(KIIRAS)
    const csuszka = page.locator(CSUSZKA)
    const elso = KALAND.gepadat.olvasat(0)
    const nevezett = KALAND.gepadat.olvasat(PERC)
    expect(await egerMozdul(page, c.x, c.y)).toBe('vilag')
    await expect(kiiras).toHaveText(nevezett)
    await expect(csuszka).toHaveValue('0')
    await expect(csuszka).toHaveAttribute('aria-valuetext', elso)
    expect(await jatek(page)).toEqual({ id: 'gepadat', i: null })
    // off the ribbon, on the world
    const szel = await szelPont(page)
    expect(Math.hypot(szel.x - c.x, szel.y - c.y)).toBeGreaterThan(SZONDA_TAV)
    expect(await egerMozdul(page, szel.x, szel.y)).toBe('vilag')
    await expect(kiiras).toHaveText(elso)
    // out of the window: a pointerout with no element to go to
    expect(await egerMozdul(page, c.x, c.y)).toBe('vilag')
    await expect(kiiras).toHaveText(nevezett)
    await page.evaluate(() => {
      document.dispatchEvent(new PointerEvent('pointerout', { pointerId: 1, pointerType: 'mouse', isPrimary: true, relatedTarget: null, bubbles: true, composed: true }))
    })
    await expect(kiiras).toHaveText(elso)
    // the window loses the focus
    expect(await egerMozdul(page, c.x, c.y)).toBe('vilag')
    await expect(kiiras).toHaveText(nevezett)
    await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'))
    })
    await expect(kiiras).toHaveText(elso)
    expect(await jatek(page)).toEqual({ id: 'gepadat', i: null })
    await expect(csuszka).toHaveValue('0')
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

  test('Évek by touch: a tap on a lane in the world sets the range and names its row under the range, with the table closed, the focus unmoved and the table text unchanged', async () => {
    await ugrikOda(page, 'evek')
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    const reszlet = page.locator('#vilag-evek details')
    await reszlet.evaluate((el: HTMLDetailsElement) => {
      el.open = false
    })
    const tabla = page.locator('#vilag-evek .vf-evek')
    const elotte = await tabla.evaluate((el) => el.textContent)
    const kiiras = page.locator(EVEK_KIIRAS)
    await expect(kiiras).toHaveText(KALAND.jatek.evek.nincs)
    await expect(kiiras).toHaveAttribute('aria-live', 'off')
    await expect(kiiras).toBeVisible()
    await page.evaluate(() => {
      ;(window as unknown as { __aktivElem: Element | null }).__aktivElem = document.activeElement
    })
    const p = await savPont(page)
    expect(await koppint(page, p.x, p.y)).toBe('vilag')
    const sor = KALAND.evek.sorok[p.k]
    const szoveg = KALAND.jatek.evek.sor(sor.ev, sor.terulet)
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: p.k })
    await expect(page.locator(EVEK_CSUSZKA)).toHaveValue(String(p.k + 1))
    await expect(page.locator(EVEK_CSUSZKA)).toHaveAttribute('aria-valuetext', szoveg)
    await expect(kiiras).toHaveText(szoveg)
    await expect(kiiras).toBeVisible()
    await expect(page.locator(EVEK_SOROK).nth(p.k)).toHaveAttribute('data-kiemelt', '')
    expect(await reszlet.evaluate((el: HTMLDetailsElement) => el.open)).toBe(false)
    expect(
      await page.evaluate(() => document.activeElement === (window as unknown as { __aktivElem: Element | null }).__aktivElem),
    ).toBe(true)
    expect(await tabla.evaluate((el) => el.textContent)).toBe(elotte)
  })

  test('A scene change keeps the choices: a pinned minute and an Évek row chosen while its scene is off screen survive the trip, and the world shows them again', async () => {
    const kiiras = page.locator(KIIRAS)
    const perc = KALAND.gepadat.olvasat(PERC)
    await csuszkaAllit(page, CSUSZKA, PERC)
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
    await expect.poll(() => gyuru(page)).not.toBeNull()
    // the Évek range at 3 (row 3, lane index 2) while the Évek scene is off screen: the world keeps it
    await csuszkaAllit(page, EVEK_CSUSZKA, 3)
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: 2 })
    await ugrikOda(page, 'honlap')
    await expect(kiiras).toHaveText(perc)
    await expect(page.locator(CSUSZKA)).toHaveValue(String(PERC))
    await ugrikOda(page, 'evek')
    const sor = KALAND.evek.sorok[2]
    await expect.poll(() => jatek(page)).toEqual({ id: 'evek', i: 2 })
    await expect(page.locator(EVEK_CSUSZKA)).toHaveValue('3')
    await expect(page.locator(EVEK_SOROK).nth(2)).toHaveAttribute('data-kiemelt', '')
    await expect(page.locator(EVEK_KIIRAS)).toHaveText(KALAND.jatek.evek.sor(sor.ev, sor.terulet))
    await expect(kiiras).toHaveText(perc)
    await expect(page.locator(CSUSZKA)).toHaveValue(String(PERC))
    await ugrikOda(page, 'gepadat')
    await expect(kiiras).toHaveText(perc)
    await expect(page.locator(CSUSZKA)).toHaveValue(String(PERC))
    await expect.poll(() => gyuru(page)).not.toBeNull()
    await expect(page.locator(EVEK_CSUSZKA)).toHaveValue('3')
  })

  test('Honlap button: each press shows the next block in the order, outlines its pixel box on the picture and pins it in the world', async () => {
    await ugrikOda(page, 'honlap')
    const gomb = page.getByRole('button', { name: KALAND.jatek.honlap.gomb })
    const kiiras = page.locator(HONLAP_KIIRAS)
    await expect(gomb).toHaveAttribute('type', 'button')
    await expect(kiiras).toHaveAttribute('aria-live', 'polite')
    await expect(kiiras).toHaveText('')
    await page.locator(HONLAP_RESZLET).evaluate((el: HTMLDetailsElement) => {
      el.open = true
    })
    await gomb.focus()
    await page.keyboard.press('Enter')
    await expect(kiiras).not.toHaveText('')
    const elsoSzoveg = (await kiiras.textContent()) ?? ''
    const k = SORREND.findIndex((b) => blokkSzoveg(b) === elsoSzoveg)
    expect(k).toBeGreaterThanOrEqual(0)
    const elsoBlokk = SORREND[k]
    await expect(kiiras).toHaveText(blokkSzoveg(elsoBlokk))
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i: elsoBlokk.sor * HO.racs.oszlop + elsoBlokk.oszlop })
    await page.keyboard.press('Enter')
    const masodikBlokk = honlapSorozat(k + 1, SORREND)
    expect(masodikBlokk).not.toBeNull()
    const masodikSzoveg = blokkSzoveg(masodikBlokk!)
    expect(masodikSzoveg).not.toBe(elsoSzoveg)
    await expect(kiiras).toHaveText(masodikSzoveg)
    const imgBox = await page.locator(HONLAP_KEP).boundingBox()
    const keretBox = await page.locator(HONLAP_KERET).boundingBox()
    expect(imgBox).not.toBeNull()
    expect(keretBox).not.toBeNull()
    const t = blokkKepponton(masodikBlokk!.sor, masodikBlokk!.oszlop, HO.kep.szelesseg, HO.kep.magassag, HO.racs.oszlop)
    expect(Math.abs(keretBox!.x - (imgBox!.x + (imgBox!.width * t.x0) / HO.kep.szelesseg))).toBeLessThanOrEqual(1)
    expect(Math.abs(keretBox!.x + keretBox!.width - (imgBox!.x + (imgBox!.width * t.x1) / HO.kep.szelesseg))).toBeLessThanOrEqual(1)
    expect(Math.abs(keretBox!.y - (imgBox!.y + (imgBox!.height * t.y0) / HO.kep.magassag))).toBeLessThanOrEqual(1)
    expect(Math.abs(keretBox!.y + keretBox!.height - (imgBox!.y + (imgBox!.height * t.y1) / HO.kep.magassag))).toBeLessThanOrEqual(1)
    await expect.poll(() => gyuru(page)).not.toBeNull()
    expect((await new AxeBuilder({ page }).include('#vilag-honlap').analyze()).violations).toEqual([])
  })

  test('Honlap burst: tapping an uncovered block in the world triggers a particle burst that decays and updates the panel', async () => {
    await ugrikOda(page, 'honlap')
    const { c, i } = await kepPont(page)
    await expect.poll(async () => (await burst(page)) ?? 1, { timeout: 5_000 }).toBeLessThan(0.05)
    // kepPont chose the block with the page button: clear both sides, so only the world tap can bring the sentence and the pin back
    await kuld(page, 'honlap', null, 'lap')
    await kuld(page, 'honlap', null, 'vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i: null })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
    const tap = await koppintCsucs(page, c.x, c.y)
    expect(tap.hol).toBe('vilag')
    expect(tap.csucs).toBeGreaterThan(0.9)
    await expect.poll(async () => (await burst(page)) ?? 1, { timeout: 2_000 }).toBeLessThan(0.05)
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i })
    const b = { sor: Math.floor(i / HO.racs.oszlop), oszlop: i % HO.racs.oszlop }
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText(blokkSzoveg(b))
  })

  test('Honlap while paused: choosing and tapping a block still pins the cell and shows the outline without starting a burst', async () => {
    await ugrikOda(page, 'honlap')
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    await page.locator(HONLAP_RESZLET).evaluate((el: HTMLDetailsElement) => {
      el.open = true
    })
    const { c, i } = await kepPont(page)
    expect(await burst(page)).toBe(0)
    await expect(page.locator(HONLAP_KERET)).toBeVisible()
    // clear both sides, so the tap must bring back the pin, the sentence and the outline
    await kuld(page, 'honlap', null, 'lap')
    await kuld(page, 'honlap', null, 'vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i: null })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
    await expect(page.locator(HONLAP_KERET)).toBeHidden()
    expect(await koppintCsucs(page, c.x, c.y)).toEqual({ hol: 'vilag', csucs: 0 })
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText(blokkSzoveg({ sor: Math.floor(i / HO.racs.oszlop), oszlop: i % HO.racs.oszlop }))
    await expect(page.locator(HONLAP_KERET)).toBeVisible()
    expect(await burst(page)).toBe(0)
  })

  test('A scene change keeps the Honlap block: leaving the formed picture hides only the world\'s ring, and the panel keeps its sentence', async () => {
    await ugrikOda(page, 'honlap')
    const kiiras = page.locator(HONLAP_KIIRAS)
    await page.locator(HONLAP_GOMB).dispatchEvent('click')
    await expect(kiiras).not.toHaveText('')
    const szoveg = (await kiiras.textContent()) ?? ''
    const valasztott = await jatek(page)
    expect(valasztott?.id).toBe('honlap')
    expect(valasztott?.i).not.toBeNull()
    await expect.poll(() => gyuru(page)).not.toBeNull()
    await ugrikOda(page, 'gepadat')
    await expect.poll(() => gyuru(page)).toBeNull()
    await expect(kiiras).toHaveText(szoveg)
    expect(await jatek(page)).toEqual(valasztott)
    await ugrikOda(page, 'honlap')
    await expect(kiiras).toHaveText(szoveg)
    expect(await jatek(page)).toEqual(valasztott)
    await expect.poll(() => gyuru(page)).not.toBeNull()
  })

  test('Kapcsolat long press: a long press on the drawn address replays the typing and highlights the mail link without moving focus, while a panel long press stays the browser\'s', async () => {
    await ugrikOda(page, 'kapcsolat')
    await page.evaluate(() => {
      ;(window as unknown as { __aktivElem: Element | null }).__aktivElem = document.activeElement
    })
    const p = await cimPont(page)
    const link = page.locator(KAPCSOLAT_LINK)
    const { replay: elsoKocka, ...nyomas } = await hosszuNyomas(page, p.x, p.y, { replayUtan: true })
    expect(nyomas).toEqual({ hol: 'vilag', tiltva: true })
    expect(elsoKocka, 'the replay in the first frame after the press').toBeGreaterThan(0)
    await expect.poll(() => jatek(page)).toEqual({ id: 'kapcsolat', i: null })
    await expect(link).toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
    expect(
      await page.evaluate(
        () => document.activeElement === (window as unknown as { __aktivElem: Element | null }).__aktivElem,
      ),
    ).toBe(true)
    await expect.poll(() => replay(page), { timeout: 1_500 }).toBe(0)
    await expect(link).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 4_000 })
    const mondatBox = await page.locator('#kapcsolat .cmz-mondat').boundingBox()
    expect(mondatBox).not.toBeNull()
    expect(
      await hosszuNyomas(page, mondatBox!.x + mondatBox!.width / 2, mondatBox!.y + mondatBox!.height / 2),
    ).toEqual({ hol: 'panel', tiltva: false })
    expect(await replay(page)).toBe(0)
    await expect(link).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
  })

  test('Kapcsolat copy key: copying the address starts a world replay without highlighting the mail link', async () => {
    await ugrikOda(page, 'kapcsolat')
    await masolasEngedve(page)
    await expect(page.locator('#kapcsolat .cmz-gomb')).toBeAttached()
    expect(await masolasReplay(page), 'the world replays the address, seen in the page right after the copy').toBeGreaterThan(0)
    await expect(page.locator('#kapcsolat [data-cimmezo]')).toHaveAttribute('data-st', 'kesz')
    await expect.poll(() => replay(page), { timeout: 1_500 }).toBe(0)
    await expect.poll(() => jatek(page)).toEqual({ id: 'kapcsolat', i: null })
    await expect(page.locator(KAPCSOLAT_LINK)).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
  })

  test('Kapcsolat while paused: a long press on the drawn address still highlights the mail link without starting a replay, and copying leaves replay at zero', async () => {
    await ugrikOda(page, 'kapcsolat')
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    await masolasEngedve(page)
    const p = await cimPont(page)
    const link = page.locator(KAPCSOLAT_LINK)
    expect(await hosszuNyomas(page, p.x, p.y)).toEqual({ hol: 'vilag', tiltva: true })
    await expect(link).toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
    expect(await replay(page)).toBe(0)
    await page.locator('#kapcsolat .cmz-gomb').dispatchEvent('click')
    await expect(page.locator('#kapcsolat [data-cimmezo]')).toHaveAttribute('data-st', 'kesz')
    expect(await replay(page)).toBe(0)
    await expect(link).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 4_000 })
  })

  test('Kapcsolat long press: the replay survives a frame clock that runs behind the event clock', async () => {
    await ugrikOda(page, 'kapcsolat')
    // the camera at rest first: the one frame that switches clocks has a negative step, which a still camera spring ignores and a moving one overshoots
    await cimPont(page)
    // Chromium hands requestAnimationFrame the frame's begin time, which can be earlier than performance.now() read in an event task just before that frame
    // (a slow software-GL frame widens the gap). Here every frame runs 200 ms behind, so a replay started in the long press's event task sees a negative elapsed time on the frame clock.
    // The world looks requestAnimationFrame up at each request: after two frames its next frame is a lagged one. The original goes back in `finally`, so the reset and the later tests run on the normal clock.
    await page.evaluate(
      (keses) =>
        new Promise<void>((resolve) => {
          const w = window as unknown as RafAblak
          const eredeti = w.__rafEredeti ?? window.requestAnimationFrame
          w.__rafEredeti = eredeti
          window.requestAnimationFrame = (cb: FrameRequestCallback): number => eredeti.call(window, (t) => cb(t - keses))
          eredeti.call(window, () => eredeti.call(window, () => resolve()))
        }),
      200,
    )
    try {
      // the tap point on the lagged clock, again from an address standing still
      const p = await cimPont(page)
      const { replay: elsoKocka, ...nyomas } = await hosszuNyomas(page, p.x, p.y, { replayUtan: true })
      expect(nyomas).toEqual({ hol: 'vilag', tiltva: true })
      expect(elsoKocka, 'the replay in the first frame after the press').toBeGreaterThan(0)
      await expect(page.locator(KAPCSOLAT_LINK)).toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
    } finally {
      await page.evaluate(() => {
        const w = window as unknown as RafAblak
        if (w.__rafEredeti) window.requestAnimationFrame = w.__rafEredeti
        delete w.__rafEredeti
      })
    }
  })

  test('A tap made while the Mérés key runs is dropped, not replayed by the first frame after the run', async () => {
    const c = await percPont(page)
    const sorok = await page.evaluate(async ({ px, py }) => {
      const v = window.__vilagFooldal!.vilag()!
      // the shortest run that still measures every row (each row keeps the frames after the sixth); the tap lands while it runs
      const meres = v.merj(7)
      const el = document.elementFromPoint(px, py)
      if (el) {
        const o: PointerEventInit = { pointerId: 43, pointerType: 'touch', isPrimary: true, clientX: px, clientY: py, bubbles: true, cancelable: true, composed: true }
        el.dispatchEvent(new PointerEvent('pointerdown', o))
        el.dispatchEvent(new PointerEvent('pointerup', o))
      }
      return (await meres).length
    }, { px: c.x, py: c.y })
    expect(sorok).toBeGreaterThan(0)
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => resolve())
          })
        }),
    )
    expect(await jatek(page)).toEqual({ id: 'gepadat', i: null })
    await expect(page.locator(CSUSZKA)).toHaveValue('0')
    await expect(page.locator(KIIRAS)).toHaveText(KALAND.gepadat.olvasat(0))
    // the same tap after the run pins the minute, so the point was a ribbon point
    expect(await koppint(page, c.x, c.y)).toBe('vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'gepadat', i: PERC })
  })
})

test('A world that fails to start leaves none of its listeners on the window or the document', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript((esemeny: string) => {
    window.__vilagProba = { szoftveres: true }
    // The world's own canvas gets no WebGL2 context, so preparing fails after the page's gate (its own probe canvases) has passed.
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipus: string, ...tobbi: unknown[]) {
      if (tipus === 'webgl2' && this.classList.contains('vilag-vaszon')) return null
      return (getContext as (this: HTMLCanvasElement, ...a: unknown[]) => unknown).call(this, tipus, ...tobbi)
    } as unknown as typeof HTMLCanvasElement.prototype.getContext
    // Every listener the world module adds to the window or the document for the event types it opens with, until it is removed.
    // The built page imports that module from a blob: URL made from its own file, vilag/vilag-<hash>.js (the only blob: script on the page); the dev server serves it from src/vilag/.
    const figyelt = new Set(['pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'pointerout', 'contextmenu', 'blur', esemeny])
    const elo: { cel: EventTarget; tipus: string; fn: EventListenerOrEventListenerObject }[] = []
    let osszes = 0
    const hozzaad = EventTarget.prototype.addEventListener
    const levesz = EventTarget.prototype.removeEventListener
    const vilagbol = (): boolean => /\bblob:|\/vilag\/vilag-[^/]*\.js|\/src\/vilag\//.test(new Error().stack ?? '')
    EventTarget.prototype.addEventListener = function (this: EventTarget, tipus: string, fn: EventListenerOrEventListenerObject | null, opciok?: boolean | AddEventListenerOptions) {
      if (fn && (this === window || this === document) && figyelt.has(tipus) && vilagbol()) {
        elo.push({ cel: this, tipus, fn })
        osszes += 1
      }
      hozzaad.call(this, tipus, fn, opciok)
    }
    EventTarget.prototype.removeEventListener = function (this: EventTarget, tipus: string, fn: EventListenerOrEventListenerObject | null, opciok?: boolean | EventListenerOptions) {
      const k = elo.findIndex((r) => r.cel === this && r.tipus === tipus && r.fn === fn)
      if (k >= 0) elo.splice(k, 1)
      levesz.call(this, tipus, fn, opciok)
    }
    ;(window as unknown as { __vilagHallgatok: () => { osszes: number; elo: string[] } }).__vilagHallgatok = () => ({
      osszes,
      elo: elo.map((r) => `${r.cel === window ? 'window' : 'document'} ${r.tipus}`),
    })
  }, JATEK_ESEMENY)
  await page.goto('/')
  // the world opened (it added its listeners), failed, and the page went back to the plain home page
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = (window as unknown as { __vilagHallgatok?: () => { osszes: number } }).__vilagHallgatok?.()
          return (h?.osszes ?? 0) > 0 && !document.documentElement.classList.contains('vilag-fooldal')
        }),
      { timeout: 60_000 },
    )
    .toBe(true)
  expect(await page.evaluate(() => (window as unknown as { __vilagHallgatok: () => { elo: string[] } }).__vilagHallgatok().elo)).toEqual([])
  expect(await page.evaluate(() => window.__vilagFooldal?.vilag() ?? null)).toBeNull()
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

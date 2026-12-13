import AxeBuilder from '@axe-core/playwright'
import { expect as baseExpect, test, type BrowserContext, type Page } from '@playwright/test'
import { KALAND } from '../src/content/kaland'
import { MINTAK, honlapRGBA } from '../src/content/mintak'
import { JATEK_ESEMENY } from '../src/site/jatek-esemeny'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'
import { NEM_VILAG, blokkKepponton, honlapSorozat, honlapSorrend } from '../src/vilag/jatek'

// Stage 4b of the world home page: the chapter mini-games (this file covers Honlap and Kapcsolat; the Gépadat and Évek panels left the world with the route cut of 2026-12-03).
// Chromium on SwiftShader with the world admitted through the CI hook as in e2e/vilag-fooldal.spec.ts.
// CI time is the constraint (all world specs share one shard): every world-on test runs on ONE world load,
// a serial group whose beforeAll opens the page, with a reset between tests, and later games add their tests to that group
// (a second running world on another worker starves both on the software renderer, so no world-on test runs outside it);
// the only other page loads are the two cases without a running world: a world that fails to start, and a world module that never arrives.
test.describe.configure({ timeout: 240_000 })
// Every assertion of this file waits up to 15 s instead of the default 5 s: the group runs next to another software world on the runner, where a frame takes seconds and the
// default window failed a different test on each run of 2026-12-03 (a probe ring that stands still, a replay that starts, a highlight, a burst that decays); the explicit windows that wait
// for an end (a burst or replay reaching zero, a highlight going out) are lifted to the same 15 s, the ones that wait for a start or a state were long already.
const expect = baseExpect.configure({ timeout: 15_000 })

const HONLAP_GOMB = '#vilag-honlap-minta'
const HONLAP_KIIRAS = '[data-jatek="honlap"] output'
const HONLAP_KEP = '#vilag-honlap .vf-kep img'
const HONLAP_KERET = '#vilag-honlap .vf-kep-keret'
const HONLAP_RESZLET = '#vilag-honlap .vf-reszlet'
const KAPCSOLAT_LINK = '#kapcsolat .cmz-linkek a[data-esemeny="email"]'
const HO = MINTAK.honlap
const SORREND = honlapSorrend(honlapRGBA(), HO.racs.oszlop, HO.racs.sor)
const blokkSzoveg = (b: { sor: number; oszlop: number }): string =>
  KALAND.jatek.honlap.blokk(b.sor, b.oszlop, blokkKepponton(b.sor, b.oszlop, HO.kep.szelesseg, HO.kep.magassag, HO.racs.oszlop))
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

/** The Honlap game control sits in the Eset label's game block, shut at first (src/site/vilag-fooldal/harmonika-lap.ts): opens it, as a visitor would, so the control can be reached by role and seen. */
async function honlapNyit(page: Page): Promise<void> {
  const gomb = page.locator('#vilag-honlap .vf-szakasz-gomb')
  if ((await gomb.getAttribute('aria-expanded')) === 'false') await gomb.click()
  await expect(gomb).toHaveAttribute('aria-expanded', 'true')
}

/** Jumps to a game's stop and waits until the page names it current and the camera reaches its route position; at the Eset stop the game block is opened. */
async function ugrikOda(page: Page, id: 'bemutatok' | 'honlap' | 'kapcsolat'): Promise<void> {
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
  if (id === 'honlap') await honlapNyit(page)
}

/** Reads the active game id and pinned item index from the world state, or null when no world is running. */
function jatek(page: Page): Promise<{ id: string | null; i: number | null } | null> {
  return page.evaluate(() => {
    const j = window.__vilagFooldal?.vilag()?.allapot().jatek
    return j ? { id: j.id, i: j.i } : null
  })
}

/** Dispatches the game contract event on document from the test. */
async function kuld(page: Page, jatekId: 'honlap' | 'kapcsolat', i: number | null, forras: 'lap' | 'vilag'): Promise<void> {
  await page.evaluate(
    ({ esemeny, id, ertek, honnan }) => {
      document.dispatchEvent(new CustomEvent(esemeny, { detail: { jatek: id, i: ertek, forras: honnan } }))
    },
    { esemeny: JATEK_ESEMENY, id: jatekId, ertek: i, honnan: forras },
  )
}

/** Resets both games in the world and the panels through the game contract, and jumps to the Bemutatók stop. */
async function alaphelyzet(page: Page): Promise<void> {
  await page.evaluate(() => window.__vilagFooldal!.szunet(false))
  for (const id of ['honlap'] as const) {
    await kuld(page, id, null, 'lap')
    await kuld(page, id, null, 'vilag')
  }
  await expect.poll(() => replay(page), { timeout: 15_000 }).toBe(0)
  await expect(page.locator(KAPCSOLAT_LINK)).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 15_000 })
  await ugrikOda(page, 'bemutatok')
  await expect.poll(async () => (await jatek(page))?.i).toBeNull()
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
 * Clicks the Kapcsolat copy key and resolves with the replay progress the world reports in the very task in which the page's copy event reaches it (0 when no such event comes within `ms`,
 * or when the world ignored it). The replay is a 0.7 s wall-clock window and a frame of the software world can block the page for longer than that on a runner (a frame took 0.9 s and more on the
 * private runners, 2 vCPU): a sample taken later, by a timer or by a Playwright round trip after the click, then finds the window already over and sees 0 although the replay did start (the press of
 * 2026-12-04: the event arrived 2 ms after the click, the first sample 868 ms after it). The listener below is added after the world's own listener on `document`, so it runs right after it in the same
 * dispatch and no frame can come between the two; `ujragepelesAllas` never reports less than 0.001 while a replay is running, so a started replay reads above 0 even at its first instant.
 * The click is the one `locator.dispatchEvent('click')` makes.
 */
function masolasReplay(page: Page, ms = 25_000): Promise<number> {
  return page.evaluate(
    ({ hatar, esemeny }) =>
      new Promise<number>((resolve) => {
        let kesz = false
        const lezar = (ertek: number): void => {
          if (kesz) return
          kesz = true
          document.removeEventListener(esemeny, figyel)
          resolve(ertek)
        }
        const figyel = (): void => lezar(window.__vilagFooldal?.vilag()?.allapot().jatek.replay ?? 0)
        document.addEventListener(esemeny, figyel)
        setTimeout(() => lezar(0), hatar)
        document.querySelector('#kapcsolat .cmz-gomb')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true }))
      }),
    { hatar: ms, esemeny: JATEK_ESEMENY },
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
 * Polls until the world reports the Kapcsolat address box (`cim`) and that reading stands still:
 * read in two consecutive animation frames inside one evaluate, every coordinate agreeing within 0.5 px, like `allo` does for the probe ring.
 * The camera may still glide when `ugrikOda` returns and a pause can move it once, and a tap is hit-tested a frame later, so a point taken from a moving reading can miss.
 * Returns the second reading.
 */
async function alloCim(page: Page): Promise<Szakasz> {
  let geo: Szakasz | null = null
  await expect
    .poll(
      async () => {
        geo = await page.evaluate(async () => {
          const olvas = (): Szakasz | null => window.__vilagFooldal?.vilag()?.allapot().jatek?.cim ?? null
          const a = olvas()
          await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => resolve())
            })
          })
          const b = olvas()
          if (!a || !b) return null
          return Math.max(Math.abs(a.x0 - b.x0), Math.abs(a.y0 - b.y0), Math.abs(a.x1 - b.x1), Math.abs(a.y1 - b.y1)) > 0.5 ? null : b
        })
        return geo !== null
      },
      // the same bound as ugrikOda's wait for the camera: on the software renderer two frames can take a good part of a second
      { timeout: 30_000, message: "the world's address box standing still across two frames" },
    )
    .toBe(true)
  return geo!
}

/** Waits until the Kapcsolat address box is on screen and stands still, and returns an uncovered world point on its horizontal midline. */
async function cimPont(page: Page): Promise<{ x: number; y: number }> {
  const cim = await alloCim(page)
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
    { c: cim, szelekt: PANEL_VAGY_VEZERLO },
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

type KiemeltAblak = { __kiemeltLatta?: boolean; __kiemeltFigyelo?: MutationObserver }

/**
 * Starts recording whether the mail link is highlighted (the class `vf-kiemelt`). The highlight lasts 2 s from the contextmenu event (src/site/fooldal/jatekok.ts), and a software-GL frame
 * on a runner can take longer than that between the press and a later check: a class observer sees the class come and go, so `kiemeltLatta` does not race the highlight's end.
 * Call it before the press. The tests share one page, so it replaces the observer an earlier test left behind.
 */
async function kiemeltFigyelo(page: Page): Promise<void> {
  await page.evaluate((valaszto) => {
    const w = window as unknown as KiemeltAblak
    w.__kiemeltFigyelo?.disconnect()
    w.__kiemeltLatta = false
    const el = document.querySelector(valaszto)
    if (!el) throw new Error(`${valaszto} is not on the page`)
    const figyelo = new MutationObserver(() => {
      if (el.classList.contains('vf-kiemelt')) w.__kiemeltLatta = true
    })
    figyelo.observe(el, { attributes: true, attributeFilter: ['class'] })
    w.__kiemeltFigyelo = figyelo
  }, KAPCSOLAT_LINK)
}

/** Whether the mail link was highlighted at any moment since `kiemeltFigyelo`. */
const kiemeltLatta = (page: Page): Promise<boolean> => page.evaluate(() => (window as unknown as KiemeltAblak).__kiemeltLatta === true)

/** Installs a stub clipboard on navigator so copy actions succeed without browser permission prompts. */
async function masolasEngedve(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.resolve() },
      configurable: true,
    })
  })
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
    await expect.poll(async () => (await burst(page)) ?? 1, { timeout: 15_000 }).toBeLessThan(0.05)
    // kepPont chose the block with the page button: clear both sides, so only the world tap can bring the sentence and the pin back
    await kuld(page, 'honlap', null, 'lap')
    await kuld(page, 'honlap', null, 'vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i: null })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
    const tap = await koppintCsucs(page, c.x, c.y)
    expect(tap.hol).toBe('vilag')
    expect(tap.csucs).toBeGreaterThan(0.9)
    await expect.poll(async () => (await burst(page)) ?? 1, { timeout: 15_000 }).toBeLessThan(0.05)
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
    await ugrikOda(page, 'bemutatok')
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
    await kiemeltFigyelo(page)
    const { replay: elsoKocka, ...nyomas } = await hosszuNyomas(page, p.x, p.y, { replayUtan: true })
    expect(nyomas).toEqual({ hol: 'vilag', tiltva: true })
    expect(elsoKocka, 'the replay in the first frame after the press').toBeGreaterThan(0)
    await expect.poll(() => jatek(page)).toEqual({ id: 'kapcsolat', i: null })
    await expect.poll(() => kiemeltLatta(page), { message: 'the mail link was highlighted' }).toBe(true)
    expect(
      await page.evaluate(
        () => document.activeElement === (window as unknown as { __aktivElem: Element | null }).__aktivElem,
      ),
    ).toBe(true)
    await expect.poll(() => replay(page), { timeout: 15_000 }).toBe(0)
    await expect(link).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 15_000 })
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
    expect(await masolasReplay(page), 'the world replays the address, seen in the task in which the copy event reaches it').toBeGreaterThan(0)
    await expect(page.locator('#kapcsolat [data-cimmezo]')).toHaveAttribute('data-st', 'kesz')
    await expect.poll(() => replay(page), { timeout: 15_000 }).toBe(0)
    await expect.poll(() => jatek(page)).toEqual({ id: 'kapcsolat', i: null })
    await expect(page.locator(KAPCSOLAT_LINK)).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/)
  })

  test('Kapcsolat while paused: a long press on the drawn address still highlights the mail link without starting a replay, and copying leaves replay at zero', async () => {
    await ugrikOda(page, 'kapcsolat')
    await page.evaluate(() => window.__vilagFooldal!.szunet(true))
    await masolasEngedve(page)
    const p = await cimPont(page)
    const link = page.locator(KAPCSOLAT_LINK)
    await kiemeltFigyelo(page)
    expect(await hosszuNyomas(page, p.x, p.y)).toEqual({ hol: 'vilag', tiltva: true })
    await expect.poll(() => kiemeltLatta(page), { message: 'the mail link was highlighted' }).toBe(true)
    expect(await replay(page)).toBe(0)
    await page.locator('#kapcsolat .cmz-gomb').dispatchEvent('click')
    await expect(page.locator('#kapcsolat [data-cimmezo]')).toHaveAttribute('data-st', 'kesz')
    expect(await replay(page)).toBe(0)
    await expect(link).not.toHaveClass(/(^|\s)vf-kiemelt(\s|$)/, { timeout: 15_000 })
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
      await kiemeltFigyelo(page)
      const { replay: elsoKocka, ...nyomas } = await hosszuNyomas(page, p.x, p.y, { replayUtan: true })
      expect(nyomas).toEqual({ hol: 'vilag', tiltva: true })
      expect(elsoKocka, 'the replay in the first frame after the press').toBeGreaterThan(0)
      await expect.poll(() => kiemeltLatta(page), { message: 'the mail link was highlighted' }).toBe(true)
    } finally {
      await page.evaluate(() => {
        const w = window as unknown as RafAblak
        if (w.__rafEredeti) window.requestAnimationFrame = w.__rafEredeti
        delete w.__rafEredeti
      })
    }
  })

  test('A tap made while the Mérés key runs is dropped, not replayed by the first frame after the run', async () => {
    await ugrikOda(page, 'honlap')
    const { c } = await kepPont(page)
    // kepPont chose the block with the page button: clear both sides, so only a world tap can bring the pin back
    await kuld(page, 'honlap', null, 'lap')
    await kuld(page, 'honlap', null, 'vilag')
    await expect.poll(() => jatek(page)).toEqual({ id: 'honlap', i: null })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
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
    expect(await jatek(page)).toEqual({ id: 'honlap', i: null })
    await expect(page.locator(HONLAP_KIIRAS)).toHaveText('')
    // the same tap after the run pins the block, so the point was a block point
    expect(await koppint(page, c.x, c.y)).toBe('vilag')
    await expect.poll(async () => (await jatek(page))?.i ?? null).not.toBeNull()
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

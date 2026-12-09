import { expect, test, type Page } from '@playwright/test'
import { modValaszt, SAV_KULCS } from './support/tema'
import AxeBuilder from '@axe-core/playwright'
import type { Proba, Vilag } from '../src/vilag/tipusok'
import { MEGALLOK, MEGALLO_P, type MegalloId } from '../src/site/vilag-fooldal/utvonal'

// The home page in the 3D world (plan "Kaland: a világ mint főoldal", stage 1; src/site/vilag-fooldal/vilag-fooldal.ts): the page's own native scroll moves the
// world's camera (the engine's background mode) and the page's text shows as HTML panels, the stops; whenever the world may not run or stops, the page is
// today's plain home page. It replaces the entry-button specs (e2e/vilag-belepo*.spec.ts).
//
// Chromium on SwiftShader: the visitor's gate refuses a software renderer, so the gate test runs without the CI hook, reduced motion and a plain-only fragment
// must win even with it, and the world-mode tests admit SwiftShader through `window.__vilagProba = { szoftveres: true }` (set before any script of the page runs). What this spec
// and a software frame prove: the static HTML ships the world-only parts hidden and the stops in order, the gate, reduced motion and a plain-only fragment keep the
// plain page, the scroll drives the route without hijacking it, every way out (the key, the quality ladder, reduced motion, a world file that does not load, a lost
// WebGL context) leaves a working plain page, Save-Data and a browser without WebGL2 get the plain page without a world request, axe passes,
// nothing overflows at 360 px and every request stays same-origin. What it cannot prove: GPU frame times, the look on hardware, phones, Safari or screen readers.
test.describe.configure({ timeout: 240_000 })

// The stops and where each puts the camera are the page's own (src/site/vilag-fooldal/utvonal.ts): the opening, Bemutatók, Eset (the Honlap stop's id), Bizonyíték, Bizalom and Kapcsolat.
/** The four world stops with a section of their own: their panels exist only in world mode (the opening and Kapcsolat are the page's own sections). */
const FEJEZETEK = ['bemutatok', 'honlap', 'bizonyitek', 'bizalom'] as const
const SIMA_FELIRAT = 'Sima nézet'

/** The world home page's controller as the page exposes it under the CI hook (src/site/vilag-fooldal/vilag-fooldal.ts). */
interface VilagFooldal {
  megallok(): readonly { id: MegalloId; cim: string }[]
  aktualis(): MegalloId
  ugrik(id: MegalloId): void
  simaNezet(): void
  szunet(be: boolean): void
  szunetel(): boolean
  figyel(cb: () => void): () => void
  vilag(): Vilag | null
}

declare global {
  interface Window {
    __vilagProba?: Proba
    __vilagFooldal?: VilagFooldal
  }
}

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)

async function szoftveresEngedely(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
}

/** Records the path of every request under /vilag/ (the world's module). */
const DIAG_NAPLO: [number, string][] = []
const DIAG_DB = { n: 0 }
const DIAG_FUGGO = new WeakMap<Page, Map<unknown, { r: { url(): string; resourceType(): string }; t: number }>>()
function vilagKerelmek(page: Page): string[] {
  const kerelmek: string[] = []
  const fuggo = new Map<unknown, { r: { url(): string; resourceType(): string }; t: number }>()
  DIAG_FUGGO.set(page, fuggo)
  page.on('console', (m) => console.log('DIAG console', m.type(), m.text().slice(0, 200)))
  page.on('requestfinished', (r) => fuggo.delete(r))
  page.on('requestfailed', (r) => fuggo.delete(r))
  page.on('request', (r) => {
    DIAG_NAPLO.push([Date.now() % 1_000_000, r.url().slice(-70)])
    if (DIAG_NAPLO.length > 60) DIAG_NAPLO.shift()
    DIAG_DB.n++
    fuggo.set(r, { r, t: Date.now() })
    const { pathname } = new URL(r.url())
    if (pathname.startsWith('/vilag/')) kerelmek.push(pathname)
  })
  return kerelmek
}

/** Records every WebGL context a page asks for in `window.__gl` (before any script of the page runs). */
async function glFigyel(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: string[] }
    w.__gl = []
    const eredeti = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...a: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipus: string, ...a: unknown[]) {
      if (/webgl/.test(tipus)) w.__gl.push(tipus)
      return eredeti.call(this, tipus, ...a)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
}
const glKerelmek = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { __gl: string[] }).__gl)

/** The phase of the running world, or null while there is none. */
const fazis = (page: Page) => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null)

/** Opens the home page in world mode (the CI hook, no reduced motion) and waits until the world shows. */
async function vilagNyit(page: Page): Promise<void> {
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => fazis(page), { timeout: 120_000 }).toBe('nyitva')
}

/** The plain home page: no world mode, the home chunk ran, the world-only parts hidden, no world on the page and nothing under /vilag/ requested. */
async function simaOldal(page: Page, kerelmek: string[]): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'))
  const csak = page.locator('[data-vilag-csak]')
  expect(await csak.count()).toBeGreaterThan(0)
  for (const el of await csak.all()) await expect(el).toBeHidden()
  try {
    await page.waitForLoadState('networkidle', { timeout: 40_000 })
  } catch (e) {
    const fuggo = DIAG_FUGGO.get(page)
    console.log('DIAG count', DIAG_DB.n, 'last', JSON.stringify(DIAG_NAPLO.slice(-25)))
    console.log('DIAG pending', JSON.stringify([...(fuggo?.values() ?? [])].map((v) => [v.r.url(), v.r.resourceType(), Date.now() - v.t])))
    const allapot = await Promise.race([
      page.evaluate(() => ({
        rs: document.readyState,
        sy: scrollY,
        iw: innerWidth,
        cls: document.documentElement.className,
        res: (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).slice(-12).map((x) => [x.name.slice(-60), Math.round(x.startTime), Math.round(x.responseEnd)]),
        imgs: [...document.images].filter((i) => !i.complete).map((i) => i.currentSrc.slice(-60)),
      })),
      new Promise((res) => setTimeout(() => res('evaluate hangs'), 10_000)),
    ])
    console.log('DIAG state', JSON.stringify(allapot))
    throw e
  }
  expect(kerelmek).toEqual([])
  await expect(page.locator('.vilag')).toHaveCount(0)
}

/** The end state of every fall back from world mode: today's plain page, with the world gone and the plain sections back. */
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

/** Jumps to a stop and waits until the page names it current and the camera is at its place on the route. */
async function ugrikOda(page: Page, id: MegalloId): Promise<void> {
  await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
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

/** Waits until every finite animation and transition of the page has ended (the panels' and the backdrop's fades), with no fixed sleep. */
async function animaciokVege(page: Page): Promise<void> {
  await page.waitForFunction(
    () => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity),
    undefined,
    { timeout: 30_000 },
  )
}

test('the static HTML of / carries the world marker, the hidden world-only parts and no entry button', async ({ page }) => {
  const valasz = await page.request.get('/')
  expect(valasz.ok()).toBe(true)
  const nyers = await valasz.text()
  const jel = await page.evaluate(
    ({ nyers, fejezetek }) => {
      const doc = new DOMParser().parseFromString(nyers, 'text/html')
      const csak = Array.from(doc.querySelectorAll('[data-vilag-csak]'))
      return {
        belepo: doc.querySelectorAll('[data-vilag-belepo]').length,
        fooldal: doc.querySelectorAll('[data-vilag-fooldal]').length,
        csak: csak.length > 0,
        csakRejtett: csak.every((el) => el.hasAttribute('hidden')),
        fejezetek: fejezetek.map((id) => {
          const s = doc.getElementById(`vilag-${id}`)
          return {
            id,
            tag: s?.tagName ?? null,
            megallo: s?.getAttribute('data-vilag-megallo') ?? null,
            h2: s?.querySelector('h2')?.id ?? null,
            cimke: s?.getAttribute('aria-labelledby') ?? null,
            vilagCsak: Boolean(s?.closest('[data-vilag-csak]')),
          }
        }),
        megallok: Array.from(doc.querySelectorAll('[data-vilag-megallo]')).map((el) => el.getAttribute('data-vilag-megallo')),
        cimek: Array.from(doc.querySelectorAll('[data-vilag-megallo]')).every((el) => (el.getAttribute('data-vilag-cim') ?? '').trim() !== ''),
        sima: Array.from(doc.querySelectorAll('button[data-vilag-sima]')).map((el) => ({
          szoveg: el.textContent?.trim() ?? '',
          vilagCsak: Boolean(el.closest('[data-vilag-csak]')),
        })),
      }
    },
    { nyers, fejezetek: [...FEJEZETEK] },
  )
  expect(jel.belepo, 'no entry button').toBe(0)
  expect(jel.fooldal, 'one world marker').toBe(1)
  expect(jel.csak, 'world-only parts exist').toBe(true)
  expect(jel.csakRejtett, 'every world-only part is hidden in the static HTML').toBe(true)
  expect(jel.fejezetek).toEqual(
    // not world-only: the four stops are sections of the plain page too (src/site/fooldal/megallok.css); only parts of them that explain the world's picture are `data-vilag-csak`
    FEJEZETEK.map((id) => ({ id, tag: 'SECTION', megallo: id, h2: `h-vilag-${id}`, cimke: `h-vilag-${id}`, vilagCsak: false })),
  )
  expect(jel.megallok, 'the stops in document order').toEqual([...MEGALLOK])
  expect(jel.cimek, 'every stop has a title').toBe(true)
  expect(jel.sima, 'no static plain-view key: the bar builds it at runtime').toEqual([])
})

test('without the CI hook the gate refuses the software renderer and the page is the plain page', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  // The renderer reads as SwiftShader even on a host with a GPU (as the entry-button spec did), so the refusal does not depend on the host.
  await page.addInitScript(() => {
    // The empty hook passes the automation check in main.ts, so the gate's software-renderer refusal is what this test exercises.
    window.__vilagProba = {}
    const eredeti = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (this: WebGL2RenderingContext, p: GLenum): unknown {
      if (p === 0x9246) return 'Google SwiftShader'
      return eredeti.call(this, p)
    }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await simaOldal(page, kerelmek)
})

test('under reduced motion the page is the plain page and asks for no WebGL context', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  await szoftveresEngedely(page)
  await glFigyel(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await simaOldal(page, kerelmek)
  expect(await glKerelmek(page)).toEqual([])
})

test('a fragment of a plain-only section (#munkak, #retegek, #naplo) gives the plain page', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const horgony of ['munkak', 'retegek', 'naplo']) {
    // A page load each time: from one fragment of / to another, goto would only move within the same document.
    await page.goto('about:blank')
    kerelmek.length = 0
    await page.goto(`/#${horgony}`)
    await test.step(`#${horgony}`, () => simaOldal(page, kerelmek))
  }
})

test('with the CI hook the home page starts in the world: the stops in order, the world behind them, native scroll', async ({ page }) => {
  await vilagNyit(page)
  expect(await page.evaluate(() => typeof window.__vilagFooldal)).toBe('object')
  const gyoker = page.locator('.vilag[data-hatter]')
  await expect(gyoker).toHaveCount(1)
  await expect(gyoker).toHaveAttribute('aria-hidden', 'true')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(html(page)).not.toHaveClass(osztaly('jel-kesz'))

  const megallok = page.locator('[data-vilag-megallo]')
  await expect(megallok).toHaveCount(MEGALLOK.length)
  expect(await megallok.evaluateAll((els) => els.map((el) => el.getAttribute('data-vilag-megallo')))).toEqual([...MEGALLOK])
  for (const m of await megallok.all()) await expect(m).toBeVisible()
  const tetejek = await megallok.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
  for (let i = 1; i < tetejek.length; i++) expect(tetejek[i], `stop ${MEGALLOK[i]} below ${MEGALLOK[i - 1]}`).toBeGreaterThan(tetejek[i - 1])
  expect(await page.evaluate(() => window.__vilagFooldal!.megallok().map((m) => m.id))).toEqual([...MEGALLOK])

  await page.mouse.move(400, 300)
  const elotte = await page.evaluate(() => window.scrollY)
  await page.mouse.wheel(0, 900)
  await expect.poll(() => page.evaluate(() => window.scrollY), { message: 'the page scrolls natively' }).toBeGreaterThan(elotte)
  await expect
    .poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().p ?? -1), { timeout: 30_000, message: 'the scroll moves the camera' })
    .toBeGreaterThan(0)
})

test('each stop brings the route to its position', async ({ page }) => {
  await vilagNyit(page)
  for (const id of MEGALLOK) await test.step(id, () => ugrikOda(page, id))
})

test('world mode passes axe', async ({ page }) => {
  await vilagNyit(page)
  await animaciokVege(page)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('in world mode the Munkák links go to /munkaim/', async ({ page }) => {
  await vilagNyit(page)
  await page.locator('[data-vilag-sav] nav a', { hasText: 'Munkák' }).click()
  await page.waitForURL('**/munkaim/')
})

test('the Sima nézet key turns the page into the plain page and keeps the focus on the page', async ({ page }) => {
  await vilagNyit(page)
  const sima = page.locator('button[data-vilag-sima]')
  await expect(sima).toBeVisible()
  await expect(sima).toHaveText(SIMA_FELIRAT)
  await sima.focus()
  await page.keyboard.press('Enter')
  await simaVege(page)
  await expect(page.locator('main#tartalom')).toBeFocused()
  expect(await page.evaluate(() => document.activeElement === document.querySelector('main#tartalom'))).toBe(true)
})

test('a world that gives up (the quality ladder) leaves the plain page', async ({ page }) => {
  await vilagNyit(page)
  await page.evaluate(() => window.__vilagFooldal!.vilag()!.bezar('letra'))
  await simaVege(page)
})

test('a switch to reduced motion leaves the plain page', async ({ page }) => {
  await vilagNyit(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(html(page)).not.toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  await simaVege(page)
})

test('the Téma menu works in world mode and turns the theme once after the fall back', async ({ page }) => {
  await vilagNyit(page)
  const savKulcs = page.locator('[data-vilag-sav] .vsav-tema')
  const kulcs = page.locator('.hdr .tkey')
  const tema = () => html(page).getAttribute('data-tema')
  await expect(savKulcs).toBeVisible()
  await expect(savKulcs).toBeEnabled()
  const elso = await tema()
  const masik = elso === 'sotet' ? 'vilagos' : 'sotet'
  await modValaszt(page, masik, SAV_KULCS)
  await expect.poll(tema, { message: 'the menu turns the theme in world mode' }).toBe(masik)
  await modValaszt(page, elso === 'sotet' ? 'sotet' : 'vilagos', SAV_KULCS)
  await expect.poll(tema, { message: 'and turns it back' }).toBe(elso)

  await page.evaluate(() => window.__vilagFooldal!.simaNezet())
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  await expect(kulcs).toBeEnabled()
  const elotte = await tema()
  const cel = elotte === 'sotet' ? 'vilagos' : 'sotet'
  // Every real change of <html data-tema> from here on: a second listener left from world mode would turn the theme twice (there and back).
  await page.evaluate(() => {
    const w = window as unknown as { __temaValtas: string[] }
    w.__temaValtas = []
    const h = document.documentElement
    new MutationObserver((rs) => {
      rs.forEach((r, i) => {
        const uj = i + 1 < rs.length ? rs[i + 1].oldValue : h.getAttribute('data-tema')
        if (r.oldValue !== uj) w.__temaValtas.push(String(uj))
      })
    }).observe(h, { attributes: true, attributeFilter: ['data-tema'], attributeOldValue: true })
  })
  await modValaszt(page, cel)
  // Settled: the new theme on <html> and the section-by-section turn has ended.
  await expect
    .poll(
      () =>
        page.evaluate(() => ({
          tema: document.documentElement.getAttribute('data-tema'),
          hullam: document.querySelectorAll('.tclone').length,
        })),
      { timeout: 10_000 },
    )
    .toEqual({ tema: cel, hullam: 0 })
  expect(await page.evaluate(() => (window as unknown as { __temaValtas: string[] }).__temaValtas), 'one choice, one change').toEqual([cel])
})

test('every request stays on the site\'s origin', async ({ page }) => {
  const minden: string[] = []
  page.on('request', (r) => minden.push(r.url()))
  const kerelmek = vilagKerelmek(page)
  await vilagNyit(page)
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 30_000 }).toBe('kapcsolat')
  await page.waitForLoadState('networkidle')
  const origin = new URL(page.url()).origin
  const kulso = minden.filter((u) => {
    const url = new URL(u)
    if (url.protocol === 'data:' || url.protocol === 'blob:') return false
    return url.origin !== origin
  })
  expect(kulso).toEqual([])
  // The world is one same-origin module, fetched once (as the entry button fetched it).
  expect(kerelmek).toHaveLength(1)
})

test('at 360 px the world page has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await vilagNyit(page)
  for (const id of MEGALLOK) {
    await test.step(id, async () => {
      await ugrikOda(page, id)
      await animaciokVege(page)
      const m = await page.evaluate(() => {
        const w = window.innerWidth
        const elemek = Array.from(document.querySelectorAll<HTMLElement>('.vf-panel, #nyitas > .in, #kapcsolat > .in'))
        return {
          w,
          gorgetes: document.documentElement.scrollWidth,
          db: elemek.length,
          kilog: elemek
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return r.right > w + 0.5 || r.left < -0.5
            })
            .map((el) => `${el.closest('section')?.id ?? '?'} .${el.className}`),
        }
      })
      expect(m.db, 'one panel per stop: four stop labels and the opening and Kapcsolat sections').toBe(MEGALLOK.length)
      expect(m.gorgetes, 'no horizontal scroll').toBeLessThanOrEqual(m.w)
      expect(m.kilog, 'every panel inside the viewport').toEqual([])
    })
  }
})

test('a world file that does not load leaves the plain page', async ({ page }) => {
  await page.route('**/vilag/**', (r) => r.abort())
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await simaVege(page)
})

test('a lost WebGL context leaves the plain page', async ({ page }) => {
  await vilagNyit(page)
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('.vilag canvas.vilag-vaszon')!.getContext('webgl2')!
    gl.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await simaVege(page)
})

test('Save-Data gives the plain page and no world request', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  await szoftveresEngedely(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {
      get: () => ({ saveData: true, effectiveType: '4g' }),
      configurable: true,
    })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await simaOldal(page, kerelmek)
})

test('no WebGL2 gives the plain page and no world request', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  await szoftveresEngedely(page)
  await page.addInitScript(() => {
    delete (window as unknown as Record<string, unknown>).WebGL2RenderingContext
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await simaOldal(page, kerelmek)
})

// Fix round 2 (stage 1): the visitor's plain-view choice lasts for the visit and a back key undoes it; failures, reduced motion and fragments never store it;
// world mode hides the plain-only parts, sends their links and fragments to the plain content, keeps every stop in view at its stop and fits the opening on a phone.

/** The sessionStorage key of the visitor's plain-view choice; its only value is `sima`. */
const NEZET_KULCS = 'vilag-nezet'
const taroltNezet = (page: Page) => page.evaluate((k) => sessionStorage.getItem(k), NEZET_KULCS)
/** The back key: static in the HTML and hidden, shown after the visitor's own "Sima nézet" and at load when that stored choice kept the world out. */
const vissza = (page: Page) => page.locator('div.vf-vissza button[data-vilag-vissza]')

/** Two animation frames of the page. */
const ketKepkocka = (page: Page) =>
  page.evaluate(() => new Promise<void>((kesz) => requestAnimationFrame(() => requestAnimationFrame(() => kesz()))))

/** Waits until the page names the stop current and the camera is within 0.02 of the stop's place on the route (the camera eases, so it is polled). */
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

/** Waits until the page names the stop current and its scroll position stays the same over two frames (a smooth scroll has ended). */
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

/** The stop's heading (the first h1, h2 or h3 inside the stop; a work's stop has its h3) is fully inside the viewport (0..innerHeight). */
async function megalloLatszik(page: Page, id: MegalloId): Promise<void> {
  const m = await page.evaluate((mid) => {
    const r = document.querySelector(`[data-vilag-megallo="${mid}"]`)?.querySelector('h1, h2, h3')?.getBoundingClientRect()
    if (!r) return null
    const sav = document.querySelector('[data-vilag-sav]')?.getBoundingClientRect()
    return { magassag: r.height, teteje: r.top, alja: r.bottom, h: window.innerHeight, barBottom: sav ? sav.bottom : null }
  }, id)
  expect(m, `the stop ${id} has a heading`).not.toBeNull()
  expect(m!.barBottom, `the stop ${id} has the control bar: ${JSON.stringify(m)}`).not.toBeNull()
  expect(m!.magassag, `the heading of ${id} has a box: ${JSON.stringify(m)}`).toBeGreaterThan(0)
  // Half a pixel of slack for fractional layout.
  expect(m!.teteje, `the heading of ${id} starts inside the viewport: ${JSON.stringify(m)}`).toBeGreaterThanOrEqual(-0.5)
  expect(m!.teteje, `the heading of ${id} starts below the control bar: ${JSON.stringify(m)}`).toBeGreaterThanOrEqual(m!.barBottom! - 0.5)
  expect(m!.alja, `the heading of ${id} ends inside the viewport: ${JSON.stringify(m)}`).toBeLessThanOrEqual(m!.h + 0.5)
}

test('the plain-view choice lasts for the visit and the back key brings the world back', async ({ page }) => {
  test.setTimeout(2 * 240_000) // two world loads
  await vilagNyit(page)
  const kerelmek = vilagKerelmek(page)
  await page.locator('button[data-vilag-sima]').click()
  await simaVege(page)
  expect(await taroltNezet(page), 'the visitor\'s choice is stored for the visit').toBe('sima')
  await expect(vissza(page), 'the back key shows after the choice').toBeVisible()

  kerelmek.length = 0
  await page.reload()
  await test.step('the reload keeps the plain page', async () => {
    await simaOldal(page, kerelmek)
    expect(await taroltNezet(page)).toBe('sima')
    await expect(vissza(page), 'the back key says the stored choice kept the world out').toBeVisible()
  })

  // The back key loads / again: a mark set on this window is gone in the new one.
  await page.evaluate(() => {
    ;(window as unknown as { __regi?: true }).__regi = true
  })
  await vissza(page).click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __regi?: true }).__regi ?? null), { timeout: 30_000, message: 'the back key loads the page again' })
    .toBeNull()
  const url = new URL(page.url())
  expect({ ut: url.pathname, horgony: url.hash }, '/ without a fragment').toEqual({ ut: '/', horgony: '' })
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(() => fazis(page), { timeout: 120_000 }).toBe('nyitva')
  expect(await taroltNezet(page), 'the back key removes the choice').toBeNull()
  await expect(vissza(page), 'no back key in world mode').toBeHidden()
})

test('a failure does not store the plain-view choice and leaves the back key hidden', async ({ page }) => {
  await test.step('a lost WebGL context', async () => {
    await vilagNyit(page)
    await expect(vissza(page), 'the back key is in the page').toHaveCount(1)
    await expect(vissza(page)).toBeHidden()
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('.vilag canvas.vilag-vaszon')!.getContext('webgl2')!
      gl.getExtension('WEBGL_lose_context')!.loseContext()
    })
    await simaVege(page)
    expect(await taroltNezet(page), 'nothing stored').toBeNull()
    await expect(vissza(page)).toHaveCount(1)
    await expect(vissza(page)).toBeHidden()
  })
  await test.step('a world file that does not load', async () => {
    await page.route('**/vilag/**', (r) => r.abort())
    await page.goto('about:blank')
    await page.goto('/')
    await simaVege(page)
    expect(await taroltNezet(page), 'nothing stored').toBeNull()
    await expect(vissza(page)).toHaveCount(1)
    await expect(vissza(page)).toBeHidden()
  })
})

test('world mode hides the plain-only parts', async ({ page }) => {
  await vilagNyit(page)
  await expect(page.locator('#munkak')).toBeHidden()
  await expect(page.locator('#retegek')).toBeHidden()
  await expect(page.locator('.hdr .szkey')).toBeHidden()
})

test('in world mode a click on the Munkák link goes to /munkaim/ and a ctrl+click keeps the browser default', async ({ page }) => {
  await vilagNyit(page)
  const link = page.locator('[data-vilag-sav] nav a', { hasText: 'Munkák' })
  // How the page treated a click, read by a listener on window in the bubble phase: it runs after every listener the page registered before it.
  await page.evaluate(() => {
    const w = window as unknown as { __kattintas: { megelozve: boolean }[] }
    w.__kattintas = []
    window.addEventListener('click', (e) => {
      w.__kattintas.push({ megelozve: e.defaultPrevented })
    })
  })
  const navigaciok: string[] = []
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) navigaciok.push(r.url())
  })

  await link.click({ modifiers: ['ControlOrMeta'] })
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __kattintas?: { megelozve: boolean }[] }).__kattintas ?? null), {
      message: 'the ctrl+click reaches the window with its default action allowed',
    })
    .toEqual([{ megelozve: false }])
  await ketKepkocka(page)
  expect(navigaciok, 'the ctrl+click does not navigate this page').toEqual([])
  expect(new URL(page.url()).pathname).toBe('/')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'))
  expect(await fazis(page), 'still in world mode').toBe('nyitva')

  await link.click()
  await page.waitForURL('**/munkaim/')
})

test('in world mode every stop is in view when the page stops there', async ({ page }) => {
  test.setTimeout(3 * 240_000) // three world loads
  for (const meret of [
    { width: 1280, height: 720 },
    { width: 1280, height: 800 },
    { width: 360, height: 740 },
  ]) {
    await test.step(`${meret.width}x${meret.height}`, async () => {
      await page.setViewportSize(meret)
      await page.goto('about:blank')
      await vilagNyit(page)
      const ids = await page.evaluate(() => window.__vilagFooldal!.megallok().map((m) => m.id))
      expect(ids).toHaveLength(MEGALLOK.length)
      for (const id of ids) {
        await test.step(id, async () => {
          await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
          await megallt(page, id)
          await megalloLatszik(page, id)
        })
      }
    })
  }
})

type Doboz = { x0: number; y0: number; x1: number; y1: number }

/**
 * The pinned label of a stop, its leader line, the object box the world gave the page for it (every stop of the route has one) and the world's frame (the free area the
 * camera director draws into), CSS px of the viewport, once the label is pinned and everything has come to rest: the camera at the stop, the frame eased all the way to the area the page asked
 * for (the page asks in whole px, and an easing frame is never whole), and the same answer on two reads.
 */
async function cimkeAllas(page: Page, id: MegalloId) {
  let elozo = ''
  let ki: {
    cimke: Doboz
    doboz: Doboz | null
    teljes: Doboz | null
    horgony: { x: number; y: number } | null
    keret: Doboz | null
    vonal: { x1: number; y1: number; x2: number; y2: number } | null
    oldal: string | null
    savAlja: number
    w: number
    h: number
    tobbi: { id: string; doboz: Doboz }[]
  } | null = null
  await expect
    .poll(
      async () => {
        ki = await page.evaluate(
          ({ m, cel, targyas }) => {
            const a = window.__vilagFooldal?.vilag()?.allapot()
            const t = a?.targyak.find((x) => x.id === m) ?? null
            const el = document.querySelector<HTMLElement>(`[data-vilag-megallo="${m}"] .vf-cimke`)
            if (!a || !el || el.dataset.cimke !== 'be' || !document.documentElement.classList.contains('vf-cimkek')) return null
            if ((targyas && !t) || Math.abs(a.p - cel) > 1e-3) return null
            if (!a.keret || Object.values(a.keret).some((v) => Math.abs(v - Math.round(v)) > 1e-6)) return null
            const r = el.getBoundingClientRect()
            const svg = document.querySelector<SVGSVGElement>('svg.vf-vezeto')
            const vonal = svg && getComputedStyle(svg).display !== 'none' ? svg.querySelector('line') : null
            return {
              cimke: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom },
              doboz: t ? t.doboz : null,
              teljes: t?.teljes ?? null,
              horgony: t?.horgony ?? null,
              keret: a.keret,
              vonal: vonal ? { x1: Number(vonal.getAttribute('x1')), y1: Number(vonal.getAttribute('y1')), x2: Number(vonal.getAttribute('x2')), y2: Number(vonal.getAttribute('y2')) } : null,
              oldal: el.dataset.oldal ?? null,
              savAlja: document.querySelector('[data-vilag-sav]')?.getBoundingClientRect().bottom ?? 0,
              w: document.documentElement.clientWidth,
              h: window.innerHeight,
              tobbi: a.targyak.filter((x) => x.id !== m).map((x) => ({ id: x.id, doboz: x.doboz })),
            }
          },
          { m: id, cel: MEGALLO_P[id], targyas: true },
        )
        const most = JSON.stringify(ki)
        const all = ki !== null && most === elozo
        elozo = most
        return all ? 'kitett' : 'meg nem'
      },
      { timeout: 45_000, message: `the label of ${id} is pinned and the world framed beside it` },
    )
    .toBe('kitett')
  return ki!
}

const fedi = (a: Doboz, b: Doboz) => a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5
/** The share of `a`'s area that lies inside `b`. */
const bentArany = (a: Doboz, b: Doboz) => {
  const t = (d: Doboz) => Math.max(0, d.x1 - d.x0) * Math.max(0, d.y1 - d.y0)
  return t({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) }) / Math.max(1e-9, t(a))
}

test('every stop\'s label is pinned in its own room, level with its object (a docked label at the top of the column), never over it, with a line to it (a docked label has none), and the world is framed beside it', async ({ page }) => {
  test.setTimeout(3 * 300_000) // three world loads and every stop
  for (const meret of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
    { width: 844, height: 390 }, // a phone on its side: the column, and a label taller than its room scrolls in itself
  ]) {
    await test.step(`${meret.width}x${meret.height}`, async () => {
      await page.setViewportSize(meret)
      await page.goto('about:blank')
      await vilagNyit(page)
      // the column at the left from 900 px, or on a screen on its side (src/vilag/cimkek.ts elonyOldal); else the band at the bottom
      const oszlop = meret.width >= 900 || (meret.width >= 640 && meret.width >= 1.3 * meret.height)
      for (const id of MEGALLOK.filter((x) => x !== 'nyitas')) {
        await test.step(id, async () => {
          await ugrikOda(page, id)
          const c = await cimkeAllas(page, id)
          const k = c.cimke
          const ki = JSON.stringify(c)
          const dokkolt = oszlop && c.oldal === 'bal' && (await page.locator(`[data-vilag-megallo="${id}"] .vf-cimke[data-cimke-dokk]`).count()) > 0
          const lemez = (await page.locator(`[data-vilag-megallo="${id}"] .vf-cimke[data-cimke-lemez]`).count()) > 0
          expect(k.x0, `inside the left edge: ${ki}`).toBeGreaterThanOrEqual(-0.5)
          expect(k.x1, `inside the right edge: ${ki}`).toBeLessThanOrEqual(c.w + 0.5)
          expect(k.y0, `below the control bar: ${ki}`).toBeGreaterThanOrEqual(c.savAlja - 0.5)
          expect(k.y1, `inside the bottom edge: ${ki}`).toBeLessThanOrEqual(c.h + 0.5)
          // the camera director: the world draws into the room beside the label (a column at the left on a wide screen; above a band at the bottom on a phone and for Kapcsolat)
          const f = c.keret!
          if (oszlop && id !== 'kapcsolat') {
            expect(c.oldal, `the label stands in the column: ${ki}`).toBe('bal')
            expect(k.x1, `the label is left of the world's frame: ${ki}`).toBeLessThanOrEqual(f.x0 + 0.5)
            expect(f.y1 - f.y0, `the frame takes the height under the bar: ${ki}`).toBeGreaterThan(0.9 * (c.h - c.savAlja))
          } else {
            expect(c.oldal, `the label stands in the band: ${ki}`).toBe('alatt')
            expect(k.y0, `the label is under the world's frame: ${ki}`).toBeGreaterThanOrEqual(f.y1 - 0.5)
            expect(f.y1 - f.y0, `the world keeps at least a third of the room under the bar: ${ki}`).toBeGreaterThanOrEqual((c.h - c.savAlja) / 3 - 1)
          }
          // the label never reaches under the chapter rail where it stands at the side (the frame ends where the rail begins), in the band too
          // (the Kapcsolat plate spans the whole window, as the footer does: its words and keys keep to the footer's text column, which ends where the rail begins)
          if (lemez) {
            const kt = await page.evaluate((m) => {
              const el = document.querySelector<HTMLElement>(`[data-vilag-megallo="${m}"] .vf-cimke`)!
              return [...el.querySelectorAll<HTMLElement>('.cmz-gomb, .lnk')]
                .filter((e) => e.getClientRects().length > 0)
                .map((e) => ({ el: `${e.tagName}.${e.className}`, right: e.getBoundingClientRect().right }))
            }, id)
            // 2 px of play: the frame's edge is a whole pixel, the footer's text column (where the plate's keys end) is fractional, and the rail's own label starts about 30 px further right
            for (const t of kt) expect(t.right, `the plate's ${t.el} ends left of the rail: ${ki}`).toBeLessThanOrEqual(f.x1 + 2)
          } else {
            expect(k.x1, `the label ends left of the rail: ${ki}`).toBeLessThanOrEqual(f.x1 + 0.5)
          }
          if (c.doboz) {
            // the object as a whole (the world publishes only its part inside the frame), framed into the free area beside the label: the Bemutatók stop's object is the frame itself (the thread runs
            // on past the screen), so there the line's end, the minute it names, must be in the frame
            const d = c.teljes ?? c.doboz
            expect(fedi(k, d), `the label does not cover its object: ${ki}`).toBe(false)
            if (id === 'bemutatok') {
              expect(c.horgony, `the Bemutatók line names a minute in the frame: ${ki}`).not.toBeNull()
            } else {
              expect(bentArany(d, f), `the world frames its object inside the free area: ${ki}`).toBeGreaterThanOrEqual(0.9)
            }
            if (lemez) {
              // the plate (Kapcsolat's, full width over the footer's ground) has no line either: the address it names is drawn in the scene, and the copy key sits on the plate
              expect(c.vonal, `the plate has no leader line: ${ki}`).toBeNull()
              expect(Math.abs(k.y1 - c.h), `the plate stands flush with the window's bottom: ${ki}`).toBeLessThanOrEqual(1)
            } else if (dokkolt) {
              // a docked label (data-cimke-dokk, the Bizonyíték stop's: concept B) keeps to the top of its column right under the control bar and has no line: its object carries its own markers
              expect(c.vonal, `a docked label has no leader line: ${ki}`).toBeNull()
              expect(Math.abs(k.y0 - (c.savAlja + 16)), `a docked label stands right under the control bar: ${ki}`).toBeLessThanOrEqual(2)
            } else {
              expect(c.vonal, 'a leader line runs from the label to its object').not.toBeNull()
              const v = c.vonal!
              if (c.horgony) {
                expect(Math.hypot(v.x2 - c.horgony.x, v.y2 - c.horgony.y), `the line ends at the object's anchor: ${ki}`).toBeLessThanOrEqual(1)
              } else {
                expect(v.x2 >= d.x0 - 1 && v.x2 <= d.x1 + 1 && v.y2 >= d.y0 - 1 && v.y2 <= d.y1 + 1, `the line ends on the object: ${ki}`).toBe(true)
              }
            }
          } else {
            expect(c.vonal, `no object, no line: ${ki}`).toBeNull()
          }
          // the scene's own words stay inside the frame too, so none prints under the page's label, the rail or the bar
          const feliratok = await page.locator('.vilag-felirat').evaluateAll((els) =>
            els
              .filter((e) => Number(getComputedStyle(e).opacity) > 0.3)
              .map((e) => {
                const r = e.getBoundingClientRect()
                return { t: e.textContent ?? '', x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }
              }),
          )
          for (const b of feliratok) {
            expect(b.x0 >= f.x0 - 3 && b.x1 <= f.x1 + 3 && b.y0 >= f.y0 - 3 && b.y1 <= f.y1 + 3, `the scene label "${b.t}" (${[b.x0, b.y0, b.x1, b.y1].map(Math.round)}) is inside the world's frame: ${ki}`).toBe(true)
          }
          // every other label is out of sight and out of the way of a click, but stays in the page for the keyboard
          const masok = await page.locator('.vf-cimke').evaluateAll(
            (els, m) =>
              els
                .filter((el) => el.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') !== m)
                .map((el) => ({ o: getComputedStyle(el).opacity, pe: getComputedStyle(el).pointerEvents, be: el.getAttribute('data-cimke') })),
            id,
          )
          expect(masok.length).toBe(MEGALLOK.length - 2)
          for (const st of masok) expect(st).toEqual({ o: '0', pe: 'none', be: null })
        })
      }
      // the opening has no label: none is pinned, the line is hidden and the world has the whole screen again
      await ugrikOda(page, 'nyitas')
      await expect(page.locator('[data-cimke]')).toHaveCount(0)
      await expect(page.locator('svg.vf-vezeto')).toBeHidden()
      await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().keret ?? null), { timeout: 30_000 }).toBeNull()
    })
  }
})

test('a page link to the works goes to the Bizonyíték stop, where the works station\'s wall stands', async ({ page }) => {
  await vilagNyit(page)
  // a link of the page to the plain page's works section goes to the Bizonyíték stop in world mode, not away from the page
  await page.evaluate(() => {
    const a = document.createElement('a')
    a.href = '#munkak'
    a.id = 'proba-munkak'
    a.textContent = 'Munkák'
    a.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9'
    document.body.append(a)
  })
  await page.locator('#proba-munkak').click()
  await helyen(page, 'bizonyitek')
  expect(new URL(page.url()).pathname).toBe('/')
  expect(await fazis(page), 'still in world mode').toBe('nyitva')
})

test('world mode has no horizontal overflow at 320, 768, 1024 and 1280 px', async ({ page }) => {
  const meretek = [
    { width: 320, height: 568 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1280, height: 720 },
  ]
  test.setTimeout(meretek.length * 240_000) // a world load per width
  for (const meret of meretek) {
    await test.step(`${meret.width} px`, async () => {
      await page.setViewportSize(meret)
      await page.goto('about:blank')
      await vilagNyit(page)
      await animaciokVege(page)
      const m = await page.evaluate(() => ({ gorgetes: document.documentElement.scrollWidth, szelesseg: document.documentElement.clientWidth }))
      expect(m.gorgetes, `no horizontal scroll at ${meret.width} px`).toBeLessThanOrEqual(m.szelesseg)
    })
  }
})

test('in world mode a hash change to a plain-only fragment leaves the world and focuses the section', async ({ page }) => {
  test.setTimeout(2 * 240_000) // two world loads
  for (const horgony of ['munkak', 'munkaim']) {
    await test.step(`#${horgony}`, async () => {
      await page.goto('about:blank')
      await vilagNyit(page)
      await page.evaluate((h) => {
        location.hash = `#${h}`
      }, horgony)
      await simaVege(page)
      await igazitva(page, '#munkak')
      await expect
        .poll(() => page.evaluate(() => document.activeElement?.id ?? null), { timeout: 30_000, message: 'the focus is on #munkak' })
        .toBe('munkak')
      expect(await taroltNezet(page), 'a fragment does not store the choice').toBeNull()
      await expect(vissza(page)).toHaveCount(1)
      await expect(vissza(page), 'no back key after a fragment').toBeHidden()
    })
  }
})

test('a fragment inside a plain-only section at load (#h-munkak, #h-retegek) gives the plain page', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const horgony of ['h-munkak', 'h-retegek']) {
    // A page load each time: from one fragment of / to another, goto would only move within the same document.
    await page.goto('about:blank')
    kerelmek.length = 0
    await page.goto(`/#${horgony}`)
    await test.step(`#${horgony}`, () => simaOldal(page, kerelmek))
  }
})

test('on a phone the opening panel and its scroll hint fit the first screen', async ({ page }) => {
  test.setTimeout(2 * 240_000) // two world loads
  for (const meret of [
    { width: 360, height: 740 },
    { width: 360, height: 800 },
  ]) {
    await test.step(`${meret.width}x${meret.height}`, async () => {
      await page.setViewportSize(meret)
      await page.goto('about:blank')
      await vilagNyit(page)
      await animaciokVege(page)
      const gorgess = page.locator('#nyitas .vf-gorgess')
      await expect(gorgess).toBeVisible()
      const m = await page.evaluate(() => {
        const panel = document.querySelector('#nyitas > .in')!.getBoundingClientRect()
        const sor = document.querySelector('#nyitas .vf-gorgess')!.getBoundingClientRect()
        const sav = document.querySelector('[data-vilag-sav]')?.getBoundingClientRect()
        return { y: window.scrollY, h: window.innerHeight, barBottom: sav ? sav.bottom : null, panelTeteje: panel.top, panelAlja: panel.bottom, sorTeteje: sor.top, sorAlja: sor.bottom }
      })
      expect(m.y, 'at the top of the page').toBe(0)
      expect(m.barBottom, `the control bar is present: ${JSON.stringify(m)}`).not.toBeNull()
      // Half a pixel of slack for fractional layout.
      expect(m.panelTeteje, `the opening panel starts below the control bar: ${JSON.stringify(m)}`).toBeGreaterThanOrEqual(m.barBottom! - 0.5)
      expect(m.panelAlja, `the opening panel ends inside the first screen: ${JSON.stringify(m)}`).toBeLessThanOrEqual(m.h + 0.5)
      expect(m.sorTeteje, 'the scroll hint starts inside the first screen').toBeGreaterThanOrEqual(-0.5)
      expect(m.sorAlja, `the scroll hint ends inside the first screen: ${JSON.stringify(m)}`).toBeLessThanOrEqual(m.h + 0.5)
    })
  }
})

test('after a fall back the Rétegek script is in the page exactly once', async ({ page }) => {
  const retegek = page.locator('script[src*="retegek-futtat"]')
  await test.step('a world file that does not load', async () => {
    await page.route('**/vilag/**', (r) => r.abort())
    await szoftveresEngedely(page)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await simaVege(page)
    await page.waitForLoadState('networkidle')
    await expect(retegek).toHaveCount(1)
    await page.unroute('**/vilag/**')
  })
  await test.step('the Sima nézet key', async () => {
    await page.goto('about:blank')
    await vilagNyit(page)
    await page.locator('button[data-vilag-sima]').click()
    await simaVege(page)
    await page.waitForLoadState('networkidle')
    await expect(retegek).toHaveCount(1)
  })
})

test('a fragment of a world stop at load starts the world at that stop', async ({ page }) => {
  test.setTimeout(2 * 240_000) // two world loads
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const id of ['kapcsolat'] as const) {
    await test.step(`#${id}`, async () => {
      // A page load each time: from one fragment of / to another, goto would only move within the same document.
      await page.goto('about:blank')
      await page.goto(`/#${id}`)
      await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
      await expect.poll(() => fazis(page), { timeout: 120_000 }).toBe('nyitva')
      await helyen(page, id)
      await megallt(page, id)
      await megalloLatszik(page, id)
    })
  }
})

// Fix round 3 (stage 1): a plain-only fragment while the controller chunk loads still gives the plain page; plain-view fallbacks align the target section
// after late layout; world-stop fragments move the route in world mode; a failed world does not strand focus on body; the skip link stays the first Tab stop.

/** Waits for the plain page's late layout (jel-kesz, rt-kesz and two frames), then checks that the element is aligned to its scroll offset within 2 px. */
async function igazitva(page: Page, selector: string): Promise<void> {
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  await expect(html(page)).toHaveClass(osztaly('rt-kesz'), { timeout: 30_000 })
  await ketKepkocka(page)
  const m = await page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel)
    if (!el) return null
    const teteje = el.getBoundingClientRect().top
    const vart =
      (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) +
      (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)
    return { teteje, vart, elteres: Math.abs(teteje - vart) }
  }, selector)
  expect(m, `${selector} is in the page`).not.toBeNull()
  expect(m!.elteres, `${selector} aligned to its scroll offset: ${JSON.stringify(m)}`).toBeLessThanOrEqual(2)
}

test('a plain-only fragment that arrives while the controller chunk is still loading gives the plain page', async ({ page }) => {
  let kert!: () => void
  const kerte = new Promise<void>((kesz) => {
    kert = kesz
  })
  let enged!: () => void
  const engedve = new Promise<void>((kesz) => {
    enged = kesz
  })
  await page.route('**/vilag-fooldal-futtat-*.js', async (route) => {
    kert()
    await engedve
    await route.continue()
  })
  await szoftveresEngedely(page)
  await page.addInitScript(() => {
    const w = window as unknown as { __vilagOsztaly: string[] }
    w.__vilagOsztaly = []
    new MutationObserver((rs) => {
      for (const r of rs) {
        if (r.target === document.documentElement && document.documentElement.classList.contains('vilag-fooldal')) {
          w.__vilagOsztaly.push(document.documentElement.className)
        }
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const navigacio = page.goto('/')
  await kerte
  await page.evaluate(() => {
    location.hash = '#munkak'
  })
  enged()
  await navigacio
  await simaVege(page)
  expect(await page.evaluate(() => (window as unknown as { __vilagOsztaly: string[] }).__vilagOsztaly), 'html.vilag-fooldal never set').toEqual([])
  await igazitva(page, '#munkak')
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id ?? null), { timeout: 30_000, message: 'the focus is on #munkak' })
    .toBe('munkak')
  expect(await taroltNezet(page), 'a fragment does not store the choice').toBeNull()
  await expect(vissza(page)).toHaveCount(1)
  await expect(vissza(page), 'no back key after a fragment').toBeHidden()
})

test('at kapcsolat the Sima nézet key aligns and focuses that section', async ({ page }) => {
  test.setTimeout(2 * 240_000) // two world loads
  for (const id of ['kapcsolat'] as const) {
    await test.step(id, async () => {
      await page.goto('about:blank')
      await vilagNyit(page)
      await ugrikOda(page, id)
      await megallt(page, id)
      // Stage 1's key is not sticky; Playwright's auto-scroll would move the page to the first stop before the click.
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('button[data-vilag-sima]')!.click())
      await simaVege(page)
      await igazitva(page, `#${id}`)
      await expect
        .poll(() => page.evaluate(() => document.activeElement?.id ?? null), { timeout: 30_000, message: `the focus is on #${id}` })
        .toBe(id)
      expect(await taroltNezet(page), 'the visitor\'s choice is stored for the visit').toBe('sima')
      await page.evaluate((k) => sessionStorage.removeItem(k), NEZET_KULCS)
    })
  }
})

test('in world mode a hash change to a world stop moves the route to that stop', async ({ page }) => {
  await vilagNyit(page)
  for (const id of ['kapcsolat'] as const) {
    await test.step(`#${id}`, async () => {
      await page.evaluate((h) => {
        location.hash = `#${h}`
      }, id)
      await helyen(page, id)
      await megallt(page, id)
      const cel = MEGALLO_P[id]
      await expect
        .poll(
          async () => {
            const p = await page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().p ?? null)
            return p !== null && Math.abs(p - cel) <= 0.001 ? 'pontos' : String(p)
          },
          { timeout: 30_000, message: `the stop ${id} settles at p ${cel}` },
        )
        .toBe('pontos')
    })
  }
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'))
  expect(await fazis(page), 'still in world mode').toBe('nyitva')
})

test('when the theme key is focused and the world fails the focus moves to the page content', async ({ page }) => {
  await vilagNyit(page)
  const kulcs = page.locator('[data-vilag-sav] [data-vsav="tema"]')
  await kulcs.focus()
  await expect(kulcs).toBeFocused()
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('.vilag canvas.vilag-vaszon')!.getContext('webgl2')!
    gl.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await simaVege(page)
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const el = document.activeElement
          if (!el || el === document.body) return 'body'
          if (el.id === 'tartalom' || el.tagName === 'SECTION') return 'tartalom'
          return `${el.tagName.toLowerCase()}#${el.id}`
        }),
      { timeout: 30_000, message: 'the focus is on #tartalom or a section, not on body' },
    )
    .toBe('tartalom')
})

test('when the stored choice keeps the world out the skip link is the first Tab stop before the back key', async ({ page }) => {
  await page.addInitScript((k) => {
    try {
      sessionStorage.setItem(k, 'sima')
    } catch {
      /* blocked storage */
    }
  }, NEZET_KULCS)
  await szoftveresEngedely(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(html(page)).toHaveClass(osztaly('jel-kesz'), { timeout: 30_000 })
  await expect(vissza(page)).toBeVisible()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.activeElement?.matches('a.ugras') ?? false), 'the skip link is the first Tab stop').toBe(true)
  expect(
    await page.evaluate(() => {
      const fejlec = document.querySelector('header.fejlec')
      const gomb = document.querySelector('button[data-vilag-vissza]')
      return Boolean(fejlec && gomb && (fejlec.compareDocumentPosition(gomb) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
    }),
    'the back key comes after the header in document order',
  ).toBe(true)
})

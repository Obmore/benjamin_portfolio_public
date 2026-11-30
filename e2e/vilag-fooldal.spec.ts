import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Proba, Vilag } from '../src/vilag/tipusok'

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

const MEGALLOK = ['nyitas', 'gepadat', 'honlap', 'evek', 'palyazat', 'partnerek', 'kapcsolat'] as const
type MegalloId = (typeof MEGALLOK)[number]
/** Where on the world's route each stop puts the camera (src/site/vilag-fooldal/utvonal.ts MEGALLO_P). */
const MEGALLO_P: Readonly<Record<MegalloId, number>> = { nyitas: 0, gepadat: 0.15, honlap: 0.39, evek: 0.56, palyazat: 0.76, partnerek: 0.8, kapcsolat: 1 }
/** The four world chapters: their panels exist only in world mode. */
const FEJEZETEK = ['gepadat', 'honlap', 'evek', 'palyazat'] as const
const SIMA_FELIRAT = 'Sima nézet'

/** The world home page's controller as the page exposes it under the CI hook (src/site/vilag-fooldal/vilag-fooldal.ts). */
interface VilagFooldal {
  megallok(): readonly { id: MegalloId; cim: string }[]
  aktualis(): MegalloId
  ugrik(id: MegalloId): void
  simaNezet(): void
  szunet(be: boolean): void
  szunetel(): boolean
  hang(be: boolean): Promise<boolean>
  hangBe(): boolean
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
function vilagKerelmek(page: Page): string[] {
  const kerelmek: string[] = []
  page.on('request', (r) => {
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
  await page.waitForLoadState('networkidle')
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
    FEJEZETEK.map((id) => ({ id, tag: 'SECTION', megallo: id, h2: `h-vilag-${id}`, cimke: `h-vilag-${id}`, vilagCsak: true })),
  )
  expect(jel.megallok, 'the seven stops in document order').toEqual([...MEGALLOK])
  expect(jel.cimek, 'every stop has a title').toBe(true)
  expect(jel.sima).toEqual([{ szoveg: SIMA_FELIRAT, vilagCsak: true }])
})

test('without the CI hook the gate refuses the software renderer and the page is the plain page', async ({ page }) => {
  const kerelmek = vilagKerelmek(page)
  // The renderer reads as SwiftShader even on a host with a GPU (as the entry-button spec did), so the refusal does not depend on the host.
  await page.addInitScript(() => {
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
  await page.locator('.hdr a[href="#munkak"]').click()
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

test('the theme key works in world mode and turns the theme once after the fall back', async ({ page }) => {
  await vilagNyit(page)
  const kulcs = page.locator('.hdr .tkey')
  const tema = () => html(page).getAttribute('data-tema')
  await expect(kulcs).toBeVisible()
  await expect(kulcs).toBeEnabled()
  const elso = await tema()
  await kulcs.click()
  await expect.poll(tema, { message: 'the key turns the theme in world mode' }).not.toBe(elso)
  await kulcs.click()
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
  await kulcs.click()
  // Settled: the new theme on <html>, the key says so, and the section-by-section turn has ended.
  await expect
    .poll(
      () =>
        page.evaluate(() => ({
          tema: document.documentElement.getAttribute('data-tema'),
          kulcs: document.querySelector('.hdr .tkey')?.getAttribute('aria-checked') ?? null,
          hullam: document.querySelectorAll('.tclone').length,
        })),
      { timeout: 10_000 },
    )
    .toEqual({ tema: cel, kulcs: String(cel === 'sotet'), hullam: 0 })
  expect(await page.evaluate(() => (window as unknown as { __temaValtas: string[] }).__temaValtas), 'one click, one change').toEqual([cel])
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
        const elemek = Array.from(document.querySelectorAll<HTMLElement>('.vf-panel, #nyitas > .in, #partnerek > .in, #kapcsolat > .in'))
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
      expect(m.db, 'four panels and three sections').toBe(FEJEZETEK.length + 3)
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

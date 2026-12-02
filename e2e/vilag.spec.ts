import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { KALAND as KALAND_ALAP } from '../src/content/kaland'
import { GEPADAT_MAX, GEPADAT_MIN, MINTAK } from '../src/content/mintak'
import { IDOVONAL } from '../src/content/tapasztalat'
import { ALLOMAS_MUNKAK } from '../src/content/munkak'
import { PALYAZAT } from '../src/content/palyazat'
import { evekAdat } from '../src/vilag/evek'
import { GAZDAG_HATASOK, RETEGEK } from '../src/vilag/hatasok'
import { ATMENET_KOZEP, ELSO_SZAKASZ, FEJEZETEK, SZAKASZOK, jelenetPl, type FejezetId } from '../src/vilag/idovonal'
import { JELFUTAS_VEGE } from '../src/vilag/jelfutas'
import { palya } from '../src/vilag/palya'
import { palyazatAdat } from '../src/vilag/palyazat'
import { LEPESEK } from '../src/vilag/toltes'
import { toltesIndex } from '../src/vilag/toltoszal'
import { ALAP_HATASOK } from '../src/vilag/utofeldolgozas'
import { token } from './support/tema'
import type { Allapot, Beallitas, BezarOk, NezetId, Vilag } from '../src/vilag/tipusok'
// the Pályázat chapter left KALAND for src/content/palyazat.ts, the build switch; the tests below read it as KALAND.palyazat as before
const KALAND = { ...KALAND_ALAP, palyazat: PALYAZAT }
/** A chapter's rest position (its route key), by id. */
const nyug = (id: FejezetId): number => FEJEZETEK.find((f) => f.id === id)!.nyugalom
/** The route position where scene `jelenet` has its own progress `pl`. */
const jelenetHely = (jelenet: string, pl: number): number => {
  const sz = SZAKASZOK.find((x) => x.jelenet === jelenet)!
  return sz.tol + pl * (sz.ig - sz.tol)
}
/** The formation chapters' keys: the route lane names each by its caption's title. */
const KEPZES_NEVEK = { munkak: KALAND.munkak.cim, evek: KALAND.evek.cim, palyazat: KALAND.palyazat.cim, kapcsolat: KALAND.kapcsolat.cim } as const

// The adventure world's engine (src/vilag/, built into dist/vilag/vilag-<hash>.js; thread V2). The home page links the bundle through its world mode (e2e/vilag-fooldal.spec.ts); this spec drives the engine directly: it imports the built
// file into a real built page (/aszf/ stands in for the page the world will cover) and drives it through its public face (`keszit`, `Vilag`).
//
// Chromium only, on the software renderer Playwright's Chromium falls back to (SwiftShader; Playwright itself passes --enable-unsafe-swiftshader): the world's own gate refuses a software renderer, so the specs admit it
// through the CI hook (`proba.szoftveres`) and say so. What a software frame
// can show: that the world builds, counts its stages, draws something, answers every control and closes cleanly. What it cannot: how fast or how good it looks on a GPU (frame times here are void),
// a phone, Safari or a screen reader. Those are the open points of the thread, not things this file claims.
// The world draws a night picture whatever the theme; a light theme prints it as ink on the paper (the ink-mode tests at the end of this file switch to light). The picture tests above look at the night: the page is dark.
test.use({ viewport: { width: 800, height: 500 }, colorScheme: 'dark' })
// A software frame of the full engine (floor, mirror, 150,000 particles, the post stack) is slow on the CI runners: the heaviest tests took 60 to 90 s there against 3 to 13 s on a developer machine, so the
// limits are generous. A timeout here is never a claim about speed (frame times in this file are void); a hung world still fails, only later.
test.describe.configure({ timeout: 240_000 })

const OLDAL = '/aszf/'
const NYITO = '.mklink'

declare global {
  interface Window {
    __v: Vilag
    __bezarva: BezarOk[]
  }
}

function vilagUrl(): string {
  const fajlok = fs.readdirSync('dist/vilag').filter((f) => /^vilag-[\w-]+\.js$/.test(f))
  expect(fajlok, 'exactly one world file in dist/vilag').toHaveLength(1)
  return `/vilag/${fajlok[0]}`
}

interface Inditas {
  /** The CI hook; left out, the world runs under the visitor's own gate (and refuses this software renderer). */
  proba?: Beallitas['proba']
  diagnosztika?: boolean
  /** Reduced motion: the still world. */
  nyugodt?: boolean
}

/** Opens the built page and makes (does not open) the world over it. */
async function keszit(page: Page, o: Inditas = {}): Promise<void> {
  await page.emulateMedia({ reducedMotion: o.nyugodt ? 'reduce' : 'no-preference' })
  await page.goto(OLDAL)
  await page.evaluate(
    async ({ url, beallitas, nyito }) => {
      const m = (await import(url)) as { keszit: (b: Beallitas) => Vilag }
      window.__bezarva = []
      window.__v = m.keszit({
        ...beallitas,
        lap: document.getElementById('top'),
        nyito: document.querySelector<HTMLElement>(nyito),
        bezarva: (ok) => window.__bezarva.push(ok),
      })
    },
    { url: vilagUrl(), beallitas: { proba: o.proba, diagnosztika: o.diagnosztika }, nyito: NYITO },
  )
}

const SZOFTVERES = { szoftveres: true } as const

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
const allapot = (page: Page): Promise<Allapot> => page.evaluate(() => window.__v.allapot())
const kepkockak = async (page: Page): Promise<number> => (await allapot(page)).kepkockak

/** Makes the world and opens it; resolves once it shows and has drawn. */
async function nyit(page: Page, o: Inditas = { proba: SZOFTVERES }): Promise<void> {
  await keszit(page, o)
  await page.evaluate(() => window.__v.megnyit())
  await expect.poll(() => kepkockak(page), { timeout: 60_000 }).toBeGreaterThan(0)
}

/** Waits until the world has drawn more frames than `elozo` (a still world draws on demand). */
const ujKocka = async (page: Page, elozo: number): Promise<void> => {
  await expect.poll(() => kepkockak(page), { timeout: 60_000 }).toBeGreaterThan(elozo)
}

/** Hides everything but the canvas (so a screenshot of it is the picture alone) until called again with `be` false. */
async function csakVaszon(page: Page, be = true): Promise<void> {
  await page.evaluate(() => {
    if (document.getElementById('csak-vaszon')) return
    const st = document.createElement('style')
    st.id = 'csak-vaszon'
    st.textContent = 'html.csak-vaszon .vilag > :not(.vilag-vaszon) { visibility: hidden !important }'
    document.head.append(st)
  })
  await page.evaluate((b) => document.documentElement.classList.toggle('csak-vaszon', b), be)
}

interface Kep {
  png: Buffer
  /** The share of pixels clearly lit (a channel above 96 of 255), of clearly dark ones (all below 24), and how many 4-bit colours occur. */
  fenyes: number
  sotet: number
  szinek: number
  /** The mean colour (0-255) of the 6 x 6 pixels in the top left corner: the ground, or the paper in a light theme. */
  sarok: [number, number, number]
  /** The mean luminance (0-1, sRGB bytes) of the middle fifth of the picture. */
  kozep: number
}

async function vaszonKep(page: Page): Promise<Kep> {
  const png = await page.locator('.vilag-vaszon').screenshot()
  const jel = await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const kep = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const c = document.createElement('canvas')
    c.width = kep.width
    c.height = kep.height
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.drawImage(kep, 0, 0)
    const d = x.getImageData(0, 0, c.width, c.height).data
    const szinek = new Set<number>()
    let fenyes = 0
    let sotet = 0
    for (let i = 0; i < d.length; i += 4) {
      const m = Math.max(d[i], d[i + 1], d[i + 2])
      if (m > 96) fenyes++
      if (m < 40) sotet++ // dark: the Cianotípia night-blue ground (--papir #07111F, brightest channel 31) and anything darker
      szinek.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4))
    }
    const n = d.length / 4
    const sarok: [number, number, number] = [0, 0, 0]
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) for (let k = 0; k < 3; k++) sarok[k] += d[(y * c.width + x) * 4 + k] / 36
    let kozep = 0
    let kn = 0
    for (let y = Math.floor(c.height * 0.4); y < Math.floor(c.height * 0.6); y++) {
      for (let x = Math.floor(c.width * 0.4); x < Math.floor(c.width * 0.6); x++, kn++) kozep += (0.2126 * d[(y * c.width + x) * 4] + 0.7152 * d[(y * c.width + x) * 4 + 1] + 0.0722 * d[(y * c.width + x) * 4 + 2]) / 255
    }
    return { fenyes: fenyes / n, sotet: sotet / n, szinek: szinek.size, sarok, kozep: kozep / kn }
  }, png.toString('base64'))
  return { png, ...jel }
}

/**
 * The largest difference in any colour channel of any pixel between two PNGs of the same size (0 when they are identical; 1 is the dither of a gradient, not a change in the picture). `kivetel`: the number of
 * the worst pixels to ignore (the edge of the slider's thumb antialiases differently between two screenshots of the same page, in a pixel or two: it is not the picture).
 */
async function legnagyobbElteres(page: Page, a: Buffer, b: Buffer, kivetel = 0): Promise<number> {
  return page.evaluate(
    async ([x, y, k]) => {
      const olvas = async (b64: string): Promise<Uint8ClampedArray> => {
        const kep = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }))
        const c = document.createElement('canvas')
        c.width = kep.width
        c.height = kep.height
        const g = c.getContext('2d', { willReadFrequently: true })!
        g.drawImage(kep, 0, 0)
        return g.getImageData(0, 0, c.width, c.height).data
      }
      const [p, q] = [await olvas(x), await olvas(y)]
      if (p.length !== q.length) return 255
      let m = 0
      const nagyok: number[] = []
      for (let i = 0; i < p.length; i++) {
        const d = Math.abs(p[i] - q[i])
        if (d > m) m = d
        if (d > 1) nagyok.push(d)
      }
      if (nagyok.length <= k) return Math.min(m, 1)
      nagyok.sort((u, v) => v - u)
      return nagyok[k]
    },
    [a.toString('base64'), b.toString('base64'), kivetel] as const,
  )
}

const olvasat = (page: Page) => page.locator('.vilag-olvasat')
const csuszka = (page: Page) => page.locator('.vilag input[type="range"]')
const dialog = (page: Page) => page.getByRole('dialog', { name: KALAND.vezerlok.nev })

test('the world is one lazy file: making it adds no page element, no GL context and no second request', async ({ page }) => {
  const kerelmek: string[] = []
  page.on('request', (r) => kerelmek.push(new URL(r.url()).pathname))
  await glFigyel(page)
  await keszit(page, { proba: SZOFTVERES })
  expect(kerelmek.filter((u) => u.startsWith('/vilag/'))).toEqual([vilagUrl()])
  expect(await page.locator('.vilag').count(), 'the world adds nothing to the page until it is prepared or opened').toBe(0)
  expect(await glKerelmek(page), 'no GL context before the world is prepared').toEqual([])
  const a = await allapot(page)
  expect(a.fazis).toBe('uj')
  expect(a.lepesek).toMatchObject({ kesz: 1, osszes: LEPESEK.length })
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
})

test('opening a made world counts its real stages, then shows it as a dialog with the text twin', async ({ page }) => {
  await keszit(page, { proba: SZOFTVERES })
  await page.evaluate(() => {
    const w = window as unknown as { __sorrend: number[] }
    w.__sorrend = []
    new MutationObserver((rs) => {
      for (const r of rs) w.__sorrend.push(Number(r.oldValue))
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['aria-valuenow'], attributeOldValue: true })
  })
  await page.evaluate(() => window.__v.megnyit())
  const toltes = page.locator('.vilag-toltes')
  await expect(toltes).toBeHidden() // the fade has ended
  const sorrend = await page.evaluate(() => (window as unknown as { __sorrend: number[] }).__sorrend)
  const vegso = Number(await toltes.getAttribute('aria-valuenow'))
  const lista = [...sorrend, vegso].filter((n) => n > 0)
  expect(vegso, 'the counter ends at every declared stage').toBe(LEPESEK.length)
  expect(await toltes.getAttribute('aria-valuemax')).toBe(String(LEPESEK.length))
  expect(new Set(lista).size, 'the counter moved through several of the stages').toBeGreaterThanOrEqual(3)
  lista.forEach((n, i) => {
    if (i > 0) {
      expect(n - lista[i - 1], `step ${i} of the counter never goes back`).toBeGreaterThanOrEqual(0)
      expect(n - lista[i - 1], `step ${i} of the counter is one stage`).toBeLessThanOrEqual(1)
    }
  })
  const a = await allapot(page)
  expect(a).toMatchObject({ fazis: 'nyitva', nyitott: true, hiba: null })
  expect(a.lepesek.kesz).toBe(a.lepesek.osszes)
  expect(a.renderer).not.toBe('-')
  expect(a.vaszon.w * a.vaszon.h).toBeGreaterThan(0)

  // the dialog is the only live thing: the page under it is inert, and the focus is inside it
  await expect(dialog(page)).toBeVisible()
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(true)
  await expect(csuszka(page)).toBeFocused()
  await expect(page.locator('html')).toHaveClass(/vilag-nyitva/)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'the page behind cannot scroll').toBe('hidden')

  // the twin: the same chapters as text, in the accessibility tree while out of sight, a plain panel once something in it has the focus
  const iker = page.locator('.vilag-iker')
  await expect(iker).toContainText(KALAND.gepadat.ikerOsszegzes)
  await expect(iker).toContainText(KALAND.honlap.mondat)
  await expect(iker).toContainText('48,5')
  await expect(iker).toContainText('54,2')
  expect([GEPADAT_MIN, GEPADAT_MAX], 'the twin quotes the series; if the data changed, update the two literals above').toEqual([48.5, 54.2])
  await expect(dialog(page).getByRole('heading', { name: KALAND.gepadat.cim, exact: true })).toHaveCount(1)
  await expect(dialog(page).getByRole('heading', { name: KALAND.honlap.cim })).toHaveCount(1)
  await expect(dialog(page).getByRole('link', { name: KALAND.kapcsolat.felirat, exact: true })).toHaveAttribute('href', KALAND.kapcsolat.href)
  // the works' own links share Gépadat's wording; Gépadat's comes first in route order
  await expect(iker.getByRole('link', { name: KALAND.gepadat.link.felirat }).first()).toHaveAttribute('href', KALAND.gepadat.link.href)
  await iker.getByRole('link').first().focus()
  const doboz = await iker.boundingBox()
  expect(doboz?.width, 'the twin is a visible panel while it holds the focus').toBeGreaterThan(300)
})

test('a prepared world waits unseen and opens at once: no loader, no inert page, no focus taken until it is opened', async ({ page }) => {
  await keszit(page, { proba: SZOFTVERES })
  await page.evaluate(() => window.__v.elokeszit())
  const a = await allapot(page)
  expect(a).toMatchObject({ fazis: 'kesz', nyitott: false, hiba: null })
  expect(a.lepesek.kesz).toBe(a.lepesek.osszes)
  await expect(page.locator('.vilag')).toBeHidden()
  await expect(page.locator('html')).not.toHaveClass(/vilag-nyitva/)
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  expect(a.kepkockak, 'no frame loop runs while it waits').toBe(0)

  // opening it must not flash the loader: its `hidden` attribute is never touched
  const { gyokerFokusz, ...toltesValtozas } = await page.evaluate(async () => {
    const root = document.querySelector('.vilag')!
    const toltes = document.querySelector('.vilag-toltes')!
    let n = 0
    let gyokerFokusz = 0
    root.addEventListener('focusin', (e) => {
      if (e.target === root) gyokerFokusz++
    })
    new MutationObserver((rs) => (n += rs.length)).observe(toltes, { attributes: true, attributeFilter: ['hidden'] })
    await window.__v.megnyit()
    await new Promise((r) => setTimeout(r, 200))
    return { n, rejtett: (toltes as HTMLElement).hidden, gyokerFokusz }
  })
  expect(toltesValtozas).toEqual({ n: 0, rejtett: true })
  expect(gyokerFokusz).toBe(0)
  await expect(dialog(page)).toBeVisible()
  await expect(csuszka(page)).toBeFocused()
  await expect.poll(() => kepkockak(page), { timeout: 60_000 }).toBeGreaterThan(0)
})

test('a world closed while it prepares finishes unseen and later opens at once', async ({ page }) => {
  await keszit(page, { proba: SZOFTVERES })
  const toltes = await page.evaluate(() => {
    void window.__v.megnyit()
    const el = document.querySelector<HTMLElement>('.vilag-toltes')!
    const nyitaskorRejtett = el.hidden
    window.__v.bezar()
    return { nyitaskorRejtett, rejtett: el.hidden, vege: el.hasAttribute('data-vege') }
  })
  expect(toltes).toEqual({ nyitaskorRejtett: false, rejtett: true, vege: false })
  await expect.poll(async () => {
    const a = await allapot(page)
    return a.lepesek.kesz === a.lepesek.osszes
  }, { timeout: 60_000 }).toBe(true)
  expect(await allapot(page)).toMatchObject({ fazis: 'kesz', nyitott: false, hiba: null })
  await expect.poll(() => page.evaluate(() => document.querySelector<HTMLElement>('.vilag-toltes')!.hidden)).toBe(true)

  const toltesValtozas = await page.evaluate(async () => {
    const toltes = document.querySelector('.vilag-toltes')!
    let n = 0
    new MutationObserver((rs) => (n += rs.length)).observe(toltes, { attributes: true, attributeFilter: ['hidden'] })
    await window.__v.megnyit()
    await new Promise((r) => setTimeout(r, 200))
    return { n, rejtett: (toltes as HTMLElement).hidden }
  })
  expect(toltesValtozas).toEqual({ n: 0, rejtett: true })
  await expect(dialog(page)).toBeVisible()
  await expect(csuszka(page)).toBeFocused()
  // these two checks show the reopened world runs (they are not the regression check)
  expect(await allapot(page)).toMatchObject({ fazis: 'nyitva', nyitott: true })
  await expect.poll(() => kepkockak(page), { timeout: 60_000 }).toBeGreaterThan(0)
})

test('a world closed while its loader fades out hides the loader at once and reopens clean', async ({ page }) => {
  await keszit(page, { proba: SZOFTVERES })
  const bezarFadeKozben = await page.evaluate(
    () =>
      new Promise<{ rejtett: boolean; vege: boolean }>((resolve, reject) => {
        const idozito = setTimeout(() => {
          obs.disconnect()
          reject(new Error('loader fade did not start within 90 s'))
        }, 90_000)
        const obs = new MutationObserver(() => {
          const el = document.querySelector<HTMLElement>('.vilag-toltes')
          if (el && el.hasAttribute('data-vege') && !el.hidden) {
            clearTimeout(idozito)
            obs.disconnect()
            window.__v.bezar()
            resolve({ rejtett: el.hidden, vege: el.hasAttribute('data-vege') })
          }
        })
        obs.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-vege'] })
        void window.__v.megnyit()
      }),
  )
  expect(bezarFadeKozben).toEqual({ rejtett: true, vege: false })

  const toltesValtozas = await page.evaluate(async () => {
    const toltes = document.querySelector<HTMLElement>('.vilag-toltes')!
    let n = 0
    new MutationObserver((rs) => (n += rs.length)).observe(toltes, { attributes: true, attributeFilter: ['hidden', 'data-vege'] })
    await window.__v.megnyit()
    await new Promise((r) => setTimeout(r, 700))
    return { n, rejtett: toltes.hidden }
  })
  expect(toltesValtozas).toEqual({ n: 0, rejtett: true })
  await expect(dialog(page)).toBeVisible()
  await expect(csuszka(page)).toBeFocused()
  expect(await allapot(page)).toMatchObject({ fazis: 'nyitva', nyitott: true })
})

test('the focus stays on the dialog when it is opened unprepared', async ({ page }) => {
  await keszit(page, { proba: SZOFTVERES })
  await page.evaluate(() => {
    const w = window as unknown as { __nyitas?: { toltes: boolean; bent: boolean } }
    const obs = new MutationObserver((rs) => {
      for (const r of rs) {
        const root = r.target
        if (root instanceof HTMLElement && root.classList.contains('vilag') && root.hasAttribute('data-nyitva')) {
          const toltes = root.querySelector<HTMLElement>('.vilag-toltes')
          w.__nyitas = {
            toltes: Boolean(toltes && !toltes.hidden),
            bent: root.contains(document.activeElement),
          }
          obs.disconnect()
          return
        }
      }
    })
    obs.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-nyitva'] })
    void window.__v.megnyit()
  })
  await expect.poll(() => page.evaluate(() => (window as unknown as { __nyitas?: { toltes: boolean; bent: boolean } }).__nyitas)).toEqual({
    toltes: true,
    bent: true,
  })
  await expect.poll(() => kepkockak(page), { timeout: 60_000 }).toBeGreaterThan(0)
  await page.evaluate(() => window.__v.bezar())
})

test('the picture is drawn, differs along the route and keeps its colours to the world', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await csakVaszon(page)
  const kepek: Kep[] = []
  for (const p of [0, 0.2, FEJEZETEK[1].nyugalom]) {
    const elozo = await kepkockak(page)
    await page.evaluate((x) => window.__v.allit(x, true), p)
    await ujKocka(page, elozo)
    kepek.push(await vaszonKep(page))
    expect((await allapot(page)).p).toBeCloseTo(p, 5)
  }
  for (const k of kepek) {
    expect(k.fenyes, 'particles are lit').toBeGreaterThan(0.0005)
    expect(k.sotet, 'the ground is dark (the dark token set; the glow, the floor and the mirror light part of it)').toBeGreaterThan(0.15)
    expect(k.szinek, 'more than a flat fill').toBeGreaterThan(8)
  }
  expect(Buffer.compare(kepek[0].png, kepek[1].png)).not.toBe(0)
  expect(Buffer.compare(kepek[1].png, kepek[2].png)).not.toBe(0)
  expect((await allapot(page)).fejezet).toBe('honlap')
})

test('every control sets the same depth: slider, route lane, keys and wheel; the readout names the true sample', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  const gyorsMeret = await page.locator('.vilag').evaluate((e) => ({ w: e.clientWidth, h: e.clientHeight }))
  const ut = palya(MINTAK.gepadat.ertekek, MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor)
  const p = async () => (await allapot(page)).p

  // the slider (the first scene's own progress is the first ELSO_SZAKASZ of the route)
  for (const x of [0, 100, 300]) {
    await csuszka(page).fill(String(x))
    await expect.poll(p).toBeCloseTo(x / 1000, 5)
    const i = ut.index(x / 1000 / ELSO_SZAKASZ, gyorsMeret.w / gyorsMeret.h)
    await expect(olvasat(page)).toHaveText(KALAND.gepadat.olvasat(i))
    await expect(csuszka(page)).toHaveAttribute('aria-valuetext', KALAND.gepadat.olvasat(i))
  }

  // the route lane: a key per chapter, the current one marked
  const honlap = page.getByRole('button', { name: KALAND.honlap.cim, exact: true })
  const gepadat = page.getByRole('button', { name: KALAND.gepadat.cim, exact: true })
  await honlap.click()
  await expect.poll(p).toBeCloseTo(FEJEZETEK[1].nyugalom, 5)
  await expect(honlap).toHaveAttribute('aria-current', 'step')
  await expect(gepadat).not.toHaveAttribute('aria-current', 'step')
  await expect(olvasat(page)).toHaveText(KALAND.honlap.olvasat)
  expect((await allapot(page)).fejezet).toBe('honlap')
  await gepadat.click()
  await expect.poll(p).toBeCloseTo(FEJEZETEK[0].nyugalom, 5)
  await expect(gepadat).toHaveAttribute('aria-current', 'step')
  // the chapters of the formation scenes have a key each, and the key takes the visitor to where the chapter reads best
  for (const f of FEJEZETEK.slice(2)) {
    const gomb = page.getByRole('button', { name: KEPZES_NEVEK[f.id as keyof typeof KEPZES_NEVEK], exact: true })
    await gomb.click()
    await expect.poll(p, { message: f.id }).toBeCloseTo(f.nyugalom, 5)
    await expect(gomb).toHaveAttribute('aria-current', 'step')
    expect((await allapot(page)).fejezet).toBe(f.id)
    await expect(honlap).not.toHaveAttribute('aria-current', 'step')
  }
  await expect(olvasat(page)).toHaveText(KALAND.kapcsolat.valaszido)
  await gepadat.click()
  await expect.poll(p).toBeCloseTo(FEJEZETEK[0].nyugalom, 5)

  // the keys, after a click on the picture itself (the focus stays inside the world, so the keys still reach it); Home is the opening picture, where the steps start
  await page.mouse.click(400, 250)
  await expect(page.locator('.vilag')).toBeFocused()
  await page.keyboard.press('Home')
  await expect.poll(p).toBeCloseTo(0, 5)
  // the steps are the first scene's own (0.03 and 0.12 of its progress), so on the whole route they are ELSO_SZAKASZ of that
  const kulcsok: [string, number][] = [['ArrowDown', 0.03], ['PageDown', 0.15], [' ', 0.27], ['ArrowUp', 0.24], ['PageUp', 0.12]].map(([k, v]) => [k as string, (v as number) * ELSO_SZAKASZ])
  for (const [gomb, vart] of kulcsok) {
    await page.keyboard.press(gomb)
    await expect.poll(p, { message: `key ${JSON.stringify(gomb)}` }).toBeCloseTo(vart, 5)
  }
  await page.keyboard.press('End')
  await expect.poll(p).toBeCloseTo(1, 5)
  await page.keyboard.press('Home')
  await expect.poll(p).toBeCloseTo(0, 5)

  // the wheel: 500 px of delta is 0.35 of the first scene's progress
  await page.mouse.move(400, 250)
  await page.mouse.wheel(0, 500)
  await expect.poll(p).toBeCloseTo(0.35 * ELSO_SZAKASZ, 5)
  expect(await csuszka(page).inputValue()).toBe(String(Math.round(0.35 * ELSO_SZAKASZ * 1000)))
})

test('Esc, the exit key and a click on the picture all end where they started: focus back, page live, state kept', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  const nyito = page.locator(NYITO)

  // Esc with the focus on the slider
  await page.keyboard.press('Escape')
  await expect(page.locator('.vilag')).not.toHaveAttribute('data-nyitva')
  await expect(nyito).toBeFocused()
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
  await expect(page.locator('html')).not.toHaveClass(/vilag-nyitva/)
  expect(await page.evaluate(() => window.__bezarva)).toEqual(['esc'])

  // opening again is instant: no loader, the same state, and the page is inert again
  await page.evaluate(() => window.__v.allit(0.4, true))
  await page.evaluate(() => window.__v.megnyit())
  await expect(dialog(page)).toBeVisible()
  await expect(page.locator('.vilag-toltes')).toBeHidden()
  expect((await allapot(page)).p).toBeCloseTo(0.4, 5)
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(true)

  // Esc after a click on the picture
  await page.mouse.click(400, 250)
  await page.keyboard.press('Escape')
  await expect(nyito).toBeFocused()
  expect(await page.evaluate(() => window.__bezarva)).toEqual(['esc', 'esc'])

  // the exit key
  await page.evaluate(() => window.__v.megnyit())
  await page.getByRole('button', { name: KALAND.vezerlok.kilepes.nev }).click()
  await expect(nyito).toBeFocused()
  expect(await page.evaluate(() => window.__bezarva)).toEqual(['esc', 'esc', 'kulcs'])
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)

  // an API close of a closed world does nothing, and a destroyed world leaves no trace in the page
  await page.evaluate(() => window.__v.bezar())
  expect(await page.evaluate(() => window.__bezarva.length)).toBe(3)
  await page.evaluate(() => window.__v.megsemmisit())
  expect(await page.locator('.vilag').count()).toBe(0)
  await expect(page.evaluate(() => window.__v.megnyit())).rejects.toThrow()
})

test('reduced motion is a still world; the calm key makes the moving one still, and neither idles or follows the pointer', async ({ page }) => {
  // still by the visitor's setting: one frame on demand, nothing in between, the pointer does not push the particles
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await csakVaszon(page)
  await page.mouse.move(100, 100)
  let n = await kepkockak(page)
  const elso = await vaszonKep(page)
  await page.waitForTimeout(700)
  expect(await kepkockak(page), 'no frame is drawn while nothing happens').toBe(n)
  await page.mouse.move(600, 300, { steps: 5 })
  await ujKocka(page, n)
  n = await kepkockak(page)
  await page.waitForTimeout(400)
  expect(await kepkockak(page)).toBe(n)
  expect(Buffer.compare((await vaszonKep(page)).png, elso.png), 'the pointer changes nothing in a still world').toBe(0)

  // moving: frames keep coming and the picture drifts
  const masik = await page.context().newPage()
  await nyit(masik)
  await csakVaszon(masik)
  const a = await kepkockak(masik)
  const k1 = await vaszonKep(masik)
  await ujKocka(masik, a + 2)
  const k2 = await vaszonKep(masik)
  expect(Buffer.compare(k1.png, k2.png), 'a moving world is never the same twice (idle drift, grain)').not.toBe(0)
  await csakVaszon(masik, false)

  // the calm key stops it, and a second press lets it move again
  const nyugodt = masik.getByRole('button', { name: KALAND.vezerlok.nyugodt.nev })
  await nyugodt.click()
  await expect(nyugodt).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => {
    const x = await kepkockak(masik)
    await masik.waitForTimeout(500)
    return (await kepkockak(masik)) - x
  }, { timeout: 15_000 }).toBeLessThanOrEqual(1)
  const m = await kepkockak(masik)
  await nyugodt.click()
  await expect(nyugodt).toHaveAttribute('aria-pressed', 'false')
  await ujKocka(masik, m + 2)
})

test('sound is off until its key is pressed: no audio context before, one after, and none left running when the world closes', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __ac: number }
    w.__ac = 0
    const Eredeti = window.AudioContext
    window.AudioContext = class extends Eredeti {
      constructor(...a: ConstructorParameters<typeof AudioContext>) {
        super(...a)
        w.__ac++
      }
    }
  })
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  const darab = () => page.evaluate(() => (window as unknown as { __ac: number }).__ac)
  const hang = page.getByRole('button', { name: KALAND.vezerlok.hang, exact: true })
  await expect(hang).toHaveAttribute('aria-pressed', 'false')
  expect(await darab()).toBe(0)
  await hang.click()
  await expect(hang).toHaveAttribute('aria-pressed', 'true')
  expect(await darab()).toBe(1)
  expect((await allapot(page)).hang).toBe(true)
  await hang.click()
  await expect(hang).toHaveAttribute('aria-pressed', 'false')
  expect((await allapot(page)).hang).toBe(false)
  await hang.click()
  expect(await darab(), 'the same context is reused').toBe(1)
  await page.keyboard.press('Escape')
  expect((await allapot(page)).hang, 'closing the world silences it').toBe(false)
})

test('the gate: a software renderer gets no world and a plain message, and the page stays whole', async ({ page }) => {
  // the visitor's own gate (no CI hook) refuses SwiftShader: nothing is shown but the exit key and one sentence
  await keszit(page)
  const kapu = await page.evaluate(async (u) => {
    const m = (await import(u)) as { kapuProba: (szoftveres?: boolean) => { indok: string | null; renderer: string } }
    return { eles: m.kapuProba(false), ci: m.kapuProba(true) }
  }, vilagUrl())
  expect(kapu.eles.indok, 'the gate refuses a software renderer').toMatch(/no-context|performance-caveat|software-renderer/)
  expect(kapu.ci.indok, 'the CI hook admits it').toBeNull()
  // preparing in the background (the pointer is over the button) is refused first; the click that follows still gets the message, and nothing else
  await expect(page.evaluate(() => window.__v.elokeszit())).rejects.toThrow(/no-context|software-renderer|performance-caveat/)
  expect((await allapot(page)).fazis).toBe('hiba')
  await expect(page.locator('.vilag')).toBeHidden()
  await expect(page.evaluate(() => window.__v.megnyit())).rejects.toThrow(/no-context|software-renderer|performance-caveat/)
  await expect(page.locator('.vilag-hiba')).toHaveText(KALAND.vezerlok.hiba)
  expect(await page.evaluate(() => document.getElementById('top')!.inert), 'the dialog holds the page while it shows').toBe(true)
  await page.getByRole('button', { name: KALAND.vezerlok.kilepes.nev }).click()
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
  await expect(page.locator(NYITO)).toBeFocused()
  expect(await page.evaluate(() => window.__bezarva)).toEqual(['kulcs'])
})

test('Save-Data: the gate refuses before any GL context is made', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true, effectiveType: '4g' }) })
  })
  await glFigyel(page)
  await keszit(page, { proba: SZOFTVERES })
  const indok = await page.evaluate(async (u) => {
    const m = (await import(u)) as { kapuProba: (szoftveres?: boolean) => { indok: string | null } }
    return m.kapuProba(true).indok
  }, vilagUrl())
  expect(indok).toBe('save-data')
  await expect(page.evaluate(() => window.__v.megnyit())).rejects.toThrow('save-data')
  expect(await glKerelmek(page), 'no GL context was ever made').toEqual([])
  await expect(page.locator('.vilag-hiba')).toHaveText(KALAND.vezerlok.hiba)
})

test.describe('the quality ladder is wired to the frame loop', () => {
  test('a slow GPU takes the mirror and the effects away first, then steps the picture down (smaller canvas)', async ({ page }) => {
    // the GPU cost is forced to 40 ms (the CI hook): every slow window is blamed on the GPU, so the ladder must step
    await nyit(page, { proba: { ...SZOFTVERES, leptek: true, ablak: 8, koltseg: 40 } })
    const a0 = await allapot(page)
    expect(a0.db, 'the full tier with every effect on draws 150,000 particles').toBe(150000)
    expect(a0.retegek.tukor).toBe(true)
    expect(GAZDAG_HATASOK.every((n) => a0.hatasok[n].be)).toBe(true)
    const w0 = a0.vaszon.w
    await expect.poll(async () => (await allapot(page)).megjegyzesek.join('\n'), { timeout: 60_000 }).toMatch(/mirror and effects off/)
    const a1 = await allapot(page)
    expect(a1.retegek.tukor, 'the mirror is gone').toBe(false)
    expect(GAZDAG_HATASOK.every((n) => !a1.hatasok[n].be), 'every costly effect is gone').toBe(true)
    expect(a1.db, 'with them the particle count falls back to the base').toBe(60000)
    expect(a1.retegek.racs && a1.retegek.felirat, 'the cheap layers stay').toBe(true)
    await expect.poll(async () => (await allapot(page)).skala, { timeout: 60_000 }).toBeLessThan(1)
    const a = await allapot(page)
    expect(a.vaszon.w, 'a lower scale means a smaller canvas').toBeLessThan(w0)
    const notes = a.megjegyzesek.join('\n')
    expect(notes).toMatch(/scale 0\.85/)
    expect(notes.indexOf('mirror and effects off'), 'the effects went before the scale').toBeLessThan(notes.indexOf('scale 0.85'))
    expect(a.kap).toBe(false)
  })

  test('with a cheap GPU and slow frames, the ladder says the rate is capped and changes nothing', async ({ page }) => {
    await nyit(page, { proba: { ...SZOFTVERES, leptek: true, ablak: 8, koltseg: 3 } })
    await expect.poll(async () => (await allapot(page)).kap, { timeout: 60_000 }).toBe(true)
    const a = await allapot(page)
    expect(a.skala).toBe(1)
    expect(a.szint).toBe('teljes')
    expect(a.megjegyzesek.join('\n')).toMatch(/capped/)
  })

  test('a still world runs no windows, and the quality key freezes the ladder', async ({ page }) => {
    await nyit(page, { proba: { ...SZOFTVERES, leptek: true, ablak: 4, koltseg: 40 }, nyugodt: true })
    for (let i = 0; i < 12; i++) {
      const n = await kepkockak(page)
      await page.evaluate((x) => window.__v.allit(x, true), (i % 5) / 5)
      await ujKocka(page, n)
    }
    const a = await allapot(page)
    expect(a.ablak, 'frames of a still world say nothing about the load').toBe(0)
    expect(a.skala).toBe(1)
  })

  test('the review build\'s quality key rigs the ladder to hold', async ({ page }) => {
    await nyit(page, { proba: { ...SZOFTVERES, leptek: true, ablak: 6, koltseg: 40 }, diagnosztika: true })
    const gomb = page.getByRole('button', { name: /^Minőség/ })
    await gomb.click()
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    expect((await allapot(page)).rogzitve).toBe(true)
    const s0 = (await allapot(page)).skala // the ladder may have stepped before the key was pressed; from here on it must not
    const n = await kepkockak(page)
    await ujKocka(page, n + 40)
    expect((await allapot(page)).skala, 'frozen: no step however slow').toBe(s0)
    await expect(page.locator('.vilag-diag output').first()).toContainText('rögzítve')
  })
})

test('a lost GL context closes the world cleanly and the ordinary page carries on', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('.vilag-vaszon')!.getContext('webgl2')!
    gl.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await expect.poll(() => page.evaluate(() => window.__bezarva)).toEqual(['kontextus'])
  expect((await allapot(page)).fazis).toBe('hiba')
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
  await expect(page.locator(NYITO)).toBeFocused()
  await expect(page.evaluate(() => window.__v.megnyit()), 'a world that lost its context answers the click with the message').rejects.toThrow()
  await expect(page.locator('.vilag-hiba')).toHaveText(KALAND.vezerlok.hiba)
  await page.getByRole('button', { name: KALAND.vezerlok.kilepes.nev }).click()
  expect(await page.evaluate(() => window.__bezarva)).toEqual(['kontextus', 'kulcs'])
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
})

test('the post stack is a set of switchable passes: each changes the picture and none is locked in', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await csakVaszon(page)
  expect((await allapot(page)).hatasok, 'the defaults are the prototype\'s, all on and not decided').toEqual(ALAP_HATASOK)
  const kep = async () => (await vaszonKep(page)).png
  for (const nev of ['bloom', 'szegely', 'vignetta', 'szemcse'] as const) {
    const be = await kep()
    let n = await kepkockak(page)
    await page.evaluate((x) => window.__v.hatas(x, false), nev)
    await ujKocka(page, n)
    expect((await allapot(page)).hatasok[nev].be).toBe(false)
    // The grain is a moving-world pass (a still world has none), so switching it off changes a still picture not at all; every other pass does.
    const kulonbseg = Buffer.compare(be, await kep()) !== 0
    expect(kulonbseg, `${nev} off ${nev === 'szemcse' ? 'leaves a still picture as it is' : 'changes the picture'}`).toBe(nev !== 'szemcse')
    n = await kepkockak(page)
    await page.evaluate(([x, ero]) => window.__v.hatas(x as 'bloom', true, ero as number), [nev, ALAP_HATASOK[nev].ero])
    await ujKocka(page, n)
    expect((await allapot(page)).hatasok[nev], `${nev} back on, at its default strength`).toEqual(ALAP_HATASOK[nev])
  }
})

test('tearing the world down while the "Mérés" key measures ends the measurement without an error', async ({ page }) => {
  const hibak: string[] = []
  page.on('pageerror', (e) => hibak.push(e.message))
  await nyit(page, { proba: SZOFTVERES, diagnosztika: true })
  const sorok = await page.evaluate(async () => {
    const mereses = window.__v.merj(12) // gives way to the event loop every sixth frame, two configurations deep
    await new Promise((r) => setTimeout(r, 0))
    window.__v.megsemmisit()
    return mereses
  })
  expect(Array.isArray(sorok)).toBe(true)
  expect(hibak).toEqual([])
  expect(await page.locator('.vilag').count()).toBe(0)
})

test('a whole visit touches nothing outside the page: same origin only, nothing stored, no errors', async ({ page, baseURL }) => {
  const kulso: string[] = []
  const hibak: string[] = []
  const origin = new URL(baseURL!).origin
  page.on('request', (r) => {
    const u = new URL(r.url())
    if ((u.protocol === 'http:' || u.protocol === 'https:') && u.origin !== origin) kulso.push(r.url())
  })
  page.on('pageerror', (e) => hibak.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') hibak.push(`console.error: ${m.text()}`)
  })
  await nyit(page, { proba: SZOFTVERES, diagnosztika: true })
  await csuszka(page).fill('500')
  await page.mouse.move(300, 200, { steps: 4 })
  await page.getByRole('button', { name: KALAND.honlap.cim }).click()
  await page.getByRole('button', { name: KALAND.vezerlok.hang, exact: true }).click()
  await page.getByRole('button', { name: KALAND.vezerlok.nyugodt.nev }).click()
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__v.megsemmisit())

  expect(kulso, 'requests to another origin').toEqual([])
  expect(hibak).toEqual([])
  const tar = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    sutik: document.cookie,
    adatbazisok: (await indexedDB.databases()).length,
    gyorsitotar: (await caches.keys()).length,
  }))
  expect(tar).toEqual({ local: 0, session: 0, sutik: '', adatbazisok: 0, gyorsitotar: 0 })
})

// ---------------------------------------------------------------------------------------------------------------------------------
// V2b: the looks engine (src/vilag/nezet.ts and the layers). Pixel comparisons need a still world: reduced motion draws one deterministic frame per state (no idle drift, no grain, no pointer),
// so the same state is the same picture and a different state differs.
/** Jumps to a place on the route and waits for the frame that shows it. */
const ugrik = async (page: Page, p: number): Promise<void> => {
  const n = await kepkockak(page)
  await page.evaluate((x) => window.__v.allit(x, true), p)
  await ujKocka(page, n)
}

/** Waits for the next frame after `muvelet`. */
const valtoztat = async (page: Page, muvelet: () => Promise<unknown>): Promise<void> => {
  const n = await kepkockak(page)
  await muvelet()
  await ujKocka(page, n)
}

test('the look follows the route (Mérőműszer, Áramlás in the flight, Színpad at the picture); a pinned look overrides it, and the route\'s look at a keyframe is that look exactly', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await csakVaszon(page)
  const E = ELSO_SZAKASZ
  for (const [p, nev] of [[0, 'muszer'], [0.35 * E, 'aramlas'], [E, 'szinpad'], [nyug('munkak'), 'szinpad'], [nyug('evek'), 'muszer'], [nyug('palyazat'), 'szinpad'], [1, 'aramlas']] as const) {
    await ugrik(page, p)
    expect((await allapot(page)).nezet, `at ${p}`).toBe(nev)
  }
  await ugrik(page, 0.35 * E)
  const utvonal = (await vaszonKep(page)).png
  const kepek = {} as Record<NezetId, Buffer>
  for (const nev of ['muszer', 'szinpad', 'aramlas'] as const) {
    await valtoztat(page, () => page.evaluate((x) => window.__v.nezet(x), nev))
    expect(await allapot(page)).toMatchObject({ nezet: nev, nezetRogzitett: nev })
    kepek[nev] = (await vaszonKep(page)).png
  }
  expect(Buffer.compare(kepek.muszer, kepek.szinpad), 'Mérőműszer and Színpad look different').not.toBe(0)
  expect(Buffer.compare(kepek.muszer, kepek.aramlas), 'Mérőműszer and Áramlás look different').not.toBe(0)
  expect(Buffer.compare(kepek.szinpad, kepek.aramlas), 'Színpad and Áramlás look different').not.toBe(0)
  await valtoztat(page, () => page.evaluate(() => window.__v.nezet(null)))
  expect(await allapot(page)).toMatchObject({ nezet: 'aramlas', nezetRogzitett: null })
  expect(Buffer.compare((await vaszonKep(page)).png, utvonal), 'the route at a keyframe draws exactly what the pinned look draws').toBe(0)
  expect(Buffer.compare(utvonal, kepek.aramlas), 'and that is Áramlás').toBe(0)
  // between two keyframes both looks are mixed: the picture is neither of them
  await ugrik(page, 0.11 * E)
  const kozben = (await vaszonKep(page)).png
  expect(Buffer.compare(kozben, kepek.muszer)).not.toBe(0)
  expect(Buffer.compare(kozben, kepek.aramlas)).not.toBe(0)
})

test('every costly effect and layer is a switch that changes the picture and gives it back, and none is locked in', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  await csakVaszon(page)
  await page.evaluate(() => window.__v.nezet('szinpad')) // the look with the light shafts, the depth of field and the strongest mirror
  await ugrik(page, 0.3)
  const kep = async (): Promise<Buffer> => (await vaszonKep(page)).png
  const alap = await kep()
  const a0 = await allapot(page)
  expect(GAZDAG_HATASOK.every((n) => a0.hatasok[n].be) && RETEGEK.every((n) => a0.retegek[n]), 'everything starts on').toBe(true)
  for (const nev of GAZDAG_HATASOK) {
    await valtoztat(page, () => page.evaluate((x) => window.__v.hatas(x, false), nev))
    expect((await allapot(page)).hatasok[nev].be).toBe(false)
    expect(Buffer.compare(await kep(), alap), `${nev} off changes the picture`).not.toBe(0)
    if (nev === 'sok') expect((await allapot(page)).db, 'without "sok" the full tier draws 60,000').toBe(60000)
    await valtoztat(page, () => page.evaluate((x) => window.__v.hatas(x, true), nev))
    expect(Buffer.compare(await kep(), alap), `${nev} back on gives the same picture`).toBe(0)
  }
  for (const nev of RETEGEK.filter((n) => n !== 'felirat')) {
    await valtoztat(page, () => page.evaluate((x) => window.__v.reteg(x, false), nev))
    expect((await allapot(page)).retegek[nev]).toBe(false)
    expect(Buffer.compare(await kep(), alap), `${nev} off changes the picture`).not.toBe(0)
    await valtoztat(page, () => page.evaluate((x) => window.__v.reteg(x, true), nev))
    expect(Buffer.compare(await kep(), alap), `${nev} back on gives the same picture`).toBe(0)
  }
  // a factor on the look's own strength: half the shafts is neither none nor all
  await valtoztat(page, () => page.evaluate(() => window.__v.hatas('fenycsova', true, 0.5)))
  const fele = await kep()
  await valtoztat(page, () => page.evaluate(() => window.__v.hatas('fenycsova', false)))
  const nincs = await kep()
  expect(Buffer.compare(fele, alap)).not.toBe(0)
  expect(Buffer.compare(fele, nincs)).not.toBe(0)
})

test.describe('the labels', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const lathato = (page: Page, tip?: string): Promise<number> =>
    page.locator(tip ? `.vilag-felirat[data-tip="${tip}"]` : '.vilag-felirat').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) > 0.05).length)

  test('are real facts as DOM text in the scene, aria-hidden, and every one is also in the text twin', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const P = palya(MINTAK.gepadat.ertekek, MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor, MINTAK.gepadat.kezdetPerc)
    const F = KALAND.gepadat.feliratok
    // the first scene's own labels (the formation scenes have theirs: see the chapters 3 to 5 tests)
    const lista = page.locator('.vilag-felirat:is([data-tip="ora"], [data-tip="ertek"], [data-tip="cs"], [data-tip="csle"], [data-tip="meret"], [data-tip="meretf"])')
    const szovegek = await lista.allTextContents()
    expect(szovegek, 'an hour mark and a value per full hour but the last, the two extremes, the end of the run, and the picture\'s two dimension lines').toHaveLength(P.oraIdx.length + (P.oraIdx.length - 1) + 2 + 2)
    expect(szovegek).toContain(F.csucs(P.iMax))
    expect(szovegek).toContain(F.melypont(P.iMin))
    expect(szovegek).toContain(F.muszakvaltas)
    expect(szovegek).toContain(F.ora(P.oraIdx[1]))
    expect(szovegek).toContain(F.ertek(P.oraIdx[1]))
    expect(szovegek).toContain(F.szeles)
    expect(szovegek).toContain(F.magas)
    expect(F.csucs(P.iMax)).toContain(String(GEPADAT_MAX).replace('.', ','))
    expect(F.melypont(P.iMin)).toContain(String(GEPADAT_MIN).replace('.', ','))
    expect(await page.locator('.vilag-feliratok').getAttribute('aria-hidden'), 'the canvas text is for the eye only: the twin and the readout carry the facts').toBe('true')
    expect(await page.locator('.vilag-feliratok').evaluate((e) => getComputedStyle(e).pointerEvents), 'a label never takes input').toBe('none')
    const iker = (await page.locator('.vilag-iker').textContent()) ?? ''
    for (const t of szovegek) expect(iker, `the twin lists "${t}"`).toContain(t)
    await expect(page.locator('.vilag-iker').getByRole('heading', { name: KALAND.gepadat.ikerCim })).toHaveCount(1)
  })

  test('stay away from the opening picture, read once the ribbon has taken over, fade out as the look changes (the values first), and yield to the picture; the layer key hides them all', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const E = ELSO_SZAKASZ
    const kep = FEJEZETEK[1].nyugalom
    await ugrik(page, 0)
    expect(await lathato(page), 'the opening picture has no scene labels: the ribbon they belong to has no weight there').toBe(0)
    await ugrik(page, FEJEZETEK[0].nyugalom)
    expect(await lathato(page, 'ora'), 'hours on the floor').toBeGreaterThanOrEqual(3)
    expect(await lathato(page, 'cs')).toBe(1)
    await ugrik(page, 0.35 * E)
    expect(await lathato(page, 'ertek'), 'Áramlás asks for the hours and the extremes only').toBe(0)
    expect(await lathato(page, 'ora') + (await lathato(page, 'cs')) + (await lathato(page, 'csle'))).toBeGreaterThanOrEqual(1)
    await ugrik(page, kep)
    expect(await lathato(page, 'ora') + (await lathato(page, 'ertek')) + (await lathato(page, 'cs')) + (await lathato(page, 'csle')), 'the picture takes the scene\'s labels away').toBe(0)
    expect(await lathato(page, 'meret') + (await lathato(page, 'meretf')), 'and brings its own two dimension lines').toBe(2)
    await ugrik(page, 0)
    expect(await lathato(page, 'meret') + (await lathato(page, 'meretf')), 'the dimension lines belong to the picture and are not there before it forms').toBe(0)
    await ugrik(page, FEJEZETEK[0].nyugalom)
    const n = await lathato(page)
    expect(n).toBeGreaterThan(0)
    await valtoztat(page, () => page.evaluate(() => window.__v.reteg('felirat', false)))
    expect(await lathato(page), 'the layer key hides them').toBe(0)
    await valtoztat(page, () => page.evaluate(() => window.__v.reteg('felirat', true)))
    expect(await lathato(page)).toBe(n)
  })

  test('reduced motion is one still frame per chapter, labels included: nothing moves between frames', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const honlap = page.getByRole('button', { name: KALAND.honlap.cim, exact: true })
    const gepadat = page.getByRole('button', { name: KALAND.gepadat.cim, exact: true })
    for (const [gomb, vart] of [[honlap, 0], [gepadat, 1]] as const) {
      const n = await kepkockak(page)
      await gomb.click()
      await ujKocka(page, n)
      const kocka = await kepkockak(page)
      const felirat = async (): Promise<string> => page.locator('.vilag-felirat').evaluateAll((els) => els.map((e) => `${(e as HTMLElement).style.transform}|${(e as HTMLElement).style.opacity}`).join(';'))
      const f1 = await felirat()
      const k1 = (await vaszonKep(page)).png
      await page.waitForTimeout(1200)
      expect(await kepkockak(page), 'no frame is drawn while nothing happens').toBe(kocka)
      expect(await felirat(), 'the labels stand still').toBe(f1)
      // byte for byte, but for the one level the header's gradient scrim may dither differently between two screenshots of the same composited page
      expect(await legnagyobbElteres(page, (await vaszonKep(page)).png, k1, 8), 'the picture (with the labels over it) stands still').toBeLessThanOrEqual(1)
      const scene = (await lathato(page, 'ora')) + (await lathato(page, 'ertek')) + (await lathato(page, 'cs')) + (await lathato(page, 'csle'))
      expect(scene > 0, vart ? 'the first chapter\'s frame carries labels' : 'the picture\'s frame carries none of the scene\'s').toBe(vart === 1)
      expect((await lathato(page, 'meret')) + (await lathato(page, 'meretf')), 'the picture\'s own two dimension lines belong to its frame').toBe(vart === 1 ? 0 : 2)
    }
  })
})

test('a phone-sized viewport starts on the light tier: Mérőműszer all the way, no mirror and no effects, 30,000 particles, the labels and the floor stay', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await nyit(page, { proba: SZOFTVERES, nyugodt: true })
  const a = await allapot(page)
  expect(a).toMatchObject({ szint: 'konnyu', db: 30000, nezet: 'muszer' })
  expect(a.retegek).toMatchObject({ tukor: false, racs: true, felirat: true })
  expect(GAZDAG_HATASOK.every((n) => !a.hatasok[n].be)).toBe(true)
  for (const p of [0.35 * ELSO_SZAKASZ, ELSO_SZAKASZ, nyug('munkak'), nyug('palyazat'), 1]) {
    await ugrik(page, p)
    expect((await allapot(page)).nezet, 'the light tier never leaves Mérőműszer').toBe('muszer')
  }
  const lathatoDb = (tip?: string): Promise<number> =>
    page.locator(tip ? `.vilag-felirat[data-tip="${tip}"]` : '.vilag-felirat').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) > 0.05).length)
  await ugrik(page, 0)
  expect(await lathatoDb(), 'the opening picture is a poster: the scene\'s labels wait for the ribbon').toBe(0)
  await ugrik(page, JELFUTAS_VEGE + 0.005)
  expect(await lathatoDb(), 'once the ribbon has taken over the labels and the floor stay').toBeGreaterThanOrEqual(1)
  expect(await lathatoDb('ertek'), 'Mérőműszer all the way: the value at an hour').toBeGreaterThanOrEqual(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll at 390 px').toBe(true)
})

test('the review build\'s keys switch the look, the effects and the layers; a visitor has none', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, diagnosztika: true, nyugodt: true })
  const gomb = (nev: string) => page.getByRole('button', { name: nev, exact: true })
  await expect(gomb('Útvonal szerint')).toHaveAttribute('aria-pressed', 'true')
  await valtoztat(page, () => gomb('Fénycsóva').click())
  await expect(gomb('Fénycsóva')).toHaveAttribute('aria-pressed', 'false')
  expect((await allapot(page)).hatasok.fenycsova.be).toBe(false)
  await valtoztat(page, () => gomb('Tükör').click())
  expect((await allapot(page)).retegek.tukor).toBe(false)
  await valtoztat(page, () => gomb('Színpad').click())
  expect(await allapot(page)).toMatchObject({ nezetRogzitett: 'szinpad', nezet: 'szinpad' })
  await expect(gomb('Színpad')).toHaveAttribute('aria-pressed', 'true')
  await expect(gomb('Útvonal szerint')).toHaveAttribute('aria-pressed', 'false')
  await valtoztat(page, () => gomb('Útvonal szerint').click())
  expect((await allapot(page)).nezetRogzitett).toBeNull()
  await valtoztat(page, () => gomb('Több részecske').click())
  expect((await allapot(page)).db).toBe(60000)
  await expect(page.locator('.vilag-diag output').first()).toContainText('nézet: Mérőműszer')
  // the loader keys pin the loader scene at a fraction and give the world back
  await expect(gomb('A világ')).toHaveAttribute('aria-pressed', 'true')
  await valtoztat(page, () => gomb('50 %').click())
  await expect(gomb('50 %')).toHaveAttribute('aria-pressed', 'true')
  await expect(gomb('A világ')).toHaveAttribute('aria-pressed', 'false')
  expect(await page.locator('.vilag-tolt-olvasat').textContent()).toBe(KALAND.gepadat.olvasat(Math.round(toltesIndex(0.5, MINTAK.gepadat.ertekek.length))))
  await valtoztat(page, () => gomb('A világ').click())
  await expect(gomb('50 %')).toHaveAttribute('aria-pressed', 'false')

  const masik = await page.context().newPage()
  await nyit(masik, { proba: SZOFTVERES, nyugodt: true })
  await expect(masik.getByRole('button', { name: 'Fénycsóva' })).toHaveCount(0)
  await expect(masik.getByRole('button', { name: 'Mérés' })).toHaveCount(0)
  await expect(masik.getByRole('button', { name: '50 %' })).toHaveCount(0)
})

test('the "Mérés" key measures twenty-one rows (each effect and layer alone against the bare base, then the look as it stands, then each formation chapter, a hand-over, the games and the opening picture) and restores every switch', async ({ page }) => {
  await nyit(page, { proba: SZOFTVERES, diagnosztika: true })
  const sorok = await page.evaluate(() => window.__v.merj(8))
  expect(sorok).toHaveLength(21)
  expect(sorok.map((s) => s.split(' ·')[0])).toEqual(['alap', 'alap', '+ mélységélesség', '+ fénycsóva', '+ por', '+ több részecske', '+ rács', '+ tükör', 'nézet így (Mérőműszer)', 'nézet így (Áramlás)', 'nézet így (Színpad)', 'nézet így (Színpad)', 'nézet így (Színpad)', 'nézet így (Mérőműszer)', 'nézet így (Színpad)', 'nézet így (Áramlás)', 'nézet így, két jelenet (Színpad)', 'Honlap szórás (Színpad)', 'Évek kiemelés (Mérőműszer)', 'Kapcsolat újragépelés (Áramlás)', 'nyitókép (Mérőműszer)'])
  expect(sorok[0], 'the base draws the 60,000 of the full tier').toMatch(/60k/)
  expect(sorok[5], 'the effect "több részecske" alone draws 150,000').toMatch(/150k/)
  expect(sorok[11]).toMatch(/skála 0\.7/)
  expect(sorok[16], 'the hand-over row draws the two scenes at once, at the centre of the second hand-over').toMatch(new RegExp(`mélység ${ATMENET_KOZEP[1]} `))
  const a = await allapot(page)
  expect(GAZDAG_HATASOK.every((n) => a.hatasok[n].be) && RETEGEK.every((n) => a.retegek[n]), 'every switch is back where it was').toBe(true)
  expect(a).toMatchObject({ nezetRogzitett: null, db: 150000, skala: 1 })
  expect(a.p).toBe(0)
})

// ---------------------------------------------------------------------------------------------------------------------------------
// V3: chapters 0 to 2 as a worked scene (the loader's pen, the captions, the probe). The pictures are for the owner's eyes on a real GPU; what a software frame proves is that each layer is there, truthful and out of the way.
test.describe('chapters 0 to 2 as a scene', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('the captions are a visual copy of the chapter: title, sentence and note (the simulated-data notice included), hidden from assistive technology, and they follow the route', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const cim = page.locator('.vilag-cim')
    expect(await cim.getAttribute('aria-hidden')).toBe('true')
    const g = cim.locator('[data-fejezet="gepadat"]')
    const h = cim.locator('[data-fejezet="honlap"]')
    await expect(g).toContainText(KALAND.gepadat.cim)
    await expect(g).toContainText(KALAND.gepadat.mondat)
    await expect(g, 'the data is simulated and the caption says so, not only the twin').toContainText(KALAND.gepadat.szimulalt)
    await expect(h).toContainText(KALAND.honlap.mondat)
    await expect(h).toContainText(KALAND.honlap.minta)
    const o = async (e: ReturnType<Page['locator']>): Promise<number> => Number(await e.evaluate((x) => getComputedStyle(x).opacity))
    await ugrik(page, 0)
    expect(await o(g)).toBeGreaterThan(0.9)
    expect(await o(h)).toBeLessThan(0.05)
    await ugrik(page, FEJEZETEK[1].nyugalom)
    expect(await o(g)).toBeLessThan(0.05)
    expect(await o(h)).toBeGreaterThan(0.9)
    // the headings are in the twin once, not twice: the caption is a picture of the words
    await expect(dialog(page).getByRole('heading', { name: KALAND.gepadat.cim, exact: true })).toHaveCount(1)
  })

  test('the probe names the sample nearest to a resting mouse with its real time and value, and nothing else; it leaves with the pointer and yields to the picture', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const P = palya(MINTAK.gepadat.ertekek, MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor, MINTAK.gepadat.kezdetPerc)
    const szonda = page.locator('.vilag-szonda')
    expect(await szonda.getAttribute('aria-hidden'), 'a visual aid only').toBe('true')
    expect(await szonda.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
    await ugrik(page, 0)
    expect(Number(await szonda.evaluate((e) => getComputedStyle(e).opacity)), 'no pointer, no probe').toBeLessThan(0.05)
    // the ribbon's probe belongs to the ribbon: the opening picture has its own (e2e/vilag-jelfutas.spec.ts J5)
    await ugrik(page, FEJEZETEK[0].nyugalom)
    // the maximum's label hangs just above the thread's highest point: a mouse just under it is near that sample
    const cs = await page.locator('.vilag-felirat[data-tip="cs"]').boundingBox()
    expect(cs).not.toBeNull()
    const x = cs!.x + cs!.width / 2
    const y = cs!.y + cs!.height + 16
    const n = await kepkockak(page)
    await page.mouse.move(x, y, { steps: 2 })
    await ujKocka(page, n)
    await expect.poll(async () => Number(await szonda.evaluate((e) => getComputedStyle(e).opacity)), { timeout: 30_000 }).toBeGreaterThan(0.5)
    const szoveg = (await szonda.textContent()) ?? ''
    const mogotte = Array.from({ length: 13 }, (_, k) => P.iMax - 6 + k).map((i) => KALAND.gepadat.olvasat(i))
    expect(mogotte, 'the probe says what the twin says for a sample near the peak').toContain(szoveg)
    // the picture takes it away, a pointer that leaves takes it away
    await ugrik(page, FEJEZETEK[1].nyugalom)
    expect(Number(await szonda.evaluate((e) => getComputedStyle(e).opacity)), 'the picture has no thread to name').toBeLessThan(0.05)
    await ugrik(page, FEJEZETEK[0].nyugalom)
    await page.mouse.move(x + 1, y + 1)
    await expect.poll(async () => Number(await szonda.evaluate((e) => getComputedStyle(e).opacity)), { timeout: 30_000 }).toBeGreaterThan(0.5)
    await page.locator('.vilag').dispatchEvent('pointerleave')
    await expect.poll(async () => Number(await szonda.evaluate((e) => getComputedStyle(e).opacity)), { timeout: 30_000 }).toBeLessThan(0.05)
  })

  test('the loader scene is the series drawn by a pen: pinned at a fraction it differs from the world and from other fractions, reads out the true sample under the pen, and gives the world back', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    await ugrik(page, 0)
    const vilag = await vaszonKep(page)
    const kep = async (a: number | null): Promise<Kep> => {
      const n = await kepkockak(page)
      await page.evaluate((x) => window.__v.toltesKep(x), a)
      await ujKocka(page, n)
      return vaszonKep(page)
    }
    const fele = await kep(0.5)
    const teli = await kep(1)
    expect(Buffer.compare(fele.png, vilag.png), 'the loader is its own scene').not.toBe(0)
    expect(Buffer.compare(fele.png, teli.png), 'the pen has moved').not.toBe(0)
    expect(fele.sotet, 'a spare scene: the ribbon and the floor on the dark ground').toBeGreaterThan(0.85)
    expect(teli.fenyes, 'the whole ribbon is lit').toBeGreaterThan(fele.fenyes)
    const n = MINTAK.gepadat.ertekek.length
    expect(await page.locator('.vilag-tolt-olvasat').textContent(), 'the pen reads the real sample it is at').toBe(KALAND.gepadat.olvasat(Math.round(toltesIndex(1, n))))
    expect(await page.locator('.vilag-tolt-olvasat').getAttribute('aria-hidden'), 'not a live region: nothing is announced while loading').toBe('true')
    const vissza = await kep(null)
    expect(Buffer.compare(vissza.png, vilag.png), 'the same state is the same picture').toBe(0)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
// V4, V6, V5: chapters 3 to 5 are scenes of their own (the diagram of the years, the sheets of the dossier, the address). What a software frame proves: each chapter's scene is the one drawn at its key,
// the hand-over draws two, every caption, readout and label is the content file's own text, and the twin has every one of them. How they look is for the owner's eyes on a real GPU.
test.describe('chapters 3 to 5 as scenes', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const epites = Math.max(new Date().getFullYear(), ...IDOVONAL.map((i) => i.veg ?? i.kezdet))
  const evekD = evekAdat(IDOVONAL, epites)
  const palyD = palyazatAdat(KALAND.palyazat.lapok)
  const opacity = async (e: ReturnType<Page['locator']>): Promise<number> => Number(await e.evaluate((x) => getComputedStyle(x).opacity))
  const lathatoSzovegek = (page: Page, tip: string): Promise<string[]> =>
    page.locator(`.vilag-felirat[data-tip="${tip}"]`).evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) > 0.05).map((e) => e.textContent ?? ''))

  test('at each chapter\'s key exactly that chapter\'s scene is drawn, its caption is the only one showing, and the readout and the labels are the content file\'s own text', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const cim = page.locator('.vilag-cim')
    for (const f of FEJEZETEK.slice(2)) {
      await ugrik(page, f.nyugalom)
      const a = await allapot(page)
      expect(a.fejezet).toBe(f.id)
      expect(a.jelenetek, `${f.id}: one scene, at full weight`).toHaveLength(1)
      expect(a.jelenetek[0].id).toBe(f.jelenet)
      expect(a.jelenetek[0].suly).toBeGreaterThan(0.999)
      for (const g of FEJEZETEK) {
        const o = await opacity(cim.locator(`[data-fejezet="${g.id}"]`))
        if (g.id === f.id) expect(o, `${g.id}'s caption at its own key`).toBeGreaterThan(0.9)
        else expect(o, `${g.id}'s caption at ${f.id}'s key`).toBeLessThan(0.05)
      }
      await expect(cim.locator(`[data-fejezet="${f.id}"] h2`)).toHaveText(KEPZES_NEVEK[f.id as keyof typeof KEPZES_NEVEK])
    }

    // Munkák: the caption is the section's own words; the readout names the work at the camera, and the scene writes no label of its own (the page's labels are the works' words)
    await ugrik(page, nyug('munkak'))
    await expect(cim.locator('[data-fejezet="munkak"]')).toContainText(KALAND.munkak.mondat)
    await expect(olvasat(page)).toHaveText(KALAND.munkak.tetelek.find((t) => t.id === ALLOMAS_MUNKAK[0])!.cim)

    // Évek: the lanes' areas as the page writes them and the year of every cell, nothing else; the readout names the span and the number of periods
    await ugrik(page, nyug('evek'))
    await expect(cim.locator('[data-fejezet="evek"]')).toContainText(KALAND.evek.mondat)
    await expect(cim.locator('[data-fejezet="evek"]')).toContainText(KALAND.evek.zaro)
    expect((await lathatoSzovegek(page, 'terulet')).sort()).toEqual(IDOVONAL.map((i) => i.terulet).sort())
    expect(await lathatoSzovegek(page, 'ev')).toEqual(evekD.tengely.cellak.map(String))
    const c = evekD.tengely.cellak
    await expect(olvasat(page)).toHaveText(KALAND.evek.osszkep(c[0], c[c.length - 1], IDOVONAL.length))
    // while the cursor sweeps the years the readout follows the year under it
    await ugrik(page, jelenetHely('evek', 0.304))
    await expect(olvasat(page)).toHaveText(new RegExp(`^(${c.join('|')}) \\u00b7 \\d+\\u00a0időszak$`))

    // Pályázat: one sheet per thing he named, in the sentence's order, each with its title and its sentence; the readout names the sheet in the light
    await ugrik(page, nyug('palyazat'))
    await expect(cim.locator('[data-fejezet="palyazat"]')).toContainText(KALAND.palyazat.vallalas)
    await expect(cim.locator('[data-fejezet="palyazat"]')).toContainText(KALAND.palyazat.hatar)
    expect(await lathatoSzovegek(page, 'lapcim')).toEqual(KALAND.palyazat.lapok.map((l) => l.cim))
    expect(await lathatoSzovegek(page, 'lapszoveg')).toEqual(KALAND.palyazat.lapok.map((l) => l.mondat))
    const pl = jelenetPl('palyazat', nyug('palyazat'))
    await expect(olvasat(page)).toHaveText(KALAND.palyazat.lapok[palyD.minta(pl, 1.6) ?? 0].cim)

    // Kapcsolat: the stage carries no label (the address is drawn by the particles and is real text in the page's contact line and in the twin), the readout is the response time
    await ugrik(page, nyug('kapcsolat'))
    await expect(cim.locator('[data-fejezet="kapcsolat"]')).toContainText(KALAND.kapcsolat.mondat)
    await expect(cim.locator('[data-fejezet="kapcsolat"]')).toContainText(KALAND.kapcsolat.valaszido)
    expect(await lathatoSzovegek(page, 'terulet')).toHaveLength(0)
    expect(await lathatoSzovegek(page, 'lapcim')).toHaveLength(0)
    await expect(olvasat(page)).toHaveText(KALAND.kapcsolat.valaszido)
    await expect(dialog(page).getByRole('link', { name: KALAND.kapcsolat.felirat, exact: true })).toHaveAttribute('href', KALAND.kapcsolat.href)
  })

  test('the hand-over draws two scenes at once with weights that add up to one; at the chapter\'s own key only one is drawn', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const par = [['reszecskek', 'munkak'], ['munkak', 'evek'], ['evek', 'palyazat'], ['palyazat', 'kapcsolat']] as const
    for (const [i, k] of ATMENET_KOZEP.entries()) {
      await ugrik(page, k)
      const a = await allapot(page)
      expect(a.jelenetek.map((j) => j.id), `the hand-over ${i + 1}`).toEqual(par[i])
      expect(a.jelenetek.reduce((x, j) => x + j.suly, 0)).toBeCloseTo(1, 3)
      expect(a.jelenetek[0].suly).toBeCloseTo(0.5, 3)
      // a frame with both is drawn, and is not either scene alone
      expect((await vaszonKep(page)).fenyes).toBeGreaterThan(0.0003)
    }
    await ugrik(page, 0.2)
    expect((await allapot(page)).jelenetek.map((j) => j.id)).toEqual(['reszecskek'])
  })

  test('every chapter\'s frame is lit, dark around it and different from the others; the diagram builds along the route', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    const kepek: Kep[] = []
    for (const f of FEJEZETEK.slice(2)) {
      await ugrik(page, f.nyugalom)
      const k = await vaszonKep(page)
      expect(k.fenyes, `${f.id}: lit`).toBeGreaterThan(0.0003)
      expect(k.sotet, `${f.id}: dark ground`).toBeGreaterThan(0.5)
      expect(k.szinek, `${f.id}: more than a flat fill`).toBeGreaterThan(8)
      kepek.push(k)
    }
    for (let i = 1; i < kepek.length; i++) expect(Buffer.compare(kepek[i - 1].png, kepek[i].png)).not.toBe(0)
    // the diagram of the years is built by the cursor: early on there is less of it lit than at the end
    await ugrik(page, jelenetHely('evek', 0.275))
    const korai = await vaszonKep(page)
    await ugrik(page, nyug('evek'))
    const kesz = await vaszonKep(page)
    expect(Buffer.compare(korai.png, kesz.png)).not.toBe(0)
  })

  test('the twin has every chapter\'s words: the page\'s own table, the sheets with the sentence and the limit, the address as a link, the response time and the talk request', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    const iker = page.locator('.vilag-iker')
    for (const h of [KALAND.munkak.cim, KALAND.evek.cim, KALAND.palyazat.cim, KALAND.kapcsolat.cim]) await expect(dialog(page).getByRole('heading', { name: h, exact: true })).toHaveCount(1)
    // the works: the station's order, each with the home page's own title, sentence and link
    for (const id of ALLOMAS_MUNKAK) {
      const t = KALAND.munkak.tetelek.find((x) => x.id === id)!
      await expect(dialog(page).getByRole('heading', { name: t.cim, exact: true })).toHaveCount(1)
      await expect(iker).toContainText(t.mondat)
    }
    await expect(iker).toContainText(KALAND.evek.mondat)
    await expect(iker).toContainText(KALAND.evek.zaro)
    for (const sor of KALAND.evek.sorok) {
      await expect(iker.getByRole('row').filter({ hasText: sor.terulet })).toContainText(sor.ev)
    }
    await expect(iker.getByRole('row')).toHaveCount(KALAND.evek.sorok.length + 1)
    await expect(iker).toContainText(KALAND.palyazat.vallalas)
    await expect(iker).toContainText(KALAND.palyazat.hatar)
    for (const l of KALAND.palyazat.lapok) await expect(iker.getByRole('listitem').filter({ hasText: `${l.cim}: ${l.mondat}` })).toHaveCount(1)
    await expect(iker.getByRole('link', { name: KALAND.palyazat.level.nev, exact: true })).toHaveAttribute('href', KALAND.palyazat.level.href)
    await expect(iker.getByRole('link', { name: KALAND.kapcsolat.adat, exact: true })).toHaveAttribute('href', KALAND.kapcsolat.href)
    await expect(iker).toContainText(KALAND.kapcsolat.valaszido)
    await expect(iker.getByRole('link', { name: KALAND.kapcsolat.beszelgetes.felirat, exact: true })).toHaveAttribute('href', KALAND.kapcsolat.beszelgetes.href)
  })

  test('on a phone-sized screen the three chapters still draw, keep the page free of a horizontal scroll and do not print a label over the strips of the controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    for (const f of FEJEZETEK.slice(2)) {
      await ugrik(page, f.nyugalom)
      expect((await vaszonKep(page)).fenyes, `${f.id} at 390 px`).toBeGreaterThan(0.0003)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      for (const b of await page.locator('.vilag-felirat').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) > 0.05).map((e) => e.getBoundingClientRect()))) {
        expect(b.left, `${f.id}: a label is not cut by the left edge`).toBeGreaterThanOrEqual(-2)
        expect(b.right, `${f.id}: a label is not cut by the right edge`).toBeLessThanOrEqual(392)
      }
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Ink mode (a light theme): the scenes still draw a night picture (light on black, the dark set's pens); the composite prints it as ink on the theme's own paper. The ground of the picture is then the
// paper itself, the strokes are dark, a picture made of real colours (the capture's blocks) is printed in them (not as a negative), and a change of theme turns the running world over without a restart.
test.describe('a light theme prints the world as ink on the paper', () => {
  test.use({ colorScheme: 'light' })
  const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

  test('the ground is the light paper, the strokes are dark, and the world says it is in ink mode', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    const s = (await allapot(page)).szinek
    expect(s.suly, 'ink mode').toBe(1)
    expect(Math.max(...s.hatter), 'the scene is cleared to the night ground (the dark set) whatever the theme').toBeLessThan(0.02)
    expect(Math.min(...s.papir), 'the paper is the light theme\'s').toBeGreaterThan(0.5)
    const kep = await vaszonKep(page)
    const paper = hex(token('aranypor', 'vilagos', 'papir'))
    for (let k = 0; k < 3; k++) expect(Math.abs(kep.sarok[k] - paper[k]), `corner channel ${k}: the paper`).toBeLessThan(20)
    expect(kep.fenyes, 'the paper is most of the picture').toBeGreaterThan(0.6)
    expect(kep.szinek, 'more than a flat fill').toBeGreaterThan(8)
  })

  test('a picture of real colours is printed in them: the capture of the Honlap chapter is not a negative', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    await ugrik(page, nyug('honlap'))
    const vilagos = await vaszonKep(page)
    // the capture is a cream page with dark text: printed, its middle is light (a negative would be dark brown); the dark theme shows the same blocks as light on the night
    expect(vilagos.kozep, 'the middle of the picture is light').toBeGreaterThan(0.55)
  })

  test('a change of theme turns the running world over: ink mode off and on, the pens of the dark set kept', async ({ page }) => {
    await nyit(page, { proba: SZOFTVERES, nyugodt: true })
    await csakVaszon(page)
    const toll = (await allapot(page)).szinek.toll
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-tema', 'sotet')
      window.__v.szinFrissit()
    })
    await expect.poll(async () => (await allapot(page)).szinek.suly).toBe(0)
    let k = await vaszonKep(page)
    const ej = hex(token('aranypor', 'sotet', 'papir'))
    for (let c = 0; c < 3; c++) expect(Math.abs(k.sarok[c] - ej[c]), `the night corner, channel ${c}`).toBeLessThan(24)
    expect((await allapot(page)).szinek.toll, 'the pens do not change with the theme').toEqual(toll)
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-tema', 'vilagos')
      window.__v.szinFrissit()
    })
    await expect.poll(async () => (await allapot(page)).szinek.suly).toBe(1)
    k = await vaszonKep(page)
    const papir = hex(token('aranypor', 'vilagos', 'papir'))
    for (let c = 0; c < 3; c++) expect(Math.abs(k.sarok[c] - papir[c]), `the paper corner, channel ${c}`).toBeLessThan(20)
  })
})

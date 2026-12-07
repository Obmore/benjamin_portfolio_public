import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { Allapot, Beallitas, BezarOk, Vilag } from '../src/vilag/tipusok'

// The adventure world's engine in background mode (`keszit({ hatter: true })` in src/vilag/, built into dist/vilag/vilag-<hash>.js; thread V2): this spec imports the built module into /aszf/ and drives the background world through its public API, admitted on Playwright's software renderer (SwiftShader) through `proba.szoftveres`.
//
// What a software frame proves here: the background root is no dialog, aria-hidden and inert, takes no input, the page drives the route with `allit`, the API toggles (`nyugodt`, `hang`) work, and a switch to reduced motion closes it with reason `mozgas`. What it cannot: speed or looks on a GPU, a phone, Safari or a screen reader.

test.use({ viewport: { width: 800, height: 500 } })
test.describe.configure({ timeout: 240_000 })

const OLDAL = '/aszf/'
const NYITO = '.al-marka' // the bar's name link (the subpages wear the world's bar since 2026-12-07)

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

async function keszit(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(OLDAL)
  await page.evaluate(
    async ({ url }) => {
      const m = (await import(url)) as { keszit: (b: Beallitas) => Vilag }
      window.__bezarva = []
      window.__v = m.keszit({
        hatter: true,
        proba: { szoftveres: true },
        bezarva: (ok) => window.__bezarva.push(ok),
      })
    },
    { url: vilagUrl() },
  )
}

async function allapot(page: Page): Promise<Allapot> {
  return page.evaluate(() => window.__v.allapot())
}

test('background mode is no dialog: aria-hidden and inert root, the page stays live, no focus moves', async ({ page }) => {
  await keszit(page)
  await page.locator(NYITO).focus()
  await page.evaluate(() => window.__v.megnyit())

  await expect(page.getByRole('dialog')).toHaveCount(0)
  const root = page.locator('.vilag')
  await expect(root).toHaveAttribute('aria-hidden', 'true')
  await expect(root).toHaveAttribute('inert', '')
  await expect(root).toHaveAttribute('data-hatter', '')
  await expect(page.locator('#top')).not.toHaveAttribute('inert')
  expect(await page.evaluate(() => document.activeElement?.matches('.al-marka'))).toBe(true)
  await expect(page.locator('html')).not.toHaveClass(/vilag-nyitva/)

  const a0 = await allapot(page)
  expect(a0.fazis).toBe('nyitva')
  await expect.poll(async () => (await allapot(page)).kepkockak, { timeout: 5_000 }).toBeGreaterThan(a0.kepkockak)

  const stilus = await page.evaluate(() => {
    const r = document.querySelector('.vilag')!
    const d = (s: string): string => getComputedStyle(r.querySelector(s)!).display
    return {
      pointerEvents: getComputedStyle(r).pointerEvents,
      fej: d('.vilag-fej'),
      als: d('.vilag-als'),
      iker: d('.vilag-iker'),
      toltes: d('.vilag-toltes'),
    }
  })
  expect(stilus).toEqual({
    pointerEvents: 'none',
    fej: 'none',
    als: 'none',
    iker: 'none',
    toltes: 'none',
  })
})

test('background mode takes no input: the wheel scrolls the page and Escape does not close it', async ({ page }) => {
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  await page.mouse.move(400, 300)
  await page.mouse.wheel(0, 600)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  expect((await allapot(page)).p).toBe(0)

  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  expect((await allapot(page)).nyitott).toBe(true)
  expect(await page.evaluate(() => window.__bezarva)).toEqual([])
})

test('the page drives the route with allit', async ({ page }) => {
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  // the works chapter's first stop (src/vilag/idovonal.ts: its rest position)
  await page.evaluate(() => window.__v.allit(0.5, true))
  await expect
    .poll(async () => {
      const a = await allapot(page)
      return Math.abs(a.p - 0.5) < 0.001 && a.fejezet === 'munkak'
    })
    .toBe(true)

  await page.evaluate(() => window.__v.allit(1))
  await expect.poll(async () => (await allapot(page)).p, { timeout: 10_000 }).toBeGreaterThan(0.99)
})

test('nyugodt and hang through the API', async ({ page }) => {
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  await page.evaluate(() => window.__v.nyugodt(true))
  expect((await allapot(page)).nyugodt).toBe(true)

  await page.evaluate(() => window.__v.nyugodt(false))
  expect((await allapot(page)).nyugodt).toBe(false)

  const on = await page.evaluate(() => window.__v.hang(true))
  expect(typeof on).toBe('boolean')
  expect((await allapot(page)).hang).toBe(on)

  const off = await page.evaluate(() => window.__v.hang(false))
  expect(off).toBe(false)
  expect((await allapot(page)).hang).toBe(false)
})

// What the ear gets, measured at the output: a tap before the destination (an analyser) reads the real signal; a counter on `createOscillator` counts the notes (three oscillators each).
// The audio clock is real time, so this proves wiring and silence, not taste: the sound itself was judged by the owner on the listening page.
interface HangFigyelo {
  oszcillatorok: number
  elemzo: AnalyserNode | null
}

test('the sound plucks notes only while the camera moves: a still world and a key that is off are silent at the output', async ({ page }) => {
  await page.addInitScript(() => {
    const f: HangFigyelo = { oszcillatorok: 0, elemzo: null }
    ;(window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo = f
    const eredetiOszc = BaseAudioContext.prototype.createOscillator
    BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) {
      f.oszcillatorok++
      return eredetiOszc.call(this)
    }
    const csatol = AudioNode.prototype.connect as unknown as (...a: unknown[]) => unknown
    AudioNode.prototype.connect = function (this: AudioNode, ...a: unknown[]) {
      if (a[0] instanceof AudioDestinationNode && !f.elemzo) {
        f.elemzo = this.context.createAnalyser()
        f.elemzo.fftSize = 2048
        csatol.call(this, f.elemzo)
      }
      return csatol.apply(this, a)
    } as unknown as typeof AudioNode.prototype.connect
  })
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())
  const oszcillatorok = () => page.evaluate(() => (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.oszcillatorok)
  /** The largest sample the output showed over `ms` milliseconds (sampled every 25 ms: a note rings for seconds). */
  const csucs = (ms: number) =>
    page.evaluate(async (ido) => {
      const f = (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo
      const adat = new Float32Array(2048)
      let max = 0
      const vege = performance.now() + ido
      while (performance.now() < vege) {
        if (f.elemzo) {
          f.elemzo.getFloatTimeDomainData(adat)
          for (const x of adat) max = Math.max(max, Math.abs(x))
        }
        await new Promise((r) => setTimeout(r, 25))
      }
      return max
    }, ms)

  expect(await page.evaluate(() => window.__v.hang(true)), 'the browser makes an audio context').toBe(true)
  expect(await csucs(1500), 'the key is on but the camera stands still: silence').toBeLessThan(1e-4)
  expect(await oszcillatorok(), 'no note without motion').toBe(0)

  await page.evaluate(() => window.__v.allit(0.3))
  const jatek = await csucs(5000)
  expect(jatek, 'a moving camera is heard').toBeGreaterThan(2e-3)
  expect(jatek, 'and stays soft (the master level is matched to the old sound)').toBeLessThan(0.35)
  expect(await oszcillatorok(), 'a note is three oscillators, and at least one note was plucked').toBeGreaterThanOrEqual(3)
  expect((await oszcillatorok()) % 3).toBe(0)

  // the camera has arrived: the last notes ring out (a note dies in about 2.6 s, its room in about 2 s more) and then nothing is left running
  await expect.poll(() => csucs(400), { timeout: 20_000, intervals: [500] }).toBeLessThan(5e-4)
  const jegyezve = await oszcillatorok()
  expect(await csucs(1500), 'a still world stays silent').toBeLessThan(5e-4)
  expect(await oszcillatorok(), 'and plucks nothing').toBe(jegyezve)

  // the key off: moving again makes no note and no sound
  expect(await page.evaluate(() => window.__v.hang(false))).toBe(false)
  await page.evaluate(() => window.__v.allit(0))
  expect(await csucs(4000), 'key off: silence while moving').toBeLessThan(5e-4)
  expect(await oszcillatorok(), 'key off: no note').toBe(jegyezve)
})

test('a switch to reduced motion closes the background world with reason mozgas', async ({ page }) => {
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect
    .poll(async () => ({
      bezarva: await page.evaluate(() => window.__bezarva),
      nyitott: (await allapot(page)).nyitott,
    }))
    .toEqual({ bezarva: ['mozgas'], nyitott: false })
})

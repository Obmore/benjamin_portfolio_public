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

// What the ear gets, measured at the output: a tap before the destination (an analyser) reads the real signal; a counter on `createOscillator` shows that the bed has no tone at all (nothing that can beat or glide),
// and a counter on `createBufferSource` shows the voices (two room-tone noises, then the recording once it has loaded).
// The audio clock is real time, so this proves wiring and silence, not taste: the sound itself was judged by the owner on the listening pages.
interface HangFigyelo {
  oszcillatorok: number
  forrasok: number
  elemzo: AnalyserNode | null
}

async function figyeloBeszur(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const f: HangFigyelo = { oszcillatorok: 0, forrasok: 0, elemzo: null }
    ;(window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo = f
    const eredetiOszc = BaseAudioContext.prototype.createOscillator
    BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) {
      f.oszcillatorok++
      return eredetiOszc.call(this)
    }
    const eredetiForras = BaseAudioContext.prototype.createBufferSource
    BaseAudioContext.prototype.createBufferSource = function (this: BaseAudioContext) {
      f.forrasok++
      return eredetiForras.call(this)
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
}

const oszcillatorok = (page: Page) => page.evaluate(() => (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.oszcillatorok)
const forrasok = (page: Page) => page.evaluate(() => (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.forrasok)
const orak = (page: Page) => page.evaluate(() => (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.elemzo?.context.state ?? null)
/** The largest sample the output showed over `ms` milliseconds (sampled every 25 ms). */
const csucs = (page: Page, ms: number) =>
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

/** Every request for the recording this page makes (the file is public/vilag/patak-<hash>.mp3). */
function patakKerelmek(page: Page): string[] {
  const lista: string[] = []
  page.on('request', (r) => {
    if (/\/vilag\/patak-[0-9a-f]{8}\.mp3$/.test(new URL(r.url()).pathname)) lista.push(r.url())
  })
  return lista
}

test('the sound is one constant soft bed: nothing before the key, audible whether or not the camera moves, silent and stopped when the key goes off', async ({ page }) => {
  await figyeloBeszur(page)
  const kerelmek = patakKerelmek(page)
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  expect(await csucs(page, 600), 'before the key there is no audio graph at all').toBe(0)
  expect(await oszcillatorok(page)).toBe(0)
  expect(kerelmek, 'the recording is not asked for before the key').toHaveLength(0)

  expect(await page.evaluate(() => window.__v.hang(true)), 'the browser makes an audio context').toBe(true)
  expect(await oszcillatorok(page), 'a noise bed: no oscillator, so no tone, no beating, no glide').toBe(0)
  await expect.poll(() => csucs(page, 500), { timeout: 10_000, intervals: [250] }).toBeGreaterThan(2e-3)
  const allo = await csucs(page, 3000)
  expect(allo, 'the camera stands still and the bed is heard').toBeGreaterThan(2e-3)
  expect(allo, 'and stays soft (about -36 LUFS: a peak of 0.06 at full level)').toBeLessThan(0.15)
  await page.evaluate(() => window.__v.allit(0.3))
  const mozog = await csucs(page, 3000)
  expect(mozog, 'a moving camera hears the same bed').toBeGreaterThan(2e-3)
  expect(mozog).toBeLessThan(0.15)
  expect(await oszcillatorok(page), 'nothing is made per note or per frame while it plays').toBe(0)

  // the key off: the output fades to silence and the audio clock stops, moving or not
  expect(await page.evaluate(() => window.__v.hang(false))).toBe(false)
  await expect.poll(() => csucs(page, 400), { timeout: 10_000, intervals: [500] }).toBeLessThan(5e-4)
  await expect.poll(() => orak(page), { timeout: 10_000, intervals: [500] }).toBe('suspended')
  await page.evaluate(() => window.__v.allit(0))
  expect(await csucs(page, 2000), 'key off: silence while moving').toBeLessThan(5e-4)

  // the key on again: the same bed wakes
  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => csucs(page, 500), { timeout: 10_000, intervals: [250] }).toBeGreaterThan(2e-3)
  expect(await orak(page)).toBe('running')
  expect(await oszcillatorok(page), 'still no oscillator').toBe(0)
})

test('the recording under the bed: asked for only after the key, once, played in a loop, and kept across key off and on', async ({ page }) => {
  await figyeloBeszur(page)
  const kerelmek = patakKerelmek(page)
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())
  expect(kerelmek, 'the recording is not asked for before the key').toHaveLength(0)

  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => forrasok(page), { timeout: 20_000, intervals: [250], message: 'two room-tone noises, then the recording: three buffer sources' }).toBe(3)
  expect(kerelmek, 'asked for once').toHaveLength(1)
  const allo = await csucs(page, 3000)
  expect(allo, 'the bed with the recording is heard').toBeGreaterThan(2e-3)
  expect(allo, 'and is as soft as the bed alone').toBeLessThan(0.15)

  // off and on again: the recording is kept, not fetched again, and not started a second time
  expect(await page.evaluate(() => window.__v.hang(false))).toBe(false)
  await expect.poll(() => orak(page), { timeout: 10_000, intervals: [500] }).toBe('suspended')
  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => csucs(page, 500), { timeout: 10_000, intervals: [250] }).toBeGreaterThan(2e-3)
  expect(kerelmek, 'still asked for once').toHaveLength(1)
  expect(await forrasok(page), 'still three sources').toBe(3)
})

test('a recording that cannot be fetched changes nothing the visitor can hear except that it is absent: the room tone plays on, no error, and the next key press tries again', async ({ page }) => {
  await figyeloBeszur(page)
  const hibak: string[] = []
  page.on('pageerror', (e) => hibak.push(e.message))
  await page.route(/\/vilag\/patak-[0-9a-f]{8}\.mp3$/, (r) => r.fulfill({ status: 404, body: 'gone' }))
  const kerelmek = patakKerelmek(page)
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => kerelmek.length, { timeout: 10_000, intervals: [250] }).toBe(1)
  const allo = await csucs(page, 4000)
  expect(allo, 'the room tone is heard at full level').toBeGreaterThan(2e-3)
  expect(await forrasok(page), 'the two noises only').toBe(2)

  expect(await page.evaluate(() => window.__v.hang(false))).toBe(false)
  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => kerelmek.length, { timeout: 10_000, intervals: [250] }).toBe(2)
  expect(await forrasok(page), 'still the two noises only').toBe(2)
  expect(hibak, 'a failed recording raises no page error').toEqual([])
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

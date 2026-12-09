import { expect, test, type Page } from '@playwright/test'
import type { Allapot, Beallitas, BezarOk, Vilag } from '../src/vilag/tipusok'
import { vilagFajl } from './vilag-fajl'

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

const vilagUrl = (): string => vilagFajl()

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

// What the ear gets, measured at the output: a tap before the destination (an analyser) reads the real signal; a counter on `createOscillator` shows that the sound has no synthesised tone at all, and a hook on
// `createBufferSource` counts the voices and keeps them, so that the loop settings of the music can be read (the loop and its seam parameters).
// The audio clock is real time, so this proves wiring, loop and silence, not taste: the music itself was judged by the owner on the listening page.
interface HangFigyelo {
  oszcillatorok: number
  forrasok: number
  lista: AudioBufferSourceNode[]
  elemzo: AnalyserNode | null
}

async function figyeloBeszur(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const f: HangFigyelo = { oszcillatorok: 0, forrasok: 0, lista: [], elemzo: null }
    ;(window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo = f
    const eredetiOszc = BaseAudioContext.prototype.createOscillator
    BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) {
      f.oszcillatorok++
      return eredetiOszc.call(this)
    }
    const eredetiForras = BaseAudioContext.prototype.createBufferSource
    BaseAudioContext.prototype.createBufferSource = function (this: BaseAudioContext) {
      const forras = eredetiForras.call(this)
      f.forrasok++
      f.lista.push(forras)
      return forras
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
/** The loop settings of every buffer source the sound made: whether it loops, from where to where (seconds), and how long its buffer is. */
const forrasAdatok = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.lista.map((s) => ({ loop: s.loop, loopStart: s.loopStart, loopEnd: s.loopEnd, hossz: s.buffer?.duration ?? 0 })),
  )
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

/** Every request for the music this page makes (the file is public/vilag/zene-<hash>.mp3). */
function zeneKerelmek(page: Page): string[] {
  const lista: string[] = []
  page.on('request', (r) => {
    if (/\/vilag\/zene-[0-9a-f]{8}\.mp3$/.test(new URL(r.url()).pathname)) lista.push(r.url())
  })
  return lista
}

test('the sound is one constant soft loop: nothing before the key, the file asked for once after it, audible whether or not the camera moves, silent and stopped when the key goes off', async ({ page }) => {
  await figyeloBeszur(page)
  const kerelmek = zeneKerelmek(page)
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  expect(await csucs(page, 600), 'before the key there is no audio graph at all').toBe(0)
  expect(await oszcillatorok(page)).toBe(0)
  expect(kerelmek, 'the music is not asked for before the key').toHaveLength(0)

  expect(await page.evaluate(() => window.__v.hang(true)), 'the browser makes an audio context').toBe(true)
  await expect.poll(() => forrasok(page), { timeout: 20_000, intervals: [250], message: 'one buffer source: the music, once it has loaded' }).toBe(1)
  expect(kerelmek, 'asked for once').toHaveLength(1)
  expect(await oszcillatorok(page), 'no synthesised tone: nothing that can beat or glide').toBe(0)
  const [forras] = await forrasAdatok(page)
  expect(forras.loop, 'it loops').toBe(true)
  expect(forras.loopStart).toBe(0)
  expect(forras.hossz, 'the file is the 96 s loop and its 3 s continuation').toBeGreaterThan(98.5)
  expect(forras.hossz).toBeLessThan(99.5)
  expect(forras.loopEnd, 'and the loop ends where the continuation begins (96 s), so its seam is the cross-faded one').toBeGreaterThan(95.9)
  expect(forras.loopEnd).toBeLessThan(96.1)

  await expect.poll(() => csucs(page, 500), { timeout: 15_000, intervals: [250] }).toBeGreaterThan(1e-2)
  const allo = await csucs(page, 3000)
  expect(allo, 'the camera stands still and the music is heard').toBeGreaterThan(1e-2)
  expect(allo, 'and stays soft (1.5 sone: a peak of about 0.08 at the output)').toBeLessThan(0.2)
  await page.evaluate(() => window.__v.allit(0.3))
  const mozog = await csucs(page, 3000)
  expect(mozog, 'a moving camera hears the same music').toBeGreaterThan(1e-2)
  expect(mozog).toBeLessThan(0.2)
  expect(await forrasok(page), 'nothing is made per note or per frame while it plays').toBe(1)
  expect(await oszcillatorok(page)).toBe(0)

  // the key off: the output fades to silence and the audio clock stops, moving or not
  expect(await page.evaluate(() => window.__v.hang(false))).toBe(false)
  await expect.poll(() => csucs(page, 400), { timeout: 10_000, intervals: [500] }).toBeLessThan(5e-4)
  await expect.poll(() => orak(page), { timeout: 10_000, intervals: [500] }).toBe('suspended')
  await page.evaluate(() => window.__v.allit(0))
  expect(await csucs(page, 2000), 'key off: silence while moving').toBeLessThan(5e-4)

  // the key on again: the same loop wakes, not fetched and not started a second time
  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => csucs(page, 500), { timeout: 10_000, intervals: [250] }).toBeGreaterThan(1e-2)
  expect(await orak(page)).toBe('running')
  expect(kerelmek, 'still asked for once').toHaveLength(1)
  expect(await forrasok(page), 'still one source').toBe(1)

  // the seam is the cross-faded one: the buffer in the loop is the file decoded, with its first 3 s equal-power cross-faded into the 3 s after the loop's end (read last: it fetches the file once more by itself)
  const sauma = await page.evaluate(async (url) => {
    const b = (window as unknown as { __hangFigyelo: HangFigyelo }).__hangFigyelo.lista[0]!.buffer!
    const nyers = await new OfflineAudioContext(b.numberOfChannels, 1, b.sampleRate).decodeAudioData(await (await fetch(url)).arrayBuffer())
    const fed = Math.floor(b.sampleRate * 3)
    const n = b.length - fed
    const keverve = (i: number) => {
      const k = ((i + 0.5) / fed) * (Math.PI / 2)
      return nyers.getChannelData(0)[i]! * Math.sin(k) + nyers.getChannelData(0)[n + i]! * Math.cos(k)
    }
    const i = Math.floor(fed / 2)
    return { hossz: nyers.length === b.length, kozepe: b.getChannelData(0)[i]! - keverve(i), eleje: b.getChannelData(0)[5]! - keverve(5), kivul: b.getChannelData(0)[n >> 1]! - nyers.getChannelData(0)[n >> 1]! }
  }, kerelmek[0]!)
  expect(sauma.hossz, 'the buffer is the whole decoded file (the overlap is read from its end)').toBe(true)
  expect(Math.abs(sauma.kozepe), 'in the middle of the overlap the buffer is the equal-power cross-fade').toBeLessThan(1e-6)
  expect(Math.abs(sauma.eleje)).toBeLessThan(1e-6)
  expect(sauma.kivul, 'outside the overlap the file is untouched').toBe(0)
})

test('a music file that cannot be fetched leaves the sound silent, puts the key back to off and raises no error, and the next key press asks again', async ({ page }) => {
  await figyeloBeszur(page)
  const hibak: string[] = []
  page.on('pageerror', (e) => hibak.push(e.message))
  await page.route(/\/vilag\/zene-[0-9a-f]{8}\.mp3$/, (r) => r.fulfill({ status: 404, body: 'gone' }))
  const kerelmek = zeneKerelmek(page)
  await keszit(page)
  await page.evaluate(() => window.__v.megnyit())

  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => kerelmek.length, { timeout: 10_000, intervals: [250] }).toBe(1)
  expect(await csucs(page, 3000), 'nothing plays').toBeLessThan(5e-4)
  expect(await forrasok(page), 'and no source was made').toBe(0)

  // the key does not stay "on" over silence: it falls back to off by itself, and the next press (not a press that turns it off first) asks again
  await expect.poll(async () => (await allapot(page)).hang, { timeout: 10_000, intervals: [250] }).toBe(false)
  expect(await page.evaluate(() => window.__v.hang(true))).toBe(true)
  await expect.poll(() => kerelmek.length, { timeout: 10_000, intervals: [250] }).toBe(2)
  await expect.poll(async () => (await allapot(page)).hang, { timeout: 10_000, intervals: [250] }).toBe(false)
  expect(await forrasok(page), 'still silent').toBe(0)
  expect(hibak, 'a failed file raises no page error').toEqual([])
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

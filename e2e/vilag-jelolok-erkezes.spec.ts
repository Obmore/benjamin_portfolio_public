import { expect, test, type Page } from '@playwright/test'
import { teny } from '../src/content/munkak'
import { MUNKA_PIHENO } from '../src/vilag/idovonal'
import { ERKEZES, MEGALLOK, MEGALLO_P, munkaHely, munkaPihenoHely, munkaSetan, type MegalloId } from '../src/site/vilag-fooldal/utvonal'

// The markers wait for the camera (owner 2026-12-09, "elő se kellene még jönnie", a screenshot at 1246 x 796: half way from Eset to Bizonyíték the wall was still forming and the open area's two works
// stood at the picture's right edge, ring over ring). The page names the next stop half way between two anchors; the markers show only once the world's camera is near the stop (utvonal.ts
// `megerkezett`: within ERKEZES.be of the way to the neighbour, gone past ERKEZES.ki) and go again once it has left. The camera's place, not the scroll's: the scroll lands at once, the camera eases after it.
// One world load at the owner's window size: every frame of the camera's path from Eset through Bizonyíték and Menetrend toward Kapcsolat is logged in the page (the camera's place, the stop, whether any
// marker shows, the lit tags' boxes and the docked label's box), and no frame may show a marker while the camera is away from the stop, or two lit tags (or a tag and the label) over each other.
// Then the half-way picture of the screenshot again at 1440 x 900. Chromium on SwiftShader, the world admitted through the CI hook, as in e2e/vilag-jelolok.spec.ts; numbers, never pixels.
// At Bizonyíték the works walk counts as the stop from its first screen's rest on (owner 2026-12-10, "elsőnél nincs is semmi hozzárendelve", utvonal.ts `munkaSetan`): the camera has stopped flying in
// there and the station has formed. Half way it is still flying in (the walk begins a little past the page's stop change), so the 12-09 picture stays without markers.
test.describe.configure({ timeout: 600_000 })

type Doboz = { x0: number; y0: number; x1: number; y1: number }
interface Kocka {
  p: number
  megallo: string
  jelolo: boolean
  cimkek: { id: string; d: Doboz }[]
  cimke: Doboz | null
}

/** The way from stop `id` to its neighbour on the side of `p` (the share `ERKEZES` is of). */
const ut = (id: MegalloId, p: number): number => {
  const i = MEGALLOK.indexOf(id)
  const szomszed = p < MEGALLO_P[id] ? MEGALLOK[i - 1] : MEGALLOK[i + 1]
  return szomszed ? Math.abs(MEGALLO_P[szomszed] - MEGALLO_P[id]) : 0
}
/** Whether the camera at `p` is within share `ar` of the way to the neighbour, around stop `id`. */
const kozel = (id: MegalloId, p: number, ar: number): boolean => Math.abs(p - MEGALLO_P[id]) <= ar * ut(id, p) + 1e-6
/** The share of the way from Eset to Bizonyíték just past the page's stop change (half way) and short of the works walk's first rest, where the camera still flies in. */
const ELSO_ELOTT = 0.51

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The scroll offset of each stop's anchor: a jump to it (the page's own), read once the page names the stop and the smooth scroll has stopped (it can take a frame or two to start). */
async function horgonyY(page: Page, id: MegalloId): Promise<number> {
  await page.evaluate((m) => window.__vilagFooldal!.ugrik(m), id)
  let elozo = -1
  let y = -2
  await expect
    .poll(
      async () => {
        elozo = y
        const most = await page.evaluate(() => ({ y: Math.round(window.scrollY), m: window.__vilagFooldal!.aktualis() }))
        y = most.y
        return most.m === id && y === elozo
      },
      { timeout: 30_000, intervals: [300] },
    )
    .toBe(true)
  return y
}

/** Scrolls at once to `y` (the camera eases after it) and waits until the camera rests. */
async function ide(page: Page, y: number): Promise<number> {
  await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), Math.round(y))
  // three reads 300 ms apart agree (a software-rendered frame can take 0.2 s: two reads could fall between two frames of a camera still on its way)
  const p3: number[] = []
  await expect
    .poll(
      async () => {
        p3.push(await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().p))
        const s = p3.slice(-3)
        return s.length === 3 && Math.max(...s) - Math.min(...s) < 1e-5
      },
      { timeout: 60_000, intervals: [300] },
    )
    .toBe(true)
  const p = p3[p3.length - 1]
  // the layer places on the frame after the world's
  await page.waitForTimeout(300)
  return p!
}

/** Whether any marker shows now. */
const latszik = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const g = document.querySelector<HTMLElement>('body > .vf-jelolok')
    // `data-mozog`: the camera is on its way and the layer is out of sight (it stays in the page)
    return !!g && !g.hidden && !g.hasAttribute('data-mozog') && [...g.querySelectorAll<HTMLElement>('.vf-jelolo')].some((e) => !e.hidden)
  })

/** Starts the frame log: one entry per animation frame until `naplo` is read. */
const naploIndit = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const w = window as unknown as { __erkezesNaplo: unknown[]; __erkezesFut: boolean }
    w.__erkezesNaplo = []
    w.__erkezesFut = true
    const doboz = (e: Element): { x0: number; y0: number; x1: number; y1: number } => {
      const r = e.getBoundingClientRect()
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }
    }
    const kocka = (): void => {
      if (!w.__erkezesFut) return
      const f = window.__vilagFooldal
      const a = f?.vilag()?.allapot()
      const g = document.querySelector<HTMLElement>('body > .vf-jelolok')
      const lathatok = g && !g.hidden && !g.hasAttribute('data-mozog') ? [...g.querySelectorAll<HTMLElement>('.vf-jelolo')].filter((e) => !e.hidden) : []
      const cimke = document.querySelector('.vf-cimke[data-cimke="be"]:not([data-szellem])')
      if (a && f)
        w.__erkezesNaplo.push({
          p: a.p,
          megallo: f.aktualis(),
          jelolo: lathatok.length > 0,
          cimkek: lathatok
            .map((e) => ({ id: e.dataset.munka ?? '', c: e.querySelector('.vf-jelolo-cimke') }))
            .filter((x): x is { id: string; c: Element } => !!x.c && getComputedStyle(x.c).opacity !== '0')
            .map((x) => ({ id: x.id, d: doboz(x.c) })),
          cimke: cimke ? doboz(cimke) : null,
        })
      requestAnimationFrame(kocka)
    }
    requestAnimationFrame(kocka)
  })

const naplo = (page: Page): Promise<Kocka[]> =>
  page.evaluate(() => {
    const w = window as unknown as { __erkezesNaplo: unknown[]; __erkezesFut: boolean }
    w.__erkezesFut = false
    return w.__erkezesNaplo as never
  })

/** Two boxes cover each other (more than half a pixel each way). */
const fedi = (a: Doboz, b: Doboz): boolean => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5

test('markers show only while the camera is at the stop, never on its way, and no two lit tags cover each other', async ({ page }) => {
  await page.setViewportSize({ width: 1246, height: 796 })
  await vilagNyit(page)
  // the anchors (scroll offsets) of the stops on the way, read before the log starts
  const y = {
    honlap: await horgonyY(page, 'honlap'),
    bizonyitek: await horgonyY(page, 'bizonyitek'),
    bizalom: await horgonyY(page, 'bizalom'),
    kapcsolat: await horgonyY(page, 'kapcsolat'),
  }
  const kozott = (a: number, b: number, t: number): number => a + (b - a) * t
  await ide(page, y.honlap)
  await naploIndit(page)

  // the screenshot: just past half way from Eset to Bizonyíték the page names Bizonyíték, the camera rests half way, still flying in to the wall: no marker
  let p = await ide(page, kozott(y.honlap, y.bizonyitek, ELSO_ELOTT))
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('bizonyitek')
  expect(kozel('bizonyitek', p, ERKEZES.ki)).toBe(false)
  expect(munkaSetan(p)).toBe(false)
  expect(await latszik(page), 'no marker half way to Bizonyíték').toBe(false)
  // the walk's first screen (the QR-code manual, which no area of the label lists): its own marker with its tag lit, and no work of the open area waits at the picture's edge
  // (aimed at the middle of that rest: the scroll-to-place mapping is near linear between two anchors, not exact)
  const elsoPiheno = munkaHely(0) + (MUNKA_PIHENO / 2) * (munkaHely(1) - munkaHely(0))
  p = await ide(page, kozott(y.honlap, y.bizonyitek, (elsoPiheno - MEGALLO_P.honlap) / (MEGALLO_P.bizonyitek - MEGALLO_P.honlap)))
  expect(munkaPihenoHely(p), `p ${p} rests at the first screen`).toBe(0)
  await expect.poll(() => latszik(page), { timeout: 30_000 }).toBe(true)
  const kezikonyv = page.locator('.vf-jelolo[data-munka="kezikonyv"][data-fokusz]:not([hidden])')
  await expect(kezikonyv).toHaveCount(1)
  // its words are the work's own (content/munkak.ts), its tag is lit, and its link goes on in this tab (→)
  await expect(kezikonyv.locator('.vf-jelolo-nev')).toHaveText(teny('kezikonyv').nev)
  await expect(kezikonyv.locator('.vf-jelolo-fajta')).toHaveText(teny('kezikonyv').fajta)
  await expect(kezikonyv.locator('.vf-jelolo-cimke')).toHaveCSS('opacity', '1')
  await expect(kezikonyv).not.toHaveAttribute('data-kulso', '')
  await expect(page.locator('.vf-jelolo[data-szelen]:not([hidden])')).toHaveCount(0)
  // at the stop: the open area's works show
  p = await ide(page, y.bizonyitek)
  expect(Math.abs(p - MEGALLO_P.bizonyitek)).toBeLessThan(0.002)
  await expect.poll(() => latszik(page), { timeout: 30_000 }).toBe(true)
  await expect(page.locator('.vf-jelolo[data-nyitott]:not([hidden])')).toHaveCount(2)
  // leaving toward Menetrend: gone before the page names the next stop, and none while the page names Menetrend half way
  await ide(page, kozott(y.bizonyitek, y.bizalom, 0.45))
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('bizonyitek')
  expect(await latszik(page), 'gone once the camera has left Bizonyíték').toBe(false)
  p = await ide(page, kozott(y.bizonyitek, y.bizalom, 0.55))
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('bizalom')
  expect(await latszik(page), 'no marker half way to Menetrend').toBe(false)
  // at Menetrend: the five steps and the exit's two ways
  await ide(page, y.bizalom)
  await expect.poll(() => latszik(page), { timeout: 30_000 }).toBe(true)
  await expect(page.locator('.vf-jelolo:not([hidden])')).toHaveCount(7)
  // on toward Kapcsolat: gone
  await ide(page, kozott(y.bizalom, y.kapcsolat, 0.3))
  expect(await latszik(page), 'gone once the camera has left Menetrend').toBe(false)
  // and back up in one jump from Kapcsolat's way to Bizonyíték (the camera trails the scroll across Menetrend): only near the stops
  await ide(page, y.bizonyitek)
  await expect.poll(() => latszik(page), { timeout: 30_000 }).toBe(true)

  const k = await naplo(page)
  expect(k.length, 'the log has frames').toBeGreaterThan(40)
  // every frame with a marker: the camera is near the page's stop, within `ki` (the markers come with the layer's next placement, but they go in the very frame the world hands over a camera that has
  // left; the world rounds the place it hands over to 1e-4, hence the hair of slack)
  const hibak: string[] = []
  for (let i = 0; i < k.length; i++) {
    const f = k[i]!
    if (f.jelolo) {
      const id = f.megallo as MegalloId
      const ott = (id === 'bizonyitek' || id === 'bizalom') && (kozel(id, f.p, ERKEZES.ki + 0.005) || (id === 'bizonyitek' && munkaSetan(f.p, true)))
      if (!ott) hibak.push(`frame ${i}: marker at ${id}, camera at ${f.p.toFixed(4)}`)
    }
    for (let a = 0; a < f.cimkek.length; a++) {
      for (let b = a + 1; b < f.cimkek.length; b++) if (fedi(f.cimkek[a]!.d, f.cimkek[b]!.d)) hibak.push(`frame ${i}: tags ${f.cimkek[a]!.id} and ${f.cimkek[b]!.id} cover each other (camera at ${f.p.toFixed(4)})`)
      if (f.cimke && fedi(f.cimkek[a]!.d, f.cimke)) hibak.push(`frame ${i}: tag ${f.cimkek[a]!.id} covers the docked label (camera at ${f.p.toFixed(4)}, tag ${JSON.stringify(f.cimkek[a]!.d)}, label ${JSON.stringify(f.cimke)})`)
    }
  }
  expect(hibak, hibak.slice(0, 12).join('\n')).toEqual([])
  // the log saw both: frames with markers (at the stops) and frames of the page's marker stops without (on the way)
  expect(k.some((f) => f.jelolo)).toBe(true)
  expect(k.some((f) => !f.jelolo && (f.megallo === 'bizonyitek' || f.megallo === 'bizalom'))).toBe(true)

  // the screenshot's picture at 1440 x 900: a resize keeps the visitor's place on the route; half way to Bizonyíték again, no marker
  await page.setViewportSize({ width: 1440, height: 900 })
  const y2 = { honlap: await horgonyY(page, 'honlap'), bizonyitek: await horgonyY(page, 'bizonyitek') }
  await ide(page, y2.honlap)
  await ide(page, kozott(y2.honlap, y2.bizonyitek, ELSO_ELOTT))
  expect(await page.evaluate(() => window.__vilagFooldal!.aktualis())).toBe('bizonyitek')
  expect(await latszik(page), 'no marker half way to Bizonyíték at 1440 x 900').toBe(false)
  await ide(page, y2.bizonyitek)
  await expect.poll(() => latszik(page), { timeout: 30_000 }).toBe(true)
})

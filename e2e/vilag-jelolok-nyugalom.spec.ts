import { expect, test, type Page } from '@playwright/test'
import { ALLOMAS_MUNKAK } from '../src/content/munkak'
import { MEGALLO_P, type MegalloId } from '../src/site/vilag-fooldal/utvonal'

// The markers stand still (owner 2026-12-09, four screenshots of the Munkák stop: "a munkák részen a zászlók bugosak még mindig, össze vissza jelennek meg!", and "Menetrend is kicsit flashelnek a
// kártyák"). The layer used to place every marker in every frame of the camera's way: the rings slid with the screens, the tags chose their sides afresh, the edge markers stacked at the picture's
// edge, a filled ring beside a hollow one. Now the layout is worked out once for each rest of the camera at the stop, and stays until the camera moves again; while it moves the layer is out of sight.
// One world load: the visitor scrolls with the wheel from Eset to Bizonyíték, moves the mouse over the world (it sways with the pointer), nudges the wheel a little at the stop, goes on to Menetrend, nudges again, and back up, at the owner's window size and at
// 1650 px. Every frame of the page is logged (the camera's place, the stop, the layer, every marker's place, side, ring and tag, the docked label), and checked: one marker per work, never two of one;
// a ring that is seen stands on its screen in that very frame (it rides on it as the world sways); while the layer is seen no tag changes sides and no edge marker moves; no ring on a ring, no lit tag on a lit tag or on the docked label;
// Menetrend's steps light up once per visit. Chromium on SwiftShader, the world admitted through the CI hook; numbers, never pixels.
test.describe.configure({ timeout: 900_000 })

type Doboz = { x0: number; y0: number; x1: number; y1: number }
interface Jel {
  id: string
  t: string
  o: string
  rejtett: boolean
  /** At the picture's edge (its screen is out of the picture), not on a screen. */
  szelen: boolean
  gyuru: Doboz
  cimke: Doboz | null
}
interface Kocka {
  ido: number
  p: number
  y: number
  megallo: string
  /** The layer is seen (in the page, not hidden, not on the way). */
  latszik: boolean
  /** The markers in the layer, and the works of the stop's label (one marker per work). */
  elemek: number
  egyedi: number
  sorok: number
  jelek: Jel[]
  /** The world's anchors of the stop's screens (nodes) in this frame: where the rings must stand. */
  horgonyok: Record<string, { x: number; y: number; x0: number; x1: number }>
  cimke: Doboz | null
  villan: number
}

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The scroll offset of a stop's anchor: the page's own jump, read once the page names the stop and the scroll has stopped. */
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

/** Waits until the camera rests: three reads 300 ms apart agree (a software-rendered frame can take 0.2 s). */
async function nyugszik(page: Page): Promise<void> {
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
}

/** Wheels from where the page is to scroll offset `cel`, 100 px a turn, `koz` ms apart (the camera eases behind the wheel, as for a visitor). */
async function gorget(page: Page, cel: number, koz = 120): Promise<void> {
  for (let i = 0; i < 200; i++) {
    const y = await page.evaluate(() => window.scrollY)
    const d = cel - y
    if (Math.abs(d) < 2) return
    await page.mouse.wheel(0, Math.sign(d) * Math.min(100, Math.abs(d)))
    await page.waitForTimeout(koz)
  }
}

/** Starts the frame log (one entry per animation frame of the page until `naplo` reads it). */
const naploIndit = (page: Page): Promise<void> =>
  page.evaluate((allomas: readonly string[]) => {
    const w = window as unknown as { __nyugNaplo: unknown[]; __nyugFut: boolean; __villan: number }
    w.__nyugNaplo = []
    w.__nyugFut = true
    w.__villan = 0
    const doboz = (e: Element): { x0: number; y0: number; x1: number; y1: number } => {
      const r = e.getBoundingClientRect()
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }
    }
    const kocka = (): void => {
      if (!w.__nyugFut) return
      const f = window.__vilagFooldal
      const a = f?.vilag()?.allapot()
      const g = document.querySelector<HTMLElement>('body > .vf-jelolok')
      if (g && g.dataset.nyugFigyel !== '1') {
        // Menetrend's steps light up when `data-villan` comes onto the layer (src/site/elemek/mikro-futtat.ts): every time it comes is counted
        g.dataset.nyugFigyel = '1'
        new MutationObserver((m) => {
          for (const r of m) if ((r.target as Element).hasAttribute('data-villan') && r.oldValue === null) w.__villan++
        }).observe(g, { attributes: true, attributeFilter: ['data-villan'], attributeOldValue: true })
      }
      const megallo = f?.aktualis() ?? ''
      const elemek = g ? [...g.querySelectorAll<HTMLElement>('.vf-jelolo')] : []
      const sorok = new Set([...document.querySelectorAll<HTMLElement>(`[data-vilag-megallo="${megallo}"] li[data-munka]`)].filter((e) => !e.closest('[data-szellem]')).map((e) => e.dataset.munka))
      // the works station shows every work, and a work no row lists has a marker of its own (owner 2026-12-10)
      if (megallo === 'bizonyitek') for (const id of allomas) sorok.add(id)
      const latszik = !!g && !g.hidden && !g.hasAttribute('data-mozog')
      const cimke = document.querySelector('.vf-cimke[data-cimke="be"]:not([data-szellem])')
      if (a && f)
        w.__nyugNaplo.push({
          ido: performance.now(),
          p: a.p,
          y: window.scrollY,
          megallo,
          latszik,
          elemek: elemek.length,
          egyedi: new Set(elemek.map((e) => e.dataset.munka)).size,
          sorok: sorok.size,
          jelek: elemek.map((e) => {
            const c = e.querySelector('.vf-jelolo-cimke')
            const lit = !e.hidden && !!c && Number(getComputedStyle(c).opacity) > 0.05
            return { id: e.dataset.munka ?? '', t: e.style.transform, o: e.dataset.oldal ?? '', rejtett: e.hidden, szelen: !!e.dataset.szelen, gyuru: doboz(e.querySelector('.vf-jelolo-gyuru')!), cimke: lit && c ? doboz(c) : null }
          }),
          horgonyok: Object.fromEntries((a.targyak.find((t) => t.id === megallo)?.reszek ?? []).filter((r) => r.horgony).map((r) => [r.id, { x: r.horgony!.x, y: r.horgony!.y, x0: r.doboz.x0, x1: r.doboz.x1 }])),
          cimke: cimke ? doboz(cimke) : null,
          villan: w.__villan,
        })
      requestAnimationFrame(kocka)
    }
    requestAnimationFrame(kocka)
  }, [...ALLOMAS_MUNKAK])

const naplo = (page: Page): Promise<Kocka[]> =>
  page.evaluate(() => {
    const w = window as unknown as { __nyugNaplo: unknown[]; __nyugFut: boolean }
    w.__nyugFut = false
    return w.__nyugNaplo as never
  })

/** Two boxes cover each other (more than half a pixel each way). */
const fedi = (a: Doboz, b: Doboz): boolean => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5

/** Every rule of the layer over a frame log; returns the faults (empty: none) and how many times the layer was seen at each stop (a run of frames in which it is seen). */
function ellenoriz(k: Kocka[]): { hibak: string[]; latasok: Record<string, number> } {
  const hibak: string[] = []
  const latasok: Record<string, number> = {}
  let futas: string | null = null
  let futasTol = 0
  for (let i = 0; i < k.length; i++) {
    const f = k[i]!
    const elozo = k[i - 1]
    const hol = `frame ${i} (${f.megallo}, scroll ${Math.round(f.y)}, camera ${f.p.toFixed(4)})`
    // one marker per work, and never two of one
    if (f.elemek > 0 && (f.megallo === 'bizonyitek' || f.megallo === 'bizalom')) {
      if (f.elemek !== f.sorok) hibak.push(`${hol}: ${f.elemek} markers for ${f.sorok} works`)
      if (f.egyedi !== f.elemek) hibak.push(`${hol}: ${f.elemek} markers but ${f.egyedi} works among them (a doubled marker)`)
    }
    if (!f.latszik) {
      // a showing that ends within 0.3 s while the camera was meant to rest is a blink (the visitor's rests here are longer than a second)
      if (futas !== null && f.ido - futasTol < 300) hibak.push(`${hol}: the layer showed for ${Math.round(f.ido - futasTol)} ms only (a blink)`)
      futas = null
      continue
    }
    // a ring that is seen stands on its screen: within 3 px of the world's anchor in this very frame (the camera may still ease by a sub-pixel, or walk where the wall stands still: the screens do not move);
    // a works screen whose middle is under the label or the rail has its ring on the part of its top edge that shows (jelolok-lap.ts `gyuruHely`): the anchor's height, inside the screen's width
    for (const j of f.jelek) {
      if (j.rejtett || j.szelen) continue
      const h = f.horgonyok[j.id]
      const cx = (j.gyuru.x0 + j.gyuru.x1) / 2
      const cy = (j.gyuru.y0 + j.gyuru.y1) / 2
      if (!h) hibak.push(`${hol}: the ring of ${j.id} is seen, its screen is not in the picture`)
      else if (Math.hypot(cx - h.x, cy - h.y) > 3 && !(Math.abs(cy - h.y) <= 3 && cx >= h.x0 && cx <= h.x1)) hibak.push(`${hol}: the ring of ${j.id} stands ${Math.hypot(cx - h.x, cy - h.y).toFixed(1)} px off its screen (camera ${elozo ? `${elozo.p.toFixed(4)} -> ` : ''}${f.p.toFixed(4)})`)
    }
    // (a ring rides on its screen as the world sways with the pointer: its place is the check above; an edge marker does not move at all)
    const kulcs = JSON.stringify(f.jelek.map((j) => [j.id, j.o, j.rejtett, j.szelen ? j.t : '']))
    if (futas === null) {
      latasok[f.megallo] = (latasok[f.megallo] ?? 0) + 1
      futasTol = f.ido
    }
    // while the layer is seen, no tag changes sides, no marker comes or goes, no edge marker moves
    else if (futas !== kulcs) hibak.push(`${hol}: the markers changed while seen: ${futas} -> ${kulcs}`)
    futas = kulcs
    const lathato = f.jelek.filter((j) => !j.rejtett)
    for (let a = 0; a < lathato.length; a++) {
      const ja = lathato[a]!
      for (let b = a + 1; b < lathato.length; b++) {
        const jb = lathato[b]!
        if (fedi(ja.gyuru, jb.gyuru)) hibak.push(`${hol}: rings of ${ja.id} and ${jb.id} on each other`)
        if (ja.cimke && jb.cimke && fedi(ja.cimke, jb.cimke)) hibak.push(`${hol}: tags of ${ja.id} and ${jb.id} cover each other`)
      }
      if (ja.cimke && f.cimke && fedi(ja.cimke, f.cimke)) hibak.push(`${hol}: the tag of ${ja.id} covers the docked label`)
    }
  }
  // Menetrend's steps light up once a visit (a run of frames at that stop), not again at every rest
  let i = 0
  while (i < k.length) {
    if (k[i]!.megallo !== 'bizalom') {
      i++
      continue
    }
    const tol = i
    while (i < k.length && k[i]!.megallo === 'bizalom') i++
    const db = k[i - 1]!.villan - (tol > 0 ? k[tol - 1]!.villan : 0)
    if (db > 1) hibak.push(`Menetrend's steps lit up ${db} times in one visit (frames ${tol}-${i - 1})`)
  }
  return { hibak, latasok }
}

/** The way the visitor goes: wheel to Bizonyíték, rest, nudge, on to Menetrend, rest, nudge, and back up to Bizonyíték and Eset. */
async function ut(page: Page, y: Record<'honlap' | 'bizonyitek' | 'bizalom', number>, meret: { width: number; height: number }): Promise<void> {
  const pihen = async (): Promise<void> => {
    await nyugszik(page)
    await page.waitForTimeout(800)
  }
  // the mouse goes over the world, clear of the label, the screens and the markers: the world sways with it (for 1.2 s after each move), the screens with their rings
  const ingat = async (): Promise<void> => {
    const { width: w, height: h } = meret
    const tol = await page.evaluate(() => performance.now())
    for (const [x, yy] of [
      [0.92 * w, h - 24],
      [0.92 * w, 0.16 * h],
      [0.55 * w, 0.16 * h],
      [0.92 * w, h - 24],
      [0.55 * w, h - 24],
    ]) {
      await page.mouse.move(Math.round(x), Math.round(yy), { steps: 6 })
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(1600)
    const ig = await page.evaluate(() => performance.now())
    await page.evaluate((s) => ((window as unknown as { __ingasok: number[][] }).__ingasok ??= []).push(s), [tol, ig])
  }
  await gorget(page, y.bizonyitek)
  await pihen()
  await ingat()
  for (const d of [100, 100, -200]) {
    await page.mouse.wheel(0, d)
    await pihen()
  }
  await gorget(page, y.bizalom)
  await pihen()
  await ingat()
  for (const d of [-100, 100]) {
    await page.mouse.wheel(0, d)
    await pihen()
  }
  await gorget(page, y.bizonyitek)
  await pihen()
  await gorget(page, y.honlap)
  await pihen()
}

for (const meret of [
  { width: 1246, height: 796 },
  { width: 1650, height: 928 },
]) {
  test(`markers at ${meret.width} x ${meret.height}: placed once at each rest of the camera, out of sight on its way, one per work, nothing over another`, async ({ page }) => {
    await page.setViewportSize(meret)
    await vilagNyit(page)
    const y = { honlap: await horgonyY(page, 'honlap'), bizonyitek: await horgonyY(page, 'bizonyitek'), bizalom: await horgonyY(page, 'bizalom') }
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y.honlap)
    await nyugszik(page)
    // the wheel turns over the floor of the world, clear of the label, the markers and the screens
    await page.mouse.move(Math.round(meret.width * 0.55), meret.height - 24)
    await naploIndit(page)
    await ut(page, y, meret)
    const k = await naplo(page)
    expect(k.length, 'the log has frames').toBeGreaterThan(100)
    // while the mouse moved over the world at a rest (Bizonyíték, Menetrend), the layer was seen in every frame: the sway is not the camera's way
    const ingasok = await page.evaluate(() => (window as unknown as { __ingasok: number[][] }).__ingasok)
    expect(ingasok).toHaveLength(2)
    for (const [tol, ig] of ingasok) {
      const kockak = k.filter((f) => f.ido >= tol! && f.ido <= ig!)
      expect(kockak.length).toBeGreaterThan(5)
      const ki = kockak.filter((f) => !f.latszik)
      expect(ki.length, `the layer was out of sight in ${ki.length} of ${kockak.length} frames while the mouse moved at ${kockak[0]!.megallo}`).toBe(0)
    }
    const { hibak, latasok } = ellenoriz(k)
    expect(hibak, hibak.slice(0, 12).join('\n')).toEqual([])
    // the markers did show at the rests: at Bizonyíték on the way down and on the way back up (a nudge that moves the screens a little keeps the showing), at Menetrend (where its line may stand
    // still through a nudge, one showing)
    expect(latasok.bizonyitek ?? 0, `the layer was seen ${latasok.bizonyitek ?? 0} times at Bizonyíték`).toBeGreaterThanOrEqual(2)
    expect(latasok.bizalom ?? 0, `the layer was seen ${latasok.bizalom ?? 0} times at Menetrend`).toBeGreaterThanOrEqual(1)
    // and the camera was seen moving through both stops with the layer out of sight
    expect(k.some((f) => f.megallo === 'bizonyitek' && !f.latszik && f.elemek > 0)).toBe(true)
    expect(MEGALLO_P.bizonyitek).toBeLessThan(MEGALLO_P.bizalom)
  })
}

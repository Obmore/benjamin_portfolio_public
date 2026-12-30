// The workbench at work on the line drawing (DESIGN.md section 3c, motion 13; the timing is src/site/asztal/epul.ts, shared with the 3D scene): the laptop builds the page, the plotter draws the
// plan. One standalone module, loaded by the home page's script (asztal.ts) after the page's load and only where the 3D scene is not coming (or did not come), so the first load does not carry it.
//
// The drawing in the page is the finished one. A play covers its two pictures with their own blank ground (pieces of the same picture files, so no colour and no word is made here), uncovers
// them in order, moves the plotter's two layers (rajz.ts, data-mozgo), and takes every cover off at the end. It runs once when most of the drawing is in view, and again, one half of it, when a
// mouse rests on the half's row in the parts list or the keyboard's focus comes to it. Reduced motion, SZÜNET and Save-Data: never; pressed during a play: the finished drawing at once.
import { KEP, KEP_MS, NYUGVO_MS, TERV, TERV_MS, kepAllapot, tervAllapot } from './asztal/epul'

type Resz = 'weboldal' | 'mernoki'
interface Jatek {
  hossz: number
  /** Puts the half into its state at `ms`. */
  all: (ms: number) => void
  /** Takes everything off: the finished drawing. */
  kesz: () => void
}

interface Doboz {
  x: number
  y: number
  w: number
  h: number
}

const NS = 'http://www.w3.org/2000/svg'
const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
const lap = document.querySelector<HTMLElement>('[data-hatter]') ?? document.body
const kapcsolat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
const engedett = () => mozoghat.matches && !kapcsolat?.saveData && lap.dataset.szunet !== 'be'

const rajz = document.querySelector<SVGSVGElement>('svg.rajz')
if (rajz) indit(rajz)

function uj<K extends keyof SVGElementTagNameMap>(nev: K, attr: Readonly<Record<string, string | number>>, szulo?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, nev)
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, String(v))
  szulo?.append(e)
  return e
}

/** A quad's covers: a layer in the picture's own pixels over the picture, and pieces of the picture in it. */
function reteg(svg: SVGSVGElement, resz: Resz, w: number, h: number) {
  const kepe = svg.querySelector(`[data-kepe="${resz}"]`)
  const url = kepe?.querySelector('image')?.getAttribute('href')
  if (!kepe || !url) return null
  const g = uj('g', { transform: `scale(${1 / w} ${1 / h})`, 'data-epul': resz })
  /** The picture's piece `honnan`, shown at `hova` (its own place by default). */
  const darab = (honnan: Doboz, hova: Doboz = honnan) => {
    const s = uj('svg', { preserveAspectRatio: 'none' }, g)
    uj('image', { href: url, width: w, height: h, preserveAspectRatio: 'none' }, s)
    const d = {
      hova: (b: Doboz) => {
        for (const [k, v] of [['x', b.x], ['y', b.y], ['width', Math.max(0, b.w)], ['height', Math.max(0, b.h)]] as const) s.setAttribute(k, String(v))
      },
      honnan: (b: Doboz) => s.setAttribute('viewBox', `${b.x} ${b.y} ${Math.max(0.01, b.w)} ${Math.max(0.01, b.h)}`),
      ero: (e: number) => s.setAttribute('opacity', e.toFixed(3)),
    }
    d.honnan(honnan)
    d.hova(hova)
    return d
  }
  return {
    g,
    darab,
    /** The picture's width on the screen, px. */
    szeles: () => kepe.getBoundingClientRect().width,
    ki: () => g.remove(),
    /** Lays the covers over the picture; true when they were not there yet. */
    be: () => {
      if (g.isConnected) return false
      // under what is written on the screen (rajz.ts, .r-elo), which comes with its own pieces
      kepe.insertBefore(g, kepe.querySelector('.r-elo'))
      return true
    },
  }
}
function laptop(svg: SVGSVGElement): Jatek | null {
  const r = reteg(svg, 'weboldal', KEP.w, KEP.h)
  if (!r) return null
  const bal = r.darab(KEP.ures, KEP.bal)
  const jobb = r.darab(KEP.ures, KEP.jobb)
  const semmi = { x: 0, y: 0, w: 0, h: 0 }
  // the source: the whole rows in one piece, the row being typed in another
  const sorok = r.darab(semmi)
  const sor = r.darab(semmi)
  const kurzor = r.darab(KEP.kurzor)
  // the outlines: 4 of the picture's pixels to each side (a hair more than in the scene, which is larger), never under a screen pixel on a small drawing
  const vastag = () => Math.max(8, 1.1 * (KEP.w / Math.max(1, r.szeles())))
  const elemek = KEP.elemek.map((e) => r.darab(e))
  const elo = [...svg.querySelectorAll('[data-elo]')]
  const vaz = KEP.elemek.map(({ x, y, w, h }) => uj('rect', { class: 'r-vaz', x, y, width: w, height: h, pathLength: 1 }, r.g))
  return {
    hossz: KEP_MS,
    all: (ms) => {
      const a = kepAllapot(ms)
      if (r.be()) for (const v of vaz) v.setAttribute('stroke-width', vastag().toFixed(1))
      bal.ero(a.takar)
      jobb.ero(a.takar * (1 - a.alap))
      const y = KEP.kod.y + a.sor * KEP.kod.sor
      const egesz = { x: 0, y: KEP.bal.y, w: KEP.bal.w, h: y - KEP.bal.y }
      const reszben = { x: 0, y, w: a.x, h: KEP.kod.sor }
      sorok.honnan(egesz)
      sorok.hova(egesz)
      sor.honnan(reszben)
      sor.hova(reszben)
      if (a.kurzor) kurzor.hova({ ...KEP.kurzor, ...a.kurzor })
      kurzor.ero(a.kurzor ? a.takar : 0)
      a.elemek.forEach((e, i) => elemek[i].ero(e))
      for (const e of elo) e.setAttribute('opacity', Math.max(1 - a.takar, a.elemek[Number(e.getAttribute('data-elo'))]).toFixed(3))
      a.vaz.forEach((v, i) => {
        vaz[i].setAttribute('stroke-dashoffset', (1 - v).toFixed(3))
        vaz[i].setAttribute('opacity', (v > 0 ? a.vazEro : 0).toFixed(3))
      })
    },
    kesz: () => {
      r.ki()
      for (const e of elo) e.removeAttribute('opacity')
    },
  }
}

function plotter(svg: SVGSVGElement): Jatek | null {
  const r = reteg(svg, 'mernoki', TERV.w, TERV.h)
  const kar = svg.querySelector<SVGGElement>('[data-mozgo="kar"]')
  const toll = svg.querySelector<SVGGElement>('[data-mozgo="toll"]')
  const m = svg.querySelector('[data-kepe="mernoki"]')?.getAttribute('transform')?.match(/-?[\d.]+/g)?.map(Number)
  if (!r || !kar || !toll || !m) return null
  const papir = r.darab(TERV.ures)
  const emel = Number(toll.dataset.emel)
  // the balloon's leader ends on the arm: its end goes with the arm, its ring stays (the parts list's own leader line is aimed at the ring)
  const ballon = svg.querySelector('[data-ballon="mernoki"]')
  const [vonal, pont, kor] = ['.r-mutato-vonal', '.r-mutato-pont', '.r-ballon-kor'].map((k) => ballon?.querySelector(k))
  const eredeti = [vonal, pont].flatMap((e) => [...(e?.attributes ?? [])].map((a) => [e!, a.name, a.value] as const))
  const szam = (e: Element | null | undefined, k: string) => Number(e?.getAttribute(k))
  const [ax, ay, kx, ky] = [szam(pont, 'cx'), szam(pont, 'cy'), szam(kor, 'cx'), szam(kor, 'cy')]
  const mutat = (x: number, y: number) => {
    const d = Math.hypot(x - kx, y - ky) || 1
    for (const [k, v] of [['x1', kx + ((x - kx) / d) * 16], ['y1', ky + ((y - ky) / d) * 16], ['x2', x], ['y2', y]] as const) vonal?.setAttribute(k, v.toFixed(1))
    pont?.setAttribute('cx', x.toFixed(1))
    pont?.setAttribute('cy', y.toFixed(1))
  }
  return {
    hossz: TERV_MS,
    all: (ms) => {
      const a = tervAllapot(ms)
      r.be()
      papir.hova({ x: a.tinta, y: TERV.y0, w: TERV.jobb - a.tinta, h: TERV.y1 - TERV.y0 })
      papir.ero(a.takar)
      const u = (a.toll - TERV.nyug) / TERV.w
      kar.setAttribute('transform', `translate(${(u * m[0]).toFixed(2)} ${(u * m[1]).toFixed(2)})`)
      toll.setAttribute('transform', `translate(0 ${(a.le * emel).toFixed(2)})`)
      mutat(ax + u * m[0], ay + u * m[1])
    },
    kesz: () => {
      r.ki()
      kar.removeAttribute('transform')
      toll.removeAttribute('transform')
      for (const [e, k, v] of eredeti) e.setAttribute(k, v)
    },
  }
}

function indit(svg: SVGSVGElement) {
  const jatekok: Record<Resz, Jatek | null> = { weboldal: laptop(svg), mernoki: plotter(svg) }
  /** The time each running half has come to. */
  const fut = new Map<Resz, number>()
  let keres = 0
  let elozo = 0
  const vege = () => {
    cancelAnimationFrame(keres)
    keres = 0
    for (const r of fut.keys()) jatekok[r]?.kesz()
    fut.clear()
  }
  const kor = (most: number) => {
    keres = 0
    if (!engedett()) return vege()
    // a slow or a sleeping page goes on from where it was, slower: nothing is skipped
    const dt = Math.min(64, Math.max(0, most - elozo))
    elozo = most
    for (const [r, volt] of [...fut]) {
      const j = jatekok[r]!
      const ms = volt + dt
      if (ms >= j.hossz) {
        j.kesz()
        fut.delete(r)
      } else {
        j.all(ms)
        fut.set(r, ms)
      }
    }
    if (fut.size) keres = requestAnimationFrame(kor)
  }
  const jatszd = (...reszek: Resz[]) => {
    if (!engedett()) return
    for (const r of reszek) if (jatekok[r] && !fut.has(r)) fut.set(r, 0)
    if (fut.size && !keres) {
      elozo = performance.now()
      keres = requestAnimationFrame(kor)
    }
  }

  // once, when most of the drawing is in view
  let volt = false
  const lato = new IntersectionObserver(
    (l) => {
      if (!l.some((x) => x.isIntersecting)) return
      lato.disconnect()
      volt = true
      jatszd('weboldal', 'mernoki')
    },
    { threshold: 0.6 },
  )
  lato.observe(svg)

  // again, one half: a mouse that rests on its row (a pointer passing over the list starts nothing), or the keyboard's focus
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')) {
    const resz = a.dataset.resz as Resz
    let varo: ReturnType<typeof setTimeout> | undefined
    a.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') varo = setTimeout(() => volt && jatszd(resz), NYUGVO_MS)
    })
    a.addEventListener('pointerleave', () => clearTimeout(varo))
    a.addEventListener('focus', () => volt && a.matches(':focus-visible') && jatszd(resz))
  }
  // the page leaves with the finished drawing: it goes on into the part page's still (asztal.ts, the hand-off)
  addEventListener('pageswap', vege)
  addEventListener('pagehide', vege)
  ;(window as unknown as { __epul?: unknown }).__epul = {
    /** Holds a half at a time (tests and pictures), or lets it go into the finished drawing (null). */
    all: (resz: Resz, ms: number | null) => {
      vege()
      volt = true
      lato.disconnect()
      if (ms === null) jatekok[resz]?.kesz()
      else jatekok[resz]?.all(ms)
    },
    jatszd,
    fut: () => Object.fromEntries(fut),
  }
}

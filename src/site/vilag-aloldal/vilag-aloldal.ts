// The live world behind a subpage (owner pick 2026-12-08, concept B "Olvasó út"): the world engine in background mode (src/vilag, `hatter: true`) behind the page, and the camera on the object
// of what the visitor reads. /megrendeles/: the Bizalom line with one node per entry of the page's rail (the four packages, "További szolgáltatások", "Kapcsolat").
// - The page's head: the line stands under the rail's own labels (the still picture gives way to it; the labels settle on the live nodes).
// - From 1100 px: the page is a docked column at the left (src/site/csomagok.css, under the head script's class), the line stands in the free part at the right, the node of the stop being read
//   is lit and carries a marker with the rail's number and name and, for a package, its price, all read from the page itself.
// - Below 1100 px: each stop has a window onto the world above it (the space between the page's painted blocks), the line in it with its node lit.
// The page stays the content and the way in for the keyboard and the screen reader: the world is aria-hidden, its markers are aria-hidden pointer shortcuts to the rail's own jump links, and the
// world's pause ("Mozgás", WCAG 2.2.2) is a key in the bar. The head script (megrendeles/index.html) decides the layout before the first paint; this controller takes it off whenever the world
// cannot run after all (an error, the download deadline, reduced motion), and the page is the still page it was.
import type { Doboz } from '../../vilag/cimkek.ts'
import type { TargyHely, TargyReszlet, Vilag } from '../../vilag/tipusok.ts'
import { MOZGAS } from '../../content/mozgas.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'
import { letoltesHatarido } from '../vilag-fooldal/hatarido.ts'
import { modulBetolt } from '../vilag-fooldal/modul-betolt.ts'
import { ALOLDAL_VILAGOK } from './oldalak.ts'
import css from './vilag-aloldal.css?inline'

export type AloldalMod = 'fej' | 'dokk' | 'ablak'

export interface VilagAloldal {
  /** The world once it is open (null before and after). */
  vilag(): Vilag | null
  /** The stop the visitor reads (its index in the page's order: 0 is the page's head). */
  aktualis(): number
  /** The node lit for that stop (null: none, the page's head). */
  kiemelt(): number | null
  /** How the world is framed now: under the head's rail, in the docked free area, or in a window of the page. */
  mod(): AloldalMod
}

/** The width from which the page is a docked column beside the world (src/site/csomagok.css uses the same number). */
const SZELES = '(min-width: 1100px)'
/** The reading line: this share of the screen under the bar. The stop whose top has passed it is the one being read. */
const OLVASO = 0.35
/** The free area's distance from the docked column, the bar and the screen's edges (CSS px). */
const RES = { oszlop: 40, fent: 16, jobb: 24, lent: 24 }
/**
 * The docked frame is this much wider than the free area, centred on it: the line's lead-in and lead-out (and the margin the world keeps around a picture) run out under the veil and past the
 * screen's edge, so the nodes themselves take most of the free area's width.
 */
const DOKK_NAGYITAS = 1.35
/**
 * The line's framing as measured on the real engine (1440 x 900): the nodes' spacing per frame height where the height limits the picture, per frame width where the width does, and how many
 * spacings above the frame's middle the nodes stand. The head's frame is made from these so the nodes land under the rail's labels; the world's own report corrects them (`kalibral`).
 */
const KEZDO_ARANY = { h: 0.2875, w: 0.1168, fel: 0.315 }

function csendben(fn: () => void): void {
  try {
    fn()
  } catch {
    /* the page carries on */
  }
}

const dobozE = (r: DOMRect): Doboz => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom })
/** A node's centre on screen (its box's middle: the world's anchor is its ring's top edge, where the home page's markers stand). */
const kozep = (r: TargyReszlet): { x: number; y: number } => ({ x: (r.doboz.x0 + r.doboz.x1) / 2, y: (r.doboz.y0 + r.doboz.y1) / 2 })
const ugyanaz = (a: Doboz | null, b: Doboz | null): boolean =>
  a === b || (a !== null && b !== null && Math.abs(a.x0 - b.x0) < 0.5 && Math.abs(a.y0 - b.y0) < 0.5 && Math.abs(a.x1 - b.x1) < 0.5 && Math.abs(a.y1 - b.y1) < 0.5)

interface Megallo {
  el: HTMLElement
  /** The line's node the stop lights (null: the page's head). */
  resz: number | null
}

interface Jelolo {
  el: HTMLButtonElement
  szam: HTMLSpanElement
}

export function vilagAloldalIndit(): VilagAloldal | null {
  const root = document.documentElement
  const lap = document.querySelector<HTMLElement>('[data-al-vilag]')
  const beallitas = lap ? ALOLDAL_VILAGOK[lap.getAttribute('data-al-vilag') ?? ''] : undefined
  const osztalyokLe = (): void => root.classList.remove('al-vilag-var', 'al-vilag-kesz', 'al-vilag-dokk', 'al-vilag-fej')
  if (!lap || !beallitas || !root.classList.contains('al-vilag-var') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    osztalyokLe()
    return null
  }
  const megallok: Megallo[] = Array.from(lap.querySelectorAll<HTMLElement>('[data-al-megallo]'), (el) => {
    const v = el.getAttribute('data-al-megallo') ?? ''
    const n = v === '' ? Number.NaN : Number(v)
    return { el, resz: Number.isInteger(n) && n >= 0 ? n : null }
  })
  // one node per numbered stop; the line has two to seven (src/vilag/bizalom.ts)
  const n = megallok.reduce((m, x) => (x.resz === null ? m : Math.max(m, x.resz + 1)), 0)
  if (n < 2 || n > 7 || megallok[0]?.resz !== null) {
    osztalyokLe()
    return null
  }
  const fej = megallok[0].el
  const sin = fej.querySelector<HTMLElement>('.sin')
  const sinKep = sin?.querySelector<SVGSVGElement>('.sin-svg') ?? null
  const sinLista = sin?.querySelector<HTMLElement>('.sin-lista') ?? null
  const sinElemek = sinLista ? Array.from(sinLista.querySelectorAll<HTMLElement>(':scope > li')) : []
  const sav = lap.querySelector<HTMLElement>('.al-sav')
  const szeles = matchMedia(SZELES)

  const ac = new AbortController()
  const { signal } = ac
  let lezart = false
  let stilus: HTMLStyleElement | null = null
  let reteg: HTMLElement | null = null
  let jelolok: Jelolo[] = []
  let cimke: HTMLElement | null = null
  const kulcs = sav?.querySelector<HTMLButtonElement>('[data-alv-mozgas]') ?? null
  let induloVilag: Vilag | null = null
  let vilagObj: Vilag | null = null
  let aktualis = 0
  /** null until the first measure, so the first one sets the mode's class */
  let mod: AloldalMod | null = null
  /** The node sent to the world as lit (undefined: nothing sent yet), the node a pointer or the keyboard is on (a rail label, a marker). */
  let kuldott: number | null | undefined
  let mutatott: number | null = null
  let reszek: readonly TargyReszlet[] = []
  /** The frame sent last, with its options; the head's frame as it was sent (for the calibration); the docked free area (the markers stay in it). */
  let keretUtolso: { d: Doboz | null; kilog: boolean } | null = null
  let szabad: Doboz | null = null
  let fejKeret: Doboz | null = null
  let arany = { ...KEZDO_ARANY }
  /** The rail labels' offsets onto the live nodes (CSS px), as applied. */
  let tolasX: number[] = sinElemek.map(() => 0)
  let tolasY = 0
  let gorgetve = 0
  /** Framing corrections since the page last moved: one is enough when the world behaves as measured; a few more are allowed, never a loop. */
  let javitasok = 0
  let nyugodt = false
  let raf: number | null = null
  let fatyolUtolso = ''
  let vonalUtolso = ''

  const aktivVilag = (): Vilag | null => vilagObj ?? induloVilag

  const kilep = (): void => {
    if (lezart) return
    lezart = true
    ac.abort()
    if (raf !== null) cancelAnimationFrame(raf)
    const v = aktivVilag()
    vilagObj = null
    induloVilag = null
    if (v) csendben(() => v.megsemmisit())
    reteg?.remove()
    reteg = null
    stilus?.remove()
    stilus = null
    if (kulcs) kulcs.disabled = true
    sinLista?.style.removeProperty('--alv-dy')
    for (const li of sinElemek) li.style.removeProperty('--alv-dx')
    root.style.removeProperty('--alv-fatyol')
    root.style.removeProperty('--alv-vonal')
    osztalyokLe()
    delete window.__vilagAloldal
  }

  /** The bottom of the bar (it stays at the top in the world's layout), 0 when it has scrolled away or is missing. */
  const savAlja = (): number => (sav ? Math.max(0, sav.getBoundingClientRect().bottom) : 0)

  /** The docked column's right edge: the first content block of the first numbered stop (every stop's blocks share the column, src/site/csomagok.css). */
  const oszlopJobb = (): number => {
    const el = megallok[1]?.el
    const blokk = el ? (el.matches('.in') ? el.firstElementChild : el.querySelector('.in > *')) : null
    return blokk ? blokk.getBoundingClientRect().right : root.clientWidth / 2
  }

  /** A number from a custom property such as "38.2cqw" or "12.5%" (NaN when it is missing). */
  const szamErtek = (el: HTMLElement, nev: string): number => parseFloat(el.style.getPropertyValue(nev))

  /**
   * Where the still picture has its nodes, so the live ones take their places: each node's centre and the line's height, from the still's own geometry (src/site/aloldal/Vilagkep.tsx: `--x` of a
   * marker in % of the rail's width, `--y` of the line in cqw of it). From 1024 px the rail's labels stand over these points; under it they are a list under the picture.
   */
  const sinCelok = (): { x: number[]; y: number } | null => {
    if (!sin || !sinLista || sinElemek.length !== n) return null
    const r = sin.getBoundingClientRect()
    const y = szamErtek(sinLista, '--y')
    const x = sinElemek.map((li) => r.left + (szamErtek(li, '--x') / 100) * r.width)
    if (!Number.isFinite(y) || x.some((v) => !Number.isFinite(v))) return null
    return { x, y: r.top + (y / 100) * r.width }
  }

  /** The rail's labels stand over the picture (from 1024 px), so they settle on the live nodes. */
  const cimkekFelette = (): boolean => sinLista !== null && getComputedStyle(sinLista).position === 'absolute'

  /** The head's frame: one that puts the live nodes where the still's were (under the rail's labels from 1024 px), from the measured framing (`arany`). */
  const fejKeretSzamol = (): Doboz | null => {
    const c = sinCelok()
    if (!c) return sinKep ? dobozE(sinKep.getBoundingClientRect()) : null
    const s = (c.x[n - 1]! - c.x[0]!) / (n - 1)
    const cx = (c.x[0]! + c.x[n - 1]!) / 2
    const h = s / arany.h
    // wide enough that the height limits the picture, so the spacing follows the height alone
    const w = (1.3 * s) / arany.w
    const cy = c.y + arany.fel * s
    return { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }
  }

  /** Sends the frame: `azonnal` for one that follows the page's scroll (the picture rides with the page), eased otherwise (the change between the head and the docked area). */
  const keretAllit = (d: Doboz | null, azonnal: boolean): void => {
    const regi = keretUtolso
    if (regi && ugyanaz(regi.d, d)) return
    keretUtolso = { d, kilog: true }
    aktivVilag()?.keret(d, { azonnal, kilog: true })
  }

  /** Asks the world to light node `i` (null: every node lit); only a change is sent. */
  const fenyit = (i: number | null): void => {
    if (i === kuldott) return
    kuldott = i
    document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'munkak', i, forras: 'lap', kijeloltek: i === null ? [] : [i] } }))
  }
  const fenyitMost = (): void => {
    fenyit(mutatott ?? megallok[aktualis]?.resz ?? null)
  }

  /** The stop being read on a wide screen: the last whose top has passed the reading line; at the page's foot the last one whose top is on screen. */
  const olvasottDokk = (fent: number, vh: number): number => {
    const vonal = fent + OLVASO * (vh - fent)
    let k = 0
    megallok.forEach((m, i) => {
      if (m.el.getBoundingClientRect().top <= vonal) k = i
    })
    if (window.scrollY >= root.scrollHeight - vh - 2) {
      megallok.forEach((m, i) => {
        if (m.el.getBoundingClientRect().top < vh) k = Math.max(k, i)
      })
    }
    return k
  }

  /** A stop's window onto the world below 1100 px: the still picture's box at the head, else the space above the stop (its top margin, src/site/csomagok.css). */
  const ablak = (m: Megallo): Doboz | null => {
    if (m.resz === null) return sinKep ? dobozE(sinKep.getBoundingClientRect()) : null
    const r = m.el.getBoundingClientRect()
    const h = parseFloat(getComputedStyle(m.el).marginTop)
    return Number.isFinite(h) && h > 40 ? { x0: 0, y0: r.top - h, x1: root.clientWidth, y1: r.top } : null
  }

  /** The window nearest the middle of the screen (the one being looked at) and its box. */
  const olvasottAblak = (vh: number): { k: number; d: Doboz | null } => {
    let legjobb = { k: aktualis, d: null as Doboz | null, tav: Infinity }
    megallok.forEach((m, k) => {
      const d = ablak(m)
      if (!d) return
      const tav = Math.abs((d.y0 + d.y1) / 2 - vh / 2)
      if (tav < legjobb.tav) legjobb = { k, d, tav }
    })
    return { k: legjobb.k, d: legjobb.d }
  }

  /** Measures the page and follows: the stop being read, the frame, the lit node, the markers. Runs on every scroll event and frame, on a resize and when the world reports. */
  const frissit = (): void => {
    if (lezart) return
    const vh = root.clientHeight
    const fent = savAlja()
    let uj: number
    let d: Doboz | null
    let azonnal = true
    let ujMod: AloldalMod
    szabad = null
    if (szeles.matches) {
      uj = olvasottDokk(fent, vh)
      const c = uj === 0 ? sinCelok() : null
      // the head's frame while the rail's line is still clear of the bar, else the free area beside the docked column
      if (c && c.y > fent + 24) {
        ujMod = 'fej'
        d = fejKeretSzamol()
      } else {
        ujMod = 'dokk'
        azonnal = false
        const x0 = oszlopJobb() + RES.oszlop
        szabad = { x0, y0: fent + RES.fent, x1: Math.max(x0 + 1, root.clientWidth - RES.jobb), y1: vh - RES.lent }
        const tobb = ((szabad.x1 - szabad.x0) * (DOKK_NAGYITAS - 1)) / 2
        d = { ...szabad, x0: szabad.x0 - tobb, x1: szabad.x1 + tobb }
      }
    } else {
      const a = olvasottAblak(vh)
      uj = a.k
      const c = uj === 0 ? sinCelok() : null
      ujMod = c && c.y > fent + 24 ? 'fej' : 'ablak'
      d = ujMod === 'fej' ? fejKeretSzamol() : a.d
    }
    fejKeret = ujMod === 'fej' ? d : null
    if (ujMod !== mod) {
      mod = ujMod
      root.classList.toggle('al-vilag-dokk', mod === 'dokk')
      root.classList.toggle('al-vilag-fej', mod === 'fej')
    }
    if (mod === 'fej' && sinKep) {
      // under the head's line the world fades out where the still picture used to end, so the page's first blocks (on a narrow screen the rail's list too) stand on quiet ground
      const vonal = `${Math.round(sinKep.getBoundingClientRect().bottom)}px`
      if (vonal !== vonalUtolso) root.style.setProperty('--alv-vonal', (vonalUtolso = vonal))
    }
    if (mod === 'dokk' && szabad) {
      // the veil's edge: the docked column's (the free area starts a gap after it)
      const fatyol = `${Math.round(szabad.x0 - RES.oszlop)}px`
      if (fatyol !== fatyolUtolso) root.style.setProperty('--alv-fatyol', (fatyolUtolso = fatyol))
    }
    keretAllit(d, azonnal)
    if (uj !== aktualis) {
      aktualis = uj
      fenyitMost()
    }
    jelolokHelyez()
  }

  const kesleltetve = (): void => {
    gorgetve = performance.now()
    javitasok = 0
    frissit()
    if (raf !== null) return
    raf = requestAnimationFrame(() => {
      raf = null
      frissit()
    })
  }

  /**
   * The world's report: the line's nodes on screen. At the head it corrects the framing once the page is still (the nodes' measured spacing and height against the frame that was sent: the
   * framing is linear in the frame's height, so one step lands it) and settles the rail's labels on the nodes for what is left; elsewhere it moves the markers.
   */
  const targyak = (lista: readonly TargyHely[]): void => {
    if (lezart) return
    reszek = lista.find((t) => t.id === beallitas.targy)?.reszek ?? []
    if (mod === 'fej') kalibral()
    jelolokHelyez()
  }

  const kalibral = (): void => {
    const v = vilagObj
    const c = sinCelok()
    if (!v || !c || !fejKeret || performance.now() - gorgetve < 250) return
    const r0 = reszek.find((r) => r.i === 0)
    const r1 = reszek.find((r) => r.i === n - 1)
    const elso = r0 ? kozep(r0) : null
    const utolso = r1 ? kozep(r1) : null
    const k = v.allapot().keret
    if (!elso || !utolso || !k) return
    const s = (utolso.x - elso.x) / (n - 1)
    const h = k.y1 - k.y0
    if (!(s > 4) || !(h > 4)) return
    const cel = (c.x[n - 1]! - c.x[0]!) / (n - 1)
    const y = (elso.y + utolso.y) / 2
    if ((Math.abs(s - cel) > 1 || Math.abs(y - c.y) > 1) && javitasok < 3) {
      javitasok++
      arany = { ...arany, h: s / h, fel: ((k.y0 + k.y1) / 2 - y) / s }
      frissit()
      return
    }
    // what is left after the framing (a pixel or two): the labels move onto the nodes, a change under 1.5 px is not worth a move (only where they stand over the line)
    if (!cimkekFelette()) return
    const dx = sinElemek.map((_, i) => {
      const r = reszek.find((x) => x.i === i)
      return r ? Math.round(kozep(r).x - c.x[i]!) : 0
    })
    const dy = Math.round(y - c.y)
    if (Math.abs(dy - tolasY) >= 1.5 || dx.some((v, i) => Math.abs(v - tolasX[i]!) >= 1.5)) {
      tolasX = dx
      tolasY = dy
      sinLista?.style.setProperty('--alv-dy', `${dy}px`)
      sinElemek.forEach((li, i) => li.style.setProperty('--alv-dx', `${dx[i]}px`))
    }
  }

  /** The rail's word for node `i`: its number and its name (the page's own jump link), and a package's price from its record panel. */
  const szoveg = (i: number): { szam: string; nev: string; ar: string | null } => {
    const li = sinElemek[i]
    const m = megallok.find((x) => x.resz === i)?.el
    const osszeg = m?.querySelector('.adl-ossz')?.textContent?.trim()
    const utotag = m?.querySelector('.adl-utotag')?.textContent?.trim()
    return {
      szam: li?.querySelector('.sin-sz')?.textContent?.trim() ?? String(i + 1).padStart(2, '0'),
      nev: li?.querySelector('.sin-f')?.textContent?.trim() ?? '',
      ar: osszeg ? (utotag ? `${osszeg} ${utotag}` : osszeg) : null,
    }
  }

  /** Builds the marker layer: a ring with its number on every node, and one tag for the lit node (built on the first report, so a page whose world never reports has none). */
  const retegEpit = (): void => {
    if (reteg) return
    reteg = document.createElement('div')
    reteg.className = 'alv-jelolok'
    reteg.setAttribute('aria-hidden', 'true')
    reteg.hidden = true
    for (let i = 0; i < n; i++) {
      const el = document.createElement('button')
      el.type = 'button'
      el.tabIndex = -1
      el.className = 'alv-jelolo'
      el.setAttribute('data-i', String(i))
      const szam = document.createElement('span')
      szam.className = 'alv-szam'
      szam.textContent = szoveg(i).szam
      el.append(szam)
      // a click on a node is a click on the rail's own jump link (the same scroll and the same address the keyboard gets)
      el.addEventListener('click', () => sinElemek[i]?.querySelector<HTMLAnchorElement>('a')?.click(), { signal })
      el.addEventListener('pointerenter', () => mutat(i), { signal })
      el.addEventListener('pointerleave', () => mutat(null), { signal })
      jelolok.push({ el, szam })
      reteg.append(el)
    }
    cimke = document.createElement('div')
    cimke.className = 'alv-cimke'
    reteg.append(cimke)
    document.body.append(reteg)
  }

  let cimkeI: number | null = null
  const cimkeIr = (i: number | null): void => {
    if (!cimke || i === cimkeI) return
    cimkeI = i
    cimke.replaceChildren()
    if (i === null) return
    const t = szoveg(i)
    const sor = document.createElement('span')
    sor.className = 'alv-cimke-szam'
    sor.textContent = t.szam
    const nev = document.createElement('span')
    nev.className = 'alv-cimke-nev'
    nev.textContent = t.nev
    cimke.append(sor, nev)
    if (t.ar) {
      const ar = document.createElement('span')
      ar.className = 'alv-cimke-ar'
      ar.textContent = t.ar
      cimke.append(ar)
    }
  }

  /** Places the rings on the nodes and the tag over the lit one (wide screens: in the free area; narrow ones: the rings only, cut to the window). None at the head, where the rail's labels stand. */
  const jelolokHelyez = (): void => {
    if (!vilagObj || reszek.length === 0) {
      if (reteg) reteg.hidden = true
      return
    }
    retegEpit()
    const r = reteg!
    const kiemelt = mutatott ?? megallok[aktualis]?.resz ?? null
    const ter = mod === 'dokk' ? szabad : (keretUtolso?.d ?? null)
    if (mod === 'fej' || !ter) {
      r.hidden = true
      return
    }
    r.hidden = false
    r.toggleAttribute('data-ablak', mod === 'ablak')
    // a window: the layer is cut to the window's part on screen, so the rings scroll away with it under the page's blocks
    const vh = root.clientHeight
    r.style.clipPath = mod === 'ablak' ? `inset(${Math.max(0, ter.y0)}px 0 ${Math.max(0, vh - ter.y1)}px 0)` : ''
    for (const [i, j] of jelolok.entries()) {
      const r = reszek.find((x) => x.i === i)
      const h = r ? kozep(r) : null
      // a node out of the free area (under the veil, past the screen's edge) has no marker
      j.el.hidden = !h || h.x < ter.x0 || h.x > ter.x1 + RES.jobb
      if (!h) continue
      j.el.style.translate = `${Math.round(h.x)}px ${Math.round(h.y)}px`
      j.el.toggleAttribute('data-kiemelt', i === kiemelt)
    }
    const rk = kiemelt === null ? undefined : reszek.find((x) => x.i === kiemelt)
    const h = rk ? kozep(rk) : null
    if (!cimke || mod !== 'dokk' || !h) {
      if (cimke) cimke.hidden = true
      return
    }
    cimkeIr(kiemelt)
    cimke.hidden = false
    // the tag stands over its node, its left edge on the stem; where it would run past the free area it stands to the stem's left
    const w = cimke.offsetWidth
    const balra = h.x + w > root.clientWidth - RES.jobb
    cimke.toggleAttribute('data-balra', balra)
    cimke.style.translate = `${Math.round(balra ? h.x - w : h.x)}px ${Math.round(h.y)}px`
  }

  /** A pointer or the keyboard on a rail label or a marker lights its node for as long as it stays there. */
  const mutat = (i: number | null): void => {
    mutatott = i
    fenyitMost()
    jelolokHelyez()
  }

  try {
    stilus = document.createElement('style')
    stilus.setAttribute('data-vilag-aloldal-stilus', '')
    stilus.textContent = css
    document.head.append(stilus)

    sinElemek.forEach((li, i) => {
      const a = li.querySelector('a')
      if (!a) return
      for (const t of ['pointerenter', 'focusin'] as const) a.addEventListener(t, () => mutat(i), { signal })
      for (const t of ['pointerleave', 'focusout'] as const) a.addEventListener(t, () => mutat(null), { signal })
    })

    if (kulcs) {
      kulcs.disabled = false
      kulcs.addEventListener(
        'click',
        () => {
          nyugodt = !nyugodt
          kulcs.setAttribute('aria-checked', String(!nyugodt))
          const szo = kulcs.querySelector('.alv-szo')
          if (szo) szo.textContent = nyugodt ? MOZGAS.allapot.ki : MOZGAS.allapot.be
          vilagObj?.nyugodt(nyugodt)
        },
        { signal },
      )
    }

    window.addEventListener('scroll', kesleltetve, { passive: true, signal })
    window.addEventListener('resize', kesleltetve, { passive: true, signal })
    szeles.addEventListener('change', kesleltetve, { signal })
    // a palette or a theme was put on <html> (the "Téma" menu): the world reads the tokens again and eases to them
    window.addEventListener('jel-tema', () => aktivVilag()?.szinFrissit(), { signal })
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
      'change',
      (e) => {
        if (e.matches) kilep()
      },
      { signal },
    )
    document.fonts?.ready.then(() => frissit()).catch(() => {})
    frissit()

    // the download deadline (src/site/vilag-fooldal/hatarido.ts): a world file that never arrives must not leave the page in the world's layout with no world
    const hataridoId = window.setTimeout(kilep, letoltesHatarido(window.__vilagProba))
    signal.addEventListener('abort', () => window.clearTimeout(hataridoId), { once: true })
    ;(async () => {
      try {
        const m = await modulBetolt(signal)
        window.clearTimeout(hataridoId)
        if (lezart) return
        const v = m.keszit({
          hatter: true,
          csomopontok: n,
          proba: window.__vilagProba,
          targyak,
          bezarva: () => queueMicrotask(kilep),
        })
        if (lezart) {
          csendben(() => v.megsemmisit())
          return
        }
        induloVilag = v
        // the frame the page asked for while the world was on its way (the closures set it; the compiler cannot see that)
        const k = keretUtolso as { d: Doboz | null; kilog: boolean } | null
        if (k) v.keret(k.d, { azonnal: true, kilog: k.kilog })
        v.allit(beallitas.p, true)
        await v.megnyit()
        if (lezart) {
          csendben(() => v.megsemmisit())
          return
        }
        vilagObj = v
        induloVilag = null
        if (nyugodt) v.nyugodt(true)
        root.classList.add('al-vilag-kesz')
        kuldott = undefined
        fenyitMost()
        frissit()
      } catch {
        kilep()
      }
    })()

    const vezerlo: VilagAloldal = {
      vilag: () => (lezart ? null : vilagObj),
      aktualis: () => aktualis,
      kiemelt: () => megallok[aktualis]?.resz ?? null,
      mod: () => mod ?? 'fej',
    }
    if (window.__vilagProba !== undefined) window.__vilagAloldal = vezerlo
    return vezerlo
  } catch {
    kilep()
    return null
  }
}

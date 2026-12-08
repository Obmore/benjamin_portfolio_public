// The live world behind a subpage (owner's word 2026-12-08: "jó volt ami korábban volt, hogy a háttérben volt a statikus világ, csak ne legyen annyira statikus"): the page keeps its still
// layout, and the world engine runs in background mode (src/vilag, `hatter: true`) under it, live where the still picture was (src/site/vilag-aloldal/oldalak.ts says what, per page).
// /megrendeles/: the Bizalom line with one node per entry of the head's rail (the four packages, "További szolgáltatások", "Kapcsolat"), the nodes under the rail's own labels.
// /munkaim/: the demo machine's trace in the head's picture box.
// The picture rides with the page like the still did (it leaves with the head); the ground's dust and bokeh drift slowly under the whole page (this controller's sheet).
// The page stays the content and the way in for the keyboard and the screen reader: the world is aria-hidden, a rail label under the pointer or the keyboard lights its node, and the world's
// pause ("Mozgás", WCAG 2.2.2) is a key in the bar. The head script (megrendeles/index.html, munkaim/index.html) decides before the first paint whether the world may run; this controller takes
// that off whenever the world cannot run after all (an error, the download deadline, reduced motion), and the page is the still page it was.
import type { Doboz } from '../../vilag/cimkek.ts'
import type { TargyHely, TargyReszlet, Vilag } from '../../vilag/tipusok.ts'
import { MOZGAS } from '../../content/mozgas.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'
import { letoltesHatarido } from '../vilag-fooldal/hatarido.ts'
import { modulBetolt } from '../vilag-fooldal/modul-betolt.ts'
import { ALOLDAL_VILAGOK } from './oldalak.ts'
import css from './vilag-aloldal.css?inline'

export interface VilagAloldal {
  /** The world once it is open (null before and after). */
  vilag(): Vilag | null
  /** The node a rail label under the pointer or the keyboard lights (null: none). */
  kiemelt(): number | null
}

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

export function vilagAloldalIndit(): VilagAloldal | null {
  const root = document.documentElement
  const lap = document.querySelector<HTMLElement>('[data-al-vilag]')
  const beallitas = lap ? ALOLDAL_VILAGOK[lap.getAttribute('data-al-vilag') ?? ''] : undefined
  const osztalyokLe = (): void => root.classList.remove('al-vilag-var', 'al-vilag-kesz', 'alv-all')
  const fej = lap?.querySelector<HTMLElement>('[data-al-fej]') ?? null
  if (!lap || !beallitas || !fej || !root.classList.contains('al-vilag-var') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    osztalyokLe()
    return null
  }
  const sin = fej.querySelector<HTMLElement>('.sin')
  const sinKep = sin?.querySelector<SVGSVGElement>('.sin-svg') ?? null
  /** The head's still picture, where the world shows: the rail's line (/megrendeles/) or the demo machine's trace (/munkaim/). */
  const fejKep = sinKep ?? fej.querySelector<SVGSVGElement>('.gk-svg')
  const sinLista = sin?.querySelector<HTMLElement>('.sin-lista') ?? null
  const sinElemek = sinLista ? Array.from(sinLista.querySelectorAll<HTMLElement>(':scope > li')) : []
  /** The line's nodes: one per entry of the rail (the Bizalom line has two to seven, src/vilag/bizalom.ts). */
  const n = sinElemek.length
  if (!fejKep || (beallitas.targy === 'bizalom' && (n < 2 || n > 7))) {
    osztalyokLe()
    return null
  }
  const kulcs = lap.querySelector<HTMLButtonElement>('.al-sav [data-alv-mozgas]')

  const ac = new AbortController()
  const { signal } = ac
  let lezart = false
  let stilus: HTMLStyleElement | null = null
  let induloVilag: Vilag | null = null
  let vilagObj: Vilag | null = null
  /** The node sent to the world as lit (undefined: nothing sent yet), and the node a rail label under the pointer or the keyboard asks for. */
  let kuldott: number | null | undefined
  let mutatott: number | null = null
  let reszek: readonly TargyReszlet[] = []
  /** The frame sent last; the head's frame as it was sent (for the calibration). */
  let keretUtolso: Doboz | null | undefined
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
    stilus?.remove()
    stilus = null
    if (kulcs) kulcs.disabled = true
    sinLista?.style.removeProperty('--alv-dy')
    for (const li of sinElemek) li.style.removeProperty('--alv-dx')
    root.style.removeProperty('--alv-vonal')
    osztalyokLe()
    delete window.__vilagAloldal
  }

  /** A number from a custom property such as "38.2cqw" or "12.5%" (NaN when it is missing). */
  const szamErtek = (el: HTMLElement, nev: string): number => parseFloat(el.style.getPropertyValue(nev))

  /**
   * Where the still picture has its nodes, so the live ones take their places: each node's centre and the line's height, from the still's own geometry (src/site/aloldal/Vilagkep.tsx: `--x` of a
   * marker in % of the rail's width, `--y` of the line in cqw of it). From 1024 px the rail's labels stand over these points; under it they are a list under the picture.
   */
  const sinCelok = (): { x: number[]; y: number } | null => {
    if (!sin || !sinLista || n < 2) return null
    const r = sin.getBoundingClientRect()
    const y = szamErtek(sinLista, '--y')
    const x = sinElemek.map((li) => r.left + (szamErtek(li, '--x') / 100) * r.width)
    if (!Number.isFinite(y) || x.some((v) => !Number.isFinite(v))) return null
    return { x, y: r.top + (y / 100) * r.width }
  }

  /** The rail's labels stand over the picture (from 1024 px), so they settle on the live nodes. */
  const cimkekFelette = (): boolean => sinLista !== null && getComputedStyle(sinLista).position === 'absolute'

  /** The head's frame: on the rail, one that puts the live nodes where the still's were (from the measured framing, `arany`); else the still picture's own box. */
  const fejKeretSzamol = (): Doboz => {
    const c = beallitas.targy === 'bizalom' ? sinCelok() : null
    if (!c) return dobozE(fejKep.getBoundingClientRect())
    const s = (c.x[n - 1]! - c.x[0]!) / (n - 1)
    const cx = (c.x[0]! + c.x[n - 1]!) / 2
    const h = s / arany.h
    // wide enough that the height limits the picture, so the spacing follows the height alone
    const w = (1.3 * s) / arany.w
    const cy = c.y + arany.fel * s
    return { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }
  }

  /** Sends the frame: it follows the page's scroll at once (the picture rides with the page) and may run past the canvas (a head scrolled away keeps its picture with it). */
  const keretAllit = (d: Doboz): void => {
    if (keretUtolso !== undefined && ugyanaz(keretUtolso, d)) return
    keretUtolso = d
    aktivVilag()?.keret(d, { azonnal: true, kilog: true })
  }

  /** Asks the world to light node `i` (null: none singled out); only a change is sent. */
  const fenyit = (i: number | null): void => {
    if (i === kuldott) return
    kuldott = i
    document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'munkak', i, forras: 'lap', kijeloltek: i === null ? [] : [i] } }))
  }

  /** Measures the head and frames the world on it. Runs on every scroll event and frame, on a resize and when the world reports. */
  const frissit = (): void => {
    if (lezart) return
    let d = fejKeretSzamol()
    fejKeret = d
    // the veil's line under the head's picture (./vilag-aloldal.css)
    const vonal = `${Math.round(fejKep.getBoundingClientRect().bottom)}px`
    if (vonal !== vonalUtolso) root.style.setProperty('--alv-vonal', (vonalUtolso = vonal))
    // the head has scrolled far away: its picture waits as far above the screen as the world lets a frame go (two canvases: wholly past that, the world would take its whole canvas), so
    // what the world draws around a picture (the trace's long drop lines) stays out of sight too
    const vh = root.clientHeight
    const fent = Math.min(-vh, -2 * vh + (d.y1 - d.y0) + 2)
    if (d.y1 < fent) d = { ...d, y0: d.y0 - d.y1 + fent, y1: fent }
    keretAllit(d)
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
   * The world's report: the line's nodes on screen. It corrects the framing once the page is still (the nodes' measured spacing and height against the frame that was sent: the framing is
   * linear in the frame's height, so one step lands it) and settles the rail's labels on the nodes for what is left.
   */
  const targyak = (lista: readonly TargyHely[]): void => {
    if (lezart || beallitas.targy !== 'bizalom') return
    reszek = lista.find((t) => t.id === 'bizalom')?.reszek ?? []
    kalibral()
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

  /** A pointer or the keyboard on a rail label lights its node for as long as it stays there. */
  const mutat = (i: number | null): void => {
    mutatott = i
    if (vilagObj) fenyit(mutatott)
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
          // the world and the ground's drift (./vilag-aloldal.css) stop together
          root.classList.toggle('alv-all', nyugodt)
          vilagObj?.nyugodt(nyugodt)
        },
        { signal },
      )
    }

    window.addEventListener('scroll', kesleltetve, { passive: true, signal })
    window.addEventListener('resize', kesleltetve, { passive: true, signal })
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

    // the download deadline (src/site/vilag-fooldal/hatarido.ts): a world file that never arrives must not leave the page waiting for a world
    const hataridoId = window.setTimeout(kilep, letoltesHatarido(window.__vilagProba))
    signal.addEventListener('abort', () => window.clearTimeout(hataridoId), { once: true })
    ;(async () => {
      try {
        const m = await modulBetolt(signal)
        window.clearTimeout(hataridoId)
        if (lezart) return
        const v = m.keszit({
          hatter: true,
          ...(beallitas.targy === 'bizalom' ? { csomopontok: n } : {}),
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
        const k = keretUtolso as Doboz | null | undefined
        if (k) v.keret(k, { azonnal: true, kilog: true })
        v.allit(beallitas.fejP, true)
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
        fenyit(mutatott)
        frissit()
      } catch {
        kilep()
      }
    })()

    const vezerlo: VilagAloldal = {
      vilag: () => (lezart ? null : vilagObj),
      kiemelt: () => mutatott,
    }
    if (window.__vilagProba !== undefined) window.__vilagAloldal = vezerlo
    return vezerlo
  } catch {
    kilep()
    return null
  }
}

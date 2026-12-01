// The page side of the world's label layer (owner decision 2026-12-01, "A munkák a világban": the world carries the words on its objects, not on cards over it). The label of the stop the
// visitor is at (the stop's own `.vf-cimke` box: real HTML, the page's words) is lifted out of the flow and pinned in a room of its own (a column at the left, a band at the bottom:
// src/vilag/cimkek.ts `szabadTer`); the camera director (Vilag.keret) gets the rest of the screen, so the world frames the stop's object there, beside the label and never under it. While the
// world shows the object (Beallitas.targyak hands over its screen box) the label stands level with it and a thin leader line runs to it. Every other label stays in the flow, faded out but
// focusable (focusing one scrolls the page to its stop, and the stop becomes the current one). A stop without a label (the opening) gives the world the whole screen.
import { elonyOldal, szabadTer, zonaHely, type Doboz, type Keret } from '../../vilag/cimkek.ts'
import type { TargyHely } from '../../vilag/tipusok.ts'

/** The margins of the label layer, CSS px: the side margin and the gap between an object and its label. */
const SZEL = 16
const RES = 24

export interface CimkeReteg {
  /** The world's latest object boxes (an empty list: none on screen). */
  targyak(lista: readonly TargyHely[]): void
  /** The stop the visitor is at. */
  aktualis(id: string): void
  /** Places the label again (the viewport or the control bar changed). */
  frissit(): void
  /** Puts every label back into the flow and removes the line. */
  megsemmisit(): void
}

/**
 * Builds the layer. `fent` gives the height the control bar takes at the top of the viewport (the label never goes under it), `jobb` the width the chapter rail takes at the right where it
 * stands at the side (0 where it does not), `keret` hands the free area to the world's camera director (null: the whole screen). The leader line is one aria-hidden SVG over the viewport; the
 * label itself is the stop's own element, so its words, its link and its focus order are the page's. A label with `data-cimke-alul` stands under its object at any width.
 */
export function cimkeRetegEpit(fent: () => number, jobb: () => number, keret: (d: Doboz | null) => void): CimkeReteg {
  const root = document.documentElement
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('class', 'vf-vezeto')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  const vonal = document.createElementNS(ns, 'line')
  svg.append(vonal)
  document.body.append(svg)

  let dobozok = new Map<string, TargyHely>()
  let aktualisId = ''
  let emelt: HTMLElement | null = null
  let raf: number | null = null
  let keretUtolso = ''

  /** Hands the free area to the world when it changed (whole px). */
  const keretKuld = (d: Doboz | null): void => {
    const kulcs = d ? `${d.x0},${d.y0},${d.x1},${d.y1}` : ''
    if (kulcs === keretUtolso) return
    keretUtolso = kulcs
    keret(d)
  }

  const cimkeElem = (id: string): HTMLElement | null =>
    id ? document.querySelector<HTMLElement>(`[data-vilag-megallo="${CSS.escape(id)}"] .vf-cimke`) : null

  const lerak = (): void => {
    if (emelt) {
      emelt.removeAttribute('data-cimke')
      emelt.style.removeProperty('left')
      emelt.style.removeProperty('top')
      emelt = null
    }
    svg.style.display = 'none'
  }

  const helyez = (): void => {
    raf = null
    const el = cimkeElem(aktualisId)
    if (!el) {
      lerak()
      keretKuld(null)
      return
    }
    if (emelt !== el) {
      lerak()
      emelt = el
    }
    // lifted first, then measured: the pinned label has its own width (vilag-elrendezes.css)
    el.setAttribute('data-cimke', 'be')
    const w = el.offsetWidth
    const h = el.offsetHeight
    const k: Keret = { sw: root.clientWidth, sh: window.innerHeight, fent: Math.max(0, fent()), lent: 0, szel: SZEL, res: RES }
    const alul = el.hasAttribute('data-cimke-alul')
    const szabad = szabadTer(k, w, h, Math.max(0, jobb()), alul)
    keretKuld(szabad)
    // in the label's own room, level with its object while the world shows it (with the leader line to it), else at the start of the room
    const t = dobozok.get(aktualisId)
    const hely = zonaHely(szabad, t ? t.doboz : null, t ? t.horgony : null, w, h, k, elonyOldal(k.sw, alul))
    el.style.left = `${hely.x}px`
    el.style.top = `${hely.y}px`
    el.setAttribute('data-oldal', hely.oldal)
    if (hely.vonal) {
      vonal.setAttribute('x1', String(hely.vonal.x1))
      vonal.setAttribute('y1', String(hely.vonal.y1))
      vonal.setAttribute('x2', String(hely.vonal.x2))
      vonal.setAttribute('y2', String(hely.vonal.y2))
      svg.style.display = ''
    } else {
      svg.style.display = 'none'
    }
  }

  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }
  svg.style.display = 'none'
  root.classList.add('vf-cimkek')
  // a label's details opened or closed: its size changed, so its place and the world's frame change with it ('toggle' does not bubble, so it is caught on the way down)
  document.addEventListener('toggle', kerj, true)

  return {
    targyak(lista) {
      dobozok = new Map(lista.map((t) => [t.id, t]))
      kerj()
    },
    aktualis(id) {
      if (id === aktualisId) return
      aktualisId = id
      kerj()
    },
    frissit() {
      kerj()
    },
    megsemmisit() {
      if (raf !== null) cancelAnimationFrame(raf)
      raf = null
      lerak()
      keretKuld(null)
      document.removeEventListener('toggle', kerj, true)
      root.classList.remove('vf-cimkek')
      svg.remove()
    },
  }
}

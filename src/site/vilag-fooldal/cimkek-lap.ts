// The page side of the world's label layer (owner decision 2026-12-01, "A munkák a világban": the world carries the words on its objects, not on cards over it). The world hands over the screen
// boxes of the objects the page's stops name (Beallitas.targyak); while the stop the visitor is at has one, its label (the stop's own `.vf-cimke` box: real HTML, the page's words) is lifted out
// of the flow and pinned beside that object (src/vilag/cimkek.ts decides where, so it never covers the object), with a thin leader line to it. Every other label of the layer stays in the flow,
// faded out but focusable (focusing one scrolls the page to its stop, and the stop becomes the current one). Without a box for the current stop nothing is lifted, and the page lays its panels
// out as before: the layer is an enhancement over the panels, never a requirement.
import { cimkeHely, type Keret } from '../../vilag/cimkek.ts'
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
 * Builds the layer. `fent` gives the height the control bar takes at the top of the viewport (the label never goes under it). The leader line is one aria-hidden SVG over the viewport; the label
 * itself is the stop's own element, so its words, its link and its focus order are the page's.
 */
export function cimkeRetegEpit(fent: () => number): CimkeReteg {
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

  const cimkeElem = (id: string): HTMLElement | null =>
    id ? document.querySelector<HTMLElement>(`[data-vilag-megallo="${CSS.escape(id)}"] .vf-cimke`) : null

  const lerak = (): void => {
    if (emelt) {
      emelt.removeAttribute('data-cimke')
      emelt.style.removeProperty('left')
      emelt.style.removeProperty('top')
      emelt = null
    }
    root.classList.remove('vf-cimkek')
    svg.style.display = 'none'
  }

  const helyez = (): void => {
    raf = null
    const t = dobozok.get(aktualisId)
    const el = cimkeElem(aktualisId)
    if (!t || !el) {
      lerak()
      return
    }
    if (emelt !== el) {
      lerak()
      emelt = el
    }
    root.classList.add('vf-cimkek')
    // lifted first, then measured: the pinned label has its own width (vilag-elrendezes.css)
    el.setAttribute('data-cimke', 'be')
    const w = el.offsetWidth
    const h = el.offsetHeight
    const k: Keret = { sw: root.clientWidth, sh: window.innerHeight, fent: Math.max(0, fent()), lent: 0, szel: SZEL, res: RES }
    const hely = cimkeHely(t.doboz, t.horgony, w, h, k)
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
      svg.remove()
    },
  }
}

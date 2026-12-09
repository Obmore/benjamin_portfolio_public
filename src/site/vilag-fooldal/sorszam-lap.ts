// The step numbers on the Menetrend line in the touch layout (owner pick 2026-12-09, concept B "Menetrend kijárattal"). On a pointer-and-hover screen the numbers are on the markers (jelolok-lap.ts); the touch
// layout has no label and no markers (the stop's card is under the picture, in the page's flow), so the picture would be five bare nodes while the card below numbers its steps. This layer puts the same
// numbered circles over the nodes, from the world's per-node anchors (`TargyHely.reszek`, the ids `lepes-i`): the first one filled (the focus), the others outlined. They carry no words and no link, so the layer is
// one `aria-hidden` element with `pointer-events: none`, the picture stays what a touch scrolls; a node outside the picture's window (`szabad`, under the control bar or past the card's top) gets none.
// The numbers are part of the picture, so they paint under the page as the world does: the card covers them as it scrolls up over the picture (the 2026-12-09 review found them printed on the card's
// heading and text). The layer is fixed at the page's z-index (vilag-fooldal.css) and stands BEFORE the page in the document, so the page paints over it, and over the world's canvas, which is later.
import type { Doboz } from '../../vilag/cimkek.ts'
import type { TargyHely } from '../../vilag/tipusok.ts'

export interface SorszamReteg {
  /** The world's latest object boxes (the stop's nodes are in `reszek`). */
  targyak(lista: readonly TargyHely[]): void
  /** The stop the visitor is at: the numbers show at the Menetrend stop only. */
  aktualis(id: string): void
  /** Places the numbers again (the window or the control bar changed). */
  frissit(): void
  /** Removes the layer. */
  megsemmisit(): void
}

/** The stop that has numbers, and the prefix of the ids of its steps' parts (`lepes-0` ..). */
const MEGALLO = 'bizalom'
const ELOTAG = 'lepes-'
/** A number stays this far (CSS px) inside the window's edges. */
const BELUL = 14

export function sorszamokEpit(szabad: () => Doboz | null, fent: () => number): SorszamReteg {
  const gyoker = document.createElement('div')
  gyoker.className = 'vf-sorszamok'
  gyoker.setAttribute('aria-hidden', 'true')
  gyoker.hidden = true
  const lap = document.querySelector('.page')
  if (lap) lap.before(gyoker)
  else document.body.prepend(gyoker)

  let itt = false
  let lista: readonly TargyHely[] = []
  let raf: number | null = null
  const jelek = new Map<string, HTMLElement>()

  const helyez = (): void => {
    raf = null
    const reszek = itt ? (lista.find((t) => t.id === MEGALLO)?.reszek ?? []) : []
    const lepesek = reszek.filter((r) => r.id.startsWith(ELOTAG))
    gyoker.hidden = lepesek.length === 0
    const sz = szabad() ?? { x0: 0, y0: 0, x1: document.documentElement.clientWidth, y1: window.innerHeight }
    const felso = Math.max(sz.y0, fent())
    const maradt = new Set<string>()
    for (const r of lepesek) {
      const h = r.horgony
      if (!h || h.x < sz.x0 + BELUL || h.x > sz.x1 - BELUL || h.y < felso + BELUL || h.y > sz.y1 - BELUL) continue
      maradt.add(r.id)
      let el = jelek.get(r.id)
      if (!el) {
        el = document.createElement('span')
        el.className = 'vf-sorszam'
        el.textContent = String(r.i + 1)
        gyoker.append(el)
        jelek.set(r.id, el)
      }
      el.toggleAttribute('data-fokusz', r.fokusz)
      el.style.transform = `translate(${Math.round(h.x)}px, ${Math.round(h.y)}px)`
    }
    for (const [id, el] of jelek) {
      if (maradt.has(id)) continue
      el.remove()
      jelek.delete(id)
    }
  }
  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }

  return {
    targyak(uj) {
      lista = uj
      kerj()
    },
    aktualis(id) {
      const uj = id === MEGALLO
      if (uj === itt) return
      itt = uj
      kerj()
    },
    frissit: kerj,
    megsemmisit() {
      if (raf !== null) cancelAnimationFrame(raf)
      raf = null
      gyoker.remove()
      jelek.clear()
    },
  }
}

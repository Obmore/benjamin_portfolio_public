// The page side of the world's label layer (owner decision 2026-12-01, "A munkák a világban": the world carries the words on its objects, not on cards over it). The label of the stop the
// visitor is at (the stop's own `.vf-cimke` box: real HTML, the page's words) is lifted out of the flow and pinned in a room of its own (a column at the left, a band at the bottom:
// src/vilag/cimkek.ts `szabadTer`); the camera director (Vilag.keret) gets the rest of the screen, so the world frames the stop's object there, beside the label and never under it. While the
// world shows the object (Beallitas.targyak hands over its screen box) the label stands level with it and a thin leader line runs to it. Every other label stays in the flow, faded out but
// focusable (focusing one scrolls the page to its stop, and the stop becomes the current one). A stop without a label (the opening) gives the world the whole screen.
import { szellem } from './uveg-lap.ts'
import { SZABAD_MIN, elonyOldal, szabadTer, zonaHely, type CimkeHely, type Doboz, type Keret } from '../../vilag/cimkek.ts'
import type { TargyHely } from '../../vilag/tipusok.ts'

/** The margins of the label layer, CSS px: the side margin and the gap between an object and its label. */
const SZEL = 16
const RES = 24
/** The room kept around a focused control brought into sight (its focus ring stands a few px outside it). */
const FOKUSZ_RES = 8
/** Below this viewport height (CSS px) the pinned label takes the tighter type also in the column. */
const TOMOR_ALATT = 600
/** A wide screen shorter than this (a laptop at 1280 x 720) gets the label's compact type and cards (data-cimke-alacsony); the full type fits from about this height up. */
const ALACSONY_ALATT = 900
/** How long after a keyboard focus arrives in a label (ms) the layer keeps that control in sight while the label is pinned and placed (a software-rendered frame can take 0.2 s). */
const FOKUSZ_IDO = 3000
/** From this window width (CSS px) the Kapcsolat label is the contact end's ground plate; a narrower window keeps the card (a plate with three keys and a heading does not fit there). */
const LEMEZ_MIN = 700
/** What can take a keyboard focus in a label. */
const FOKUSZALHATO = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
/** The keys that scroll the page: pressed while a focused control is being kept in sight, they hand the scroll back to the visitor. */
const LAPOZO = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'])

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
 * label itself is the stop's own element, so its words, its link and its focus order are the page's. A label with `data-cimke-alul` stands under its object at any width. `lemezJelez` hears where
 * the contact end's ground plate starts (its top edge in viewport px, the footer's lift included) while it is pinned, and null once it is not (the chapter rail keeps clear of it: vilag-fooldal.ts).
 */
export function cimkeRetegEpit(fent: () => number, jobb: () => number, keret: (d: Doboz | null) => void, lemezJelez: (teteje: number | null) => void = () => {}): CimkeReteg {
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
  // the pinned label's own size changes (details opened or closed, a game readout filled in, the fonts arriving): its place and the world's frame change with it
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => kerj()) : null

  /** Hands the free area to the world when it changed (whole px). */
  const keretKuld = (d: Doboz | null): void => {
    const kulcs = d ? `${d.x0},${d.y0},${d.x1},${d.y1}` : ''
    if (kulcs === keretUtolso) return
    keretUtolso = kulcs
    keret(d)
  }

  /**
   * Where the page ends the footer rises into the window under the pinned label. First the label is lifted (`translate`, the leader line's label end with it) until it stands SZEL clear of the
   * footer's top edge, but never higher than RES under the world's object (or SZEL under the control bar when the world shows none): the card keeps its field and its links whole. What the lift
   * cannot save (a short window: the room under the object is smaller than the footer) is cut at the footer's top edge: the footer's text and its legal links stay whole and reachable (a clip-path
   * also takes the cut part out of hit-testing; the other three sides keep 40 px of room, so what hangs outside the box, like the contact line's node, is not cut). Done on a scroll and after a
   * placement, one frame later, so what is measured is what is laid out. The lift is the scroll's own position, not an animation (no transition on it). (A z-index over the label did the same
   * as the clip, but it made the compositor draw a black band over the top of the world in the software renderer; the clip needs no stacking change.)
   */
  /** The label under its object as the contact end's ground plate (a full-width plate flush with the bottom of the screen); the open form (form mode) and a narrow window keep the card. */
  const lemezE = (el: HTMLElement): boolean => el.hasAttribute('data-cimke-lemez')

  let vagRaf: number | null = null
  /** The plate's top edge last told to `lemezJelez` (null: no plate pinned). */
  let lemezUtolso: number | null = null
  const lemezKuld = (teteje: number | null): void => {
    if (teteje === lemezUtolso) return
    lemezUtolso = teteje
    lemezJelez(teteje)
  }
  /** The lift in px (0: none) and the leader line's y1 before it (null: no line). */
  let emeles = 0
  let vonalY1: number | null = null
  const vonalIgazit = (): void => {
    if (vonalY1 !== null) vonal.setAttribute('y1', String(vonalY1 - emeles))
  }
  const lablecVag = (): void => {
    vagRaf = null
    if (!emelt) return
    const lablec = document.querySelector<HTMLElement>('footer.tsec')
    const r = emelt.getBoundingClientRect()
    // where the label stands unlifted: the box includes the lift
    const alja = r.bottom + emeles
    const foTeteje = lablec ? lablec.getBoundingClientRect().top : Infinity
    // the ground plate goes on into the footer (same ground, no air between them): it is lifted flush, rounded down so it runs under the footer's edge by a part of a px (never a hair of the world between the two); a card keeps SZEL clear
    const lemez = lemezE(emelt)
    const leg = lemez ? 0 : SZEL
    let uj = 0
    if (alja > foTeteje - leg) {
      const t = dobozok.get(aktualisId)
      const padlo = t ? t.doboz.y1 + RES : Math.max(0, fent()) + SZEL
      const fel = Math.min(alja - (foTeteje - leg), r.top + emeles - padlo)
      uj = Math.max(0, lemez ? Math.floor(fel) : Math.round(fel))
    }
    if (uj !== emeles) {
      emeles = uj
      if (uj > 0) emelt.style.translate = `0 ${-uj}px`
      else emelt.style.removeProperty('translate')
      vonalIgazit()
    }
    const atfed = Math.ceil(alja - emeles - foTeteje)
    if (atfed > 0) emelt.style.clipPath = `inset(-40px -40px ${atfed}px -40px)`
    else emelt.style.removeProperty('clip-path')
    // where the plate starts on the screen: its place (the layout's top, never the arrival's transform) less the lift
    const hely = parseFloat(emelt.style.top)
    lemezKuld(lemez && Number.isFinite(hely) ? Math.round(hely - emeles) : null)
    if (fokuszCel) fokuszLatszik(atfed > 0 ? foTeteje : Infinity)
  }

  /**
   * Keeps a keyboard focus in the pinned label in sight (WCAG 2.4.7, 2.4.11). Two things can hide it: the label is held to its room and scrolls in itself, but it was pinned after the browser had
   * scrolled the page to the focused control in the flow, so the control can sit in the part scrolled off (a 1366 x 768 laptop at 125 %: Shift+Tab into the Eset column); and at the page's end
   * the footer's cut hides the label's last rows (1280 x 720: the form row). The label's own scroll brings the control into its window; for the cut, the page goes back up by what the cut hides,
   * so the footer moves down and the lift and the cut follow on the scroll (lablecVag). Only for a focus that came by keyboard (`:focus-visible`) and only for FOKUSZ_IDO after it arrived (the
   * pinning comes a frame or two after the focus): a click, a wheel, a touch or a paging key hands the page back to the visitor, so a mouse visitor who scrolls on is never pulled back. `vagas`:
   * the footer's top edge where it cuts the label (Infinity: no cut).
   */
  let fokuszCel: Element | null = null
  let fokuszIg = 0
  const fokuszLatszik = (vagas: number): void => {
    const f = fokuszCel
    if (!f || !emelt) return
    if (performance.now() > fokuszIg || !f.isConnected || document.activeElement !== f) {
      fokuszCel = null
      return
    }
    if (!emelt.contains(f)) return
    let r = f.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) return
    if (emelt.scrollHeight > emelt.clientHeight + 1) {
      const c = emelt.getBoundingClientRect()
      const ablakFent = c.top + emelt.clientTop + FOKUSZ_RES
      const ablakLent = c.top + emelt.clientTop + emelt.clientHeight - FOKUSZ_RES
      const le = r.bottom > ablakLent ? Math.min(r.bottom - ablakLent, r.top - ablakFent) : r.top < ablakFent ? r.top - ablakFent : 0
      if (Math.abs(le) >= 1) {
        emelt.scrollTop += Math.round(le)
        r = f.getBoundingClientRect()
      }
    }
    const takart = r.bottom + FOKUSZ_RES - vagas
    if (takart >= 1) window.scrollBy({ top: -Math.ceil(takart + SZEL), behavior: 'instant' })
  }
  /**
   * A control focused while its label was still in the flow (the browser scrolled the page to it, so the stop changed and the label was pinned) can be one the pinned layout hides: the Eset
   * column hides the picture's summary. The focus would fall to the page's start; it goes to the label's nearest shown control before it instead (the first one when none is before it).
   */
  const fokuszMent = (el: HTMLElement): void => {
    const f = document.activeElement
    if (!(f instanceof HTMLElement) || f === el || !el.contains(f) || f.getClientRects().length > 0) return
    const lathato = [...el.querySelectorAll<HTMLElement>(FOKUSZALHATO)].filter((x) => x.getClientRects().length > 0)
    const cel = lathato.filter((x) => x.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1) ?? lathato[0]
    if (!cel) return
    cel.focus({ preventScroll: true })
    if (fokuszCel === f) fokuszCel = cel
  }
  const fokuszBe = (e: FocusEvent): void => {
    const t = e.target
    if (!(t instanceof Element) || !t.closest('.vf-cimke')) return
    let billentyu = true
    try {
      billentyu = t.matches(':focus-visible')
    } catch {
      /* a browser without :focus-visible: treat it as a keyboard focus */
    }
    if (!billentyu) return
    fokuszCel = t
    fokuszIg = performance.now() + FOKUSZ_IDO
    vagKerj()
  }
  const fokuszEl = (): void => {
    fokuszCel = null
  }
  const lapozo = (e: KeyboardEvent): void => {
    if (LAPOZO.has(e.key)) fokuszCel = null
  }
  document.addEventListener('focusin', fokuszBe)
  window.addEventListener('wheel', fokuszEl, { passive: true })
  window.addEventListener('touchstart', fokuszEl, { passive: true })
  window.addEventListener('pointerdown', fokuszEl, { passive: true })
  window.addEventListener('keydown', lapozo)
  const vagKerj = (): void => {
    if (vagRaf === null) vagRaf = requestAnimationFrame(lablecVag)
  }
  window.addEventListener('scroll', vagKerj, { passive: true })

  const cimkeElem = (id: string): HTMLElement | null =>
    id ? document.querySelector<HTMLElement>(`[data-vilag-megallo="${CSS.escape(id)}"] .vf-cimke`) : null

  const lerak = (): void => {
    if (emelt) {
      ro?.unobserve(emelt)
      emelt.removeAttribute('data-cimke')
      emelt.removeAttribute('data-cimke-urlap')
      emelt.removeAttribute('data-cimke-lemez')
      emelt.style.removeProperty('left')
      emelt.style.removeProperty('top')
      emelt.style.removeProperty('max-height')
      emelt.style.removeProperty('max-width')
      emelt.style.removeProperty('overflow-y')
      emelt.style.removeProperty('clip-path')
      emelt.style.removeProperty('translate')
      emelt = null
    }
    emeles = 0
    vonalY1 = null
    lemezKuld(null)
    root.removeAttribute('data-cimke-tomor')
    root.removeAttribute('data-cimke-alacsony')
    root.removeAttribute('data-cimke-oldal')
    svg.style.display = 'none'
  }

  const helyez = (): void => {
    raf = null
    const el = cimkeElem(aktualisId)
    if (!el) {
      // back to a stop without a label (the opening): the label that leaves goes the same way as at any other stop change, a copy that shrinks away where it stood (uveg-lap.ts)
      szellem(emelt)
      lerak()
      keretKuld(null)
      return
    }
    if (emelt !== el) {
      szellem(emelt) // the label that leaves keeps a copy of itself where it stood and shrinks away while the new one rises (uveg-lap.ts)
      lerak()
      emelt = el
      ro?.observe(el)
    }
    const k: Keret = { sw: root.clientWidth, sh: window.innerHeight, fent: Math.max(0, fent()), lent: 0, szel: SZEL, res: RES }
    // the tighter type (vilag-elrendezes.css) in the narrow band layout and on a short screen; it follows the sizes the layout uses, so the two never disagree
    const tomor = elonyOldal(k.sw, k.sh) === 'alatt' || k.sh < TOMOR_ALATT
    root.toggleAttribute('data-cimke-tomor', tomor)
    root.toggleAttribute('data-cimke-alacsony', !tomor && k.sh < ALACSONY_ALATT)
    // lifted first, then measured at its full height: the pinned label has its own width (vilag-elrendezes.css), never wider than the screen left of the chapter rail where it stands at the side
    const sav = Math.max(0, jobb())
    const alul = el.hasAttribute('data-cimke-alul')
    const oldal = elonyOldal(k.sw, k.sh, alul)
    // form mode (owner pick 2026-12-07, option B of the review's three for the Kapcsolat form): a label under its object whose form is open folds the rest of its rows away (vilag-fooldal.css) and rises to the top of the screen,
    // under the control bar, over the object, so the whole form and its send key are in sight without a scroll inside the label (1280 x 720: the band under the address had 403 px for 821 px)
    const urlapMod = alul && el.querySelector('details[open] form') !== null
    el.toggleAttribute('data-cimke-urlap', urlapMod)
    // the contact end's ground plate (owner pick 2026-12-07, "Egy lemez"): the label is a full-width plate flush with the bottom of the screen (vilag-fooldal.css), the world gets the screen above it; the open form
    // and a window under LEMEZ_MIN wide keep the card. The attribute is set before the label is measured, so the CSS and the placement agree.
    const lemez = alul && !urlapMod && k.sw >= LEMEZ_MIN
    el.toggleAttribute('data-cimke-lemez', lemez)
    // the side the label will take, on the root before it is measured: the column's own width (a label with data-cimke-dokk, vilag-fooldal.css) applies at the side only, in this layout's own terms
    root.setAttribute('data-cimke-oldal', oldal)
    el.setAttribute('data-cimke', 'be')
    // the label's own scroll survives a re-placement (the world's frame easing re-places it every frame): measuring it at full height drops the scroll box
    const gorgetve = el.scrollTop
    el.style.removeProperty('max-height')
    el.style.removeProperty('overflow-y')
    el.style.removeProperty('overflow-x')
    el.style.maxWidth = lemez ? `${k.sw}px` : `${Math.max(10 * SZEL, k.sw - sav - 2 * SZEL)}px`
    const w = el.offsetWidth
    const h = el.offsetHeight
    const szabad = szabadTer(lemez ? { ...k, szel: 0 } : k, w, h, sav, alul)
    keretKuld(szabad)
    // the label's own room: the column's height, or the band under the free area. A taller label (a short screen, a large zoom) is held to it and scrolls in itself, so it never covers its
    // object, never goes under the control bar and is never cut off below the screen
    const hMax = Math.floor(oldal === 'bal' || urlapMod ? k.sh - k.lent - k.fent - 2 * SZEL : k.sh - k.lent - (lemez ? 0 : SZEL) - szabad.y1 - RES)
    const hFer = Math.max(3 * SZEL, Math.min(h, hMax))
    if (hFer < h) {
      el.style.maxHeight = `${hFer}px`
      el.style.overflowY = 'auto'
      // a scrolling card never scrolls sideways: its words wrap to its width, and a fraction of a pixel of overflow (the content box minus the bar) must not bring a second bar
      el.style.overflowX = 'hidden'
      if (gorgetve > 0) el.scrollTop = gorgetve
    }
    // a details whose summary this layout hides (the Eset column shows its picture with no "Az eredeti kép" key) cannot be opened by the visitor: it stands open
    for (const d of el.querySelectorAll('details')) {
      const s = d.querySelector(':scope > summary')
      if (!d.open && s && getComputedStyle(s).display === 'none') d.open = true
    }
    fokuszMent(el)
    // in the label's own room, level with its object while the world shows it (with the leader line to it), else at the start of the room
    // a docked label (data-cimke-dokk) at the side keeps to the top of its column, under the control bar, and has no leader line: its object carries its own markers (jelolok-lap.ts)
    const t = dobozok.get(aktualisId)
    const zona = (): Pick<CimkeHely, 'x' | 'y' | 'oldal' | 'vonal'> => zonaHely(szabad, t ? t.doboz : null, t ? t.horgony : null, w, hFer, k, oldal)
    const hely: Pick<CimkeHely, 'x' | 'y' | 'oldal' | 'vonal'> =
      oldal === 'bal' && el.hasAttribute('data-cimke-dokk')
        ? { x: k.szel, y: Math.round(k.fent + k.szel), oldal: 'bal', vonal: null }
        : lemez
          ? // the plate has no leader line: it stands right under the address, edge to edge
            { x: 0, y: Math.round(k.sh - k.lent - hFer), oldal: 'alatt', vonal: null }
          : urlapMod
            ? { x: zona().x, y: Math.round(k.fent + k.szel), oldal, vonal: null }
            : zona()
    // in form mode the room under the risen label takes the world's object when it is a third of the screen or more (1920 x 1080: the address stands under the form); on a shorter screen
    // the object stays in the band's free area, under the label, until the form is closed
    if (urlapMod) {
      const alatta = Math.round(hely.y + hFer + RES)
      const also = Math.round(k.sh - k.lent - SZEL)
      if (also - alatta >= SZABAD_MIN * (k.sh - k.fent)) keretKuld({ x0: 0, y0: alatta, x1: Math.round(Math.max(1, k.sw - sav)), y1: also })
    }
    el.style.left = `${hely.x}px`
    el.style.top = `${hely.y}px`
    el.setAttribute('data-oldal', hely.oldal)
    if (hely.vonal) {
      vonalY1 = hely.vonal.y1
      vonal.setAttribute('x1', String(hely.vonal.x1))
      vonal.setAttribute('y1', String(hely.vonal.y1 - emeles))
      vonal.setAttribute('x2', String(hely.vonal.x2))
      vonal.setAttribute('y2', String(hely.vonal.y2))
      svg.style.display = ''
    } else {
      vonalY1 = null
      svg.style.display = 'none'
    }
    vagKerj()
  }

  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }
  svg.style.display = 'none'
  root.classList.add('vf-cimkek')
  // without a ResizeObserver: a label's details opened or closed ('toggle' does not bubble, so it is caught on the way down)
  if (!ro) document.addEventListener('toggle', kerj, true)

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
      if (vagRaf !== null) cancelAnimationFrame(vagRaf)
      vagRaf = null
      window.removeEventListener('scroll', vagKerj)
      document.removeEventListener('focusin', fokuszBe)
      window.removeEventListener('wheel', fokuszEl)
      window.removeEventListener('touchstart', fokuszEl)
      window.removeEventListener('pointerdown', fokuszEl)
      window.removeEventListener('keydown', lapozo)
      fokuszCel = null
      lerak()
      keretKuld(null)
      ro?.disconnect()
      document.removeEventListener('toggle', kerj, true)
      root.classList.remove('vf-cimkek')
      svg.remove()
    },
  }
}

// The page side of the world's markers (owner pick 2026-12-07, concept B "Jelölők a világban": the world's objects carry the words, not one card hanging beside them). The first stop to get them was
// Bizonyíték: each proof row of the stop's label (`li[data-munka]`: the kind, the name, the link) gets a marker on its screen of the works station, a ring on the screen's top edge with a stem and a short
// tag (the kind and the name); the second is Bizalom: each step of "Hogyan megy" gets a marker on its node of the line (the time and the step's name; a step has no link, so its marker only points). The label stays the page's real HTML and the way in for the keyboard and the screen reader; the markers are the same links drawn where the work stands, so they are
// `aria-hidden` and out of the Tab order. At Bizonyíték (owner decision 2026-12-08, "the works stand on the world's cards only") the docked label no longer draws the rows (vilag-fooldal.css hides them visually and
// leaves them in the page), so the markers of the area that is open stay lit with their tags (kind, name, an arrow for what the click does, the demo's simulated-data note), a work whose screen is out of the
// picture waits at the picture's edge, and a row link in keyboard focus lights its marker with a focus ring. Pointing at either one (a marker, a proof row, or an area's whole block) points at the other and asks the world, with the `vilag:jatek` event (`munkak`,
// `forras: 'lap'`), to let the other screens dim; a click on a marker is a click on its row's link. Positions come from the world's per-screen boxes (`TargyHely.reszek`); a screen outside the free
// area (under the label, off the canvas) has no marker. The layer is one aria-hidden element over the canvas; the world's own words stay the world's.
// The markers show only while the camera is at the stop (owner 2026-12-09, "elő se kellene még jönnie"): the page names the next stop half way between two anchors, where the camera is still on its
// way (at Bizonyíték the wall is still forming and the open area's works stood at the picture's edge, over screens the visitor had not reached). The world hands over its camera's place with the
// boxes, and the layer shows once that place is near the stop and hides once it has left (utvonal.ts `megerkezett`): the camera's place, not the scroll's, so a fast scroll or a jump never shows them early.
// At Bizonyíték every screen the works walk rests at counts (owner 2026-12-10, "elsőnél nincs is semmi hozzárendelve"): a work with no proof row in the label (the QR-code manual, a screen of the walk
// that no area lists) gets a marker of its own from the work's facts (content/munkak.ts: its kind, its name, its link), which a click follows like a row's link.
import { ALLOMAS_MUNKAK, teny, type MunkaId } from '../../content/munkak.ts'
import type { Doboz } from '../../vilag/cimkek.ts'
import type { TargyHely, TargyReszlet } from '../../vilag/tipusok.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'
import { NYUGALOM, munkaPihenoHely } from './utvonal.ts'

/** What a stop with markers is made of: its rows in the label and what its markers say. `munka` of a row is the id of the world's part (`TargyReszlet.id`) it stands for. */
interface Megallo {
  /** The stop's id (the label's `data-vilag-megallo`, and the id of the object that carries the parts). */
  id: string
  /** The rows of the label, one per part of the world's object. */
  sorok: string
  /** The block of the label a row belongs to (an area): pointing at its heading points at all its rows; null: none. */
  blokk: string | null
  /** The marker's small line (the kind, the time) and its name, read from the row. */
  fajta: string
  nev: string
  /** The row's link, which a click on the marker follows; false: the rows have none and the markers only point. */
  link: boolean
  /** The parts' ids in the object's order, left to right (for the side a part with no box is on); null: the rows' own order. */
  sorrend: readonly string[] | null
  /** The row's small note, shown in the tag under the name (the demo's simulated-data notice); null: the rows have none. */
  jegyzet: string | null
  /** The markers of the block that is open (not `data-zarva`) keep their tags lit: the rows are not drawn in the label, so the markers are where the works are read. */
  mindig: boolean
  /** The tags stand above and below the line in turn (a line of steps: the neighbours are too close for every tag to stand beside its own stem); the exit's way out stands below. */
  valto: boolean
  /** The rings carry the row's place in the list as a number (the steps; a row with `data-vege` is the exit and has a glyph of its own, drawn by the style). */
  szamoz: boolean
}
const MEGALLOK: Readonly<Record<string, Megallo>> = {
  bizonyitek: { id: 'bizonyitek', sorok: '.vf-bizonyitekok li[data-munka]', blokk: '.vf-terulet', fajta: '.vf-fajta', nev: 'a', link: true, sorrend: ALLOMAS_MUNKAK, jegyzet: '.vf-jegyzet', mindig: true, valto: false, szamoz: false },
  // Menetrend (the stop's id is still `bizalom`): the five steps and the exit's two ways, all in the label's `.vf-folyamat` block that the docked column does not draw, so every tag stays lit
  bizalom: { id: 'bizalom', sorok: '.vf-folyamat li[data-munka]', blokk: '.vf-folyamat', fajta: '.vf-cimke-szo', nev: 'strong', link: false, sorrend: null, jegyzet: '.vf-jegyzet', mindig: true, valto: true, szamoz: true },
}
const celSel = (m: Megallo, resz: string): string => `[data-vilag-megallo="${m.id}"] ${resz}`
/**
 * The stop's own rows and blocks, never those of the copy of the label that is leaving (uveg-lap.ts puts it in the same stop, right after the label, for its 170 ms: it holds the same rows). A marker built
 * from a copy's row would double the markers (7 became 14, the rings numbered 6 to 12) until the next stop change, and would point at a row that is gone when the copy goes.
 */
const sajat = (el: Element): boolean => el.closest('[data-szellem]') === null
/** A marker stays this far (CSS px) inside the free area's edges. */
const BELUL = 12
/** The least gap (CSS px) between two tags, and between a tag and another marker's ring. */
const RES = 6
/**
 * How far (CSS px) a screen may drift from where it was when the layout was placed and still carry its marker with it: the layout (every tag's side, every edge marker's place) stays, the rings ride
 * on their screens. The world sways with the pointer for 1.2 s after every move (`src/vilag/index.ts`, the eye follows the mouse): measured at the Bizonyíték stop from corner to corner, a screen that
 * shows moves up to 10 px (the front screen, under the label, up to 32 px) at 1246 to 1920, the Menetrend steps 3 px, and the camera's easing ends in sub-pixel steps. A drift past this is the camera
 * on its way: the layer goes out and is placed again at the next rest. Before (2 px), a mouse that went to a marker to click it took every marker away for a second and a half.
 */
const KOVET = 24
/** How much of a works screen's width (CSS px, and share of the screen) has to show in the free area for its ring to stand on the part that shows (`gyuruHely`). */
const LATSZO_MIN = 64
const LATSZO_RESZ = 0.3
/** A change of the camera's place (route share) smaller than this is the world's rounding (it hands its place over to 1e-4), not motion. */
const KAMERA_NYUGSZIK = 5e-5

/** What the layer asks of the route (vilag-fooldal.ts): whether the camera at a place is at a stop, whether a work out of the picture may wait at its edge there, and where the scroll puts the camera. */
export interface Ut {
  /** The camera at route position `p` is at stop `id` (`eddig`: it was a moment ago; utvonal.ts `megerkezett`, and the works walk at Bizonyíték). */
  ott(id: string, p: number, eddig: boolean): boolean
  /** A marker of the open block whose screen is out of the picture waits at the picture's edge (lit) only near the stop itself, not at the walk's other screens. */
  szelen(id: string, p: number): boolean
  /** The route position the scroll puts the camera at (the target it eases to). */
  cel(): number
}

export interface JeloloReteg {
  /** The world's latest object boxes (the stop's screens are in `reszek`) and its camera's place on the route in the same frame. */
  targyak(lista: readonly TargyHely[], p: number): void
  /** The stop the visitor is at. */
  aktualis(id: string): void
  /** Places the markers again (the free area or the control bar changed). */
  frissit(): void
  /** Removes the markers and every listener. */
  megsemmisit(): void
}

interface Jelolo {
  id: string
  el: HTMLButtonElement
  /** The label's row; null: the work has no row (a screen of the works walk that no area lists), and the marker follows `href`. */
  sor: HTMLElement | null
  link: HTMLElement | null
  href: string | null
  /** The tag's size (CSS px), measured when it is built and after a resize: it decides which side of the stem the tag stands on. */
  w: number
  h: number
  /** Where the ring stands in the viewport (CSS px) and the side its tag would take if nothing were in its way (see `elrendez`). */
  x: number
  y: number
  pref: string
  /** The ring stands on its screen (`lathato`), or at the picture's edge because the screen is out of it (`szelen`: it shows only while its work is pointed at or of the open block). */
  lathato: boolean
  szelen: boolean
  /** The tag stands below the ring (a stop whose tags alternate: `Megallo.valto`), and the least distance (CSS px) it keeps beyond its usual one, which clears the node's own tick under the ring. */
  lent: boolean
  dy0: number
}

/** A box in viewport CSS px. */
interface Dob {
  x0: number
  y0: number
  x1: number
  y1: number
}
const metszi = (a: Dob, b: Dob): boolean => a.x0 < b.x1 + RES && b.x0 < a.x1 + RES && a.y0 < b.y1 + RES && b.y0 < a.y1 + RES

/**
 * Builds the layer. `szabad` gives the free area the world was asked to draw into (CSS px of the viewport, null: the whole screen), `fent` the height of the control bar, `ut` the camera's stops and
 * target (`Ut`). The markers are built from the proof rows when the stop first needs them, so a page without the stop (or without the rows) gets none.
 */
export function jelolokEpit(szabad: () => Doboz | null, fent: () => number, ut: Ut): JeloloReteg {
  const ac = new AbortController()
  const { signal } = ac
  const gyoker = document.createElement('div')
  gyoker.className = 'vf-jelolok'
  gyoker.setAttribute('aria-hidden', 'true')
  gyoker.hidden = true
  document.body.append(gyoker)

  let jelolok: Jelolo[] = []
  let reszek: readonly TargyReszlet[] = []
  /** The stop the visitor is at, when it is one with markers. */
  let megallo: Megallo | null = null
  let lista: readonly TargyHely[] = []
  let emelt: readonly string[] | null = null
  let raf: number | null = null
  /** The layer's own font size in px (the markers' sizes are in em: the stem and the gap are read in it). */
  let em = 16
  let mert = false
  /** The camera's place on the route the world handed over last (null: none yet), and whether it was at the stop then. */
  let kamera: number | null = null
  let erkezett = false
  /** The layout of this rest is fixed for these free area, bar and type (`elrendez`); null: none yet, or the camera has moved since. */
  let rogzitett: string | null = null
  /** The rest watch (`nyugalomFigyel`): its frame, and the frames and the time since the world last handed boxes over. */
  let figyelo: number | null = null
  let mozgasKocka = 0
  let mozgasIdo = 0
  /** The stop's parts as the world handed them over last (each one's anchor in whole px and whether the camera is at it), and where they stood when the layout was placed. */
  let utolsoSig = ''
  let utolsoP: number | null = null
  /** The scroll's target as last read, and when it last changed; the world's frame time (the shortest of its recent hand-over intervals) and when it last handed over. */
  let utolsoCel: number | null = null
  let celIdo = 0
  const kozok: number[] = []
  let utolsoAtadas = 0
  /** Lit markers of the open block whose screens are out of the picture wait at its edge (decided with the layout: only near the stop itself, `Ut.szelen`). */
  let szelNyitott = false
  let rogzitettHely = new Map<string, { x: number; y: number; fokusz: boolean }>()

  /** Sends the screens the page points at to the world (none: every screen back to full light). */
  const kuld = (): void => {
    const idk = emelt ?? []
    const indexek = idk.map((id) => reszek.find((r) => r.id === id)?.i).filter((i): i is number => typeof i === 'number')
    document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'munkak', i: indexek[0] ?? null, forras: 'lap', kijeloltek: indexek } }))
  }

  /** Points at these works (null: none): marks the rows and the markers and asks the world to dim the other screens. */
  const emel = (idk: readonly string[] | null): void => {
    const uj = idk && idk.length > 0 ? idk : null
    if ((uj?.join('|') ?? '') === (emelt?.join('|') ?? '')) return
    emelt = uj
    for (const j of jelolok) {
      const be = uj?.includes(j.id) ?? false
      j.el.toggleAttribute('data-emel', be)
      j.sor?.toggleAttribute('data-emel', be)
    }
    gyoker.toggleAttribute('data-emelt', uj !== null)
    kerj()
    if (megallo?.blokk) {
      Array.from(document.querySelectorAll<HTMLElement>(celSel(megallo, megallo.blokk))).filter(sajat).forEach((t) => t.toggleAttribute('data-emel', uj !== null && jelolok.some((j) => uj.includes(j.id) && j.sor !== null && t.contains(j.sor))))
    }
    kuld()
  }

  const idkFelol = (cel: EventTarget | null): readonly string[] | null => {
    if (!(cel instanceof Element)) return null
    if (!megallo) return null
    const sor = cel.closest<HTMLElement>(`${celSel(megallo, megallo.sorok)}, .vf-jelolo`)
    if (sor?.dataset.munka) return [sor.dataset.munka]
    const t = megallo.blokk ? cel.closest<HTMLElement>(celSel(megallo, megallo.blokk)) : null
    if (!t) return null
    const mind = [...t.querySelectorAll<HTMLElement>('li[data-munka]')].map((l) => l.dataset.munka!).filter(Boolean)
    return mind.length > 0 ? mind : null
  }

  /** Builds one marker: from a row (`sor`, its `link`), or for a work with no row from its facts (`href`). */
  const ujJelolo = (m: Megallo, id: string, sor: HTMLElement | null, link: HTMLElement | null, href: string | null, fajta: string, nev: string, jegyzet: string): void => {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = 'vf-jelolo'
    el.tabIndex = -1
    el.dataset.munka = id
    if (sor?.dataset.vege) el.dataset.vege = sor.dataset.vege
    if (!link && !href) el.dataset.pontos = ''
    // a link that opens in a new tab gets the arrow that leaves (↗), one that goes on in the tab the plain one (→)
    else if ((link instanceof HTMLAnchorElement && link.target === '_blank') || (href !== null && /^https?:/.test(href))) el.dataset.kulso = ''
    el.innerHTML =
      '<span class="vf-jelolo-gyuru"></span><span class="vf-jelolo-szal"></span><span class="vf-jelolo-cimke"><span class="vf-jelolo-fajta"></span><span class="vf-jelolo-nev"></span>' +
      (jegyzet ? '<span class="vf-jelolo-jegyzet"></span>' : '') +
      '</span>'
    if (m.szamoz && !sor?.dataset.vege) el.querySelector<HTMLElement>('.vf-jelolo-gyuru')!.dataset.szam = String(jelolok.length + 1)
    el.querySelector('.vf-jelolo-fajta')!.textContent = fajta
    el.querySelector('.vf-jelolo-nev')!.textContent = nev
    if (jegyzet) el.querySelector('.vf-jelolo-jegyzet')!.textContent = jegyzet
    const cim = link instanceof HTMLAnchorElement ? link.href : href
    if (link || href) {
      // the marker stands for its row's link: a plain click follows it, a click with a modifier or the middle button keeps the browser's own meaning (a new tab or window), as on the link itself
      const kovet = (e: MouseEvent): void => {
        const ujLap = e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey
        if (ujLap && cim) {
          e.preventDefault()
          window.open(cim, '_blank', 'noopener')
        } else if (e.button === 0) {
          if (link) link.click()
          else if (href !== null && el.dataset.kulso !== undefined) window.open(href, '_blank', 'noopener')
          else if (href !== null) window.location.assign(href)
        }
      }
      el.addEventListener('click', kovet, { signal })
      el.addEventListener('auxclick', (e) => {
        if (e.button === 1) kovet(e)
      }, { signal })
    }
    gyoker.append(el)
    // a stop whose tags alternate: the steps one up, one down in turn; the exit's way on stands up, its way out down
    const lent = m.valto && (sor?.dataset.vege ? sor.dataset.vege === 'megall' : jelolok.length % 2 === 1)
    jelolok.push({ id, el, sor, link, href, w: 0, h: 0, x: 0, y: 0, pref: 'jf', lathato: false, szelen: false, lent, dy0: 0 })
  }

  const epit = (): void => {
    if (jelolok.length > 0 || !megallo) return
    const m = megallo
    Array.from(document.querySelectorAll<HTMLElement>(celSel(m, m.sorok))).filter(sajat).forEach((sor) => {
      const id = sor.dataset.munka
      const link = m.link ? sor.querySelector<HTMLElement>('a') : null
      // one marker per work: a second row with the same id (whatever its source) never makes a second ring
      if (!id || (m.link && !link) || jelolok.some((j) => j.id === id)) return
      const fajta = sor.querySelector(m.fajta)?.textContent?.trim() ?? ''
      const nev = sor.querySelector(m.nev)?.textContent?.trim() ?? ''
      const jegyzet = m.jegyzet ? (sor.querySelector(m.jegyzet)?.textContent?.trim() ?? '') : ''
      ujJelolo(m, id, sor, link, null, fajta, nev, jegyzet)
    })
    // the works of the walk that no row lists (the station shows every work; the label's areas list the proof): a marker of their own, from the work's facts, once the stop has rows at all
    if (m.sorrend && m.link && jelolok.length > 0) {
      for (const id of m.sorrend) {
        if (jelolok.some((j) => j.id === id)) continue
        const t = teny(id as MunkaId)
        ujJelolo(m, id, null, null, t.href, t.fajta, t.nev, '')
      }
    }
    nyitottFrissit()
  }

  /** The markers of the block that is open keep their tags lit (a stop that says so: its rows are not drawn in the label). */
  function nyitottFrissit(): void {
    if (!megallo) return
    const m = megallo
    for (const j of jelolok) {
      const t = m.mindig && m.blokk && j.sor ? j.sor.closest(m.blokk) : null
      j.el.toggleAttribute('data-nyitott', t !== null && !t.hasAttribute('data-zarva'))
    }
    kerj()
  }

  /** Measures a marker's tag (a hidden marker measures 0: it is measured again once it shows). */
  const meretEgy = (j: Jelolo): void => {
    const c = j.el.querySelector<HTMLElement>('.vf-jelolo-cimke')
    if (c) {
      j.w = c.offsetWidth
      j.h = c.offsetHeight
    }
  }

  const meret = (): void => {
    em = parseFloat(getComputedStyle(gyoker).fontSize) || 16
    for (const j of jelolok) meretEgy(j)
  }

  /** The place of part `id` in the object's order (left to right): the stop's own list, else the rows' order. */
  const sorrendben = (id: string): number => (megallo?.sorrend ? megallo.sorrend.indexOf(id) : jelolok.findIndex((j) => j.id === id))

  /**
   * Whether the camera rests: no moving hand-over from the world for `NYUGALOM.kepkocka` of the layer's frames and `NYUGALOM.ms` (at least two of the world's frames), and the scroll has stood still
   * for `NYUGALOM.cel` (the world hands boxes over only when one moved by a whole pixel, or the camera's place changed; `targyak` says which of those are motion). Both a count and a time, because a
   * software-rendered world draws a frame in up to 0.2 s, and a frame count alone would call a gap between two of its frames a rest.
   */
  const nyugszik = (): boolean => figyelo === null
  /** Watches for the rest after the last hand-over (one loop of frames at a time), then places the markers. */
  const nyugalomFigyel = (): void => {
    mozgasKocka = 0
    mozgasIdo = performance.now()
    if (figyelo !== null) return
    const lep = (): void => {
      mozgasKocka++
      const most = performance.now()
      celFigyel(most)
      const vilagKocka = kozok.length > 0 ? Math.min(...kozok) : 0
      if (mozgasKocka >= NYUGALOM.kepkocka && most - mozgasIdo >= Math.max(NYUGALOM.ms, 2 * vilagKocka) && most - celIdo >= NYUGALOM.cel) {
        figyelo = null
        kerj()
        return
      }
      figyelo = requestAnimationFrame(lep)
    }
    figyelo = requestAnimationFrame(lep)
  }

  /** Reads the scroll's target and notes when it changed (true: it did). */
  const celFigyel = (most: number): boolean => {
    const c = ut.cel()
    if (utolsoCel !== null && Math.abs(c - utolsoCel) <= KAMERA_NYUGSZIK) return false
    utolsoCel = c
    celIdo = most
    return true
  }

  const reszekSig = (): string => reszek.map((r) => `${r.id}${r.fokusz ? '*' : ''}${r.horgony ? `${Math.round(r.horgony.x)},${Math.round(r.horgony.y)}` : '-'}`).join(';')
  /**
   * The parts of the stop are the ones the layout was placed for (the same one at the camera), each within `KOVET` px of where it was: the layout stays, and every marker on its screen rides with
   * it (its ring is moved by its own screen's drift, its tag goes with it on the side it has); an edge marker stays where it is. False: the layout no longer fits, nothing is moved.
   */
  const kovet = (): boolean => {
    if (reszek.length !== rogzitettHely.size) return false
    for (const r of reszek) {
      const v = rogzitettHely.get(r.id)
      if (!v || v.fokusz !== r.fokusz) return false
      // a screen out of the free area (under the label, past the edge) carries no ring: its marker waits at the edge, wherever the screen sways to (the front screen moves the most, 32 px at 1246)
      if (!jelolok.find((j) => j.id === r.id)?.lathato) continue
      if (!r.horgony || Math.abs(r.horgony.x - v.x) > KOVET || Math.abs(r.horgony.y - v.y) > KOVET) return false
    }
    for (const j of jelolok) {
      if (!j.lathato) continue
      const r = reszek.find((x) => x.id === j.id)
      const v = rogzitettHely.get(j.id)
      if (!r?.horgony || !v) continue
      j.el.style.transform = `translate(${Math.round(j.x + r.horgony.x - v.x)}px, ${Math.round(j.y + r.horgony.y - v.y)}px)`
    }
    return true
  }

  /** Which markers show of the fixed layout: every marker on its screen, and an edge marker (its screen is out of the picture) while its work is pointed at or of the open block. Never moves one. */
  const lathatosag = (): void => {
    for (const j of jelolok) {
      const szelenLatszik = j.szelen && ((emelt?.includes(j.id) ?? false) || (szelNyitott && j.el.hasAttribute('data-nyitott')))
      j.el.hidden = !(j.lathato || szelenLatszik)
    }
  }

  /**
   * Where a screen's ring stands: on its anchor (the middle of its top edge), or, for a works screen whose middle is under the label or in the chapter rail's room while enough of it shows beside
   * them, the middle of the part of its top edge inside the free area (owner 2026-12-10: every work screen in the picture has its marker; at the walk's first screen the next one stood two thirds in
   * the picture with its middle under the rail, and had none). A sliver at an edge keeps the edge marker.
   */
  const gyuruHely = (h: { x: number; y: number }, d: { x0: number; x1: number }, sz: Doboz): { x: number; y: number } => {
    const bal = sz.x0 + BELUL
    if (h.x >= bal && h.x <= sz.x1) return h
    const a = Math.max(d.x0, bal)
    const b = Math.min(d.x1, sz.x1 - BELUL)
    if (b - a < Math.max(LATSZO_MIN, LATSZO_RESZ * (d.x1 - d.x0))) return h
    return { x: (a + b) / 2, y: h.y }
  }

  /**
   * The layout, worked out ONCE for a rest of the camera at the stop (owner 2026-12-09, "a munkák részen a zászlók bugosak még mindig, össze vissza jelennek meg"): every ring, every tag's side and every
   * edge marker's place, for every marker of the stop, lit or not, so that pointing at a work, opening an area or the keyboard's focus only shows or hides a marker or a tag and never moves another.
   * Nothing is placed again until the camera moves (the layer goes out at once) and rests again, or the free area, the bar or the type changes. Before, the layer placed every marker in every frame of
   * the camera's way: the rings slid with the screens, the tags chose their sides afresh (or glided between them), and the edge markers stacked at the picture's edge as the screens left it.
   */
  const elrendez = (sz: Doboz, felso: number): void => {
    rogzitettHely = new Map(reszek.map((r) => [r.id, { x: r.horgony?.x ?? Number.NaN, y: r.horgony?.y ?? Number.NaN, fokusz: r.fokusz }]))
    szelNyitott = megallo !== null && kamera !== null && ut.szelen(megallo.id, kamera)
    const gyuru = 0.9 * em
    const tav = 2.5 * em
    const lepes = Math.ceil(2 * gyuru + RES)
    for (const j of jelolok) {
      const r = reszek.find((x) => x.id === j.id)
      const h = r?.horgony && megallo?.sorrend ? gyuruHely(r.horgony, r.doboz, sz) : r?.horgony
      // the ring (0.9 em) may reach to the free area's right edge, where the chapter rail's room begins; the left edge is the label's, the top the control bar's
      j.lathato = !!r && !!h && h.x >= sz.x0 + BELUL && h.x <= sz.x1 && h.y >= felso + BELUL && h.y <= sz.y1 - BELUL
      // a work whose screen is out of the picture (under the label, past the edge, behind the camera) has its marker at the free area's edge, on the side its screen is on: it shows while the work is
      // pointed at or of the open block, so the pointing still shows where it is (the station's order says the side when the world has no box for it)
      j.szelen = !j.lathato
      j.el.toggleAttribute('data-fokusz', !!r && j.lathato && r.fokusz)
      if (j.w === 0 && !j.el.hidden) meretEgy(j)
      if (j.szelen) {
        const fok = reszek.find((x) => x.fokusz)
        const balra = h ? h.x < sz.x0 + BELUL : fok ? sorrendben(j.id) < fok.i : true
        j.x = Math.round(balra ? sz.x0 + BELUL + em : sz.x1 - BELUL - em)
        j.y = Math.round(Math.min(sz.y1 - BELUL - em, Math.max(felso + BELUL + em, h?.y ?? fok?.horgony?.y ?? (felso + sz.y1) / 2)))
        j.pref = `${balra ? 'j' : 'b'}${j.y - j.h - tav >= felso + BELUL ? 'f' : 'l'}`
        j.dy0 = 0
        j.el.dataset.szelen = balra ? 'b' : 'j'
      } else {
        delete j.el.dataset.szelen
        if (!r || !h) continue
        // the tag stands up and to the right of its ring (the screen's top edge); where the right has no room it stands to the left, where the top has none it hangs below
        j.x = Math.round(h.x)
        j.y = Math.round(h.y)
        j.pref = `${h.x + j.w + BELUL <= sz.x1 ? 'j' : 'b'}${j.lent || h.y - j.h - tav < felso + BELUL ? 'l' : 'f'}`
        // a tag below the ring starts under the node's own tick (the box's bottom), not on the line
        j.dy0 = j.lent ? Math.max(0, Math.round(r.doboz.y1 - h.y + 0.6 * em - tav)) : 0
      }
    }
    // Edge markers: one ring never on another. Each takes the free place nearest its screen's height on its side (in the object's order), searching up and down by one ring's step, clear of every ring at
    // a screen's place and of the edge rings placed before it (the one in front of the picture's edge could be a screen's own ring: a filled ring and a hollow one stood side by side there).
    const helyben = jelolok.filter((j) => j.lathato)
    const foglaltGyuruk: { x: number; y: number }[] = helyben.map((j) => ({ x: j.x, y: j.y }))
    const utkozik = (x: number, y: number): boolean => foglaltGyuruk.some((o) => Math.abs(o.x - x) < 2 * gyuru + RES && Math.abs(o.y - y) < 2 * gyuru + RES)
    const yMin = Math.round(felso + BELUL + em)
    const yMax = Math.round(sz.y1 - BELUL - em)
    for (const j of jelolok.filter((x) => x.szelen).sort((p, q) => sorrendben(p.id) - sorrendben(q.id))) {
      let y = j.y
      for (let k = 1; k <= 40 && utkozik(j.x, y); k++) {
        const fel = j.y - Math.ceil(k / 2) * lepes
        const le = j.y + Math.ceil(k / 2) * lepes
        const c = k % 2 === 1 ? fel : le
        if (c >= yMin && c <= yMax) y = c
      }
      j.y = y
      foglaltGyuruk.push({ x: j.x, y: j.y })
    }
    // The tags: every ring is in the way of every tag, and the tags keep clear of each other. A tag takes its side if it is free and inside the free area, else the opposite one above/below, the other
    // side, or both turned (an edge marker's side is fixed: it stands inward). If no side is free the tag moves out along its stem, a third of a tag's height at a time (the stem grows with it), up to
    // three heights, in the order of the sides; if even that finds no place it takes the side where it covers least. The tags that are lit at the rest go first (the open block's, then the camera's
    // screen), then the ones a pointing may light; so a pointing never moves a lit tag. A stop whose tags alternate (`Megallo.valto`: a line of steps and its exit) has a second layout, the steps' tags
    // left of their stems instead of right; it is tried when the first leaves a tag with no free place (a crowded line, a narrow screen).
    const gyurukDoboz: Dob[] = jelolok.map((j) => ({ x0: j.x - gyuru, y0: j.y - gyuru, x1: j.x + gyuru, y1: j.y + gyuru }))
    let foglalt: Dob[] = gyurukDoboz
    const dobozOldal = (j: Jelolo, o: string, dy = 0): Dob => {
      const x0 = o[0] === 'j' ? j.x - 1 : j.x + 1 - j.w
      const y0 = o[1] === 'f' ? j.y - tav - dy - j.h : j.y + tav + dy
      return { x0, y0, x1: x0 + j.w, y1: y0 + j.h }
    }
    /** The stem from the ring to the tag (a hairline, from just clear of its own ring): another tag or ring must not stand across it either. */
    const szalDoboz = (j: Jelolo, o: string, dy: number): Dob =>
      o[1] === 'f' ? { x0: j.x, y0: j.y - tav - dy, x1: j.x, y1: j.y - gyuru - RES - 1 } : { x0: j.x, y0: j.y + gyuru + RES + 1, x1: j.x, y1: j.y + tav + dy }
    const forditV = (o: string): string => `${o[0]}${o[1] === 'f' ? 'l' : 'f'}`
    const forditH = (o: string): string => `${o[0] === 'j' ? 'b' : 'j'}${o[1]}`
    const nyitott = (j: Jelolo): boolean => j.el.hasAttribute('data-nyitott')
    const fontos = (j: Jelolo): number => (j.lathato ? (nyitott(j) ? 0 : j.el.hasAttribute('data-fokusz') ? 1 : 3) : nyitott(j) ? 2 : 4)
    const rendben = (d: Dob): boolean => d.x0 >= sz.x0 && d.x1 <= sz.x1 && d.y0 >= felso + BELUL && d.y1 <= sz.y1 - BELUL
    const szabad2 = (d: Dob, szal: Dob): boolean => rendben(d) && !foglalt.some((f) => metszi(d, f)) && !foglalt.some((f) => metszi(szal, f))
    const takar = (d: Dob): number => foglalt.reduce((o, f) => o + Math.max(0, Math.min(d.x1, f.x1) - Math.max(d.x0, f.x0)) * Math.max(0, Math.min(d.y1, f.y1) - Math.max(d.y0, f.y0)), 0)
    // the order is the priority, then the object's order: the same rest gives the same layout, whatever the visitor points at
    const kiosztando = [...jelolok].sort((p, q) => fontos(p) - fontos(q) || sorrendben(p.id) - sorrendben(q.id))
    /** A step's marker: its tag has the mirrored layout (a marker of a stop that alternates, but not the exit's). */
    const tukrozheto = (j: Jelolo): boolean => (megallo?.valto ?? false) && !j.szelen && !j.el.dataset.vege
    /** One try at every tag's place, in the order above; `tukor`: the steps' tags stand left of their stems. Returns the places, how many lit tags found none free, how many tags in all, and how far the tags moved out along their stems. */
    const proba = (tukor: boolean): { hely: Map<Jelolo, { o: string; dy: number }>; nincs: number; nincsMind: number; ut: number } => {
      foglalt = [...gyurukDoboz]
      const hely = new Map<Jelolo, { o: string; dy: number }>()
      let nincs = 0
      let nincsMind = 0
      let ut = 0
      for (const j of kiosztando) {
        const pref = tukor && tukrozheto(j) ? forditH(j.pref) : j.pref
        const sorrend = j.szelen ? [pref, forditV(pref)] : [pref, forditV(pref), forditH(pref), forditH(forditV(pref))]
        let jo: { o: string; dy: number } | null = null
        // the distance along the stem: a tag below the ring keeps its `dy0` (clear of the node's tick) on top of the steps outward, a third of a tag's height at a time (up to three heights: the tag stands at the nearest free place)
        const lepes3 = Math.ceil((j.h + RES) / 3)
        const dyKi = (c: string, k: number): number => (c[1] === 'l' ? j.dy0 : 0) + k * lepes3
        for (let k = 0; k <= 9 && !jo; k++) {
          const o = sorrend.find((c) => szabad2(dobozOldal(j, c, dyKi(c, k)), szalDoboz(j, c, dyKi(c, k))))
          if (o) jo = { o, dy: dyKi(o, k) }
        }
        if (!jo) {
          // nowhere free: the side where it covers least (the first on a tie)
          nincsMind++
          if (fontos(j) <= 2) nincs++
          let legjobb = pref
          let legkevesebb = Infinity
          for (const c of sorrend) {
            const t = takar(dobozOldal(j, c, dyKi(c, 0))) + (rendben(dobozOldal(j, c, dyKi(c, 0))) ? 0 : 1e6)
            if (t < legkevesebb) {
              legkevesebb = t
              legjobb = c
            }
          }
          jo = { o: legjobb, dy: dyKi(legjobb, 0) }
        }
        ut += jo.dy
        hely.set(j, jo)
        foglalt.push(dobozOldal(j, jo.o, jo.dy))
      }
      return { hely, nincs, nincsMind, ut }
    }
    let valasztott = proba(false)
    if (valasztott.nincsMind > 0 && kiosztando.some(tukrozheto)) {
      const tukor = proba(true)
      const jobb = tukor.nincs < valasztott.nincs || (tukor.nincs === valasztott.nincs && (tukor.nincsMind < valasztott.nincsMind || (tukor.nincsMind === valasztott.nincsMind && tukor.ut < valasztott.ut)))
      if (jobb) valasztott = tukor
    }
    for (const j of jelolok) {
      const jo = valasztott.hely.get(j)
      if (!jo) continue
      j.el.style.transform = `translate(${j.x}px, ${j.y}px)`
      j.el.dataset.oldal = jo.o
      if (jo.dy > 0) j.el.style.setProperty('--vf-tavolsag', `${jo.dy}px`)
      else j.el.style.removeProperty('--vf-tavolsag')
    }
  }

  const helyez = (): void => {
    raf = null
    erkezett = megallo !== null && kamera !== null && ut.ott(megallo.id, kamera, erkezett)
    const aktiv = megallo !== null && reszek.length > 0 && erkezett
    if (!aktiv) {
      gyoker.hidden = true
      rogzitett = null
      return
    }
    // the camera is on its way (between two rests, or still arriving): nothing is placed, and the layer that shows goes out at once (`data-mozog`: hidden, not removed, so the arrival's ping and the
    // steps' lighting do not start again at the next rest); a layer that has not shown at this arrival waits hidden
    if (!nyugszik()) {
      gyoker.toggleAttribute('data-mozog', true)
      return
    }
    epit()
    const sz = szabad() ?? { x0: 0, y0: 0, x1: document.documentElement.clientWidth, y1: window.innerHeight }
    const felso = Math.max(sz.y0, fent())
    const kulcs = `${sz.x0},${sz.y0},${sz.x1},${sz.y1},${felso},${em}`
    if (rogzitett !== kulcs) {
      // the tags are measured and the layout worked out with the layer in the page but out of sight (`data-mozog` is visibility: the sizes are real, nothing is seen half done)
      gyoker.toggleAttribute('data-mozog', true)
      gyoker.hidden = false
      for (const j of jelolok) j.el.hidden = false
      if (!mert) {
        meret()
        mert = true
      }
      elrendez(sz, felso)
      rogzitett = `${sz.x0},${sz.y0},${sz.x1},${sz.y1},${felso},${em}`
    }
    lathatosag()
    gyoker.hidden = false
    gyoker.toggleAttribute('data-mozog', false)
  }

  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }

  // a proof row or an area under the mouse or in focus points at the same works as the markers do
  document.addEventListener('pointerover', (e) => emel(idkFelol(e.target)), { signal })
  // a row link the keyboard reaches (the label does not draw the rows: they are visually hidden, so no focus ring can show on them) gives its marker the focus ring
  const billentyu = (cel: EventTarget | null): void => {
    const el = cel instanceof Element && cel.matches(':focus-visible') ? cel : null
    for (const j of jelolok) j.el.toggleAttribute('data-billentyu', el !== null && j.sor !== null && j.sor.contains(el))
  }
  document.addEventListener(
    'focusin',
    (e) => {
      emel(idkFelol(e.target))
      billentyu(e.target)
    },
    { signal },
  )
  document.addEventListener(
    'focusout',
    (e) => {
      if (!idkFelol(e.relatedTarget)) emel(null)
      billentyu(null)
    },
    { signal },
  )
  // an area opens or shuts (harmonika-lap.ts): its markers' tags come or go
  const figyel = new MutationObserver(nyitottFrissit)
  figyel.observe(document.body, { attributes: true, attributeFilter: ['data-zarva'], subtree: true })
  document.documentElement.addEventListener('pointerleave', () => emel(null), { signal })
  // a new size of the window or of the type: the tags are measured again at the next placement, and the layout is worked out again for the same rest
  const ujraMer = (): void => {
    mert = false
    for (const j of jelolok) j.w = 0
    rogzitett = null
    kerj()
  }
  window.addEventListener('resize', ujraMer, { signal })
  if (document.fonts?.ready) void document.fonts.ready.then(() => {
    if (!signal.aborted) ujraMer()
  })

  /** The parts the world hands over for the current stop. */
  const reszekFrissit = (): void => {
    reszek = megallo ? (lista.find((t) => t.id === megallo!.id)?.reszek ?? []) : []
  }

  return {
    targyak(uj, p) {
      lista = uj
      kamera = p
      // a camera that has left the stop takes the markers away in the frame the world drew, not one frame later (the next placement would): they come only with a placement, they go at once
      if (erkezett && megallo !== null && !ut.ott(megallo.id, p, true)) {
        erkezett = false
        gyoker.hidden = true
      }
      reszekFrissit()
      // a screen (a node) of the stop moved: a little (the world's sway with the pointer, the tail of the camera's easing), its marker rides with it and the layout stays; further, the layer goes out
      // in the same frame, and is placed again once the camera rests. The world also hands over when only the camera's place changed: that moves no ring, and a layout that has been placed stays.
      // Before a layout is placed, the camera's place counts too: on the works station the wall stands still while the camera passes the screen it rests at (a stretch of the scroll), and a
      // layout placed there blinked out again as the visitor scrolled on.
      // On the works walk the picture stands still while the camera eases over the last part of a screen's rest (about 0.9 s at 1920 x 1037, measured on a GPU; owner 2026-12-10, "nagyon késve
      // jelennek meg a zászlók"): a camera that rests at the same screen as the scroll's target is not on its way, though its place still changes. The scroll itself has to stand still too
      // (`NYUGALOM.cel`), so a visitor scrolling on across a screen gets no markers between two ticks.
      const most = performance.now()
      if (utolsoAtadas > 0 && most - utolsoAtadas < 500) {
        kozok.push(most - utolsoAtadas)
        if (kozok.length > 8) kozok.shift()
      }
      utolsoAtadas = most
      const celMozdult = celFigyel(most)
      const sig = reszekSig()
      const pihen = megallo?.id === 'bizonyitek' ? munkaPihenoHely(p) : null
      const egyHelyen = pihen !== null && utolsoCel !== null && pihen === munkaPihenoHely(utolsoCel)
      const kameraMozdult = utolsoP === null || (Math.abs(p - utolsoP) > KAMERA_NYUGSZIK && !egyHelyen)
      utolsoP = p
      const reszMozdult = sig !== utolsoSig
      utolsoSig = sig
      if ((reszMozdult && !(rogzitett !== null && kovet())) || (rogzitett === null && (kameraMozdult || celMozdult))) {
        if (!gyoker.hidden) gyoker.toggleAttribute('data-mozog', true)
        rogzitett = null
        nyugalomFigyel()
      }
      kerj()
    },
    aktualis(id) {
      const uj = MEGALLOK[id] ?? null
      if (uj === megallo) return
      // another stop (or none): the pointing ends, the markers of the old stop go, and the new stop's are built when it first shows (the camera has come to it)
      emel(null)
      for (const j of jelolok) j.el.remove()
      jelolok = []
      mert = false
      erkezett = false
      rogzitett = null
      utolsoSig = ''
      utolsoP = null
      megallo = uj
      reszekFrissit()
      kerj()
    },
    frissit() {
      kerj()
    },
    megsemmisit() {
      if (raf !== null) cancelAnimationFrame(raf)
      if (figyelo !== null) cancelAnimationFrame(figyelo)
      raf = null
      figyelo = null
      emel(null)
      ac.abort()
      figyel.disconnect()
      gyoker.remove()
      jelolok = []
    },
  }
}

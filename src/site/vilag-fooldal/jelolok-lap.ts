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
import { ALLOMAS_MUNKAK } from '../../content/munkak.ts'
import type { Doboz } from '../../vilag/cimkek.ts'
import type { TargyHely, TargyReszlet } from '../../vilag/tipusok.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'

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
  sor: HTMLElement
  link: HTMLElement | null
  /** The tag's size (CSS px), measured when it is built and after a resize: it decides which side of the stem the tag stands on. */
  w: number
  h: number
  /** Where the ring stands in the viewport (CSS px) and the side the tag would take if nothing were in its way (see `helyez`); `szelen`: the ring waits at the picture's edge. */
  x: number
  y: number
  pref: string
  /** How far (CSS px) the tag stands beyond its usual distance from the ring, along the stem: only when no side of the ring has a free place for it (see `helyez`). */
  dy: number
  szelen: boolean
  /** The side and the distance the lit tag stood on last time (null: the tag is not lit, or just arrived). A tag keeps its side while that side is still free (see `helyez`): the camera moves the rings all the time, and picking the best side afresh in every frame made two tags swap places four to six times in half a second. */
  elozo: string | null
  elozoDy: number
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
 * Builds the layer. `szabad` gives the free area the world was asked to draw into (CSS px of the viewport, null: the whole screen), `fent` the height of the control bar, `ott` whether the camera at
 * route position `p` is at stop `id` (`eddig`: it was a moment ago; utvonal.ts `megerkezett`). The markers are built from the proof rows when the stop first needs them, so a page without the stop
 * (or without the rows) gets none.
 */
export function jelolokEpit(szabad: () => Doboz | null, fent: () => number, ott: (id: string, p: number, eddig: boolean) => boolean): JeloloReteg {
  const ac = new AbortController()
  const { signal } = ac
  // the gliding of a tag that changes sides is motion: it runs where motion is allowed, and under reduced motion the tag simply stands on its new side
  const mozoghat = window.matchMedia('(prefers-reduced-motion: no-preference)')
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
  /** A stop whose tags alternate (`Megallo.valto`): whether the last placement used the mirrored layout, and whether the tags were shown in it (both start afresh when the layer hides or the stop changes). */
  let tukorVolt = false
  let mutatva = false
  const elrejt = (): void => {
    gyoker.hidden = true
    tukorVolt = false
    mutatva = false
  }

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
      j.sor.toggleAttribute('data-emel', be)
    }
    gyoker.toggleAttribute('data-emelt', uj !== null)
    kerj()
    if (megallo?.blokk) {
      Array.from(document.querySelectorAll<HTMLElement>(celSel(megallo, megallo.blokk))).filter(sajat).forEach((t) => t.toggleAttribute('data-emel', uj !== null && jelolok.some((j) => uj.includes(j.id) && t.contains(j.sor))))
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

  const epit = (): void => {
    if (jelolok.length > 0 || !megallo) return
    const m = megallo
    Array.from(document.querySelectorAll<HTMLElement>(celSel(m, m.sorok))).filter(sajat).forEach((sor) => {
      const id = sor.dataset.munka
      const link = m.link ? sor.querySelector<HTMLElement>('a') : null
      if (!id || (m.link && !link)) return
      const fajta = sor.querySelector(m.fajta)?.textContent?.trim() ?? ''
      const nev = sor.querySelector(m.nev)?.textContent?.trim() ?? ''
      const jegyzet = m.jegyzet ? (sor.querySelector(m.jegyzet)?.textContent?.trim() ?? '') : ''
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'vf-jelolo'
      el.tabIndex = -1
      el.dataset.munka = id
      if (sor.dataset.vege) el.dataset.vege = sor.dataset.vege
      if (!link) el.dataset.pontos = ''
      // a link that opens in a new tab gets the arrow that leaves (↗), one that goes on in the tab the plain one (→)
      else if (link instanceof HTMLAnchorElement && link.target === '_blank') el.dataset.kulso = ''
      el.innerHTML =
        '<span class="vf-jelolo-gyuru"></span><span class="vf-jelolo-szal"></span><span class="vf-jelolo-cimke"><span class="vf-jelolo-fajta"></span><span class="vf-jelolo-nev"></span>' +
        (jegyzet ? '<span class="vf-jelolo-jegyzet"></span>' : '') +
        '</span>'
      if (m.szamoz && !sor.dataset.vege) el.querySelector<HTMLElement>('.vf-jelolo-gyuru')!.dataset.szam = String(jelolok.length + 1)
      el.querySelector('.vf-jelolo-fajta')!.textContent = fajta
      el.querySelector('.vf-jelolo-nev')!.textContent = nev
      if (jegyzet) el.querySelector('.vf-jelolo-jegyzet')!.textContent = jegyzet
      if (link) {
        // the marker stands for its row's link: a plain click follows it, a click with a modifier or the middle button keeps the browser's own meaning (a new tab or window), as on the link itself
        const kovet = (e: MouseEvent): void => {
          const ujLap = e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey
          if (ujLap && link instanceof HTMLAnchorElement && link.href) {
            e.preventDefault()
            window.open(link.href, '_blank', 'noopener')
          } else if (e.button === 0) link.click()
        }
        el.addEventListener('click', kovet, { signal })
        el.addEventListener('auxclick', (e) => {
          if (e.button === 1) kovet(e)
        }, { signal })
      }
      gyoker.append(el)
      // a stop whose tags alternate: the steps one up, one down in turn; the exit's way on stands up, its way out down
      const lent = m.valto && (sor.dataset.vege ? sor.dataset.vege === 'megall' : jelolok.length % 2 === 1)
      jelolok.push({ id, el, sor, link, w: 0, h: 0, x: 0, y: 0, pref: 'jf', dy: 0, szelen: false, lent, dy0: 0, elozo: null, elozoDy: 0 })
    })
    nyitottFrissit()
  }

  /** The markers of the block that is open keep their tags lit (a stop that says so: its rows are not drawn in the label). */
  function nyitottFrissit(): void {
    if (!megallo) return
    const m = megallo
    for (const j of jelolok) {
      const t = m.mindig && m.blokk ? j.sor.closest(m.blokk) : null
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

  /** Whether a marker's tag is lit now: the screen the camera is at, a work the visitor points at, a work of the open block; while some are pointed at, only those. */
  const cimkeLatszik = (j: Jelolo): boolean => {
    const pontoz = emelt?.includes(j.id) ?? false
    if (j.el.hidden || (emelt !== null && !pontoz)) return false
    return pontoz || j.el.hasAttribute('data-fokusz') || j.el.hasAttribute('data-nyitott')
  }

  const helyez = (): void => {
    raf = null
    erkezett = megallo !== null && kamera !== null && ott(megallo.id, kamera, erkezett)
    const aktiv = megallo !== null && reszek.length > 0 && erkezett
    if (!aktiv) {
      elrejt()
      return
    }
    gyoker.hidden = false
    epit()
    if (!mert) {
      meret()
      mert = true
    }
    const sz = szabad() ?? { x0: 0, y0: 0, x1: document.documentElement.clientWidth, y1: window.innerHeight }
    const felso = Math.max(sz.y0, fent())
    const gyuru = 0.9 * em
    const tav = 2.5 * em
    for (const j of jelolok) {
      const r = reszek.find((x) => x.id === j.id)
      const h = r?.horgony
      // the ring (0.9 em) may reach to the free area's right edge, where the chapter rail's room begins; the left edge is the label's, the top the control bar's
      const lathato = !!r && !!h && h.x >= sz.x0 + BELUL && h.x <= sz.x1 && h.y >= felso + BELUL && h.y <= sz.y1 - BELUL
      // a work pointed at (or of the open block) whose screen is out of the picture (under the label, past the edge, behind the camera) gets its marker at the free area's edge, on the side its screen
      // is on, so the pointing still shows where it is (the station's order says the side when the world has no box for it)
      const szelen = !lathato && ((emelt?.includes(j.id) ?? false) || j.el.hasAttribute('data-nyitott'))
      j.el.hidden = !lathato && !szelen
      if (!j.el.hidden && j.w === 0) meretEgy(j)
      j.el.toggleAttribute('data-fokusz', !!r && lathato && r.fokusz)
      j.szelen = szelen
      if (szelen) {
        const fok = reszek.find((x) => x.fokusz)
        const balra = h ? h.x < sz.x0 + BELUL : fok ? sorrendben(j.id) < fok.i : true
        j.x = Math.round(balra ? sz.x0 + BELUL + em : sz.x1 - BELUL - em)
        j.y = Math.round(Math.min(sz.y1 - BELUL - em, Math.max(felso + BELUL + em, h?.y ?? fok?.horgony?.y ?? (felso + sz.y1) / 2)))
        j.pref = `${balra ? 'j' : 'b'}${j.y - j.h - tav >= felso + BELUL ? 'f' : 'l'}`
        j.dy0 = 0
        j.el.dataset.szelen = balra ? 'b' : 'j'
      } else {
        delete j.el.dataset.szelen
        if (!lathato || !r || !h) continue
        // the tag stands up and to the right of its ring (the screen's top edge); where the right has no room it stands to the left, where the top has none it hangs below
        j.x = Math.round(h.x)
        j.y = Math.round(h.y)
        j.pref = `${h.x + j.w + BELUL <= sz.x1 ? 'j' : 'b'}${j.lent || h.y - j.h - tav < felso + BELUL ? 'l' : 'f'}`
        // a tag below the ring starts under the node's own tick (the box's bottom), not on the line
        j.dy0 = j.lent && r ? Math.max(0, Math.round(r.doboz.y1 - h.y + 0.6 * em - tav)) : 0
      }
    }
    // Edge markers keep clear of the rings that are at a screen's place (they stand at the picture's edge at the height of the screen they stand for, where its neighbour's ring may be) by going up, and they
    // stand apart on one side (their rings are not at a screen's place, so nothing else keeps them apart).
    const sajatok = jelolok.filter((j) => !j.el.hidden && !j.szelen)
    const lepes = Math.ceil(2 * gyuru + RES)
    for (const j of jelolok.filter((x) => !x.el.hidden && x.szelen)) {
      for (let i = 0; i < 3 && sajatok.some((o) => Math.abs(o.x - j.x) < 2 * gyuru + RES && Math.abs(o.y - j.y) < 2 * gyuru + RES) && j.y - lepes >= felso + BELUL + em; i++) j.y -= lepes
    }
    for (const kant of ['b', 'j']) {
      // markers within one step of each other (their rings would touch) keep the object's own order, not the pixel's: two screens on one horizon line differ by a pixel or two, and sorting by that swapped them in every other frame
      const sor = jelolok.filter((j) => !j.el.hidden && j.szelen && j.el.dataset.szelen === kant).sort((p, q) => (Math.abs(p.y - q.y) < lepes ? sorrendben(p.id) - sorrendben(q.id) : p.y - q.y))
      for (let i = 1; i < sor.length; i++) sor[i]!.y = Math.min(Math.round(sz.y1 - BELUL - em), Math.max(sor[i]!.y, sor[i - 1]!.y + lepes))
    }
    // The tags: every ring is in the way of every tag, and the tags that are lit keep clear of each other. A tag takes its side if it is free and inside the free area, else the opposite one above/below,
    // the other side, or both turned (an edge marker's side is fixed: it stands inward). If no side is free the tag moves out along its stem, a third of a tag's height at a time (the stem grows with it), up to
    // three heights, in the order of the sides; if even that finds no place it takes the side where it covers least, so a tag is never left on top of another by default. A stop whose tags alternate (`Megallo.valto`:
    // a line of steps and its exit) has a second layout, the steps' tags left of their stems instead of right; it is tried when the first leaves a tag with no free place (a crowded line, a narrow screen).
    const lathatok = jelolok.filter((j) => !j.el.hidden)
    const gyurukDoboz: Dob[] = lathatok.map((j) => ({ x0: j.x - gyuru, y0: j.y - gyuru, x1: j.x + gyuru, y1: j.y + gyuru }))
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
    const fontos = (j: Jelolo): number => ((emelt?.includes(j.id) ?? false) ? 0 : j.el.hasAttribute('data-fokusz') ? 1 : 2)
    const rendben = (d: Dob): boolean => d.x0 >= sz.x0 && d.x1 <= sz.x1 && d.y0 >= felso + BELUL && d.y1 <= sz.y1 - BELUL
    const szabad2 = (d: Dob, szal: Dob): boolean => rendben(d) && !foglalt.some((f) => metszi(d, f)) && !foglalt.some((f) => metszi(szal, f))
    const takar = (d: Dob): number => foglalt.reduce((o, f) => o + Math.max(0, Math.min(d.x1, f.x1) - Math.max(d.x0, f.x0)) * Math.max(0, Math.min(d.y1, f.y1) - Math.max(d.y0, f.y0)), 0)
    const kiosztando = [...lathatok].filter(cimkeLatszik).sort((p, q) => fontos(p) - fontos(q))
    const alap = new Map(kiosztando.map((j) => [j, j.pref]))
    /** A step's marker: its tag has the mirrored layout (a marker of a stop that alternates, but not the exit's). */
    const tukrozheto = (j: Jelolo): boolean => (megallo?.valto ?? false) && !j.szelen && !j.el.dataset.vege
    /** The camera moves every ring in every frame, and choosing the best side afresh each time made two tags swap places four to six times in half a second: on the stops that do not alternate a tag keeps its side while it is free. */
    const tapad = !(megallo?.valto ?? false)
    /** One try at every lit tag's place, in the order of `fontos`; `tukor`: the steps' tags stand left of their stems. Returns the places, how many tags found none free, and how far the tags moved out along their stems in all. */
    const proba = (tukor: boolean): { hely: Map<Jelolo, { o: string; dy: number }>; nincs: number; ut: number } => {
      foglalt = [...gyurukDoboz]
      const hely = new Map<Jelolo, { o: string; dy: number }>()
      let nincs = 0
      let ut = 0
      for (const j of kiosztando) {
        const pref = tukor && tukrozheto(j) ? forditH(alap.get(j)!) : alap.get(j)!
        const sorrend = j.szelen ? [pref, forditV(pref)] : [pref, forditV(pref), forditH(pref), forditH(forditV(pref))]
        // the side the tag stood on last time goes first: it stays while it is free and inside, and only a blocked tag moves (a stop whose tags alternate has its own two layouts, which decide the sides: no stickiness there)
        const jeloltek = tapad && j.elozo !== null && sorrend.includes(j.elozo) ? [j.elozo, ...sorrend.filter((c) => c !== j.elozo)] : sorrend
        let jo: { o: string; dy: number } | null = null
        // the distance along the stem: a tag below the ring keeps its `dy0` (clear of the node's tick) on top of the steps outward, a third of a tag's height at a time (up to three heights: the tag stands at the nearest free place)
        const lepes3 = Math.ceil((j.h + RES) / 3)
        const dyKi = (c: string, k: number): number => (c[1] === 'l' ? j.dy0 : 0) + k * lepes3
        for (let k = 0; k <= 9 && !jo; k++) {
          const o = jeloltek.find((c) => szabad2(dobozOldal(j, c, dyKi(c, k)), szalDoboz(j, c, dyKi(c, k))))
          if (o) jo = { o, dy: dyKi(o, k) }
        }
        if (!jo) {
          // nowhere free: the side where it covers least (the first on a tie)
          nincs++
          let legjobb = pref
          let legkevesebb = Infinity
          for (const c of jeloltek) {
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
      return { hely, nincs, ut }
    }
    // The mirrored layout, once taken, stays while it places as many tags as the plain one (2026-12-09, "Menetrend is kicsit flashelnek a kártyák"): the rings move a little in every frame of the arrival,
    // and choosing afresh turned all the steps' tags to the other side of their stems at once in the last moments before the camera stopped (1920x1080 from Kapcsolat: six tags in one frame), and could turn them
    // back and forth where the plain layout is on the edge of fitting. Now the layout changes only when the other one is strictly better, and that one change glides (below).
    const sima = proba(false)
    let valasztott = sima
    let tukros = false
    if (kiosztando.some(tukrozheto) && (sima.nincs > 0 || tukorVolt)) {
      const tukor = proba(true)
      const jobb = tukorVolt ? tukor.nincs <= sima.nincs : tukor.nincs < sima.nincs || (tukor.nincs === sima.nincs && tukor.ut < sima.ut)
      if (jobb) {
        valasztott = tukor
        tukros = true
      }
    }
    tukorVolt = tukros
    const csuszasok = new Map<Jelolo, { dx: number; dy: number }>()
    for (const j of jelolok) if (!valasztott.hely.has(j)) j.elozo = null
    for (const [j, jo] of valasztott.hely) {
      // a tag that has to change sides (or step out along its stem) glides from where it stood to where it goes in 120 ms, so the one change that cannot be avoided is not a jump; only from a place inside
      // the free area: where the ring itself jumped (its screen left the picture and the marker went to the edge) the old side at the new ring is a place the tag never stood on, and at the left edge it
      // lay over the docked label for the first frames of the glide
      // (a stop whose tags alternate glides too, but only between two frames that both showed the tags: its sides change only when the layout turns, and a tag that has just come does not slide in)
      if ((tapad || mutatva) && j.elozo !== null) {
        const regi = dobozOldal(j, j.elozo, j.elozoDy)
        const uj = dobozOldal(j, jo.o, jo.dy)
        if (rendben(regi) && (Math.abs(regi.x0 - uj.x0) > 0.5 || Math.abs(regi.y0 - uj.y0) > 0.5)) csuszasok.set(j, { dx: regi.x0 - uj.x0, dy: regi.y0 - uj.y0 })
      }
      j.pref = jo.o
      j.dy = jo.dy
      j.elozo = jo.o
      j.elozoDy = jo.dy
    }
    for (const j of lathatok) {
      j.el.style.transform = `translate(${j.x}px, ${j.y}px)`
      j.el.dataset.oldal = j.pref
      if (j.dy > 0) j.el.style.setProperty('--vf-tavolsag', `${j.dy}px`)
      else j.el.style.removeProperty('--vf-tavolsag')
      const cs = csuszasok.get(j)
      const cimke = cs ? j.el.querySelector('.vf-jelolo-cimke') : null
      if (cs && cimke?.animate && mozoghat.matches) {
        for (const a of cimke.getAnimations()) if (a.id === 'vf-oldalvaltas') a.cancel()
        cimke.animate([{ translate: `${Math.round(cs.dx)}px ${Math.round(cs.dy)}px` }, { translate: '0px 0px' }], { duration: 120, easing: 'linear', id: 'vf-oldalvaltas' })
      }
    }
    mutatva = true
  }

  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }

  // a proof row or an area under the mouse or in focus points at the same works as the markers do
  document.addEventListener('pointerover', (e) => emel(idkFelol(e.target)), { signal })
  // a row link the keyboard reaches (the label does not draw the rows: they are visually hidden, so no focus ring can show on them) gives its marker the focus ring
  const billentyu = (cel: EventTarget | null): void => {
    const el = cel instanceof Element && cel.matches(':focus-visible') ? cel : null
    for (const j of jelolok) j.el.toggleAttribute('data-billentyu', el !== null && j.sor.contains(el))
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
  window.addEventListener('resize', () => {
    meret()
    kerj()
  }, { signal })
  if (document.fonts?.ready) void document.fonts.ready.then(() => {
    if (signal.aborted) return
    meret()
    kerj()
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
      if (erkezett && megallo !== null && !ott(megallo.id, p, true)) {
        erkezett = false
        elrejt()
      }
      reszekFrissit()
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
      tukorVolt = false
      mutatva = false
      megallo = uj
      reszekFrissit()
      kerj()
    },
    frissit() {
      kerj()
    },
    megsemmisit() {
      if (raf !== null) cancelAnimationFrame(raf)
      raf = null
      emel(null)
      ac.abort()
      figyel.disconnect()
      gyoker.remove()
      jelolok = []
    },
  }
}

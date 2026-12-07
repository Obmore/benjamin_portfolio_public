// The page side of the world's markers (owner pick 2026-12-07, concept B "Jelölők a világban": the world's objects carry the words, not one card hanging beside them). The first stop to get them was
// Bizonyíték: each proof row of the stop's label (`li[data-munka]`: the kind, the name, the link) gets a marker on its screen of the works station, a ring on the screen's top edge with a stem and a short
// tag (the kind and the name); the second is Bizalom: each step of "Hogyan megy" gets a marker on its node of the line (the time and the step's name; a step has no link, so its marker only points). The label stays the page's real HTML and the way in for the keyboard and the screen reader; the markers are the same links drawn where the work stands, so they are
// `aria-hidden` and out of the Tab order. Pointing at either one (a marker, a proof row, or an area's whole block) points at the other and asks the world, with the `vilag:jatek` event (`munkak`,
// `forras: 'lap'`), to let the other screens dim; a click on a marker is a click on its row's link. Positions come from the world's per-screen boxes (`TargyHely.reszek`); a screen outside the free
// area (under the label, off the canvas) has no marker. The layer is one aria-hidden element over the canvas; the world's own words stay the world's.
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
}
const MEGALLOK: Readonly<Record<string, Megallo>> = {
  bizonyitek: { id: 'bizonyitek', sorok: '.vf-bizonyitekok li[data-munka]', blokk: '.vf-terulet', fajta: '.vf-fajta', nev: 'a', link: true, sorrend: ALLOMAS_MUNKAK },
  bizalom: { id: 'bizalom', sorok: '.vf-lepesek li[data-munka]', blokk: '.vf-folyamat', fajta: '.vf-cimke-szo', nev: 'strong', link: false, sorrend: null },
}
const celSel = (m: Megallo, resz: string): string => `[data-vilag-megallo="${m.id}"] ${resz}`
/** A marker stays this far (CSS px) inside the free area's edges. */
const BELUL = 12

export interface JeloloReteg {
  /** The world's latest object boxes (the stop's screens are in `reszek`). */
  targyak(lista: readonly TargyHely[]): void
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
}

/**
 * Builds the layer. `szabad` gives the free area the world was asked to draw into (CSS px of the viewport, null: the whole screen), `fent` the height of the control bar. The markers are built from
 * the proof rows when the stop first needs them, so a page without the stop (or without the rows) gets none.
 */
export function jelolokEpit(szabad: () => Doboz | null, fent: () => number): JeloloReteg {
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
      document.querySelectorAll<HTMLElement>(celSel(megallo, megallo.blokk)).forEach((t) => t.toggleAttribute('data-emel', uj !== null && jelolok.some((j) => uj.includes(j.id) && t.contains(j.sor))))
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
    document.querySelectorAll<HTMLElement>(celSel(m, m.sorok)).forEach((sor) => {
      const id = sor.dataset.munka
      const link = m.link ? sor.querySelector<HTMLElement>('a') : null
      if (!id || (m.link && !link)) return
      const fajta = sor.querySelector(m.fajta)?.textContent?.trim() ?? ''
      const nev = sor.querySelector(m.nev)?.textContent?.trim() ?? ''
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'vf-jelolo'
      el.tabIndex = -1
      el.dataset.munka = id
      if (!link) el.dataset.pontos = ''
      el.innerHTML = '<span class="vf-jelolo-gyuru"></span><span class="vf-jelolo-szal"></span><span class="vf-jelolo-cimke"><span class="vf-jelolo-fajta"></span><span class="vf-jelolo-nev"></span></span>'
      el.querySelector('.vf-jelolo-fajta')!.textContent = fajta
      el.querySelector('.vf-jelolo-nev')!.textContent = nev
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
      jelolok.push({ id, el, sor, link, w: 0, h: 0 })
    })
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

  const helyez = (): void => {
    raf = null
    const aktiv = megallo !== null && reszek.length > 0
    gyoker.hidden = !aktiv
    if (!aktiv) return
    epit()
    if (!mert) {
      meret()
      mert = true
    }
    const sz = szabad() ?? { x0: 0, y0: 0, x1: document.documentElement.clientWidth, y1: window.innerHeight }
    const felso = Math.max(sz.y0, fent())
    for (const j of jelolok) {
      const r = reszek.find((x) => x.id === j.id)
      const h = r?.horgony
      // the ring (0.9 em) may reach to the free area's right edge, where the chapter rail's room begins; the left edge is the label's, the top the control bar's
      const lathato = !!r && !!h && h.x >= sz.x0 + BELUL && h.x <= sz.x1 && h.y >= felso + BELUL && h.y <= sz.y1 - BELUL
      // a work pointed at whose screen is out of the picture (under the label, past the edge, behind the camera) gets its marker at the free area's edge, on the side its screen is on, so the
      // pointing still shows where it is (the station's order says the side when the world has no box for it)
      const szelen = !lathato && (emelt?.includes(j.id) ?? false)
      j.el.hidden = !lathato && !szelen
      if (!j.el.hidden && j.w === 0) meretEgy(j)
      j.el.toggleAttribute('data-fokusz', !!r && lathato && r.fokusz)
      if (szelen) {
        const fok = reszek.find((x) => x.fokusz)
        const balra = h ? h.x < sz.x0 + BELUL : fok ? sorrendben(j.id) < fok.i : true
        const x = balra ? sz.x0 + BELUL + em : sz.x1 - BELUL - em
        const y = Math.min(sz.y1 - BELUL - em, Math.max(felso + BELUL + em, h?.y ?? fok?.horgony?.y ?? (felso + sz.y1) / 2))
        const fentSz = y - j.h - 2.5 * em >= felso + BELUL
        j.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
        j.el.dataset.oldal = `${balra ? 'j' : 'b'}${fentSz ? 'f' : 'l'}`
        j.el.dataset.szelen = balra ? 'b' : 'j'
        continue
      }
      delete j.el.dataset.szelen
      if (!lathato || !r || !h) continue
      // the tag stands up and to the right of its ring (the screen's top edge); where the right has no room it stands to the left, where the top has none it hangs below
      const jobb = h.x + j.w + BELUL <= sz.x1
      const fent2 = h.y - j.h - 2.5 * em >= felso + BELUL
      j.el.style.transform = `translate(${Math.round(h.x)}px, ${Math.round(h.y)}px)`
      j.el.dataset.oldal = `${jobb ? 'j' : 'b'}${fent2 ? 'f' : 'l'}`
    }
  }

  const kerj = (): void => {
    if (raf === null) raf = requestAnimationFrame(helyez)
  }

  // a proof row or an area under the mouse or in focus points at the same works as the markers do
  document.addEventListener('pointerover', (e) => emel(idkFelol(e.target)), { signal })
  document.addEventListener('focusin', (e) => emel(idkFelol(e.target)), { signal })
  document.addEventListener(
    'focusout',
    (e) => {
      if (!idkFelol(e.relatedTarget)) emel(null)
    },
    { signal },
  )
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
    targyak(uj) {
      lista = uj
      reszekFrissit()
      kerj()
    },
    aktualis(id) {
      const uj = MEGALLOK[id] ?? null
      if (uj === megallo) return
      // another stop (or none): the pointing ends, the markers of the old stop go, and the new stop's are built when it first shows
      emel(null)
      for (const j of jelolok) j.el.remove()
      jelolok = []
      mert = false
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
      gyoker.remove()
      jelolok = []
    },
  }
}

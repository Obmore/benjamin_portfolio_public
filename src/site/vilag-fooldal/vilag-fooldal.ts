// Controller for the home page's 3D world mode: injects the world-mode styles, reveals the world-only chapter stops,
// loads the world engine as a fixed backdrop (`hatter: true`), drives the camera from native page scroll, and falls back
// cleanly to the plain home page when asked or when the world cannot run.
import type { Vilag } from '../../vilag/tipusok.ts'
import { kovesdARendszert, temaValtott, type Tema } from '../tema-tar.ts'
import { savEpit } from '../vilag-sav/sav.ts'
import type { Sav } from '../vilag-sav/tipusok.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'
import { cimkeRetegEpit, type CimkeReteg } from './cimkek-lap.ts'
import { jelolokEpit, type JeloloReteg } from './jelolok-lap.ts'
import { sorszamokEpit, type SorszamReteg } from './sorszam-lap.ts'
import { harmonikakEpit, type HarmonikaReteg } from './harmonika-lap.ts'
import type { Doboz } from '../../vilag/cimkek.ts'
import { MEGALLOK, type Horgony, type MegalloId, type MegalloMeret, aktualisMegallo, megerkezett, munkaSetan, szeleVarhat, aktualisMegalloFolyam, horgonyok, nyitoLathato, nyitoVeg, utvonalHely, utvonalY } from './utvonal.ts'
import { csakSimaHorgony } from './sima-horgony.ts'
import { letoltesHatarido } from './hatarido.ts'
import { modulBetolt } from './modul-betolt.ts'
import vilagFooldalCss from './vilag-fooldal.css?inline'
import mikroVilagCss from './mikro-vilag.css?inline'
import uvegCss from './uveg.css?inline'
import { temaAtmenet, temaAtmenetFut } from './tema-atmenet.ts'

export interface VilagFooldal {
  megallok(): readonly { id: MegalloId; cim: string; fejezet?: string }[]
  aktualis(): MegalloId
  ugrik(id: MegalloId | string): void
  simaNezet(): void
  szunet(be: boolean): void
  szunetel(): boolean
  figyel(cb: () => void): () => void
  vilag(): Vilag | null
  tema: {
    allit(t: Tema): void
  }
}

type KilepOk = 'latogato' | 'hiba' | 'horgony'

function megalloIdE(ertek: string | null): ertek is MegalloId {
  return ertek !== null && (MEGALLOK as readonly string[]).includes(ertek)
}

/** The id the URL's fragment names ('' for none); a malformed %-escape keeps the raw text. */
function hashAzonosito(): string {
  let id = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash
  try {
    id = decodeURIComponent(id)
  } catch {
    /* malformed %-escape keeps the raw text */
  }
  return id
}

/** A teardown step whose failure must not stop the page from carrying on. */
function csendben(fn: () => void): void {
  try {
    fn()
  } catch {
    /* the page carries on */
  }
}

export function vilagFooldalIndit(): VilagFooldal | null {
  if (!document.querySelector('[data-vilag-fooldal]') || csakSimaHorgony(location.hash)) {
    window.dispatchEvent(new Event('vilagfooldal:sima'))
    return null
  }

  const root = document.documentElement
  const voltJelVar = root.classList.contains('jel-var')
  // The touch layout (fooldal/vilag-elrendezes.css, `vf-folyam`, set by the head script and main.ts): every stop is a window onto the world with its card under it in the page's own flow, so there is no label to
  // pin and no label layer; the camera frames the stop's object into the window above the card instead, and the anchors are the stops' tops.
  const folyam = root.classList.contains('vf-folyam')
  const ac = new AbortController()
  const { signal } = ac
  const figyelok = new Set<() => void>()

  let stilus: HTMLStyleElement | null = null
  let ro: ResizeObserver | null = null
  let sav: Sav | null = null
  let cimkek: CimkeReteg | null = null
  /** The markers on the world's objects (jelolok-lap.ts): built with the label layer, on a pointer-and-hover screen only. */
  let jelolok: JeloloReteg | null = null
  /** The step numbers over the Menetrend line's nodes (sorszam-lap.ts): the touch layout's stand-in for the markers, which a touch screen does not get. */
  let sorszamok: SorszamReteg | null = null
  /** The docked labels' sections as accordions (harmonika-lap.ts): built with the label layer, on a pointer-and-hover screen only. */
  let harmonikak: HarmonikaReteg | null = null
  /** The free area the label layer asked for last (the world may not exist yet when it asks; it gets it when it is made). */
  let keretUtolso: Doboz | null = null
  let rafId: number | null = null
  let aktualisHorgonyok: Horgony[] = []
  /** The scroll offset at which the opening's words have faded out (utvonal.ts `nyitoVeg`); 0 in the touch layout, where the words scroll away in the page's own flow. */
  let nyitoVegY = 0
  /** The last opacity written for the opening's words (the CSS custom property `--vf-nyito`). */
  let nyitoUtolso = 1
  /** The touch layout's lead (utvonal.ts `aktualisMegalloFolyam`): half the screen minus the control bar, measured with the anchors. */
  let folyamElore = 0
  let jelenlegiMegallo: MegalloId = 'nyitas'
  let szuneteltetve = false
  let induloVilag: Vilag | null = null
  let vilagObj: Vilag | null = null
  let lezart = false

  const ertesit = (): void => {
    for (const cb of [...figyelok]) {
      try {
        cb()
      } catch {
        /* listener errors do not break the controller */
      }
    }
  }

  const temaAlkalmaz = (t: Tema): void => {
    if (lezart) return
    root.setAttribute('data-tema', t)
    temaValtott()
    ertesit()
  }

  /** The stop sections of the page, each with its id (an element whose id is not a stop's is left out). */
  const megalloElemek = (): { el: HTMLElement; id: MegalloId }[] =>
    Array.from(document.querySelectorAll<HTMLElement>('[data-vilag-megallo]')).flatMap((el) => {
      const id = el.getAttribute('data-vilag-megallo')
      return megalloIdE(id) ? [{ el, id }] : []
    })

  /** The world, while it opens or once it is open (null before it is made and after the exit). */
  const aktivVilag = (): Vilag | null => vilagObj ?? induloVilag

  /** The bottom edge of the control bar (CSS px of the viewport; 0 before the bar is built). */
  const savAlja = (): number => (sav ? sav.gyoker.getBoundingClientRect().bottom : 0)

  /** The stop at scroll offset `y`: the nearest anchor in the pinned layout, the last one passed (with the lead) in the touch layout. */
  const megalloItt = (y: number): MegalloId => (folyam ? aktualisMegalloFolyam(y, aktualisHorgonyok, folyamElore) : aktualisMegallo(y, aktualisHorgonyok))

  const kilep = (ok: KilepOk): void => {
    if (lezart) return
    const vilagAktiv = root.classList.contains('vilag-fooldal')
    const akt = document.activeElement
    const fokuszSavban =
      akt !== null && (sav?.gyoker.contains(akt) === true || akt.closest('[data-vilag-sav]') !== null)
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    if (vilagAktiv) {
      try {
        merHorgonyok()
        jelenlegiMegallo = megalloItt(window.scrollY)
      } catch {
        /* keep last stop */
      }
    }
    lezart = true
    const megallo = jelenlegiMegallo
    let fokusztalan = false
    try {
      const s = sav
      sav = null
      if (s) csendben(() => s.megsemmisit())
      cimkek?.megsemmisit()
      cimkek = null
      jelolok?.megsemmisit()
      jelolok = null
      sorszamok?.megsemmisit()
      sorszamok = null
      harmonikak?.megsemmisit()
      harmonikak = null
      root.style.removeProperty('--vf-sav-magassag')
      root.style.removeProperty('--vf-nyito')
      root.classList.remove('vf-nyito-ki')
      if (root.getAttribute('style') === '') root.removeAttribute('style')
      ac.abort()
      ro?.disconnect()
      ro = null
      if (voltJelVar) root.classList.add('jel-var')
      const v = aktivVilag()
      vilagObj = null
      induloVilag = null
      if (v) csendben(() => v.megsemmisit())
      stilus?.remove()
      stilus = null
      root.classList.remove('vilag-fooldal')
      root.classList.remove('vilag-var', 'vf-folyam')
      root.classList.remove('vf-gorgetett')
      fokusztalan =
        !akt ||
        !akt.isConnected ||
        fokuszSavban ||
        akt === document.body ||
        akt === document.documentElement ||
        akt.closest('[data-vilag-csak]') !== null
      for (const el of document.querySelectorAll<HTMLElement>('[data-vilag-csak]')) {
        el.hidden = true
      }
      if (ok === 'latogato') {
        try {
          sessionStorage.setItem('vilag-nezet', 'sima')
        } catch {
          /* blocked storage */
        }
        const vissza = document.querySelector<HTMLElement>('.vf-vissza')
        if (vissza) vissza.hidden = false
      }
    } finally {
      delete window.__vilagFooldal
      ertesit()
      window.dispatchEvent(new Event('vilagfooldal:sima'))
    }
    if (ok === 'horgony' || !vilagAktiv) return
    // the plain page's own copy of the stop the visitor was at (the stop sections stay on the plain page: #vilag-bemutatok, #vilag-honlap, ...), else the works section; the opening is the top
    const sajat = megallo === 'nyitas' || megallo === 'kapcsolat' ? null : document.getElementById(`vilag-${megallo}`)
    const celId = megallo === 'nyitas' ? null : megallo === 'kapcsolat' ? 'kapcsolat' : sajat && sajat.getClientRects().length > 0 ? sajat.id : 'munkak'
    const cel = celId ? document.getElementById(celId) : null
    try {
      if (megallo === 'nyitas') {
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else {
        cel?.scrollIntoView({ behavior: 'instant' })
      }
    } catch {
      /* scroll failure must not prevent focus */
    }
    if (celId) {
      window.dispatchEvent(new CustomEvent('vilagfooldal:igazit', { detail: { id: celId } }))
    }
    if (fokusztalan) {
      try {
        if (cel) {
          if (!cel.hasAttribute('tabindex')) cel.tabIndex = -1
          cel.focus({ preventScroll: true })
        } else {
          document.getElementById('tartalom')?.focus({ preventScroll: true })
        }
      } catch {
        /* focus failure must not break fallback */
      }
    }
  }

  const simaNezet = (): void => {
    kilep('latogato')
  }

  const merHorgonyok = (): void => {
    if (lezart) return
    const fent = Math.max(0, savAlja())
    if (sav) {
      root.style.setProperty('--vf-sav-magassag', `${fent}px`)
    }
    const y = window.scrollY
    // The stop section itself, never its panel: the panels are position: sticky (fooldal/vilag-elrendezes.css), so their box
    // depends on the scroll position at the moment of measuring, and a jump or a resize mid-scroll would move the anchors.
    const meretek: MegalloMeret[] = megalloElemek().map(({ el, id }) => {
      const r = el.getBoundingClientRect()
      return { id, teteje: r.top + y, magassag: r.height }
    })
    const nezet = window.innerHeight
    const max = Math.max(0, root.scrollHeight - nezet)
    aktualisHorgonyok = horgonyok(meretek, nezet, max, fent, folyam)
    folyamElore = nezet / 2 - fent
    // the opening's words: where on the scroll they are gone (the text block's top is measured in the document, whatever the scroll is now)
    const szoveg = folyam ? null : document.querySelector<HTMLElement>('#nyitas > .in')
    nyitoVegY = szoveg ? nyitoVeg(szoveg.getBoundingClientRect().top + y, fent, aktualisHorgonyok) : 0
  }

  /** The opening's words fade out as the visitor scrolls on (vilag-elrendezes.css, `--vf-nyito`): they never stand under the control bar or under the next stop's docked label. */
  const nyitoAllit = (y: number): void => {
    const o = Math.round(nyitoLathato(y, nyitoVegY) * 100) / 100
    if (o === nyitoUtolso) return
    nyitoUtolso = o
    root.style.setProperty('--vf-nyito', String(o))
    root.classList.toggle('vf-nyito-ki', o < 0.05)
  }

  /** The free area of the world: hands it to the camera director (the world may not exist yet; it gets the last one when it is made). Only a changed area is sent. */
  const keretAllit = (d: Doboz | null): void => {
    const a = keretUtolso
    if (a === d || (a !== null && d !== null && a.x0 === d.x0 && a.y0 === d.y0 && a.x1 === d.x1 && a.y1 === d.y1)) return
    keretUtolso = d
    aktivVilag()?.keret(d)
    jelolok?.frissit()
  }

  /**
   * The chapter rail keeps clear of the contact end's ground plate (2026-12-09 desktop review: at 1280 x 720 the rail, centred on the screen, ran 103 px down over the plate at the page's end,
   * its line across the plate's edge and its KAPCSOLAT beside the plate's keys; 1440 alike, 1024 by 2 px). Where the plate's top edge (the label layer's report, the footer's lift included)
   * comes within SIN_RES (16 px) of the rail's foot, the rail is lifted by that much (`--vf-sin-fel`, vilag-fooldal.css), as the plate itself is lifted by the footer: it follows the scroll, no animation.
   * Never above the control bar (SIN_RES under it): on a screen too short for both the rest of the overlap stays. Nothing moves elsewhere, nor where the rail is no side rail (under 700 px).
   */
  const SIN_RES = 16
  let sinFel = 0
  const sinLemezFolott = (lemezTeteje: number | null): void => {
    const sin = sav?.gyoker.querySelector<HTMLElement>('.vsav-fejezetek')
    if (!sin) return
    let fel = 0
    if (lemezTeteje !== null && getComputedStyle(sin).position === 'fixed') {
      const r = sin.getBoundingClientRect()
      // where the rail stands unlifted
      const teteje = r.top + sinFel
      const alja = r.bottom + sinFel
      fel = Math.max(0, Math.min(Math.ceil(alja - (lemezTeteje - SIN_RES)), Math.floor(teteje - (savAlja() + SIN_RES))))
    }
    if (fel === sinFel) return
    sinFel = fel
    if (fel > 0) sin.style.setProperty('--vf-sin-fel', `${fel}px`)
    else sin.style.removeProperty('--vf-sin-fel')
  }

  /** The width the chapter rail takes at the right of the screen where it stands at the side (from 700 px), with a margin: the world's object stays clear of it. 0 where it does not. */
  const savSinSzeles = (): number => {
    const sin = sav?.gyoker.querySelector<HTMLElement>('.vsav-fejezetek')
    if (!sin || getComputedStyle(sin).position !== 'fixed') return 0
    const r = sin.getBoundingClientRect()
    return r.width > 0 ? Math.max(0, root.clientWidth - r.left + 16) : 0
  }

  /**
   * The touch layout's frame: the window above the current stop's card, from under the control bar to the card's top edge (the stop section's top padding, which the stylesheet makes as tall as
   * the window), a little short of it so the object never touches the card; the whole screen at the opening, which has no card. The window never gets under 120 px.
   */
  const folyamKeret = (): void => {
    if (!folyam || lezart) return
    let d: Doboz | null = null
    const el = jelenlegiMegallo === 'nyitas' ? null : document.querySelector<HTMLElement>(`[data-vilag-megallo="${jelenlegiMegallo}"]`)
    if (el) {
      const fent = Math.round(Math.max(0, savAlja()))
      const ablak = parseFloat(getComputedStyle(el).paddingBlockStart)
      if (Number.isFinite(ablak)) {
        const sw = root.clientWidth
        d = { x0: 0, y0: fent, x1: Math.round(Math.max(1, sw - savSinSzeles())), y1: Math.round(Math.max(fent + 120, fent + ablak - 12)) }
      }
    }
    keretAllit(d)
  }

  const frissitPozicio = (): void => {
    if (lezart) return
    const y = window.scrollY
    // The opening's "Görgess" cue has done its work once the visitor scrolls: it fades out instead of passing under the transparent control bar (vilag-elrendezes.css, `.vf-gorgetett`).
    root.classList.toggle('vf-gorgetett', y > 24)
    nyitoAllit(y)
    const p = utvonalHely(y, aktualisHorgonyok)
    aktivVilag()?.allit(p)
    const ujMegallo = megalloItt(y)
    if (ujMegallo !== jelenlegiMegallo) {
      jelenlegiMegallo = ujMegallo
      cimkek?.aktualis(ujMegallo)
      jelolok?.aktualis(ujMegallo)
      sorszamok?.aktualis(ujMegallo)
      folyamKeret()
      ertesit()
    }
  }

  /**
   * Measures the stops again and follows. `megtart` (a window resize on a pointer-and-hover screen): the visitor stays where they were on the route, at the same stop and the same picture, instead of
   * the world sliding to wherever the unchanged scroll offset now falls between the moved anchors. Not on touch screens, where the browser's own bars resize the viewport in the middle of a swipe.
   */
  const ujramer = (megtart = false): void => {
    if (lezart) return
    const p = megtart && !folyam && aktualisHorgonyok.length > 0 ? utvonalHely(window.scrollY, aktualisHorgonyok) : null
    merHorgonyok()
    if (p !== null) {
      const y = Math.round(utvonalY(p, aktualisHorgonyok))
      if (Math.abs(y - window.scrollY) > 1) window.scrollTo({ top: y, behavior: 'instant' })
    }
    frissitPozicio()
    cimkek?.frissit()
    jelolok?.frissit()
    sorszamok?.frissit()
    folyamKeret()
  }

  const vezerlo: VilagFooldal = {
    megallok() {
      return megalloElemek().map(({ el, id }) => {
        const fejezet = el.getAttribute('data-vilag-fejezet')
        return { id, cim: el.getAttribute('data-vilag-cim') ?? '', ...(fejezet ? { fejezet } : {}) }
      })
    },
    aktualis() {
      return jelenlegiMegallo
    },
    ugrik(id: MegalloId | string) {
      if (lezart || !megalloIdE(id)) return
      merHorgonyok()
      const cel = aktualisHorgonyok.find((h) => h.id === id)
      if (cel) window.scrollTo({ top: cel.y, behavior: 'smooth' })
    },
    simaNezet,
    szunet(be: boolean) {
      if (lezart) return
      const valtozott = szuneteltetve !== be
      szuneteltetve = be
      vilagObj?.nyugodt(be)
      if (valtozott) ertesit()
    },
    szunetel() {
      return vilagObj ? vilagObj.allapot().nyugodt : szuneteltetve
    },
    figyel(cb: () => void) {
      figyelok.add(cb)
      return () => {
        figyelok.delete(cb)
      }
    },
    vilag() {
      return lezart ? null : vilagObj
    },
    tema: {
      allit(t: Tema) {
        // the bar's menu: a different theme turns as a circle from the "Téma" key (tema-atmenet.ts); the same theme, or a browser without view transitions, changes at once
        if (root.getAttribute('data-tema') === t) temaAlkalmaz(t)
        else temaAtmenet(() => temaAlkalmaz(t), document.querySelector('.vsav-tema'))
      },
    },
  }

  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      kilep('hiba')
      return null
    }
    stilus = document.createElement('style')
    stilus.setAttribute('data-vilag-fooldal-stilus', '')
    // the world's own paint, then its hidden micro-animations (mikro-vilag.css: motion only, all of it under no-preference), then the glass and the springs (uveg.css)
    stilus.textContent = vilagFooldalCss + mikroVilagCss + uvegCss
    document.body.append(stilus)

    root.classList.add('vilag-fooldal')
    for (const el of document.querySelectorAll<HTMLElement>('[data-vilag-csak]')) {
      el.hidden = false
    }
    if (voltJelVar) root.classList.remove('jel-var')

    const ugras = document.querySelector('a.ugras')
    sav = savEpit(
      vezerlo,
      ugras?.parentNode instanceof Element ? { szulo: ugras.parentNode, elott: ugras.nextSibling } : undefined,
    )
    kovesdARendszert(temaAlkalmaz, signal)
    // a palette or a theme was put on <html> (the menu, in the bar or in the header): the world reads the tokens again and eases to them
    window.addEventListener('jel-tema', () => { aktivVilag()?.szinFrissit(temaAtmenetFut()) }, { signal })
    if (!folyam) {
      cimkek = cimkeRetegEpit(savAlja, savSinSzeles, keretAllit, sinLemezFolott)
      // the markers wait for the camera: the stop changes half way between two anchors, the markers come only once the camera is near the stop (utvonal.ts `megerkezett`, read against the anchors of the
      // moment), or, at Bizonyíték, on the works walk (`munkaSetan`: every screen the walk rests at); a work whose screen is out of the picture waits at its edge only near the stop itself. The
      // camera's target is where the scroll puts the route: a camera that has reached it, or rests at the same works screen, is not on its way.
      jelolok = jelolokEpit(() => keretUtolso, savAlja, {
        ott: (id, p, eddig) => megalloIdE(id) && (megerkezett(id, p, aktualisHorgonyok, eddig) || (id === 'bizonyitek' && munkaSetan(p, eddig))),
        szelen: (id, p) => megalloIdE(id) && szeleVarhat(id, p, aktualisHorgonyok),
        cel: () => utvonalHely(window.scrollY, aktualisHorgonyok),
      })
      harmonikak = harmonikakEpit()
      // A keyboard focus that lands in a stop the visitor is not at goes there with the page (2026-12-09 desktop review; WCAG 2.4.3, 2.4.7). Tab from the chapter rail's last key reaches the opening's
      // first button and, from the opening's last one, the Bemutatók card; the browser scrolls only until the control shows, which left the opening's words faded out (the focused button at
      // opacity 0) and the next stop's label plain at the bottom of the screen with the world still at the opening. The page goes to the stop's anchor instead, at once (a smooth ride would pass
      // the stops between with the focus on a control nobody sees), so the world, the pinned label and the focus agree. Inside the stop the visitor is at nothing moves (the label layer keeps a
      // focused control in sight there, cimkek-lap.ts), nor for a click. Read a frame later, after the browser's own scroll to the control.
      document.addEventListener(
        'focusin',
        (e: FocusEvent) => {
          const t = e.target
          // the stop itself takes the focus after a chapter-rail jump (vilag-sav/sav.ts), which rides there on its own
          if (lezart || !(t instanceof Element) || t.hasAttribute('data-vilag-megallo')) return
          const id = t.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') ?? null
          if (!megalloIdE(id)) return
          try {
            if (!t.matches(':focus-visible')) return
          } catch {
            /* a browser without :focus-visible: treat it as a keyboard focus */
          }
          requestAnimationFrame(() => {
            if (lezart || document.activeElement !== t) return
            const y = window.scrollY
            if (megalloItt(y) === id && (id !== 'nyitas' || nyitoLathato(y, nyitoVegY) >= 0.99)) return
            merHorgonyok()
            const cel = aktualisHorgonyok.find((h) => h.id === id)
            if (cel && Math.abs(cel.y - y) > 1) window.scrollTo({ top: cel.y, behavior: 'instant' })
          })
        },
        { signal },
      )
    } else {
      sorszamok = sorszamokEpit(() => keretUtolso, savAlja)
    }

    merHorgonyok()
    const hashId = hashAzonosito()
    if (hashId) {
      const hashElem = document.getElementById(hashId)
      const lathato =
        hashElem !== null &&
        !hashElem.closest('[hidden]') &&
        (typeof hashElem.getClientRects === 'function'
          ? hashElem.getClientRects().length > 0
          : getComputedStyle(hashElem).display !== 'none')
      if (lathato && hashElem) {
        const megalloElem = hashElem.closest<HTMLElement>('[data-vilag-megallo]')
        const megalloAttr = megalloElem?.getAttribute('data-vilag-megallo') ?? null
        if (megalloIdE(megalloAttr)) {
          const cel = aktualisHorgonyok.find((h) => h.id === megalloAttr)
          if (cel) window.scrollTo({ top: cel.y, behavior: 'instant' })
        } else {
          hashElem.scrollIntoView({ behavior: 'instant' })
        }
      }
    }
    jelenlegiMegallo = megalloItt(window.scrollY)
    cimkek?.aktualis(jelenlegiMegallo)
    jelolok?.aktualis(jelenlegiMegallo)
    sorszamok?.aktualis(jelenlegiMegallo)
    folyamKeret()
    ertesit()
    // a click on a work's screen in the world: the page scrolls to the Bizonyíték stop, the one stop of the wall (the page owns the scroll; the route, and with it the camera, follows)
    document.addEventListener(
      JATEK_ESEMENY,
      (e: Event) => {
        const d = (e as CustomEvent<JatekEsemeny>).detail
        if (!d || d.forras !== 'vilag' || d.jatek !== 'munkak' || d.i === null) return
        vezerlo.ugrik('bizonyitek')
      },
      { signal },
    )
    window.addEventListener('vilagfooldal:horgony', () => kilep('horgony'), { signal })
    window.addEventListener(
      'hashchange',
      () => {
        if (lezart || csakSimaHorgony(location.hash)) return
        const id = hashAzonosito()
        if (!id) return
        const megalloAttr =
          document.getElementById(id)?.closest<HTMLElement>('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') ?? null
        if (megalloIdE(megalloAttr)) vezerlo.ugrik(megalloAttr)
      },
      { signal },
    )
    window.addEventListener('resize', () => ujramer(true), { passive: true, signal })
    const tartalom = document.getElementById('tartalom')
    if (typeof ResizeObserver !== 'undefined' && (tartalom || sav)) {
      ro = new ResizeObserver(() => {
        ujramer()
      })
      if (tartalom) ro.observe(tartalom)
      if (sav) ro.observe(sav.gyoker)
    }
    document.fonts?.ready
      .then(() => {
        if (!lezart) ujramer()
      })
      .catch(() => {})

    const onScroll = (): void => {
      if (lezart) return
      frissitPozicio()
      if (rafId !== null) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        frissitPozicio()
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true, signal })

    // The download deadline (stage 6, hatarido.ts): a world file that never arrives must not leave the page in the world layout with no world.
    const hataridoId = window.setTimeout(() => kilep('hiba'), letoltesHatarido(window.__vilagProba))
    signal.addEventListener('abort', () => window.clearTimeout(hataridoId), { once: true })
    ;(async () => {
      try {
        const m = await modulBetolt(signal)
        window.clearTimeout(hataridoId)
        if (lezart) return
        const v = m.keszit({
          hatter: true,
          proba: window.__vilagProba,
          targyak: (lista, p) => {
            cimkek?.targyak(lista)
            jelolok?.targyak(lista, p)
            sorszamok?.targyak(lista)
          },
          bezarva: () => {
            queueMicrotask(() => kilep('hiba'))
          },
        })
        if (lezart) {
          csendben(() => v.megsemmisit())
          return
        }
        induloVilag = v
        v.keret(keretUtolso)
        v.allit(utvonalHely(window.scrollY, aktualisHorgonyok), true)
        await v.megnyit()
        if (lezart) {
          csendben(() => v.megsemmisit())
          return
        }
        vilagObj = v
        induloVilag = null
        if (szuneteltetve) v.nyugodt(true)
        ertesit()
      } catch {
        kilep('hiba')
      }
    })()

    if (window.__vilagProba !== undefined) {
      window.__vilagFooldal = vezerlo
    }

    document.addEventListener(
      'click',
      (e: MouseEvent) => {
        if (lezart) return
        const cel = e.target
        if (!(cel instanceof Element)) return
        if (cel.closest('[data-vilag-sima]')) {
          simaNezet()
          return
        }
        // the works are in the world now: a link to the plain page's works (or their layers) goes to the Bizonyíték stop, where the works station's wall stands
        if (cel.closest('a[href="#munkak"], a[href="#retegek"]')) {
          if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
          e.preventDefault()
          vezerlo.ugrik('bizonyitek')
        }
      },
      { capture: true, signal },
    )

    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
      'change',
      (e) => {
        if (e.matches) kilep('hiba')
      },
      { signal },
    )

    return vezerlo
  } catch {
    kilep('hiba')
    return null
  }
}

// The home page's entry script. The page's HTML is built by src/site/render.tsx; this adds what needs a browser: the old-anchor redirects, the home page's
// behaviour (a lazy chunk) and the small standalone scripts a page may need.
// Why `?worker&url`: it bundles each *-futtat.ts on its own, so no chunk is shared with another page entry and no new head tag appears. The files must not rely on worker globals.
import masoloUrl from './elemek/masolo-futtat.ts?worker&url'
import jatekokUrl from './fooldal/jatekok.ts?worker&url'
import meresUrl from './meres-futtat.ts?worker&url'
import mikroUrl from './elemek/mikro-futtat.ts?worker&url'
import retegekUrl from './retegek-futtat.ts?worker&url'
import vilagFooldalUrl from './vilag-fooldal-futtat.ts?worker&url'
import { erintoGyenge, kapuProba, lassuKapcsolat } from '../vilag/kapu.ts'
import { csakSimaHorgony } from './vilag-fooldal/sima-horgony.ts'

const root = document.documentElement

// Old home-page anchors (sections of earlier pages) to the section that replaced them.
const REGI_HORGONYOK: Record<string, string> = {
  munkaim: 'munkak',
  projektek: 'munkak',
  kompetenciak: 'munkak',
  demok: 'munkak',
  munka: 'munkak',
  naplo: 'munkak',
  muhely: 'munkak',
}

// Old home anchors that now belong to a separate page (a hash cannot express a page change).
const REGI_OLDALAK: Record<string, string> = {
  csomagok: '/megrendeles/',
  arjegyzek: '/megrendeles/',
  megoldasok: '/megrendeles/',
  tapasztalat: '/munkaim/#evek',
  oneletrajz: '/munkaim/#evek',
  rolam: '/munkaim/#evek',
}

let igazitLezar: (() => void) | null = null

// Re-aligns a section target once after both `jel-kesz` and `rt-kesz` settle on <html>, unless the visitor interacted first.
function igazitMajd(cel: HTMLElement) {
  igazitLezar?.()
  const ac = new AbortController()
  let mo: MutationObserver | null = null
  let raf = 0
  let idozito = 0
  const lezar = () => {
    igazitLezar = null
    ac.abort()
    mo?.disconnect()
    mo = null
    if (raf) cancelAnimationFrame(raf)
    if (idozito) clearTimeout(idozito)
  }
  igazitLezar = lezar
  for (const nev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
    window.addEventListener(nev, lezar, { once: true, passive: true, capture: true, signal: ac.signal })
  }
  const igazit = () => {
    if (!root.classList.contains('jel-kesz') || !root.classList.contains('rt-kesz') || ac.signal.aborted) return
    mo?.disconnect()
    mo = null
    cel.scrollIntoView({ behavior: 'instant' })
    raf = requestAnimationFrame(() => {
      raf = 0
      if (!ac.signal.aborted) cel.scrollIntoView({ behavior: 'instant' })
      lezar()
    })
  }
  if (root.classList.contains('jel-kesz') && root.classList.contains('rt-kesz')) {
    igazit()
    return
  }
  mo = new MutationObserver(igazit)
  mo.observe(root, { attributes: true, attributeFilter: ['class'] })
  idozito = window.setTimeout(lezar, 10_000)
}

function ugrasHorgonyra(cel: HTMLElement) {
  cel.scrollIntoView({ behavior: 'instant' })
  // Make the target the sequential-focus starting point, so the next Tab continues from it (keret.css hides the focus ring of section[tabindex="-1"]).
  if (!cel.hasAttribute('tabindex')) cel.tabIndex = -1
  cel.focus({ preventScroll: true })
  igazitMajd(cel)
}

function regiHorgony() {
  let id = location.hash.slice(1)
  try { id = decodeURIComponent(id) } catch { /* malformed %-encoding: the raw hash stays */ }
  const oldal = REGI_OLDALAK[id]
  // This redirect deliberately wins over any element with the same id.
  if (oldal && /^\/(index\.html)?$/.test(location.pathname)) {
    location.replace(oldal)
    return
  }
  const uj = REGI_HORGONYOK[id]
  if (!uj) return
  const cel = document.getElementById(uj)
  if (!cel) return
  history.replaceState(history.state, '', `#${uj}`)
  ugrasHorgonyra(cel)
}

// In world mode a hash to a plain-only section first leaves the world, then the plain page scrolls to and focuses the target.
function horgonyValtas() {
  let id = location.hash.slice(1)
  try { id = decodeURIComponent(id) } catch { /* malformed %-encoding: the raw hash stays */ }
  const vilagban = root.classList.contains('vilag-fooldal')
  const vilagVar = !vilagban && !simaElindult
  const simaHorgony = (vilagban || vilagVar) && csakSimaHorgony(location.hash)
  if (simaHorgony) {
    if (vilagban) {
      window.dispatchEvent(new Event('vilagfooldal:horgony'))
    } else {
      document.querySelector('[data-vilag-fooldal]')?.removeAttribute('data-vilag-fooldal')
      window.dispatchEvent(new Event('vilagfooldal:sima'))
    }
  }
  regiHorgony()
  if (simaHorgony && !REGI_OLDALAK[id] && !REGI_HORGONYOK[id]) {
    const cel = document.getElementById(id)
    if (cel) ugrasHorgonyra(cel)
  }
}

/**
 * The home page's behaviour is one lazy chunk (src/site/fooldal/jel.ts): the page is complete without it (text, links, drawings, the frozen
 * capture of the band), and with it the line is drawn and the instruments work. It starts at once, because its load sequence is the first
 * screen. The head snippet of index.html sets `jel-var` (waiting for the chunk): the pieces that the sequence reveals are hidden until it
 * runs; a failed import takes the class off again, so a missing chunk never leaves a hidden page.
 */
function jel() {
  if (!document.querySelector('[data-fejlec].hdr')) return
  // Any failure (the import, or an exception in indit) takes the waiting classes off again: the page then shows its complete static form.
  import('./fooldal/jel.ts')
    .then((m) => m.indit())
    .catch(() => root.classList.remove('jel-var', 'jel-kesz', 'jel-hullam', 'jel-vege'))
}

/** Appends a standalone module script (a `*-futtat.ts` entry, built on its own). */
function onalloModul(url: string, hiba?: () => void): HTMLScriptElement {
  const s = document.createElement('script')
  s.type = 'module' // the dev server serves it with ES imports; the built file is a self-contained IIFE that also runs as a module
  s.src = url
  if (hiba) s.onerror = hiba
  document.head.append(s)
  return s
}
// The contact end (src/site/elemek/masolo-futtat.ts): appended only on a page that carries the component; it does not wait for or depend on the home chunk.
function cimmezoBetoltes() {
  if (document.querySelector('[data-cimmezo]')) onalloModul(masoloUrl)
}
// The analytics (src/site/meres-futtat.ts): needed where a [data-esemeny] element reports clicks, or on a non-local host (the page-view script; meres.ts checks the production hosts itself).
function meresBetoltes() {
  if (document.querySelector('[data-esemeny]') || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) onalloModul(meresUrl)
}
// The "Rétegek" stacks (src/site/retegek-futtat.ts): its own script, which also loads the stacks' own stylesheet; appended only on a page that carries a stack.
function retegekBetoltes() {
  if (document.querySelector('[data-kij], [data-rt]')) onalloModul(retegekUrl)
}
// The hidden micro-animations that need a script (src/site/elemek/mikro-futtat.ts: the prices' drum roll, Bizalom's steps lighting with their markers): appended only on a page that carries
// an amount or the steps; it serves the plain page and the world alike.
function mikroBetoltes() {
  if (document.querySelector('[data-porog], .vf-lepesek')) onalloModul(mikroUrl)
}
// The world chapters' games, page side (src/site/fooldal/jatekok.ts): appended only on a page that carries a game control.
function jatekokBetoltes() {
  if (document.querySelector('[data-jatek]')) onalloModul(jatekokUrl)
}

const NEZET_KULCS = 'vilag-nezet'

function taroltSima(): boolean {
  try {
    return sessionStorage.getItem(NEZET_KULCS) === 'sima'
  } catch {
    return false
  }
}

// The 3D world home page (src/site/vilag-fooldal-futtat.ts): runs when the page is the home page, motion is allowed, the hash does not target a plain-only section, and the WebGL gate passes.
function vilagLehetseges(): boolean {
  try {
    return (
      !!document.querySelector('[data-vilag-fooldal]') &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches &&
      // The world is for every device that allows motion; a touch device (a main pointer that is not a fine, hovering one: a phone, a tablet) is admitted unless it says it is weak (memory
      // under 4 GB, under 4 cores: erintoGyenge), and then it gets the poster (fooldal/poszter.css). The head script tests the same.
      (matchMedia('(hover: hover) and (pointer: fine)').matches || erintoGyenge(navigator.deviceMemory, navigator.hardwareConcurrency) === null) &&
      !csakSimaHorgony(location.hash) &&
      // Automated browsers (tests, WebDriver-driven crawlers) get the plain page unless a test opts in through window.__vilagProba; the CI WebKit gate otherwise passes on a masked renderer.
      (navigator.webdriver !== true || window.__vilagProba !== undefined) &&
      // 2G and slow-2g: the plain page is the experience there (stage 6, src/vilag/kapu.ts LASSU_KAPCSOLAT); the head script tests the same.
      !lassuKapcsolat((navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType) &&
      // The head script's verdict when it made its throwaway context (one GL context fewer at load), else the full gate.
      (window.__vilagFejKapu ?? kapuProba(!!window.__vilagProba?.szoftveres).indok === null)
    )
  } catch {
    return false
  }
}

let simaElindult = false

// The id the address bar's fragment names ('' when there is none). A malformed %-encoding keeps the raw text. `#kapcsolat-email` is a different id.
function hashAzonosito(): string {
  let id = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash
  try { id = decodeURIComponent(id) } catch { /* malformed %-encoding: the raw hash stays */ }
  return id
}

function kapcsolatLatszik(cel: HTMLElement): boolean {
  const r = cel.getBoundingClientRect()
  return r.bottom > 0 && r.top < window.innerHeight
}

/**
 * Takes `#kapcsolat` off the address bar. The section keeps its id and every link keeps its href, so a visit without script still lands on it.
 * `gorget`: an arrival whose browser scroll has not happened yet is aligned once. A click passes false: the browser's own jump is already running
 * (instant, or smooth once `html[data-sima]` is set) and a second scroll would cut it off. The same function is in keret.ts (a shared module would become a shared chunk).
 */
function kapcsolatHashTorol(gorget: boolean): void {
  if (hashAzonosito() !== 'kapcsolat') return
  const cel = document.getElementById('kapcsolat')
  if (!cel) return
  // The language pair copies location.hash when it is clicked. The bar no longer has the fragment, so the link carries it itself.
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-nyelv-masik]:not([data-nyelv-fooldal])')) a.hash = '#kapcsolat'
  const vilag = root.classList.contains('vilag-fooldal')
  if (gorget && !vilag && !kapcsolatLatszik(cel)) cel.scrollIntoView({ behavior: 'instant' })
  if (kapcsolatLatszik(cel)) {
    if (!cel.hasAttribute('tabindex')) cel.tabIndex = -1
    const aktiv = document.activeElement
    if (aktiv !== cel && (!(aktiv instanceof Node) || !cel.contains(aktiv))) cel.focus({ preventScroll: true })
  }
  const y = window.scrollY
  const f = document.activeElement
  history.replaceState(history.state, '', `${location.pathname}${location.search}`)
  if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' })
  if (f instanceof HTMLElement && document.activeElement !== f) f.focus({ preventScroll: true })
}

// A click: the world's own hashchange listener scrolls to the stop in this same turn, so the clear waits until that listener has run and the section is in view.
function kapcsolatKattintas(): void {
  if (hashAzonosito() !== 'kapcsolat') return
  const cel = document.getElementById('kapcsolat')
  if (!cel) return
  let lezart = false
  function vege() {
    if (lezart) return
    lezart = true
    window.removeEventListener('scrollend', vege)
    kapcsolatHashTorol(false)
  }
  // Already there (the instant jump ran before this event): clear now. A smooth jump is still running: clear when it lands, so replaceState does not cut it off.
  if (kapcsolatLatszik(cel)) {
    vege()
    return
  }
  window.addEventListener('scrollend', vege)
  window.setTimeout(vege, 5000)
}

// The browser's own jump to a fragment is done by the load event. Clearing earlier can cancel it.
function mikorBetoltodott(kesz: () => void): void {
  if (document.readyState === 'complete') kesz()
  else window.addEventListener('load', kesz, { once: true })
}

// An arrival (`/#kapcsolat` from another page). The world script reads the hash while it evaluates, so the bar keeps it until that script has run or the page has fallen back to the plain view.
function kapcsolatFigyel(vilagScript: HTMLScriptElement | null): void {
  if (hashAzonosito() !== 'kapcsolat') return
  if (!vilagScript) {
    mikorBetoltodott(() => kapcsolatHashTorol(true))
    return
  }
  const erkezes = (gorget: boolean) => mikorBetoltodott(() => {
    if (hashAzonosito() !== 'kapcsolat') return
    kapcsolatHashTorol(gorget)
  })
  vilagScript.addEventListener('load', () => erkezes(!root.classList.contains('vilag-fooldal')), { once: true })
  window.addEventListener('vilagfooldal:sima', () => erkezes(true), { once: true })
}
// The poster stands where the world does not belong (the head script's rule: reduced motion, or a main pointer that is not a fine, hovering one). A world that gives up after the head script
// let it in (the download stalled, the quality ladder ran out, the full gate said no) leaves the same page behind, so the visitor on a phone is not left without the opening picture.
function posztertKer() {
  try {
    const nyugodt = matchMedia('(prefers-reduced-motion: no-preference)').matches
    const finom = matchMedia('(hover: hover) and (pointer: fine)').matches
    if ((!nyugodt || !finom) && (navigator.webdriver !== true || window.__vilagProba !== undefined)) root.classList.add('poszter-var')
  } catch {
    /* no poster: the plain page */
  }
}
// The plain home page is alive (a first screen that plays its four pairs by itself, a lit reading head on the lane, content that fades up as it arrives: fooldal/elo.css and fooldal/nyito.ts)
// for a visitor who allows motion and did not ask for the plain view. The class is set here, before the home chunk starts, and only on the plain page: the world path never reaches this,
// "Sima nézet" is a choice for calm, and an automated browser gets the page as it always was unless a test opts in (window.__eloProba), so the geometry and contrast tests stay what they were.
function eloKer() {
  try {
    if (!document.querySelector('.opening')) return
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches || taroltSima()) return
    if (navigator.webdriver === true && window.__eloProba === undefined) return
    root.classList.add('elo-var')
  } catch {
    /* no life: the page as it was */
  }
}
// Fallback from world mode to the plain home page: starts the home chunk (jel) and the "Rétegek" stacks once when the world exits or fails to load.
function simaIndit() {
  root.classList.remove('vilag-var', 'vf-folyam')
  posztertKer()
  eloKer()
  if (simaElindult) return
  simaElindult = true
  for (const init of [jel, retegekBetoltes]) {
    try { init() } catch { if (init === jel) root.classList.remove('jel-var', 'jel-kesz', 'jel-hullam', 'jel-vege') }
  }
}

const vilagEngedelyezett = vilagLehetseges()
const simaValasztott = vilagEngedelyezett && taroltSima()
let vilagScript: HTMLScriptElement | null = null
if (vilagEngedelyezett) {
  const vissza = document.querySelector<HTMLElement>('.vf-vissza')
  if (simaValasztott && vissza) vissza.hidden = false
  document.querySelector<HTMLButtonElement>('[data-vilag-vissza]')?.addEventListener('click', () => {
    try { sessionStorage.removeItem(NEZET_KULCS) } catch { /* blocked storage */ }
    location.replace(location.pathname + location.search)
  })
}

// Each init on its own: one that throws must not keep the home page's script (jel) or the rest from starting, and the waiting class never outlives a failed init.
if (vilagEngedelyezett && !simaValasztott) {
  // the world layout of the page's own stylesheet (fooldal/vilag-elrendezes.css) from now on, before the world's files arrive: no plain-then-world jump
  root.classList.add('vilag-var')
  // a touch device's world page flows with the finger (fooldal/vilag-elrendezes.css, "vf-folyam"): the head script's rule, kept equal (scripts/vilag-kemenyites.test.mjs)
  try { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) root.classList.add('vf-folyam') } catch { /* the pinned layout */ }
  for (const init of [cimmezoBetoltes, regiHorgony, meresBetoltes, jatekokBetoltes, mikroBetoltes]) {
    try { init() } catch { /* each init is independent */ }
  }
  window.addEventListener('vilagfooldal:sima', simaIndit, { once: true })
  try { vilagScript = onalloModul(vilagFooldalUrl, () => window.dispatchEvent(new Event('vilagfooldal:sima'))) } catch { simaIndit() }
  setTimeout(() => {
    if (simaElindult || root.classList.contains('vilag-fooldal')) return
    document.querySelector('[data-vilag-fooldal]')?.removeAttribute('data-vilag-fooldal')
    window.dispatchEvent(new Event('vilagfooldal:sima'))
  }, 10_000)
} else {
  // the head script's quick gate let the world layout in, but the world may not run: the plain layout
  root.classList.remove('vilag-var', 'vf-folyam')
  posztertKer()
  eloKer()
  simaElindult = true
  for (const init of [cimmezoBetoltes, jel, regiHorgony, meresBetoltes, retegekBetoltes, mikroBetoltes]) {
    try { init() } catch { if (init === jel) root.classList.remove('jel-var', 'jel-kesz', 'jel-hullam', 'jel-vege') }
  }
}
// After a click, or after arriving at /#kapcsolat: the fragment leaves the address bar. The world branch keeps it until vilag-fooldal-futtat.ts has read it.
kapcsolatFigyel(vilagEngedelyezett && !simaValasztott ? vilagScript : null)
window.addEventListener('hashchange', () => {
  horgonyValtas()
  kapcsolatKattintas()
})
window.addEventListener('vilagfooldal:igazit', (e: Event) => {
  const id = (e as CustomEvent<{ id?: string }>).detail?.id
  const cel = id ? document.getElementById(id) : null
  if (cel) igazitMajd(cel)
})
// Smooth scrolling between in-page anchors (keret.css) starts only after the load and the first frame, so a jump to a fragment at page load stays instant; the same lines are in keret.ts.
const sima = () => requestAnimationFrame(() => { root.dataset.sima = '' })
if (document.readyState === 'complete') sima()
else window.addEventListener('load', sima, { once: true })
// The language pair ("HU | EN", NyelvValto) keeps the page's fragment (not the link of a page without a counterpart, which leads to the other home page): both languages use the same ids (the same lines are in keret.ts: a shared module would become a shared chunk). No cookie, no storage.
const nyelvHash = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-nyelv-masik]:not([data-nyelv-fooldal])')
  if (a && location.hash.length > 1) a.hash = location.hash
}
document.addEventListener('click', nyelvHash)
document.addEventListener('auxclick', nyelvHash)

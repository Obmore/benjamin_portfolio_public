// Entry of the hidden micro-animations that need a script (owner pick 2026-12-07 "Mind a 12, az A3 nélkül"). main.ts, megrendeles.ts and munkaim.ts load it through a <script type=module> that
// Vite bundles on its own (`?worker&url`, then a <script> element; it must not rely on worker globals), because a module shared by more than one page entry would become a shared chunk with a script
// tag in every page that uses it, and the pages' script lists are fixed. Nothing here runs under reduced motion.
//
// A1, the prices' drum roll (src/site/elemek/porgo.ts). When an amount turns:
//   - on a plain page (the subpages, the plain home, the world's flowing layout on a touch screen): once, when the whole amount has come into view;
//   - in the desktop world (`vilag-var` without `vf-folyam` on the root) the labels stay in the page while they are not shown, so being in view says nothing: once the label layer is built
//     (`vf-cimkek`, src/site/vilag-fooldal/cimkek-lap.ts) an amount turns when its stop's label arrives (`data-cimke="be"`, after the label's own pen line and fade) and when its accordion row opens (`data-zarva` goes, after the row's draw).
//   The fonts are awaited first, because the drum's line is measured.
// B2, Bizalom's steps light up in the label and in the world at the same moment (the motion is vilag-fooldal/mikro-vilag.css, keyed on `data-villan`): when the stop's markers first show (the marker
//   layer, src/site/vilag-fooldal/jelolok-lap.ts, builds them once the world hands over the stop's parts, which can be a second after the label arrives), and when the steps' section opens again.
// D4 and D5 on /munkaim/, the screens power on and the "Új" mark stamps (the motion is src/site/aloldal/mikro-aloldal.css, keyed on `data-mikro`): a part that is below the fold when the page
//   starts is armed (`data-mikro="var"`: the screen dark, the mark away) and plays once (`"be"`) when it has come into view; a part in view at the start is already seen and stays as rendered,
//   so the first screen (the LCP picture) never blinks. No fonts are awaited for this, so the parts are armed before the visitor scrolls.
import { porget, porgetMind, porgesSzabad } from './porgo.ts'

/** The label's arrival (vilag-elrendezes.css: the pen line 0.24 s, the blocks fade in by 0.38 s + 0.16 s; with the spring of uveg.css the blocks start 0.14 to 0.34 s in and have settled by about 0.5 s later) and an accordion row's draw (vilag-fooldal/mikro-vilag.css: the chevron 0.12 s, then the row 0.24 s) before the drums turn. */
const CIMKE_MS = 520
const SOR_MS = 360
/** How long `data-villan` stays: the last step lights 0.42 s after the first and for 0.3 s. */
const VILLAN_MS = 1300

/** The /munkaim/ parts that play when they come into view (D4: a work's screen, a demo card's screen; D5: a card's "Új" mark), and how much of each must be in view. */
const LATHATO = '.al :is(.mb-ter, .bk-kep), .al .bk-uj'
const LATHATO_ARANY = { kep: 0.3, jel: 1 }

const root = document.documentElement
const pinned = (): boolean => root.classList.contains('vf-cimkek')
/** The desktop world's layout (from the head gate on, before the label layer is built): its labels are in the page but not shown, so being in view says nothing there. */
const vilagLap = (): boolean => root.classList.contains('vilag-var') && !root.classList.contains('vf-folyam')

function osszegekIndit(): void {
  if (!porgesSzabad() || !('IntersectionObserver' in window)) return
  const osszegek = [...document.querySelectorAll<HTMLElement>('[data-porog]')]
  if (osszegek.length === 0) return
  const varnak = new Set(osszegek)
  const figyelo = new IntersectionObserver(
    (bejegyzesek) => {
      if (vilagLap()) return
      for (const b of bejegyzesek) {
        if (!b.isIntersecting) continue
        figyelo.unobserve(b.target)
        varnak.delete(b.target as HTMLElement)
        porget(b.target as HTMLElement)
      }
    },
    { threshold: 1, rootMargin: '0px 0px -8% 0px' },
  )
  for (const el of osszegek) figyelo.observe(el)
  // the world gave up and left the plain page: observing again reports what is in view now
  window.addEventListener(
    'vilagfooldal:sima',
    () => {
      for (const el of varnak) {
        figyelo.unobserve(el)
        figyelo.observe(el)
      }
    },
    { once: true },
  )
}

function lathatoIndit(): void {
  if (!('IntersectionObserver' in window)) return
  const elemek = document.querySelectorAll<HTMLElement>(LATHATO)
  if (elemek.length === 0) return
  const elsoNezes = new WeakSet<Element>()
  const figyelo = new IntersectionObserver(
    (bejegyzesek) => {
      for (const b of bejegyzesek) {
        const el = b.target as HTMLElement
        // the first report says where the part is when the page starts: in view (any of it) it is already seen; below or above, it is armed
        if (!elsoNezes.has(el)) {
          elsoNezes.add(el)
          if (b.isIntersecting) figyelo.unobserve(el)
          else el.setAttribute('data-mikro', 'var')
          continue
        }
        if (b.intersectionRatio >= (el.classList.contains('bk-uj') ? LATHATO_ARANY.jel : LATHATO_ARANY.kep) - 0.01) {
          figyelo.unobserve(el)
          el.setAttribute('data-mikro', 'be')
        }
      }
    },
    { threshold: [0, LATHATO_ARANY.kep, LATHATO_ARANY.jel] },
  )
  for (const el of elemek) figyelo.observe(el)
}

let villanIdo = 0
/** Lights Bizalom's steps once more: takes `data-villan` off the label's steps and the marker layer, lets the styles see it gone, and puts it back for the length of the run. */
function villant(): void {
  const helyek = [document.querySelector('[data-vilag-megallo="bizalom"] .vf-lepesek'), document.querySelector('body > .vf-jelolok')].filter((e): e is Element => e !== null)
  if (helyek.length === 0) return
  for (const e of helyek) e.removeAttribute('data-villan')
  // a style read between the two, so the animations start again rather than carry on
  void getComputedStyle(helyek[0]).animationName
  for (const e of helyek) e.setAttribute('data-villan', '')
  clearTimeout(villanIdo)
  villanIdo = window.setTimeout(() => {
    for (const e of helyek) e.removeAttribute('data-villan')
  }, VILLAN_MS)
}

/** Watches the marker layer (the world builds it later than this script runs): Bizalom's markers going from none shown to shown light the steps. */
function jelolokFigyel(): void {
  let lathato = false
  const megnez = (gyoker: HTMLElement): void => {
    const most = !gyoker.hidden && gyoker.querySelector('.vf-jelolo[data-pontos]:not([hidden])') !== null
    if (most && !lathato && pinned()) villant()
    lathato = most
  }
  const rakd = (gyoker: HTMLElement): void => {
    new MutationObserver(() => megnez(gyoker)).observe(gyoker, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
    megnez(gyoker)
  }
  const meglevo = document.querySelector<HTMLElement>('body > .vf-jelolok')
  if (meglevo) {
    rakd(meglevo)
    return
  }
  const varo = new MutationObserver(() => {
    const gyoker = document.querySelector<HTMLElement>('body > .vf-jelolok')
    if (!gyoker) return
    varo.disconnect()
    rakd(gyoker)
  })
  varo.observe(document.body, { childList: true })
}

function vilagIndit(): void {
  const megallok = document.querySelector('.vf-megallok')
  if (!megallok || !root.classList.contains('vilag-var')) return
  const porog = porgesSzabad()
  new MutationObserver((valtozasok) => {
    if (!pinned()) return
    for (const v of valtozasok) {
      const el = v.target as HTMLElement
      if (v.attributeName === 'data-cimke') {
        // the layer sets the attribute again on every frame: only its first "be" is an arrival
        if (!porog || v.oldValue === 'be' || el.getAttribute('data-cimke') !== 'be') continue
        window.setTimeout(() => {
          if (el.getAttribute('data-cimke') === 'be') porgetMind(el)
        }, CIMKE_MS)
      } else if (v.attributeName === 'data-zarva' && v.oldValue !== null && !el.hasAttribute('data-zarva')) {
        window.setTimeout(() => {
          if (el.hasAttribute('data-zarva')) return
          if (porog) porgetMind(el)
          if (el.querySelector('.vf-lepesek')) villant()
        }, SOR_MS)
      }
    }
  }).observe(megallok, { subtree: true, attributes: true, attributeFilter: ['data-cimke', 'data-zarva'], attributeOldValue: true })
  jelolokFigyel()
}

// Each part on its own; any failure leaves the page as it was rendered.
function mozoghat(): boolean {
  try {
    return matchMedia('(prefers-reduced-motion: no-preference)').matches
  } catch {
    return false
  }
}
function futtat(reszek: readonly (() => void)[]): void {
  if (!mozoghat()) return
  for (const resz of reszek) {
    try {
      resz()
    } catch {
      /* this part stays still */
    }
  }
}
futtat([lathatoIndit])
const indit = (): void => futtat([osszegekIndit, vilagIndit])
if (document.fonts?.ready) void document.fonts.ready.then(indit, indit)
else indit()

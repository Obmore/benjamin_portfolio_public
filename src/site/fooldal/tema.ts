// The "Téma" menu of the home page (src/site/tema-tar.ts builds it): the palette changes at once, light and dark turn section by section from the top (160 ms colour per section,
// 120 ms apart; the reduced form turns everything at once in 200 ms). The visitor's own choices are remembered in the browser (the head snippet of index.html applies them before the
// first paint); a blocked storage only means that a choice is not kept. Without a stored choice the page follows the system (prefers-color-scheme). Ported from the approved prototype (parts.js).

import { TEMA_HU } from '../../content/tema.ts'
import { JL } from './core.ts'
import { kovesdARendszert, temaMenu, temaValtott, type Tema } from '../tema-tar.ts'

const $ = <T extends Element = HTMLElement>(s: string): T | null => document.querySelector<T>(s)
const $$ = <T extends Element = HTMLElement>(s: string): T[] => [...document.querySelectorAll<T>(s)]
const reduced = () => JL.reduced()
function timers() {
  let l: number[] = []
  return { at: (ms: number, fn: () => void) => { l.push(JL.later(fn, ms)) }, clear: () => { l.forEach(clearTimeout); l = [] } }
}

const root = document.documentElement
const themeT = timers()

/** Sets the theme (the menu has stored the choice already). `instant` skips the section-by-section turn (used when the system turns). */
function setTheme(dark: boolean, opt: { instant?: boolean } = {}) {
  const next: Tema = dark ? 'sotet' : 'vilagos'
  const secs = $$<HTMLElement>('.tsec')
  // Nothing to turn: the page is in that theme and no section is on its way to another one (a choice that only confirms the page, "Rendszer" among them).
  if (root.getAttribute('data-tema') === next && secs.every((s) => !s.hasAttribute('data-tema') || s.getAttribute('data-tema') === next) && $$('.tclone').length === 0) {
    temaValtott()
    return
  }
  themeT.clear()
  const fin = () => {
    root.setAttribute('data-tema', next)
    for (const s of secs) s.removeAttribute('data-tema')
    for (const c of $$('.tclone')) c.remove()
    temaValtott() // the browser's theme-color follows (both metas, whichever media query the browser picks) and the page's listeners read the tokens again
  }
  if (opt.instant) { fin(); return }
  const red = reduced()
  const sp = $<SVGElement>('.spine-svg')
  const pg = $('.page')
  let clone: SVGElement | null = null
  if (sp && pg) {
    clone = sp.cloneNode(true) as SVGElement
    clone.setAttribute('data-tema', next)
    clone.classList.add('tclone')
    if (!red) clone.style.clipPath = 'inset(0 0 100% 0)'
    sp.parentNode!.appendChild(clone)
  }
  secs.forEach((s, i) => {
    const step = () => {
      s.setAttribute('data-tema', next)
      if (clone && !red && pg) {
        const pr = pg.getBoundingClientRect()
        const bt = s.getBoundingClientRect().bottom - pr.top
        clone.style.clipPath = `inset(0 0 ${Math.max(0, pg.offsetHeight - bt)}px 0)`
      }
    }
    if (red) step()
    else themeT.at(i * 120, step)
  })
  const end = red ? 0 : (secs.length - 1) * 120
  themeT.at(end + 380, () => clone?.parentNode?.removeChild(clone))
  themeT.at(end + 400, fin)
}

/** Makes the key open the menu and the page follow the system while no choice is stored. */
export function mountMenu(btn: HTMLButtonElement) {
  temaMenu(btn, TEMA_HU, (t) => setTheme(t === 'sotet'))
  kovesdARendszert((t) => setTheme(t === 'sotet', { instant: true }), JL.sig)
}

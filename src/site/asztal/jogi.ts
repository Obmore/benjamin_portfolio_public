// The script of the legal pages and 404 on the new site (src/site/asztal/jogi.css). The pages are complete without it; it only:
// - turns on smooth in-page scrolling once the page has loaded (html[data-sima]);
// - re-aligns a shared link to a heading (e.g. /aszf/#elso-resz) once after the late web-font swap (src/site/horgony-futtat.ts, a standalone script added only when there is a hash);
// - carries the page's fragment over to the other language's page when the visitor clicks HU | EN (both languages use the same ids; no cookie, no storage).
// Why `?worker&url`: it bundles horgony-futtat.ts on its own, so no chunk is shared with another page entry and no new head tag appears.
import horgonyUrl from '../horgony-futtat.ts?worker&url'
import hatterUrl from '../hatter-futtat.ts?worker&url'

const root = document.documentElement

// In-page anchors scroll smoothly only after the load (muhely.css: html[data-sima]); the page-load jump to a shared link stays instant, so it is over before the font swap.
const sima = () => requestAnimationFrame(() => { root.dataset.sima = '' })
if (document.readyState === 'complete') sima()
else window.addEventListener('load', sima, { once: true })

// The contents list (src/site/tartalomjegyzek.ts): open beside the text on a wide screen, folded above it otherwise; the chapter being read gets aria-current (a gold line).
const toc = document.querySelector<HTMLDetailsElement>('.toc-d')
if (toc) {
  const szeles = matchMedia('(min-width: 1000px)')
  const nyit = () => { toc.open = szeles.matches }
  nyit()
  szeles.addEventListener('change', nyit)
  const linkek = new Map([...toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((a) => [a.hash.slice(1), a]))
  const fejezetek = [...linkek.keys()].map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
  const jelol = () => {
    // the last chapter whose heading has passed the upper third of the window
    const hatar = window.innerHeight / 3
    let jelenlegi = fejezetek[0]
    for (const h of fejezetek) if (h.getBoundingClientRect().top <= hatar) jelenlegi = h
    for (const [id, a] of linkek) {
      if (id === jelenlegi?.id) a.setAttribute('aria-current', 'true')
      else a.removeAttribute('aria-current')
    }
  }
  window.addEventListener('scroll', jelol, { passive: true })
  window.addEventListener('resize', jelol)
  jelol()
}

const nyelvHash = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-nyelv-masik]:not([data-nyelv-fooldal])')
  if (a && location.hash.length > 1) a.hash = location.hash
}
document.addEventListener('click', nyelvHash)
document.addEventListener('auxclick', nyelvHash)

try {
  if (location.hash.length > 1) {
    // The visitor's own input counts even before the script has run: flag it now (read, then removed, by horgony.ts).
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(e, () => { root.dataset.horgonyMozdult = '' }, { passive: true, once: true })
    const s = document.createElement('script')
    s.type = 'module' // the dev server serves it with ES imports; the built file is a self-contained IIFE that also runs as a module
    s.src = horgonyUrl
    document.head.append(s)
  }
} catch {
  /* the browser's own scroll stays */
}

// The live background of every page (src/site/hatter-futtat.ts, DESIGN.md section 3e): a standalone script of its own, appended here; it starts where the page has a [data-hatter] root.
try {
  const h = document.createElement('script')
  h.type = 'module'
  h.src = hatterUrl
  document.head.append(h)
} catch {
  /* no background: the page is the same without it */
}

// The label that leaves (owner pick 2026-12-08, "B Rugó"): when the pinned label gives way to the next stop's, the old one goes back into the page's flow at once (cimkek-lap.ts lerak), which on the
// screen is a jump. Here a copy of it is kept where it stood and shrinks away in 170 ms (uveg.css `[data-szellem]`) while the new one rises. The copy is not a label of the page: it is inert and hidden
// from assistive technology, has no ids, takes no click, and is gone when its animation ends (or after a short fallback timer). It keeps `data-cimke="be"` so that the docked label's own rules
// give it the same face and the same inner type, and carries `data-szellem` so that code and tests that look for THE pinned label can leave it out (`:not([data-szellem])`).
// It is put right after the label it copies, in the label's own stop: the rules for the label's inner parts (the cards, the key, the small caps) are written under the stop, so a copy
// appended to <body> would shed them and show a plainer, shorter card for its 170 ms (measured 2026-12-09: 31 to 66 parts differ, 44 to 163 px lower). Next to the label, in the label's place in the
// document, none differs; the copy is fixed like the label, so it takes no room in the flow.
/** If `animationend` never comes (a hidden tab, an interrupted animation) the copy is removed after this long; the exit itself is 0.17 s (uveg.css). */
const BIZTONSAGI_MS = 600

export function szellem(el: HTMLElement | null): void {
  if (!el || !el.isConnected || el.hasAttribute('data-szellem')) return
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  // the copy's exit is written on the spring (uveg.css, under @supports linear()): where that is unknown the copy would stand still until the fallback timer, so there is none, and the label keeps its own fade
  if (typeof CSS === 'undefined' || !CSS.supports('animation-timing-function', 'linear(0, 1)')) return
  const doboz = el.getBoundingClientRect()
  if (doboz.width === 0 || doboz.height === 0) return
  const masolat = el.cloneNode(true) as HTMLElement
  masolat.setAttribute('data-szellem', '')
  masolat.setAttribute('aria-hidden', 'true')
  masolat.inert = true
  masolat.removeAttribute('id')
  for (const x of masolat.querySelectorAll('[id]')) x.removeAttribute('id')
  for (const x of masolat.querySelectorAll('a, button, input, select, textarea, summary, [tabindex]')) x.setAttribute('tabindex', '-1')
  el.after(masolat)
  masolat.scrollTop = el.scrollTop
  const eltuntet = (): void => {
    masolat.remove()
  }
  masolat.addEventListener('animationend', (e) => { if (e.target === masolat) eltuntet() })
  window.setTimeout(eltuntet, BIZTONSAGI_MS)
}

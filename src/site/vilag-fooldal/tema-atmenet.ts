// The world's light / dark turn as a circle that grows from the "Téma" key (owner pick 2026-12-08, "B Rugó"): a same-document view transition. The page's own colour change is one step (the tokens on
// <html>), the world's canvas eases its colours in half a second; here both are put behind one circle that grows from the key to the farthest corner of the screen in 0.9 s, so the new theme
// is seen arriving, whole, the world and the cards together. The circle itself is uveg.css (`html[data-tema-atmenet]`): it needs the circle's centre (--tx, --ty) and its radius (--tr) on <html>.
// Where view transitions do not exist, or motion is reduced, or a turn is under way, the change is made at once as before.
const root = document.documentElement
let kor = false

/** Runs `valt` (the change of the theme) as the circle's update step. `forras`: the element the circle grows from (the key the visitor pressed). */
export function temaAtmenet(valt: () => void, forras: Element | null): void {
  if (typeof document.startViewTransition !== 'function' || kor || !forras || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    valt()
    return
  }
  const r = forras.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const sugar = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  root.style.setProperty('--tx', `${Math.round(x)}px`)
  root.style.setProperty('--ty', `${Math.round(y)}px`)
  root.style.setProperty('--tr', `${Math.ceil(sugar)}px`)
  root.setAttribute('data-tema-atmenet', '')
  kor = true
  const vege = (): void => {
    kor = false
    root.removeAttribute('data-tema-atmenet')
    root.style.removeProperty('--tx')
    root.style.removeProperty('--ty')
    root.style.removeProperty('--tr')
  }
  try {
    document.startViewTransition(valt).finished.then(vege, vege)
  } catch {
    // a browser that has the call but refuses it: the change is made at once, and the circle's attribute goes
    vege()
    valt()
  }
}

/** True while a circle turn is running (the world reads this to stand in the new colours at once instead of easing). */
export function temaAtmenetFut(): boolean {
  return root.hasAttribute('data-tema-atmenet')
}

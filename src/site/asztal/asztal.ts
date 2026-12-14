// The new home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the pause key of the moving signal (WCAG 2.2.2), shown only where the signal moves (prefers-reduced-motion: no-preference);
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import meresUrl from '../meres-futtat.ts?worker&url&asztal'

const lap = document.querySelector<HTMLElement>('.muhely')
const gomb = document.querySelector<HTMLButtonElement>('[data-szunet]')
const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')

function szunetAllit(all: boolean) {
  if (!lap || !gomb) return
  lap.dataset.szunet = all ? 'be' : 'ki'
  gomb.setAttribute('aria-pressed', String(all))
  gomb.textContent = (all ? gomb.dataset.indit : gomb.dataset.megallit) ?? ''
}

function gombLathato() {
  if (gomb) gomb.hidden = !mozoghat.matches
}

if (lap && gomb) {
  gomb.addEventListener('click', () => szunetAllit(lap.dataset.szunet !== 'be'))
  mozoghat.addEventListener('change', gombLathato)
  gombLathato()
}

try {
  // On a local host only where the page has click events to report (meres.ts sends nothing off the production host): the same rule as /cra-elozures/.
  if (document.querySelector('[data-esemeny]') || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    const s = document.createElement('script')
    s.type = 'module'
    s.src = meresUrl
    document.head.append(s)
  }
} catch {
  /* no analytics: the page works the same */
}

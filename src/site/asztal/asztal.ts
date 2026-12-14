// The home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the motion control of the moving signal (WCAG 2.2.2), the title block's left cell: shown only where the signal moves (prefers-reduced-motion: no-preference); a toggle button
//   whose pressed state is the pause (`data-szunet="be"` on the page stops the signal, asztal.css); its visible state (switch closed "BE" / open "SZÜNET") follows aria-pressed in CSS;
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import meresUrl from '../meres-futtat.ts?worker&url&asztal'
// The 3D workbench (src/vilag/index.ts): one module of its own under /vilag/ (vite.config.ts, `vilag()`), linked here by URL only, so that it is not in the first load.
import vilagUrl from 'virtual:vilag-url'

const lap = document.querySelector<HTMLElement>('.muhely')
const gomb = document.querySelector<HTMLButtonElement>('[data-szunet]')
const cella = document.querySelector<HTMLElement>('[data-mozgas-cella]')
const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')

function szunetAllit(all: boolean) {
  if (!lap || !gomb) return
  lap.dataset.szunet = all ? 'be' : 'ki'
  gomb.setAttribute('aria-pressed', String(all))
}

function gombLathato() {
  if (cella) cella.hidden = !mozoghat.matches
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

// ---------- the 3D workbench over the drawing (DESIGN.md section 4) ----------
// Only on the two-column sheet (>= 1100 px), with WebGL2, and not on a saving or slow connection. The SVG drawing is the page until the scene has drawn
// its first frame; then the scene fades in over it. Anything that fails, or a scene that is not ready within 20 s, leaves the drawing as it is.
type Resz = 'weboldal' | 'mernoki' | 'egyedi'
interface Kapcsolat {
  saveData?: boolean
  effectiveType?: string
}
const tarolo = document.querySelector<HTMLElement>('[data-jelenet3d]')
const keret = tarolo?.closest<HTMLElement>('.rajz-keret')
const szeles = matchMedia('(min-width: 1100px)')

function kapu(): boolean {
  const k = (navigator as Navigator & { connection?: Kapcsolat }).connection
  if (k?.saveData || (k?.effectiveType && /(^|-)2g$/.test(k.effectiveType))) return false
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

async function vilagIndit() {
  if (!tarolo || !keret || !szeles.matches || !kapu()) return
  const stilus = getComputedStyle(document.documentElement)
  const toll = (nev: string) => stilus.getPropertyValue(nev).trim()
  const szam = (resz: Resz) => Number(keret.querySelector(`[data-ballon="${resz}"] text`)?.textContent ?? '0')
  const sorok = [...document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')]
  const elakadt = new Promise<null>((ok) => setTimeout(() => ok(null), 20000))
  const modul = (await import(/* @vite-ignore */ vilagUrl)) as typeof import('../../vilag/index')
  const vilag = await Promise.race([
    modul.inditas({
      tarolo,
      modell: '/vilag/asztal.glb',
      tollak: {
        papir: toll('--papir'),
        tinta: toll('--tinta'),
        halvany: toll('--rajz-cimke'),
        sraff: toll('--rajz-sraff'),
        arany: toll('--jel'),
        aranyForro: toll('--jel-forro'),
        cian: toll('--cian'),
      },
      ballonok: { weboldal: szam('weboldal'), mernoki: szam('mernoki'), egyedi: szam('egyedi') },
      mozoghat: () => mozoghat.matches && lap?.dataset.szunet !== 'be',
      valaszt: (resz) => {
        const a = sorok.find((x) => x.dataset.resz === resz)
        if (a) location.href = a.href
      },
    }),
    elakadt,
  ])
  if (!vilag) return
  keret.classList.add('van-3d')
  for (const a of sorok) {
    const resz = a.dataset.resz as Resz
    a.addEventListener('pointerenter', () => vilag.jelol(resz))
    a.addEventListener('pointerleave', () => vilag.jelol(''))
    a.addEventListener('focus', () => vilag.jelol(resz))
    a.addEventListener('blur', () => vilag.jelol(''))
  }
  ;(window as unknown as { __vilag?: unknown }).__vilag = vilag
}

function inditKesobb() {
  const ri = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  const futtat = () => void vilagIndit().catch(() => undefined)
  if (ri) ri(futtat, { timeout: 1500 })
  else setTimeout(futtat, 300)
}
if (document.readyState === 'complete') inditKesobb()
else addEventListener('load', inditKesobb, { once: true })

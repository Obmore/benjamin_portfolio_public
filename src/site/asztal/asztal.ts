// The home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the motion control of the moving signal (WCAG 2.2.2), the title block's left cell: shown only where the signal moves (prefers-reduced-motion: no-preference); a toggle button
//   whose pressed state is the pause (`data-szunet="be"` on the page stops the signal, asztal.css); its visible state (switch closed "BE" / open "SZÜNET") follows aria-pressed in CSS;
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import meresUrl from '../meres-futtat.ts?worker&url&asztal'
// The 3D workbench (src/vilag/index.ts): one module of its own under /vilag/ (vite.config.ts, `vilag()`), linked here by URL only, so that it is not in the first load.
import vilagUrl from 'virtual:vilag-url'
import { ballonPont, KEZDO_RES, vezetoReteg } from './vezeto'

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
// Only on the two-column sheet (>= 1100 px), with a hardware WebGL2, on a 4g-class line without data saving. The SVG drawing is the page until the scene has drawn
// its first frame; then the scene fades in over it. Anything that fails, or a scene that is not ready within 20 s, leaves the drawing as it is.
type Resz = 'weboldal' | 'mernoki' | 'egyedi'
interface Kapcsolat {
  saveData?: boolean
  effectiveType?: string
}
const tarolo = document.querySelector<HTMLElement>('[data-jelenet3d]')
const keret = tarolo?.closest<HTMLElement>('.rajz-keret')
const szeles = matchMedia('(min-width: 1100px)')

/** Software renderers draw every frame on the CPU: too slow, and they heat a laptop. The drawing stays there. */
const SZOFTVERES = /swiftshader|llvmpipe|softpipe|basic render|warp/i
/**
 * The CI hook (as the old world had it): automated browsers keep the drawing unless a test sets `window.__vilagProba` before the page's scripts run;
 * `{ szoftveres: true }` admits a software renderer. Software frames say nothing about speed or look on a real GPU.
 */
interface Proba {
  szoftveres?: boolean
}

function kapu(): boolean {
  const proba = (window as Window & { __vilagProba?: Proba }).__vilagProba
  if (navigator.webdriver && !proba) return false
  const k = (navigator as Navigator & { connection?: Kapcsolat }).connection
  if (k?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches) return false
  // Only on a 4g-class line (Chromium reports it; elsewhere the 20 s deadline is the guard): the scene is about 0.7 MB.
  if (k?.effectiveType && k.effectiveType !== '4g') return false
  let gl: WebGL2RenderingContext | null = null
  try {
    gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !proba?.szoftveres })
  } catch {
    return false
  }
  if (!gl) return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !!proba?.szoftveres || !SZOFTVERES.test(renderer)
}

async function vilagIndit() {
  if (!tarolo || !keret || !szeles.matches || !kapu()) return
  const stilus = getComputedStyle(document.documentElement)
  const toll = (nev: string) => stilus.getPropertyValue(nev).trim()
  const szam = (resz: Resz) => Number(keret.querySelector(`[data-ballon="${resz}"] text`)?.textContent ?? '0')
  const sorok = [...document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')]
  const elakadt = new Promise<null>((ok) => setTimeout(() => ok(null), 20000))
  const indul = (async () => {
    const modul = (await import(/* @vite-ignore */ vilagUrl)) as typeof import('../../vilag/index')
    return modul.inditas({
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
      // One motion at a time: the signal stands while a leader line is shown.
      mozoghat: () => mozoghat.matches && lap?.dataset.szunet !== 'be' && !lap?.hasAttribute('data-vezeto'),
      valaszt: (resz) => {
        const a = sorok.find((x) => x.dataset.resz === resz)
        if (a) location.href = a.href
      },
    })
  })()
  const vilag = await Promise.race([indul, elakadt])
  if (!vilag) {
    // Too late: the drawing stays, and a scene that still arrives is stopped at once.
    void indul.then((v) => v.leall()).catch(() => undefined)
    return
  }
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
// ---------- the leader line from a parts-list row to its balloon (vezeto.ts) ----------
// Only on the two-column sheet (>= 1100 px), on hover or keyboard focus of a row; to the 3D scene's balloon once the scene shows, else to the drawing's.
const szinpad = document.querySelector<HTMLElement>('.szinpad')
if (szinpad && keret && lap) {
  const vezeto = vezetoReteg(szinpad, { mozoghat: () => mozoghat.matches && lap.dataset.szunet !== 'be' })
  let aktiv: HTMLAnchorElement | null = null
  const kor = (resz: string) =>
    keret.querySelector(keret.classList.contains('van-3d') ? `.jelenet3d-ballonok .r-ballon-${resz} .r-ballon-kor` : `.rajz [data-ballon="${resz}"] .r-ballon-kor`)
  const le = () => {
    aktiv = null
    vezeto.torol()
    lap.removeAttribute('data-vezeto')
  }
  // The hybrid's balloon (the charging post) stands behind the laptop as seen from the list: a straight line would cross the laptop, so its leader turns up in the gap
  // between the columns (halfway from the tag to the drawing's box) and runs across just above the balloon's centre (clear of the post's top), in the drawing and the scene alike.
  const cel = (resz: string, k: Element, a: HTMLAnchorElement) => {
    const p = ballonPont(k)
    if (resz !== 'egyedi') return p
    const cimke = (a.querySelector('.cimke') ?? a).getBoundingClientRect()
    const x = (cimke.right + KEZDO_RES + keret.getBoundingClientRect().left) / 2
    return { ...p, at: [{ x, y: cimke.top + cimke.height / 2 }, { x, y: p.y - (p.r ?? 0) / 2 }] }
  }
  const fel = (a: HTMLAnchorElement) => {
    const resz = a.dataset.resz ?? ''
    const k = szeles.matches ? kor(resz) : null
    if (!k || k.getBoundingClientRect().width === 0) return le()
    aktiv = a
    lap.dataset.vezeto = resz
    vezeto.rajzol(a, cel(resz, k, a))
  }
  const ujra = () => {
    if (!aktiv) return
    const resz = aktiv.dataset.resz ?? ''
    const k = szeles.matches ? kor(resz) : null
    if (!k) return le()
    vezeto.frissit(cel(resz, k, aktiv))
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')) {
    a.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') fel(a)
    })
    a.addEventListener('pointerleave', () => aktiv === a && le())
    a.addEventListener('focus', () => fel(a))
    a.addEventListener('blur', () => aktiv === a && le())
  }
  addEventListener('resize', ujra)
  addEventListener('scroll', ujra, { passive: true })
  void document.fonts?.ready.then(ujra)
  szeles.addEventListener('change', () => !szeles.matches && le())
  ;(window as unknown as { __vezeto?: unknown }).__vezeto = vezeto
}

if (document.readyState === 'complete') inditKesobb()
else addEventListener('load', inditKesobb, { once: true })

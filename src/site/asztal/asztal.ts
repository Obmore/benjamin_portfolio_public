// The home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the old address /#kapcsolat (and /en/#kapcsolat) goes on to the contact page;
// - the motion control of the moving signal (WCAG 2.2.2), the title block's left cell: shown only where the signal moves (prefers-reduced-motion: no-preference); a toggle button
//   whose pressed state is the pause (`data-szunet="be"` on the page stops the signal, asztal.css); its visible state (switch closed "BE" / open "SZÜNET") follows aria-pressed in CSS;
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import meresUrl from '../meres-futtat.ts?worker&url&asztal'
import eletUrl from '../elet-futtat.ts?worker&url&asztal'
import mozdulatUrl from '../mozdulat-futtat.ts?worker&url&asztal'
import epulUrl from '../epul-futtat.ts?worker&url&asztal'
// The 3D workbench (src/vilag/index.ts): one module of its own under /vilag/ (vite.config.ts, `vilag()`), linked here by URL only, so that it is not in the first load.
import vilagUrl from 'virtual:vilag-url'
import { NYUGVO_MS } from './epul'
import { ballonPont, vezetoReteg } from './vezeto'

// The old home page's #kapcsolat: contact is a page of its own now (the link this page already has, in its own language).
if (location.hash === '#kapcsolat') {
  const cel = document.querySelector<HTMLAnchorElement>('a[href$="/kapcsolat/"], a[href$="/contact/"]')
  if (cel) location.replace(cel.href + location.search)
}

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
  gomb.addEventListener('click', () => {
    // the mark lets the label's code fade in after a press, not at the page's first paint (mozdulat-fooldal.css, 09)
    gomb.dataset.valt = ''
    szunetAllit(lap.dataset.szunet !== 'be')
  })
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


// The life of the flat pictures (src/site/elet-futtat.ts, DESIGN.md section 4): the drawing's packet and dust where the SVG shows (home), the still's particle formation (a part page). A standalone script of its own.
try {
  const e = document.createElement('script')
  e.type = 'module'
  e.src = eletUrl
  document.head.append(e)
} catch {
  /* no life: the picture is the same without it */
}

// The small one-shot motions of the sheets (src/site/mozdulat-futtat.ts, DESIGN.md section 3c): the price drum, the pen lines, the frame's zone marks. A standalone script of its own.
try {
  const m = document.createElement('script')
  m.type = 'module'
  m.src = mozdulatUrl
  document.head.append(m)
} catch {
  /* no motions: the page is the same without them */
}

// ---------- the drawing's labels: never under 11 px (DESIGN.md section 3b) ----------
// The SVG's labels scale with the drawing: the balloons' numbers came out 4 px tall on a phone and 8 px at 1366 px. Where they would fall under 11 px, they grow about their own centre by two
// custom properties (muhely.css), and the dimension line's two halves make room for the larger slogan. Past three times their size they would cover the drawing: then they are hidden.
const MIN_BETU = 11
const MAX_NAGYITAS = 3
/** Aims a shown leader line again (set below, where the leader is made): the balloons change size after the window's own resize event. */
let vezetoIgazit = () => {}
const rajz = document.querySelector<SVGSVGElement>('svg.rajz')
if (rajz) {
  const szam = rajz.querySelector('.r-ballon-szam')
  const felirat = rajz.querySelector<SVGTextElement>('.r-meret-szoveg')
  const [bal, jobb] = ['.r-meret-bal', '.r-meret-jobb'].map((k) => rajz.querySelector(k))
  const [bal0, jobb0] = [Number(bal?.getAttribute('x2')), Number(jobb?.getAttribute('x1'))]
  const betuk = () => {
    const { width, height } = rajz.viewBox.baseVal
    const k = Math.min(rajz.clientWidth / width, rajz.clientHeight / height)
    if (!(k > 0)) return
    const kell = (e: Element | null) => (e ? Math.max(1, MIN_BETU / (parseFloat(getComputedStyle(e).fontSize) * k)) : 1)
    const nagyit = (e: Element | null) => Math.min(MAX_NAGYITAS, kell(e))
    rajz.toggleAttribute('data-aprora', kell(szam) > MAX_NAGYITAS)
    rajz.style.setProperty('--rajz-nagy', nagyit(szam).toFixed(3))
    const n = nagyit(felirat)
    rajz.style.setProperty('--rajz-felirat', n.toFixed(3))
    // half of the slogan's gap: as drawn, or wider where the enlarged words need it (a hidden slogan measures 0 and leaves the lines as they are)
    const kozep = (bal0 + jobb0) / 2
    const fel = Math.max((jobb0 - bal0) / 2, ((felirat?.getComputedTextLength() ?? 0) / 2) * n + 16)
    bal?.setAttribute('x2', String(kozep - fel))
    jobb?.setAttribute('x1', String(kozep + fel))
    vezetoIgazit()
  }
  new ResizeObserver(betuk).observe(rajz)
  void document.fonts?.ready.then(betuk)
}

// ---------- the 3D workbench over the drawing (DESIGN.md section 4) ----------
// Only on the two-column sheet (>= 1100 px), with a hardware WebGL2, on a 4g-class line without data saving. The SVG drawing is the page until the scene has drawn
// its first frame; then the scene fades in over it. Anything that fails, or a scene that is not ready within 20 s, leaves the drawing as it is.
type Resz = 'weboldal' | 'mernoki'
interface Kapcsolat {
  saveData?: boolean
  effectiveType?: string
}
const tarolo = document.querySelector<HTMLElement>('[data-jelenet3d]')
const keret = tarolo?.closest<HTMLElement>('.rajz-keret')
const szeles = matchMedia('(min-width: 1100px)')

// ---------- the object hand-off (DESIGN.md section 4): what the stage shows goes on into the part page ----------
// When a view transition leaves for a part page, the stage's box (the 3D scene, or the drawing where there is no scene) is named `obj` for that one moment; the part page names its still the
// same (resz.css), so the browser moves one box into the other and cross-fades the pictures. The name is set only here, at the moment of leaving, and only for a part's address, so that no other
// way out of the home page (the contact page, a legal page, the back button) is touched. Where the event or the transition does not exist, nothing happens and the page leaves as it did.
interface KilepesEsemeny extends Event {
  viewTransition?: { finished: Promise<unknown> } | null
  activation?: { entry?: { url?: string } } | null
}
if (keret) {
  const nev = () => keret.style.removeProperty('view-transition-name')
  addEventListener('pageswap', (e) => {
    const { viewTransition: vt, activation } = e as KilepesEsemeny
    const cel = activation?.entry?.url
    if (!vt || !cel || ![...document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')].some((a) => a.href === cel)) return
    keret.style.setProperty('view-transition-name', 'obj')
    void vt.finished.then(nev, nev)
  })
  addEventListener('pageshow', (e) => e.persisted && nev())
}

/** Software renderers draw every frame on the CPU: too slow, and they heat a laptop. The drawing stays there. */
const SZOFTVERES = /swiftshader|llvmpipe|softpipe|basic render|warp/i
/**
 * The CI hook (as the old world had it): automated browsers keep the drawing unless a test sets `window.__vilagProba` before the page's scripts run;
 * `{ szoftveres: true }` admits a software renderer. Software frames say nothing about speed or look on a real GPU.
 */
interface Proba {
  szoftveres?: boolean
  /** Switch the tier meter's own frame times off: the test feeds fake ones (`__vilag.szintMeres(ms)`). */
  keziMero?: boolean
  /** The flight's navigation timer in ms (default 600): a test on a slow runner holds the page long enough to look at the flight. */
  repulesMs?: number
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

/** The scene's pens from the live tokens (src/site/fooldal/jel-tokens.css): read at the start and again after every theme change. */
function tollakOlvas() {
  const stilus = getComputedStyle(document.documentElement)
  const toll = (nev: string) => stilus.getPropertyValue(nev).trim()
  return {
    papir: toll('--papir'),
    tinta: toll('--tinta'),
    halvany: toll('--rajz-cimke'),
    sraff: toll('--rajz-sraff'),
    arany: toll('--jel'),
    aranyForro: toll('--jel-forro'),
    cian: toll('--cian'),
  }
}

/** The workbench at work on the line drawing (src/site/epul-futtat.ts, DESIGN.md section 3c, 13): only where the drawing is what stays, also when the scene failed to come. The 3D scene plays
 *  the same by itself. */
function rajzEpul() {
  const s = document.createElement('script')
  s.type = 'module'
  s.src = epulUrl
  document.head.append(s)
}

async function vilagIndit() {
  if (!tarolo || !keret || !szeles.matches || !kapu()) return rajzEpul()
  const szam = (resz: Resz) => Number(keret.querySelector(`[data-ballon="${resz}"] text`)?.textContent ?? '0')
  const sorok = [...document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')]
  const elakadt = new Promise<null>((ok) => setTimeout(() => ok(null), 20000))
  // the pens the scene starts with (a theme change while it loads is caught once it is up, below)
  const inditoTollak = tollakOlvas()
  const indul = (async () => {
    const modul = (await import(/* @vite-ignore */ vilagUrl)) as typeof import('../../vilag/index')
    return modul.inditas({
      tarolo,
      modell: '/vilag/asztal.glb',
      tollak: inditoTollak,
      ballonok: { weboldal: szam('weboldal'), mernoki: szam('mernoki') },
      // The signal stands while a leader line is shown (the line is drawn on a quiet sheet); the ambient life (sparkle, wake, dust, sway) goes on, and stops with reduced motion and the pause key.
      mozoghat: () => mozoghat.matches && lap?.dataset.szunet !== 'be' && !lap?.hasAttribute('data-vezeto'),
      elet: () => mozoghat.matches && lap?.dataset.szunet !== 'be',
      // A click on an object is a click on its row: the row's handler decides between the flight and a plain link (the same rules for both).
      valaszt: (resz, e) => {
        const a = sorok.find((x) => x.dataset.resz === resz)
        a?.dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true, detail: e.detail, button: e.button, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey }),
        )
      },
      sajatMero: !(window as Window & { __vilagProba?: Proba }).__vilagProba?.keziMero,
      szintValt: (szint) => {
        if (szint >= 3) {
          // the scene is lost or too slow even as a still: the SVG drawing takes over, the links work as before
          keret.classList.remove('van-3d')
          void indul.then((v) => v.leall()).catch(() => undefined)
          ;(window as unknown as { __vilag?: unknown }).__vilag = undefined
        }
      },
    })
  })()
  const vilag = await Promise.race([indul, elakadt])
  if (!vilag) {
    // Too late: the drawing stays, and a scene that still arrives is stopped at once.
    void indul.then((v) => v.leall()).catch(() => undefined)
    return rajzEpul()
  }
  keret.classList.add('van-3d')
  // a leader line shown while the scene arrives, or while the scene's box changes size, is aimed at the scene's balloon (this observer is younger than the scene's own, so it runs after it)
  new ResizeObserver(() => vezetoIgazit()).observe(tarolo)
  // the theme switch (the head snippet sends `jel-tema` after a change, src/site/jel-fej.ts): the scene takes the new pens in place. A change while the scene was still loading is
  // caught too: the pens are compared once now with the ones it started with.
  let utolsoTollak = JSON.stringify(inditoTollak)
  const temaValt = () => {
    const most = tollakOlvas()
    const kulcs = JSON.stringify(most)
    if (kulcs === utolsoTollak) return
    utolsoTollak = kulcs
    vilag.tollakFrissit(most)
  }
  addEventListener('jel-tema', temaValt)
  temaValt()
  for (const a of sorok) {
    const resz = a.dataset.resz as Resz
    // a mouse that rests on the row, or the keyboard's focus, also plays the object's work again (DESIGN.md section 3c, 13); a pointer passing over the list only lights the object
    let varo: ReturnType<typeof setTimeout> | undefined
    a.addEventListener('pointerenter', (e) => {
      vilag.jelol(resz)
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') varo = setTimeout(() => vilag.jatszd(resz), NYUGVO_MS)
    })
    a.addEventListener('pointerleave', () => {
      clearTimeout(varo)
      vilag.jelol('')
    })
    a.addEventListener('focus', () => {
      vilag.jelol(resz)
      if (a.matches(':focus-visible')) vilag.jatszd(resz)
    })
    a.addEventListener('blur', () => vilag.jelol(''))
  }
  addEventListener('pageswap', vilag.befejez)
  ;(window as unknown as { __vilag?: unknown }).__vilag = vilag

  // ---- the camera flight (DESIGN.md section 4): a plain click on a row or an object flies the camera to the part, and the page navigates by its own timer at 600 ms (not by a
  // frame: a hidden tab or a slow machine still arrives). Plain links, with no flight: Enter or any keyboard activation (detail 0), Ctrl/Cmd/Shift/Alt or a middle click, reduced
  // motion, the pause key, and every tier from the still (2) up. Esc or a second click cancels; a return by the back button (bfcache) resets the scene.
  const NAVIGACIO_MS = (window as Window & { __vilagProba?: Proba }).__vilagProba?.repulesMs ?? 600
  let ido: ReturnType<typeof setTimeout> | undefined
  let indult = 0
  const megszakit = () => {
    if (ido === undefined) return
    clearTimeout(ido)
    ido = undefined
    vilag.visszaall()
  }
  const repulhat = (e: MouseEvent) =>
    e.button === 0 && e.detail > 0 && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) && mozoghat.matches && lap?.dataset.szunet !== 'be' && vilag.szint() < 2 && keret.classList.contains('van-3d')
  for (const a of sorok) {
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      if (ido !== undefined) {
        e.preventDefault()
        megszakit()
        return
      }
      if (!repulhat(e)) return
      e.preventDefault()
      vilag.repul(a.dataset.resz as Resz)
      indult = performance.now()
      ido = setTimeout(() => location.assign(a.href), NAVIGACIO_MS)
    })
  }
  keret.addEventListener('click', (e) => {
    // a second click anywhere on the stage while flying also cancels
    // (the click that started the flight bubbles here too: it is not the second one)
    if (ido !== undefined && performance.now() - indult > 50 && !(e.target as Element | null)?.closest('a')) megszakit()
  })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ido !== undefined) {
      e.preventDefault()
      megszakit()
    }
  })
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return
    if (ido !== undefined) clearTimeout(ido)
    ido = undefined
    vilag.visszaall(true)
  })
}

function inditKesobb() {
  const ri = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  // (a scene that fails before it shows leaves the drawing, and the drawing then works as it does without one)
  const futtat = () => void vilagIndit().catch(() => !keret?.classList.contains('van-3d') && rajzEpul())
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
  const fel = (a: HTMLAnchorElement) => {
    const resz = a.dataset.resz ?? ''
    const k = szeles.matches ? kor(resz) : null
    if (!k || k.getBoundingClientRect().width === 0) return le()
    aktiv = a
    lap.dataset.vezeto = resz
    vezeto.rajzol(a, ballonPont(k))
  }
  const ujra = () => {
    if (!aktiv) return
    const resz = aktiv.dataset.resz ?? ''
    const k = szeles.matches ? kor(resz) : null
    if (!k) return le()
    vezeto.frissit(ballonPont(k))
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')) {
    a.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') fel(a)
    })
    a.addEventListener('pointerleave', () => aktiv === a && le())
    a.addEventListener('focus', () => fel(a))
    a.addEventListener('blur', () => aktiv === a && le())
  }
  vezetoIgazit = ujra
  addEventListener('resize', ujra)
  addEventListener('scroll', ujra, { passive: true })
  void document.fonts?.ready.then(ujra)
  szeles.addEventListener('change', () => !szeles.matches && le())
  ;(window as unknown as { __vezeto?: unknown }).__vezeto = vezeto
}

if (document.readyState === 'complete') inditKesobb()
else addEventListener('load', inditKesobb, { once: true })

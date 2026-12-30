// The home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the old home page's anchors (/#kapcsolat, /#csomagok, /#tapasztalat, …, in both languages) go on to where their content is now;
// - the motion control of the working drawing (WCAG 2.2.2), the title block's left cell: shown only where the drawing moves (prefers-reduced-motion: no-preference); a toggle button
//   whose pressed state is the pause (`data-szunet="be"` on the page stops the signal, asztal.css); its visible state (switch closed "BE" / open "SZÜNET") follows aria-pressed in CSS;
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import meresUrl from '../meres-futtat.ts?worker&url&asztal'
import mozdulatUrl from '../mozdulat-futtat.ts?worker&url&asztal'
import sorUrl from '../sor-futtat.ts?worker&url&asztal'

// The old home page's anchors that are pages of their own now, as the previous live site led them on. Contact and the packages: the link this page already has, in its own language;
// the experience, the CV and "about me" belong to the career site (the owner's decision, 2026-12-21).
// (the same address as KARRIER_HELYE in src/content/atiranyitasok.ts: importing it would bring that module's Hungarian stub titles into the English script)
const KARRIER = 'https://ottbenjamin.hu'
const oldalLink = (valaszto: string) => () => {
  const cel = document.querySelector<HTMLAnchorElement>(valaszto)
  return cel && cel.href + location.search
}
const csomagok = oldalLink('a[data-resz="weboldal"]')
const REGI_HORGONYOK: Record<string, () => string | null> = {
  '#kapcsolat': oldalLink('a[href$="/kapcsolat/"], a[href$="/contact/"]'),
  '#csomagok': csomagok,
  '#arjegyzek': csomagok,
  '#megoldasok': csomagok,
  '#tapasztalat': () => `${KARRIER}/#palya`,
  '#oneletrajz': () => `${KARRIER}/#kapcsolat`,
  '#rolam': () => `${KARRIER}/`,
}
const regiHely = REGI_HORGONYOK[location.hash]?.()
if (regiHely) location.replace(regiHely)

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

// The small one-shot motions of the sheets (src/site/mozdulat-futtat.ts, DESIGN.md section 3c): the price drum, the pen lines, the frame's zone marks. A standalone script of its own.
try {
  const m = document.createElement('script')
  m.type = 'module'
  m.src = mozdulatUrl
  document.head.append(m)
} catch {
  /* no motions: the page is the same without them */
}

// The home page's drawing (src/site/sor-futtat.ts): the machine, the plotter and the laptop at work. A standalone script of its own.
try {
  const s = document.createElement('script')
  s.type = 'module'
  s.src = sorUrl
  document.head.append(s)
} catch {
  /* the stage stays the still picture it was built as */
}

// ---------- what the part page needs is asked for before the click ----------
interface Kapcsolat {
  saveData?: boolean
}
/** A mouse has to rest this long on a part's row, ms: a pointer that passes over the list asks for nothing. */
const NYUGVO_MS = 150
/** What the part page needs for its first picture is asked for as soon as the visitor means to go there (a press, a rest on the row, the keyboard's focus): the page, its stylesheet, the still. */
const kert = new Set<string>()
function elokeszit(a: HTMLAnchorElement) {
  const k = (navigator as Navigator & { connection?: Kapcsolat }).connection
  if (kert.has(a.href) || k?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches) return
  kert.add(a.href)
  const link = (href: string, as: string) => {
    const l = document.createElement('link')
    l.rel = 'prefetch'
    l.as = as
    l.href = href
    document.head.append(l)
  }
  const nev = `/allo/${a.dataset.resz}${document.documentElement.dataset.tema === 'sotet' ? '-sotet' : ''}`
  const kep = new Image()
  kep.sizes = '(min-width: 1000px) 440px, min(70vw, 440px)'
  kep.srcset = `${nev}-1x.webp 480w, ${nev}-2x.webp 960w`
  void fetch(a.href)
    .then((r) => (r.ok ? r.text() : ''))
    .then((html) => {
      for (const l of new DOMParser().parseFromString(html, 'text/html').querySelectorAll('link[rel="stylesheet"]')) link(l.getAttribute('href')!, 'style')
    })
    .catch(() => undefined)
}
for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')) {
  let varo: ReturnType<typeof setTimeout> | undefined
  a.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') varo = setTimeout(() => elokeszit(a), NYUGVO_MS)
  })
  a.addEventListener('pointerleave', () => clearTimeout(varo))
  a.addEventListener('pointerdown', () => elokeszit(a))
  a.addEventListener('focus', () => a.matches(':focus-visible') && elokeszit(a))
  a.addEventListener('click', () => elokeszit(a))
}

// The home page's script (src/site/asztal/Asztal.tsx). The page is complete without it; this only adds:
// - the old home page's anchors (/#kapcsolat, /#csomagok, /#tapasztalat, …, in both languages) go on to where their content is now;
// - the motion control of the moving signal (WCAG 2.2.2), the title block's left cell: shown only where the signal moves (prefers-reduced-motion: no-preference); a toggle button
//   whose pressed state is the pause (`data-szunet="be"` on the page stops the signal, asztal.css); its visible state (switch closed "BE" / open "SZÜNET") follows aria-pressed in CSS;
// - the analytics' page view on the production host (src/site/meres-futtat.ts, appended as a standalone module: no shared chunk, no head tag).
// Why `?worker&url`: it bundles meres-futtat.ts on its own, so no chunk is shared with another page entry.
import { fogad, hex, hexSor, kezdet, lepes, olvas, uzenet } from '../lanc-mag'
import meresUrl from '../meres-futtat.ts?worker&url&asztal'
import eletUrl from '../elet-futtat.ts?worker&url&asztal'
import mozdulatUrl from '../mozdulat-futtat.ts?worker&url&asztal'
import epulUrl from '../epul-futtat.ts?worker&url&asztal'
// The 3D workbench (src/vilag/index.ts): one module of its own under /vilag/ (vite.config.ts, `vilag()`), linked here by URL only, so that it is not in the first load.
import vilagUrl from 'virtual:vilag-url'
import { ALLO_HELY } from './allo-adat'
import { NYUGVO_MS } from './epul'
import { ELO, fokSzoveg, kepGorbe } from './kepernyo'
import { MODELL_KEPEK, alloKep } from './nyelvi-kep'
import { ballonPont, vezetoReteg } from './vezeto'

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

// ---------- the note on the cable (Asztal.tsx, Uzenet): each time the signal reaches the plotter, the machine's next answer ----------
// The signal's own code says when (elet-futtat.ts on the drawing, src/vilag on the 3D scene), so nothing is written while it stands: reduced motion, SZÜNET, a hidden tab.
const uzenetHely = document.querySelector('[data-uzenet]')
/** The laptop's screen as a canvas for the 3D scene, once the scene is wanted: its picture and what is written over it (kepernyo.ts), drawn again with each reading. */
let kepVaszon = async (): Promise<HTMLCanvasElement | undefined> => undefined
/** A damaged message stands on the cable. */
const hibaAll = () => lap?.hasAttribute('data-hiba') === true
/** Aims the note's leader line at the cable's middle: a place on the 3D scene's box (CSS pixels), or none: the drawing's own (set below). */
let kabelre = (_hely?: readonly [number, number]) => {}
/** Reads the note's and the scene's boxes again (the scene has none until it shows). */
let kabelMer = () => {}
if (uzenetHely) {
  // The leader runs from the note's last line to the middle of the cable. The page has it in the drawing's units; the note itself is as tall as its letters, and the 3D scene is framed a little
  // otherwise than the drawing, so both ends are set here. The boxes are read only when a size changes, not in a frame.
  const vsvg = uzenetHely.querySelector<SVGSVGElement>('.uzenet-vezeto')!
  const [vonal, veg, hibaJel] = [vsvg.querySelector('path')!, vsvg.querySelector('circle')!, vsvg.querySelector('.uzenet-hiba')!]
  /** The matrix of the note's drawing on the window: its left and top edge. */
  let [ablakX, ablakY] = [0, 0]
  /** Until when the damaged message is on its way from the plotter over the 3D scene (it then stands at the leader's end). */
  let uton = 0
  const rajzon = [veg.cx.baseVal.value, veg.cy.baseVal.value] as const
  let hely: readonly [number, number] | undefined
  let k = 0
  let [kezdX, kezdY, elX, elY] = [446, 350, 0, 0]
  const all = () => {
    if (!k) return
    const [x, y] = hely ? [elX + hely[0] / k, elY + hely[1] / k] : rajzon
    vonal.setAttribute('d', `M${kezdX} ${kezdY}L${x.toFixed(1)} ${y.toFixed(1)}`)
    veg.setAttribute('cx', x.toFixed(1))
    veg.setAttribute('cy', y.toFixed(1))
    if (!uton) hibaJel.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
  }
  const mer = () => {
    const m = vsvg.getScreenCTM()
    const ut = uzenetHely.querySelector('.uzenet-ut a')!.getBoundingClientRect()
    k = getComputedStyle(vsvg).display === 'none' || !m ? 0 : m.a
    if (!m || !k) return
    ;[ablakX, ablakY] = [m.e, m.f]
    ;[kezdX, kezdY] = [(ut.left - m.e) / k, (ut.bottom - m.f) / k].map((n) => Math.round(n * 10) / 10) as [number, number]
    const t = document.querySelector('.jelenet3d')?.getBoundingClientRect()
    if (t) [elX, elY] = [(t.left - m.e) / k, (t.top - m.f) / k]
    all()
  }
  kabelMer = mer
  new ResizeObserver(mer).observe(uzenetHely)
  void document.fonts.ready.then(mer)
  kabelre = (h) => {
    hely = h
    all()
  }
  let { a: allapot, fok } = kezdet()
  let n = 0
  const tized = document.documentElement.lang === 'hu' ? ',' : '.'
  const [valasz, itelet, ront] = ['[data-valasz]', '.uzenet-itelet', '[data-ront]'].map((k) => uzenetHely.querySelector<HTMLElement>(k)!) as [HTMLElement, HTMLElement, HTMLButtonElement]
  const jo = itelet.textContent!
  // ---- the laptop's screen: the same reading, and the last ones as a curve
  const rajzElo = document.querySelector('svg.rajz .r-elo')
  const [ertekSzoveg, jelSzoveg, gVonal, gTartott, gPont] = ['.r-elo-ertek', '.r-elo-jel', '.r-elo-vonal', '.r-elo-tartott', '.r-elo-pont'].map((q) => rajzElo?.querySelector(q)) as (SVGElement | null | undefined)[]
  const [mostSzoveg, tartottSzoveg] = [jelSzoveg?.textContent ?? '', jelSzoveg?.getAttribute('data-tartott') ?? '']
  let kepRajz: (() => void) | null = null
  const kepernyore = () => {
    const g = kepGorbe(allapot.minta)
    if (ertekSzoveg) ertekSzoveg.textContent = fokSzoveg(allapot.minta.at(-1)!.fok, tized)
    if (jelSzoveg) jelSzoveg.textContent = hibaAll() ? tartottSzoveg : mostSzoveg
    gVonal?.setAttribute('d', g.vonal)
    gTartott?.setAttribute('d', g.tartott)
    gPont?.setAttribute('cx', String(g.x))
    gPont?.setAttribute('cy', String(g.y))
    kepRajz?.()
    vilag?.kepernyoFriss()
  }
  kepVaszon = async () => {
    const url = document.querySelector('[data-kepe="weboldal"] image')?.getAttribute('href')
    if (!url) return
    const alap = new Image()
    alap.src = url
    const { ertek, jel, kek, halk } = ELO
    const [mono, sans] = [ertekSzoveg, jelSzoveg].map((e) => (e ? getComputedStyle(e).fontFamily : 'sans-serif'))
    const [ertekBetu, jelBetu] = [`500 ${ertek.meret}px ${mono}`, `500 ${jel.meret}px ${sans}`]
    try {
      // (a fallback face of the stack that this machine does not have refuses its load: the faces that are there are ready all the same)
      await Promise.all([alap.decode(), Promise.allSettled([document.fonts.load(ertekBetu, '0'), document.fonts.load(jelBetu, mostSzoveg + tartottSzoveg)])])
    } catch {
      // without its picture the scene keeps the model's own screen
      return
    }
    const v = document.createElement('canvas')
    v.width = ELO.w
    v.height = ELO.h
    const c = v.getContext('2d')
    if (!c) return
    kepRajz = () => {
      const g = kepGorbe(allapot.minta)
      const all = hibaAll()
      c.drawImage(alap, 0, 0, ELO.w, ELO.h)
      c.font = ertekBetu
      c.letterSpacing = `${-0.02 * ertek.meret}px`
      c.fillStyle = all ? halk : kek
      c.fillText(fokSzoveg(allapot.minta.at(-1)!.fok, tized), ertek.x, ertek.y)
      c.font = jelBetu
      c.letterSpacing = '0px'
      c.fillStyle = halk
      c.fillText(all ? tartottSzoveg : mostSzoveg, jel.x, jel.y)
      c.lineJoin = 'round'
      c.lineWidth = 9
      c.strokeStyle = kek
      c.stroke(new Path2D(g.vonal))
      c.strokeStyle = halk
      c.setLineDash([12, 10])
      c.stroke(new Path2D(g.tartott))
      c.setLineDash([])
      c.beginPath()
      c.arc(g.x, g.y, 15, 0, 7)
      c.fillStyle = kek
      if (all) c.stroke()
      else c.fill()
    }
    kepRajz()
    return v
  }
  /** The next good answer. */
  const kovetkezo = () => {
    n += 1
    fok = lepes(fok, 57 + 9 * Math.sin(n / 6), n)
    valasz.textContent = hexSor(uzenet(fok))
    uzenetHely.querySelector('[data-fok]')!.textContent = fokSzoveg(fok, tized)
    allapot = fogad(allapot, uzenet(fok), true, fok)
    kepernyore()
  }
  /** Over the 3D scene the damaged message comes along the cable from the plotter (on the drawing: asztal.css, .r-hiba); where nothing moves it stands in the middle at once. */
  const jon = () => {
    const v = szinen()
    if (!v || !k || !mozoghat.matches || szunetel()) return
    const IDO = 700
    const vege = (uton = performance.now() + IDO)
    const lep = () => {
      const marad = Math.max(0, vege - performance.now()) / IDO
      if (uton !== vege) return
      if (!marad || !hibaAll() || szinen() !== v) {
        uton = 0
        return all()
      }
      const p = v.kabelPont(0.5 + 0.5 * marad ** 2)
      hibaJel.setAttribute('transform', `translate(${((p.x - ablakX) / k).toFixed(1)} ${((p.y - ablakY) / k).toFixed(1)})`)
      requestAnimationFrame(lep)
    }
    lep()
  }
  // A damaged answer stands for four seconds whatever arrives, so it can be read; then the next good one comes, also where nothing moves (reduced motion, SZÜNET): the press asked for it.
  let hibas = 0
  document.addEventListener('uzenet-ert', () => {
    if (!hibas) kovetkezo()
  })
  ront.addEventListener('click', () => {
    const b = uzenet(fok)
    // the reading or the check sum: the bytes that say something here
    const i = 3 + Math.floor(Math.random() * 4)
    b[i]! ^= 1 << Math.floor(Math.random() * 8)
    if (olvas(b).egyezik) return
    const jel = document.createElement('b')
    jel.textContent = hex(b[i]!)
    valasz.replaceChildren(`${hexSor(b.slice(0, i))} `, jel, i < 6 ? ` ${hexSor(b.slice(i + 1))}` : '')
    itelet.textContent = itelet.dataset.hibasSzoveg!
    uzenetHely.toggleAttribute('data-hibas', true)
    // the drawing and the scene show it too: the message stops on the cable, the laptop keeps the last good value (a second press meanwhile damages the same answer in another place)
    if (!hibas) {
      allapot = fogad(allapot, b, true, fok)
      lap?.toggleAttribute('data-hiba', true)
      kepernyore()
      jon()
    }
    clearTimeout(hibas)
    hibas = window.setTimeout(() => {
      hibas = 0
      itelet.textContent = jo
      uzenetHely.removeAttribute('data-hibas')
      lap?.removeAttribute('data-hiba')
      kovetkezo()
    }, 4000)
  })
}

// ---------- the drawing's labels: never under 11 px (DESIGN.md section 3b) ----------
// The SVG's labels scale with the drawing: the balloons' numbers came out 4 px tall on a phone and 8 px at 1366 px. Where they would fall under 11 px, they grow about their own centre by two
// custom properties (muhely.css), and the dimension line's two halves make room for the larger slogan. Past three times their size they would cover the drawing: then they are hidden.
const MIN_BETU = 11
const MAX_NAGYITAS = 3
/** Aims a shown leader line again (set below, where the leader is made): the balloons change size after the window's own resize event. */
let vezetoIgazit = () => {}
/** Sets the dimension line's two ends (window CSS pixels, x), or puts them back to the drawing's own. */
let meretVegei = (_szeleken?: readonly [number, number]) => {}
const rajz = document.querySelector<SVGSVGElement>('svg.rajz')
if (rajz) {
  const szam = rajz.querySelector('.r-ballon-szam')
  const felirat = rajz.querySelector<SVGTextElement>('.r-meret-szoveg')
  const [bal, jobb] = ['.r-meret-bal', '.r-meret-jobb'].map((k) => rajz.querySelector(k))
  const [bal0, jobb0] = [Number(bal?.getAttribute('x2')), Number(jobb?.getAttribute('x1'))]
  // The dimension line measures from the laptop to the plotter. The 3D scene fits its box otherwise than the drawing, so there the line's ends are set to the scene's own two machines at rest.
  const [vegBal, vegJobb] = rajz.querySelectorAll('line.r-meret-vege')
  const nyil = rajz.querySelector('.r-meret-nyil')
  const [x00, x10] = [Number(vegBal?.getAttribute('x1')), Number(vegJobb?.getAttribute('x1'))]
  let vegek: [number, number] = [x00, x10]
  meretVegei = (szeleken) => {
    const m = rajz.getScreenCTM()
    vegek = szeleken && m ? [(szeleken[0] - m.e) / m.a, (szeleken[1] - m.e) / m.a] : [x00, x10]
    const [a, b] = vegek.map((n) => n.toFixed(1))
    for (const n of ['x1', 'x2']) {
      vegBal?.setAttribute(n, a!)
      vegJobb?.setAttribute(n, b!)
    }
    bal?.setAttribute('x1', a!)
    jobb?.setAttribute('x2', b!)
    nyil?.setAttribute('d', nyil.getAttribute('d')!.replace(/M[-\d.]+,([\d.]+)(.*)M[-\d.]+,/, `M${a},$1$2M${b},`))
    const kozep = (vegek[0] + vegek[1]) / 2
    felirat?.setAttribute('x', kozep.toFixed(1))
    if (felirat) felirat.style.transformOrigin = `${kozep.toFixed(1)}px ${vegBal?.getAttribute('y2') ? Number(vegBal.getAttribute('y2')) - 8 : 820}px`
    betuk()
  }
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
    const kozep = (vegek[0] + vegek[1]) / 2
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

// ---------- the object hand-off (DESIGN.md section 4): the picked object goes on into the part page ----------
// When a view transition leaves for a part page, the picked object alone is laid over its own place on the stage as a picture in the part page's still's frame (`.atadas`), named `obj` for that one
// moment; the rest of the page leaves without it. The part page names its still the same (resz.css), so the browser moves one box into the other: the two have the same proportions and show the
// same view of the same model, so the object travels and nothing is stretched or shown twice. After the camera flight the picture already stands in the still's place, so nothing moves at all.
// The picture is made at the moment of leaving and only for a part's address, so no other way out of the home page is touched. Where the event or the transition does not exist, the page leaves as it is.
interface AtmenetEsemeny extends Event {
  viewTransition?: { ready: Promise<unknown>; finished: Promise<unknown> } | null
  activation?: { entry?: { url?: string } } | null
}
const sorok = [...document.querySelectorAll<HTMLAnchorElement>('a[data-resz]')]
/** The part page's still: 440 px wide from 1000 px, 132 px from the top, at the right edge of a column of 1440 px; `ures`: the empty margin in its picture, above and below the object (resz.css .rh; e2e/vilag-atvezetes.spec.ts compares it with the page). */
const ALLO = { w: 440, h: (440 * 440) / 480, fent: 132, oszlop: 1440, ures: 48 }
const alloSzeles = () => (innerWidth >= 1000 ? ALLO.w : Math.min(ALLO.w, Math.max(280, innerWidth * 0.7)))
/** The still's box on the coming page, in CSS pixels of the stage. (The part page scrolls: a classic scrollbar, `--sav`, takes its width there.) */
function alloHely() {
  const s = tarolo!.getBoundingClientRect()
  const w = innerWidth - (parseFloat(document.documentElement.style.getPropertyValue('--sav')) || 0)
  const szel = parseFloat(getComputedStyle(document.querySelector('.szinpad')!).paddingRight)
  // (the still's frame may reach over the stage's edge by its own empty margin; past that, in a very low window or on a home page scrolled in one, the flight ends there and the transition takes
  // the rest)
  return { x: w - Math.max(0, (w - ALLO.oszlop) / 2) - szel - ALLO.w - s.left, y: Math.min(Math.max(0, s.height - ALLO.h + ALLO.ures), Math.max(-ALLO.ures, ALLO.fent - s.top)), w: ALLO.w, h: ALLO.h }
}
let vilag: import('../../vilag/index').Vilag | null = null
/** The scene, while it is on the stage: a window made narrower than 1100 px shows the drawing again. */
const szinen = () => (szeles.matches && tarolo?.clientWidth ? vilag : null)
const szunetel = () => lap?.dataset.szunet === 'be'
let atadas: HTMLElement | null = null
/** The part the page was last left for, and whether by a flight. */
let utolso: { resz: Resz; repult: boolean } | null = null

/** The drawing's half of the hand-over: the object's own lines in the still's frame. */
function rajzAtad(svg: SVGSVGElement, resz: Resz) {
  const [x, y, w, h] = ALLO_HELY[resz]
  const m = svg.getScreenCTM()
  if (!m) return null
  const masolat = svg.cloneNode(true) as SVGSVGElement
  masolat.setAttribute('viewBox', `${x} ${y} ${w} ${h}`)
  for (const e of [...masolat.children]) if (e.getAttribute('data-targy') !== resz && !e.matches('.r-alatet, .r-sraff')) e.remove()
  // finished, whatever was in motion on it (epul-futtat.ts)
  for (const e of masolat.querySelectorAll('[data-epul]')) e.remove()
  for (const e of masolat.querySelectorAll('[data-mozgo]')) e.removeAttribute('transform')
  const k = keret!.getBoundingClientRect()
  return { kep: masolat, hely: { x: m.a * x + m.e - k.left, y: m.d * y + m.f - k.top, w: m.a * w, h: m.d * h } }
}
function atadasKesz(resz: Resz) {
  atadasVege()
  const svg = document.querySelector<SVGSVGElement>('svg.rajz')
  const jelenet = szinen()
  const a = jelenet ? jelenet.atad(resz) : svg && rajzAtad(svg, resz)
  if (!a || !keret) return
  // as large as it will be there, scaled down to its place: the browser's picture of it is sharp at the end of its way
  const w = alloSzeles()
  atadas = document.createElement('div')
  atadas.className = 'atadas'
  atadas.setAttribute('aria-hidden', 'true')
  Object.assign(atadas.style, { width: `${w}px`, height: `${(w * a.hely.h) / a.hely.w}px`, transform: `translate(${a.hely.x}px, ${a.hely.y}px) scale(${a.hely.w / w})` })
  atadas.append(a.kep)
  keret.append(atadas)
  keret.dataset.atad = resz
}
function atadasVege() {
  atadas?.remove()
  atadas = null
  delete keret?.dataset.atad
  vilag?.atadVege()
}
if (keret) {
  addEventListener('pageswap', (e) => {
    const { viewTransition: vt, activation } = e as AtmenetEsemeny
    const resz = sorok.find((a) => a.href === activation?.entry?.url)?.dataset.resz as Resz | undefined
    utolso = resz ? { resz, repult: vilag?.repules()?.resz === resz } : null
    // (with the pause key on the object does not travel: the pages only change)
    if (!vt || !resz || szunetel()) return
    atadasKesz(resz)
    void vt.finished.then(atadasVege, atadasVege)
  })
  // The way back (the back/forward cache gives this page back as it was left): the still goes back onto the desk the way it came. After a flight the scene stands where the flight ended, under
  // the still's own place, and flies home from there; else the transition carries the still back to the object's place.
  let hazaIndul: () => void = () => undefined
  let visszajott = false
  addEventListener('pagehide', () => (visszajott = false))
  // (whichever of the two events of a return comes first: browsers and the specification do not agree on the order)
  const visszater = () => {
    if (visszajott) return
    visszajott = true
    atadasVege()
    if (vilag && szinen() && utolso?.repult) {
      // (it starts when the transition's pictures are up, so that the still fades over an object that has only just begun to move)
      vilag.haza(utolso.resz, 'onpagereveal' in window ? new Promise<void>((ok) => (hazaIndul = ok)) : undefined)
    } else {
      vilag?.visszaall(true)
      vilag?.jelol('')
    }
  }
  addEventListener('pageshow', (e) => {
    if (e.persisted) visszater()
  })
  addEventListener('pagereveal', (e) => {
    const vt = (e as AtmenetEsemeny).viewTransition
    const vege = () => {
      if (atadas) atadasVege()
      delete document.documentElement.dataset.haza
      // the row that still has the keyboard's focus lights its object again
      const sor = sorok.find((a) => a.matches(':focus-visible'))
      if (sor) vilag?.jelol(sor.dataset.resz as Resz)
    }
    // (a page that was left for a part and is shown again)
    if (utolso) visszater()
    if (!vt) {
      hazaIndul()
      return vege()
    }
    void vt.ready.then(hazaIndul, hazaIndul)
    if (!utolso) return
    if (!utolso.repult && !szunetel()) atadasKesz(utolso.resz)
    document.documentElement.dataset.haza = ''
    void vt.finished.then(vege, vege)
  })
}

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
  const nev = alloKep(a.dataset.resz!, document.documentElement.dataset.tema === 'sotet' ? '-sotet' : '')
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
for (const a of sorok) {
  let varo: ReturnType<typeof setTimeout> | undefined
  a.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') varo = setTimeout(() => elokeszit(a), NYUGVO_MS)
  })
  a.addEventListener('pointerleave', () => clearTimeout(varo))
  a.addEventListener('pointerdown', () => elokeszit(a))
  a.addEventListener('focus', () => a.matches(':focus-visible') && elokeszit(a))
  a.addEventListener('click', () => elokeszit(a))
}
/** The row of the part under the pointer lights at once, as the row itself does under the pointer (mozdulat-fooldal.css, 04): it says where the object leads. */
const sorFeny = (resz: string) => {
  for (const a of sorok) a.toggleAttribute('data-alatta', a.dataset.resz === resz)
}
/** A click on an object is a click on its row, with its modifiers: the row's handler decides between the flight and a plain link (the same rules for both). */
function katt(resz: string, e: MouseEvent) {
  sorok
    .find((a) => a.dataset.resz === resz)
    ?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: e.detail, button: e.button, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey }))
}
// The objects of the drawing and their numbered balloons open their part, as in the 3D scene (the rows are the links; this is a larger target for a finger or a mouse).
if (rajz) {
  // The objects' boxes on the drawing, whole, so the gaps between the plotter's arm and its sheet count too. Read now, as drawn: the plan and the page that are drawn later (epul-futtat.ts) lie in the
  // same groups and reach far beyond them.
  const dobozok = [...rajz.querySelectorAll<SVGGElement>('[data-targy]')].map((g) => ({ resz: g.getAttribute('data-targy')!, b: g.getBBox() }))
  /** The part at a point of the window; a balloon answers within a finger's 22 px. */
  const alatt = ({ clientX: x, clientY: y }: MouseEvent) => {
    for (const k of rajz.querySelectorAll('[data-ballon]')) {
      const b = k.querySelector('.r-ballon-kor')!.getBoundingClientRect()
      if (b.width && Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y) <= Math.max(22, b.width / 2)) return k.getAttribute('data-ballon')!
    }
    const m = rajz.getScreenCTM()
    if (!m) return ''
    const p = new DOMPoint(x, y).matrixTransform(m.inverse())
    return dobozok.find(({ b }) => p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height)?.resz ?? ''
  }
  rajz.addEventListener('click', (e) => {
    katt(alatt(e), e)
  })
  rajz.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
    const resz = alatt(e)
    rajz.style.cursor = resz ? 'pointer' : ''
    sorFeny(resz)
  })
  rajz.addEventListener('pointerleave', () => sorFeny(''))
}
addEventListener('pageshow', (e) => e.persisted && sorFeny(''))

/** The camera flight's length, ms: the same as REPULES_MS in src/vilag/index.ts (the scene is a module of its own, so nothing is imported from it). */
const REPULES_MS = 560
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
  /** The flight's navigation timer in ms (default REPULES_MS): a test on a slow runner holds the page long enough to look at the flight. */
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
  const elakadt = new Promise<null>((ok) => setTimeout(() => ok(null), 20000))
  // the pens the scene starts with (a theme change while it loads is caught once it is up, below)
  const inditoTollak = tollakOlvas()
  const indul = (async () => {
    const [modul, kepernyo] = await Promise.all([import(/* @vite-ignore */ vilagUrl) as Promise<typeof import('../../vilag/index')>, kepVaszon()])
    return modul.inditas({
      tarolo,
      modell: '/vilag/asztal.glb',
      kepek: MODELL_KEPEK,
      tollak: inditoTollak,
      ballonok: { weboldal: szam('weboldal'), mernoki: szam('mernoki') },
      hova: alloHely,
      kepernyo,
      megallt: hibaAll,
      // The signal stands while a leader line is shown (the line is drawn on a quiet sheet); the ambient life (sparkle, wake, dust, sway) goes on, and stops with reduced motion and the pause key.
      mozoghat: () => mozoghat.matches && lap?.dataset.szunet !== 'be' && !lap?.hasAttribute('data-vezeto'),
      elet: () => mozoghat.matches && lap?.dataset.szunet !== 'be',
      valaszt: katt,
      ballonMozdult: () => vezetoIgazit(),
      kabelKozep: (x, y) => kabelre([x, y]),
      alatta: sorFeny,
      sajatMero: !(window as Window & { __vilagProba?: Proba }).__vilagProba?.keziMero,
      szintValt: (szint) => {
        if (szint >= 3) {
          // the scene is lost or too slow even as a still: the SVG drawing takes over, the links work as before
          keret.classList.remove('van-3d')
          vilag = null
          kabelre()
          meretVegei()
          void indul.then((v) => v.leall()).catch(() => undefined)
          ;(window as unknown as { __vilag?: unknown }).__vilag = undefined
        }
      },
    })
  })()
  const v = await Promise.race([indul, elakadt])
  if (!v) {
    // Too late: the drawing stays, and a scene that still arrives is stopped at once.
    void indul.then((v) => v.leall()).catch(() => undefined)
    return rajzEpul()
  }
  // (the page's own handle: gone with the scene, `szintValt`)
  vilag = v
  keret.classList.add('van-3d')
  kabelMer()
  // a leader line shown while the scene arrives, or while the scene's box changes size, is aimed at the scene's balloon (this observer is younger than the scene's own, so it runs after it)
  // (at the resting view: the first call and the ones after a change of size, never under the sway)
  const meretre = () => {
    if (!vilag) return
    const el = tarolo.getBoundingClientRect().left
    meretVegei([el + vilag.nyugvoSzel[0], el + vilag.nyugvoSzel[1]])
  }
  meretre()
  new ResizeObserver(() => {
    vezetoIgazit()
    meretre()
  }).observe(tarolo)
  // the theme switch (the head snippet sends `jel-tema` after a change, src/site/jel-fej.ts): the scene takes the new pens in place. A change while the scene was still loading is
  // caught too: the pens are compared once now with the ones it started with.
  let utolsoTollak = JSON.stringify(inditoTollak)
  const temaValt = () => {
    const most = tollakOlvas()
    const kulcs = JSON.stringify(most)
    if (kulcs === utolsoTollak) return
    utolsoTollak = kulcs
    v.tollakFrissit(most)
  }
  addEventListener('jel-tema', temaValt)
  temaValt()
  for (const a of sorok) {
    const resz = a.dataset.resz as Resz
    // a mouse that rests on the row, or the keyboard's focus, also plays the object's work again (DESIGN.md section 3c, 13); a pointer passing over the list only lights the object
    let varo: ReturnType<typeof setTimeout> | undefined
    a.addEventListener('pointerenter', (e) => {
      v.jelol(resz)
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') varo = setTimeout(() => v.jatszd(resz), NYUGVO_MS)
    })
    a.addEventListener('pointerleave', () => {
      clearTimeout(varo)
      v.jelol('')
    })
    a.addEventListener('focus', () => {
      v.jelol(resz)
      if (a.matches(':focus-visible')) v.jatszd(resz)
    })
    a.addEventListener('blur', () => v.jelol(''))
  }
  // (after the hand-over's own listener: a page left for elsewhere, with whole objects)
  addEventListener('pageswap', () => atadas ?? v.befejez())
  ;(window as unknown as { __vilag?: unknown }).__vilag = v

  // ---- the camera flight (DESIGN.md section 4): a plain click on a row or an object flies the camera to the part, and the page navigates by its own timer when the flight ends (not by a
  // frame: a hidden tab or a slow machine still arrives). Plain links, with no flight: Enter or any keyboard activation (detail 0), Ctrl/Cmd/Shift/Alt or a middle click, reduced
  // motion, the pause key, and every tier from the still (2) up. Esc or a later click cancels (the second click of a double click does not: e.detail counts it); a return by the back button (bfcache) resets the scene.
  const NAVIGACIO_MS = (window as Window & { __vilagProba?: Proba }).__vilagProba?.repulesMs ?? REPULES_MS
  let ido: ReturnType<typeof setTimeout> | undefined
  let indult = 0
  const megszakit = () => {
    if (ido === undefined) return
    clearTimeout(ido)
    ido = undefined
    v.visszaall()
  }
  const repulhat = (e: MouseEvent) =>
    e.button === 0 && e.detail > 0 && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) && mozoghat.matches && !szunetel() && v.szint() < 2 && !!szinen()
  for (const a of sorok) {
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      if (ido !== undefined) {
        e.preventDefault()
        if (e.detail < 2) megszakit()
        return
      }
      if (!repulhat(e)) return
      e.preventDefault()
      v.repul(a.dataset.resz as Resz)
      indult = performance.now()
      ido = setTimeout(() => location.assign(a.href), NAVIGACIO_MS)
    })
  }
  keret.addEventListener('click', (e) => {
    // a second click anywhere on the stage while flying also cancels
    // (the click that started the flight bubbles here too: it is not the second one)
    if (ido !== undefined && e.detail < 2 && performance.now() - indult > 50 && !(e.target as Element | null)?.closest('a')) megszakit()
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
    vezeto.rajzol(a, celja(a, resz, k))
  }
  /** The leader's end, and for the plotter its way round: its balloon stands behind it as seen from the list, so the straight line ran over the cable and the machine. It goes on level with the
   *  tag, under the plotter and clear of the dimension line's words, and comes up to the balloon from the right; where the balloon stands over the machine (a small 3D scene), level with it. */
  const celja = (a: Element, resz: string, k: Element) => {
    const p = ballonPont(k)
    const cimke = a.querySelector('.cimke')?.getBoundingClientRect()
    if (resz !== 'mernoki' || !cimke) return p
    let felso = Infinity, also = -Infinity, jobb = -Infinity
    if (vilag && tarolo && keret?.classList.contains('van-3d')) {
      const el = tarolo.getBoundingClientRect(), d = vilag.reszDoboz('mernoki')
      ;[felso, also, jobb] = [el.top + d.y0, el.top + d.y1, el.left + d.x1]
    } else {
      // its lines only: the group's own box also counts the hidden part of the sheet's picture, far under the machine
      for (const g of document.querySelectorAll('.rajz [data-targy="mernoki"] :is(.r-kontur, .r-kijelzo)')) {
        const r = g.getBoundingClientRect()
        ;[felso, also, jobb] = [Math.min(felso, r.top), Math.max(also, r.bottom), Math.max(jobb, r.right)]
      }
    }
    const sor = cimke.top + cimke.height / 2
    let y = Math.max(sor, also + 14)
    const meret = document.querySelector('.rajz .r-meret')?.getBoundingClientRect()
    if (meret?.height && y > meret.top - 10 && y < meret.bottom + 10) y = meret.top - 12 >= also + 8 ? meret.top - 12 : meret.bottom + 12
    const x = Math.min(Math.max(p.x, jobb) + 64, lap.getBoundingClientRect().right - 20)
    const at = y === sor ? [{ x, y }] : [{ x: cimke.right + 48 + Math.abs(y - sor), y }, { x, y }]
    // straight up to the balloon only where that passes right of the machine
    if (p.x < jobb && y + ((p.y - y) * (x - jobb)) / (x - p.x) > felso) at.push({ x, y: p.y })
    return { ...p, at }
  }
  const ujra = () => {
    if (!aktiv) return
    const resz = aktiv.dataset.resz ?? ''
    const k = szeles.matches ? kor(resz) : null
    if (!k) return le()
    vezeto.frissit(celja(aktiv, resz, k))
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

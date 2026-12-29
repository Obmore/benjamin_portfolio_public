// The bolder home page's stage at work (src/site/asztal/sor.ts, Asztal.tsx `Sor`): the machine's temperature goes as a real Modbus RTU message over the cable, the pen draws it on the running paper, and
// the laptop's interface shows it. The visitor pulls the temperature and may send a damaged message: the check sum finds it, the pen lifts off the paper, and the interface says how old its value is.
// Standalone module (`?worker&url`). Moves only where motion is allowed, SZÜNET is off, the stage is in view and the tab is visible; else every touch of the visitor still works, in one step.
import { ELAVULT, fogad, gorbe, hex, hexSor, kezdet, lepes, olvas, uzenet, type Allapot } from './lanc-mag'
import { IV, KOZ, bordaDb, elsoPontok, ivUt, ivX, karTol, type IvPont } from './sor-mag'

const sor = document.querySelector<HTMLElement>('[data-sor]')
if (sor) indit(sor)

function indit(sor: HTMLElement) {
  const T = JSON.parse(sor.dataset.sor!) as Record<'jo' | 'hibas' | 'rendben' | 'riasztas' | 'nincsFriss' | 'friss' | 'regi', string>
  const $ = <E extends Element = HTMLElement>(s: string) => sor.querySelector<E>(s)!
  const lap = document.querySelector<HTMLElement>('[data-hatter]')!
  const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
  const tized = document.documentElement.lang === 'hu' ? ',' : '.'
  const szam = (v: number) => `${v.toFixed(1).replace('.', tized)} °C`
  const [csuszka, cel, bajtok, itelet, ront] = [$<HTMLInputElement>('input'), $('output'), $('[data-bajtok]'), $('.sor-itelet'), $<HTMLButtonElement>('[data-ront]')]
  const [kar, toll, racs, ivGorbe, csomag] = [$('[data-kar]'), $('[data-mozgo="toll"]'), $('[data-racs]'), $('.sor-gorbe'), $('.sor-csomag')]
  const bordak = [...sor.querySelectorAll('.sor-borda')]
  const kockak = [...csomag.children]
  const tengely = kar.getAttribute('data-kar')!.split(' ').map(Number) as [number, number]
  const le = Number(kar.getAttribute('data-le'))

  let { a, fok }: { a: Allapot; fok: number } = kezdet()
  let n = 0
  let papir = 0 // how far the paper has run, px
  let pontok: IvPont[] = elsoPontok(a.minta)
  let tollX = ivX(fok)
  let tollCel = tollX
  let tollFel = 0 // ms left with the pen up
  let huz = 0 // when the visitor last pulled the slider

  const motor = () => {
    const db = bordaDb(fok, bordak.length)
    bordak.forEach((b, i) => b.toggleAttribute('data-tele', i < db))
  }
  const felulet = () => {
    const m = a.minta.at(-1)!
    const elavult = m.regi >= ELAVULT
    $('[data-fok]').textContent = szam(m.fok)
    $('.sor-allapot').textContent = elavult ? T.nincsFriss : m.riaszt ? T.riasztas : T.rendben
    $('[data-kor]').textContent = m.regi ? T.regi.replace('{n}', String(m.regi)) : T.friss
    sor.toggleAttribute('data-riaszt', m.riaszt && !elavult)
    const g = gorbe(a.minta)
    for (const [s, d] of [['vonal', g.vonal], ['tartott', g.tartott], ['riaszt', g.riasztas]] as const) $(`.sor-kep-${s}`).setAttribute('d', d)
  }
  const iv = () => {
    kar.setAttribute('transform', karTol(tollX, tengely))
    toll.setAttribute('transform', `translate(0 ${tollFel > 0 ? 0 : le})`)
    racs.setAttribute('transform', `translate(0 ${papir % 70})`)
    ivGorbe.setAttribute('d', ivUt(pontok, papir))
  }
  const pont = () => {
    pontok.push({ x: tollX, t: papir, ...(tollFel > 0 ? { fel: true } : {}) })
    if (pontok.length > 900 || papir - pontok[0]!.t > IV.h) pontok = pontok.filter((p) => papir - p.t < IV.h - IV.py + 40)
  }

  /** A message under way: its bytes, whether it was damaged, and when it left. */
  let ut: { b: number[]; t0: number; ket: boolean } | null = null
  const irBajtok = (b: number[], jo: number[]) => {
    const i = b.findIndex((v, k) => v !== jo[k])
    if (i < 0) bajtok.textContent = hexSor(b)
    else {
      const jel = document.createElement('b')
      jel.textContent = hex(b[i]!)
      bajtok.replaceChildren(i ? `${hexSor(b.slice(0, i))} ` : '', jel, i < 6 ? ` ${hexSor(b.slice(i + 1))}` : '')
    }
    kockak.forEach((k, j) => k.toggleAttribute('data-hibas', j === i))
  }
  /** The message has reached the plotter: it is judged there, the pen goes to it or lifts. */
  const megjott = (b: number[]) => {
    const o = olvas(b)
    a = fogad(a, b, true, fok)
    itelet.textContent = o.egyezik ? T.jo : T.hibas
    sor.toggleAttribute('data-hibas', !o.egyezik)
    if (o.egyezik) tollCel = ivX(o.fok)
    else tollFel = 900
  }
  const el = () => mozoghat.matches && lap.dataset.szunet !== 'be'
  const kuld = (ronts = false) => {
    n += 1
    const jo = uzenet(fok)
    const b = [...jo]
    // the reading or the check sum: the bytes that say something here
    if (ronts) b[3 + Math.floor(Math.random() * 4)]! ^= 1 << Math.floor(Math.random() * 8)
    irBajtok(b, jo)
    motor()
    if (fut() && !(performance.now() - huz < 300)) {
      ut = { b, t0: performance.now(), ket: false }
      // no verdict on a damaged message before it is read
      if (ronts) itelet.textContent = ''
      return
    }
    // no motion, or the visitor is pulling: the whole way in one step
    ut = null
    megjott(b)
    if (!el()) {
      papir += KOZ * 2
      tollX = tollCel
      pont()
      tollFel = 0
      iv()
    }
    felulet()
  }

  // ---------- the motion ----------
  let latszik = false
  let kep = 0
  let elozo = 0
  let kovetkezo = 0
  const UT1 = 900, UT2 = 1000, UTEM = 2600
  const fut = () => el() && latszik && document.visibilityState === 'visible'
  const palya = (nev: string) => [...sor.querySelectorAll<SVGPathElement>(`[data-kabel="${nev}"]`)].find((p) => getComputedStyle(p).display !== 'none')!
  const csomagRajz = (t: number) => {
    const p = palya(ut!.ket ? 'ket' : 'egy')
    const h = p.getTotalLength()
    kockak.forEach((k, i) => {
      const s = t * (h + 90) - i * 14
      const q = p.getPointAtLength(Math.max(0, Math.min(h, s)))
      k.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`)
      k.setAttribute('visibility', s > 0 && s < h ? 'visible' : 'hidden')
    })
  }
  const kepkocka = (most: number) => {
    kep = 0
    if (!fut()) {
      csomag.setAttribute('visibility', 'hidden')
      if (ut) {
        if (!ut.ket) megjott(ut.b)
        ut = null
        felulet()
      }
      tollX = tollCel
      iv()
      return
    }
    const dt = Math.min(50, most - elozo)
    elozo = most
    const huzza = most - huz < 500
    papir += (dt / 1000) * (huzza ? 110 : 42)
    tollX += (tollCel - tollX) * (1 - Math.exp(-dt / (huzza ? 45 : 170)))
    if (tollFel > 0) tollFel -= dt
    pont()
    iv()
    if (ut) {
      const t = (most - ut.t0) / (ut.ket ? UT2 : UT1)
      if (t < 1) csomagRajz(t)
      else if (ut.ket) {
        ut = null
        felulet()
      } else {
        megjott(ut.b)
        ut = { ...ut, ket: true, t0: most }
      }
    }
    csomag.setAttribute('visibility', ut ? 'visible' : 'hidden')
    if (!ut && most > kovetkezo) {
      kovetkezo = most + UTEM
      fok = lepes(fok, Number(csuszka.value), n)
      kuld()
    }
    kep = requestAnimationFrame(kepkocka)
  }
  const inditas = () => {
    if (kep || !fut()) return
    elozo = performance.now()
    kep = requestAnimationFrame(kepkocka)
  }

  let utolso = 0
  csuszka.addEventListener('input', () => {
    const most = performance.now()
    huz = most
    fok = Number(csuszka.value)
    cel.textContent = `${csuszka.value} °C`
    motor()
    // while the visitor pulls, a message at most every 60 ms; the last place always arrives
    if (most - utolso > 60) {
      utolso = most
      kuld()
    }
    kovetkezo = most + 500
  })
  csuszka.addEventListener('change', () => kuld())
  ront.addEventListener('click', () => {
    huz = 0
    // the verdict stands long enough to be read
    kovetkezo = performance.now() + 2 * UTEM
    kuld(true)
    if (!el()) window.setTimeout(() => kuld(), 4000)
  })
  new IntersectionObserver((l) => {
    latszik = l.at(-1)!.isIntersecting
    inditas()
  }, { threshold: 0.2 }).observe($('.sor-rajz'))
  for (const [c, e] of [[document, 'visibilitychange'], [mozoghat, 'change']] as const) c.addEventListener(e, inditas)
  new MutationObserver(inditas).observe(lap, { attributes: true, attributeFilter: ['data-szunet'] })
  csuszka.value = String(Math.round(fok))
  sor.dataset.kesz = ''
}

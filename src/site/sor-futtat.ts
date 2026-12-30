// The home page's drawing at work (src/site/asztal/sor.ts, Asztal.tsx `Sor`): the machine's temperature goes as a real Modbus RTU message over the blue cable, the program in the unit checks it, and
// the laptop's interface shows it. The visitor pulls the temperature and may send a damaged message: the check sum finds it in the unit, nothing goes on, and the interface says how old its value is.
// Standalone module (`?worker&url`). Moves only where motion is allowed, SZÜNET is off, the stage is in view and the tab is visible; else every touch of the visitor still works, in one step.
import { ELAVULT, fogad, gorbe, hex, hexSor, kezdet, lepes, olvas, uzenet, type Allapot } from './lanc-mag'
import { bordaDb } from './sor-mag'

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
  const csomag = $('.sor-csomag')
  const bordak = [...sor.querySelectorAll('.sor-borda')]
  const kockak = [...csomag.children]

  let { a, fok }: { a: Allapot; fok: number } = kezdet()
  let n = 0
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
  /** The message has reached the unit: the program judges it there; a damaged one goes no further. */
  const megjott = (b: number[]) => {
    const o = olvas(b)
    a = fogad(a, b, true, fok)
    itelet.textContent = o.egyezik ? T.jo : T.hibas
    sor.toggleAttribute('data-hibas', !o.egyezik)
    return o.egyezik
  }
  let mer = true // the drawing's own switch
  const el = () => mozoghat.matches && mer && lap.dataset.szunet !== 'be'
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
    felulet()
  }

  // ---------- the motion ----------
  let latszik = false
  let kep = 0
  let kovetkezo = 0
  const UT1 = 900, UT2 = 1000, UTEM = 2600
  const fut = () => el() && latszik && document.visibilityState === 'visible'
  // the points of the cable that shows: measured once a message, not in every frame
  let kabel: { ut: object; h: number; q: DOMPoint[] } | null = null
  const csomagRajz = (t: number) => {
    if (kabel?.ut !== ut) {
      const p = [...sor.querySelectorAll<SVGPathElement>(`[data-kabel="${ut!.ket ? 'ket' : 'egy'}"]`)].find((p) => getComputedStyle(p).display !== 'none')!
      const h = p.getTotalLength()
      kabel = { ut: ut!, h, q: Array.from({ length: 97 }, (_, i) => p.getPointAtLength((h * i) / 96)) }
    }
    const { h, q } = kabel!
    kockak.forEach((k, i) => {
      const s = t * (h + 130) - i * 20
      const lathato = s > 0 && s < h
      if (lathato) {
        const u = (s / h) * 96
        const [a, b, r] = [q[Math.floor(u)]!, q[Math.floor(u) + 1]!, u % 1]
        k.setAttribute('transform', `translate(${(a.x + (b.x - a.x) * r).toFixed(1)} ${(a.y + (b.y - a.y) * r).toFixed(1)})`)
      }
      mutat(k, lathato)
    })
  }
  const elrejt = () => {
    mutat(csomag, false)
    // a byte that shows itself would show in a hidden group too
    for (const k of kockak) mutat(k, false)
  }
  const mutat = (e: Element, igen: boolean) => {
    const v = igen ? 'visible' : 'hidden'
    if (e.getAttribute('visibility') !== v) e.setAttribute('visibility', v)
  }
  const kepkocka = (most: number) => {
    kep = 0
    if (!fut()) {
      elrejt()
      if (ut) {
        if (!ut.ket) megjott(ut.b)
        ut = null
        felulet()
      }
      return
    }
    if (ut) {
      const t = (most - ut.t0) / (ut.ket ? UT2 : UT1)
      if (t < 1) csomagRajz(t)
      else if (ut.ket) {
        ut = null
        felulet()
      } else {
        // a damaged message stops here: nothing goes on to the laptop, which keeps its last good value
        ut = megjott(ut.b) ? { ...ut, ket: true, t0: most } : null
        if (!ut) felulet()
      }
    }
    if (ut) mutat(csomag, true)
    else elrejt()
    if (!ut && most > kovetkezo) {
      kovetkezo = most + UTEM
      fok = lepes(fok, Number(csuszka.value), n)
      kuld()
    }
    kep = requestAnimationFrame(kepkocka)
  }
  const inditas = () => {
    if (kep || !fut()) return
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
  // the switch beside the slider stops the drawing alone; it shows the page's pause key too, and switched on it lets that go
  const meres = $<HTMLButtonElement>('[data-meres]')
  const allit = () => {
    meres.ariaPressed = String(mer && lap.dataset.szunet !== 'be')
    inditas()
  }
  meres.addEventListener('click', () => {
    mer = meres.ariaPressed !== 'true'
    if (mer && lap.dataset.szunet === 'be') document.querySelector<HTMLButtonElement>('button[data-szunet]')!.click()
    allit()
  })
  new MutationObserver(allit).observe(lap, { attributes: true, attributeFilter: ['data-szunet'] })
  // on a phone the drawing and its slider stand over the doors, and the link to the chain under them (sor.css, `order`): the keyboard and a screen reader go the same way
  const telefon = matchMedia('(max-width: 599.98px)')
  const [ajtok, lanc] = [document.querySelector('.tetelek')!, $('.sor-lanc')]
  const kezelo = lanc.parentElement!
  const sorrend = () => {
    if (telefon.matches) {
      ajtok.before(sor)
      ajtok.after(lanc)
    } else {
      ajtok.after(sor)
      kezelo.append(lanc)
    }
  }
  telefon.addEventListener('change', sorrend)
  if (telefon.matches) sorrend()
  csuszka.value = String(Math.round(fok))
  sor.dataset.kesz = ''
}

// Runs the measurement chain of the engineering page (src/site/asztal/Lanc.tsx; the arithmetic is lanc-mag.ts). A standalone module loaded by the page's entry (`?worker&url`): no shared chunk, no new
// head tag. While it is on, one message goes from the motor to the interface every 1.2 s. It starts by itself only where motion is allowed and only while it is in view (WCAG 2.2.2: the "Mérés" switch stops
// it); with reduced motion it stands until the visitor starts it, and nothing glides. The slider and the holes answer at once in either state. Nothing is sent anywhere and nothing is stored.
import { ELAVULT, MAX, MIN, bit, bordak, fogad, gorbe, hex, kezdet, lepes, olvas, uzenet } from './lanc-mag'

const UTEM_MS = 1200
const UT_MS = 260

const lanc = document.querySelector<HTMLElement>('[data-lanc]')
if (lanc) inditas(lanc)

function inditas(lanc: HTMLElement): void {
  const egy = <T extends Element = HTMLElement>(s: string) => lanc.querySelector<T>(s)!
  const T = JSON.parse(lanc.dataset.szoveg!) as Record<'jo' | 'eldobva' | 'nincs' | 'hamis' | 'idegen' | 'rendben' | 'riasztas' | 'nincsFriss' | 'friss' | 'regi', string>
  const vesszo = document.documentElement.lang === 'hu'
  const szam = (n: number) => {
    const [egesz, tized] = Math.abs(n).toFixed(1).split('.') as [string, string]
    return `${n < 0 ? '−' : ''}${egesz.replace(/\B(?=(\d{3})+$)/g, vesszo ? '\u00a0' : ',')}${vesszo ? ',' : '.'}${tized} °C`
  }
  const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')

  const csuszka = egy<HTMLInputElement>('input[type="range"]')
  const lyukak = [...lanc.querySelectorAll<HTMLButtonElement>('.lanc-lyuk')]
  const kodok = [...lanc.querySelectorAll('.lanc-kodok code')]
  const borda = [...lanc.querySelectorAll('.lanc-bordak rect')]
  const kabelek = [...lanc.querySelectorAll<HTMLElement>('.lanc-kabel > b')]
  const itelet = egy('.lanc-itelet')
  const kijelzo = egy('.lanc-kijelzo')
  const hallhato = egy('.lanc-hallhato')
  const kapcsolo = (k: string) => egy<HTMLButtonElement>(`[data-kapcs="${k}"]`)
  const be = (k: string) => kapcsolo(k).ariaPressed === 'true'
  /** Writes the same words everywhere they stand (the value and the state are on the line that stays in view, too). */
  const ir = (s: string, szoveg: string) => {
    for (const e of lanc.querySelectorAll(s)) if (e.textContent !== szoveg) e.textContent = szoveg
  }

  const eleje = kezdet()
  let allapot = eleje.a
  let fok = eleje.fok
  /** What the machine sent, and the same message as it arrived (noise, or a hole the visitor has changed). */
  let kuldott = uzenet(fok)
  let erkezett = kuldott
  /** The state before the message on the tape: a switch or a second hole judges the same message again, it does not add a new one. */
  let elotte = { ...allapot, minta: allapot.minta.slice(0, -1) }
  /** Is the message on the tape one that the visitor has changed? The first changed hole makes a new message, so a good reading that was taken stays taken. */
  let szerkesztett = false
  let n = 0

  function rajzol(): void {
    borda.forEach((r, i) => r.toggleAttribute('data-tele', i < bordak(fok)))
    ir('[data-gep]', szam(fok))
    ir('[data-cel]', `${csuszka.value} °C`)
    csuszka.style.setProperty('--hol', `${((Number(csuszka.value) - MIN) / (MAX - MIN)) * 100}%`)
    for (const l of lyukak) {
      const [b, s] = [Number(l.dataset.b), Number(l.dataset.n)]
      l.ariaPressed = String(bit(erkezett[b]!, s))
      l.toggleAttribute('data-hibas', bit(erkezett[b]!, s) !== bit(kuldott[b]!, s))
    }
    kodok.forEach((k, i) => {
      k.textContent = hex(erkezett[i]!)
      k.toggleAttribute('data-hibas', erkezett[i] !== kuldott[i])
    })
    const o = olvas(erkezett)
    ir('[data-ertek]', `0x${hex(erkezett[3]!)}${hex(erkezett[4]!)} = ${o.nyers} → ${szam(o.fok)}`)
    ir('[data-szamolt]', o.szamolt.map(hex).join(' '))
    ir('[data-kapott]', o.kapott.map(hex).join(' '))
    const mi = !o.egyezik && be('ellenorzes') ? 'eldobva' : !o.valasz ? 'idegen' : be('ellenorzes') ? 'jo' : o.egyezik ? 'nincs' : 'hamis'
    itelet.dataset.itelet = mi
    ir('.lanc-itelet', T[mi])
    const most = allapot.minta.at(-1)!
    ir('[data-most]', szam(most.fok))
    kijelzo.toggleAttribute('data-riaszt', most.riaszt)
    const elavult = most.regi >= ELAVULT
    lanc.toggleAttribute('data-elavult', elavult)
    ir('.lanc-allapot', elavult ? T.nincsFriss : most.riaszt ? T.riasztas : T.rendben)
    ir('[data-kor]', most.regi > 0 ? T.regi.replace('{n}', String(most.regi)) : T.friss)
    const g = gorbe(allapot.minta)
    egy('.lanc-gorbe').setAttribute('d', g.vonal)
    egy('.lanc-tartott').setAttribute('d', g.tartott)
    egy('.lanc-riasztas').setAttribute('d', g.riasztas)
    egy('.lanc-eldobott').setAttribute('d', g.eldobott)
    ;[allapot.uzenet, allapot.eldobva, allapot.hamis].forEach((v, i) => ir(`[data-szamlalo="${i}"]`, String(v)))
  }

  /** A change of the alarm is said once; the running numbers are not read out. */
  function atvesz(): void {
    const volt = allapot.minta.at(-1)!
    allapot = fogad(elotte, erkezett, be('ellenorzes'), kuldott[3]! * 25.6 + kuldott[4]! / 10)
    const most = allapot.minta.at(-1)!
    if (most.regi === ELAVULT && volt.regi < ELAVULT) hallhato.textContent = T.nincsFriss
    else if (most.riaszt !== volt.riaszt) hallhato.textContent = `${most.riaszt ? T.riasztas : T.rendben}: ${szam(most.fok)}`
  }

  function kuld(): void {
    n += 1
    szerkesztett = false
    elotte = allapot
    kuldott = uzenet(fok)
    erkezett = [...kuldott]
    if (be('zavar') && Math.random() < 0.55)
      for (let i = 1 + Math.floor(Math.random() * 3); i > 0; i--) erkezett[Math.floor(Math.random() * 7)]! ^= 1 << Math.floor(Math.random() * 8)
    atvesz()
    rajzol()
  }

  /** The message on the cable: from the machine to the tape, then on to the interface, unless it was dropped on the way. */
  function halad(): void {
    if (!mozoghat.matches) return
    const fut = (b: HTMLElement | undefined, keses: number) =>
      b?.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(100%)', opacity: 1 }], { duration: UT_MS, delay: keses, easing: 'linear' })
    fut(kabelek[0], 0)
    if (itelet.dataset.itelet !== 'eldobva' && itelet.dataset.itelet !== 'idegen') fut(kabelek[1], UT_MS)
  }

  let idozito = 0
  let latszik = false
  const jar = () => be('meres') && latszik && document.visibilityState === 'visible'
  function utem(): void {
    clearInterval(idozito)
    idozito = 0
    if (jar())
      idozito = window.setInterval(() => {
        fok = lepes(fok, Number(csuszka.value), n)
        kuld()
        halad()
      }, UTEM_MS)
  }

  /** Until the visitor touches the switch it follows the setting: on where motion is allowed. */
  let nyult = false
  const alap = () => {
    if (!nyult) kapcsolo('meres').ariaPressed = String(mozoghat.matches)
    utem()
  }

  lanc.addEventListener('click', (e) => {
    const cel = e.target as Element
    const k = cel.closest<HTMLButtonElement>('[data-kapcs]')
    if (k) {
      nyult = true
      k.ariaPressed = String(k.ariaPressed !== 'true')
      if (k.dataset.kapcs === 'meres') utem()
      else {
        if (k.dataset.kapcs === 'zavar') {
          // noise needs messages: switching it on starts the measuring, and the next message comes at once
          if (be('zavar')) {
            kapcsolo('meres').ariaPressed = 'true'
            utem()
          }
          kuld()
        }
        // the check decides about the message that is on the tape, too
        else atvesz()
        rajzol()
      }
      return
    }
    const l = cel.closest<HTMLButtonElement>('.lanc-lyuk')
    if (!l) return
    // the measuring stands while the visitor looks at what the changed hole did
    nyult = true
    kapcsolo('meres').ariaPressed = 'false'
    utem()
    if (!szerkesztett) {
      szerkesztett = true
      elotte = allapot
    }
    erkezett = [...erkezett]
    erkezett[Number(l.dataset.b)]! ^= 1 << Number(l.dataset.n)
    fokusz(l)
    atvesz()
    rajzol()
    hallhato.textContent = `${itelet.textContent} ${szam(allapot.minta.at(-1)!.fok)}`
  })

  csuszka.addEventListener('input', () => {
    if (!jar()) {
      fok = Number(csuszka.value)
      kuld()
    }
    rajzol()
  })

  // One Tab stop for the 56 holes; the arrows walk on the tape.
  function fokusz(l: HTMLButtonElement): void {
    for (const x of lyukak) x.tabIndex = x === l ? 0 : -1
  }
  egy('.lanc-lyukak').addEventListener('keydown', (e) => {
    const i = lyukak.indexOf(e.target as HTMLButtonElement)
    const lep = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[(e as KeyboardEvent).key]
    const cel = lep === undefined || i < 0 || (Math.abs(lep) === 1 && Math.floor((i + lep) / 7) !== Math.floor(i / 7)) ? undefined : lyukak[i + lep]
    if (lep !== undefined) e.preventDefault()
    if (!cel) return
    fokusz(cel)
    cel.focus()
  })

  new IntersectionObserver((e) => {
    latszik = e.at(-1)!.isIntersecting
    utem()
  }, { threshold: 0.25 }).observe(egy('.lanc-lap'))
  document.addEventListener('visibilitychange', utem)
  mozoghat.addEventListener('change', alap)
  // a browser that kept the slider's place over a reload
  csuszka.value = String(Math.round(fok))
  lanc.dataset.kesz = ''
  rajzol()
  alap()
}

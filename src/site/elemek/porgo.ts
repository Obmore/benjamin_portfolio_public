// The meter-drum roll of a price (owner pick 2026-12-07 "Mind a 12, az A3 nélkül", idea A1, his own example: "az összeg pörög egyet"). Every amount the site prints from src/data/pricing.ts
// stands in an element of its own with `data-porog` (the amount alone, without its suffix or the VAT word). When it comes into view, or when the world's label or accordion row that holds it
// arrives (mikro-futtat.ts says when), each digit turns once like a drum of an electricity meter: every drum starts at 0, makes a full round and stops on its own digit; the rightmost drum
// starts first and each one to its left 40 ms later, 300 ms each (elemek/mikro.css holds the motion).
// The text itself never changes: for the roll each digit is wrapped in a span of its own (textContent and innerText stay the same, the digit is only painted transparent), the drum is that
// span's ::before, whose content has an empty alternative text so assistive technology reads the amount once, and the original text node comes back as soon as the drums stop.
// Motion only: under reduced motion, in an engine without the alternative text of `content` (it would read the drum's digits aloud) or while the roll is already running, nothing happens.

/** The delay between two neighbouring drums and the time one drum turns (elemek/mikro.css uses the same numbers). */
const LEPES_MS = 40
const HOSSZ_MS = 300
const SZAMJEGY = /^\d$/

const fut = new WeakSet<HTMLElement>()

/** True where the drums may turn: motion is allowed and `content` takes an alternative text. */
export function porgesSzabad(): boolean {
  try {
    return matchMedia('(prefers-reduced-motion: no-preference)').matches && CSS.supports('content', '"0" / ""')
  } catch {
    return false
  }
}

/** The drum's strip for digit `d`: 0 to 9, then 0 to d again (10 + d steps), one per line. */
function szalag(d: number): string {
  const sorok: string[] = []
  for (let i = 0; i <= 10 + d; i++) sorok.push(String(i % 10))
  return sorok.join('\n')
}

/** Turns the drums of one amount once. An amount that is not drawn (a shut row, a hidden part) or that holds anything but its one text node is left alone. */
export function porget(el: HTMLElement): void {
  if (fut.has(el) || !porgesSzabad()) return
  const eredeti = el.firstChild
  if (el.childNodes.length !== 1 || !(eredeti instanceof Text) || el.getClientRects().length === 0) return
  const szoveg = eredeti.data
  const dobok: HTMLSpanElement[] = []
  const resz = document.createDocumentFragment()
  let koztes = ''
  for (const betu of szoveg) {
    if (!SZAMJEGY.test(betu)) {
      koztes += betu
      continue
    }
    if (koztes) resz.append(koztes)
    koztes = ''
    const d = Number(betu)
    const dob = document.createElement('span')
    dob.className = 'porgo-dob'
    dob.textContent = betu
    dob.dataset.szalag = szalag(d)
    dob.style.setProperty('--k', String(10 + d))
    dobok.push(dob)
    resz.append(dob)
  }
  if (koztes) resz.append(koztes)
  if (dobok.length === 0) return
  fut.add(el)
  // the rightmost drum first, each one to its left a step later
  dobok.forEach((dob, i) => dob.style.setProperty('--d', String(dobok.length - 1 - i)))
  const jel = el.dataset.porog ?? ''
  el.dataset.porog = 'fut'
  el.replaceChildren(resz)
  // the drum's line is the digit's own line box (an inline-block of one line is as tall as its line): its strip moves one such line per step
  el.style.setProperty('--porgo-sor', `${dobok[0].getBoundingClientRect().height}px`)

  const ac = new AbortController()
  let hatra = dobok.length
  let idozito = 0
  const vege = (): void => {
    if (ac.signal.aborted) return
    ac.abort()
    clearTimeout(idozito)
    el.replaceChildren(eredeti)
    el.style.removeProperty('--porgo-sor')
    el.dataset.porog = jel
    fut.delete(el)
  }
  // a drum that does not turn (a hidden tab, the label gone) is put back by the clock
  idozito = window.setTimeout(vege, (dobok.length - 1) * LEPES_MS + HOSSZ_MS + 400)
  el.addEventListener(
    'animationend',
    (e) => {
      if (e.animationName === 'porgo-dob' && --hatra === 0) vege()
    },
    { signal: ac.signal },
  )
}

/** Turns every amount inside `gyoker` that is drawn. */
export function porgetMind(gyoker: ParentNode): void {
  for (const el of gyoker.querySelectorAll<HTMLElement>('[data-porog]')) porget(el)
}

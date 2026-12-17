// The small one-shot motions of the sheets (the owner's pick of 2026-12-16, "Mind a 10"; DESIGN.md section 3c; the look is src/site/asztal/mozdulat*.css). One standalone module (loaded by the
// home page's entry and by each part page's entry as `?worker&url`, like the analytics): no shared chunk, no new head tag, no dependency. Each feature starts only where its page has the element.
// Everything here is motion only: the page is complete without it, nothing it does changes a word, and under reduced motion or Save-Data the script does nothing at all.
//
// 1. The meter-drum roll (01 a price, 03 the sheet number in the title block): each digit of a `data-porog` element turns once like a drum of an electricity meter (every drum starts at 0,
//    makes a full round and stops on its own digit; the rightmost drum first, each one to its left 40 ms later, 300 ms each) when the element comes into view. For the roll each digit is wrapped in
//    a span of its own (textContent and innerText stay the same, the digit is only painted transparent, the drum is that span's ::before, whose alternative text is empty so assistive technology
//    reads the amount once); the original text node comes back as soon as the drums stop. (The owner's own idea of 2026-12-07, "az összeg pörög egyet"; the first version of this engine was
//    src/site/elemek/porgo.ts of the old world.)
// 2. The pen lines (02): the top rule of an offer or a work row and the ring of a section's balloon are drawn once, left to right, when they first come into view (the rows below the fold).
//    The script marks a row that waits (`data-mz="var"`) and then lets it draw (`data-mz="fut"`); the CSS paints the rest and the mark is taken off when the line is done.
// 3. The frame's zone marks (05): from 1100 px, with a mouse, the zone number above the sheet's frame and the zone letter beside it that the pointer is in turn gold and show a small tick.

const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
const kapcsolat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
// the home page's pause key (the title block's switch) sets `data-szunet="be"` on the page: while it is pressed nothing here starts, and a running drum ends at once (a part page has no such key)
const lap = document.querySelector<HTMLElement>('.muhely')
const szunetben = () => lap?.dataset.szunet === 'be'
const engedett = () => mozoghat.matches && !kapcsolat?.saveData && !szunetben()

// ---------- 1. the meter-drum roll ----------
const DOB_LEPES_MS = 40
const DOB_MS = 300
const SZAMJEGY = /^\d$/
const futo = new WeakSet<HTMLElement>()

/** The drum's strip for digit `d`: 0 to 9, then 0 to d again (10 + d steps), one per line. */
function szalag(d: number): string {
  const sorok: string[] = []
  for (let i = 0; i <= 10 + d; i++) sorok.push(String(i % 10))
  return sorok.join('\n')
}

/** Turns the drums of one amount once. An element that is not drawn, or that holds anything but its one text node, is left alone. */
function porget(el: HTMLElement): void {
  if (futo.has(el) || !engedett() || !CSS.supports('content', '"0" / ""')) return
  const eredeti = el.firstChild
  if (el.childNodes.length !== 1 || !(eredeti instanceof Text) || el.getClientRects().length === 0) return
  const dobok: HTMLSpanElement[] = []
  const resz = document.createDocumentFragment()
  let koztes = ''
  for (const betu of eredeti.data) {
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
    dob.style.setProperty('--dob-lepes', String(10 + d))
    dobok.push(dob)
    resz.append(dob)
  }
  if (koztes) resz.append(koztes)
  if (dobok.length === 0) return
  futo.add(el)
  // the rightmost drum first, each one to its left a step later
  dobok.forEach((dob, i) => dob.style.setProperty('--d', String(dobok.length - 1 - i)))
  el.dataset.mz = 'fut'
  el.replaceChildren(resz)
  // the drum's line is the digit's own line box (an inline-block of one line is as tall as its line): its strip moves one such line per step
  el.style.setProperty('--porgo-sor', `${dobok[0]!.getBoundingClientRect().height}px`)

  const ac = new AbortController()
  let hatra = dobok.length
  let idozito = 0
  const vege = (): void => {
    if (ac.signal.aborted) return
    ac.abort()
    clearTimeout(idozito)
    el.replaceChildren(eredeti)
    el.style.removeProperty('--porgo-sor')
    delete el.dataset.mz
    futo.delete(el)
  }
  // the pause key stops a roll in progress: the amount is put back at once
  if (lap) {
    const figyel = new MutationObserver(() => szunetben() && vege())
    figyel.observe(lap, { attributes: true, attributeFilter: ['data-szunet'] })
    ac.signal.addEventListener('abort', () => figyel.disconnect())
  }
  // a drum that does not turn (a hidden tab) is put back by the clock
  idozito = window.setTimeout(vege, (dobok.length - 1) * DOB_LEPES_MS + DOB_MS + 400)
  el.addEventListener(
    'animationend',
    (e) => {
      if (e.animationName === 'mz-dob' && --hatra === 0) vege()
    },
    { signal: ac.signal },
  )
}

const porgok = [...document.querySelectorAll<HTMLElement>('[data-porog]')]
if (porgok.length > 0 && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (bejegyzesek) => {
      for (const b of bejegyzesek) {
        if (!b.isIntersecting) continue
        io.unobserve(b.target)
        const el = b.target as HTMLElement
        // `data-porog-kesl`: the wait in ms after it comes into view (the sheet number waits for the sheet to be drawn)
        setTimeout(() => porget(el), Number(el.dataset.porogKesl ?? 0))
      }
    },
    { threshold: 0.99 },
  )
  for (const el of porgok) io.observe(el)
}

// ---------- 2. the pen lines ----------
if (engedett() && 'IntersectionObserver' in window) {
  const sorok = [...document.querySelectorAll<HTMLElement>('.aj, .munka, .reszlet-cim')]
  const io = new IntersectionObserver(
    (bejegyzesek) => {
      for (const b of bejegyzesek) {
        if (!b.isIntersecting) continue
        io.unobserve(b.target)
        const el = b.target as HTMLElement
        el.dataset.mz = 'fut'
        // the line is done in 400 ms: the mark goes, and the row is exactly what it was (its own border, its own ring)
        setTimeout(() => delete el.dataset.mz, 700)
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  for (const el of sorok) {
    // a row already on the screen is drawn as it is (a flash of nothing at the first paint would be worse than no effect); the rows below the fold wait
    if (el.getBoundingClientRect().top < innerHeight) continue
    el.dataset.mz = 'var'
    io.observe(el)
  }
}

// ---------- 3. the frame's zone marks ----------
const keret = document.querySelector<HTMLElement>('.lapkeret')
if (keret) {
  const szeles = matchMedia('(min-width: 1100px)')
  const oszlopok = [...keret.querySelectorAll<HTMLElement>('.lapkeret-f span')]
  const sorok = [...keret.querySelectorAll<HTMLElement>('.lapkeret-b span')]
  let oszlop = -1
  let sor = -1
  const allit = (o: number, s: number) => {
    if (o !== oszlop) {
      oszlopok[oszlop]?.classList.remove('mz-jel')
      oszlopok[o]?.classList.add('mz-jel')
      oszlop = o
    }
    if (s !== sor) {
      sorok[sor]?.classList.remove('mz-jel')
      sorok[s]?.classList.add('mz-jel')
      sor = s
    }
  }
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !szeles.matches || !engedett()) return allit(-1, -1)
      const r = keret.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return allit(-1, -1)
      allit(
        Math.min(oszlopok.length - 1, Math.floor(((e.clientX - r.left) / r.width) * oszlopok.length)),
        Math.min(sorok.length - 1, Math.floor(((e.clientY - r.top) / r.height) * sorok.length)),
      )
    },
    { passive: true },
  )
  document.documentElement.addEventListener('pointerleave', () => allit(-1, -1))
}

// ---------- 4. hidden: a point marked on the graticule ----------
// (the owner's ask of 2026-12-17, "rejts el apró animációkat, háttérben is"): a click on the bare paper (not on a link, a control, the drawing or a word) marks the nearest crossing of the
// background graticule as a draftsman marks a point: a small cross and a ring drawn in 200 ms in the focus colour, gone 1.2 s later. Nothing else changes; under reduced motion, Save-Data or
// the pause key it does nothing.
const mezo = document.querySelector<HTMLElement>('.muhely')
if (mezo) {
  const NS = 'http://www.w3.org/2000/svg'
  const szoveg = (x: number, y: number): boolean => {
    const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null }
    let csomo: Node | null = null
    let hely = 0
    const p = d.caretPositionFromPoint?.(x, y)
    if (p) { csomo = p.offsetNode; hely = p.offset } else { const r = d.caretRangeFromPoint?.(x, y); if (r) { csomo = r.startContainer; hely = r.startOffset } }
    if (!(csomo instanceof Text) || !csomo.data.trim()) return false
    const r = document.createRange()
    r.setStart(csomo, Math.max(0, hely - 1))
    r.setEnd(csomo, Math.min(csomo.length, hely + 1))
    return [...r.getClientRects()].some((k) => x >= k.left - 4 && x <= k.right + 4 && y >= k.top - 2 && y <= k.bottom + 2)
  }
  addEventListener('click', (e) => {
    if (!engedett() || e.button !== 0 || getSelection()?.toString()) return
    const cel = e.target as Element | null
    if (!cel?.closest || cel.closest('a, button, input, select, textarea, label, summary, details, [role], .rajz-keret, .lapkeret, canvas, svg, img, video')) return
    if (szoveg(e.clientX, e.clientY)) return
    const lapR = mezo.getBoundingClientRect()
    const elo = getComputedStyle(mezo, '::before')
    const meret = parseFloat(elo.backgroundSize) || 96
    const beljebb = parseFloat(elo.left) || 0
    const kozepre = elo.backgroundPosition.startsWith('50%')
    const x0 = lapR.left + beljebb + (kozepre ? (lapR.width - 2 * beljebb - meret) / 2 : 0)
    const y0 = lapR.top + (parseFloat(elo.top) || 0)
    const x = x0 + Math.round((e.clientX - x0) / meret) * meret
    const y = y0 + Math.round((e.clientY - y0) / meret) * meret
    const jel = document.createElementNS(NS, 'svg')
    jel.setAttribute('class', 'mz-pont')
    jel.setAttribute('aria-hidden', 'true')
    jel.setAttribute('viewBox', '-14 -14 28 28')
    jel.style.left = `${x + scrollX - 14}px`
    jel.style.top = `${y + scrollY - 14}px`
    jel.innerHTML = '<path d="M-12 0H12M0-12V12" pathLength="1"/><circle r="5" pathLength="1"/>'
    document.body.append(jel)
    jel.addEventListener('animationend', (a) => { if (a.animationName === 'mz-pont-el') jel.remove() })
  })
}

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
// Below them the hidden ones of 2026-12-17 (4 to 7), and the owner's pick of 2026-12-21: 8 the new theme's paper spreads from the switch (11), 9 a work's picture is developed from a blueprint (12).
// And the two of 2026-12-22 that need a script: 10 the part page's still at work (14), 11 the contents table is filled in (16); 15, the reading line, is CSS alone.

import { ADAT_UT, GORBE_TOL, MUTATO_UT, type UtPont } from './asztal/jaras-adat'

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
  // hidden (2026-12-17): a keyboard focus on a parts row marks the zone where its object stands (its anchor dot on the 3D scene's overlay, or on the drawing), so the marks are not for the mouse only
  const zonaPont = (x: number, y: number) => {
    const r = keret.getBoundingClientRect()
    if (!szeles.matches || !engedett() || x < r.left || x > r.right || y < r.top || y > r.bottom) return allit(-1, -1)
    allit(Math.min(oszlopok.length - 1, Math.floor(((x - r.left) / r.width) * oszlopok.length)), Math.min(sorok.length - 1, Math.floor(((y - r.top) / r.height) * sorok.length)))
  }
  document.addEventListener('focusin', (e) => {
    const sor = (e.target as Element).closest?.<HTMLElement>('.ajto a[data-resz]')
    if (!sor || !(e.target as Element).matches(':focus-visible')) return
    const resz = sor.dataset.resz
    const pont = document.querySelector(`.van-3d .jelenet3d-ballonok .r-ballon-${resz} .r-mutato-pont`) ?? document.querySelector(`.rajz [data-ballon="${resz}"] .r-mutato-pont`)
    const b = pont?.getBoundingClientRect()
    if (b && b.width > 0) zonaPont(b.left + b.width / 2, b.top + b.height / 2)
  })
  document.addEventListener('focusout', (e) => { if ((e.target as Element).closest?.('.ajto a[data-resz]')) allit(-1, -1) })
}

// ---------- 4. hidden: a point marked on the graticule ----------
// (the owner's ask of 2026-12-17, "rejts el apró animációkat, háttérben is"): a click on the bare paper (not on a link, a control, the drawing, the title block or a word) marks the nearest crossing of the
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
    if (!cel?.closest || cel.closest('a, button, input, select, textarea, label, summary, details, [role], .rajz-keret, .lapkeret, .ml, canvas, svg, img, video')) return
    if (szoveg(e.clientX, e.clientY)) return
    const lapR = mezo.getBoundingClientRect()
    const elo = getComputedStyle(mezo, '::before')
    const meret = parseFloat(elo.backgroundSize) || 96
    // the graticule's own box (the sheet's ::before, inset from 1100 px) and its first crossing
    const bal = lapR.left + (parseFloat(elo.left) || 0)
    const jobb = lapR.right - (parseFloat(elo.right) || 0)
    const fent = lapR.top + (parseFloat(elo.top) || 0)
    const lent = lapR.bottom - (parseFloat(elo.bottom) || 0)
    const kozepre = elo.backgroundPosition.startsWith('50%')
    const x0 = bal + (kozepre ? (jobb - bal - meret) / 2 : 0)
    // the nearest crossing that is drawn inside the graticule's box and leaves the 28 px mark inside the sheet (so it never makes the page wider or taller); none such: no mark
    const racsra = (v: number, v0: number, a: number, b: number) => {
      let r = v0 + Math.round((v - v0) / meret) * meret
      if (r - 14 < a) r += meret
      if (r + 14 > b) r -= meret
      return r - 14 >= a && r + 14 <= b ? r : NaN
    }
    const x = racsra(e.clientX, x0, Math.max(bal, lapR.left + 14) - 14, Math.min(jobb, lapR.right - 14) + 14)
    const y = racsra(e.clientY, fent, Math.max(fent, lapR.top + 14) - 14, Math.min(lent, lapR.bottom - 14) + 14)
    if (Number.isNaN(x) || Number.isNaN(y)) return
    const jel = document.createElementNS(NS, 'svg')
    jel.setAttribute('class', 'mz-pont')
    jel.setAttribute('aria-hidden', 'true')
    jel.setAttribute('viewBox', '-14 -14 28 28')
    // inside the sheet (it is the containing block), so the pause key's rule reaches it
    jel.style.left = `${x - lapR.left - 14}px`
    jel.style.top = `${y - lapR.top - 14}px`
    jel.innerHTML = '<path d="M-12 0H12M0-12V12" pathLength="1"/><circle r="5" pathLength="1"/>'
    mezo.append(jel)
    jel.addEventListener('animationend', (a) => { if (a.animationName === 'mz-pont-el') jel.remove() })
    // a pause or reduced motion switched on hides it (display: none cancels the motion): it goes, rather than play again on the release
    jel.addEventListener('animationcancel', () => jel.remove())
  })
  // (a mark hidden before its first frame was drawn has no motion to cancel: the pause takes every mark off itself)
  new MutationObserver(() => {
    if (szunetben()) for (const j of mezo.querySelectorAll('.mz-pont')) j.remove()
  }).observe(mezo, { attributes: true, attributeFilter: ['data-szunet'] })
}

// ---------- 5. hidden: the dimension line stretches again ----------
// (2026-12-17) A mouse over the home sheet's dimension line ("A jeltől a böngészőig") stretches it once more from its caption, as when the sheet was put together (03). The value flips
// between "a" and "b" on each visit, so the CSS starts the motion again by its name; nothing is taken off, so leaving it is quiet.
const meretVonal = document.querySelector<SVGGElement>('.r-meret')
if (meretVonal) {
  let bent = false
  const kezdes = performance.now()
  addEventListener(
    'pointermove',
    (e) => {
      const r = meretVonal.getBoundingClientRect()
      const most = r.width > 0 && e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8
      if (most && !bent && engedett() && performance.now() - kezdes > 2500) meretVonal.dataset.mzUjra = meretVonal.dataset.mzUjra === 'a' ? 'b' : 'a'
      bent = most
    },
    { passive: true },
  )
}

// ---------- 6. hidden: a construction line on the idle home sheet ----------
// (2026-12-17; only on the home page since 2026-12-22, the owner's yes: on the other pages it crossed the text while someone read) After 40 s with no input, once a page, from 1100 px (where the sheet has its frame): a faint dash-dot construction line is drawn across the sheet on a graticule row near
// the middle of the window, behind the text, holds for a moment and fades (600 + 1600 + 600 ms). It leaves nothing behind.
if (mezo?.dataset.hatter === 'fooldal' && engedett()) {
  const szeles = matchMedia('(min-width: 1100px)')
  let utolso = performance.now()
  let volt = false
  const be = () => { utolso = performance.now() }
  for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'] as const) addEventListener(n, be, { passive: true })
  const ora = setInterval(() => {
    if (volt) return clearInterval(ora)
    if (document.hidden || performance.now() - utolso < 40000 || !szeles.matches || !engedett()) return
    volt = true
    const lapR = mezo.getBoundingClientRect()
    const elo = getComputedStyle(mezo, '::before')
    const meret = parseFloat(elo.backgroundSize) || 96
    const fent = parseFloat(elo.top) || 0
    const y = Math.round((innerHeight * 0.55 - lapR.top - fent) / meret) * meret + fent
    const vonal = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    vonal.setAttribute('class', 'mz-szerk')
    vonal.setAttribute('aria-hidden', 'true')
    vonal.style.top = `${y - 1}px`
    vonal.innerHTML = '<line x1="0" y1="1" x2="100%" y2="1"/>'
    mezo.append(vonal)
    vonal.addEventListener('animationend', (a) => { if (a.animationName === 'mz-szerk-el') vonal.remove() })
    vonal.addEventListener('animationcancel', () => vonal.remove())
  }, 2000)
}

// ---------- 7. hidden: the title block's register marks ----------
// (2026-12-17) On a part page, the first time the title block is wholly in view (the end of the sheet), its four corner marks are drawn once and fade (the CSS: .ml[data-mz="sarok"]).
const cimmezo = document.querySelector<HTMLElement>('.resz .ml')
if (cimmezo && engedett() && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (bejegyzesek) => {
      if (!bejegyzesek.some((b) => b.isIntersecting) || !engedett()) return
      io.disconnect()
      cimmezo.dataset.mz = 'sarok'
      setTimeout(() => delete cimmezo.dataset.mz, 2200)
    },
    { threshold: 0.98 },
  )
  // a title block already on the screen at the start (a short page) is left alone: the marks are for reaching the end
  if (cimmezo.getBoundingClientRect().top > innerHeight) io.observe(cimmezo)
}

// ---------- 8. the theme's new paper spreads from the switch (11) ----------
// (the owner's pick of 2026-12-21) The head snippet owns the switch (src/site/jel-fej.ts): it flips the theme on the click, at once. Where the browser has same-document view transitions and
// motion is allowed, that click is taken here first and sent again from inside a transition, so the page changes as it always did, and the new picture opens in a circle from the switch
// (mozdulat.css). A page without this script (a legal page), a browser without transitions, reduced motion, the pause key: the plain, immediate change.
type Atmenet = { finished: Promise<unknown>; ready: Promise<unknown>; skipTransition: () => void }
const atmenetes = document as Document & { startViewTransition?: (f: () => void) => Atmenet }
if (atmenetes.startViewTransition) {
  const gyoker = document.documentElement
  let tovabb = false
  /** The transition that runs, if any. */
  let futoAtmenet: Atmenet | null = null
  /** The presses whose change has not run yet (the browser takes the old picture first, a frame or two). */
  const varo = new Set<() => void>()
  // a visitor who presses the switch and leaves the page within that frame keeps the pick: the change (and its storing) runs on the way out
  addEventListener('pagehide', () => { for (const f of [...varo]) f() })
  // While a transition runs the browser gives every press to <html>, whatever lies under the pointer (no pointer-events rule changes that): a link pressed during the circle would do nothing.
  // So a press ends the circle at once, and its click goes on to the element under the pointer, if the press began on the same link or button (as with any click). The press does not take the
  // focus off the switch either.
  let nyomas: { x: number; y: number; vege: Promise<unknown> } | null = null
  addEventListener(
    'mousedown',
    (e) => {
      nyomas = null
      if (!futoAtmenet || e.target !== gyoker) return
      e.preventDefault()
      nyomas = { x: e.clientX, y: e.clientY, vege: futoAtmenet.finished }
      futoAtmenet.skipTransition()
    },
    { capture: true },
  )
  addEventListener(
    'click',
    (e) => {
      const ny = nyomas
      nyomas = null
      // (a click sent by a script has no press before it, and its target is what the script chose)
      if (!ny || e.target !== gyoker) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const { clientX, clientY, button, detail, ctrlKey, metaKey, shiftKey, altKey } = e
      const alatta = (x: number, y: number) => document.elementFromPoint(x, y)
      const tovabbit = () => {
        const cel = alatta(clientX, clientY)
        const vezerlo = (el: Element | null) => el?.closest('a, button') ?? null
        if (vezerlo(alatta(ny.x, ny.y)) !== vezerlo(cel)) return
        cel?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, clientX, clientY, button, detail, ctrlKey, metaKey, shiftKey, altKey }))
      }
      ny.vege.then(tovabbit, tovabbit)
    },
    { capture: true },
  )
  addEventListener(
    'click',
    (e) => {
      const gomb = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tema-valto]')
      if (!gomb || tovabb || !engedett() || document.hidden) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const b = gomb.getBoundingClientRect()
      const x = b.left + b.width / 2
      const y = b.top + b.height / 2
      gyoker.style.setProperty('--tv-x', `${x}px`)
      gyoker.style.setProperty('--tv-y', `${y}px`)
      // the circle's last radius: to the window's farthest corner
      gyoker.style.setProperty('--tv-r', `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`)
      gyoker.dataset.temavaltas = ''
      const vege = () => {
        // a second press during the first circle has its own transition: only the last one clears the mark
        if (futoAtmenet !== vt) return
        futoAtmenet = null
        delete gyoker.dataset.temavaltas
        for (const n of ['--tv-x', '--tv-y', '--tv-r']) gyoker.style.removeProperty(n)
      }
      const valt = () => {
        if (!varo.delete(valt)) return
        tovabb = true
        try {
          gomb.click()
        } finally {
          tovabb = false
        }
      }
      varo.add(valt)
      const vt = atmenetes.startViewTransition!(valt)
      futoAtmenet = vt
      vt.ready.catch(() => undefined) // a transition that is skipped (a second press, a tab put away) still changes the theme
      vt.finished.then(vege, vege)
    },
    { capture: true },
  )
}

// ---------- 9. a work's picture is developed from a blueprint (12) ----------
// (the owner's pick of 2026-12-21) Every work's picture stands under a blue layer from the first paint (mozdulat-resz.css: a cyanotype print of itself), so nothing on the screen turns blue later.
// Here it is held (`data-mz="var"`), and when more than half of the picture is in view the layer is wiped off from left to right behind a thin line, once (`fut`, 1.5 s); then it is `kesz`,
// the plain picture. Where motion is not allowed it is `kesz` at once. If this script never runs, the CSS takes the layer off by itself.
const kepek = [...document.querySelectorAll<HTMLElement>('.munka-kep-lap')]
if (kepek.length > 0) {
  const kesz = (el: HTMLElement) => { el.dataset.mz = 'kesz' }
  // where the CSS cannot ask whether scripts run (Safari before 17) there is no layer yet: a picture already painted on the screen stays as it is
  const kekEleve = matchMedia('(scripting: enabled)').matches
  const io = !engedett() || !('IntersectionObserver' in window) ? null : new IntersectionObserver(
    (bejegyzesek) => {
      for (const b of bejegyzesek) {
        // more than half of the picture, or a picture that fills more than half of a low window
        if (!b.isIntersecting || (b.intersectionRatio < 0.55 && b.intersectionRect.height < innerHeight * 0.55)) continue
        io?.unobserve(b.target)
        const el = b.target as HTMLElement
        // the picture is lazy: the wipe starts when there is something to show; a picture that does not load is left without the layer
        void (el.querySelector('img')?.decode() ?? Promise.reject(new Error('no picture'))).then(() => {
          if (!engedett()) return kesz(el)
          el.dataset.mz = 'fut'
          el.addEventListener('animationend', () => kesz(el), { once: true })
          setTimeout(() => kesz(el), 2600)
        }, () => kesz(el))
      }
    },
    { threshold: [0.2, 0.4, 0.55, 0.7] },
  )
  for (const el of kepek) {
    // this script came so late that the CSS has begun to take the layer off: the picture does not turn blue again
    const elmult = kekEleve && parseFloat(getComputedStyle(el, '::after').opacity) < 1
    if (!io || elmult || (!kekEleve && el.getBoundingClientRect().top < innerHeight && el.querySelector('img')?.complete)) {
      kesz(el)
      continue
    }
    el.dataset.mz = 'var'
    io.observe(el)
  }
  mozoghat.addEventListener('change', () => { if (!mozoghat.matches) kepek.forEach(kesz) })
}

// ---------- 10. the part page's still at work (14) ----------
// (2026-12-22) Once the still has formed and its overlay is drawn (`data-mz="fut"` on its box, src/site/elet-futtat.ts), and the picture is in view, a small play runs over it once: on the engineering
// page a reading leaves the machine on the plan, waits in the data store and draws the screen's chart; on the web page a pointer comes to the sample page's button and presses it. A mouse that rests
// on the picture plays it again. The marks are in the page (Reszek.tsx, Jaras), shown only while they play; the picture itself is never changed.
const allo = document.querySelector<HTMLElement>('.rh-rajz')
const jaras = allo?.querySelector<SVGGElement>('.rh-jaras')
if (allo && jaras && 'IntersectionObserver' in window) {
  const JARAS_MS = 2200
  const jel = (nev: string) => jaras.querySelector<SVGElement>(nev)!
  const hely = (p: readonly UtPont[]): Keyframe[] => {
    const k = p.map(([x, y, t]) => ({ transform: `translate(${x}px, ${y}px)`, offset: t }))
    return [{ ...k[0]!, offset: 0 }, ...(p[0]![2] > 0 ? k : k.slice(1)), { ...k[k.length - 1]!, offset: 1 }]
  }
  /** Shown from `be` to `ki` (0-1 of the play), with a short fade at each end. */
  const latszik = (be: number, ki: number): Keyframe[] => [{ opacity: 0 }, { opacity: 0, offset: be }, { opacity: 1, offset: be + 0.05 }, { opacity: 1, offset: ki - 0.12 }, { opacity: 0, offset: ki }, { opacity: 0 }]
  const lepesek = (): [SVGElement, Keyframe[]][] => {
    if (jaras.dataset.jaras === 'mernoki') {
      // the chart's line is drawn with the reading: at each of its points as much of the line as lies behind it
      const gorbe = ADAT_UT.slice(GORBE_TOL)
      const ut = [0]
      for (let i = 1; i < gorbe.length; i++) ut.push(ut[i - 1]! + Math.hypot(gorbe[i]![0] - gorbe[i - 1]![0], gorbe[i]![1] - gorbe[i - 1]![1]))
      const vonal = gorbe.map(([, , t], i) => ({ strokeDashoffset: 1 - ut[i]! / ut[ut.length - 1]!, offset: t }))
      return [
        [jel('.rh-adat'), hely(ADAT_UT)],
        [jel('.rh-adat'), latszik(0, 0.86)],
        [jel('.rh-gorbe'), [{ strokeDashoffset: 1 }, ...vonal, { strokeDashoffset: 0 }]],
        [jel('.rh-gorbe'), latszik(gorbe[0]![2] - 0.05, 1)],
      ]
    }
    return [
      [jel('.rh-mutato'), hely(MUTATO_UT)],
      [jel('.rh-mutato'), latszik(0, 0.95)],
      [jel('.rh-mutato path'), [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: 0.56 }, { transform: 'scale(.82)', offset: 0.6 }, { transform: 'scale(1)', offset: 0.66 }, { transform: 'scale(1)' }]],
      [jel('.rh-nyomas'), [{ transform: 'scale(1)', opacity: 0 }, { transform: 'scale(1)', opacity: 0, offset: 0.59 }, { transform: 'scale(1)', opacity: 1, offset: 0.6 }, { transform: 'scale(1.7, 2.4)', opacity: 0, offset: 0.86 }, { transform: 'scale(1.7, 2.4)', opacity: 0 }]],
    ]
  }
  let futnak: Animation[] = []
  const vege = () => {
    for (const a of futnak) a.cancel()
    futnak = []
    delete jaras.dataset.mz
  }
  const jatszik = () => {
    if (futnak.length > 0 || !engedett() || document.hidden) return
    jaras.dataset.mz = 'fut'
    futnak = lepesek().map(([el, kockak]) => el.animate(kockak, { duration: JARAS_MS, fill: 'both' }))
    futnak[0]!.onfinish = vege
  }
  let lathato = false
  let volt = false
  const elso = () => {
    if (volt || !lathato || allo.dataset.mz !== 'fut') return
    volt = true
    io.disconnect()
    // the overlay's own drawing-in (06) takes 400 ms
    setTimeout(jatszik, 500)
  }
  const io = new IntersectionObserver((b) => { lathato = b[b.length - 1]!.intersectionRatio >= 0.6; elso() }, { threshold: [0, 0.6] })
  io.observe(allo)
  new MutationObserver(elso).observe(allo, { attributes: true, attributeFilter: ['data-mz'] })
  let pihen = 0
  allo.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && volt) pihen = window.setTimeout(jatszik, 150)
  })
  allo.addEventListener('pointerleave', () => clearTimeout(pihen))
  mozoghat.addEventListener('change', () => { if (!mozoghat.matches) vege() })
}

// ---------- 11. the contents table is filled in (16) ----------
// (2026-12-22) A package's contents table below the fold waits without its row numbers; when its head has come into view the rows are ticked off one after the other (mozdulat-resz.css).
// The margin is a balance: a visitor who stops with only the head on the screen sees no numbers yet, and with a smaller margin most rows would be ticked off under the fold.
const tablak = [...document.querySelectorAll<HTMLElement>('.aj-tabla')]
if (tablak.length > 0 && engedett() && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (bejegyzesek) => {
      for (const b of bejegyzesek) {
        if (!b.isIntersecting) continue
        io.unobserve(b.target)
        const el = b.target as HTMLElement
        el.dataset.mz = 'fut'
        // the sixth row and every later one start at 400 ms and are done at 1000
        setTimeout(() => delete el.dataset.mz, 1300)
      }
    },
    { rootMargin: '0px 0px -18% 0px' },
  )
  for (const el of tablak) {
    if (el.getBoundingClientRect().top < innerHeight) continue
    el.dataset.mz = 'var'
    io.observe(el)
  }
}

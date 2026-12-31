// The life of the flat pictures (owner's pick "A + C" of 2026-12-15, DESIGN.md sections 3c and 4). One standalone module (loaded by the home page's entry and by each part page's entry as
// `?worker&url`, like the analytics): no shared chunk, no new head tag, no dependency. It does two things and each starts only where its page has the element:
//
// 1. Home, where the SVG drawing is what shows (a phone, a tablet, no WebGL, tier 3): a small 2D canvas over the drawing gives it the 3D scene's life. A signal packet with a tail of
//    sparks runs along the drawing's cable, a hairline ring opens where it reaches an object, a few dust specks rise. The colours are the page's own (the cable's stroke, the label pen).
// 2. A part page: the baked still of the part's object (`img.rh-allo`) forms out of particles. They come in along a signal line from the left and settle into the picture's own pixels in
//    about 1.7 s, then the picture itself takes over. The page's own text is there from the first paint; only the still waits (resz.css hides it for 2.4 s at most, so a script that
//    never runs costs nothing but the effect). When the still is whole it marks its box `data-mz="fut"`: the cue for the overlay's drawing-in (mozdulat-resz.css, 06).
//    Where the visitor came from the home page's stage with a view transition (the object hand-off, src/site/jel-fej.ts `data-vonnan`), the still is shown at once and does not form: the transition
//    carries the stage's object into it, and the overlay's drawing-in starts when the transition ends.
//
// Both stand still where something must not move: reduced motion, the pause key (the title block's switch: the home page has it; a part page has none, its formation ends in
// under 2.5 s), save-data, a hidden tab. Nothing is stored.

const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
const lap = document.querySelector<HTMLElement>('[data-hatter]') ?? document.body
const szunetben = () => lap.dataset.szunet === 'be'
const kapcsolat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
const engedett = () => mozoghat.matches && !kapcsolat?.saveData && !szunetben()

/** A small seeded generator (mulberry32): the same specks on every load. */
function veletlen(mag: number): () => number {
  let a = mag >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The CI hook (a test sets `window.__vilagProba` before the page's scripts run): how late after the navigation the part page's formation may still start (a slow runner needs more than 1.8 s). */
const KESES = (window as Window & { __vilagProba?: { alloMs?: number } }).__vilagProba?.alloMs ?? 1800

const keret = document.querySelector<HTMLElement>('.rajz-keret')
if (keret) telefonRetegIndit(keret)
// one still per theme (muhely.css, [data-tema-kep]): the one the page shows forms
const allo =
  document.querySelector<HTMLImageElement>(`img.rh-allo[data-tema-kep="${document.documentElement.getAttribute('data-tema') === 'sotet' ? 'sotet' : 'vilagos'}"]`) ??
  document.querySelector<HTMLImageElement>('img.rh-allo')
if (allo) {
  osszeallIndit(allo)
  // The way back to the home page (DESIGN.md section 4): the way back's link takes the browser's own step back where the home page is the entry before this one, so the desk comes back as it was
  // left (the back/forward cache) and not as a new page; and on that step the still is named, so that it goes back onto the desk.
  const vissza = document.querySelector<HTMLAnchorElement>('a.vissza')
  const nav = (window as Window & { navigation?: { currentEntry?: { index: number } | null; entries: () => { url: string | null }[] } }).navigation
  /** The home page's address, with any query (a campaign's link) or fragment. */
  const kezdolap = (url?: string | null) => !!url && !!vissza && url.split(/[?#]/)[0] === vissza.href
  vissza?.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !kezdolap(nav?.entries()[(nav.currentEntry?.index ?? 0) - 1]?.url)) return
    e.preventDefault()
    history.back()
  })
  addEventListener('pageswap', (e) => {
    const { viewTransition: vt, activation } = e as Event & { viewTransition?: { finished: Promise<unknown> } | null; activation?: { navigationType?: string; entry?: { url?: string } } | null }
    const doboz = allo.closest<HTMLElement>('.rh-rajz')
    if (!vt || !doboz || activation?.navigationType !== 'traverse' || !kezdolap(activation.entry?.url) || doboz.getBoundingClientRect().bottom < 80) return
    doboz.style.setProperty('view-transition-name', 'obj')
    const nev = () => doboz.style.removeProperty('view-transition-name')
    void vt.finished.then(nev, nev)
  })
  // after a theme change the other still is displayed: it shows at once (the CSS fallback fade would hide it for 2.4 s again), and its overlay is the same
  addEventListener('jel-tema', () => {
    for (const k of document.querySelectorAll<HTMLImageElement>('img.rh-allo')) {
      if (k === allo) continue
      k.style.animation = 'none'
      k.style.opacity = '1'
    }
  })
}

// ---------- 1. the drawing's life ----------
function telefonRetegIndit(keret: HTMLElement) {
  const svg = keret.querySelector<SVGSVGElement>('svg.rajz')
  if (!svg) return
  const vaszon = document.createElement('canvas')
  vaszon.className = 'elet-vaszon'
  vaszon.setAttribute('aria-hidden', 'true')
  keret.append(vaszon)
  const g = vaszon.getContext('2d')
  if (!g) {
    vaszon.remove()
    return
  }
  const rnd = veletlen(20261215)
  // the label pen and the cables' colours are the page's own: read again after a theme change (the head snippet's `jel-tema` event, src/site/jel-fej.ts)
  let toll = getComputedStyle(document.documentElement).getPropertyValue('--rajz-cimke').trim()
  const telefon = matchMedia('(max-width: 767px)')
  const SZIKRA = 46
  /** One cable's length, ms. The question runs out over the cables to the plotter, the answer comes back over them to the laptop. */
  const FUT = 1000
  let elozoPh = 0
  /** A damaged message stands on the cable (asztal.ts, `data-hiba` on the page): no packet runs, and the next one sets out from the laptop. */
  let megall = false
  const PIHEN = 1500
  let W = 0
  let H = 0
  let dpr = 1
  let sc = 1
  let ox = 0
  let oy = 0
  /** Each cable: its points read once at every size (asking the path for one makes the browser lay the drawing out again, and the packet asks 46 times a frame), and its colour. */
  const PONTOK = 240
  let utak: { p: SVGPathElement; pontok: DOMPoint[]; szin: string }[] = []
  let szemcsek: { x: number; y: number; s: number; v: number; ph: number }[] = []
  let fut = false
  let kep = 0
  let ido0 = 0
  let utolso = 0
  const mero: number[] = []

  function meretez() {
    const r = svg!.getBoundingClientRect()
    const k = keret.getBoundingClientRect()
    W = Math.max(1, Math.round(r.width))
    H = Math.max(1, Math.round(r.height))
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    vaszon.width = Math.round(W * dpr)
    vaszon.height = Math.round(H * dpr)
    vaszon.style.width = `${W}px`
    vaszon.style.height = `${H}px`
    // placed with a transform, not with left/top: a layout property would count as a layout shift
    vaszon.style.transform = `translate(${r.left - k.left}px, ${r.top - k.top}px)`
    const vb = svg!.viewBox.baseVal
    sc = Math.min(W / vb.width, H / vb.height)
    ox = (W - vb.width * sc) / 2 - vb.x * sc
    oy = (H - vb.height * sc) / 2 - vb.y * sc
    utak = [...svg!.querySelectorAll<SVGPathElement>('path.r-kabel')].map((p) => {
      const hossz = p.getTotalLength()
      return { p, pontok: Array.from({ length: PONTOK + 1 }, (_, i) => p.getPointAtLength((i / PONTOK) * hossz)), szin: getComputedStyle(p).stroke }
    })
    const db = telefon.matches ? 40 : 70
    szemcsek = Array.from({ length: db }, () => ({ x: rnd() * W, y: rnd() * H, s: 0.6 + rnd() * 1.2, v: 8 + rnd() * 14, ph: rnd() * 6.28 }))
  }
  const pont = (i: number, u: number): [number, number] => {
    const { pontok } = utak[i]
    const h = Math.min(1, Math.max(0, u)) * PONTOK
    const [a, b] = [pontok[Math.floor(h)], pontok[Math.ceil(h)]]
    const t = h % 1
    return [ox + (a.x + (b.x - a.x) * t) * sc, oy + (a.y + (b.y - a.y) * t) * sc]
  }

  function rajz(most: number) {
    const all = lap.hasAttribute('data-hiba')
    if (megall && !all) {
      ido0 = most
      elozoPh = 0
    }
    megall = all
    const T = most - ido0
    g!.setTransform(dpr, 0, 0, dpr, 0, 0)
    g!.clearRect(0, 0, W, H)
    // dust: small sharp specks rising slowly
    g!.globalAlpha = 0.5
    g!.fillStyle = toll
    for (const s of szemcsek) {
      const y = (((s.y - (T / 1000) * s.v) % H) + H) % H
      g!.fillRect(s.x + Math.sin(T / 1500 + s.ph) * 4, y, s.s, s.s)
    }
    const utja = [...utak.keys()]
    const menet = [...utja.map((i) => ({ i, vissza: false })), ...utja.reverse().map((i) => ({ i, vissza: true }))]
    const n = menet.length
    const ciklus = n * FUT + PIHEN
    const ph = T % ciklus
    // (the dust goes on)
    if (megall) {
      g!.globalAlpha = 1
      return
    }
    // the answer has come back to the laptop: the note on the cable and the laptop show it (asztal.ts)
    if (ph >= n * FUT && elozoPh < n * FUT) document.dispatchEvent(new Event('uzenet-ert'))
    elozoPh = ph
    menet.forEach(({ i, vissza }, m) => {
      const hely = (u: number) => pont(i, vissza ? 1 - u : u)
      const kezd = m * FUT
      const aktiv = ph >= kezd && ph < kezd + FUT
      const u = Math.min(1, Math.max(0, (ph - kezd) / FUT))
      g!.fillStyle = utak[i].szin
      if (aktiv) {
        // the packet: a comet tail of sparks, thinner and fainter behind the head, and the head
        for (let k = 0; k < SZIKRA; k++) {
          const d = k / SZIKRA
          const uu = u - d * 0.24
          if (uu < 0) continue
          const [x, y] = hely(uu)
          const jx = Math.sin(k * 12.9 + T / 90) * 0.5 * (1 + d * 5)
          const jy = Math.cos(k * 7.7 + T / 110) * 0.5 * (1 + d * 5)
          g!.globalAlpha = (1 - d) * 0.95
          g!.fillRect(x + jx - 1, y + jy - 1, 2.2 - d * 1.2, 2.2 - d * 1.2)
        }
        const [hx, hy] = hely(u)
        g!.globalAlpha = 1
        g!.beginPath()
        g!.arc(hx, hy, 3.6, 0, Math.PI * 2)
        g!.fill()
      }
      // a hairline ring where the packet leaves (u = 0) and where it arrives (u = 1), 700 ms
      g!.strokeStyle = utak[i].szin
      g!.lineWidth = 1
      for (const [uu, t1] of [[1, kezd + FUT], [0, kezd]] as const) {
        const a = (((ph - t1) % ciklus) + ciklus) % ciklus
        if (a < 700) {
          const [x, y] = hely(uu)
          const e = a / 700
          g!.globalAlpha = (1 - e) * 0.9
          g!.beginPath()
          g!.arc(x, y, 5 + e * 26, 0, Math.PI * 2)
          g!.stroke()
        }
      }
    })
    g!.globalAlpha = 1
  }

  function kocka(most: number) {
    kep = 0
    if (!fut) return
    // a phone draws at 30 frames a second at most
    if (telefon.matches && most - utolso < 30) {
      kep = requestAnimationFrame(kocka)
      return
    }
    utolso = most
    const kezd = performance.now()
    rajz(most)
    mero.push(performance.now() - kezd)
    // a frame that costs more than 4 ms (median of 60: a software rasteriser) leaves the drawing still
    if (mero.length >= 60) {
      const kozep = [...mero].sort((a, b) => a - b)[30]
      mero.length = 0
      if (kozep > 4) {
        all()
        return
      }
    }
    kep = requestAnimationFrame(kocka)
  }
  function indul() {
    if (fut || !engedett() || keret.classList.contains('van-3d') || document.hidden) return
    meretez()
    if (!utak.length) return
    fut = true
    ido0 = performance.now()
    keret.dataset.elet = 'be'
    kep = requestAnimationFrame(kocka)
  }
  function all() {
    fut = false
    if (kep) cancelAnimationFrame(kep)
    kep = 0
    g!.clearRect(0, 0, vaszon.width, vaszon.height)
    delete keret.dataset.elet
  }
  /** Run or stand, as the page's state says now. */
  function dont() {
    if (engedett() && !keret.classList.contains('van-3d') && !document.hidden) indul()
    else if (fut) all()
  }
  new MutationObserver(dont).observe(keret, { attributes: true, attributeFilter: ['class'] })
  new MutationObserver(dont).observe(lap, { attributes: true, attributeFilter: ['data-szunet'] })
  mozoghat.addEventListener('change', dont)
  document.addEventListener('visibilitychange', dont)
  new ResizeObserver(() => {
    if (fut) meretez()
  }).observe(keret)
  addEventListener('jel-tema', () => {
    toll = getComputedStyle(document.documentElement).getPropertyValue('--rajz-cimke').trim()
    for (const u of utak) u.szin = getComputedStyle(u.p).stroke
  })
  // the 3D scene may take the stage a moment later (it adds `van-3d`): wait for the load, then look
  if (document.readyState === 'complete') setTimeout(dont, 400)
  else addEventListener('load', () => setTimeout(dont, 400), { once: true })
}

// ---------- 2. the part page's still forms out of particles ----------
/** A view transition is running on this page (Chrome and Edge 125, Safari 18.2: `:active-view-transition`); where the pseudo-class is unknown the answer is no. */
function atmenetFut(): boolean {
  try {
    return document.documentElement.matches(':active-view-transition')
  } catch {
    return false
  }
}

async function osszeallIndit(img: HTMLImageElement) {
  // the hand-off's flag (`data-vonnan`) is set at `pagereveal`, which comes before the first frame's animation callbacks; on a cold load this script can run before it and would
  // start a formation under the transition, so it looks after that first frame (or 100 ms, for a tab that draws no frame)
  if ('onpagereveal' in window) await new Promise<void>((ok) => { requestAnimationFrame(() => ok()); setTimeout(ok, 100) })
  // not allowed (reduced motion, the pause key, save-data) or too late (a slow line: the still shows at 2.4 s whatever happens): the still shows at once, as it always did
  // once the still is whole the page draws its overlay, the centre line and the balloons (src/site/asztal/mozdulat-resz.css, 06)
  const kesz = () => img.closest('.rh-rajz')?.setAttribute('data-mz', 'fut')
  const mutat = () => {
    img.style.opacity = '1'
    kesz()
  }
  // reached by the home page's object hand-off (src/site/jel-fej.ts sets `data-vonnan`, resz.css shows the still): the still stands in the transition, nothing forms, and the overlay's drawing-in waits for the transition to end
  if (document.documentElement.hasAttribute('data-vonnan')) {
    const t = performance.now()
    while (atmenetFut() && performance.now() - t < 1500) await new Promise((ok) => requestAnimationFrame(ok))
    return mutat()
  }
  if (!engedett() || performance.now() > KESES) return mutat()
  try {
    await img.decode()
  } catch {
    return mutat()
  }
  if (!engedett() || performance.now() > KESES + 200) return mutat()
  const r0 = img.getBoundingClientRect()
  if (r0.width < 40 || r0.height < 40) return mutat()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  // the canvas runs from the screen's left edge to the still's right edge, over the still's height: the cloud comes in from the left, along a signal line
  let sx0 = Math.max(0, r0.left - 640)
  // on the two-column sheet the text stands beside the still: the cloud keeps to the still's own column and never crosses the text
  const szoveg = document.querySelector<HTMLElement>('.rh-szoveg')?.getBoundingClientRect()
  if (szoveg && szoveg.bottom > r0.top && szoveg.top < r0.bottom && szoveg.right <= r0.left + 4) sx0 = Math.max(sx0, szoveg.right)
  const cw = r0.right - sx0
  const ch = r0.height
  const vaszon = document.createElement('canvas')
  vaszon.className = 'elet-allo-vaszon'
  vaszon.setAttribute('aria-hidden', 'true')
  vaszon.width = Math.round(cw * dpr)
  vaszon.height = Math.round(ch * dpr)
  Object.assign(vaszon.style, { position: 'fixed', left: '0', top: '0', width: `${cw}px`, height: `${ch}px`, pointerEvents: 'none', zIndex: '5' })
  const g = vaszon.getContext('2d')
  if (!g) return mutat()
  // the picture's own pixels, at half resolution
  const W = Math.round(r0.width / 2)
  const H = Math.round(r0.height / 2)
  const kicsi = document.createElement('canvas')
  kicsi.width = W
  kicsi.height = H
  const kg = kicsi.getContext('2d', { willReadFrequently: true })
  if (!kg) return mutat()
  let d: Uint8ClampedArray
  try {
    kg.drawImage(img, 0, 0, W, H)
    d = kg.getImageData(0, 0, W, H).data
  } catch {
    return mutat()
  }
  const rnd = veletlen(20261216)
  interface Resz {
    tx: number
    ty: number
    kulcs: number
    szin: string
    kesl: number
    sx: number
    w: number
  }
  const P: Resz[] = []
  const ox = r0.left - sx0
  // where the cloud starts: 640 px of run-up when there is room, else the room between the canvas's edge and the still
  const sxLo = ox >= 640 ? ox - 640 + 20 : 0
  const sxSzel = ox >= 640 ? 560 : Math.max(40, ox - 30)
  // a phone draws fewer particles
  const arany = matchMedia('(max-width: 767px)').matches ? 0.3 : 0.55
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
      if (d[i + 3] < 60 || lum < 38 || rnd() > arany) continue
      P.push({ tx: ox + x * 2, ty: y * 2, kulcs: ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4), szin: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, kesl: rnd() * 0.5, sx: sxLo + rnd() * sxSzel, w: rnd() })
    }
  }
  // one colour at a time: sorted by colour key, so that the fill colour changes only between groups
  P.sort((a, b) => a.kulcs - b.kulcs)
  const alap = ch * 0.86
  const t0 = performance.now()
  const IDO = 1000
  const lagy = (u: number) => 1 - (1 - u) ** 3
  document.body.append(vaszon)
  // the formation owns the still's opacity: the CSS fallback fade (2.4 s) must not run over it on a slow line
  img.style.animation = 'none'
  img.style.opacity = '0'
  const vege = () => {
    img.style.opacity = '1'
    img.style.animation = ''
    vaszon.remove()
    kesz()
  }
  const koltseg: number[] = []
  function kocka(most: number) {
    const T = (most - t0) / 1000
    // a theme change mid-way hides this still (the other theme's shows at once): the formation ends, so its particles are not left at the top of the screen
    if (!engedett() || !img.offsetParent) return vege()
    const kezd = performance.now()
    const r = img.getBoundingClientRect()
    vaszon.style.transform = `translate(${sx0}px, ${r.top}px)`
    g!.setTransform(dpr, 0, 0, dpr, 0, 0)
    g!.clearRect(0, 0, cw, ch)
    let elozoKulcs = -1
    let elozoA = -1
    for (const p of P) {
      const u = Math.min(1, Math.max(0, (T * 1000 - p.kesl * 1400) / IDO))
      const e = lagy(u)
      // the start: a travelling wave on the signal line (x runs along it, y is the wave), then the way to the pixel's own place
      const sx = p.sx + (((T * 340) % 560) * (1 - u))
      const sy = alap + Math.sin((p.sx + T * 340) / 38) * 22
      const x = sx + (p.tx - sx) * e
      const y = sy + (p.ty - sy) * e - Math.sin(Math.PI * e) * 60 * (p.w - 0.5)
      const a = Math.round((0.25 + 0.75 * Math.min(1, u * 2.2)) * 8) / 8
      if (a !== elozoA) {
        g!.globalAlpha = a
        elozoA = a
      }
      if (p.kulcs !== elozoKulcs) {
        g!.fillStyle = p.szin
        elozoKulcs = p.kulcs
      }
      g!.fillRect(x, y, 1.9, 1.9)
    }
    g!.globalAlpha = 1
    img.style.opacity = String(Math.min(1, Math.max(0, (T - 0.85) / 0.3)))
    vaszon.style.opacity = String(Math.min(1, Math.max(0, 1 - (T - 1.25) / 0.35)))
    // a frame cost over 8 ms (median of the first 20: a slow phone) ends the formation at once: the picture shows
    koltseg.push(performance.now() - kezd)
    if (koltseg.length === 20 && [...koltseg].sort((a, b) => a - b)[10] > 8) return vege()
    if (T < 1.7) requestAnimationFrame(kocka)
    else vege()
  }
  requestAnimationFrame(kocka)
  // a way back to the page by the back button (bfcache) must not leave a hidden still
  addEventListener('pagehide', vege, { once: true })
}

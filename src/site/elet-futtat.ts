// The life of a part page's still (owner's pick "C" of 2026-12-15, DESIGN.md sections 3c and 4). One standalone module (loaded by each part page's entry as `?worker&url`, like the analytics): no shared
// chunk, no new head tag, no dependency.
//
// The baked still of the part's object (`img.rh-allo`) forms out of particles. They come in along a signal line from the left and settle into the picture's own pixels in about 1.7 s, then the picture
// itself takes over. The page's own text is there from the first paint; only the still waits (resz.css hides it for 2.4 s at most, so a script that never runs costs nothing but the effect). When the
// still is whole it marks its box `data-mz="fut"`: the cue for the overlay's drawing-in (mozdulat-resz.css, 06).
//
// It does not run where something must not move: reduced motion, save-data (a part page has no pause key: the formation ends in under 2.5 s). Nothing is stored.

const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
const kapcsolat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
const engedett = () => mozoghat.matches && !kapcsolat?.saveData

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

// one still per theme (muhely.css, [data-tema-kep]): the one the page shows forms
const allo =
  document.querySelector<HTMLImageElement>(`img.rh-allo[data-tema-kep="${document.documentElement.getAttribute('data-tema') === 'sotet' ? 'sotet' : 'vilagos'}"]`) ??
  document.querySelector<HTMLImageElement>('img.rh-allo')
if (allo) {
  osszeallIndit(allo)
  // The way back to the home page (DESIGN.md section 4): the way back's link takes the browser's own step back where the home page is the entry before this one, so the page comes back as it was
  // left (the back/forward cache) and not as a new page.
  const vissza = document.querySelector<HTMLAnchorElement>('a.vissza')
  const nav = (window as Window & { navigation?: { currentEntry?: { index: number } | null; entries: () => { url: string | null }[] } }).navigation
  /** The home page's address, with any query (a campaign's link) or fragment. */
  const kezdolap = (url?: string | null) => !!url && !!vissza && url.split(/[?#]/)[0] === vissza.href
  vissza?.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !kezdolap(nav?.entries()[(nav.currentEntry?.index ?? 0) - 1]?.url)) return
    e.preventDefault()
    history.back()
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

async function osszeallIndit(img: HTMLImageElement) {
  // not allowed (reduced motion, save-data) or too late (a slow line: the still shows at 2.4 s whatever happens): the still shows at once, as it always did
  // once the still is whole the page draws its overlay, the centre line and the balloons (src/site/asztal/mozdulat-resz.css, 06)
  const kesz = () => img.closest('.rh-rajz')?.setAttribute('data-mz', 'fut')
  const mutat = () => {
    img.style.opacity = '1'
    kesz()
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

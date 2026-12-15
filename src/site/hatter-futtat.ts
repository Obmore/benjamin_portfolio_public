// The live background of every page ("B · Szkóp", chosen by the owner 2026-12-15; DESIGN.md section 3e): the page is the screen of an oscilloscope. A faint graticule is drawn once; a
// phosphor beam draws the page's own signal across it every 4.2 s and the trace fades behind it. One standalone module (loaded by each page's entry as `?worker&url`, like the analytics):
// no shared chunk, no new head tag, no dependency. It starts only where the page has a `[data-hatter]` root and says which signal that page draws.
//
// Rules (they were measured on the plan's pictures, 2026-12-15):
// - No light under text: under every text box the background is exactly the page's colour, a hard cut 6 px around the box and a 16 px soft fringe outside it (a stepped fade; the label
//   colour #8A7D66 is only about 4.8:1 on the bare page, any light under it would drop it under 4.5:1). Behind a picture or the 3D scene (the boxes named in KEP_DOBOZ) the light is 35 %.
// - One canvas behind the page, aria-hidden, not printed, no pointer events. The graticule is drawn once into its own canvas; a frame is graticule + trace + the cut-out mask.
// - Still where something must not move: reduced motion, the pause key (the title block's switch), a hidden tab, save-data, a slow line, a frame that costs more than 4 ms (a software
//   rasteriser). A still is the whole trace without the beam, drawn once, no animation frame.
// - A phone: a 39 px graticule, a lower beam, at most 30 frames a second.

type Jel = 'adatcsomag' | 'szinusz' | 'toltes' | 'ellenorzes' | 'kapcsolat' | 'jogi' | 'nincsjel'
/** The page's signal by its `data-hatter` value; the home page cycles the first three, one per sweep. */
const JELEK: Record<string, Jel[]> = {
  fooldal: ['adatcsomag', 'szinusz', 'toltes'],
  weboldal: ['adatcsomag'],
  mernoki: ['szinusz'],
  egyedi: ['toltes'],
  cra: ['ellenorzes'],
  kapcsolat: ['kapcsolat'],
  jogi: ['jogi'],
  nincsjel: ['nincsjel'],
}
/** The pens of each signal: the token of its colour and of its hot head. */
const TOLL: Record<Jel, [string, string]> = {
  adatcsomag: ['--jel', '--jel-forro'],
  szinusz: ['--cian', '--cian-forro'],
  toltes: ['--tinta', '--tinta'],
  ellenorzes: ['--cian', '--cian-forro'],
  kapcsolat: ['--jel', '--jel-forro'],
  jogi: ['--rajz-cimke', '--rajz-cimke'],
  nincsjel: ['--cian', '--cian-forro'],
}
/** A sweep: 4.2 s all in; the beam crosses in 3.0 s and the trace fades behind it in 2.6 s. */
const SOPRES = 4.2
const ATSZEL = 3.0
const HALVANYODAS = 2.6
/** Where the beam runs, as a fraction of the view's height (the 62 % of the plan; 78 % on a phone), the graticule's cell and the legal pages' quiet level. */
const SZINT = { asztal: 0.62, telefon: 0.78 }
const OSZTAS = { asztal: 96, telefon: 39 }
/** The cut-out: hard margin, the soft fringe's width, and the light that stays behind a picture. */
const KEMENY = 10
const PEREM = 24
/** From 1100 px the sheet has a frame hairline 12 px inside the edge with zone numbers and letters beside it: no light within this many px of the edges there. */
const KERET_SAV = 30
const KEP_FENY = 0.35
/** The boxes of pictures and of the 3D scene: only 35 % of the light behind them. */
const KEP_DOBOZ = '.rajz-keret, .rh-rajz, .cra-allo, [data-hatter-kep]'
const RAGADOS = '.toc'
/** A frame that costs more than this (ms, median of 60) means a software rasteriser: the background stays a still. */
const KERET_KORLAT = 4

const gyoker = document.querySelector<HTMLElement>('[data-hatter]')
if (gyoker) indit(gyoker)

function indit(lap: HTMLElement) {
  const jelek = JELEK[lap.dataset.hatter ?? ''] ?? JELEK.jogi
  const stilus = getComputedStyle(document.documentElement)
  const szin = (n: string) => stilus.getPropertyValue(n).trim()
  const mozoghat = matchMedia('(prefers-reduced-motion: no-preference)')
  const kapcsolat = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  const telefon = matchMedia('(max-width: 767px)')

  // ---- the motion control (the title block's switch): where the home page's script does not run it, this does
  const gomb = lap.querySelector<HTMLButtonElement>('[data-szunet]')
  const cella = lap.querySelector<HTMLElement>('[data-mozgas-cella]')
  const fooldal = !!document.querySelector('[data-jelenet3d]')
  const cellaAllit = () => cella && (cella.hidden = !mozoghat.matches)
  if (gomb && !fooldal) {
    gomb.addEventListener('click', () => {
      const be = lap.dataset.szunet !== 'be'
      lap.dataset.szunet = be ? 'be' : 'ki'
      gomb.setAttribute('aria-pressed', String(be))
    })
    cellaAllit()
    mozoghat.addEventListener('change', cellaAllit)
  }

  const vaszon = document.createElement('canvas')
  vaszon.className = 'hatter-vaszon'
  vaszon.setAttribute('aria-hidden', 'true')
  document.body.prepend(vaszon)
  const g = vaszon.getContext('2d')
  if (!g) {
    vaszon.remove()
    return
  }
  const racs = document.createElement('canvas')
  const kodoc = document.createElement('canvas')
  const racsG = racs.getContext('2d')
  const kodG = kodoc.getContext('2d')
  if (!racsG || !kodG) {
    vaszon.remove()
    return
  }

  let W = 0
  let H = 0
  let dpr = 1
  /** The text boxes of the page: document coordinates per text node, measured on layout changes; the visible ones are cut out of the mask on every scroll frame. */
  interface Doboz {
    x: number
    y: number
    w: number
    h: number
  }
  let szovegek: Doboz[] = []
  /** The text nodes inside a sticky box (the legal pages' contents list): it moves with the scroll, so its boxes are measured again for every mask. */
  let ragadosCsomok: Text[] = []
  let kepek: Doboz[] = []
  let cel: Doboz | null = null
  let maskPiszkos = true
  let allo = false
  let lassu = false

  function meretez() {
    W = document.documentElement.clientWidth
    H = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    for (const c of [vaszon, racs]) {
      c.width = Math.round(W * dpr)
      c.height = Math.round(H * dpr)
    }
    // the mask is in CSS pixels: a soft edge needs no more
    kodoc.width = W
    kodoc.height = H
    racsRajzol()
    meres()
    maskPiszkos = true
    kerete = true
  }

  /** The graticule, drawn once: hairlines of the page-edge colour every OSZTAS px, the centre lines a little stronger. */
  function racsRajzol() {
    const lepes = telefon.matches ? OSZTAS.telefon : OSZTAS.asztal
    racsG!.setTransform(dpr, 0, 0, dpr, 0, 0)
    racsG!.clearRect(0, 0, W, H)
    racsG!.strokeStyle = szin('--oldal')
    racsG!.globalAlpha = 0.6
    racsG!.lineWidth = 1
    racsG!.beginPath()
    for (let x = Math.round(W / 2) % lepes; x < W; x += lepes) {
      racsG!.moveTo(x + 0.5, 0)
      racsG!.lineTo(x + 0.5, H)
    }
    for (let y = Math.round(H / 2) % lepes; y < H; y += lepes) {
      racsG!.moveTo(0, y + 0.5)
      racsG!.lineTo(W, y + 0.5)
    }
    racsG!.stroke()
  }

  /** Measure the text nodes' line boxes and the picture boxes in document coordinates. */
  function meres() {
    const sx = window.scrollX
    const sy = window.scrollY
    const uj: Doboz[] = []
    ragadosCsomok = []
    const bejaro = document.createTreeWalker(lap, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && !(n.parentElement?.closest('script,style,[hidden],canvas')) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    })
    const tartomany = document.createRange()
    for (let n = bejaro.nextNode(); n; n = bejaro.nextNode()) {
      if (n.parentElement?.closest(RAGADOS)) {
        ragadosCsomok.push(n as Text)
        continue
      }
      tartomany.selectNodeContents(n)
      for (const r of tartomany.getClientRects()) if (r.width > 0 && r.height > 0) uj.push({ x: r.left + sx, y: r.top + sy, w: r.width, h: r.height })
    }
    szovegek = uj
    kepek = [...document.querySelectorAll<HTMLElement>(KEP_DOBOZ)].map((e) => {
      const r = e.getBoundingClientRect()
      return { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height }
    })
    const c = lap.querySelector<HTMLElement>('[data-hatter-cel]')
    if (c) {
      const r = c.getBoundingClientRect()
      cel = { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height }
    } else cel = null
    maskPiszkos = true
  }

  /** The boxes of the sticky text nodes as they stand now, in document coordinates. */
  function ragadosMer(sx: number, sy: number): Doboz[] {
    const ki: Doboz[] = []
    const tartomany = document.createRange()
    for (const n of ragadosCsomok) {
      tartomany.selectNodeContents(n)
      for (const r of tartomany.getClientRects()) if (r.width > 0 && r.height > 0) ki.push({ x: r.left + sx, y: r.top + sy, w: r.width, h: r.height })
    }
    return ki
  }

  /** The mask: opaque where the light must go out. Hard under a text box and 6 px around it, a stepped fade over the next 16 px; 65 % under a picture (35 % of the light stays). */
  function maskRajzol() {
    maskPiszkos = false
    const sx = window.scrollX
    const sy = window.scrollY
    kodG!.clearRect(0, 0, W, H)
    kodG!.fillStyle = '#0c0a08'
    // a picture: 65 % of the light out over its box, feathered over 24 px so the box has no hard edge
    for (const [e, a] of [[24, 0.1], [16, 0.12], [8, 0.16]] as const) {
      kodG!.globalAlpha = a
      for (const k of kepek) {
        const x = k.x - sx - e
        const y = k.y - sy - e
        if (x < W && x + k.w + 2 * e > 0 && y < H && y + k.h + 2 * e > 0) kodG!.fillRect(x, y, k.w + 2 * e, k.h + 2 * e)
      }
    }
    kodG!.globalAlpha = 1 - KEP_FENY
    for (const k of kepek) {
      const x = k.x - sx
      const y = k.y - sy
      if (x < W && x + k.w > 0 && y < H && y + k.h > 0) kodG!.fillRect(x, y, k.w, k.h)
    }
    const mind = szovegek.concat(ragadosMer(sx, sy))
    // the fringe, largest step first, each step a little more opaque; the hard cut last
    const LEPCSOK: [number, number][] = [
      [KEMENY + PEREM, 0.12],
      [KEMENY + (PEREM * 3) / 4, 0.28],
      [KEMENY + PEREM / 2, 0.5],
      [KEMENY + PEREM / 4, 0.75],
      [KEMENY, 1],
    ]
    for (const [e, a] of LEPCSOK) {
      kodG!.globalAlpha = a
      for (const t of mind) {
        const x = t.x - sx - e
        const y = t.y - sy - e
        if (x < W && x + t.w + 2 * e > 0 && y < H && y + t.h + 2 * e > 0) kodG!.fillRect(x, y, t.w + 2 * e, t.h + 2 * e)
      }
    }
    kodG!.globalAlpha = 1
    // the sheet's frame and its zone marks: nothing is drawn over them
    if (W >= 1100) {
      kodG!.fillRect(0, 0, KERET_SAV, H)
      kodG!.fillRect(W - KERET_SAV, 0, KERET_SAV, H)
      kodG!.fillRect(0, 0, W, KERET_SAV)
      kodG!.fillRect(0, H - KERET_SAV, W, KERET_SAV)
    }
  }

  // ---- the signals: each gives the beam's height (in units of the amplitude, up positive) at a fraction u of the width
  const zaj = (u: number, mag: number) => {
    const s = Math.sin(u * 91.7 + mag) * 43758.5453
    return s - Math.floor(s) - 0.5
  }
  const JEL_FV: Record<Jel, (u: number) => number> = {
    // data packets: bursts of fast square pulses between quiet stretches
    adatcsomag: (u) => {
      for (const [a, b] of [[0.1, 0.24], [0.38, 0.47], [0.6, 0.86]] as const) {
        if (u > a && u < b) return Math.sin(((u - a) / (b - a)) * Math.PI * 24) > 0 ? 0.55 : -0.2
      }
      return 0
    },
    // a sine riding on a square wave
    szinusz: (u) => (Math.floor(u * 5) % 2 ? 0.5 : -0.4) + 0.28 * Math.sin(u * Math.PI * 2 * 17),
    // a charge curve rising to its plateau, with the small steps of the charger's stages
    toltes: (u) => (1 - Math.exp(-u * 4.2)) * 1.2 - 0.5 + (u > 0.75 ? 0.04 * Math.sin(u * 80) : 0),
    // a staircase of checks, each stage a short pulse
    ellenorzes: (u) => -0.4 + Math.floor(u * 6) * 0.16 + (((u * 6) % 1 < 0.16) ? 0.25 : 0),
    // a noisy trace that settles straight (the Jelvonal) and ends in a pulse
    kapcsolat: (u) => (u < 0.3 ? zaj(u, 3) * (1 - u / 0.3) * 1.3 : 0) + (u > 0.94 && u < 0.985 ? 0.9 * Math.sin(((u - 0.94) / 0.045) * Math.PI) : 0),
    // the legal pages: a quiet baseline
    jogi: (u) => 0.06 * Math.sin(u * Math.PI * 6),
    // no signal: a flat line with a little noise
    nincsjel: (u) => zaj(u, 7) * 0.08,
  }

  let t0 = performance.now()
  let kerete = true
  const keretIdok: number[] = []
  let utolso = 0

  function rajzol(most: number, mozog: boolean) {
    const kezd = performance.now()
    if (maskPiszkos) maskRajzol()
    g!.setTransform(1, 0, 0, 1, 0, 0)
    g!.clearRect(0, 0, vaszon.width, vaszon.height)
    g!.globalCompositeOperation = 'source-over'
    g!.globalAlpha = 1
    g!.drawImage(racs, 0, 0)
    const ido = (most - t0) / 1000
    const n = Math.floor(ido / SOPRES)
    const jel = jelek[n % jelek.length]
    // the contact page: the beam runs just above the e-mail address and ends in a pulse a little beyond it
    const kozepY = jel === 'kapcsolat' && cel ? cel.y - 72 - window.scrollY : H * (jel === 'jogi' ? 0.82 : telefon.matches ? SZINT.telefon : SZINT.asztal)
    const veg = jel === 'kapcsolat' && cel ? Math.min(W, cel.x + cel.w + 72 - window.scrollX) : W
    // a phone or a tablet: a calmer wave (the same signal, half as tall)
    const A = Math.min(80, Math.max(24, H * 0.09)) * (W < 1100 ? 0.5 : 1)
    const fv = JEL_FV[jel]
    const [toll, forro] = TOLL[jel]
    g!.setTransform(dpr, 0, 0, dpr, 0, 0)
    g!.lineJoin = 'round'
    g!.lineWidth = 1.4
    g!.strokeStyle = szin(toll)
    const fazis = mozog ? ido - n * SOPRES : -1
    const fej = mozog ? Math.min(1, fazis / ATSZEL) : 1
    const lepes = 3
    const halk = jel === 'jogi' ? 0.45 : 1
    // the trace behind the beam, in alpha buckets (one stroke each): the older, the fainter
    const SAVOK = 18
    for (let s = 0; s < SAVOK; s++) {
      const x0 = (veg * s) / SAVOK
      const x1 = (veg * (s + 1)) / SAVOK
      let a: number
      if (!mozog) a = 0.6
      else {
        const eletkor = fazis - (((x0 + x1) / 2 / veg) * ATSZEL)
        a = eletkor < 0 ? 0 : Math.max(0, 1 - eletkor / HALVANYODAS)
      }
      if (a <= 0.02 || (mozog && x0 > fej * veg)) continue
      g!.globalAlpha = a * 0.9 * halk
      g!.beginPath()
      const vege = mozog ? Math.min(x1, fej * veg) : x1
      for (let x = x0; x <= vege + 0.01; x += lepes) {
        const y = kozepY - fv(x / veg) * A
        if (x === x0) g!.moveTo(x, y)
        else g!.lineTo(x, y)
      }
      g!.stroke()
    }
    // the beam's head: a small hot dot, no glow
    if (mozog && fej < 1) {
      const hx = fej * veg
      g!.globalAlpha = halk
      g!.fillStyle = szin(forro)
      g!.beginPath()
      g!.arc(hx, kozepY - fv(hx / veg) * A, 2.4, 0, Math.PI * 2)
      g!.fill()
    }
    g!.globalAlpha = 1
    // the cut-out: nothing under the text, 35 % behind pictures
    g!.globalCompositeOperation = 'destination-out'
    g!.drawImage(kodoc, 0, 0, W, H)
    g!.globalCompositeOperation = 'source-over'
    kerete = false
    // a software rasteriser draws this slowly: measure, and keep a still if so
    keretIdok.push(performance.now() - kezd)
    if (keretIdok.length >= 60) {
      const rendezett = [...keretIdok].sort((p, q) => p - q)
      if (rendezett[30] > KERET_KORLAT) lassu = true
      keretIdok.length = 0
    }
  }

  const animalhat = () =>
    mozoghat.matches && !document.hidden && !lassu && !allo && lap.dataset.szunet !== 'be' && !kapcsolat?.saveData && (!kapcsolat?.effectiveType || kapcsolat.effectiveType === '4g')
  let ciklus = 0
  let szamlalo = 0
  function lep(most: number) {
    ciklus = 0
    if (!animalhat()) {
      if (kerete || maskPiszkos) rajzol(most, false)
      return
    }
    // the home page's 3D scene at tier 2 or lower (its own frame meter says the machine is slow): the background is a still too
    if (fooldal && ++szamlalo % 120 === 0 && ((window as unknown as { __vilag?: { szint: () => number } }).__vilag?.szint() ?? 0) >= 2) allo = true
    const sz = telefon.matches ? 33 : 0
    if (most - utolso >= sz - 1) {
      utolso = most
      rajzol(most, true)
    }
    ciklus = requestAnimationFrame(lep)
  }
  /** Draw at least one frame now, and run the loop when the page may move. */
  function ujra() {
    kerete = true
    if (!ciklus) ciklus = requestAnimationFrame(lep)
  }

  // ---- layout and state changes
  let mereskor = 0
  const ujraMer = () => {
    if (mereskor) return
    mereskor = requestAnimationFrame(() => {
      mereskor = 0
      meres()
      ujra()
    })
  }
  addEventListener('resize', () => {
    meretez()
    ujra()
  })
  addEventListener('scroll', () => {
    maskPiszkos = true
    ujra()
  }, { passive: true })
  new ResizeObserver(ujraMer).observe(document.body)
  void document.fonts?.ready.then(ujraMer)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ujra()
  })
  mozoghat.addEventListener('change', ujra)
  new MutationObserver(() => ujra()).observe(lap, { attributes: true, attributeFilter: ['data-szunet'] })
  // a page that is only a still draws it once; a slow frame time ends the animation for good
  meretez()
  ujra()
  ;(window as unknown as { __hatter?: unknown }).__hatter = { allo: () => !animalhat(), lassu: () => lassu, szoveg: () => szovegek.length + ragadosCsomok.length }
}

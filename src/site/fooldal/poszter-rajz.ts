// The poster: the Jelfutás picture (src/vilag/jelfutas.ts) as a still, for the visitors the 3D world is not for (reduced motion, weak or refused touch devices). The same three stations as the world's opening:
// a signal of dust, raw and noisy at the left (01 JEL), the clean line of the demo machine's real temperature trace (02 ADAT), the outline of a web page at the right (03 OLDAL).
//
// It is drawn from the same ingredients as the scene, on the CPU: the dust is the scene's own particle formula (the integer hash, the spread that narrows along the signal, the dust a little denser
// where the signal is raw), a subsample of it; the outline's shapes are the scene's own list (jelfutas-alak.ts); and the clean line IS the machine's true samples (the series the ribbon and the scene
// draw), every one of them, so what the picture carries as a value is exactly what the world carries. The noise around the line is a look, never a measurement. Nothing is random: the same markup on every build.
//
// Output is markup in a 1200 x 440 box with no colour in it at all: the page's stylesheet (poszter.css) paints each group with the site's tokens, so the poster follows the theme and the palette the
// page has (light, dark, and the palettes a visitor can choose), and it costs a few kilobytes of HTML, no request and no decoding. An inline SVG is not a largest-contentful-paint candidate (only images,
// video posters, background images and text are), so the first screen's text stays the LCP element. Pure: no DOM, no randomness, so a node test can pin it.
import { ALAKOK, KERET_ARANY } from '../../vilag/jelfutas-alak.ts'

/** The poster's box (the SVG's viewBox). */
export const PW = 1200
export const PH = 440

/** The page outline's box and the signal's lane, in poster units. */
const KW = 300
const KH = KW * KERET_ARANY
const KX = PW - KW - 40
const KY = 100
const Y_ALAP = KY + KH / 2
const AMP = 98
const X0 = -14
const X1 = KX + 3
/** The composition's numbers (poster units), for the tests. */
export const POSZTER_ELRENDEZES = { kx: KX, ky: KY, kw: KW, kh: KH, yAlap: Y_ALAP, amp: AMP, x0: X0, x1: X1 } as const
/** The raw spread at the signal's start, in poster heights (the scene's `szoras`). */
const SZORAS = 0.1

/** How many particle ids the poster takes of the scene's budget (a subsample: the hash gives every id its own place, so any run of ids is an even sample). */
const POR_DB = 2300
const BOKE_DB = 14
const FINOM_DB = 90

const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const sm = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The scene's integer hash (GLSL `pcg` and `h1`), 32-bit, so the poster draws the same dust the world does. */
function pcg(v: number): number {
  const s = (Math.imul(v >>> 0, 747796405) + 2891336453) >>> 0
  const w = Math.imul((s >>> ((s >>> 28) + 4)) ^ s, 277803737) >>> 0
  return ((w >>> 22) ^ w) >>> 0
}
const h1 = (v: number): number => pcg(v) / 4294967295

/** A number as short as an SVG path takes it: one decimal at most, no leading zero. */
function szam(n: number): string {
  const r = Math.round(n * 10) / 10
  return r === 0 ? '0' : String(r).replace(/^(-?)0\./, '$1.')
}

/** The dust of one group as zero-length segments with round caps (a dot each), sorted left to right and written as relative moves. */
function pontok(lista: readonly (readonly [number, number])[]): string {
  const rendezett = lista.map(([x, y]) => [Math.round(x), Math.round(y)] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let ki = ''
  let cx = 0
  let cy = 0
  rendezett.forEach(([x, y], i) => {
    const dy = y - cy
    ki += `${i === 0 ? 'M' : 'm'}${x - cx}${dy < 0 ? '' : ' '}${dy}h0`
    cx = x
    cy = y
  })
  return ki
}

/** A polyline as one `M` and relative steps: a separator only where the next number does not start with a minus sign. */
function vonalAdat(pontok: readonly (readonly [number, number])[]): string {
  let ki = ''
  let px = 0
  let py = 0
  pontok.forEach(([x, y], i) => {
    if (i === 0) {
      const sy = szam(y)
      ki = `M${szam(x)}${sy.startsWith('-') ? '' : ' '}${sy}l`
    } else {
      const sx = szam(x - px)
      const sy = szam(y - py)
      ki += `${i === 1 || sx.startsWith('-') ? '' : ' '}${sx}${sy.startsWith('-') ? '' : ' '}${sy}`
    }
    px = x
    py = y
  })
  return ki
}

export interface PoszterRajz {
  w: number
  h: number
  /** The clean line: the machine's true samples, one point each. */
  vonal: string
  /** The dust, by the part of the signal it belongs to: raw (small, large), strays, clean. */
  nyers1: string
  nyers2: string
  szorvany: string
  tiszta: string
  /** Specks over the whole picture, very dim. */
  finom: string
  /** The out-of-focus discs. */
  boke: readonly { x: number; y: number; r: number; o: number }[]
  /** The page outline's rounded outlines (dotted by the stylesheet) and the mosaic's lit cells. */
  keret: readonly { x: number; y: number; w: number; h: number; r: number }[]
  cellak: readonly { x: number; y: number; w: number; h: number; o: number }[]
  /** Where the three captions stand, in percent of the width (the left edge of each station). */
  cimkeX: readonly [number, number, number]
}

/** The poster for a series of true samples (oldest first). */
export function poszterRajz(ertekek: readonly number[]): PoszterRajz {
  const n = ertekek.length
  if (n < 2) throw new Error('poszterRajz: the series needs at least two samples')
  const min = Math.min(...ertekek)
  const max = Math.max(...ertekek)
  // the true value at u (0 oldest .. 1 newest), 0..1 between the series' extremes (the scene's `serie`)
  const serie = (u: number): number => {
    const f = Math.min(1, Math.max(0, u)) * (n - 1)
    const i0 = Math.floor(f)
    const i1 = Math.min(i0 + 1, n - 1)
    const v = mix(ertekek[i0]!, ertekek[i1]!, f - i0)
    return Math.min(1, Math.max(0, (v - min) / Math.max(max - min, 1e-3)))
  }
  // the line's height; its last stretch settles to the page outline's door (a geometry, not a value)
  const yAt = (u: number): number => mix(Y_ALAP - (serie(u) - 0.5) * 2 * AMP, Y_ALAP, sm(0.9, 1, u))
  const sigma = (u: number): number => (0.012 + 0.9 * SZORAS * (1 - sm(0.03, 0.7, u))) * PH

  // the clean line: every true sample, on positions rounded once, so that the relative steps never drift
  const linia: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    linia.push([Math.round(mix(X0, X1, u) * 10) / 10, Math.round(yAt(u) * 10) / 10])
  }

  // the dust (the scene's mode 0 with the clock at 0)
  const nyers1: [number, number][] = []
  const nyers2: [number, number][] = []
  const szorvany: [number, number][] = []
  const tiszta: [number, number][] = []
  for (let id = 0; id < POR_DB; id++) {
    const u = Math.pow(h1(id * 9 + 1), 1.3)
    const g = (h1(id * 9 + 2) + h1(id * 9 + 3) + h1(id * 9 + 4) - 1.5) * 2
    const sg = sigma(u)
    const nyers = 1 - sm(0.1, 0.6, u)
    const szoras = h1(id * 9 + 5) <= 0.2 * nyers
    const dy = szoras ? (h1(id * 9 + 6) - 0.5) * 2 * (AMP + sg) : g * sg
    const dx = (h1(id * 9 + 7) - 0.5) * 0.05 * nyers * PH
    const x = mix(X0, X1, u) + dx
    const y = yAt(u) + dy
    const tisztasag = sm(0.36, 0.74, u)
    const halvany = sm(0, 0.035, u) * (1 - sm(0.965, 1, u))
    if (halvany < 0.35 || y < 6 || y > PH - 6 || x < -6 || x > PW + 6) continue
    const meret = 1.7 + 1.7 * h1(id * 9 + 8)
    if (szoras) szorvany.push([x, y])
    else if (tisztasag > 0.5) tiszta.push([x, y])
    else (meret < 2.6 ? nyers1 : nyers2).push([x, y])
  }

  // the page outline: the scene's own shapes in the outline's box
  const keret: PoszterRajz['keret'][number][] = []
  const cellak: PoszterRajz['cellak'][number][] = []
  for (const a of ALAKOK) {
    if (a[5] === 0) {
      keret.push({ x: Math.round((KX + a[0] * KW) * 10) / 10, y: Math.round((KY + a[1] * KW) * 10) / 10, w: Math.round(a[2] * KW * 10) / 10, h: Math.round(a[3] * KW * 10) / 10, r: Math.round(a[4] * KW * 10) / 10 })
    } else {
      const cols = 7
      const rows = 5
      const cw = (a[2] * KW) / cols
      const ch = (a[3] * KW) / rows
      for (let c = 0; c < cols * rows; c++) {
        if (h1(c * 13 + 77) < 0.4) continue // the scene's lit cells
        const cx = c % cols
        const cy = Math.floor(c / cols)
        cellak.push({
          x: Math.round((KX + a[0] * KW + cx * cw + cw * 0.2) * 10) / 10,
          y: Math.round((KY + a[1] * KW + cy * ch + ch * 0.2) * 10) / 10,
          w: Math.round(cw * 0.6 * 10) / 10,
          h: Math.round(ch * 0.6 * 10) / 10,
          o: Math.round(Math.min(1, 0.55 + 0.9 * h1(c * 13 + 79)) * 100) / 100,
        })
      }
    }
  }

  // the out-of-focus discs and the fine specks (the scene's modes 3 and 4)
  const boke = Array.from({ length: BOKE_DB }, (_, id) => ({
    x: Math.round(h1(id * 5 + 1) * PW),
    y: Math.round(h1(id * 5 + 3) * PH * 0.9),
    r: Math.round(14 + 26 * h1(id * 5 + 6)),
    o: Math.round((0.035 + 0.05 * h1(id * 5 + 5)) * 1000) / 1000,
  }))
  const finom = Array.from({ length: FINOM_DB }, (_, id) => [h1(id * 3 + 1) * PW, h1(id * 3 + 3) * PH] as [number, number])

  return {
    w: PW,
    h: PH,
    vonal: vonalAdat(linia),
    nyers1: pontok(nyers1),
    nyers2: pontok(nyers2),
    szorvany: pontok(szorvany),
    tiszta: pontok(tiszta),
    finom: pontok(finom),
    boke,
    keret,
    cellak,
    cimkeX: [0, (mix(X0, X1, 0.55) / PW) * 100, (KX / PW) * 100],
  }
}

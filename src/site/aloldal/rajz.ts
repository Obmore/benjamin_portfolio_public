// The subpages' pictures from the world (concept B "Állókép", owner's choice 2026-12-07): pure functions that run at build time and return the path data of inline SVGs, so the pictures cost no
// request, are no LCP candidate and paint themselves from the page's tokens (./Vilagkep.tsx, ./aloldal.css). Like the home page's poster (src/site/fooldal/poszter-rajz.ts): no
// randomness at run time, every build gives the same picture. Dots are zero-length strokes with round caps ("M x y h0"), drawn at a fixed pixel size by non-scaling strokes, so they stay dust at
// any width. What is a measurement and what is look: the machine trace on /munkaim/ is all 480 real samples of the demo machine (src/content/mintak.ts); every dust speck, bokeh disc and grid
// line is look, not data.

/** A small deterministic generator (mulberry32): the same seed gives the same picture in every build. */
function general(mag: number): () => number {
  let s = mag | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** An approximately normal deviate in about -2..2 (the sum of four uniform ones). */
function gauss(r: () => number): number {
  return (r() + r() + r() + r() - 2) / 2
}

const k = (n: number) => Math.round(n).toString()
const pont = (x: number, y: number) => `M${k(x)} ${k(y)}h0`

/** Dust specks in a band around y0 (standard deviation sd) between x0 and x1. */
function porSav(r: () => number, db: number, y0: number, sd: number, x0: number, x1: number): string {
  let d = ''
  for (let i = 0; i < db; i++) d += pont(x0 + r() * (x1 - x0), y0 + sd * gauss(r))
  return d
}

/**
 * The world's floor: lines towards one vanishing point and cross lines that crowd towards the horizon. A line that would leave the box at a side ends on that side, so no part of the
 * picture lies outside its box (the large-font check counts every box past the page's edge: e2e/kontraszt-nagy-betu.spec.ts).
 */
function racs(w: number, h: number, horizont: number, vx: number, sugarak: number, sorok: number): string {
  let d = ''
  for (let i = -sugarak; i <= sugarak; i++) {
    const x0 = vx + i * 8
    const x1 = vx + i * (w / sugarak) * 1.25
    const xv = Math.min(w, Math.max(0, x1))
    const yv = x1 === x0 ? h : horizont + ((h - horizont) * (xv - x0)) / (x1 - x0)
    d += `M${k(x0)} ${k(horizont)}L${k(xv)} ${k(yv)}`
  }
  for (let j = 1; j <= sorok; j++) {
    const y = horizont + (h - horizont) * Math.pow(j / sorok, 1.9)
    d += `M0 ${k(y)}H${k(w)}`
  }
  return d
}

export interface Korong {
  x: number
  y: number
  r: number
  o: number
}

/** The ground behind every subpage: the world's dust (three sizes) and its bokeh discs, in a 1600 x 1000 box that the page covers (slice). */
export interface TalajRajz {
  w: number
  h: number
  finom: string
  kozep: string
  fenyes: string
  boke: readonly Korong[]
}

export function talajRajz(): TalajRajz {
  const r = general(7)
  const w = 1600
  const h = 1000
  // two thirds of the dust drifts in a soft band near the top (where the world's signal runs on the home page), the rest is spread thin
  const csoport = (db: number, savban: number) => {
    let d = ''
    for (let i = 0; i < db; i++) {
      const x = r() * w
      const y = r() < savban ? h * (0.16 + 0.06 * Math.sin((x / w) * 5.2) + 0.11 * gauss(r)) : r() * h
      d += pont(x, y)
    }
    return d
  }
  const boke: Korong[] = [
    [1180, 120, 46], [1330, 260, 30], [980, 70, 22], [1460, 90, 58], [230, 300, 34], [120, 140, 20], [760, 210, 26], [1500, 520, 40], [60, 700, 52], [1240, 820, 36],
  ].map(([x, y, rr]) => ({ x: x!, y: y!, r: rr!, o: Math.round((0.05 + r() * 0.09) * 100) / 100 }))
  return { w, h, finom: csoport(230, 0.6), kozep: csoport(130, 0.7), fenyes: csoport(50, 0.8), boke }
}

/** /megrendeles/: the Bizalom stop's rail (a lit line on the world's floor with ring markers, a small ring over each on a stem, a faint reflection), one marker per jump target. */
export interface SinRajz {
  w: number
  h: number
  racs: string
  horizont: number
  por: string
  por2: string
  vonal: { x0: number; x1: number; y: number }
  tukorY: number
  /** The markers' x in the box (the page places each link over its marker by the same fraction of the width). */
  jelolok: readonly number[]
}

export function sinRajz(db: number): SinRajz {
  const r = general(11)
  const w = 1200
  const h = 250
  const horizont = 124
  const y = 112
  const x0 = 110
  const x1 = 1090
  const jelolok = Array.from({ length: db }, (_, i) => Math.round(x0 + 80 + i * ((x1 - x0 - 160) / Math.max(1, db - 1))))
  return {
    w,
    h,
    racs: racs(w, h, horizont, 600, 30, 8),
    horizont,
    por: porSav(r, 420, y, 14, x0 - 40, x1 + 40),
    por2: porSav(r, 160, y - 40, 50, 0, w),
    vonal: { x0, x1, y },
    tukorY: 2 * horizont - y + 70,
    jelolok,
  }
}

/** /munkaim/: the demo machine's spindle temperature, all 480 real samples, as the world's lit trace over its floor, with its highest and lowest reading marked (the world's own labels). */
export interface GepadatRajz {
  w: number
  h: number
  racs: string
  vonal: string
  por: string
  csucs: { i: number; x: number; y: number }
  melypont: { i: number; x: number; y: number }
}

export function gepadatRajz(ertekek: readonly number[]): GepadatRajz {
  if (ertekek.length < 2) throw new Error('gepadatRajz: legalább két minta kell')
  const r = general(5)
  const w = 1200
  const h = 420
  const min = Math.min(...ertekek)
  const max = Math.max(...ertekek)
  const X = (i: number) => 60 + i * (1080 / (ertekek.length - 1))
  const Y = (v: number) => 250 - ((v - min) / (max - min || 1)) * 170
  // one decimal: the trace must keep every sample's own height (at 1 px a step of 0.1 °C would vanish)
  const t = (n: number) => (Math.round(n * 10) / 10).toString()
  const vonal = ertekek.map((v, i) => `${i ? 'L' : 'M'}${t(X(i))} ${t(Y(v))}`).join('')
  let por = ''
  for (let i = 0; i < 520; i++) {
    const j = Math.floor(r() * ertekek.length)
    por += pont(X(j) + 6 * gauss(r), Y(ertekek[j]!) + 22 * gauss(r))
  }
  const ic = ertekek.indexOf(max)
  const im = ertekek.indexOf(min)
  return {
    w,
    h,
    racs: racs(w, h, 300, 640, 22, 7),
    vonal,
    por,
    csucs: { i: ic, x: X(ic), y: Y(max) },
    melypont: { i: im, x: X(im), y: Y(min) },
  }
}

/** The legal pages and 404: the raw signal's dust that settles into a clean line from left to right (the opening's "01 · JEL"), a band under the heading. */
export interface PorSavRajz {
  w: number
  h: number
  por: string
  vonal: string
}

export function porSavRajz(): PorSavRajz {
  const r = general(21)
  const w = 1200
  const h = 160
  const zaj = (x: number) => Math.max(0, 1 - (x / w) * 1.15)
  let por = ''
  for (let i = 0; i < 700; i++) {
    const x = r() * w
    por += pont(x, 80 + (8 + 55 * zaj(x)) * gauss(r) + Math.sin(x / 23) * 10 * (1 - zaj(x)))
  }
  let vonal = ''
  for (let x = 0; x <= w; x += 6) vonal += `${x ? 'L' : 'M'}${x} ${k(80 + Math.sin(x / 23) * 10 * (1 - zaj(x)) + 30 * zaj(x) * Math.sin(x / 3.1) * Math.sin(x / 17))}`
  return { w, h, por, vonal }
}

// Builds src/site/asztal/sor-adat.ts: the home page's drawing (the motor, the small unit and the laptop, each whole and by itself), taken from the 3D model of the laptop and from motor.mjs and egyseg.mjs.
//
//   node scripts/modellek/rajz-epit.mjs [asztal.glb] [out.ts]
//
// The laptop of scripts/modellek/asztal.glb, the motor and the unit, seen from the still scene's own camera direction (jelenet/index.ts), drawn as a technical drawing with HIDDEN LINES REMOVED:
//   1. every triangle is rasterised into a depth buffer (orthographic, 4 samples per drawing unit; a screen quad is tagged);
//   2. the model's feature edges (open boundary, silhouette, crease above CREASE degrees) are walked in small steps and kept only where they are not behind a nearer surface;
//   3. 45-degree hatch lines (the drawing's "sraff") are kept only where the visible surface turns away from a fixed drawing light;
//   4. the visible runs are chained into polylines, thinned (Ramer-Douglas-Peucker) and written as SVG path data with one decimal.
// The screens are not drawn from the model's pictures: the page draws the laptop's interface and the unit's mark itself (sor.ts); this script only passes the affine map of each screen quad.
// Output is deterministic (no random numbers) and committed; nothing runs it at build time.
// Size is the point: the drawing is inlined in the home page's HTML, so SIZE_BUDGET below fails the script when the data gets too big.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const glb = args[0] ?? path.join(here, 'asztal.glb')
const tsOut = args[1] ?? path.join(here, '../../src/site/asztal/sor-adat.ts')

// ---------------------------------------------------------------- knobs
/** The drawing's box (SVG units): the objects are fitted into X0..X1 x Y0..Y1 (the page places each of them itself, sor.css). */
const KERET = { x0: 60, x1: 900, y0: 150, y1: 770 }
const SS = 4 // buffer samples per drawing unit
const CREASE = 40 // degrees between two faces: a crease edge
const RESZ_KONTUR = 1.2 // an outline run shorter than this (drawing units) is dropped
const RESZ_EL = 2.2 // the same for a crease run
const RDP = 0.28 // simplification tolerance, drawing units
const HAJSZAL_U = 14 // a crease chain whose extent is below this (drawing units) is a detail: the finest pen
const HAT_KOZ = 7 // distance between hatch lines (drawing units, measured across them)
const FENY = norm([0.8, 2.0, 0.5]) // direction TOWARDS the fixed drawing light (world)
const ARNYEK = 0.3 // a visible face with n . FENY below this is hatched
const ZBIAS = 0.0012 // metres: an edge sample this much behind the surface still counts as on it
const SIZE_BUDGET = 48 * 1024 // bytes of path data

function norm(v) {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

// ---------------------------------------------------------------- reading the model
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(glb)
/** @type {{ nev: string, resz: 'weboldal'|'mernoki', kep: boolean, p: Float64Array, i: Uint32Array, uv: Float32Array|null }[]} (laptop parts l_*, plotter parts g_*) */
const dok = []
for (const node of doc.getRoot().listNodes()) {
  const M = node.getWorldMatrix()
  const mesh = node.getMesh()
  if (!mesh) continue
  const nev = node.getName()
  if (!/^[lg]_/.test(nev)) continue
  for (const prim of mesh.listPrimitives()) {
    const P = prim.getAttribute('POSITION')
    const I = prim.getIndices()
    const UV = prim.getAttribute('TEXCOORD_0')
    const db = P.getCount()
    const p = new Float64Array(db * 3)
    const v = [0, 0, 0]
    for (let k = 0; k < db; k++) {
      P.getElement(k, v)
      p[k * 3] = M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12]
      p[k * 3 + 1] = M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13]
      p[k * 3 + 2] = M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]
    }
    let uv = null
    if (UV) {
      uv = new Float32Array(db * 2)
      const t = [0, 0]
      for (let k = 0; k < db; k++) {
        UV.getElement(k, t)
        uv[k * 2] = t[0]
        uv[k * 2 + 1] = t[1]
      }
    }
    dok.push({ nev, resz: nev.startsWith('l_') ? 'weboldal' : 'mernoki', kep: /^(l_kepernyo|g_lap)$/.test(nev), p, i: Uint32Array.from(I.getArray()), uv })
  }
}

// ---------------------------------------------------------------- the view: the scene's own camera direction (src/vilag/index.ts: position (-1.25, 1.35, 2.1) looking at the objects' centre)
const mn = [Infinity, Infinity, Infinity]
const mx = [-Infinity, -Infinity, -Infinity]
for (const d of dok) {
  for (let k = 0; k < d.p.length; k += 3) for (let a = 0; a < 3; a++) {
    mn[a] = Math.min(mn[a], d.p[k + a])
    mx[a] = Math.max(mx[a], d.p[k + a])
  }
}
const kozep = [0, 1, 2].map((a) => (mn[a] + mx[a]) / 2)
const elore = norm(sub(kozep, [-1.25, 1.35, 2.1])) // the way the camera looks
const jobbra = norm(cross(elore, [0, 1, 0]))
const felfele = cross(jobbra, elore)
/** world -> [x right, y up, depth (larger = farther)], metres */
const nezet = (p) => {
  const d = sub(p, kozep)
  return [dot(d, jobbra), dot(d, felfele), dot(d, elore)]
}
// fit the objects into KERET
let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity
for (const d of dok) {
  for (let k = 0; k < d.p.length; k += 3) {
    const q = nezet([d.p[k], d.p[k + 1], d.p[k + 2]])
    bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1])
  }
}
const skala = Math.min((KERET.x1 - KERET.x0) / (bx1 - bx0), (KERET.y1 - KERET.y0) / (by1 - by0)) // drawing units per metre
const ox = (KERET.x0 + KERET.x1) / 2 - ((bx0 + bx1) / 2) * skala
const oy = KERET.y1 - (KERET.y1 - KERET.y0 - (by1 - by0) * skala) / 2 + by0 * skala // y down: the lowest point sits on KERET.y1 (centred in the box)
/** world -> drawing units [x, y] and depth in metres */
const vetit = (p) => {
  const q = nezet(p)
  return [ox + q[0] * skala, oy - q[1] * skala, q[2]]
}

// ---------------------------------------------------------------- the depth buffer
const W = Math.ceil(960 * SS)
const H = Math.ceil(880 * SS)
const px = (u) => u * SS
/** The parts' depth and kind per buffer pixel (0 empty, 1 screen, 2 lit, 3 turned from the light), the parts moved by `el` (world, metres). */
function raszter(reszek, el = [0, 0, 0]) {
  const mely = new Float32Array(W * H).fill(Infinity)
  const fajta = new Uint8Array(W * H)
  for (const d of reszek) {
    const db = d.p.length / 3
    const V = new Array(db)
    for (let k = 0; k < db; k++) {
      const q = vetit([d.p[k * 3] + el[0], d.p[k * 3 + 1] + el[1], d.p[k * 3 + 2] + el[2]])
      V[k] = [px(q[0]), px(q[1]), q[2]]
    }
    for (let t = 0; t < d.i.length; t += 3) {
      const a = d.i[t], b = d.i[t + 1], c = d.i[t + 2]
      // face normal (world) -> light
      const A = [d.p[a * 3], d.p[a * 3 + 1], d.p[a * 3 + 2]]
      const B = [d.p[b * 3], d.p[b * 3 + 1], d.p[b * 3 + 2]]
      const C = [d.p[c * 3], d.p[c * 3 + 1], d.p[c * 3 + 2]]
      let n = cross(sub(B, A), sub(C, A))
      const nl = Math.hypot(...n)
      if (nl < 1e-12) continue
      n = n.map((x) => x / nl)
      // turn it towards the viewer for the shade test (the model may be wound either way)
      if (dot(n, elore) > 0) n = n.map((x) => -x)
      const tip = d.kep ? 1 : dot(n, FENY) < ARNYEK ? 3 : 2
      const [x0, y0, z0] = V[a], [x1, y1, z1] = V[b], [x2, y2, z2] = V[c]
      const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)))
      const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)))
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
      if (Math.abs(den) < 1e-9) continue
      for (let y = miny; y <= maxy; y++) {
        for (let x = minx; x <= maxx; x++) {
          const sx = x + 0.5, sy = y + 0.5
          const l0 = ((y1 - y2) * (sx - x2) + (x2 - x1) * (sy - y2)) / den
          const l1 = ((y2 - y0) * (sx - x2) + (x0 - x2) * (sy - y2)) / den
          const l2 = 1 - l0 - l1
          if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue
          const z = l0 * z0 + l1 * z1 + l2 * z2
          const o = y * W + x
          if (z < mely[o]) {
            mely[o] = z
            fajta[o] = tip
          }
        }
      }
    }
  }
  return { mely, fajta }
}
/** The buffer in use: the lines and the hatching below are taken from it, one object at a time. */
let puffer

/** The smallest depth around a buffer pixel (a 3 x 3 look: an edge lies on the border of two pixels). */
function felszin(x, y) {
  let m = Infinity
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const xx = x + dx, yy = y + dy
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
    const z = puffer.mely[yy * W + xx]
    if (z < m) m = z
  }
  return m
}
const latszik = (u, v, z, bias = ZBIAS) => {
  const x = Math.floor(px(u)), y = Math.floor(px(v))
  if (x < 0 || y < 0 || x >= W || y >= H) return true
  // behind a screen quad only the finest tolerance counts (a logo on the back of the lid lies a few millimetres behind it)
  return z <= felszin(x, y) + (puffer.fajta[y * W + x] === 1 ? 0.0006 : bias)
}

// ---------------------------------------------------------------- feature edges
const kulcs = (x, y, z) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`
const cosCrease = Math.cos((CREASE * Math.PI) / 180)
/** Walk a segment a -> b (world) in small steps; returns runs of visible 3D points. */
function lathato(a, b, lepes = 0.5, bias = ZBIAS) {
  const pa = vetit(a), pb = vetit(b)
  const hossz = Math.hypot(pb[0] - pa[0], pb[1] - pa[1])
  const db = Math.max(1, Math.ceil((hossz * SS) / lepes))
  const futam = []
  let akt = null
  for (let s = 0; s <= db; s++) {
    const t = s / db
    const u = pa[0] + (pb[0] - pa[0]) * t
    const v = pa[1] + (pb[1] - pa[1]) * t
    const z = pa[2] + (pb[2] - pa[2]) * t
    if (latszik(u, v, z, bias)) {
      if (!akt) futam.push((akt = []))
      akt.push([u, v])
    } else akt = null
  }
  return futam
}
/** The parts' visible line runs in the buffer in use.
 *  @returns {{ resz: string, tip: 'kontur'|'el'|'hajszal', pts: number[][] }[]} */
function vonalai(reszek) {
  /** @type {Map<string, { a: number[], b: number[], n: number[][], resz: string, kep: boolean }>} */
  const elek = new Map()
  for (const d of reszek) {
    const db = d.p.length / 3
    const pt = (k) => [d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2]]
    for (let t = 0; t < d.i.length; t += 3) {
      const idx = [d.i[t], d.i[t + 1], d.i[t + 2]]
      const P3 = idx.map(pt)
      let n = cross(sub(P3[1], P3[0]), sub(P3[2], P3[0]))
      const nl = Math.hypot(...n)
      if (nl < 1e-12) continue
      n = n.map((x) => x / nl)
      for (let e = 0; e < 3; e++) {
        const a = P3[e], b = P3[(e + 1) % 3]
        const ka = kulcs(...a), kb = kulcs(...b)
        if (ka === kb) continue
        const kk = ka < kb ? `${d.nev}|${ka}|${kb}` : `${d.nev}|${kb}|${ka}`
        let r = elek.get(kk)
        if (!r) elek.set(kk, (r = { a, b, n: [], resz: d.resz, kep: d.kep, nev: d.nev }))
        r.n.push(n)
      }
    }
    void db
  }

  const futamok = []
  for (const r of elek.values()) {
    if (r.kep) continue
    const mind = r.n
    let tip = null
    if (mind.length === 1) tip = 'kontur' // open boundary
    else {
      const f0 = dot(mind[0], elore) > 0, f1b = dot(mind[1], elore) > 0
      if (f0 !== f1b) tip = 'kontur' // silhouette
      else if (dot(mind[0], mind[1]) < cosCrease) tip = 'el'
    }
    if (!tip) continue
    for (const run of lathato(r.a, r.b, 0.5, tip === 'kontur' ? 0.004 : ZBIAS)) {
      if (run.length < 2) continue
      futamok.push({ resz: r.resz, tip, pts: [run[0], run[run.length - 1]] })
    }
  }
  return futamok
}

// ---------------------------------------------------------------- the screens' affine maps (the quad's uv -> drawing units)
const kepernyok = {}
for (const d of dok) {
  if (!d.kep) continue
  // three vertices that are not collinear: solve the map (u, v) -> (x, y)
  const pts = []
  for (let k = 0; k < d.p.length / 3; k++) {
    const q = vetit([d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2]])
    pts.push({ u: d.uv[k * 2], v: d.uv[k * 2 + 1], x: q[0], y: q[1] })
  }
  const [p0, p1, p2] = [pts[0], pts.find((p) => p.u !== pts[0].u && p.v === pts[0].v) ?? pts[1], pts.find((p) => p.v !== pts[0].v && p.u === pts[0].u) ?? pts[2]]
  const a = (p1.x - p0.x) / (p1.u - p0.u), b = (p1.y - p0.y) / (p1.u - p0.u)
  const c = (p2.x - p0.x) / (p2.v - p0.v), dd = (p2.y - p0.y) / (p2.v - p0.v)
  const e = p0.x - a * p0.u - c * p0.v, ff = p0.y - b * p0.u - dd * p0.v
  kepernyok[d.nev] = [a, b, c, dd, e, ff].map((x) => Math.round(x * 1000) / 1000)
}

// ---------------------------------------------------------------- hatching: 45 degree lines, kept where the visible surface is turned from the light
function hajlasai() {
  const hajlasok = []
  const lepes = HAT_KOZ * Math.SQRT2 // distance along the x axis between two lines that are HAT_KOZ apart
  for (let c = -H / SS; c < W / SS + H / SS; c += lepes) {
    // line: x - y = c (drawing units) -> goes right-up on the page (y down), i.e. a "/" line
    let akt = null
    const n = Math.ceil(Math.max(W, H) * 1.5)
    for (let st = 0; st <= n; st++) {
      const bx = Math.floor(c * SS + st * 0.7071)
      const by = H - 1 - Math.floor(st * 0.7071)
      const ok = bx >= 0 && bx < W && by >= 0 && by < H && puffer.fajta[by * W + bx] === 3
      if (ok) {
        if (!akt) hajlasok.push((akt = [[bx / SS, by / SS], [bx / SS, by / SS]]))
        else akt[1] = [bx / SS, by / SS]
      } else akt = null
    }
  }
  const sraff = []
  for (const [a, b] of hajlasok) {
    // thin by length: each run is one stroke
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) continue
    sraff.push(`M${kerek(a[0])} ${kerek(a[1])}L${kerek(b[0])} ${kerek(b[1])}`)
  }
  return sraff
}

// ---------------------------------------------------------------- chain and thin
const kerek = (n) => Math.round(n * 10) / 10
function lanc(szegmensek) {
  // join segments that share an end point (to 0.15 unit) into polylines
  const ho = new Map()
  const kulcsP = (p) => `${Math.round(p[0] / 0.15)},${Math.round(p[1] / 0.15)}`
  const lista = szegmensek.map((s) => ({ s, hasznalt: false }))
  for (const sg of lista) for (const p of [sg.s.pts[0], sg.s.pts[1]]) {
    const k = kulcsP(p)
    if (!ho.has(k)) ho.set(k, [])
    ho.get(k).push(sg)
  }
  const ki = []
  for (const sg of lista) {
    if (sg.hasznalt) continue
    sg.hasznalt = true
    let lanc2 = [sg.s.pts[0], sg.s.pts[1]]
    for (const irany of [1, 0]) {
      for (;;) {
        const vege = irany ? lanc2[lanc2.length - 1] : lanc2[0]
        const jelolt = (ho.get(kulcsP(vege)) ?? []).find((x) => !x.hasznalt && x.s.tip === sg.s.tip && x.s.resz === sg.s.resz)
        if (!jelolt) break
        jelolt.hasznalt = true
        const [p, q] = jelolt.s.pts
        const kp = kulcsP(vege)
        const kov = kulcsP(p) === kp ? q : p
        if (irany) lanc2.push(kov)
        else lanc2.unshift(kov)
      }
    }
    ki.push({ resz: sg.s.resz, tip: sg.s.tip, pts: lanc2 })
  }
  return ki
}
function rdp(pts, tol) {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]]
  let dm = 0, im = 0
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / l
    if (d > dm) { dm = d; im = i }
  }
  if (dm <= tol) return [a, b]
  return [...rdp(pts.slice(0, im + 1), tol).slice(0, -1), ...rdp(pts.slice(im), tol)]
}
const hossz = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)
function utAdat(pts) {
  // relative moves after the first absolute move: shorter numbers
  let s = `M${kerek(pts[0][0])} ${kerek(pts[0][1])}`
  let px0 = kerek(pts[0][0]), py0 = kerek(pts[0][1])
  for (let i = 1; i < pts.length; i++) {
    const x = kerek(pts[i][0]), y = kerek(pts[i][1])
    s += `l${kerek(x - px0)} ${kerek(y - py0)}`
    px0 = x; py0 = y
  }
  return s.replace(/ -/g, '-').replace(/l0 /g, 'v').replace(/(l-?[\d.]+) 0(?![\d.])/g, (m, a) => 'h' + a.slice(1))
}

/** The runs as path data, by part and pen. */
function utak(lista) {
  const ki = { weboldal: {}, mernoki: {} }
  for (const ch of lanc(lista)) {
    const egyszeru = rdp(ch.pts, RDP)
    let tip = ch.tip
    if (tip === 'el') {
      const xs = egyszeru.map((q) => q[0]), ys = egyszeru.map((q) => q[1])
      if (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < HAJSZAL_U) tip = 'hajszal'
    }
    if (hossz(egyszeru) < (tip === 'kontur' ? RESZ_KONTUR : tip === 'hajszal' ? 3.5 : RESZ_EL)) continue
    ;(ki[ch.resz][tip] ??= []).push(utAdat(egyszeru))
  }
  return ki
}

// ---------------------------------------------------------------- an object's outline
/** The outline of a mask of buffer pixels as closed path data (even-odd), islands under `kicsi` square units dropped. */
function korvonal(maszk, kicsi = 2) {
  // the border between a pixel inside and one outside, walked with the inside on the right
  const kov = new Map()
  const bent = (x, y) => x >= 0 && y >= 0 && x < W && y < H && maszk[y * W + x]
  const csucs = (x, y) => y * (W + 1) + x
  const el = (a, b) => (kov.has(a) ? kov.get(a).push(b) : kov.set(a, [b]))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!maszk[y * W + x]) continue
    if (!bent(x, y - 1)) el(csucs(x, y), csucs(x + 1, y))
    if (!bent(x + 1, y)) el(csucs(x + 1, y), csucs(x + 1, y + 1))
    if (!bent(x, y + 1)) el(csucs(x + 1, y + 1), csucs(x, y + 1))
    if (!bent(x - 1, y)) el(csucs(x, y + 1), csucs(x, y))
  }
  let ki = ''
  for (const kezd of kov.keys()) {
    while (kov.get(kezd)?.length) {
      const hurok = [kezd]
      let p = kov.get(kezd).pop()
      while (p !== kezd) {
        hurok.push(p)
        p = kov.get(p).pop()
      }
      const pts = hurok.map((q) => [(q % (W + 1)) / SS, Math.floor(q / (W + 1)) / SS])
      let ter = 0
      pts.forEach(([x, y], i) => {
        const [x1, y1] = pts[(i + 1) % pts.length]
        ter += (x * y1 - x1 * y) / 2
      })
      if (Math.abs(ter) < kicsi) continue
      // a loop has no ends to keep: thin its two halves from the first point to the farthest one
      const tav = pts.map(([x, y]) => Math.hypot(x - pts[0][0], y - pts[0][1]))
      const f = tav.indexOf(Math.max(...tav))
      const vekony = [...rdp(pts.slice(0, f + 1), RDP).slice(0, -1), ...rdp([...pts.slice(f), pts[0]], RDP).slice(0, -1)]
      ki += utAdat(vekony) + 'z'
    }
  }
  return ki
}
// ---------------------------------------------------------------- every object by itself (src/site/asztal/sor-adat.ts)
const { motor } = await import('./motor.mjs')
const { egyseg } = await import('./egyseg.mjs')
const e = egyseg()
const m = motor()
const fok = (-24 * Math.PI) / 180, S = 1.45
const forgat = ([x, y, z]) => [(x * Math.cos(fok) + z * Math.sin(fok)) * S - 0.1, y * S, (-x * Math.sin(fok) + z * Math.cos(fok)) * S + 0.1]
const fordit = (q) => { const p = new Float64Array(q.length); for (let k = 0; k < p.length; k += 3) p.set(forgat([q[k], q[k + 1], q[k + 2]]), k); return p }
const targy = (reszek, resz) => {
  puffer = raszter(reszek)
  const maszk = puffer.mely.map((z) => (z < Infinity ? 1 : 0))
  let [x0, y0, x1, y1] = [W, H, 0, 0]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (maszk[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return { sziluett: korvonal(maszk), sraff: hajlasai(), vonal: utak(vonalai(reszek))[resz], doboz: [x0, y0, x1, y1].map((v) => kerek(v / SS)) }
}
const pont = (q) => vetit(q).slice(0, 2).map(kerek)
// the ribs that face the viewer, from the lowest up
const bordak = m.bordak
  .map((b) => ({ ...b, n: sub(forgat(b.n), forgat([0, 0, 0])), q: b.sarok.map((s) => vetit(forgat(s))) }))
  .filter((b) => dot(b.n, elore) < -0.02)
  .sort((a, b) => b.q[0][1] - a.q[0][1])
  .map((b) => 'M' + b.q.map((q) => `${kerek(q[0])} ${kerek(q[1])}`).join('L') + 'z')
// one metre of the ground's x and z axes on the drawing
const O = vetit([0, 0, 0])
const talaj = [[1, 0, 0], [0, 0, 1]].flatMap((v) => { const q = vetit(v); return [q[0] - O[0], q[1] - O[1]] }).map((v) => Math.round(v * 100) / 100)
// a face as a matrix over the unit square, from its top left, top right and bottom left corner
const lapja = (l) => { const [a, b, c] = l.map((q) => vetit(forgat(q))); return [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]].map((v) => Math.round(v * 1000) / 1000) }
const sor = {
  motor: { ...targy([{ nev: 'g_motor', resz: 'mernoki', kep: false, p: fordit(m.p), i: m.i, uv: null }], 'mernoki'), bordak, kabel: pont(forgat(m.erzekelo)) },
  egyseg: { ...targy([{ nev: 'g_egyseg', resz: 'mernoki', kep: false, p: fordit(e.p), i: e.i, uv: null }], 'mernoki'), be: pont(forgat(e.be)), ki: pont(forgat(e.ki)), kepernyo: lapja(e.lap) },
  laptop: { ...targy(dok.filter((d) => d.resz === 'weboldal'), 'weboldal'), kepernyo: kepernyok.l_kepernyo },
  talaj,
}
const meret = Buffer.byteLength(JSON.stringify(sor))
if (meret > SIZE_BUDGET) {
  console.error(`over the size budget: ${meret} bytes of ${SIZE_BUDGET}`)
  process.exit(1)
}
fs.writeFileSync(tsOut, `// GENERATED by scripts/modellek/rajz-epit.mjs from scripts/modellek/asztal.glb, motor.mjs and egyseg.mjs: the home page's three objects, each whole and by itself (hidden lines removed). Do not edit by hand; DESIGN.md section 4b.
// Path data: M start, then relative l/h/v runs.
export interface SorTargy { sziluett: string; sraff: readonly string[]; vonal: Readonly<Record<string, readonly string[]>>; doboz: readonly number[] }
export const SOR: {
/** kabel: where its cable starts; bordak: the ribs that face the viewer, from the lowest up. */
motor: SorTargy & { bordak: readonly string[]; kabel: readonly number[] }
/** be, ki: its two cable glands; kepernyo: its lid's face, as the laptop's screen. */
egyseg: SorTargy & { be: readonly number[]; ki: readonly number[]; kepernyo: readonly number[] }
laptop: SorTargy & { kepernyo: readonly number[] }
/** One metre of the ground's x and z axes: [xx, xy, zx, zy]. */
talaj: readonly number[]
} = ${JSON.stringify(sor)}
`)
console.log(`wrote ${tsOut} (${(fs.statSync(tsOut).size / 1024).toFixed(1)} KiB)`, sor.motor.doboz, sor.laptop.doboz, sor.egyseg.doboz, bordak.length, talaj)

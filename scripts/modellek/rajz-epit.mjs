// Builds src/site/asztal/rajz-adat.ts: the home page's line drawing (the phone and no-3D picture), taken from the 3D workbench's own model.
//
//   node scripts/modellek/rajz-epit.mjs [asztal.glb] [out.ts] [--svg preview.svg]
//
// The same objects as public/vilag/asztal.glb, seen from the scene's own camera direction, drawn as a technical drawing with HIDDEN LINES REMOVED:
//   1. every triangle is rasterised into a depth buffer (orthographic, 4 samples per drawing unit; a screen quad is tagged);
//   2. the model's feature edges (open boundary, silhouette, crease above CREASE degrees) are walked in small steps and kept only where they are not behind a nearer surface;
//   3. 45-degree hatch lines (the drawing's "sraff") are kept only where the visible surface turns away from a fixed drawing light;
//   4. the visible runs are chained into polylines, thinned (Ramer-Douglas-Peucker) and written as SVG path data with one decimal.
// The screens are not drawn from the model's pictures: the laptop screen is the page's own picture, the instrument's screen is drawn as vector (graticule and trace) by rajz.ts;
// this script only passes the affine map of each screen quad. Output is deterministic (no random numbers) and committed; nothing runs it at build time.
// Size is the point: the drawing is inlined in the home page's HTML (the no-script and phone picture), so SIZE_BUDGET below fails the script when the data gets too big.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const flag = (n) => {
  const i = args.indexOf(n)
  if (i < 0) return null
  const v = args[i + 1]
  args.splice(i, 2)
  return v
}
const svgOut = flag('--svg')
const glb = args[0] ?? path.join(here, '../../public/vilag/asztal.glb')
const tsOut = args[1] ?? path.join(here, '../../src/site/asztal/rajz-adat.ts')

// ---------------------------------------------------------------- knobs
/** The drawing's box (SVG units): the objects are fitted into X0..X1 x Y0..Y1 (the dimension line and the balloons sit around it, rajz.ts). */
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
const SIZE_BUDGET = 70 * 1024 // bytes of path data

function norm(v) {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const f1 = (n) => Math.round(n * 10) / 10

// ---------------------------------------------------------------- reading the model
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(glb)
/** @type {{ nev: string, resz: 'weboldal'|'mernoki', kep: boolean, p: Float64Array, i: Uint32Array, uv: Float32Array|null }[]} */
const dok = []
const horgony = {}
for (const node of doc.getRoot().listNodes()) {
  const M = node.getWorldMatrix()
  if (/^a_/.test(node.getName())) horgony[node.getName()] = [M[12], M[13], M[14]]
  const mesh = node.getMesh()
  if (!mesh) continue
  const nev = node.getName()
  if (!/^[lmp]_/.test(nev)) continue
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
    dok.push({ nev, resz: nev.startsWith('l_') ? 'weboldal' : 'mernoki', kep: /^(l|m)_kepernyo$/.test(nev), p, i: Uint32Array.from(I.getArray()), uv })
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
const mely = new Float32Array(W * H).fill(Infinity)
const fajta = new Uint8Array(W * H) // 0 empty, 1 screen, 2 lit, 3 turned from the light
const px = (u) => u * SS

for (const d of dok) {
  const db = d.p.length / 3
  const V = new Array(db)
  for (let k = 0; k < db; k++) {
    const q = vetit([d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2]])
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

/** The smallest depth around a buffer pixel (a 3 x 3 look: an edge lies on the border of two pixels). */
function felszin(x, y) {
  let m = Infinity
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const xx = x + dx, yy = y + dy
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
    const z = mely[yy * W + xx]
    if (z < m) m = z
  }
  return m
}
const latszik = (u, v, z, bias = ZBIAS) => {
  const x = Math.floor(px(u)), y = Math.floor(px(v))
  if (x < 0 || y < 0 || x >= W || y >= H) return true
  // behind a screen quad only the finest tolerance counts (a logo on the back of the lid lies a few millimetres behind it)
  return z <= felszin(x, y) + (fajta[y * W + x] === 1 ? 0.0006 : bias)
}

// ---------------------------------------------------------------- feature edges
const kulcs = (x, y, z) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`
/** @type {Map<string, { a: number[], b: number[], n: number[][], resz: string, kep: boolean }>} */
const elek = new Map()
const cosCrease = Math.cos((CREASE * Math.PI) / 180)
const cosCreasePanel = Math.cos((6 * Math.PI) / 180) // the test board is a thin plate with rounded edges
for (const d of dok) {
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
      if (!r) elek.set(kk, (r = { a, b, n: [], resz: d.resz, kep: d.kep, nev: d.nev, panel: d.nev.startsWith('p_') }))
      r.n.push(n)
    }
  }
  void db
}

/** @type {{ resz: string, tip: 'kontur'|'el'|'hajszal'|'alatet', pts: number[][] }[]} */
const futamok = []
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
/** The test board is a thin plate with rounded edges: its outline is its footprint's convex hull, top and bottom (the generic edge walk breaks up on the roundings). */
const hullEk = []
{
  const lap = dok.find((d) => d.nev === 'p_lap')
  const pts = []
  let top = -Infinity
  for (let k = 0; k < lap.p.length; k += 3) top = Math.max(top, lap.p[k + 1])
  for (let k = 0; k < lap.p.length; k += 3) pts.push([lap.p[k], lap.p[k + 2]])
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => {
    const h = []
    for (const q of list) {
      while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop()
      h.push(q)
    }
    return h
  }
  const lo = half(pts), up = half([...pts].reverse())
  const hull = [...lo.slice(0, -1), ...up.slice(0, -1)]
  for (let k = 0; k < hull.length; k++) {
    const a = hull[k], b = hull[(k + 1) % hull.length]
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.002) continue
    for (const y of [top, 0]) hullEk.push([[a[0], y, a[1]], [b[0], y, b[1]]])
  }
}
for (const [a, b] of hullEk) for (const run of lathato(a, b, 0.5, 0.004)) if (run.length > 1) futamok.push({ resz: 'mernoki', tip: 'kontur', pts: [run[0], run[run.length - 1]] })
for (const r of elek.values()) {
  if (r.kep || r.nev === 'p_lap') continue
  const mind = r.n
  let tip = null
  if (mind.length === 1) tip = 'kontur' // open boundary
  else {
    const f0 = dot(mind[0], elore) > 0, f1b = dot(mind[1], elore) > 0
    if (f0 !== f1b) tip = 'kontur' // silhouette
    else if (dot(mind[0], mind[1]) < (r.panel ? cosCreasePanel : cosCrease)) tip = 'el'
  }
  if (!tip) continue
  for (const run of lathato(r.a, r.b, 0.5, tip === 'kontur' ? 0.004 : ZBIAS)) {
    if (run.length < 2) continue
    futamok.push({ resz: r.resz, tip, pts: [run[0], run[run.length - 1]] })
  }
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
const hajlasok = []
{
  const lepes = HAT_KOZ * Math.SQRT2 // distance along the x axis between two lines that are HAT_KOZ apart
  for (let c = -H / SS; c < W / SS + H / SS; c += lepes) {
    // line: x - y = c (drawing units) -> goes right-up on the page (y down), i.e. a "/" line
    let akt = null
    const n = Math.ceil(Math.max(W, H) * 1.5)
    for (let st = 0; st <= n; st++) {
      const bx = Math.floor(c * SS + st * 0.7071)
      const by = H - 1 - Math.floor(st * 0.7071)
      const ok = bx >= 0 && bx < W && by >= 0 && by < H && fajta[by * W + bx] === 3
      if (ok) {
        if (!akt) hajlasok.push((akt = [[bx / SS, by / SS], [bx / SS, by / SS]]))
        else akt[1] = [bx / SS, by / SS]
      } else akt = null
    }
  }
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

const csoportok = { weboldal: {}, mernoki: {} }
const kiad = (lista, kuszob) => {
  for (const ch of lanc(lista)) {
    const egyszeru = rdp(ch.pts, RDP)
    let tip = ch.tip
    if (tip === 'el') {
      const xs = egyszeru.map((q) => q[0]), ys = egyszeru.map((q) => q[1])
      if (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < HAJSZAL_U) tip = 'hajszal'
    }
    if (hossz(egyszeru) < kuszob(tip)) continue
    const g = (csoportok[ch.resz][tip] ??= [])
    g.push(utAdat(egyszeru))
  }
}
kiad(futamok, (tip) => (tip === 'kontur' ? RESZ_KONTUR : tip === 'hajszal' ? 3.5 : RESZ_EL))
// hatching: each run is one stroke; thin by length
{
  const lista = hajlasok.map((pts) => ({ resz: 'x', tip: 'sraff', pts }))
  const sraff = []
  for (const h of lista) {
    const [a, b] = h.pts
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) continue
    sraff.push(`M${kerek(a[0])} ${kerek(a[1])}L${kerek(b[0])} ${kerek(b[1])}`)
  }
  csoportok.sraff = sraff
}

// ---------------------------------------------------------------- cable and anchors
const kabelPont = (nev, y) => {
  const h = horgony[nev]
  return [h[0], y, h[2]]
}
const kabelUt = []
{
  const a = kabelPont('a_kabel_laptop', 0.006)
  const b = kabelPont('a_kabel_muszer_be', 0.006)
  const c = kabelPont('a_kabel_muszer_ki', 0.006)
  const d = kabelPont('a_kabel_panel', 0.006)
  const felezo = (p, q) => [(p[0] + q[0]) / 2, 0.004, (p[2] + q[2]) / 2]
  // two cables: the gold one laptop -> instrument input, the cyan one instrument output -> test board; each as a sagging polyline of the visible parts
  for (const [szin, p, q] of [['arany', a, b], ['cian', c, d]]) {
    const futam = []
    const N = 40
    let akt = null
    for (let s = 0; s <= N; s++) {
      const t = s / N
      const m = felezo(p, q)
      // a quadratic through the ends and a point on the desk
      const pt = [0, 1, 2].map((k) => (1 - t) * (1 - t) * p[k] + 2 * (1 - t) * t * m[k] + t * t * q[k])
      const v = vetit(pt)
      if (latszik(v[0], v[1], v[2])) {
        if (!akt) futam.push((akt = []))
        akt.push([v[0], v[1]])
      } else akt = null
    }
    for (const r of futam) if (r.length > 2) kabelUt.push({ szin, pts: rdp(r, 0.4) })
  }
}
const ballonok = {}
for (const r of ['weboldal', 'mernoki']) {
  const v = vetit(horgony[`a_ballon_${r}`])
  ballonok[r] = [kerek(v[0]), kerek(v[1])]
}

// ---------------------------------------------------------------- the ground (the desk's grid): lines on y = 0, kept where nothing stands on them
const alatet = []
{
  const R = 0.62
  const kozepX = 0.02, kozepZ = 0.1
  for (let g = -R; g <= R + 1e-9; g += 0.1) {
    for (const [a, b] of [
      [[kozepX + g, 0, kozepZ - R], [kozepX + g, 0, kozepZ + R]],
      [[kozepX - R, 0, kozepZ + g], [kozepX + R, 0, kozepZ + g]],
    ]) {
      for (const run of lathato(a, b, 4)) if (run.length > 1) alatet.push({ resz: 'x', tip: 'alatet', pts: [run[0], run[run.length - 1]] })
    }
  }
}
const alatetUtak = alatet.map((s) => `M${kerek(s.pts[0][0])} ${kerek(s.pts[0][1])}L${kerek(s.pts[1][0])} ${kerek(s.pts[1][1])}`)

// ---------------------------------------------------------------- write
const adat = {
  keret: [KERET.x0, KERET.y0, KERET.x1, KERET.y1],
  kepernyok,
  ballonok,
  alatet: alatetUtak,
  sraff: csoportok.sraff,
  weboldal: csoportok.weboldal,
  mernoki: csoportok.mernoki,
  kabel: kabelUt.map((k) => ({ szin: k.szin, d: utAdat(k.pts), kozep: k.pts[Math.floor(k.pts.length / 2)].map(kerek) })),
  skala: Math.round(skala * 10) / 10,
}
const meret = Buffer.byteLength(JSON.stringify([adat.alatet, adat.sraff, adat.weboldal, adat.mernoki, adat.kabel]))
console.log(`path data: ${(meret / 1024).toFixed(1)} KiB  (lines: weboldal ${Object.entries(adat.weboldal).map(([k, v]) => `${k} ${v.length}`).join(', ')}; mernoki ${Object.entries(adat.mernoki).map(([k, v]) => `${k} ${v.length}`).join(', ')}; sraff ${adat.sraff.length}; alatet ${adat.alatet.length})`)
if (meret > SIZE_BUDGET) {
  console.error(`over the size budget (${SIZE_BUDGET} bytes)`)
  if (!process.env.RAJZ_BUDGET_OFF) process.exit(1)
}
const ts = `// GENERATED by scripts/modellek/rajz-epit.mjs from public/vilag/asztal.glb: the home page's line drawing (hidden lines removed). Do not edit by hand; DESIGN.md section 4b.
// Drawing units of the home drawing's viewBox (rajz.ts). Path data: M start, then relative l/h/v runs.
export interface RajzAdat {
  keret: readonly [number, number, number, number]
  /** The affine map (matrix(a b c d e f)) of each screen quad's uv square to the drawing. */
  kepernyok: Readonly<Record<string, readonly number[]>>
  ballonok: Readonly<Record<'weboldal' | 'mernoki', readonly [number, number]>>
  alatet: readonly string[]
  sraff: readonly string[]
  weboldal: Readonly<Record<string, readonly string[]>>
  mernoki: Readonly<Record<string, readonly string[]>>
  kabel: readonly { szin: 'arany' | 'cian'; d: string; kozep: readonly [number, number] }[]
  skala: number
}
export const RAJZ: RajzAdat = ${JSON.stringify(adat)} as RajzAdat
`
fs.writeFileSync(tsOut, ts)
console.log(`wrote ${tsOut} (${(fs.statSync(tsOut).size / 1024).toFixed(1)} KiB)`)

if (svgOut) {
  const stil = `<style>svg{background:#0c0a08}path{fill:none;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}.kontur{stroke:#f4ecdd;stroke-width:1.4}.el{stroke:#f4ecdd;stroke-width:1}.hajszal{stroke:#bbaf99;stroke-width:.7}.sraff{stroke:#6d5f48;stroke-width:.7}.alatet{stroke:#3e301e;stroke-width:.7}.arany{stroke:#f2b84b;stroke-width:2}.cian{stroke:#6fd3e8;stroke-width:2}.w .kontur{stroke:#f4ecdd}</style>`
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 40 920 800" width="1380" height="1200">${stil}`
  s += `<path class="alatet" d="${adat.alatet.join('')}"/>`
  s += `<path class="sraff" d="${adat.sraff.join('')}"/>`
  for (const r of ['weboldal', 'mernoki']) for (const [tip, lista] of Object.entries(adat[r])) s += `<path class="${tip}" d="${lista.join('')}"/>`
  for (const k of adat.kabel) s += `<path class="${k.szin}" d="${k.d}"/>`
  for (const [r, p] of Object.entries(ballonok)) s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${r === 'weboldal' ? '#f2b84b' : '#6fd3e8'}"/>`
  for (const [n, m] of Object.entries(kepernyok)) s += `<polygon points="${[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => `${m[0] * u + m[2] * v + m[4]},${m[1] * u + m[3] * v + m[5]}`).join(' ')}" fill="none" stroke="${n.startsWith('l') ? '#f2b84b' : '#6fd3e8'}" stroke-width="1"/>`
  fs.writeFileSync(svgOut, s + '</svg>')
  console.log(`wrote ${svgOut}`)
}

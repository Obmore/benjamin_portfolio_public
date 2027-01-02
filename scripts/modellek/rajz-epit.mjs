// Builds src/site/asztal/rajz-adat.ts: the home page's line drawing (the phone and no-3D picture), taken from the 3D workbench's own model.
//
//   node scripts/modellek/rajz-epit.mjs [asztal.glb] [out.ts] [--svg preview.svg]
//
// The same objects as public/vilag/asztal.glb, seen from the scene's own camera direction, drawn as a technical drawing with HIDDEN LINES REMOVED:
//   1. every triangle is rasterised into a depth buffer (orthographic, 4 samples per drawing unit; a screen quad is tagged);
//   2. the model's feature edges (open boundary, silhouette, crease above CREASE degrees) are walked in small steps and kept only where they are not behind a nearer surface;
//   3. 45-degree hatch lines (the drawing's "sraff") are kept only where the visible surface turns away from a fixed drawing light;
//   4. the visible runs are chained into polylines, thinned (Ramer-Douglas-Peucker) and written as SVG path data with one decimal.
// The screens are not drawn from the model's pictures: the laptop screen is the page's own picture, the plotter's sheet is its picture too (public/work/lapterv.webp), both
// placed by rajz.ts; this script only passes the affine map of each screen quad. Output is deterministic (no random numbers) and committed; nothing runs it at build time.
// Size is the point: the drawing is inlined in the home page's HTML (the no-script and phone picture), so SIZE_BUDGET below fails the script when the data gets too big.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { csatlakozok, dugoSarkok, kabelIv } from '../../src/vilag/kabel.ts'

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
/** The plotter's model carries more edges than a phone can show (a drawing unit is 0.4 px there): of its near-parallel lines closer than this (drawing units) one stays, and a small loop
 *  (a hole, a rib) below APRO_U is left out. An outer edge always stays. The laptop's lines are not touched. */
const RITKA = 5.5
const APRO_U = 16
/** The plotter's moving parts, each a layer of its own (epul.ts moves them): the arm with the pen carriage, and the pen. */
const RETEGEK = { szan: 'g_szan', toll: 'g_toll' }
/** The arm's travel in the plan's drawing, as places of the pen along the sheet's u (src/site/asztal/epul.ts, TERV.x0 and x1 over the sheet's 1400 px); the model rests at NYUG_U. */
const UT_U = [390 / 1400, 1310 / 1400]
const NYUG_U = 995 / 1400
/** How far a layer's cut-out reaches past the part's edge, drawing units: half an outline on the smallest drawing (1.4 px where a unit is 0.3 px). */
const KITER = 2.5
/** The most samples (SS x SS to a square drawing unit) that may stand both before and behind a moving layer. */
const VITAS_MAX = 400
/** The pen's lift in the model (plotter.mjs, UP, times the group's scale 1.3 in epit.mjs), metres. */
const TOLL_EMEL = 0.012 * 1.3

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
const horgony = {}
/** The machines' turn on the desk (radians, about y). */
const fordul = {}
for (const node of doc.getRoot().listNodes()) {
  const M = node.getWorldMatrix()
  if (/^(laptop|gep)$/.test(node.getName())) fordul[node.getName()] = 2 * Math.atan2(node.getRotation()[1], node.getRotation()[3])
  if (/^a_/.test(node.getName())) horgony[node.getName()] = [M[12], M[13], M[14]]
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
    dok.push({ nev, resz: nev.startsWith('l_') ? 'weboldal' : 'mernoki', kep: /^(l_kepernyo|g_lap)$/.test(nev), p, i: Uint32Array.from(I.getArray()).slice(0, prim.getExtras().rajzig), uv }) // (rajzig: small parts after it are for the 3D scene only, cad-be.mjs)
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
/** The parts that stand still, and the buffer in use: the lines and the hatching below are taken from it (the still parts first, then each moving layer by itself, so that nothing it
 *  covers at rest is missing when it moves away). */
const mozgo = (d) => Object.values(RETEGEK).includes(d.nev)
const allo = dok.filter((d) => !mozgo(d))
const alloPuffer = raszter(allo)
let puffer = alloPuffer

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
/** Walk a segment a -> b (world) in small steps; returns runs of visible 3D points. `elso`: for a silhouette, the third corner of its face turned to the viewer. The surface falls away steeply
 *  beside such an edge, so its own depth there says little; the edge also shows where nothing nearer stands just outside it. */
function lathato(a, b, lepes = 0.5, bias = ZBIAS, elso = null) {
  const pa = vetit(a), pb = vetit(b)
  let ki = null
  if (elso) {
    const pc = vetit(elso)
    const [ex, ey] = [pb[0] - pa[0], pb[1] - pa[1]]
    const l = Math.hypot(ex, ey) || 1
    const old = Math.sign(ex * (pc[1] - pa[1]) - ey * (pc[0] - pa[0])) || 1
    ki = [(old * ey * 1.6) / l / SS, (-old * ex * 1.6) / l / SS]
  }
  const kivul = (u, v, z) => {
    const x = Math.floor(px(u + ki[0])), y = Math.floor(px(v + ki[1]))
    return x < 0 || y < 0 || x >= W || y >= H || z <= puffer.mely[y * W + x] + (puffer.fajta[y * W + x] === 1 ? 0.0006 : 0.002)
  }
  const hossz = Math.hypot(pb[0] - pa[0], pb[1] - pa[1])
  const db = Math.max(1, Math.ceil((hossz * SS) / lepes))
  const futam = []
  let akt = null
  for (let s = 0; s <= db; s++) {
    const t = s / db
    const u = pa[0] + (pb[0] - pa[0]) * t
    const v = pa[1] + (pb[1] - pa[1]) * t
    const z = pa[2] + (pb[2] - pa[2]) * t
    if (latszik(u, v, z, bias) || (ki && kivul(u, v, z))) {
      if (!akt) futam.push((akt = []))
      akt.push([u, v])
    } else akt = null
  }
  return futam
}
/** The parts' visible line runs in the buffer in use.
 *  @returns {{ resz: string, tip: 'kontur'|'el'|'hajszal'|'alatet', pts: number[][] }[]} */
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
        if (!r) elek.set(kk, (r = { a, b, n: [], h: [], resz: d.resz, kep: d.kep, nev: d.nev }))
        r.n.push(n)
        r.h.push(P3[(e + 2) % 3])
      }
    }
    void db
  }

  const futamok = []
  for (const r of elek.values()) {
    if (r.kep) continue
    const mind = r.n
    let tip = null
    let elso = null
    if (mind.length === 1) tip = 'kontur' // open boundary
    else {
      const f0 = dot(mind[0], elore) > 0, f1b = dot(mind[1], elore) > 0
      if (f0 !== f1b) {
        tip = 'kontur' // silhouette
        elso = f0 ? r.h[1] : r.h[0]
      }
      else if (dot(mind[0], mind[1]) < cosCrease) tip = 'el'
    }
    if (!tip) continue
    for (const run of lathato(r.a, r.b, 0.5, tip === 'kontur' ? 0.004 : ZBIAS, elso)) {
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
  const l = Math.hypot(dx, dy)
  for (let i = 1; i < pts.length - 1; i++) {
    // (a chain that comes back to its start has no chord: the farthest point from the start splits it)
    const d = l < 0.2 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / l
    if (d > dm) { dm = d; im = i }
  }
  if (dm <= tol) return [a, b]
  return [...rdp(pts.slice(0, im + 1), tol).slice(0, -1), ...rdp(pts.slice(im), tol)]
}
/** Thin one machine's chains (RITKA, APRO_U): the outer edge first, then the longest; a stretch that runs beside a line already drawn is left out, and so is a stub of a cut line. Uses the buffer in use. */
function ritkit(lancok) {
  const szabad = (x, y) => {
    for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) {
      const u = Math.floor((x + a) * SS), v = Math.floor((y + b) * SS)
      if (u < 0 || v < 0 || u >= W || v >= H || puffer.mely[v * W + u] === Infinity) return true
    }
    return false
  }
  const mintak = lancok.map((ch) => {
    const m = []
    for (let i = 1; i < ch.pts.length; i++) {
      const [a, b] = [ch.pts[i - 1], ch.pts[i]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (!l) continue
      const db = Math.max(1, Math.round(l)), ir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      for (let k = m.length ? 1 : 0; k <= db; k++) m.push({ p: [a[0] + ((b[0] - a[0]) * k) / db, a[1] + ((b[1] - a[1]) * k) / db], ir })
    }
    const kint = m.filter((q) => (q.kint = szabad(...q.p))).length
    const xs = m.map((q) => q.p[0]), ys = m.map((q) => q.p[1])
    return { ch, m, kint: kint > m.length / 2, kiterjedes: Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) }
  })
  mintak.sort((a, b) => b.kint - a.kint || b.m.length - a.m.length)
  const racs = new Map()
  const cella = (x, y) => `${Math.floor(x / RITKA)},${Math.floor(y / RITKA)}`
  const ki = []
  for (const { ch, m, kint, kiterjedes } of mintak) {
    if (!kint && kiterjedes < APRO_U) continue
    const mellette = ({ p, ir }) => {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of racs.get(cella(p[0] + i * RITKA, p[1] + j * RITKA)) ?? []) {
        if (Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < RITKA && Math.abs(q.ir[0] * ir[0] + q.ir[1] * ir[1]) > 0.85) return true
      }
      return false
    }
    const futamok = []
    let akt = null
    for (const q of m) {
      if (q.kint || !mellette(q)) {
        if (!akt) futamok.push((akt = []))
        akt.push(q)
      } else akt = null
    }
    for (const f of futamok) {
      if (f.length < 2 || (!f.some((q) => q.kint) && f.length < (f.length < m.length ? APRO_U : RITKA))) continue
      for (const q of f) { const k = cella(...q.p); racs.has(k) ? racs.get(k).push(q) : racs.set(k, [q]) }
      ki.push({ ...ch, pts: f.map((q) => q.p) })
    }
  }
  return ki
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
  const lancok = lanc(lista)
  for (const ch of [...lancok.filter((c) => c.resz !== 'mernoki'), ...ritkit(lancok.filter((c) => c.resz === 'mernoki'))]) {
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
const alloVonal = utak(vonalai(allo))
const alloSraff = hajlasai()

// ---------------------------------------------------------------- cable and anchors
// the cable's shape is the scene's own (src/vilag/kabel.ts); here it is seen from the drawing's side: the visible runs of its two halves, and its two plugs as filled shapes
const [csatL, csatG] = csatlakozok(horgony.a_kabel_laptop, fordul.laptop, horgony.a_kabel_gep, fordul.gep)
const kabelUt = []
{
  const iv = kabelIv(csatL, csatG)
  const fele = (iv.length - 1) / 2
  for (const [szin, pontok] of [['arany', iv.slice(0, fele + 1)], ['cian', iv.slice(fele)]]) {
    const futam = []
    let akt = null
    for (const p of pontok) {
      const v = vetit(p)
      if (latszik(v[0], v[1], v[2])) {
        if (!akt) futam.push((akt = []))
        akt.push([v[0], v[1]])
      } else akt = null
    }
    // one path per half: the longest visible run (its first or last points may lie behind the machine's own edge)
    futam.sort((p, q) => q.length - p.length)
    kabelUt.push({ szin, pts: rdp(futam[0], 0.12) })
  }
}
/** The outline of some points on the drawing (convex hull, monotone chain). */
function burok(pk) {
  const r = [...pk].sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const fel = (lista) => {
    const h = []
    for (const p of lista) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop()
      h.push(p)
    }
    return h.slice(0, -1)
  }
  return [...fel(r), ...fel(r.reverse())]
}
const dugok = [['arany', dugoSarkok(csatL, 'laptop')], ['cian', dugoSarkok(csatG, 'gep')]].map(([szin, pk]) => ({ szin, d: utAdat(burok(pk.map((p) => vetit(p).slice(0, 2)))) + 'z' }))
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

// ---------------------------------------------------------------- the moving layers: the plotter's arm (with the pen carriage) and its pen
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
/** Where `elott` stands before the moving part somewhere on its way (the shifts `utja`), as closed path data: there the layer must not be drawn. */
function takaras(elott, reszek, utja) {
  const maszk = new Uint8Array(W * H)
  let vitas = 0
  const felette = new Uint8Array(W * H)
  for (const el of utja) {
    const { mely } = raszter(reszek, el)
    for (let o = 0; o < maszk.length; o++) {
      if (mely[o] === Infinity) continue
      if (elott[o] < mely[o] - ZBIAS) maszk[o] = 1
      else felette[o] = 1
    }
  }
  for (let o = 0; o < maszk.length; o++) if (maszk[o] && felette[o]) vitas++
  // grown by half a line's width, but not onto the part itself: along the part's own edge the outer half of its outline would show beside the cut-out
  for (let kor = 0; kor < KITER * SS; kor++) {
    const volt = maszk.slice()
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const o = y * W + x
      if (!volt[o] && !felette[o] && (volt[o - 1] || volt[o + 1] || volt[o - W] || volt[o + W])) maszk[o] = 1
    }
  }
  // a pixel both before and behind the part on its way would need a mask that moves. The arm has a few at the saddle's opening, at the far end of its way (330 samples, 20 square units); many more would show
  console.log(`  a layer's cut-out: ${maszk.reduce((a, b) => a + b, 0)} px, disputed: ${vitas} px`)
  if (vitas > VITAS_MAX) throw new Error(`${vitas} px stand both before and behind a moving layer (at most ${VITAS_MAX}): the model or the arm's way has changed`)
  return korvonal(maszk)
}
const szan = dok.filter((d) => d.nev === RETEGEK.szan)
const tollResz = dok.filter((d) => d.nev === RETEGEK.toll)
const reteg = (reszek, takar) => {
  puffer = raszter(reszek)
  return { sziluett: korvonal(puffer.mely.map((z) => (z < Infinity ? 1 : 0))), takar, sraff: hajlasai(), vonal: utak(vonalai(reszek)).mernoki }
}
// the sheet's u axis in the world: the way the arm slides
const lapU = (() => {
  const d = dok.find((x) => x.nev === 'g_lap')
  const csucs = (u, v) => {
    for (let k = 0; k < d.p.length / 3; k++) if (d.uv[k * 2] === u && d.uv[k * 2 + 1] === v) return [d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2]]
    throw new Error('the sheet has no such corner')
  }
  return sub(csucs(1, 0), csucs(0, 0))
})()
const LEPES = 48
const szanUtja = Array.from({ length: LEPES + 1 }, (_, k) => UT_U[0] + ((UT_U[1] - UT_U[0]) * k) / LEPES - NYUG_U).map((u) => lapU.map((x) => x * u))
const szanTakar = takaras(alloPuffer.mely, szan, [[0, 0, 0], ...szanUtja])
const szanPuffer = raszter(szan)
const tollTakar = takaras(szanPuffer.mely, tollResz, [0, 0.25, 0.5, 0.75, 1].map((k) => [0, -TOLL_EMEL * k, 0]))
const retegek = { szan: reteg(szan, szanTakar), toll: reteg(tollResz, tollTakar) }
puffer = alloPuffer

// ---------------------------------------------------------------- write
const adat = {
  keret: [KERET.x0, KERET.y0, KERET.x1, KERET.y1],
  kepernyok,
  ballonok,
  alatet: alatetUtak,
  sraff: alloSraff,
  weboldal: alloVonal.weboldal,
  mernoki: alloVonal.mernoki,
  ...retegek,
  tollEmel: kerek(vetit([0, 0, 0])[1] - vetit([0, TOLL_EMEL, 0])[1]),
  kabel: kabelUt.map((k) => ({ szin: k.szin, d: utAdat(k.pts), kozep: k.pts[Math.floor(k.pts.length / 2)].map(kerek) })),
  dugok,
  kabelKozep: kabelUt[0].pts.at(-1).map(kerek),
  skala: Math.round(skala * 10) / 10,
}
const meret = Buffer.byteLength(JSON.stringify([adat.alatet, adat.sraff, adat.weboldal, adat.mernoki, adat.szan, adat.toll, adat.kabel]))
console.log(`path data: ${(meret / 1024).toFixed(1)} KiB  (lines: weboldal ${Object.entries(adat.weboldal).map(([k, v]) => `${k} ${v.length}`).join(', ')}; mernoki ${Object.entries(adat.mernoki).map(([k, v]) => `${k} ${v.length}`).join(', ')}; sraff ${adat.sraff.length}; alatet ${adat.alatet.length})`)
if (meret > SIZE_BUDGET) {
  console.error(`over the size budget (${SIZE_BUDGET} bytes)`)
  if (!process.env.RAJZ_BUDGET_OFF) process.exit(1)
}
const ts = `// GENERATED by scripts/modellek/rajz-epit.mjs from public/vilag/asztal.glb: the home page's line drawing (hidden lines removed). Do not edit by hand; DESIGN.md section 4b.
// Drawing units of the home drawing's viewBox (rajz.ts). Path data: M start, then relative l/h/v runs.
/** A moving part of the plotter as a layer over the still drawing, in its rest pose: its silhouette (filled with the paper), the places where something stands before it on its way
 *  (closed path data in the still frame: the layer is not drawn there), its hatching and its lines. */
export interface RajzReteg {
  sziluett: string
  takar: string
  sraff: readonly string[]
  vonal: Readonly<Record<string, readonly string[]>>
}
export interface RajzAdat {
  keret: readonly [number, number, number, number]
  /** The affine map (matrix(a b c d e f)) of each screen quad's uv square to the drawing. */
  kepernyok: Readonly<Record<string, readonly number[]>>
  ballonok: Readonly<Record<'weboldal' | 'mernoki', readonly [number, number]>>
  alatet: readonly string[]
  sraff: readonly string[]
  weboldal: Readonly<Record<string, readonly string[]>>
  mernoki: Readonly<Record<string, readonly string[]>>
  /** The arm with the pen carriage, and the pen (its \`takar\` moves with the arm). */
  szan: RajzReteg
  toll: RajzReteg
  /** How far the pen comes down onto the sheet. */
  tollEmel: number
  kabel: readonly { szin: 'arany' | 'cian'; d: string; kozep: readonly [number, number] }[]
  /** The cable's two plugs, closed shapes. */
  dugok: readonly { szin: 'arany' | 'cian'; d: string }[]
  /** Where the two halves meet: the note's leader line ends there. */
  kabelKozep: readonly [number, number]
  skala: number
}
export const RAJZ: RajzAdat = ${JSON.stringify(adat)} as RajzAdat
`
fs.writeFileSync(tsOut, ts)
console.log(`wrote ${tsOut} (${(fs.statSync(tsOut).size / 1024).toFixed(1)} KiB)`)

if (svgOut) {
  const stil = `<style>svg{background:#eef1ef}path{fill:none;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}.kontur{stroke:#0a1a33;stroke-width:1.4}.el{stroke:#0a1a33;stroke-width:1}.hajszal{stroke:#425268;stroke-width:.7}.sraff{stroke:#78899e;stroke-width:.7}.alatet{stroke:#c2cdd0;stroke-width:.7}.arany{stroke:#b93c0f;stroke-width:2}.cian{stroke:#1d46b8;stroke-width:2}.w .kontur{stroke:#0a1a33}</style>`
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 40 920 800" width="1380" height="1200">${stil}`
  s += `<path class="alatet" d="${adat.alatet.join('')}"/>`
  s += `<path class="sraff" d="${adat.sraff.join('')}"/>`
  for (const r of ['weboldal', 'mernoki']) for (const [tip, lista] of Object.entries(adat[r])) s += `<path class="${tip}" d="${lista.join('')}"/>`
  for (const k of adat.kabel) s += `<path class="${k.szin}" d="${k.d}"/>`
  for (const k of adat.dugok) s += `<path style="fill:${k.szin === 'arany' ? '#b93c0f' : '#1d46b8'}" d="${k.d}"/>`
  for (const n of ['szan', 'toll']) s += `<path style="fill:#eef1ef" d="${adat[n].sziluett}"/><path class="sraff" d="${adat[n].sraff.join('')}"/>${Object.entries(adat[n].vonal).map(([t, l]) => `<path class="${t}" d="${l.join('')}"/>`).join('')}<path style="stroke:#b93c0f" d="${adat[n].takar}"/>`
  for (const [r, p] of Object.entries(ballonok)) s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${r === 'weboldal' ? '#b93c0f' : '#1d46b8'}"/>`
  for (const [n, m] of Object.entries(kepernyok)) s += `<polygon points="${[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => `${m[0] * u + m[2] * v + m[4]},${m[1] * u + m[3] * v + m[5]}`).join(' ')}" fill="none" stroke="${n.startsWith('l') ? '#b93c0f' : '#1d46b8'}" stroke-width="1"/>`
  fs.writeFileSync(svgOut, s + '</svg>')
  console.log(`wrote ${svgOut}`)
}

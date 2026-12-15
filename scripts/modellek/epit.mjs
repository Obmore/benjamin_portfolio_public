// Builds public/vilag/asztal.glb (the home page's 3D workbench) from the two downloaded Sketchfab models (CC BY 4.0, credit in the imprint:
// src/content/alapadatok.ts `MODELL_KOSZONET`) and the repository's own test board and screen pictures (scripts/modellek/forras/).
//
//   node scripts/modellek/epit.mjs <dir with the two models> [out.glb]
//
// The directory holds (as downloaded):
//   laptop_notebook.glb                                (Mikhail Antonov, "Laptop, notebook")
//   digital_storage_oscilloscope_akip_41251.glb        (vfrckkkf, "Digital storage oscilloscope Akip 4125/1")
//
// What it does (the changes CC BY asks us to state: the credit line says "remade for the web"):
//   - bakes every node transform, drops all textures and materials (the scene draws the objects as light, DESIGN.md section 4);
//   - laptop: the display quad is cut out and replaced by our own screen plane, the lid is opened a little further;
//   - oscilloscope: test leads, probes and stray parts removed, simplified, the screen is our own plane, a kickstand is added and the
//     instrument is tilted back so that it stands;
//   - the test board is ours, built from boxes (a plate on standoffs with a chip, two connectors, a pin header and copper pads);
//   - lays the three objects out on the desk, writes empty anchor nodes for the cable and the balloons, quantises, writes the glb.
//
// Part names (the scene code relies on them): laptop > l_test, l_kepernyo; muszer > m_test, m_kepernyo, m_lab; panel > p_*; anchors: a_kabel_*, a_ballon_*.
// (The charging pillar of the third part, "Egyedi rendszer", left the scene on 2026-12-15 with that part.)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMeshQuantization, EXTTextureWebP } from '@gltf-transform/extensions'
import { quantize, prune, dedup } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'

const here = path.dirname(fileURLToPath(import.meta.url))
const bemenet = process.argv[2]
const kimenet = process.argv[3] ?? path.join(here, '../../public/vilag/asztal.glb')
if (!bemenet) {
  console.error('usage: node scripts/modellek/epit.mjs <dir with the three models> [out.glb]')
  process.exit(2)
}
await MeshoptSimplifier.ready

const rad = (d) => (d * Math.PI) / 180

// ---------------------------------------------------------------- reading: world-space triangle soups
/** @typedef {{ nev: string, anyag: string, p: Float32Array, n: Float32Array, i: Uint32Array }} Resz */
function beolvas(doc) {
  /** @type {Resz[]} */
  const ki = []
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh) continue
    const M = node.getWorldMatrix()
    for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION')
      const N = prim.getAttribute('NORMAL')
      const I = prim.getIndices()
      const db = P.getCount()
      const p = new Float32Array(db * 3)
      const n = new Float32Array(db * 3)
      const v = [0, 0, 0]
      for (let k = 0; k < db; k++) {
        P.getElement(k, v)
        p[k * 3] = M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12]
        p[k * 3 + 1] = M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13]
        p[k * 3 + 2] = M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]
        if (N) {
          N.getElement(k, v)
          const x = M[0] * v[0] + M[4] * v[1] + M[8] * v[2]
          const y = M[1] * v[0] + M[5] * v[1] + M[9] * v[2]
          const z = M[2] * v[0] + M[6] * v[1] + M[10] * v[2]
          const l = Math.hypot(x, y, z) || 1
          n.set([x / l, y / l, z / l], k * 3)
        }
      }
      const idx = new Uint32Array(I ? I.getCount() : db)
      for (let k = 0; k < idx.length; k++) idx[k] = I ? I.getScalar(k) : k
      ki.push({ nev: node.getName(), anyag: prim.getMaterial()?.getName() ?? '', p, n, i: idx })
    }
  }
  return ki
}

// ---------------------------------------------------------------- geometry helpers
const doboz = (resz) => {
  const mn = [Infinity, Infinity, Infinity]
  const mx = [-Infinity, -Infinity, -Infinity]
  for (const r of Array.isArray(resz) ? resz : [resz]) {
    for (let k = 0; k < r.p.length; k += 3) for (let a = 0; a < 3; a++) {
      mn[a] = Math.min(mn[a], r.p[k + a])
      mx[a] = Math.max(mx[a], r.p[k + a])
    }
  }
  return { mn, mx, meret: mx.map((x, a) => x - mn[a]), kozep: mx.map((x, a) => (x + mn[a]) / 2) }
}

/** Applies fn(point, normal) in place to every part. */
function alakit(reszek, fn) {
  for (const r of reszek) {
    const p = [0, 0, 0]
    const n = [0, 0, 0]
    for (let k = 0; k < r.p.length; k += 3) {
      p[0] = r.p[k]; p[1] = r.p[k + 1]; p[2] = r.p[k + 2]
      n[0] = r.n[k]; n[1] = r.n[k + 1]; n[2] = r.n[k + 2]
      fn(p, n)
      r.p.set(p, k)
      r.n.set(n, k)
    }
  }
}

const forgY = (fok) => (p, n) => {
  const c = Math.cos(fok), s = Math.sin(fok)
  for (const v of [p, n]) { const x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c; v[0] = x; v[2] = z }
}
const forgX = (fok) => (p, n) => {
  const c = Math.cos(fok), s = Math.sin(fok)
  for (const v of [p, n]) { const y = v[1] * c - v[2] * s, z = v[1] * s + v[2] * c; v[1] = y; v[2] = z }
}
const eltol = (d) => (p) => { p[0] += d[0]; p[1] += d[1]; p[2] += d[2] }
const skala = (k) => (p) => { p[0] *= k; p[1] *= k; p[2] *= k }
const sorban = (...fnk) => (p, n) => { for (const f of fnk) f(p, n) }

/** Several parts into one (indices re-based). */
function egyesit(reszek, nev, anyag) {
  const db = reszek.reduce((s, r) => s + r.p.length / 3, 0)
  const di = reszek.reduce((s, r) => s + r.i.length, 0)
  const o = { nev, anyag, p: new Float32Array(db * 3), n: new Float32Array(db * 3), i: new Uint32Array(di) }
  let vo = 0, io = 0
  for (const r of reszek) {
    o.p.set(r.p, vo * 3)
    o.n.set(r.n, vo * 3)
    for (let k = 0; k < r.i.length; k++) o.i[io + k] = r.i[k] + vo
    vo += r.p.length / 3
    io += r.i.length
  }
  return o
}

/** Keeps only the triangles for which keep(centroid, normal, triangle index) is true, then drops the unused vertices. */
function szur(r, keep) {
  const i = []
  const c = [0, 0, 0], nn = [0, 0, 0]
  for (let t = 0; t < r.i.length; t += 3) {
    const [a, b, d] = [r.i[t], r.i[t + 1], r.i[t + 2]]
    for (let k = 0; k < 3; k++) c[k] = (r.p[a * 3 + k] + r.p[b * 3 + k] + r.p[d * 3 + k]) / 3
    const u = [0, 1, 2].map((k) => r.p[b * 3 + k] - r.p[a * 3 + k])
    const w = [0, 1, 2].map((k) => r.p[d * 3 + k] - r.p[a * 3 + k])
    nn[0] = u[1] * w[2] - u[2] * w[1]; nn[1] = u[2] * w[0] - u[0] * w[2]; nn[2] = u[0] * w[1] - u[1] * w[0]
    const l = Math.hypot(...nn) || 1
    if (keep(c, [nn[0] / l, nn[1] / l, nn[2] / l], t / 3, l / 2)) i.push(a, b, d)
  }
  return tömörít({ ...r, i: Uint32Array.from(i) })
}

/** Drops vertices no triangle uses. */
function tömörít(r) {
  const map = new Int32Array(r.p.length / 3).fill(-1)
  let db = 0
  for (const v of r.i) if (map[v] < 0) map[v] = db++
  const p = new Float32Array(db * 3), n = new Float32Array(db * 3)
  for (let v = 0; v < map.length; v++) if (map[v] >= 0) { p.set(r.p.subarray(v * 3, v * 3 + 3), map[v] * 3); n.set(r.n.subarray(v * 3, v * 3 + 3), map[v] * 3) }
  return { ...r, p, n, i: r.i.map((v) => map[v]) }
}

/** Connected pieces (vertices welded by position), as arrays of triangle indices. */
function darabok(r) {
  const kulcs = new Map()
  const rep = new Int32Array(r.p.length / 3)
  for (let v = 0; v < rep.length; v++) {
    const k = `${Math.round(r.p[v * 3] * 1e4)},${Math.round(r.p[v * 3 + 1] * 1e4)},${Math.round(r.p[v * 3 + 2] * 1e4)}`
    if (!kulcs.has(k)) kulcs.set(k, v)
    rep[v] = kulcs.get(k)
  }
  const szulo = new Int32Array(rep.length).map((_, v) => v)
  const gyoker = (v) => { while (szulo[v] !== v) { szulo[v] = szulo[szulo[v]]; v = szulo[v] } return v }
  for (let t = 0; t < r.i.length; t += 3) {
    const a = gyoker(rep[r.i[t]]), b = gyoker(rep[r.i[t + 1]]), c = gyoker(rep[r.i[t + 2]])
    szulo[b] = a; szulo[c] = a
  }
  const csoport = new Map()
  for (let t = 0; t < r.i.length; t += 3) {
    const g = gyoker(rep[r.i[t]])
    if (!csoport.has(g)) csoport.set(g, [])
    csoport.get(g).push(t / 3)
  }
  return [...csoport.values()]
}

/** Mesh-optimizer simplification to about `cel` triangles (keeps borders, so a piece does not fray). */
function egyszerusit(r, cel) {
  if (r.i.length / 3 <= cel) return r
  const [idx] = MeshoptSimplifier.simplify(r.i, r.p, 3, cel * 3, 0.01, ['LockBorder'])
  return tömörít({ ...r, i: Uint32Array.from(idx) })
}

/** A thin bar between two points (the kickstand), as a box with the given width and thickness. */
function rud(A, B, szel, vast, nev) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]
  const l = Math.hypot(...d)
  const e = d.map((x) => x / l)
  // width axis: horizontal, perpendicular to the bar
  let w = [1, 0, 0]
  const t = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]]
  const tl = Math.hypot(...t)
  const th = t.map((x) => (x / tl) * (vast / 2))
  const wh = w.map((x) => (x * szel) / 2)
  const pts = []
  for (const P of [A, B]) for (const sw of [-1, 1]) for (const st of [-1, 1]) pts.push([0, 1, 2].map((k) => P[k] + sw * wh[k] + st * th[k]))
  const p = new Float32Array(pts.flat())
  // 8 vertices, 12 triangles; flat normals are taken per vertex from the outward diagonal (good enough for a particle surface)
  const f = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]
  const c = [0, 1, 2].map((k) => pts.reduce((s, q) => s + q[k], 0) / 8)
  const n = new Float32Array(24)
  pts.forEach((q, k) => { const o = [0, 1, 2].map((a) => q[a] - c[a]); const ol = Math.hypot(...o); n.set(o.map((x) => x / ol), k * 3) })
  return { nev, anyag: 'lab', p, n, i: Uint32Array.from(f) }
}

// ---------------------------------------------------------------- the models
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

// ---- laptop
async function laptop() {
  let [t] = beolvas(await io.read(path.join(bemenet, 'laptop_notebook.glb')))
  // baked axes: x is the depth (the lid stands at the low-x end and its screen looks to +x), y up, z the width
  const dk = doboz(t)
  const kozepZ = dk.kozep[2]
  const hinge = { x: -0.030, y: dk.mn[1] + 0.015 }
  const lap = []
  t = szur(t, (c, n, _k, ter) => {
    // the display quad: two big triangles at the lid's inner face
    const kep = n[0] > 0.98 && c[0] < -0.03 && ter > 0.02
    if (kep) lap.push(1)
    return !kep
  })
  if (lap.length !== 2) throw new Error(`laptop: expected 2 display triangles, found ${lap.length}`)
  // the screen plane: the same rectangle the display occupied, a hair in front of the glass
  const x0 = -0.036 + 0.0006
  const sy0 = dk.mn[1] + 0.029, sy1 = dk.mn[1] + 0.213, sz0 = 0.048, sz1 = 0.342
  const kep = {
    nev: 'l_kepernyo', anyag: 'kepernyo_weboldal',
    p: Float32Array.from([x0, sy0, sz0, x0, sy0, sz1, x0, sy1, sz1, x0, sy1, sz0]),
    n: Float32Array.from([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]),
    i: Uint32Array.from([0, 2, 1, 0, 3, 2]),
    // the screen looks to +x, where z grows to the viewer's left: u runs against z; v = 0 is the picture's top
    uv: Float32Array.from([1, 1, 0, 1, 0, 0, 1, 0]),
  }
  // open the lid 14 degrees further about the hinge (z axis through the hinge line)
  const nyit = (p, n) => {
    if (!(p[0] < 0 && p[1] > hinge.y + 0.004)) return
    const th = rad(14), c = Math.cos(th), s = Math.sin(th)
    const x = p[0] - hinge.x, y = p[1] - hinge.y
    p[0] = hinge.x + x * c - y * s; p[1] = hinge.y + x * s + y * c
    const nx = n[0] * c - n[1] * s, ny = n[0] * s + n[1] * c
    n[0] = nx; n[1] = ny
  }
  const kepNyit = (r) => { // the screen follows the lid
    const th = rad(14), c = Math.cos(th), s = Math.sin(th)
    for (let k = 0; k < r.p.length; k += 3) {
      const x = r.p[k] - hinge.x, y = r.p[k + 1] - hinge.y
      r.p[k] = hinge.x + x * c - y * s; r.p[k + 1] = hinge.y + x * s + y * c
      const nx = r.n[k] * c - r.n[k + 1] * s, ny = r.n[k] * s + r.n[k + 1] * c
      r.n[k] = nx; r.n[k + 1] = ny
    }
  }
  alakit([t], nyit)
  kepNyit(kep)
  // orientation: front (the screen's side) to +z, centred on its footprint, standing on y = 0
  const fordit = sorban(eltol([0, 0, -kozepZ]), forgY(rad(-90)))
  const reszek = [t, kep]
  alakit(reszek, fordit)
  const b = doboz(t)
  alakit(reszek, eltol([-b.kozep[0], -b.mn[1], -b.kozep[2]]))
  t.nev = 'l_test'; t.anyag = 'test'
  return { csoport: 'laptop', reszek }
}

// ---- oscilloscope
async function szkop() {
  const mind = beolvas(await io.read(path.join(bemenet, 'digital_storage_oscilloscope_akip_41251.glb')))
  // test leads and probes are the parts named Cylinder.007 (red probes), Cylinder.008 (metal tip), NurbsCurve (cables)
  const kep = mind.find((r) => r.nev.startsWith('Plane'))
  const test = mind.filter((r) => !/^(Cylinder\.007|Cylinder\.008|NurbsCurve|Plane)/.test(r.nev))
  const hejReszek = test.find((r) => r.nev.startsWith('Cube.002'))
  const hb = doboz(hejReszek)
  // stray pieces outside the housing (a loose ring from the model)
  const ki = []
  for (const r of test) {
    const d = darabok(r)
    const el = new Set()
    for (const g of d) {
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
      for (const t of g) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const v = r.p[r.i[t * 3 + k] * 3 + a]; mn[a] = Math.min(mn[a], v); mx[a] = Math.max(mx[a], v) }
      const c = mn.map((x, a) => (x + mx[a]) / 2)
      const kint = c.every((x, a) => x > hb.mn[a] - hb.meret[a] * 0.02 && x < hb.mx[a] + hb.meret[a] * 0.02)
      if (!kint) for (const t of g) el.add(t)
    }
    ki.push(el.size ? szur(r, (_c, _n, t) => !el.has(t)) : r)
  }
  let test1 = egyszerusit(egyesit(ki, 'm_test', 'test'), 22000)
  // the screen: our own plane over the model's monitor quad
  const kb = doboz(kep)
  const fel = kb.mx[2] + 1
  const mk = {
    nev: 'm_kepernyo', anyag: 'kepernyo_muszer',
    p: Float32Array.from([kb.mn[0], kb.mn[1], fel, kb.mx[0], kb.mn[1], fel, kb.mx[0], kb.mx[1], fel, kb.mn[0], kb.mx[1], fel]),
    n: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    i: Uint32Array.from([0, 1, 2, 0, 2, 3]),
    uv: Float32Array.from([0, 1, 1, 1, 1, 0, 0, 0]),
  }
  const reszek = [test1, mk]
  // 0.26 m tall, centred, then the kickstand and the tilt
  const b = doboz(test1)
  const k = 0.26 / b.meret[1]
  alakit(reszek, sorban(eltol([-b.kozep[0], -b.mn[1], -b.kozep[2]]), skala(k)))
  const bk = doboz(test1)
  const mag = bk.meret[1], vast = bk.meret[2]
  const lab = rud([0, mag * 0.46, -vast / 2 + 0.002], [0, 0.002, -vast / 2 - mag * 0.17], bk.meret[0] * 0.62, 0.006, 'm_lab')
  reszek.push(lab)
  // tilt back 17 degrees about the front bottom edge, then stand it on y = 0
  const dolt = sorban(eltol([0, 0, vast / 2]), forgX(rad(-17)), eltol([0, 0, -vast / 2]))
  alakit(reszek, dolt)
  const bb = doboz(reszek)
  alakit(reszek, eltol([-bb.kozep[0], -bb.mn[1], -bb.kozep[2]]))
  return { csoport: 'muszer', reszek }
}

// ---- the test board (ours): a small controller board on four standoffs, built here from boxes (no source model), so that it reads as an object in the drawing:
// a raised plate with a clear outline, a chip, two connector blocks that stick out over its edge, a pin header and a row of copper pads.
/** A box with flat normals: centre x/z, base y, size sx/sy/sz (24 vertices, 12 triangles). */
function kocka(nev, anyag, cx, y0, cz, sx, sy, sz) {
  const p = [], n = [], i = []
  const hx = sx / 2, hz = sz / 2
  const lapok = [
    [[1, 0, 0], [[hx, 0, -hz], [hx, sy, -hz], [hx, sy, hz], [hx, 0, hz]]],
    [[-1, 0, 0], [[-hx, 0, hz], [-hx, sy, hz], [-hx, sy, -hz], [-hx, 0, -hz]]],
    [[0, 1, 0], [[-hx, sy, -hz], [-hx, sy, hz], [hx, sy, hz], [hx, sy, -hz]]],
    [[0, -1, 0], [[-hx, 0, hz], [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz]]],
    [[0, 0, 1], [[-hx, 0, hz], [hx, 0, hz], [hx, sy, hz], [-hx, sy, hz]]],
    [[0, 0, -1], [[hx, 0, -hz], [-hx, 0, -hz], [-hx, sy, -hz], [hx, sy, -hz]]],
  ]
  for (const [nn, q] of lapok) {
    const o = p.length / 3
    for (const v of q) { p.push(cx + v[0], y0 + v[1], cz + v[2]); n.push(...nn) }
    i.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  return { nev, anyag, p: Float32Array.from(p), n: Float32Array.from(n), i: Uint32Array.from(i) }
}

async function panel() {
  const L = 0.17, W = 0.11, VAST = 0.005, LAB = 0.011, T = LAB + VAST // plate length (x), width (z), thickness, standoff height, top of the plate
  const reszek = [
    kocka('p_lap', 'test', 0, LAB, 0, L, VAST, W),
    // standoffs: one part, four posts
    egyesit([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => kocka(`t${k}`, 'test', a * (L / 2 - 0.011), 0, b * (W / 2 - 0.011), 0.007, LAB, 0.007)), 'p_tart', 'test'),
    kocka('p_chip', 'test', -0.012, T, 0.002, 0.036, 0.005, 0.036),
    kocka('p_chip2', 'test', 0.036, T, -0.024, 0.018, 0.003, 0.013),
    // two connector blocks sticking out over the +x edge (a plug and a network socket)
    kocka('p_csatl', 'test', L / 2 - 0.004, T, -0.027, 0.028, 0.013, 0.015),
    kocka('p_csatl2', 'test', L / 2 - 0.006, T, 0.024, 0.032, 0.015, 0.017),
    // the pin header along the back edge
    kocka('p_tuske', 'test', -0.014, T, -W / 2 + 0.01, 0.1, 0.0085, 0.0055),
    kocka('p_led', 'jelzo', -0.062, T, 0.034, 0.003, 0.0012, 0.003),
  ]
  // a row of copper pads along the front edge
  for (let k = 0; k < 8; k++) reszek.push(kocka(`p_pad${k}`, 'rez', -0.066 + k * 0.0125, T, W / 2 - 0.01, 0.006, 0.0012, 0.006))
  const b = doboz(reszek)
  alakit(reszek, eltol([-b.kozep[0], -b.mn[1], -b.kozep[2]]))
  return { csoport: 'panel', reszek }
}

// ---------------------------------------------------------------- layout (metres; +z towards the viewer, camera at the left front)
const ASZTAL = {
  laptop: { h: [-0.27, 0, 0.12], fordul: -24 },
  muszer: { h: [0.22, 0, 0.0], fordul: -18 },
  panel: { h: [0.27, 0, 0.24], fordul: -18 },
}

// ---------------------------------------------------------------- the document
const doc = new Document()
doc.createBuffer()
const scene = doc.createScene('asztal')
const kep = (nev) => {
  const t = doc.createTexture(nev).setMimeType('image/webp').setImage(fs.readFileSync(path.join(here, `forras/kepek/${nev}.webp`)))
  return t
}
const anyagok = {
  test: doc.createMaterial('test').setBaseColorFactor([0.03, 0.025, 0.02, 1]).setRoughnessFactor(0.9).setMetallicFactor(0),
  lab: doc.createMaterial('lab').setBaseColorFactor([0.03, 0.025, 0.02, 1]),
  rez: doc.createMaterial('rez').setBaseColorFactor([0.8, 0.6, 0.25, 1]),
  jelzo: doc.createMaterial('jelzo').setBaseColorFactor([1, 1, 1, 1]),
  kepernyo_weboldal: doc.createMaterial('kepernyo_weboldal').setBaseColorTexture(kep('kep-weboldal')).setEmissiveTexture(null),
  kepernyo_muszer: doc.createMaterial('kepernyo_muszer').setBaseColorTexture(kep('muszer')),
}
const buf = doc.getRoot().listBuffers()[0]

function mesh(r) {
  const p = doc.createPrimitive()
  p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(r.p).setBuffer(buf))
  p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(r.n).setBuffer(buf))
  if (r.uv) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(r.uv).setBuffer(buf))
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(r.i.length > 65535 ? r.i : Uint16Array.from(r.i)).setBuffer(buf))
  p.setMaterial(anyagok[r.anyag] ?? anyagok.test)
  return doc.createMesh(r.nev).addPrimitive(p)
}

const mind = {}
for (const f of [laptop, szkop, panel]) {
  const { csoport, reszek } = await f()
  const g = doc.createNode(csoport)
  const h = ASZTAL[csoport]
  g.setTranslation(h.h)
  const q = [0, Math.sin(rad(h.fordul) / 2), 0, Math.cos(rad(h.fordul) / 2)]
  g.setRotation(q)
  for (const r of reszek) g.addChild(doc.createNode(r.nev).setMesh(mesh(r)))
  scene.addChild(g)
  mind[csoport] = { g, reszek }
}

// anchors: empty nodes the scene code reads (world positions)
const nodeAnchor = (nev, p) => scene.addChild(doc.createNode(nev).setTranslation(p))
const vil = (csoport, lok) => {
  const h = ASZTAL[csoport]
  const th = rad(h.fordul)
  return [h.h[0] + lok[0] * Math.cos(th) + lok[2] * Math.sin(th), h.h[1] + lok[1], h.h[2] - lok[0] * Math.sin(th) + lok[2] * Math.cos(th)]
}
const bl = doboz(mind.laptop.reszek), bm = doboz(mind.muszer.reszek), bp = doboz(mind.panel.reszek)
nodeAnchor('a_kabel_laptop', vil('laptop', [bl.mx[0], 0.006, bl.mn[2] + 0.04]))
nodeAnchor('a_kabel_muszer_be', vil('muszer', [bm.mn[0] + 0.01, 0.006, bm.mx[2] - 0.02]))
nodeAnchor('a_kabel_muszer_ki', vil('muszer', [bm.mx[0] - 0.01, 0.006, bm.mn[2] + 0.04]))
nodeAnchor('a_kabel_panel', vil('panel', [bp.mn[0] + 0.01, 0.006, bp.kozep[2]]))
nodeAnchor('a_ballon_weboldal', vil('laptop', [bl.kozep[0] - 0.07, bl.mx[1] - 0.004, bl.mn[2] + 0.012]))
nodeAnchor('a_ballon_mernoki', vil('muszer', [bm.kozep[0], bm.mx[1] * 0.93, bm.kozep[2]]))

doc.getRoot().listExtensionsUsed()
doc.createExtension(EXTTextureWebP).setRequired(false)
await doc.transform(dedup(), prune({ keepLeaves: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }))
doc.createExtension(KHRMeshQuantization)
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(kimenet, doc)

let tri = 0
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3
console.log(`${kimenet}: ${(fs.statSync(kimenet).size / 1024).toFixed(0)} KB, ${tri} triangles`)
for (const [n, { reszek }] of Object.entries(mind)) console.log(n, reszek.map((r) => `${r.nev}:${r.i.length / 3}`).join(' '), 'size m', doboz(reszek).meret.map((x) => x.toFixed(3)).join(' x '))

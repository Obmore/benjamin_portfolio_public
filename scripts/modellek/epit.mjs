// Builds public/vilag/asztal.glb (the home page's 3D workbench): a laptop and a pen plotter on the desk, a cable between them.
//
//   node scripts/modellek/epit.mjs [<dir with laptop_notebook.glb> | -] [out.glb]
//
// The laptop is the downloaded Sketchfab model (CC BY 4.0, credit in the imprint and public/third-party-notices.txt): laptop_notebook.glb, "Laptop, notebook" by Mikhail Antonov.
//   - With the directory given, the laptop is prepared from that download (the changes CC BY asks us to state: the credit line says "remade for the web"):
//     every node transform baked, all textures and materials dropped (the scene draws the objects as light, DESIGN.md section 4), the display quad cut out and replaced by our
//     own screen plane (scripts/modellek/forras/kepek/kep-weboldal.webp), the lid opened a little further.
//   - With `-` (or no directory, or no such file in it) the laptop is taken as it already stands in the committed model, public/vilag/asztal.glb (so the build also runs where the
//     download is not at hand; the plotter is ours and needs no download).
// The engineering object is our own arm pen plotter (scripts/modellek/plotter.mjs) with its sheet picture (scripts/modellek/lapterv.mjs); the sheet is the engineering part's "screen".
// The owner's pick of 2026-12-17, after the downloaded oscilloscope with our test board (2026-12-16: "the multimeter looks cheap", so the scope's credit left the imprint) and our
// QR-labelled machine (2026-12-16: "this one did not convince me either") were turned down.
//
// Part names (the scene code relies on them): laptop > l_test, l_kepernyo; gep (the plotter's group keeps the old name) > g_test, g_szan, g_toll, g_lap;
// anchors: a_kabel_* (the cable's path), a_ballon_* (the two balloons).
//   a_kabel_laptop -> a_kabel_arany_vege | a_kabel_cian_eleje (the cable turns from the web part's gold to the engineering part's cyan half way) -> a_kabel_gep. Since 2026-12-30 the cable's own shape is in src/vilag/kabel.ts, which uses only the two ends.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMeshQuantization, EXTTextureWebP } from '@gltf-transform/extensions'
import { quantize, prune, dedup } from '@gltf-transform/functions'
import { cadRajzgep } from './cad-be.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const bemenet = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null
const alapGlb = path.join(here, '../../public/vilag/asztal.glb') // the committed model: the laptop's source when the download is not at hand
const kimenet = process.argv[3] ?? alapGlb

const rad = (d) => (d * Math.PI) / 180

// ---------------------------------------------------------------- reading: world-space triangle soups
/** @typedef {{ nev: string, anyag: string, p: Float32Array, n: Float32Array, i: Uint32Array, uv?: Float32Array }} Resz */
function beolvas(doc, csomopontok = doc.getRoot().listNodes(), matrix = (node) => node.getWorldMatrix()) {
  /** @type {Resz[]} */
  const ki = []
  for (const node of csomopontok) {
    const mesh = node.getMesh()
    if (!mesh) continue
    const M = matrix(node)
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
      const UV = prim.getAttribute('TEXCOORD_0')
      let uv
      if (UV) {
        uv = new Float32Array(db * 2)
        const t = [0, 0]
        for (let k = 0; k < db; k++) { UV.getElement(k, t); uv[k * 2] = t[0]; uv[k * 2 + 1] = t[1] }
      }
      ki.push({ nev: node.getName(), anyag: prim.getMaterial()?.getName() ?? '', p, n, i: idx, ...(uv ? { uv } : {}) })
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
const eltol = (d) => (p) => { p[0] += d[0]; p[1] += d[1]; p[2] += d[2] }
const sorban = (...fnk) => (p, n) => { for (const f of fnk) f(p, n) }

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

// ---------------------------------------------------------------- the models
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

// ---- laptop
const laptopFajl = bemenet ? path.join(bemenet, 'laptop_notebook.glb') : null

/** The laptop as the committed model has it, in its own group's space (already prepared: lid opened, screen plane, centred, standing on y = 0). */
async function laptopAlapbol() {
  const alap = await io.read(alapGlb)
  const g = alap.getRoot().listNodes().find((n) => n.getName() === 'laptop')
  if (!g) throw new Error(`${alapGlb} has no "laptop" group: give the downloaded model's directory`)
  // the children's own matrices (not the world matrices): the group's place on the desk is epit's layout, below
  return { csoport: 'laptop', reszek: beolvas(alap, g.listChildren(), (n) => n.getMatrix()) }
}

async function laptop() {
  if (!laptopFajl || !fs.existsSync(laptopFajl)) return laptopAlapbol()
  let [t] = beolvas(await io.read(laptopFajl))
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

// ---- the plotter (ours, scripts/modellek/plotter.mjs): parts in the group's own space; the sheet's picture is the part's "screen"
async function gepCsoport() {
  const g = cadRajzgep(path.join(here, 'forras/rajzgep.json.gz')) // the trial of 2027-01-02: the CAD assembly's export in place of plotter()
  return { csoport: 'gep', reszek: g.reszek, horgonyok: { kabel: g.kabel, ballon: g.ballon } }
}

// ---------------------------------------------------------------- layout (metres; +z towards the viewer, camera at the left front)
// Since 2026-12-16 (owner pick "A · Átlós, gép elöl"): the engineering object stands in front and on the right, 1.3x, the laptop behind it on the left, so that it is whole and in the
// foreground whatever the mouse sway does to the camera (`s` is a group's scale; the anchors below are scaled with it).
const ASZTAL = {
  laptop: { h: [-0.3, 0, -0.14], fordul: -24, s: 1 },
  gep: { h: [0.1, 0, 0.34], fordul: -18, s: 1.3 },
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
  kepernyo_weboldal: doc.createMaterial('kepernyo_weboldal').setBaseColorTexture(kep('kep-weboldal')).setEmissiveTexture(null),
  kepernyo_lap: doc.createMaterial('kepernyo_lap').setBaseColorTexture(kep('lapterv')),
}
const buf = doc.getRoot().listBuffers()[0]

function mesh(r) {
  const p = doc.createPrimitive()
  p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(r.p).setBuffer(buf))
  p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(r.n).setBuffer(buf))
  if (r.uv) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(r.uv).setBuffer(buf))
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(r.i.length > 65535 ? r.i : Uint16Array.from(r.i)).setBuffer(buf))
  p.setMaterial(anyagok[r.anyag] ?? anyagok.test)
  if (r.rajzig < r.i.length) p.setExtras({ rajzig: r.rajzig }) // the small parts after this index are for the 3D scene only (rajz-epit.mjs)
  return doc.createMesh(r.nev).addPrimitive(p)
}

const mind = {}
for (const f of [laptop, gepCsoport]) {
  const { csoport, reszek, horgonyok } = await f()
  const g = doc.createNode(csoport)
  const h = ASZTAL[csoport]
  g.setTranslation(h.h)
  g.setScale([h.s, h.s, h.s])
  const q = [0, Math.sin(rad(h.fordul) / 2), 0, Math.cos(rad(h.fordul) / 2)]
  g.setRotation(q)
  for (const r of reszek) g.addChild(doc.createNode(r.nev).setMesh(mesh(r)))
  scene.addChild(g)
  mind[csoport] = { g, reszek, horgonyok }
}

// anchors: empty nodes the scene code reads (world positions)
const nodeAnchor = (nev, p) => scene.addChild(doc.createNode(nev).setTranslation(p))
const vil = (csoport, lok) => {
  const h = ASZTAL[csoport]
  lok = lok.map((x) => x * h.s)
  const th = rad(h.fordul)
  return [h.h[0] + lok[0] * Math.cos(th) + lok[2] * Math.sin(th), h.h[1] + lok[1], h.h[2] - lok[0] * Math.sin(th) + lok[2] * Math.cos(th)]
}
const bl = doboz(mind.laptop.reszek)
// the cable: from the laptop's right side across the desk to the plotter's base, on the floor; the colour turns from gold to cyan half way (the scene's streams split the path in two halves,
// rajz-epit.mjs draws the two cables), the two middle anchors a hair apart so that the drawn cable has no visible gap
const kabelA = vil('laptop', [bl.mx[0], 0.006, bl.mn[2] + 0.04])
const kabelD = vil('gep', mind.gep.horgonyok.kabel)
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, 0.006, a[2] + (b[2] - a[2]) * t]
nodeAnchor('a_kabel_laptop', kabelA)
nodeAnchor('a_kabel_arany_vege', lerp(kabelA, kabelD, 0.495))
nodeAnchor('a_kabel_cian_eleje', lerp(kabelA, kabelD, 0.505))
nodeAnchor('a_kabel_gep', kabelD)
nodeAnchor('a_ballon_weboldal', vil('laptop', [bl.kozep[0] - 0.07, bl.mx[1] - 0.004, bl.mn[2] + 0.012]))
nodeAnchor('a_ballon_mernoki', vil('gep', mind.gep.horgonyok.ballon))

doc.getRoot().listExtensionsUsed()
doc.createExtension(EXTTextureWebP).setRequired(false)
await doc.transform(dedup(), prune({ keepLeaves: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }))
doc.createExtension(KHRMeshQuantization)
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(kimenet, doc)

let tri = 0
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3
console.log(`${kimenet}: ${(fs.statSync(kimenet).size / 1024).toFixed(0)} KB, ${tri} triangles`)
for (const [n, { reszek }] of Object.entries(mind)) console.log(n, reszek.map((r) => `${r.nev}:${r.i.length / 3}`).join(' '), 'size m', doboz(reszek).meret.map((x) => x.toFixed(3)).join(' x '))

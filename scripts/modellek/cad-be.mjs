// TRIAL (2027-01-02, not on the live site): the pen plotter drawn as a real CAD assembly (3D Builds: 45 bodies from 19 part files) in place of the hand-built solids of plotter.mjs.
// Turns the CAD export (JSON: a mesh, a matrix and a name for each body; millimetres, z up, the front towards -y) into the same four meshes that epit.mjs puts on the desk:
//   g_test  the base, the rail, both motors, the saddle with its wheels (still)
//   g_szan  the arm with the belt, the pulleys, the pen carriage and the servo (slides along x)
//   g_toll  the pen
//   g_lap   the sheet: plotter.mjs's own quad, so the picture, the pen's rest and the scene's measured points stay as they are
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { plotter } from './plotter.mjs'

const MOZGO = /^(arm|fork_|pulleys|belt|carriage|knob|servo|tip_screws|end_screws|plate_screws|roof_screws)/
const KIHAGY = /^sheet/
/** Small parts for the 3D scene only: on the line drawing (a phone) a screw head is two pixels, a black dot. They close each mesh's index, and `rajzig` says where they begin (rajz-epit.mjs stops there). */
const APRO = /screws|^belt/
/** A screw as the page needs it: its head, a closed 12-sided puck (the CAD part's socket and shank cost 488 triangles each and are never seen). Millimetres, the screw's own frame. */
const CSAVARFEJ = (() => {
  const p = [], n = [], i = [], r = 2.75, m = 2.8, db = 12
  const haromszog = (...q) => {
    const [a, b, c] = q, u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k])
    const k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...k)
    for (const x of q) { i.push(i.length); p.push(...x); n.push(...k.map((y) => y / l)) }
  }
  const pont = (k, z) => [r * Math.cos((k / db) * 2 * Math.PI), r * Math.sin((k / db) * 2 * Math.PI), z]
  for (let k = 0; k < db; k++) {
    haromszog(pont(k, 0), pont(k + 1, 0), pont(k + 1, m))
    haromszog(pont(k, 0), pont(k + 1, m), pont(k, m))
    haromszog([0, 0, m], pont(k, m), pont(k + 1, m))
    haromszog([0, 0, 0], pont(k + 1, 0), pont(k, 0))
  }
  return { P: Float32Array.from(p), N: Float32Array.from(n), I: Uint32Array.from(i) }
})()

export function cadRajzgep(fajl, { kihagy = KIHAGY } = {}) {
  const d = JSON.parse(gunzipSync(fs.readFileSync(fajl)))
  const regi = plotter()
  const lap = regi.reszek.find((r) => r.nev === 'g_lap')
  // the old model's centring, read back from its sheet's first corner: the new machine stands exactly where the old one does
  const el = [lap.p[0] + 0.135, lap.p[1] - 0.0015, lap.p[2] - 0.087]
  const tomb = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
  const cs = { g_test: [], g_szan: [], g_toll: [] }
  for (const b of d.bodies) {
    const id = b.id.split('#')[1]
    if (kihagy.test(id)) continue
    const s = d.shapes[b.shape], M = b.matrix
    const { P, N, I } = b.file === 'screw.part' ? CSAVARFEJ : { P: tomb(s.positions, Float32Array), N: tomb(s.normals, Float32Array), I: tomb(s.indices, Uint32Array) }
    // the matrix is row-major or column-major: the translation tells which
    const sor = M[12] === 0 && M[13] === 0 && M[14] === 0
    const m = (r, c) => (sor ? M[r * 4 + c] : M[c * 4 + r])
    const p = new Float32Array(P.length), n = new Float32Array(N.length)
    for (let k = 0; k < P.length; k += 3) {
      const v = [0, 1, 2].map((r) => m(r, 0) * P[k] + m(r, 1) * P[k + 1] + m(r, 2) * P[k + 2] + m(r, 3))
      const w = [0, 1, 2].map((r) => m(r, 0) * N[k] + m(r, 1) * N[k + 1] + m(r, 2) * N[k + 2])
      p.set([v[0] / 1000 + el[0], v[2] / 1000 + el[1], -v[1] / 1000 + el[2]], k)
      n.set([w[0], w[2], -w[1]], k)
    }
    cs[id === 'pen' ? 'g_toll' : MOZGO.test(id) ? 'g_szan' : 'g_test'].push({ p, n, i: I, apro: APRO.test(id) })
  }
  const egybe = (nev, t) => {
    const p = [], n = [], i = []
    t.sort((a, b) => a.apro - b.apro)
    const rajzig = t.filter((r) => !r.apro).reduce((s, r) => s + r.i.length, 0)
    for (const r of t) { const e = p.length / 3; for (const x of r.p) p.push(x); for (const x of r.n) n.push(x); for (const x of r.i) i.push(x + e) }
    return { nev, anyag: 'test', rajzig, p: Float32Array.from(p), n: Float32Array.from(n), i: Uint32Array.from(i) }
  }
  const at = (q) => q.map((x, a) => x + el[a])
  return {
    reszek: [...Object.entries(cs).map(([nev, t]) => egybe(nev, t)), lap],
    kabel: at([-0.2125, 0.004, 0.058]),
    ballon: at([0.117, 0.108, -0.0463]),
  }
}

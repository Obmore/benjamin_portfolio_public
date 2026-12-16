// The engineering part's object on the home page's 3D workbench: a machine (a pump unit with a motor stack, a junction box and a data plate) that carries a QR code.
// Our own geometry, built here from boxes, prisms and cylinders: no source model, no licence to credit. The data plate is the part's "screen": a flat quad over the machine's front
// that the scene draws as a real picture (scripts/modellek/forras/kepek/gepcimke.webp, made by scripts/modellek/gepcimke.mjs) and that the part page's exploded view draws out in front.
//
// Units: metres, y up, +z towards the viewer (the machine's front, where the plate is). Flat normals (every face has its own vertices), so the scene's pen shading (faces against a fixed
// light) and its edge detection work as they do on the other objects. epit.mjs places the group on the desk; this module returns the parts in the group's own space,
// centred on x/z and standing on y = 0, plus the points the cable and the balloon need (anchors, in the same space).

/** Flat-shaded solid modeller: every face is two or more triangles with their own vertices and one normal. */
class Alak {
  constructor() {
    this.p = []
    this.n = []
    this.i = []
  }

  /** One triangle; `irany` (a normal hint) turns the winding so that the face looks outwards. */
  haromszog(a, b, c, irany) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const l = Math.hypot(...n)
    if (l < 1e-12) return
    n = n.map((x) => x / l)
    if (irany && n[0] * irany[0] + n[1] * irany[1] + n[2] * irany[2] < 0) {
      ;[b, c] = [c, b]
      n = n.map((x) => -x)
    }
    const o = this.p.length / 3
    for (const v of [a, b, c]) {
      this.p.push(...v)
      this.n.push(...n)
    }
    this.i.push(o, o + 1, o + 2)
  }

  negyszog(a, b, c, d, irany) {
    this.haromszog(a, b, c, irany)
    this.haromszog(a, c, d, irany)
  }

  /** An axis-aligned box: base centre (cx, y0, cz), size sx x sy x sz. */
  doboz(cx, y0, cz, sx, sy, sz) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, y1 = y0 + sy
    this.negyszog([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0])
    this.negyszog([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0])
    this.negyszog([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0])
    this.negyszog([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0])
    this.negyszog([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1])
    this.negyszog([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1])
    return this
  }

  /** A convex polygon [[x, z], ...] in the x/z plane, extruded from y0 up by h. */
  hasab(sokszog, y0, h) {
    const y1 = y0 + h
    const c = sokszog.reduce((s, q) => [s[0] + q[0] / sokszog.length, s[1] + q[1] / sokszog.length], [0, 0])
    for (let k = 0; k < sokszog.length; k++) {
      const A = sokszog[k], B = sokszog[(k + 1) % sokszog.length]
      this.negyszog([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [(A[0] + B[0]) / 2 - c[0], 0, (A[1] + B[1]) / 2 - c[1]])
      this.haromszog([c[0], y1, c[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [0, 1, 0])
      this.haromszog([c[0], y0, c[1]], [A[0], y0, A[1]], [B[0], y0, B[1]], [0, -1, 0])
    }
    return this
  }

  /** A vertical cylinder (seg sides). */
  henger(cx, y0, cz, r, h, seg = 18) {
    const s = []
    for (let k = 0; k < seg; k++) s.push([cx + r * Math.cos((k / seg) * Math.PI * 2), cz + r * Math.sin((k / seg) * Math.PI * 2)])
    return this.hasab(s, y0, h)
  }

  /** A torus ring about the origin, in the x/y plane (R the ring's radius, r the tube's). */
  gyuru(R, r, a = 14, b = 7) {
    const pt = (u, v) => {
      const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v)
      return { p: [(R + r * cv) * cu, (R + r * cv) * su, r * sv], n: [cv * cu, cv * su, sv] }
    }
    for (let i = 0; i < a; i++) {
      for (let j = 0; j < b; j++) {
        const q = [pt((i / a) * Math.PI * 2, (j / b) * Math.PI * 2), pt(((i + 1) / a) * Math.PI * 2, (j / b) * Math.PI * 2), pt(((i + 1) / a) * Math.PI * 2, ((j + 1) / b) * Math.PI * 2), pt((i / a) * Math.PI * 2, ((j + 1) / b) * Math.PI * 2)]
        const m = [0, 1, 2].map((k) => (q[0].n[k] + q[1].n[k] + q[2].n[k] + q[3].n[k]) / 4)
        this.negyszog(q[0].p, q[1].p, q[2].p, q[3].p, m)
      }
    }
    return this
  }

  /** Applies f(point, normal) to every vertex, in place. */
  alakit(f) {
    for (let k = 0; k < this.p.length; k += 3) {
      const p = [this.p[k], this.p[k + 1], this.p[k + 2]]
      const n = [this.n[k], this.n[k + 1], this.n[k + 2]]
      f(p, n)
      this.p[k] = p[0]; this.p[k + 1] = p[1]; this.p[k + 2] = p[2]
      this.n[k] = n[0]; this.n[k + 1] = n[1]; this.n[k + 2] = n[2]
    }
    return this
  }

  hozzaad(o) {
    const b = this.p.length / 3
    this.p.push(...o.p)
    this.n.push(...o.n)
    for (const v of o.i) this.i.push(v + b)
    return this
  }

  hatar() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
    for (let k = 0; k < this.p.length; k += 3) for (let a = 0; a < 3; a++) {
      mn[a] = Math.min(mn[a], this.p[k + a])
      mx[a] = Math.max(mx[a], this.p[k + a])
    }
    return { mn, mx }
  }
}

const kor = (w, d, r, seg = 2) => {
  // a rectangle w x d with its corners cut (seg steps per corner), as a convex polygon in x/z
  const o = []
  const sarkok = [[w / 2 - r, d / 2 - r, 0], [-(w / 2 - r), d / 2 - r, 90], [-(w / 2 - r), -(d / 2 - r), 180], [w / 2 - r, -(d / 2 - r), 270]]
  for (const [cx, cz, a0] of sarkok) for (let k = 0; k <= seg; k++) {
    const a = ((a0 + (90 * k) / seg) * Math.PI) / 180
    o.push([cx + r * Math.cos(a), cz + r * Math.sin(a)])
  }
  return o
}
const rad = (d) => (d * Math.PI) / 180
const mozgat = (d) => (p) => { p[0] += d[0]; p[1] += d[1]; p[2] += d[2] }
const forgX = (fok) => (p, n) => {
  const c = Math.cos(rad(fok)), s = Math.sin(rad(fok))
  for (const v of [p, n]) { const y = v[1] * c - v[2] * s, z = v[1] * s + v[2] * c; v[1] = y; v[2] = z }
}
const forgZ = (fok) => (p, n) => {
  const c = Math.cos(rad(fok)), s = Math.sin(rad(fok))
  for (const v of [p, n]) { const x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c; v[0] = x; v[1] = y }
}
const sorban = (...f) => (p, n) => { for (const g of f) g(p, n) }
/** A cylinder along z (a button, a rivet, a cable gland): centre x/y, from z0 forward by h. */
const hengerZ = (cx, cy, z0, r, h, seg = 10) => new Alak().henger(0, 0, 0, r, h, seg).alakit(sorban(forgX(90), mozgat([cx, cy, z0])))
/** A cylinder along x: from x0 by h, centre y/z. */
const hengerX = (x0, cy, cz, r, h, seg = 14) => new Alak().henger(0, 0, 0, r, h, seg).alakit(sorban(forgZ(-90), mozgat([x0, cy, cz])))
const hatszog = (cx, y0, cz, r, h) => new Alak().hasab([0, 1, 2, 3, 4, 5].map((k) => [cx + r * Math.cos((k / 6) * Math.PI * 2), cz + r * Math.sin((k / 6) * Math.PI * 2)]), y0, h)

/** The machine, in design units (its own proportions); the caller scales it to the desk. */
function test() {
  const b = new Alak()
  const BH = 0.11 // the housing's height
  const LAB = 0.008 // the feet
  const Y1 = LAB + BH
  // feet, the housing (corners cut), the top flange with four bolts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.henger(sx * 0.085, 0, sz * 0.05, 0.0095, LAB, 10)
  b.hasab(kor(0.2, 0.125, 0.008), LAB, BH)
  b.hasab(kor(0.21, 0.135, 0.006), Y1, 0.006)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.hozzaad(hatszog(sx * 0.09, Y1 + 0.006, sz * 0.054, 0.0048, 0.0045))
  // the motor stack: the shaft housing, six cooling fins, the cap and the lifting eye
  b.henger(0, Y1 + 0.006, -0.005, 0.047, 0.1, 22)
  for (let k = 0; k < 6; k++) b.henger(0, Y1 + 0.014 + k * 0.0155, -0.005, 0.054, 0.0045, 22)
  b.henger(0, Y1 + 0.106, -0.005, 0.038, 0.014, 22)
  b.henger(0, Y1 + 0.12, -0.005, 0.007, 0.007, 10)
  b.hozzaad(new Alak().gyuru(0.011, 0.0032).alakit(mozgat([0, Y1 + 0.139, -0.005])))
  // the junction box on the flange with its lid, four lid screws, a cable gland on the front, a lamp and a push button
  const JX = 0.085, JZ = -0.005
  b.doboz(JX, Y1 + 0.006, JZ, 0.05, 0.044, 0.054)
  b.doboz(JX, Y1 + 0.05, JZ, 0.054, 0.004, 0.058)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.henger(JX + sx * 0.02, Y1 + 0.054, JZ + sz * 0.022, 0.0032, 0.0025, 8)
  b.hozzaad(hengerZ(JX - 0.011, Y1 + 0.03, JZ + 0.027, 0.0045, 0.004))
  b.hozzaad(hengerZ(JX + 0.011, Y1 + 0.03, JZ + 0.027, 0.0058, 0.0055))
  b.hozzaad(hengerX(JX + 0.025, Y1 + 0.028, JZ, 0.0072, 0.014)) // the conduit to the right
  // the inlet pipe on the left side with its flange and four bolts
  const PY = LAB + BH / 2 + 0.012
  b.hozzaad(hengerX(-0.1 - 0.024, PY, 0, 0.0165, 0.024))
  b.hozzaad(hengerX(-0.1 - 0.031, PY, 0, 0.0275, 0.007, 16))
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) b.hozzaad(hengerX(-0.1 - 0.0365, PY + sy * 0.0205, sz * 0.0205, 0.0036, 0.0055, 6))
  // the data plate: a bezel on the housing's front and four rivets; the plate's picture goes on top (the quad below)
  const PZ = 0.0625
  b.doboz(0, LAB + (BH - 0.104) / 2, PZ + 0.0015, 0.158, 0.104, 0.003)
  const py = LAB + BH / 2
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.hozzaad(hengerZ(sx * 0.0735, py + sy * 0.0475, PZ + 0.003, 0.0032, 0.004))
  return { b, py, PZ, kupFent: Y1 + 0.12 }
}

/** The machine's parts for epit.mjs, in the group's own space, with the cable's and the balloon's anchors. */
export function gep() {
  const { b, py, PZ, kupFent } = test()
  // the plate quad: the picture's own aspect (1120 x 720), a hair in front of the bezel
  const SZ = 0.15, MA = SZ * (900 / 1400)
  const z = PZ + 0.0033
  const kep = {
    p: [-SZ / 2, py - MA / 2, z, SZ / 2, py - MA / 2, z, SZ / 2, py + MA / 2, z, -SZ / 2, py + MA / 2, z],
    n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    i: [0, 1, 2, 0, 2, 3],
    uv: [0, 1, 1, 1, 1, 0, 0, 0],
  }
  // the whole object a little larger than the design units (the desk is laid out for a machine about 0.26 m wide), centred on x/z, standing on y = 0
  const K = 1.1
  const h = b.hatar()
  const el = [-(h.mn[0] + h.mx[0]) / 2, -h.mn[1], -(h.mn[2] + h.mx[2]) / 2]
  b.alakit((p) => { p[0] = (p[0] + el[0]) * K; p[1] = (p[1] + el[1]) * K; p[2] = (p[2] + el[2]) * K })
  for (let k = 0; k < kep.p.length; k += 3) {
    kep.p[k] = (kep.p[k] + el[0]) * K; kep.p[k + 1] = (kep.p[k + 1] + el[1]) * K; kep.p[k + 2] = (kep.p[k + 2] + el[2]) * K
  }
  const reszek = [
    { nev: 'g_test', anyag: 'test', p: Float32Array.from(b.p), n: Float32Array.from(b.n), i: Uint32Array.from(b.i) },
    { nev: 'g_cimke', anyag: 'kepernyo_gep', p: Float32Array.from(kep.p), n: Float32Array.from(kep.n), i: Uint32Array.from(kep.i), uv: Float32Array.from(kep.uv) },
  ]
  return {
    reszek,
    /** Where the cable lands: on the desk, in front of the plate's left end. */
    kabel: [(-0.085 + el[0]) * K, 0.006, (PZ + 0.025 + el[2]) * K],
    /** The balloon's point: on the stack's cap, beside the lifting eye. */
    ballon: [0, (kupFent + el[1]) * K, (-0.005 + el[2]) * K - 0.02],
  }
}

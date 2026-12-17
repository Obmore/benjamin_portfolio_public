// Flat-shaded solid modelling for our own objects on the home page's 3D workbench (scripts/modellek/plotter.mjs): boxes, prisms, cylinders and rounded profiles,
// every face with its own vertices and one normal, so the scene's pen shading (faces against a fixed light) and its edge detection work as they do on the downloaded laptop.
// Units: metres, y up, +z towards the viewer.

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
const forgY = (fok) => (p, n) => {
  const c = Math.cos(rad(fok)), s = Math.sin(rad(fok))
  for (const v of [p, n]) { const x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c; v[0] = x; v[2] = z }
}
/** A box with its vertical edges chamfered (plan-view corners cut): base centre (cx, y0, cz). */
const tomb = (cx, y0, cz, sx, sy, sz, r = 0.003, seg = 2) => new Alak().hasab(kor(sx, sz, r, seg).map(([x, z]) => [x + cx, z + cz]), y0, sy)

/** A rectangle w x h in a profile plane (first coordinate across, second up), centred, with its own corner radii [tr, tl, bl, br]; a convex polygon. */
function prof(w, h, r, seg = 3) {
  const o = []
  const sark = [[w / 2 - r[0], h / 2 - r[0], 0, r[0]], [-(w / 2 - r[1]), h / 2 - r[1], 90, r[1]], [-(w / 2 - r[2]), -(h / 2 - r[2]), 180, r[2]], [w / 2 - r[3], -(h / 2 - r[3]), 270, r[3]]]
  for (const [cx, cy, a0, rr] of sark) {
    if (rr <= 0) { o.push([cx, cy]); continue }
    for (let k = 0; k <= seg; k++) { const a = ((a0 + (90 * k) / seg) * Math.PI) / 180; o.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]) }
  }
  return o
}
/** A profile [[x, y]] (centred) extruded along z from z0 by len, its centre at (cx, cy). */
const hossZ = (pr, cx, cy, z0, len) => new Alak().hasab(pr.map(([x, y]) => [x, -y]), 0, len).alakit(sorban(forgX(90), mozgat([cx, cy, z0])))
/** A profile [[z, y]] (centred) extruded along x from x0 by len, its centre at (cy, cz). */
const hossX = (pr, x0, cy, cz, len) => new Alak().hasab(pr.map(([z, y]) => [-y, z]), 0, len).alakit(sorban(forgZ(-90), mozgat([x0, cy, cz])))

/** A picture quad with its own normal: corner o (uv 0,1 = the picture's bottom left), u edge eu, v edge ev. */
function kepNegy(o, eu, ev, n) {
  const a = o, b = [o[0] + eu[0], o[1] + eu[1], o[2] + eu[2]], c = [b[0] + ev[0], b[1] + ev[1], b[2] + ev[2]], d = [o[0] + ev[0], o[1] + ev[1], o[2] + ev[2]]
  return { p: [...a, ...b, ...c, ...d], n: [...n, ...n, ...n, ...n], i: [0, 1, 2, 0, 2, 3], uv: [0, 1, 1, 1, 1, 0, 0, 0] }
}

export { Alak, kor, rad, mozgat, forgX, forgY, forgZ, sorban, hengerZ, hengerX, tomb, prof, hossZ, hossX, kepNegy }

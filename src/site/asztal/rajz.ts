// The workbench as one technical drawing ("B · Rajzlap", the owner-approved UI spec of 2026-12-14; DESIGN.md): a charging pillar behind (Egyedi rendszer), a laptop front-left
// (Weboldal) and a measuring instrument front-right with a test board and a probe cable (Mérnöki megoldások), all in ONE oblique projection (sx = ox + x + z·0.5,
// sy = oy − y − z·0.3), so they read as objects on the same desk. Ink outlines 1.25 px, details 0.7–0.9 px, the side faces hatched at 45° (an SVG pattern), dash-dot
// centre lines, numbered balloons with leader lines (the same numbers as the parts list beside the drawing) and a dimension line under the desk carrying the slogan.
// No glow, no light blobs, no dotted mat. The geometry follows the approved mockup (mock-recept/geom.cjs of the concept).
// It is the home page's picture and the plain fallback of the 3D scene that comes next (the scene mounts over it: Asztal.tsx, .jelenet3d).
// Built into the page at build time. No colour literal: strokes and fills are classes whose colours are tokens (muhely.css).

const KX = 0.5
const KY = 0.3
const f = (n: number) => Math.round(n * 10) / 10

type Pont = readonly [number, number]
type P3 = readonly [number, number, number]
type Vetit = (x: number, y: number, z: number) => Pont

/** The oblique projection of an object standing at (ox, oy) on the board: x right, y up, z into the desk. */
function vetit(ox: number, oy: number): Vetit {
  return (x, y, z) => [f(ox + x + z * KX), f(oy - y - z * KY)]
}
const pontok = (lista: readonly Pont[]) => lista.map((p) => p.join(',')).join(' ')
const sokszog = (P: Vetit, lista: readonly P3[], cls: string) => `<polygon class="${cls}" points="${pontok(lista.map((q) => P(...q)))}"/>`
function vonal(P: Vetit, a: P3, b: P3, cls: string) {
  const [x1, y1] = P(...a)
  const [x2, y2] = P(...b)
  return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`
}
/** A circle in the front plane (z constant) stays a circle in this projection. */
function kor(P: Vetit, x: number, y: number, z: number, r: number, cls: string) {
  const [cx, cy] = P(x, y, z)
  return `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`
}

/** A box: its front, top and right faces (the visible ones); the right face is hatched. */
function doboz(P: Vetit, x: number, y: number, z: number, w: number, h: number, d: number, teto = 'r-teto') {
  return (
    sokszog(P, [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], 'r-elo') +
    sokszog(P, [[x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], teto) +
    sokszog(P, [[x + w, y, z], [x + w, y, z + d], [x + w, y + h, z + d], [x + w, y + h, z]], 'r-old')
  )
}

/** A deterministic random series (the noisy part of the trace): the same picture on every build. */
function sorozat() {
  let mag = 11
  return () => (mag = (mag * 16807) % 2147483647) / 2147483647
}

/** The laptop: base 330 × 12 × 220, the lid 222 high and leaning back; its screen shows `kep`, mapped onto the display. */
function laptop(ox: number, oy: number, kep: string) {
  const P = vetit(ox, oy)
  const W = 330
  const H = 12
  const D = 220
  const LH = 222
  const LEAN = 0.17
  const zl = (y: number) => D + (y - H) * LEAN
  let s = ''
  // the lid's thickness on its right edge, then the lid
  s += sokszog(P, [[W, H, zl(H)], [W, H, zl(H) + 7], [W, H + LH, zl(H + LH) + 7], [W, H + LH, zl(H + LH)]], 'r-old')
  s += sokszog(P, [[0, H, zl(H)], [W, H, zl(H)], [W, H + LH, zl(H + LH)], [0, H + LH, zl(H + LH)]], 'r-elo')
  // the display, and the screen picture as an affine map of the unit square onto it
  const i = 11
  const A = P(i, H + i + 6, zl(H + i + 6))
  const B = P(W - i, H + i + 6, zl(H + i + 6))
  const C = P(i, H + LH - i, zl(H + LH - i))
  const D2: Pont = [f(B[0] + C[0] - A[0]), f(B[1] + C[1] - A[1])]
  s += `<polygon class="r-kijelzo" points="${pontok([A, B, D2, C])}"/>`
  const m = [f(B[0] - A[0]), f(B[1] - A[1]), f(A[0] - C[0]), f(A[1] - C[1]), C[0], C[1]]
  s += `<image class="r-kep" href="${kep}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" transform="matrix(${m.join(' ')})"/>`
  s += kor(P, W / 2, H + LH - 5, zl(H + LH - 5), 1.6, 'r-pont')
  // the base, its keyboard (5 rows of 13 keys, a space bar) and the trackpad
  s += doboz(P, 0, 0, 0, W, H, D)
  let k = '<g class="r-billentyu">'
  const kx0 = 22
  const kx1 = W - 22
  const kz0 = 92
  const kz1 = D - 18
  const kw = (kx1 - kx0) / 13
  const kd = (kz1 - kz0) / 5
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 13; c++) {
      if (r === 0 && c > 3 && c < 9) {
        if (c === 4) k += sokszog(P, [[kx0 + 4 * kw + 2, H, kz0 + 2], [kx0 + 9 * kw - 2, H, kz0 + 2], [kx0 + 9 * kw - 2, H, kz0 + kd - 2], [kx0 + 4 * kw + 2, H, kz0 + kd - 2]], '')
        continue
      }
      const x = kx0 + c * kw
      const z = kz0 + r * kd
      k += sokszog(P, [[x + 2, H, z + 2], [x + kw - 2, H, z + 2], [x + kw - 2, H, z + kd - 2], [x + 2, H, z + kd - 2]], '')
    }
  }
  k += sokszog(P, [[W / 2 - 52, H, 14], [W / 2 + 52, H, 14], [W / 2 + 52, H, 76], [W / 2 - 52, H, 76]], '')
  s += k + '</g>'
  s += vonal(P, [W / 2 - 26, H - 1, 0], [W / 2 + 26, H - 1, 0], 'r-reszlet')
  return { svg: s.replaceAll(' class=""', ''), P }
}

/** The measuring instrument: a graticule display with a trace (noisy at the left, clean to the right: the brand's line), two knobs with scales, keys, three inputs, vents. */
function muszer(ox: number, oy: number) {
  const P = vetit(ox, oy)
  const W = 300
  const H = 186
  const D = 210
  let s = doboz(P, 14, -8, 10, 26, 8, 20) + doboz(P, W - 40, -8, 10, 26, 8, 20) + doboz(P, 0, 0, 0, W, H, D)
  // the carrying handle on the top
  for (const x of [60, 240]) s += `<path class="r-reszlet" d="M${P(x, H, 60).join(',')} L${P(x, H + 14, 60).join(',')} L${P(x, H + 14, 150).join(',')} L${P(x, H, 150).join(',')}"/>`
  s += vonal(P, [60, H + 14, 105], [240, H + 14, 105], 'r-vonal-vastag')
  for (let v = 0; v < 9; v++) s += vonal(P, [W, 40 + v * 13, 40], [W, 40 + v * 13, 170], 'r-reszlet')
  s += sokszog(P, [[8, 8, 0], [W - 8, 8, 0], [W - 8, H - 8, 0], [8, H - 8, 0]], 'r-keret')
  const dx0 = 20
  const dx1 = 196
  const dy0 = 52
  const dy1 = 170
  s += sokszog(P, [[dx0, dy0, 0], [dx1, dy0, 0], [dx1, dy1, 0], [dx0, dy1, 0]], 'r-kijelzo')
  let g = '<g class="r-racs">'
  for (let i = 1; i < 10; i++) g += vonal(P, [dx0 + ((dx1 - dx0) * i) / 10, dy0, 0], [dx0 + ((dx1 - dx0) * i) / 10, dy1, 0], '')
  for (let i = 1; i < 8; i++) g += vonal(P, [dx0, dy0 + ((dy1 - dy0) * i) / 8, 0], [dx1, dy0 + ((dy1 - dy0) * i) / 8, 0], '')
  s += g.replaceAll(' class=""', '') + '</g>'
  const rnd = sorozat()
  const nyom: Pont[] = []
  for (let x = dx0 + 4; x <= dx1 - 4; x += 2) {
    const t = (x - dx0) / (dx1 - dx0)
    const zaj = t < 0.38 ? (rnd() - 0.5) * 26 * (1 - t / 0.38) : 0
    nyom.push(P(x, (dy0 + dy1) / 2 + Math.sin((x - dx0) / 13) * 26 * Math.min(1, t * 2.2) + zaj, 0))
  }
  s += `<polyline class="r-jelgorbe" points="${pontok(nyom)}"/>`
  const gomb = (x: number, y: number, r: number, fok: number) => {
    const [cx, cy] = P(x, y, 0)
    let t = ''
    for (let a = -135; a <= 135; a += 27) {
      const rad = ((a - 90) * Math.PI) / 180
      t += `<line class="r-skala" x1="${f(cx + Math.cos(rad) * (r + 3))}" y1="${f(cy + Math.sin(rad) * (r + 3))}" x2="${f(cx + Math.cos(rad) * (r + 7))}" y2="${f(cy + Math.sin(rad) * (r + 7))}"/>`
    }
    const rr = ((fok - 90) * Math.PI) / 180
    t += `<circle class="r-gomb" cx="${cx}" cy="${cy}" r="${r}"/><circle class="r-gomb-belso" cx="${cx}" cy="${cy}" r="${r - 5}"/>`
    return t + `<line class="r-mutato" x1="${cx}" y1="${cy}" x2="${f(cx + Math.cos(rr) * (r - 2))}" y2="${f(cy + Math.sin(rr) * (r - 2))}"/>`
  }
  s += gomb(244, 142, 17, -40) + gomb(244, 92, 13, 60)
  for (let i = 0; i < 3; i++) s += sokszog(P, [[214 + i * 22, 52, 0], [230 + i * 22, 52, 0], [230 + i * 22, 62, 0], [214 + i * 22, 62, 0]], 'r-billentyu-1')
  const bnc = (x: number) => {
    const [cx, cy] = P(x, 28, 0)
    return `<circle class="r-gomb" cx="${cx}" cy="${cy}" r="9"/><circle class="r-gomb-belso" cx="${cx}" cy="${cy}" r="4"/><line class="r-reszlet" x1="${f(cx - 11)}" y1="${cy}" x2="${f(cx - 9)}" y2="${cy}"/><line class="r-reszlet" x1="${f(cx + 9)}" y1="${cy}" x2="${f(cx + 11)}" y2="${cy}"/>`
  }
  s += bnc(44) + bnc(92) + bnc(140)
  return { svg: s, P, bemenet: P(44, 28, 0) }
}

/** The charging pillar (device and software in one): a plinth, the column, its screen with a lightning glyph, three status lamps, the holster with the connector, a seam. */
function oszlop(ox: number, oy: number) {
  const P = vetit(ox, oy)
  const W = 70
  const H = 236
  const D = 58
  let s = doboz(P, -24, 0, -20, 118, 10, 100) + doboz(P, 0, 10, 0, W, H, D)
  s += sokszog(P, [[11, H - 76, 0], [W - 11, H - 76, 0], [W - 11, H - 22, 0], [11, H - 22, 0]], 'r-kijelzo')
  const [lx, ly] = P(35, H - 49, 0)
  s += `<path class="r-ikon" d="M${f(lx + 3)},${f(ly - 14)} L${f(lx - 6)},${f(ly + 2)} L${f(lx + 1)},${f(ly + 2)} L${f(lx - 3)},${f(ly + 14)} L${f(lx + 7)},${f(ly - 3)} L${lx},${f(ly - 3)} Z"/>`
  s += kor(P, 22, H - 96, 0, 3, 'r-lampa-arany') + kor(P, 35, H - 96, 0, 3, 'r-lampa-cian') + kor(P, 48, H - 96, 0, 3, 'r-lampa-ki')
  s += sokszog(P, [[16, 70, 0], [W - 16, 70, 0], [W - 16, 120, 0], [16, 120, 0]], 'r-keret')
  s += kor(P, W / 2, 95, 0, 12, 'r-gomb') + kor(P, W / 2 - 4, 98, 0, 2.2, 'r-gomb-belso') + kor(P, W / 2 + 4, 98, 0, 2.2, 'r-gomb-belso') + kor(P, W / 2, 90, 0, 2.2, 'r-gomb-belso')
  s += vonal(P, [0, 140, 0], [W, 140, 0], 'r-reszlet') + vonal(P, [W, 140, 0], [W, 140, D], 'r-reszlet')
  return { svg: s, P, teto: P(W / 2, H + 10, D / 2) }
}

/** The small test board on the mat (the engineering side's work piece): the board, two chips, traces, a test point. */
function nyak(ox: number, oy: number) {
  const P = vetit(ox, oy)
  let s = doboz(P, 0, 0, 0, 180, 5, 120, 'r-nyak') + doboz(P, 30, 5, 40, 44, 7, 36) + doboz(P, 104, 5, 64, 28, 6, 24)
  const utak: readonly (readonly (readonly [number, number])[])[] = [
    [[74, 58], [96, 58], [104, 76]],
    [[52, 40], [52, 20], [150, 20]],
    [[132, 76], [160, 76], [160, 100]],
    [[30, 58], [12, 58], [12, 100]],
  ]
  for (const t of utak) s += `<polyline class="r-nyomvonal" points="${pontok(t.map(([x, z]) => P(x, 5, z)))}"/>`
  for (let i = 0; i < 5; i++) s += vonal(P, [36 + i * 8, 12, 40], [36 + i * 8, 12, 46], 'r-reszlet')
  const tp = P(150, 5, 20)
  s += `<circle class="r-gomb" cx="${tp[0]}" cy="${tp[1]}" r="3.2"/>`
  return { svg: s, P, meropont: tp }
}

/** Where each object stands on the board (the approved arrangement: pillar behind, laptop front-left, instrument front-right, the board beside it). */
const ALLAS = { laptop: [40, 560], oszlop: [430, 330], muszer: [500, 765], nyak: [250, 770] } as const

/** The board: the whole drawing's viewBox. */
export const NEZET = [20, 40, 920, 800] as const

/** A cubic Bézier: its path and its midpoint (where the signal rests when nothing moves). */
function kobos(a: Pont, c1: Pont, c2: Pont, b: Pont) {
  const kozep: Pont = [f((a[0] + 3 * c1[0] + 3 * c2[0] + b[0]) / 8), f((a[1] + 3 * c1[1] + 3 * c2[1] + b[1]) / 8)]
  return { d: `M${a[0]},${a[1]} C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${b[0]},${b[1]}`, kozep }
}

/** A sagging cable between two points. */
function lelogo(a: Pont, b: Pont, belogas: number) {
  const mx = (a[0] + b[0]) / 2
  return kobos(a, [a[0] + (mx - a[0]) * 0.2, a[1] + belogas], [b[0] - (b[0] - mx) * 0.2, b[1] + belogas], b)
}

/** A numbered balloon (r 16) with its leader line ending in a dot on the object; `resz` ties it to its row of the parts list. */
function ballon(x: number, y: number, ax: number, ay: number, n: number, resz: string) {
  const d = Math.hypot(ax - x, ay - y)
  const ex = f(x + ((ax - x) / d) * 16)
  const ey = f(y + ((ay - y) / d) * 16)
  return `<g class="r-ballon r-ballon-${resz}" data-ballon="${resz}"><line class="r-mutato-vonal" x1="${ex}" y1="${ey}" x2="${ax}" y2="${ay}"/><circle class="r-mutato-pont" cx="${ax}" cy="${ay}" r="2.6"/><circle class="r-ballon-kor" cx="${f(x)}" cy="${f(y)}" r="16"/><text class="r-ballon-szam" x="${f(x)}" y="${f(y + 1)}">${n}</text></g>`
}

/**
 * The part pages' close-ups: the same board seen from near its object, as a viewBox on the same geometry ("the camera travels to the object", DESIGN.md section 4).
 * The objects that the frame cuts into fade back (muhely.css, `data-fokusz`), and only the object's own balloon stays.
 */
export const KOZELI = {
  weboldal: [30, 170, 600, 440],
  mernoki: [230, 430, 720, 410],
  egyedi: [330, 40, 400, 380],
} as const satisfies Record<string, readonly [number, number, number, number]>

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * The whole drawing. `kep`: the laptop screen's picture (a URL); `cim`: the drawing's accessible name; `jelmondat`: the slogan on the dimension line under the desk;
 * `szamok`: the balloon numbers by part (the same numbers as the parts list). The signal dot rides the probe cable only where motion is allowed (asztal.css, inside
 * prefers-reduced-motion: no-preference: its path is the cable's own, passed as a custom property); elsewhere it rests at the cable's midpoint.
 * `kozeli`: a part page's close-up of one object (KOZELI) instead of the whole board.
 */
export function asztalRajz({
  kep,
  cim,
  jelmondat,
  szamok,
  kozeli,
}: {
  kep: string
  cim: string
  jelmondat: string
  szamok: Record<'weboldal' | 'mernoki' | 'egyedi', number>
  kozeli?: keyof typeof KOZELI
}): string {
  const L = laptop(...ALLAS.laptop, kep)
  const O = oszlop(...ALLAS.oszlop)
  const M = muszer(...ALLAS.muszer)
  const N = nyak(...ALLAS.nyak)
  const nezet = (kozeli ? KOZELI[kozeli] : NEZET).join(' ')
  let s = `<svg class="rajz"${kozeli ? ` data-fokusz="${kozeli}"` : ''} viewBox="${nezet}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${attr(cim)}" focusable="false">
<defs><pattern id="r-sraff" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="r-sraff-alap" width="7" height="7"/><line class="r-sraff-vonal" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>`
  // the mat: oblique lines into the depth and the desk's front edge
  s += '<g class="r-alatet">'
  for (let i = 0; i < 8; i++) s += `<line x1="${30 + i * 125}" y1="800" x2="${30 + i * 125 + 320}" y2="608"/>`
  s += '<line x1="30" y1="800" x2="930" y2="800"/></g>'
  // centre lines (dash-dot): the pillar's axis, the laptop's axis, the instrument display's horizontal axis
  const ot = O.teto
  const lx = L.P(165, 0, 0)[0]
  const mk = M.P(108, 111, 0)
  s += `<g class="r-kozep"><line x1="${ot[0]}" y1="${f(ot[1] - 30)}" x2="${ot[0]}" y2="${f(ot[1] + 300)}"/><line x1="${lx}" y1="200" x2="${lx}" y2="590"/><line x1="${f(mk[0] - 120)}" y1="${mk[1]}" x2="${f(mk[0] + 130)}" y2="${mk[1]}"/></g>`
  s += `<g data-targy="egyedi">${O.svg}</g>`
  s += `<g data-targy="weboldal">${L.svg}</g>`
  // the gold cable: from the pillar to the laptop
  const a = O.P(70, 34, 40)
  const b = L.P(330, 6, 70)
  s += `<path class="r-kabel r-kabel-arany" d="M${a[0]},${a[1]} C${f(a[0] + 40)},${f(a[1] + 120)} ${f(b[0] + 70)},${f(b[1] + 40)} ${b[0]},${b[1]}"/>`
  s += `<g data-targy="mernoki">${N.svg}${M.svg}</g>`
  // the cyan probe cable: from the board's test point into the instrument's first input; the signal runs along it
  const kabel = lelogo(N.meropont, M.bemenet, 70)
  s += `<path class="r-kabel r-kabel-cian" d="${kabel.d}"/>`
  s += `<circle class="r-jel" r="4.5" style="--jel-ut: path('${kabel.d}'); --jel-x: ${kabel.kozep[0]}px; --jel-y: ${kabel.kozep[1]}px"/>`
  // the balloons: 1 the laptop's screen, 2 the instrument's back corner, 3 the pillar's side
  const lp = L.P(40, 200, 220 + 188 * 0.17)
  const mp = M.P(300, 186, 120)
  const op = O.P(70, 200, 20)
  s += ballon(lp[0] - 40, lp[1] - 90, lp[0], lp[1], szamok.weboldal, 'weboldal')
  s += ballon(mp[0] + 40, mp[1] - 80, mp[0], mp[1], szamok.mernoki, 'mernoki')
  s += ballon(op[0] + 90, op[1] - 60, op[0], op[1], szamok.egyedi, 'egyedi')
  // the dimension line under the desk: "from the signal to the browser"
  const y = 820
  const x0 = 40
  const x1 = 905
  const kx = (x0 + x1) / 2
  s += `<g class="r-meret"><line x1="${x0}" y1="${y - 26}" x2="${x0}" y2="${y + 8}"/><line x1="${x1}" y1="${y - 64}" x2="${x1}" y2="${y + 8}"/><line x1="${x0}" y1="${y}" x2="${kx - 136}" y2="${y}"/><line x1="${kx + 136}" y1="${y}" x2="${x1}" y2="${y}"/><path class="r-meret-nyil" d="M${x0},${y} l12,-3.5 v7 z M${x1},${y} l-12,-3.5 v7 z"/><text class="r-meret-szoveg" x="${kx}" y="${y + 4}">${attr(jelmondat)}</text></g>`
  return s + '</svg>'
}

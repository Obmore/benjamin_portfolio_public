// The workbench as one technical drawing ("B · Rajzlap", the owner-approved UI spec of 2026-12-14; DESIGN.md sections 3a and 4b): the home page's picture on a phone, without WebGL and
// before the 3D scene has drawn, and the scene's own fallback. Since 2026-12-15 (PR C) it is TAKEN FROM THE 3D MODEL: the same laptop, oscilloscope and test board as public/vilag/asztal.glb,
// seen from the scene's own camera direction, hidden lines removed (scripts/modellek/rajz-epit.mjs writes rajz-adat.ts; nothing computes geometry here). The pens are the ISO line series:
// outline 1.4 px, edges 1 px, details and hatching 0.7 px, cables 2 px. The 45-degree hatching marks the faces turned from the fixed drawing light. The laptop screen shows the
// page's own picture, the instrument screen a graticule with the brand's trace (noisy at the left, clean to the right), both on the model's own screen quads (an affine map each).
// Numbered balloons with leader lines (the same numbers as the parts list beside the drawing) and a dimension line under the desk carrying the slogan. No glow, no light blobs.
// Built into the page at build time. No colour literal: strokes and fills are classes whose colours are tokens (muhely.css).
import { RAJZ } from './rajz-adat'

const f = (n: number) => Math.round(n * 10) / 10

/** The board: the whole drawing's viewBox. */
export const NEZET = [20, 40, 920, 800] as const

type Pont = readonly [number, number]
/** A screen quad's uv square mapped onto the drawing: matrix(a b c d e f). */
type Matrix = readonly number[]
const matrix = (m: Matrix) => `matrix(${m.join(' ')})`
const hol = (m: Matrix, u: number, v: number): Pont => [f(m[0] * u + m[2] * v + m[4]), f(m[1] * u + m[3] * v + m[5])]

/** One path per pen: the part's edges as classes (outline, edge, detail). */
function vonalak(csoport: Readonly<Record<string, readonly string[]>>): string {
  let s = ''
  for (const tip of ['hajszal', 'el', 'kontur']) {
    const d = csoport[tip]
    if (d?.length) s += `<path class="r-${tip}" d="${d.join('')}"/>`
  }
  return s
}

/** A deterministic random series (the noisy part of the trace): the same picture on every build. */
function sorozat() {
  let mag = 11
  return () => (mag = (mag * 16807) % 2147483647) / 2147483647
}

/** The instrument's screen on its quad: a graticule and the trace, noisy at the left and a clean sine to the right (the brand's line), in the quad's own 0..1 square. */
function szkopKepernyo(m: Matrix): string {
  let s = `<g transform="${matrix(m)}"><rect class="r-kijelzo" width="1" height="1"/>`
  let g = '<g class="r-racs">'
  for (let i = 1; i < 10; i++) g += `<line x1="${i / 10}" y1="0" x2="${i / 10}" y2="1"/>`
  for (let i = 1; i < 8; i++) g += `<line x1="0" y1="${i / 8}" x2="1" y2="${i / 8}"/>`
  s += g + '</g>'
  const rnd = sorozat()
  const nyom: string[] = []
  for (let x = 0.03; x <= 0.97; x += 0.012) {
    const t = (x - 0.03) / 0.94
    const zaj = t < 0.38 ? (rnd() - 0.5) * 0.3 * (1 - t / 0.38) : 0
    nyom.push(`${f(x * 1000) / 1000},${Math.round((0.5 - Math.sin(t * 15) * 0.2 * Math.min(1, t * 2.2) - zaj) * 1000) / 1000}`)
  }
  return s + `<polyline class="r-jelgorbe" points="${nyom.join(' ')}"/></g>`
}

/** A numbered balloon (r 16) with its leader line ending in a dot on the object; `resz` ties it to its row of the parts list. */
function ballon(x: number, y: number, ax: number, ay: number, n: number, resz: string) {
  const d = Math.hypot(ax - x, ay - y)
  const ex = f(x + ((ax - x) / d) * 16)
  const ey = f(y + ((ay - y) / d) * 16)
  return `<g class="r-ballon r-ballon-${resz}" data-ballon="${resz}"><line class="r-mutato-vonal" x1="${ex}" y1="${ey}" x2="${ax}" y2="${ay}"/><circle class="r-mutato-pont" cx="${ax}" cy="${ay}" r="2.6"/><circle class="r-ballon-kor" cx="${f(x)}" cy="${f(y)}" r="16"/><text class="r-ballon-szam" x="${f(x)}" y="${f(y + 1)}">${n}</text></g>`
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * The whole drawing. `kep`: the laptop screen's picture (a URL); `cim`: the drawing's accessible name; `jelmondat`: the slogan on the dimension line under the desk;
 * `szamok`: the balloon numbers by part (the same numbers as the parts list). The signal dot rides the cyan cable only where motion is allowed (asztal.css, inside
 * prefers-reduced-motion: no-preference: its path is the cable's own, passed as a custom property); elsewhere it rests at the cable's midpoint.
 */
export function asztalRajz({
  kep,
  cim,
  jelmondat,
  szamok,
}: {
  kep: string
  cim: string
  jelmondat: string
  szamok: Record<'weboldal' | 'mernoki', number>
}): string {
  const nezet = NEZET.join(' ')
  const lk = RAJZ.kepernyok['l_kepernyo']
  const mk = RAJZ.kepernyok['m_kepernyo']
  let s = `<svg class="rajz" viewBox="${nezet}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${attr(cim)}" focusable="false">`
  // the desk's grid (lines on the ground, hidden where an object stands on them) and the hatching of the faces turned from the drawing light
  s += `<g class="r-alatet"><path d="${RAJZ.alatet.join('')}"/></g>`
  s += `<path class="r-sraff" d="${RAJZ.sraff.join('')}"/>`
  // the laptop: the screen picture on the model's own screen quad, then its lines
  const lt = [hol(lk, 0, 0), hol(lk, 1, 0), hol(lk, 1, 1), hol(lk, 0, 1)]
  s += `<g data-targy="weboldal"><polygon class="r-kijelzo" points="${lt.map((p) => p.join(',')).join(' ')}"/>`
  s += `<image class="r-kep" href="${kep}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" transform="${matrix(lk)}"/>`
  s += vonalak(RAJZ.weboldal) + '</g>'
  // the instrument and its test board
  s += `<g data-targy="mernoki">${szkopKepernyo(mk)}${vonalak(RAJZ.mernoki)}</g>`
  // centre lines (dash-dot): the laptop's vertical axis through the screen, the instrument display's horizontal axis
  const l0 = hol(lk, 0.5, -0.12)
  const l1 = hol(lk, 0.5, 1.22)
  const m0 = hol(mk, -0.34, 0.5)
  const m1 = hol(mk, 1.34, 0.5)
  s += `<g class="r-kozep"><line x1="${l0[0]}" y1="${l0[1]}" x2="${l1[0]}" y2="${l1[1]}"/><line x1="${m0[0]}" y1="${m0[1]}" x2="${m1[0]}" y2="${m1[1]}"/></g>`
  // the cables: gold from the laptop to the instrument's input, cyan from its output to the test board; the signal dot rides the cyan one
  const arany = RAJZ.kabel.find((k) => k.szin === 'arany')
  const cian = RAJZ.kabel.find((k) => k.szin === 'cian')
  if (arany) s += `<path class="r-kabel r-kabel-arany" d="${arany.d}"/>`
  if (cian) {
    s += `<path class="r-kabel r-kabel-cian" d="${cian.d}"/>`
    s += `<circle class="r-jel" r="4.5" style="--jel-ut: path('${cian.d}'); --jel-x: ${cian.kozep[0]}px; --jel-y: ${cian.kozep[1]}px"/>`
  }
  // the balloons: 1 the laptop, 2 the instrument
  const lp = RAJZ.ballonok.weboldal
  const mp = RAJZ.ballonok.mernoki
  s += ballon(lp[0] - 50, lp[1] - 70, lp[0], lp[1], szamok.weboldal, 'weboldal')
  s += ballon(mp[0] + 56, mp[1] - 56, mp[0], mp[1], szamok.mernoki, 'mernoki')
  // the dimension line under the desk: "from the signal to the browser"
  const y = 820
  const x0 = 40
  const x1 = 905
  const kx = (x0 + x1) / 2
  s += `<g class="r-meret"><line x1="${x0}" y1="${y - 26}" x2="${x0}" y2="${y + 8}"/><line x1="${x1}" y1="${y - 64}" x2="${x1}" y2="${y + 8}"/><line x1="${x0}" y1="${y}" x2="${kx - 136}" y2="${y}"/><line x1="${kx + 136}" y1="${y}" x2="${x1}" y2="${y}"/><path class="r-meret-nyil" d="M${x0},${y} l12,-3.5 v7 z M${x1},${y} l-12,-3.5 v7 z"/><text class="r-meret-szoveg" x="${kx}" y="${y + 4}">${attr(jelmondat)}</text></g>`
  return s + '</svg>'
}

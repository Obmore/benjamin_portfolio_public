// The workbench as one technical drawing ("B · Rajzlap", the owner-approved UI spec of 2026-12-14; DESIGN.md sections 3a and 4b): the home page's picture on a phone, without WebGL and
// before the 3D scene has drawn, and the scene's own fallback. Since 2026-12-15 (PR C) it is TAKEN FROM THE 3D MODEL: the same laptop and plotter as public/vilag/asztal.glb,
// seen from the scene's own camera direction, hidden lines removed (scripts/modellek/rajz-epit.mjs writes rajz-adat.ts; nothing computes geometry here). The pens are the ISO line series:
// outline 1.4 px, edges 1 px, details and hatching 0.7 px, cables 2 px. The 45-degree hatching marks the faces turned from the fixed drawing light. The laptop screen shows the
// plotter's reading (kepernyo.ts), the plotter's sheet its system plan (2026-12-17: the arm pen plotter replaced the QR machine, which had replaced the oscilloscope and the test board), both on the
// model's own screen quads (an affine map each).
// Numbered balloons with leader lines (the same numbers as the parts list beside the drawing) and a dimension line under the desk carrying the slogan. No glow, no light blobs.
// Built into the page at build time. No colour literal: strokes and fills are classes whose colours are tokens (muhely.css).
import { ELO, type Gorbe } from './kepernyo'
import { RAJZ, type RajzReteg } from './rajz-adat'

const f = (n: number) => Math.round(n * 10) / 10

/** The board: the whole drawing's viewBox. */
export const NEZET = [20, 40, 920, 800] as const

type Pont = readonly [number, number]
/** A screen quad's uv square mapped onto the drawing: matrix(a b c d e f). */
type Matrix = readonly number[]
const matrix = (m: Matrix) => `matrix(${m.join(' ')})`
const hol = (m: Matrix, u: number, v: number): Pont => [f(m[0] * u + m[2] * v + m[4]), f(m[1] * u + m[3] * v + m[5])]

/** A picture on its quad. The group is the quad's unit square: the motion lays its covers in it, over the picture (src/site/epul-futtat.ts). */
const kepe = (url: string, m: Matrix, resz: string, rajta = '') =>
  `<g class="r-kep" data-kepe="${resz}" transform="${matrix(m)}"><image href="${url}" width="1" height="1" preserveAspectRatio="none"/>${rajta}</g>`

export interface Elo {
  ertek: string
  jo: string
  hibas: string
  gorbe: Gorbe
}
/** What changes on the laptop's screen (kepernyo.ts), in the picture's own pixels: the line over the reading, the reading, the curve. `data-elo`: the piece's place in the play's order (epul.ts, KEP.elemek).
 *  The letters take the type tokens with a --k of the screen's own (src/site/rendszer.css): the screen is a sheet of its own size. */
const elo = ({ ertek, jo, hibas, gorbe: g }: Elo) =>
  `<g class="r-elo" style="--kijelzo-kek:${ELO.kek};--kijelzo-halk:${ELO.halk}" transform="scale(${1 / ELO.w} ${1 / ELO.h})">` +
  `<text class="r-elo-ertek" data-elo="1" x="${ELO.ertek.x}" y="${ELO.ertek.y}" style="--k:${ELO.ertek.meret / 30}px">${ertek}</text>` +
  `<text class="r-elo-jel" data-elo="0" x="${ELO.jel.x}" y="${ELO.jel.y}" style="--k:${(ELO.jel.meret / 17).toFixed(3)}px" data-tartott="${attr(hibas)}">${jo}</text>` +
  `<g data-elo="2"><path class="r-elo-vonal" d="${g.vonal}"/><path class="r-elo-tartott" d="${g.tartott}"/><circle class="r-elo-pont" cx="${g.x}" cy="${g.y}" r="15"/></g></g>`

/** One path per pen: the part's edges as classes (outline, edge, detail). */
function vonalak(csoport: Readonly<Record<string, readonly string[]>>): string {
  let s = ''
  for (const tip of ['hajszal', 'el', 'kontur']) {
    const d = csoport[tip]
    if (d?.length) s += `<path class="r-${tip}" d="${d.join('')}"/>`
  }
  return s
}

/** A numbered balloon (r 16) with its leader line ending in a dot on the object; `resz` ties it to its row of the parts list. The ring and the number (.r-ballon-fej) grow together
 *  on a small drawing (muhely.css, --rajz-nagy), so that the number stays readable. */
function ballon(x: number, y: number, ax: number, ay: number, n: number, resz: string) {
  const d = Math.hypot(ax - x, ay - y)
  const ex = f(x + ((ax - x) / d) * 16)
  const ey = f(y + ((ay - y) / d) * 16)
  return `<g class="r-ballon r-ballon-${resz}" data-ballon="${resz}"><line class="r-mutato-vonal" x1="${ex}" y1="${ey}" x2="${ax}" y2="${ay}"/><circle class="r-mutato-pont" cx="${ax}" cy="${ay}" r="2.6"/><g class="r-ballon-fej" style="transform-origin:${f(x)}px ${f(y)}px"><circle class="r-ballon-kor" cx="${f(x)}" cy="${f(y)}" r="16"/><text class="r-ballon-szam" x="${f(x)}" y="${f(y + 1)}">${n}</text></g></g>`
}

/** A moving part of the plotter over the still drawing: the paper under it, its hatching and lines, and what rides on it (`belul`). `nev` marks the group that moves; the cut-out where something
 *  stands before the part (the saddle before the arm, the clamp before the pen) stays where it is. */
function reteg(r: RajzReteg, nev: 'kar' | 'toll', belul = ''): string {
  const id = `r-takar-${nev}`
  return (
    `<clipPath id="${id}"><path clip-rule="evenodd" d="M-999-999H1999V1999H-999z${r.takar}"/></clipPath>` +
    `<g clip-path="url(#${id})"><g data-mozgo="${nev}"${nev === 'toll' ? ` data-emel="${RAJZ.tollEmel}"` : ''}>` +
    `<path class="r-fedo" d="${r.sziluett}"/><path class="r-sraff" d="${r.sraff.join('')}"/>${vonalak(r.vonal)}${belul}</g></g>`
  )
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** The mark of a stopped message: a crossed ring. */
export const HIBA_JEL = '<g class="hiba-jel"><circle r="9"/><path d="M-4-4L4 4M4-4L-4 4"/></g>'

/**
 * The whole drawing. `kep`: the laptop screen's picture (a URL), `kepen`: what is written over it; `lap`: the plotter's sheet picture (a URL); `cim`: the drawing's accessible name; `jelmondat`: the slogan on the dimension line under the desk;
 * `szamok`: the balloon numbers by part (the same numbers as the parts list). The signal dot rides the cyan cable only where motion is allowed (asztal.css, inside
 * prefers-reduced-motion: no-preference: its path is the cable's own, passed as a custom property); elsewhere it rests at the cable's midpoint.
 */
export function asztalRajz({
  kep,
  kepen,
  lap,
  cim,
  jelmondat,
  szamok,
}: {
  kep: string
  kepen: Elo
  lap: string
  cim: string
  jelmondat: string
  szamok: Record<'weboldal' | 'mernoki', number>
}): string {
  const nezet = NEZET.join(' ')
  const lk = RAJZ.kepernyok['l_kepernyo']
  const mk = RAJZ.kepernyok['g_lap']
  let s = `<svg class="rajz" viewBox="${nezet}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${attr(cim)}" focusable="false">`
  // the desk's grid (lines on the ground, hidden where an object stands on them) and the hatching of the faces turned from the drawing light
  s += `<g class="r-alatet"><path d="${RAJZ.alatet.join('')}"/></g>`
  s += `<path class="r-sraff" d="${RAJZ.sraff.join('')}"/>`
  // the laptop: the screen picture on the model's own screen quad, then its lines
  const lt = [hol(lk, 0, 0), hol(lk, 1, 0), hol(lk, 1, 1), hol(lk, 0, 1)]
  s += `<g data-targy="weboldal"><polygon class="r-kijelzo" points="${lt.map((p) => p.join(',')).join(' ')}"/>`
  s += kepe(kep, lk, 'weboldal', elo(kepen))
  s += vonalak(RAJZ.weboldal) + '</g>'
  // the plotter: the sheet's picture on the model's own sheet quad, then its lines
  const mt = [hol(mk, 0, 0), hol(mk, 1, 0), hol(mk, 1, 1), hol(mk, 0, 1)]
  s += `<g data-targy="mernoki"><polygon class="r-kijelzo" points="${mt.map((p) => p.join(',')).join(' ')}"/>`
  s += kepe(lap, mk, 'mernoki')
  s += vonalak(RAJZ.mernoki) + '</g>'
  // centre line (dash-dot): the sheet's long axis, on the sheet's two sides only. (A line across the plan, and the laptop's own axis across its screen, ran over the pictures on them.)
  const kozep: readonly (readonly [Pont, Pont])[] = [
    [hol(mk, -0.08, 0.5), hol(mk, -0.01, 0.5)],
    [hol(mk, 1.01, 0.5), hol(mk, 1.12, 0.5)],
  ]
  s += `<g class="r-kozep">${kozep.map(([a, b]) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`).join('')}</g>`
  // the cables: gold from the laptop to the middle of the desk, cyan from there to the plotter; the signal dot rides the cyan one
  const arany = RAJZ.kabel.find((k) => k.szin === 'arany')
  const cian = RAJZ.kabel.find((k) => k.szin === 'cian')
  if (arany) s += `<path class="r-kabel r-kabel-arany" d="${arany.d}"/>`
  if (cian) {
    s += `<path class="r-kabel r-kabel-cian" d="${cian.d}"/>`
    s += `<circle class="r-jel" r="4.5" style="--jel-ut: path('${cian.d}'); --jel-x: ${cian.kozep[0]}px; --jel-y: ${cian.kozep[1]}px"/>`
  }
  // the plugs at the two ends: the cable goes into the machines, it does not stop beside them
  for (const k of RAJZ.dugok) s += `<path class="r-dugo r-dugo-${k.szin}" d="${k.d}"/>`
  // a damaged answer (asztal.ts, `data-hiba` on the page): it sets out from the plotter and is stopped in the middle of the cable
  if (cian) s += `<g class="r-hiba" style="--jel-ut: path('${cian.d}'); --jel-x: ${RAJZ.kabelKozep[0]}px; --jel-y: ${RAJZ.kabelKozep[1]}px">${HIBA_JEL}</g>`
  // the plotter's arm and, on it, the pen: over the sheet, the axis and the cable, each a layer that can move (src/site/epul-futtat.ts)
  s += `<g data-targy="mernoki">${reteg(RAJZ.szan, 'kar', reteg(RAJZ.toll, 'toll'))}</g>`
  // the balloons: 1 the laptop, 2 the plotter
  const lp = RAJZ.ballonok.weboldal
  const mp = RAJZ.ballonok.mernoki
  s += ballon(lp[0] - 50, lp[1] - 70, lp[0], lp[1], szamok.weboldal, 'weboldal')
  s += ballon(mp[0] + 44, mp[1] - 66, mp[0], mp[1], szamok.mernoki, 'mernoki')
  // the dimension line under the desk: "from the signal to the browser" (its two halves stretch from the caption and its ends appear once, on the home page: mozdulat-fooldal.css, 03)
  const y = 820
  const x0 = 40
  const x1 = 905
  const kx = (x0 + x1) / 2
  s += `<g class="r-meret"><line class="r-meret-vege" x1="${x0}" y1="${y - 26}" x2="${x0}" y2="${y + 8}"/><line class="r-meret-vege" x1="${x1}" y1="${y - 26}" x2="${x1}" y2="${y + 8}"/><line class="r-meret-bal" x1="${x0}" y1="${y}" x2="${kx - 136}" y2="${y}"/><line class="r-meret-jobb" x1="${kx + 136}" y1="${y}" x2="${x1}" y2="${y}"/><path class="r-meret-nyil r-meret-vege" d="M${x0},${y} l12,-3.5 v7 z M${x1},${y} l-12,-3.5 v7 z"/><text class="r-meret-szoveg" style="transform-origin:${kx}px ${y}px" x="${kx}" y="${y + 4}">${attr(jelmondat)}</text></g>`
  return s + '</svg>'
}

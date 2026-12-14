// The night workbench as one SVG line drawing (concept "B · Műhelyasztal", DESIGN.md): a laptop (Weboldal), a charging pillar (Egyedi rendszer) and a measuring instrument
// (Mérnöki megoldások) on a dotted cutting mat, joined by a cable. It is the home page's picture and the world's plain fallback; the WebGL world is built from the same geometry later.
// Built into the page at build time (Asztal.tsx). No colour literal: strokes and fills are classes whose colours are tokens (asztal.css); gradient stops take `stop-color` from CSS.
// Coordinates are the 1440 x 900 design board of the approved concept.

export const RAJZ_W = 1440
export const RAJZ_H = 900

/** Where each object stands on the board: the doors line up under these x positions (asztal.css reads the same numbers as percentages). */
export const ALLAS = { weboldal: [360, 610], egyedi: [730, 632], mernoki: [1100, 560], panel: [1150, 650] } as const

const f = (n: number) => n.toFixed(1)

/** A deterministic noisy polyline (the raw signal): the same picture on every build. */
function zajos(x0: number, x1: number, y: number, amp: number, lepes: number, csillapit = false): string {
  let mag = 11
  const rnd = () => (mag = (mag * 16807) % 2147483647) / 2147483647
  const pts: string[] = []
  for (let x = x0; x <= x1; x += lepes) {
    const t = (x - x0) / (x1 - x0)
    const a = csillapit ? amp * (1 - t) * (1 - t) + 0.5 : amp
    pts.push(`${f(x)},${f(y + (rnd() - 0.5) * 2 * a)}`)
  }
  return pts.join(' ')
}

/** A clean sine (the signal after the work). */
function szinusz(x0: number, x1: number, y: number, amp: number, per: number, lepes = 2): string {
  const pts: string[] = []
  for (let x = x0; x <= x1; x += lepes) pts.push(`${f(x)},${f(y - Math.sin(((x - x0) / per) * Math.PI * 2) * amp)}`)
  return pts.join(' ')
}

/** The cutting mat in perspective: dots at the crossings, faded toward the horizon. */
function alatet(): string {
  const vpx = 720
  const vpy = 330
  const hor = 450
  let s = '<g class="r-alatet" mask="url(#r-alatet-maszk)">'
  for (let i = 1; i < 16; i++) {
    const t = i / 15
    const y = hor + (RAJZ_H - hor) * t * t
    const k = (y - vpy) / (RAJZ_H - vpy)
    for (let x = -2400; x <= RAJZ_W + 2400; x += 60) {
      const px = vpx + (x - vpx) * k
      if (px < -10 || px > RAJZ_W + 10) continue
      s += `<circle cx="${f(px)}" cy="${f(y)}" r="${(0.6 + 1.3 * t).toFixed(2)}"/>`
    }
  }
  return s + '</g>'
}

/** The laptop: the web part. Its screen shows real work (`kep`: a screenshot of a site we made, clipped to the screen). */
function laptop(kep: string): string {
  const sorok = [0, 1, 2, 3].map((r) => `<line x1="${-160 + r * 8}" y1="${10 + r * 9}" x2="${160 - r * 8}" y2="${10 + r * 9}" stroke-width=".8" opacity=".35"/>`).join('')
  return `<g class="r-arany r-izzo" fill="none" stroke-width="2" stroke-linejoin="round">
  <path class="r-lap" d="M-140,-190 L140,-190 L150,0 L-150,0 Z"/>
  <path class="r-lap" d="M-150,0 L150,0 L196,52 L-196,52 Z"/>
  <path d="M-40,40 L40,40 L44,48 L-44,48 Z" stroke-width="1.2" opacity=".7"/>${sorok}
  </g>
  <clipPath id="r-kepernyo"><path d="M-128,-178 L128,-178 L136,-12 L-136,-12 Z"/></clipPath>
  <image href="${kep}" x="-136" y="-178" width="272" height="170" preserveAspectRatio="xMidYMin slice" clip-path="url(#r-kepernyo)" class="r-kep"/>
  <path class="r-arany r-kepkeret" d="M-128,-178 L128,-178 L136,-12 L-136,-12 Z" fill="none" stroke-width="1"/>`
}

/** The charging pillar: the custom-system part, fed by both cables. */
function oszlop(): string {
  return `<g class="r-hib r-izzo" fill="none" stroke-width="2" stroke-linejoin="round">
  <path class="r-lap" d="M-34,-150 L-14,-166 L46,-166 L26,-150 Z"/>
  <path class="r-lap" d="M26,-150 L46,-166 L46,14 L26,30 Z"/>
  <rect class="r-lap" x="-34" y="-150" width="60" height="180"/>
  <rect x="-24" y="-136" width="40" height="30" rx="2" stroke-width="1.3"/>
  <polyline class="r-arany" points="-8,-130 -14,-120 -4,-120 -10,-110" stroke-width="1.6"/>
  <circle class="r-pont-arany" cx="-14" cy="-92" r="3"/><circle class="r-pont-cian" cx="-4" cy="-92" r="3"/><circle cx="6" cy="-92" r="3" stroke-width="1.1"/>
  <path d="M-34,-60 L-62,-60 L-62,-20 L-34,-20" stroke-width="1.6"/><circle cx="-62" cy="-40" r="5" stroke-width="1.4"/>
  <path class="r-lap" d="M-70,30 L70,30 L92,46 L-48,46 Z" stroke-width="1.6"/>
  </g>`
}

/** The measuring instrument: the engineering part. A raw signal enters its screen, a clean one leaves: the brand's line. */
function muszer(): string {
  const racsF = [1, 2, 3, 4, 5].map((i) => `<line x1="${-104 + i * 25}" y1="-134" x2="${-104 + i * 25}" y2="-22" stroke-width=".6" opacity=".35"/>`).join('')
  const racsV = [1, 2, 3].map((i) => `<line x1="-104" y1="${-134 + i * 28}" x2="46" y2="${-134 + i * 28}" stroke-width=".6" opacity=".35"/>`).join('')
  const gombok = [0, 1, 2].map((i) => `<circle cx="86" cy="${-116 + i * 40}" r="11" stroke-width="1.4"/><line x1="86" y1="${-116 + i * 40}" x2="92" y2="${-124 + i * 40}" stroke-width="1.4"/>`).join('')
  return `<g class="r-cian r-izzo" fill="none" stroke-width="2" stroke-linejoin="round">
  <path class="r-lap" d="M-120,-150 L-94,-172 L146,-172 L120,-150 Z"/>
  <path class="r-lap" d="M120,-150 L146,-172 L146,-6 L120,16 Z"/>
  <rect class="r-lap" x="-120" y="-150" width="240" height="166"/>
  <rect x="-104" y="-134" width="150" height="112" rx="3" stroke-width="1.3"/>${racsF}${racsV}
  <polyline points="${zajos(-100, -30, -78, 20, 2.5)}" stroke-width="1.6"/>
  <polyline class="r-cian-forro" points="${szinusz(-30, 42, -78, 20, 24)}" stroke-width="1.8"/>${gombok}
  <circle cx="-80" cy="2" r="4" stroke-width="1.2"/><circle cx="-60" cy="2" r="4" stroke-width="1.2"/>
  </g>`
}

/** A circuit board beside the instrument. */
function panel(): string {
  const labak = [0, 1, 2, 3].map((i) => `<line x1="${-24 + i * 12}" y1="14" x2="${-26 + i * 12}" y2="8" stroke-width="1"/>`).join('')
  return `<g class="r-cian r-izzo" fill="none" stroke-width="1.6" stroke-linejoin="round">
  <path class="r-lap" d="M-120,0 L110,0 L160,58 L-90,58 Z"/>
  <path d="M-30,14 L20,14 L30,34 L-20,34 Z" stroke-width="1.4"/>${labak}
  <path d="M30,24 L70,24 L84,42" stroke-width="1.1"/><path d="M-20,24 L-70,24 L-80,12" stroke-width="1.1"/><path d="M0,34 L6,50 L70,50" stroke-width="1.1"/>
  <circle cx="-84" cy="10" r="3" stroke-width="1"/><circle cx="90" cy="46" r="3" stroke-width="1"/><rect x="60" y="8" width="22" height="10" stroke-width="1"/>
  </g>`
}

/** The two cables: gold from the pillar to the laptop, cyan from the instrument to the pillar. Their paths are also the signal's track (asztal.css: offset-path). */
export const KABEL = {
  arany: 'M660,640 C 610,690 560,670 520,650',
  cian: 'M1050,705 C 990,720 860,700 778,652',
} as const

/**
 * The part pages' close-ups: the same board seen from near its object ("the camera travels to the object", DESIGN.md section 4), as a viewBox on the same geometry.
 * The other objects that the frame cuts into are faded by CSS (`data-fokusz`).
 */
export const KOZELI = {
  weboldal: [110, 380, 560, 350],
  mernoki: [880, 360, 520, 360],
  egyedi: [560, 420, 400, 300],
} as const satisfies Record<string, readonly [number, number, number, number]>

/**
 * The whole drawing. `kep` is the laptop screen's picture (a URL), `cim` the drawing's accessible name. The two signal dots ride the cables only where motion is allowed
 * (asztal.css, inside prefers-reduced-motion: no-preference); elsewhere they rest at their midpoints, as in the concept's still.
 * `kozeli`: a part page's close-up of one object (KOZELI) instead of the whole board.
 */
export function asztalRajz({ kep, cim, kozeli }: { kep: string; cim: string; kozeli?: keyof typeof KOZELI }): string {
  const t = (xy: readonly [number, number]) => `translate(${xy[0]},${xy[1]})`
  const nezet = kozeli ? KOZELI[kozeli].join(' ') : `0 0 ${RAJZ_W} ${RAJZ_H}`
  return `<svg class="rajz"${kozeli ? ` data-fokusz="${kozeli}"` : ''} viewBox="${nezet}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${cim.replace(/"/g, '&quot;')}" focusable="false">
<defs>
<filter id="r-izzas" filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="8000" height="8000"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="r-puha" filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="8000" height="8000"><feGaussianBlur stdDeviation="22"/></filter>
<linearGradient id="r-hib" x1="0" x2="1" y1="0" y2="1"><stop class="r-stop-arany" offset="0"/><stop class="r-stop-cian" offset="1"/></linearGradient>
<linearGradient id="r-alatet-halvanyit" x1="0" x2="0" y1="0" y2="1"><stop class="r-stop-ures" offset=".44"/><stop class="r-stop-felig" offset=".75"/><stop class="r-stop-teli" offset="1"/></linearGradient>
<mask id="r-alatet-maszk"><rect width="${RAJZ_W}" height="${RAJZ_H}" fill="url(#r-alatet-halvanyit)"/></mask>
<linearGradient id="r-also" x1="0" x2="0" y1="0" y2="1"><stop class="r-stop-papir0" offset="0"/><stop class="r-stop-papir85" offset=".35"/><stop class="r-stop-papir95" offset="1"/></linearGradient>
</defs>
<ellipse class="r-fenyfolt-arany" cx="360" cy="600" rx="260" ry="90"/>
<ellipse class="r-fenyfolt-cian" cx="1100" cy="590" rx="260" ry="90"/>
${alatet()}
<path class="r-kabel r-cian r-izzo" d="${KABEL.cian}"/>
<path class="r-kabel r-arany r-izzo" d="${KABEL.arany}"/>
<rect class="r-also" x="0" y="700" width="${RAJZ_W}" height="200"/>
<g transform="${t(ALLAS.weboldal)}" data-targy="weboldal">${laptop(kep)}</g>
<g transform="${t(ALLAS.egyedi)}" data-targy="egyedi">${oszlop()}</g>
<g transform="${t(ALLAS.mernoki)}" data-targy="mernoki">${muszer()}</g>
<g transform="${t(ALLAS.panel)}" data-targy="mernoki">${panel()}</g>
<circle class="r-jel r-jel-arany" r="5"/>
<circle class="r-jel r-jel-cian" r="4"/>
</svg>`
}

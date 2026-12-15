// The leader line (Vezetovonal, DESIGN.md "Motion"): ties a parts-list row to its object's balloon on the drawing or on the 3D scene.
// One aria-hidden, pointer-events: none SVG layer inside the stage (.szinpad), over both columns: nothing in it can take focus, the tab order does not change.
// Path: from 8 px right of the row's tag (outside the focus ring), 40 px straight right, then slanting to the balloon's edge (it never crosses the object's body:
// the balloon sits above the object). Line var(--vonal-vekony) in the part's colour, a 2.6 px dot at the start.
// Motion (the brand's own move, the "Jelvonal"): the line is drawn out as a noisy trace (the OB mark's break) for 120 ms, then settles straight.
// The first draw takes var(--ido-rajzol), later ones var(--ido-alap). A fast row change does not queue: the old line goes at once, the new one starts from its own tag.
// Reduced motion or SZÜNET (the caller's `mozoghat()`): the straight line at once, no animation.
// Used by the home page (asztal.ts) for the SVG drawing and for the 3D scene; the scene thread can call `rajzol(sor, pont)` with a balloon's screen point.

const NS = 'http://www.w3.org/2000/svg'
/** The start's gap from the tag and the straight run, px (DESIGN.md). */
export const KEZDO_RES = 8
export const VIZSZINTES = 40
/** The noisy part of the draw, ms, and the noise's height, px. */
export const ZAJ_IDO = 120
export const ZAJ_MERET = 3

/**
 * A point in viewport (client) px; `r` is the balloon's radius: the line ends on its edge. `at`: optional bends (viewport px) the line passes before the balloon, where
 * the straight line would cross another object (a leader never crosses an object's body); a bend without `x` lies straight above or below the knee (a vertical run);
 * a first bend at the start's height replaces the 40 px knee.
 */
export interface Pont {
  x: number
  y: number
  r?: number
  at?: readonly { x?: number; y: number }[]
}

export interface VezetoBeallitas {
  /** True when motion is allowed (prefers-reduced-motion: no-preference, and no SZÜNET). */
  mozoghat: () => boolean
  /** The first draw's and the later draws' time, ms (default: --ido-rajzol and --ido-alap of the page, 600 and 200). */
  elsoIdo?: number
  ido?: number
}

export interface Vezeto {
  /** Draws the leader from the row's tag (or the row itself, if it has no `.cimke`) to `cel`; `szin` is a CSS colour (default: the row's `--resz`, else currentColor). */
  rajzol: (sor: Element, cel: Pont, szin?: string) => void
  /** Draws again to a new point without animating (resize, scroll, a moving 3D balloon). No-op when nothing is drawn. */
  frissit: (cel?: Pont) => void
  /** Removes the line at once. */
  torol: () => void
  /** True while a line is shown. */
  lathato: () => boolean
  /** Removes the layer. */
  leall: () => void
}

type XY = readonly [number, number]

/** The leader's points in the layer's px: start, knee, the bends, end (on the balloon's edge). Pure, for the unit tests. */
export function utvonal(cimke: { right: number; top: number; height: number }, cel: Pont, reteg: { left: number; top: number }): XY[] {
  const sx = cimke.right + KEZDO_RES - reteg.left
  const sy = cimke.top + cimke.height / 2 - reteg.top
  const ki: XY[] = [[sx, sy]]
  const at = (cel.at ?? []).map((p): XY => [p.x === undefined ? sx + VIZSZINTES : p.x - reteg.left, p.y - reteg.top])
  // A first bend at the start's height takes the knee's place (a shorter straight run, e.g. to turn in the gap between the columns).
  if (!at.length || Math.abs(at[0][1] - sy) > 0.5) ki.push([sx + VIZSZINTES, sy])
  ki.push(...at)
  const [px, py] = ki[ki.length - 1]
  const cx = cel.x - reteg.left
  const cy = cel.y - reteg.top
  const r = cel.r ?? 0
  const d = Math.hypot(px - cx, py - cy)
  // The balloon is closer than its own radius to the last point: end there (no backwards line).
  if (d > r) ki.push([cx + ((px - cx) / d) * r, cy + ((py - cy) / d) * r])
  return ki
}

/** The noise of the trace at distance `u` (0..1) along the line: a fixed sum of sines (the same break every time), 0 at both ends. */
export function zaj(u: number): number {
  const burok = Math.sin(Math.PI * u)
  return burok * (0.6 * Math.sin(u * 61) + 0.3 * Math.sin(u * 137 + 1.3) + 0.1 * Math.sin(u * 311 + 0.4))
}

/** The noise's height at time `t` of a draw lasting `ossz` ms: full for ZAJ_IDO ms, then easing to straight by the end. Pure, for the unit tests. */
export function zajSzint(t: number, ossz: number): number {
  if (t <= ZAJ_IDO) return 1
  const p = Math.min(1, (t - ZAJ_IDO) / Math.max(1, ossz - ZAJ_IDO))
  return (1 - p) * (1 - p) * (1 - p)
}

/** The page's easing (--lagy, cubic-bezier(0.2, 0, 0, 1)): x solved by bisection, then y. */
export function lagy(x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  // x(t) = 3(1-t)^2 t * 0.2 + t^3; y(t) = 3(1-t) t^2 + t^3 (the control points' y are 0 and 1)
  const bx = (t: number) => 0.6 * (1 - t) * (1 - t) * t + t * t * t
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    if (bx(m) < x) lo = m
    else hi = m
  }
  const t = (lo + hi) / 2
  return 3 * (1 - t) * t * t + t * t * t
}

function ms(ertek: string, alap: number): number {
  const m = /^([\d.]+)(ms|s)$/.exec(ertek.trim())
  return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : alap
}

/** Builds the layer in `szinpad` (made position: relative by the page's CSS) and returns the leader's controls. */
export function vezetoReteg(szinpad: HTMLElement, o: VezetoBeallitas): Vezeto {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'vezeto')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  const vonal = document.createElementNS(NS, 'polyline')
  vonal.setAttribute('class', 'vezeto-vonal')
  vonal.setAttribute('pathLength', '1')
  const pont = document.createElementNS(NS, 'circle')
  pont.setAttribute('class', 'vezeto-pont')
  pont.setAttribute('r', '2.6')
  svg.append(vonal, pont)
  szinpad.append(svg)

  const stilus = getComputedStyle(document.documentElement)
  const elsoIdo = o.elsoIdo ?? ms(stilus.getPropertyValue('--ido-rajzol'), 600)
  const ido = o.ido ?? ms(stilus.getPropertyValue('--ido-alap'), 200)
  let rajzolt = false
  let sor: Element | null = null
  let cel: Pont | null = null
  let kocka = 0

  function pontok(zajMeret: number): string {
    if (!sor || !cel) return ''
    const cimke = (sor.querySelector('.cimke') ?? sor).getBoundingClientRect()
    const pt = utvonal(cimke, cel, svg.getBoundingClientRect())
    pont.setAttribute('cx', String(pt[0][0]))
    pont.setAttribute('cy', String(pt[0][1]))
    if (zajMeret === 0) return pt.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
    // The noisy trace: every leg sampled every ~5 px, each point pushed across its leg by the noise of its place along the whole line.
    const lab = pt.slice(1).map((b, i) => [pt[i], b] as const)
    const hossz = lab.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))
    const ossz = hossz.reduce((x, y) => x + y, 0) || 1
    const ki: string[] = []
    let elotte = 0
    lab.forEach(([a, b], i) => {
      const n = Math.max(2, Math.round(hossz[i] / 5))
      const nx = -(b[1] - a[1]) / (hossz[i] || 1)
      const ny = (b[0] - a[0]) / (hossz[i] || 1)
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const q = j / n
        const z = zaj((elotte + q * hossz[i]) / ossz) * zajMeret
        ki.push(`${(a[0] + (b[0] - a[0]) * q + nx * z).toFixed(1)},${(a[1] + (b[1] - a[1]) * q + ny * z).toFixed(1)}`)
      }
      elotte += hossz[i]
    })
    return ki.join(' ')
  }

  function egyenes() {
    vonal.setAttribute('points', pontok(0))
    vonal.style.strokeDashoffset = '0'
  }

  function torol() {
    cancelAnimationFrame(kocka)
    kocka = 0
    sor = null
    cel = null
    svg.removeAttribute('data-lathato')
    vonal.setAttribute('points', '')
  }

  function rajzol(ujSor: Element, ujCel: Pont, szin?: string) {
    cancelAnimationFrame(kocka)
    kocka = 0
    sor = ujSor
    cel = ujCel
    svg.style.color = szin ?? getComputedStyle(ujSor).getPropertyValue('--resz').trim()
    svg.dataset.lathato = ''
    if (!o.mozoghat()) {
      rajzolt = true
      egyenes()
      return
    }
    const ossz = rajzolt ? ido : elsoIdo
    rajzolt = true
    const kezd = performance.now()
    vonal.style.strokeDasharray = '1'
    const lep = (most: number) => {
      const t = most - kezd
      if (!sor || t >= ossz) {
        kocka = 0
        if (sor) egyenes()
        return
      }
      vonal.setAttribute('points', pontok(ZAJ_MERET * zajSzint(t, ossz)))
      vonal.style.strokeDashoffset = String(1 - lagy(Math.min(1, t / Math.min(ossz, ZAJ_IDO + ido))))
      kocka = requestAnimationFrame(lep)
    }
    vonal.setAttribute('points', pontok(ZAJ_MERET))
    vonal.style.strokeDashoffset = '1'
    kocka = requestAnimationFrame(lep)
  }

  function frissit(ujCel?: Pont) {
    if (!sor || !cel) return
    if (ujCel) cel = ujCel
    if (!kocka) egyenes()
  }

  return {
    rajzol,
    frissit,
    torol,
    lathato: () => !!sor,
    leall: () => {
      torol()
      svg.remove()
    },
  }
}

/** The centre and radius of a balloon circle (an SVG `<circle>` or any box) in viewport px. */
export function ballonPont(kor: Element): Pont {
  const b = kor.getBoundingClientRect()
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }
}

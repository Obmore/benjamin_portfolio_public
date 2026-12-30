// The home page's drawing: the machine, the pen plotter and the laptop in a row, "from the signal to the browser" (src/site/asztal/sor-adat.ts). Built into
// the page at build time as a whole, true picture; src/site/sor-futtat.ts makes it work. The view is orthographic, so an object may stand anywhere on the ground: the stylesheet places the
// three (a row from 600 px, two rows on a phone), and each layout has its own cables.
import { HATAR, RAJZ as GRAF, gorbe, y, type Minta } from '../lanc-mag'
import { IV, bordaDb, elsoPontok, ivUt, ivX, karTol } from '../sor-mag'
import { SOR, type SorTargy } from './sor-adat'

const TENGELY = [SOR.plotter.kepernyo[0]!, SOR.plotter.kepernyo[1]!] as const

const vonalak = (v: SorTargy['vonal']) => ['hajszal', 'el', 'kontur'].map((t) => (v[t]?.length ? `<path class="r-${t}" d="${v[t]!.join('')}"/>` : '')).join('')
const test = (t: SorTargy, koz = '') => `<path class="sor-test" d="${t.sziluett}"/>${koz}<path class="r-sraff" d="${t.sraff.join('')}"/>${vonalak(t.vonal)}`
const matrix = (m: readonly number[], w: number, h: number) => `matrix(${m[0]! / w} ${m[1]! / w} ${m[2]! / h} ${m[3]! / h} ${m[4]} ${m[5]})`
/** The laptop's screen, px of its own. */
export const KEP = { w: 1000, h: 625 }
const GX = 60, GY = 300, GS = 880 / GRAF.sz, GM = 290 / GRAF.m

/** A moving layer: the cut-out of what stands before it stays where it is, the part slides inside it. */
function reteg(r: typeof SOR.szan, nev: 'kar' | 'toll', mozgas: string, belul = ''): string {
  return `<clipPath id="s-${nev}"><path clip-rule="evenodd" d="M-999-999H1999V1999H-999z${r.takar}"/></clipPath><g clip-path="url(#s-${nev})"><g data-mozgo="${nev}" ${mozgas}><path class="sor-test" d="${r.sziluett}"/><path class="r-sraff" d="${r.sraff.join('')}"/>${vonalak(r.vonal)}${belul}</g></g>`
}

/** Where the three stand, [x, y, scale]: the row on a wide sheet, and the phone's window (its first 560 x 428 units). */
const HELY = {
  sor: { motor: [-264, -61, 1], plotter: [-128, -216, 1.2], laptop: [914, -266, 1.42] },
  tel: { motor: [-143, -85, 0.56], plotter: [-420, -182, 1], laptop: [249, -187, 0.86] },
} as const
type Targy = keyof typeof HELY.sor
const el = (t: Targy) => `style="--s:translate(${HELY.sor[t][0]}px,${HELY.sor[t][1]}px) scale(${HELY.sor[t][2]});--t:translate(${HELY.tel[t][0]}px,${HELY.tel[t][1]}px) scale(${HELY.tel[t][2]})"`
/** An object's own point on the stage. */
const pont = (h: 'sor' | 'tel', t: Targy, [x, y]: readonly number[]): [number, number] => [Math.round(HELY[h][t][0] + x! * HELY[h][t][2]), Math.round(HELY[h][t][1] + y! * HELY[h][t][2])]
/** The laptop's port on the left side of its base, the plotter's on the left side of its foot, and the way out on the foot's right: in the objects' own units. */
const PORT = { laptop: [71.5, 487], be: [525, 630], ki: [580, 627] } as const
/** The cables of a layout, each as cubic curves (the first point, then three for every curve): from the sensor on the machine to the plotter, and from the plotter to the laptop. Both leave their
 *  object straight, lie on the ground and arrive straight at a plug. On a phone the second one goes round the sheet and in under the laptop. */
function kabelek(h: 'sor' | 'tel'): number[][][] {
  const [ax, ay] = pont(h, 'motor', SOR.motor.kabel)
  const [bx, by] = pont(h, 'plotter', PORT.be)
  const [cx, cy] = pont(h, 'plotter', PORT.ki)
  const [dx, dy] = pont(h, 'laptop', h === 'sor' ? PORT.laptop : [290, 530])
  return h === 'sor'
    ? [
        [[ax, ay], [ax, ay + 58], [ax + 18, ay + 100], [ax + 58, ay + 104], [ax + 88, ay + 107], [bx - 50, by + 14], [bx - 24, by + 7]],
        [[cx, cy], [cx + 28, cy - 7], [cx + 10, cy + 27], [cx + 70, cy + 35], [cx + 250, cy + 59], [dx - 95, dy + 27], [dx - 24, dy + 7]],
      ]
    : [
        [[ax, ay], [ax, ay + 50], [ax - 60, ay + 40], [ax - 110, ay + 62], [ax - 190, ay + 97], [bx - 95, by + 27], [bx - 24, by + 7]],
        [[cx, cy], [cx + 60, cy - 16], [cx + 120, cy + 20], [cx + 230, cy - 20], [cx + 350, cy - 64], [dx + 40, dy + 70], [dx, dy]],
      ]
}
/** A cable's middle line: the way of the message. */
const kozep = (p: number[][]) => `M${p[0]!.join(' ')}C${p.slice(1).map((q) => q.join(' ')).join(' ')}`
/** A cable is an object with a thickness, as the others: its outline, `v` units wide, at 14 places of every curve. */
function koppeny(p: number[][], v: number): string {
  const [egyik, masik]: [string[], string[]] = [[], []]
  for (let k = 0; k + 3 < p.length; k += 3) for (let i = k ? 1 : 0; i <= 14; i++) {
    const t = i / 14
    const u = 1 - t
    const [a, b, c, d] = [p[k]!, p[k + 1]!, p[k + 2]!, p[k + 3]!]
    const hely = [0, 1].map((n) => u * u * u * a[n]! + 3 * u * u * t * b[n]! + 3 * u * t * t * c[n]! + t * t * t * d[n]!)
    const irany = [0, 1].map((n) => u * u * (b[n]! - a[n]!) + 2 * u * t * (c[n]! - b[n]!) + t * t * (d[n]! - c[n]!))
    const h = v / 2 / Math.hypot(irany[0]!, irany[1]!)
    egyik.push(`${(hely[0]! - irany[1]! * h).toFixed(1)} ${(hely[1]! + irany[0]! * h).toFixed(1)}`)
    masik.unshift(`${(hely[0]! + irany[1]! * h).toFixed(1)} ${(hely[1]! - irany[0]! * h).toFixed(1)}`)
  }
  return `M${[...egyik, ...masik].join('L')}z`
}
/** A plug in a port on an object's left side. */
const dugo = (h: 'sor' | 'tel', t: 'plotter' | 'laptop') => { const [x, y] = pont(h, t, t === 'laptop' ? PORT.laptop : PORT.be); return `<path class="sor-dugo sor-k-${h}" d="M${x} ${y - 5}l-10 2.8v10l10 -2.8zM${x - 10} ${y - 5}l-16 4.4v14l16 -4.4z"/>` }

export function sorRajz({ cim, minta, fok, szavak }: { cim: string; minta: readonly Minta[]; fok: number; szavak: { rendben: string; friss: string; hatar: string } }): string {
  const g = gorbe(minta)
  const [ax, ay, bx, by] = SOR.talaj as readonly [number, number, number, number]
  const szam = fok.toFixed(1)
  const racs = 0.14 // metres between two lines of the ground
  let s = `<svg class="sor-rajz" viewBox="0 40 1440 545" role="img" aria-label="${cim}" focusable="false">`
  s += `<defs><pattern id="s-talaj" width="1" height="1" patternUnits="userSpaceOnUse" patternTransform="matrix(${ax * racs} ${ay * racs} ${bx * racs} ${by * racs} 700 400)"><path d="M0 0H1V.012H.012V1H0z"/></pattern>`
  s += `<pattern id="s-iv" width="70" height="70" patternUnits="userSpaceOnUse"><path d="M0 0H70V3H3V70H0z"/></pattern><clipPath id="s-lap"><path d="M0 0H${IV.w}V${IV.h}H0z"/></clipPath><pattern id="s-raszt" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(60)"><path d="M0 0H1.6V8H0z"/></pattern></defs>`
  const talaj = (u: number, v: number) => `${Math.round(700 + ax * u + bx * v)} ${Math.round(400 + ay * u + by * v)}`
  s += `<path class="sor-talaj" fill="url(#s-talaj)" d="M${talaj(-1.4, -0.42)}L${talaj(1.4, -0.42)}L${talaj(1.4, 0.7)}L${talaj(-1.4, 0.7)}z"/>`
  // the cables lie on the ground, under the objects
  for (const h of ['sor', 'tel'] as const) kabelek(h).forEach((p, i) => (s += `<path class="sor-kabel sor-kabel-${i ? 'ket' : 'egy'} sor-k-${h}" d="${koppeny(p, h === 'sor' ? 6 : 8)}"/><path class="sor-ut sor-k-${h}" data-kabel="${i ? 'ket' : 'egy'}" d="${kozep(p)}"/>`))
  // the machine; its ribs are the gauge
  s += `<g class="sor-motor" ${el('motor')}>${test(SOR.motor, SOR.motor.bordak.map((d, i) => `<path class="sor-borda" d="${d}"${i < bordaDb(fok, SOR.motor.bordak.length) ? ' data-tele=""' : ''}/>`).join(''))}</g>`
  // the plotter: the running paper, then the arm with the pen
  const px = ivX(minta.at(-1)!.fok)
  s += `<g class="sor-plotter" ${el('plotter')}>${test(SOR.plotter)}<g transform="${matrix(SOR.plotter.kepernyo, IV.w, IV.h)}"><path class="sor-iv" d="M0 0H${IV.w}V${IV.h}H0z"/><g clip-path="url(#s-lap)"><rect data-racs="" x="0" y="-70" width="${IV.w}" height="${IV.h + 140}" fill="url(#s-iv)"/><path class="sor-hatar" d="M${ivX(HATAR)} 0V${IV.h}"/><path class="sor-gorbe" d="${ivUt(elsoPontok(minta), 0)}"/></g></g>`
  s += `${reteg(SOR.szan, 'kar', `data-kar="${TENGELY.join(' ')}" data-le="${SOR.tollEmel}" transform="${karTol(px, TENGELY)}"`, reteg(SOR.toll, 'toll', `transform="translate(0 ${SOR.tollEmel})"`))}</g>`
  // the laptop: the interface that the message ends in
  s += `<g class="sor-laptop" ${el('laptop')}>${test(SOR.laptop)}<g class="sor-kep" transform="${matrix(SOR.laptop.kepernyo, KEP.w, KEP.h)}"><path class="sor-kijelzo" d="M0 0H${KEP.w}V${KEP.h}H0z"/>`
  s += `<g transform="translate(56 180) scale(5.4)"><text class="sor-fok" data-fok="">${szam} °C</text></g><g class="sor-szo"><text class="sor-allapot" text-anchor="end">${szavak.rendben}</text></g><g transform="translate(60 290) scale(2.7)"><text class="sor-kor" data-kor="">${szavak.friss}</text></g>`
  s += `<g transform="translate(${GX} ${GY}) scale(${GS} ${GM})"><path class="sor-kep-hatar" d="M0 ${y(HATAR)}H${GRAF.sz}"/><path class="sor-kep-riaszt" fill="url(#s-raszt)" d="${g.riasztas}"/><path class="sor-kep-vonal" d="${g.vonal}"/><path class="sor-kep-tartott" d="${g.tartott}"/></g><g transform="translate(${GX} ${GY + y(HATAR) * GM - 10}) scale(2.7)"><text class="sor-kor">${HATAR} ${szavak.hatar}</text></g></g></g>`
  s += dugo('sor', 'plotter') + dugo('sor', 'laptop') + dugo('tel', 'plotter')
  // the message on its way: seven bytes, small squares on the cable
  s += `<g class="sor-csomag" visibility="hidden">${Array.from({ length: 7 }, () => '<rect x="-4" y="-4" width="8" height="8"/>').join('')}</g>`
  return s + '</svg>'
}

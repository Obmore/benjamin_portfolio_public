// The home page's drawing: the machine, the small unit that runs the program, and the laptop, "from the signal to the browser", in the order of the brand's mark (blue line, OB, orange line) (src/site/asztal/sor-adat.ts). Built into
// the page at build time as a whole, true picture; src/site/sor-futtat.ts makes it work. The view is orthographic, so an object may stand anywhere on the ground: the stylesheet places the
// three (a row from 600 px, two rows on a phone), and each layout has its own cables.
import { HATAR, RAJZ as GRAF, gorbe, y, type Minta } from '../lanc-mag'
import { bordaDb } from '../sor-mag'
import { SOR, type SorTargy } from './sor-adat'

const vonalak = (v: SorTargy['vonal']) => ['hajszal', 'el', 'kontur'].map((t) => (v[t]?.length ? `<path class="r-${t}" d="${v[t]!.join('')}"/>` : '')).join('')
const test = (t: SorTargy, koz = '') => `<path class="sor-test" d="${t.sziluett}"/>${koz}<path class="r-sraff" d="${t.sraff.join('')}"/>${vonalak(t.vonal)}`
const matrix = (m: readonly number[], w: number, h: number) => `matrix(${m[0]! / w} ${m[1]! / w} ${m[2]! / h} ${m[3]! / h} ${m[4]} ${m[5]})`
/** The laptop's screen, px of its own. */
export const KEP = { w: 1000, h: 625 }
const GX = 60, GY = 300, GS = 880 / GRAF.sz, GM = 290 / GRAF.m

/** Where the three stand, [x, y, scale]: the row on a wide sheet, and the phone's window (its first 560 x 428 units). */
export const HELY = {
  sor: { motor: [-245, -162, 1.2], egyseg: [165, -158, 1.2], laptop: [914, -276, 1.42] },
  tel: { motor: [-165, -132, 0.66], egyseg: [-135, -76, 0.9], laptop: [240, -190, 0.88] },
} as const
type Targy = keyof typeof HELY.sor
const el = (t: Targy) => `style="--s:translate(${HELY.sor[t][0]}px,${HELY.sor[t][1]}px) scale(${HELY.sor[t][2]});--t:translate(${HELY.tel[t][0]}px,${HELY.tel[t][1]}px) scale(${HELY.tel[t][2]})"`
/** An object's own point on the stage. */
const pont = (h: 'sor' | 'tel', t: Targy, [x, y]: readonly number[]): [number, number] => [Math.round(HELY[h][t][0] + x! * HELY[h][t][2]), Math.round(HELY[h][t][1] + y! * HELY[h][t][2])]
/** The laptop's port: on the left side of its base, in its own units. */
const PORT = [71.5, 487]
/** The cables of a layout, each as cubic curves (the first point, then three for every curve): from the sensor on the machine to the unit, and from the unit to the laptop's port. Both hang from
 *  their gland, lie on the ground and rise to the next one. */
function kabelek(h: 'sor' | 'tel'): number[][][] {
  const [ax, ay] = pont(h, 'motor', SOR.motor.kabel)
  const [bx, by] = pont(h, 'egyseg', SOR.egyseg.be)
  const [cx, cy] = pont(h, 'egyseg', SOR.egyseg.ki)
  const [dx, dy] = pont(h, 'laptop', PORT)
  return h === 'sor'
    ? [
        [[ax, ay], [ax, ay + 55], [ax + 22, ay + 62], [ax + 60, ay + 52], [ax + 115, ay + 37], [bx - 70, by + 14], [bx, by]],
        [[cx, cy], [cx + 60, cy - 12], [cx + 45, cy + 78], [cx + 105, cy + 66], [cx + 150, cy + 57], [dx - 75, dy + 20], [dx - 24, dy + 7]],
      ]
    : [
        [[ax, ay], [ax, ay + 36], [ax - 44, ay + 30], [ax - 60, ay + 62], [ax - 78, ay + 100], [bx - 26, by + 9], [bx, by]],
        [[cx, cy], [cx + 60, cy - 12], [dx - 75, dy + 20], [dx - 24, dy + 7]],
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
/** The plug in the laptop's port. */
const dugo = (h: 'sor' | 'tel') => { const [x, y] = pont(h, 'laptop', PORT); return `<path class="sor-dugo sor-k-${h}" d="M${x} ${y - 5}l-10 2.8v10l10 -2.8zM${x - 10} ${y - 5}l-16 4.4v14l16 -4.4z"/>` }

export function sorRajz({ cim, minta, fok, szavak }: { cim: string; minta: readonly Minta[]; fok: number; szavak: { rendben: string; friss: string; hatar: string } }): string {
  const g = gorbe(minta)
  const [ax, ay, bx, by] = SOR.talaj as readonly [number, number, number, number]
  const szam = fok.toFixed(1)
  const racs = 0.14 // metres between two lines of the ground
  let s = `<svg class="sor-rajz" viewBox="0 40 1440 545" role="img" aria-label="${cim}" focusable="false">`
  s += `<defs><pattern id="s-talaj" width="1" height="1" patternUnits="userSpaceOnUse" patternTransform="matrix(${ax * racs} ${ay * racs} ${bx * racs} ${by * racs} 700 400)"><path d="M0 0H1V.012H.012V1H0z"/></pattern>`
  s += `<pattern id="s-raszt" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(60)"><path d="M0 0H1.6V8H0z"/></pattern></defs>`
  const talaj = (u: number, v: number) => `${Math.round(700 + ax * u + bx * v)} ${Math.round(400 + ay * u + by * v)}`
  s += `<path class="sor-talaj" fill="url(#s-talaj)" d="M${talaj(-1.4, -0.42)}L${talaj(1.4, -0.42)}L${talaj(1.4, 0.7)}L${talaj(-1.4, 0.7)}z"/>`
  // the machine; its ribs are the gauge
  s += `<g class="sor-motor" ${el('motor')}>${test(SOR.motor, SOR.motor.bordak.map((d, i) => `<path class="sor-borda" d="${d}"${i < bordaDb(fok, SOR.motor.bordak.length) ? ' data-tele=""' : ''}/>`).join(''))}</g>`
  // the unit that runs the program: the brand's mark stands on its lid
  s += `<g class="sor-egyseg" ${el('egyseg')}>${test(SOR.egyseg)}<g transform="${matrix(SOR.egyseg.kepernyo, 84, 58)}"><path class="sor-ob" d="M22 8H62V50H22z"/><g class="sor-ob-jel" transform="translate(42 36) scale(.74)"><text class="sor-ob-szo" text-anchor="middle">OB</text></g></g></g>`
  // the laptop: the interface that the message ends in
  s += `<g class="sor-laptop" ${el('laptop')}>${test(SOR.laptop)}<g class="sor-kep" transform="${matrix(SOR.laptop.kepernyo, KEP.w, KEP.h)}"><path class="sor-kijelzo" d="M0 0H${KEP.w}V${KEP.h}H0z"/>`
  s += `<g transform="translate(56 180) scale(5.4)"><text class="sor-fok" data-fok="">${szam} °C</text></g><g class="sor-szo"><text class="sor-allapot" text-anchor="end">${szavak.rendben}</text></g><g transform="translate(60 290) scale(2.7)"><text class="sor-kor" data-kor="">${szavak.friss}</text></g>`
  s += `<g transform="translate(${GX} ${GY}) scale(${GS} ${GM})"><path class="sor-kep-hatar" d="M0 ${y(HATAR)}H${GRAF.sz}"/><path class="sor-kep-riaszt" fill="url(#s-raszt)" d="${g.riasztas}"/><path class="sor-kep-vonal" d="${g.vonal}"/><path class="sor-kep-tartott" d="${g.tartott}"/></g><g transform="translate(${GX} ${GY + y(HATAR) * GM - 10}) scale(2.7)"><text class="sor-kor">${HATAR} ${szavak.hatar}</text></g></g></g>`
  // the cables go from gland to gland before the objects
  for (const h of ['sor', 'tel'] as const) kabelek(h).forEach((p, i) => (s += `<path class="sor-kabel sor-kabel-${i ? 'ket' : 'egy'} sor-k-${h}" d="${koppeny(p, h === 'sor' ? 8 : 10)}"/><path class="sor-ut sor-k-${h}" data-kabel="${i ? 'ket' : 'egy'}" d="${kozep(p)}"/>`))
  for (const h of ['sor', 'tel'] as const) s += dugo(h)
  // the message on its way: seven bytes, small squares on the cable
  s += `<g class="sor-csomag" visibility="hidden">${Array.from({ length: 7 }, () => '<rect x="-7" y="-7" width="14" height="14"/>').join('')}</g>`
  return s + '</svg>'
}

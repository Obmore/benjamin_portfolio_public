// The bolder home page's stage as one drawing: the machine, the pen plotter and the laptop in a row, "from the signal to the browser" (src/site/asztal/sor-adat.ts, the same model as the desk's). Built into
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
  sor: { motor: [-246, -61, 1], plotter: [-128, -216, 1.2], laptop: [914, -266, 1.42] },
  tel: { motor: [-143, -85, 0.56], plotter: [-420, -182, 1], laptop: [249, -187, 0.86] },
} as const
type Targy = keyof typeof HELY.sor
const el = (t: Targy) => `style="--s:translate(${HELY.sor[t][0]}px,${HELY.sor[t][1]}px) scale(${HELY.sor[t][2]});--t:translate(${HELY.tel[t][0]}px,${HELY.tel[t][1]}px) scale(${HELY.tel[t][2]})"`
/** An object's own point on the stage. */
const pont = (h: 'sor' | 'tel', t: Targy, [x, y]: readonly number[]): [number, number] => [Math.round(HELY[h][t][0] + x! * HELY[h][t][2]), Math.round(HELY[h][t][1] + y! * HELY[h][t][2])]
/** The cables of a layout: from the machine's sensor to the plotter's base, and from the base's front to the laptop's side. */
function kabelek(h: 'sor' | 'tel') {
  const [mx, my] = pont(h, 'motor', SOR.motor.kabel)
  const [px, py] = pont(h, 'plotter', SOR.plotter.kabel)
  const [ex, ey] = pont(h, 'plotter', [532, 640])
  const [lx, ly] = pont(h, 'laptop', h === 'sor' ? [80, 520] : [300, 540])
  return h === 'sor'
    ? [`M${mx} ${my}C${mx + 30} ${my - 60} ${mx + 78} ${my - 40} ${mx + 74} ${my + 70}C${mx + 70} ${my + 170} ${px - 70} ${py + 30} ${px} ${py}`, `M${ex} ${ey}C${ex + 40} ${ey + 50} ${ex + 250} ${ey + 30} ${lx - 120} ${ly + 45}S${lx - 50} ${ly} ${lx} ${ly}`]
    : [`M${mx} ${my}C${mx + 30} ${my - 30} ${mx + 40} ${my + 90} ${mx - 90} ${my + 110}C${mx - 230} ${my + 120} ${px - 90} ${py - 60} ${px} ${py}`, `M${ex} ${ey}C${ex + 60} ${ey + 34} ${ex + 330} ${ey - 10} ${lx + 20} ${ly + 90}S${lx - 10} ${ly + 30} ${lx} ${ly}`]
}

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
  for (const h of ['sor', 'tel'] as const) kabelek(h).forEach((d, i) => (s += `<path class="sor-kabel sor-kabel-${i ? 'ket' : 'egy'} sor-k-${h}" data-kabel="${i ? 'ket' : 'egy'}" d="${d}"/>`))
  // the machine; its ribs are the gauge
  s += `<g class="sor-motor" ${el('motor')}>${test(SOR.motor, SOR.motor.bordak.map((d, i) => `<path class="sor-borda" d="${d}"${i < bordaDb(fok, SOR.motor.bordak.length) ? ' data-tele=""' : ''}/>`).join(''))}</g>`
  // the plotter: the running paper, then the arm with the pen
  const px = ivX(minta.at(-1)!.fok)
  s += `<g class="sor-plotter" ${el('plotter')}>${test(SOR.plotter)}<g transform="${matrix(SOR.plotter.kepernyo, IV.w, IV.h)}"><path class="sor-iv" d="M0 0H${IV.w}V${IV.h}H0z"/><g clip-path="url(#s-lap)"><rect data-racs="" x="0" y="-70" width="${IV.w}" height="${IV.h + 140}" fill="url(#s-iv)"/><path class="sor-hatar" d="M${ivX(HATAR)} 0V${IV.h}"/><path class="sor-gorbe" d="${ivUt(elsoPontok(minta), 0)}"/></g></g>`
  s += `${reteg(SOR.szan, 'kar', `data-kar="${TENGELY.join(' ')}" data-le="${SOR.tollEmel}" transform="${karTol(px, TENGELY)}"`, reteg(SOR.toll, 'toll', `transform="translate(0 ${SOR.tollEmel})"`))}</g>`
  // the laptop: the interface that the message ends in
  s += `<g class="sor-laptop" ${el('laptop')}>${test(SOR.laptop)}<g class="sor-kep" transform="${matrix(SOR.laptop.kepernyo, KEP.w, KEP.h)}"><path class="sor-kijelzo" d="M0 0H${KEP.w}V${KEP.h}H0z"/>`
  s += `<g transform="translate(56 180) scale(5.4)"><text class="sor-fok" data-fok="">${szam} °C</text></g><g transform="translate(944 254) scale(2.9)"><text class="sor-allapot" text-anchor="end">${szavak.rendben}</text></g><g transform="translate(60 254) scale(2.5)"><text class="sor-kor" data-kor="">${szavak.friss}</text></g>`
  s += `<g transform="translate(${GX} ${GY}) scale(${GS} ${GM})"><path class="sor-kep-hatar" d="M0 ${y(HATAR)}H${GRAF.sz}"/><path class="sor-kep-riaszt" fill="url(#s-raszt)" d="${g.riasztas}"/><path class="sor-kep-vonal" d="${g.vonal}"/><path class="sor-kep-tartott" d="${g.tartott}"/></g><g transform="translate(${GX} ${GY + y(HATAR) * GM - 10}) scale(2.2)"><text class="sor-kor">${HATAR} ${szavak.hatar}</text></g></g></g>`
  // the message on its way: seven bytes, small squares on the cable
  s += `<g class="sor-csomag" visibility="hidden">${Array.from({ length: 7 }, () => '<rect x="-4" y="-4" width="8" height="8"/>').join('')}</g>`
  return s + '</svg>'
}

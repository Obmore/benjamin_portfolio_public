import type { CSSProperties } from 'react'
import { KALAND } from '@/content/kaland'
import { MINTAK } from '@/content/mintak'
import type { Ugras } from '../elemek/Ugrasok'
import { gepadatRajz, porSavRajz, sinRajz, talajRajz } from './rajz'

// The subpages' pictures from the world (concept B "Állókép", owner's choice 2026-12-07): the ground behind every subpage and one still at the head of each page, drawn at build time
// (./rajz.ts) and painted by ./aloldal.css from the page's tokens, so the palette and the light / dark choice repaint them with no script. All of them are decorative (aria-hidden);
// the one part that does something is the rail's list of links on /megrendeles/, the page's jump links (they replace the jump pills there). Nothing here moves.

const TALAJ = talajRajz()

/** The glow under a lit line (the world's bloom, still): a blur in the picture's own units, so it scales with the picture. Its region is the whole box (a level line has no height, so a region
 * measured from the line's own box would be empty). */
function Fenyszuro({ id, szoras, w, h }: { id: string; szoras: number; w: number; h: number }) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x={-szoras * 3} y={-szoras * 3} width={w + szoras * 6} height={h + szoras * 6}>
      <feGaussianBlur stdDeviation={szoras} />
    </filter>
  )
}

/** A number as a share of a length, for the page's CSS (one decimal place). */
const resz = (n: number, egesz: number) => Math.round((n / egesz) * 1000) / 10

// The masks read only the gradients' opacity (no colour literal on the page, scripts/check-site.mjs): an alpha mask ignores the stops' colour.
const ALFA: CSSProperties = { maskType: 'alpha' }

/** The ground's discs are drawn at this many CSS px per unit of the picture: the scale the picture has at 1440 x 900 (900 / 1000). */
const BOKE_PX = 0.9
/** On an upright screen only the discs of the picture's middle band are drawn (`.al-szel` in ./aloldal.css): the ones a cropped picture showed on a phone, so the page stays calm. */
const szelen = (x: number) => x < 0.365 * TALAJ.w || x > 0.635 * TALAJ.w

/**
 * The world's ground behind the page: a fixed layer under everything (the glow and the paper's grain are its CSS), the dust and the bokeh in an SVG stretched over the viewport. Every mark
 * is a dot (a zero-length line with a round cap and a stroke in screen pixels), so stretching moves the dots but keeps them round, and no part of the picture lies outside the viewport (a
 * cropped picture would leave boxes past the page's edge, which the large-font check counts: e2e/kontraszt-nagy-betu.spec.ts). At 1440 x 900 it is the same picture as a cropped one.
 */
export function AlTalaj() {
  return (
    <div className="al-talaj" aria-hidden="true">
      <svg viewBox={`0 0 ${TALAJ.w} ${TALAJ.h}`} preserveAspectRatio="none" focusable="false">
        <g className="al-boke">
          {TALAJ.boke.map((b, i) => (
            <path key={i} className={szelen(b.x) ? 'al-szel' : undefined} d={`M${b.x} ${b.y}h0`} strokeWidth={Math.round(2 * b.r * BOKE_PX)} opacity={b.o} />
          ))}
        </g>
        <path className="al-por1" d={TALAJ.finom} />
        <path className="al-por2" d={TALAJ.kozep} />
        <path className="al-por3" d={TALAJ.fenyes} />
      </svg>
    </div>
  )
}

/**
 * /megrendeles/: the Bizalom stop's rail at the head of the page, one ring marker per part of the page; the list under it holds the page's jump links (the same words and targets as the
 * jump pills had). From a tablet up each link stands over its marker; on a phone the list is a vertical rail of its own, a ring before each link.
 */
export function CsomagSin({ elemek }: { elemek: readonly Ugras[] }) {
  const R = sinRajz(elemek.length)
  const { x0, x1, y } = R.vonal
  return (
    <div className="sin">
      <svg className="sin-svg" viewBox={`0 0 ${R.w} ${R.h}`} aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="sin-racs-h" cx=".5" cy="0" r=".7">
            <stop offset="0" />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
          <mask style={ALFA} id="sin-racs-m">
            <rect x="0" y={R.horizont} width={R.w} height={R.h - R.horizont} fill="url(#sin-racs-h)" />
          </mask>
          <Fenyszuro id="sin-feny" szoras={5} w={R.w} h={R.h} />
        </defs>
        <path className="vk-racs" d={R.racs} mask="url(#sin-racs-m)" />
        <path className="vk-horizont" d={`M0 ${R.horizont}H${R.w}`} />
        <path className="vk-por" d={R.por} />
        <path className="vk-por2" d={R.por2} />
        <path className="vk-feny" d={`M${x0} ${y}H${x1}`} filter="url(#sin-feny)" />
        <path className="vk-vonal" d={`M${x0} ${y}H${x1}`} />
        <path className="vk-tukor" d={`M${x0} ${R.tukorY}H${x1}`} />
        {R.jelolok.map((x) => (
          <g key={x}>
            <path className="vk-szar" d={`M${x} ${y - 30}V${y + 16}`} />
            <circle className="vk-kis" cx={x} cy={y - 36} r="6.5" />
            <circle className="vk-kis-p" cx={x} cy={y - 36} r="2.2" />
            <circle className="vk-fenypont" cx={x} cy={y} r="16" filter="url(#sin-feny)" />
            <circle className="vk-gyuru" cx={x} cy={y} r="13" />
            <circle className="vk-pont" cx={x} cy={y} r="5.5" />
            <circle className="vk-tukor-p" cx={x} cy={R.tukorY} r="8" filter="url(#sin-feny)" />
          </g>
        ))}
      </svg>
      {/* --y: the line's height in the box (the picture keeps its aspect, so a share of the width); --ky: from the small ring's top down to the line; --d: the markers' spacing (src/site/aloldal/aloldal.css) */}
      <ul
        className="sin-lista"
        style={
          {
            '--y': `${resz(y, R.w)}cqw`,
            '--ky': `${resz(y - 62, R.w)}cqw`,
            '--d': `${resz(R.jelolok.length > 1 ? R.jelolok[1]! - R.jelolok[0]! : R.w, R.w)}%`,
          } as CSSProperties
        }
      >
        {elemek.map((u, i) => (
          <li key={u.cel} style={{ '--x': `${resz(R.jelolok[i]!, R.w)}%` } as CSSProperties}>
            <a className="sin-a" href={`#${u.cel}`}>
              <span className="sin-sz" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="sin-f">{u.felirat}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

const GEP = gepadatRajz(MINTAK.gepadat.ertekek)

/** /munkaim/: the demo machine's 480 real samples as the world's lit trace, with the world's own labels at the highest and the lowest reading. */
export function GepadatKep() {
  const F = KALAND.gepadat.feliratok
  const hely = (p: { x: number; y: number }) => ({ left: `${resz(p.x, GEP.w)}%`, top: `${resz(p.y, GEP.h)}%` })
  return (
    <div className="gk" aria-hidden="true">
      <svg className="gk-svg" viewBox={`0 0 ${GEP.w} ${GEP.h}`} focusable="false">
        <defs>
          <radialGradient id="gk-racs-h" cx=".5" cy="0" r=".7">
            <stop offset="0" />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
          <mask style={ALFA} id="gk-racs-m">
            <rect x="0" y="300" width={GEP.w} height={GEP.h - 300} fill="url(#gk-racs-h)" />
          </mask>
          <Fenyszuro id="gk-feny" szoras={6} w={GEP.w} h={GEP.h} />
        </defs>
        <path className="vk-racs" d={GEP.racs} mask="url(#gk-racs-m)" />
        <path className="vk-por" d={GEP.por} />
        <path className="vk-feny" d={GEP.vonal} filter="url(#gk-feny)" />
        <path className="vk-vonal vk-adat" d={GEP.vonal} />
        {[GEP.csucs, GEP.melypont].map((p) => (
          <g key={p.i}>
            <circle className="vk-gyuru" cx={p.x} cy={p.y} r="11" />
            <circle className="vk-pont" cx={p.x} cy={p.y} r="3.5" />
          </g>
        ))}
      </svg>
      <span className="gk-cimke" style={hely(GEP.csucs)}>
        {F.csucs(GEP.csucs.i)}
      </span>
      <span className="gk-cimke gk-alul" style={hely(GEP.melypont)}>
        {F.melypont(GEP.melypont.i)}
      </span>
    </div>
  )
}

const POR = porSavRajz()

/** The legal pages and 404: the raw signal's dust settling into a clean line, a band under the heading. */
export function PorSav() {
  return (
    <div className="ps" aria-hidden="true">
      <svg className="ps-svg" viewBox={`0 0 ${POR.w} ${POR.h}`} preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="ps-m-g" x1="0" x2="1">
            <stop offset=".25" stopOpacity="0" />
            <stop offset=".7" />
          </linearGradient>
          <mask style={ALFA} id="ps-m">
            <rect width={POR.w} height={POR.h} fill="url(#ps-m-g)" />
          </mask>
          <Fenyszuro id="ps-feny" szoras={4} w={POR.w} h={POR.h} />
        </defs>
        <path className="vk-por" d={POR.por} />
        <g mask="url(#ps-m)">
          <path className="vk-feny" d={POR.vonal} filter="url(#ps-feny)" />
          <path className="vk-vonal" d={POR.vonal} />
        </g>
      </svg>
    </div>
  )
}

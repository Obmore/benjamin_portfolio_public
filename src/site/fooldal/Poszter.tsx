import type { CSSProperties } from 'react'
import { JEL } from '@/content/fooldal'
import { KALAND } from '@/content/kaland'
import { MINTAK } from '@/content/mintak'
import { poszterRajz } from './poszter-rajz'

// The poster of the opening (src/site/fooldal/poszter-rajz.ts): the Jelfutás picture as a still, shown by poszter.css where the 3D world does not run (reduced motion, and the touch devices it was not admitted to: weak ones, software renderers, Save-Data, slow connections).
// Decorative (aria-hidden): the H1, the subline and the actions are the opening's words, the machine's trace is on the page as the Gépadat pair. It is in the HTML of every visit, painted
// with the page's tokens, and costs no request.
const R = poszterRajz(MINTAK.gepadat.ertekek)

export function Poszter() {
  const cimkek = KALAND.fooldal.jelfutas.cimkek
  return (
    <div className="poszter" aria-hidden="true">
      <p className="pz-ajanlat">{JEL.alcim.elso}</p>
      <div className="pz-in">
      <svg className="pz-svg" viewBox={`0 0 ${R.w} ${R.h}`} focusable="false">
        <defs>
          <path id="pz-v" d={R.vonal} />
        </defs>
        <g className="pz-boke">
          {R.boke.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} opacity={b.o} />
          ))}
        </g>
        <path className="pz-finom" d={R.finom} />
        <path className="pz-n1" d={R.nyers1} />
        <path className="pz-n2" d={R.nyers2} />
        <path className="pz-sz" d={R.szorvany} />
        <path className="pz-t" d={R.tiszta} />
        <g className="pz-keret">
          {R.keret.map((k, i) => (
            <rect key={i} x={k.x} y={k.y} width={k.w} height={k.h} rx={k.r} />
          ))}
        </g>
        <g className="pz-cellak">
          {R.cellak.map((c, i) => (
            <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} opacity={c.o} />
          ))}
        </g>
        <use href="#pz-v" className="pz-feny" />
        <use href="#pz-v" className="pz-vonal" />
      </svg>
      <p className="pz-cimkek">
        {cimkek.map((t, i) => (
          <span key={t} style={{ '--x': `${Math.round(R.cimkeX[i]! * 10) / 10}%` } as CSSProperties}>
            {t}
          </span>
        ))}
      </p>
      </div>
    </div>
  )
}

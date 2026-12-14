import { ASZTAL, type AjtoId } from '@/content/asztal'
import { VALLALKOZO } from '@/content/alapadatok'
import { KERET } from '@/content/keret'
import type { OldalId } from '@/content/oldalak'
import { OB_UT } from '../ob-jel'
import { NyelvValto } from '../fooldal/NyelvValto'
import { utvonal } from '../utvonal'
import { asztalRajz } from './rajz'

// The new home page (concept "B · Műhelyasztal", DESIGN.md): the header, one sentence of real text, the workbench drawing and the three doors. Everything is static HTML built here;
// the page script (src/site/asztal/asztal.ts) only runs the pause key of the signal. The same markup is the plain fallback: no WebGL, nothing hidden behind a script.

/**
 * Where each door leads. The three part pages come in the next step of this change; until then the doors go to the pages that hold that content today.
 */
const CEL: Record<AjtoId, OldalId> = { weboldal: 'csomagok', mernoki: 'csomagok', egyedi: 'munkaim' }

/** The OB stamp with the signal line ("Jelvonal", the brand's mark): a raw cyan signal enters, the clean gold one leaves and ends in a node. */
export function ObJelvonal() {
  const m = 30
  const w = m * 3.3
  let mag = 11
  const rnd = () => (mag = (mag * 16807) % 2147483647) / 2147483647
  const zaj: string[] = []
  for (let x = 2; x <= m * 1.05; x += 2.2) zaj.push(`${x.toFixed(1)},${(m * 0.62 + (rnd() - 0.5) * 2 * m * 0.16).toFixed(1)}`)
  return (
    <svg className="ob-jelvonal" width={w} height={m} viewBox={`0 0 ${w} ${m}`} aria-hidden="true" focusable="false">
      <polyline className="obj-zaj" points={zaj.join(' ')} />
      <g transform={`translate(${m * 1.05},0)`}>
        <rect className="obj-belyeg" width={m} height={m} />
        <path className="obj-betu" d={OB_UT} transform={`scale(${m / 64})`} />
      </g>
      <line className="obj-tiszta" x1={m * 2.05} y1={m * 0.62} x2={w - m * 0.3} y2={m * 0.62} />
      <circle className="obj-csomo" cx={w - m * 0.2} cy={m * 0.62} r={m * 0.13} />
      <circle className="obj-mag" cx={w - m * 0.2} cy={m * 0.62} r={m * 0.06} />
    </svg>
  )
}

/** The header of the new site: the mark and name, the three parts, one highlighted contact button, HU | EN (DESIGN.md, section 2). No theme key, no side rail. */
export function MuhelyFejlec({ lap }: { lap: string }) {
  const ajto = (id: AjtoId) => ASZTAL.ajtok.find((a) => a.id === id)!
  return (
    <>
      <a className="ugras" href="#tartalom">
        {KERET.ugras}
      </a>
      <header className="mf fejlec" data-fejlec="">
        <a className="mf-marka" href={utvonal('fooldal')} aria-label={KERET.fooldal}>
          <ObJelvonal />
          <b>{VALLALKOZO.nev}</b>
        </a>
        <nav className="mf-nav" aria-label={KERET.fonav}>
          {(['weboldal', 'mernoki', 'egyedi'] as const).map((id) => (
            <a key={id} className={`mf-link mf-${id}`} href={utvonal(CEL[id])}>
              <i aria-hidden="true" />
              {ajto(id).resz}
            </a>
          ))}
        </nav>
        <a className="mf-kapcsolat" href={`mailto:${VALLALKOZO.email}`}>
          {ASZTAL.fejlec.kapcsolat}
        </a>
        <NyelvValto lap={lap} />
      </header>
    </>
  )
}

/** The three doors: two equal ones by the visitor's situation, the hybrid a smaller one between them. */
function Ajtok() {
  return (
    <ul className="ajtok" role="list">
      {ASZTAL.ajtok.map((a) => (
        <li key={a.id} className={`ajto ajto-${a.id}`}>
          <a href={utvonal(CEL[a.id])}>
            <span className="ajto-sav" aria-hidden="true" />
            <span className="ajto-resz">{a.resz}</span>
            <span className="ajto-cim">
              {a.cim} <span aria-hidden="true">→</span>
            </span>
            <span className="ajto-leiras">{a.leiras}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** The footer: the legal links and the provider's name (the imprint holds the rest). */
function MuhelyLablec() {
  const L = KERET.lablec
  return (
    <footer className="ml">
      <p className="ml-nev">{VALLALKOZO.jogiNev}</p>
      <nav aria-label={L.jogi}>
        <ul role="list">
          {L.lista.map((b) => (
            <li key={b.kulcs}>
              <a href={b.href} {...(b.hrefLang ? { hrefLang: b.hrefLang } : {})}>
                {b.felirat}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}

export function Asztal({ lap }: { lap: string }) {
  return (
    <div className="muhely" id="top">
      <MuhelyFejlec lap={lap} />
      <main id="tartalom" tabIndex={-1}>
        <section className="szinpad" aria-labelledby="nyito-cim">
          <div className="hos">
            <p className="hos-kicker">{ASZTAL.kicker}</p>
            <h1 id="nyito-cim">
              {ASZTAL.h1.map((sor) => (
                <span key={sor}>{sor}</span>
              ))}
            </h1>
            <p className="hos-lead">{ASZTAL.lead}</p>
          </div>
          <div className="rajz-keret" dangerouslySetInnerHTML={{ __html: asztalRajz({ kep: '/work/lelek-es-nyelv.webp', cim: ASZTAL.rajzAlt }) }} />
          <Ajtok />
          <button type="button" className="szunet" aria-pressed="false" data-szunet="" data-megallit={ASZTAL.szunet.megallit} data-indit={ASZTAL.szunet.indit} hidden>
            {ASZTAL.szunet.megallit}
          </button>
        </section>
      </main>
      <MuhelyLablec />
    </div>
  )
}

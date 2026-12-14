import { ASZTAL, type AjtoId } from '@/content/asztal'
import { VALLALKOZO } from '@/content/alapadatok'
import { CRA_LINKEK } from '@/content/cra-elozures'
import { KERET, type LablecKulcs } from '@/content/keret'
import { OB_UT } from '../ob-jel'
import { NyelvValto } from '../fooldal/NyelvValto'
import { MAGYAR_NAV } from '@/content/en/nyelvek'
import { cel, utvonal } from '../utvonal'
import { ErtekJel, craOldalVan, useEpites } from '../util'
import { asztalRajz } from './rajz'

// The new home page (concept "B · Műhelyasztal", DESIGN.md): the header, one sentence of real text, the workbench drawing and the three doors. Everything is static HTML built here;
// the page script (src/site/asztal/asztal.ts) only runs the pause key of the signal. The same markup is the plain fallback: no WebGL, nothing hidden behind a script.

/** The laptop screen's picture: a real site we made (the Lélek & Nyelv client work, shown with the client's consent: src/content/munkak.ts). */
export const KEPERNYO = '/work/lelek-es-nyelv.webp'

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

/** The header of the new site: the mark and name, the three parts, one highlighted contact button, HU | EN (DESIGN.md, section 2). No theme key, no side rail.
 * `lap`: this page's own address (the language switch needs it); `aktualis`: the part (or the contact page) that this page is, marked `aria-current`. */
export function MuhelyFejlec({ lap, aktualis }: { lap: string; aktualis?: AjtoId | 'kapcsolat' }) {
  const ajto = (id: AjtoId) => ASZTAL.ajtok.find((a) => a.id === id)!
  const most = (id: AjtoId | 'kapcsolat') => (aktualis === id ? { 'aria-current': 'page' as const } : {})
  return (
    <>
      <a className="ugras" href="#tartalom">
        {KERET.ugras}
      </a>
      <header className="mf fejlec" data-fejlec="">
        <a className="mf-marka" href={cel('fooldal').href} {...(cel('fooldal').hu ? { hrefLang: 'hu' as const } : {})} aria-label={KERET.fooldal}>
          <ObJelvonal />
          <b>{VALLALKOZO.nev}</b>
        </a>
        <nav className="mf-nav" aria-label={KERET.fonav}>
          {(['weboldal', 'mernoki', 'egyedi'] as const).map((id) => (
            <a key={id} className={`mf-link mf-${id}`} {...hivatkozas(id)} {...most(id)}>
              <i aria-hidden="true" />
              {cel(id).hu ? MAGYAR_NAV[id] : ajto(id).resz}
            </a>
          ))}
        </nav>
        <a className="mf-kapcsolat" {...hivatkozas('kapcsolat')} {...most('kapcsolat')}>
          {cel('kapcsolat').hu ? MAGYAR_NAV.kapcsolat : ASZTAL.fejlec.kapcsolat}
        </a>
        <NyelvValto lap={lap} />
      </header>
    </>
  )
}

/**
 * A link to a page by id. In the live English build a page the owner has not approved yet is not built: the link then goes to the Hungarian page and says so (`hrefLang`, and the header's
 * words in Hungarian with `lang`: see `cel`).
 */
function hivatkozas(id: Parameters<typeof cel>[0]): { href: string; hrefLang?: 'hu'; lang?: 'hu' } {
  const c = cel(id)
  return c.hu ? { href: c.href, hrefLang: 'hu', lang: 'hu' } : { href: c.href }
}

/** The three doors: two equal ones by the visitor's situation, the hybrid a smaller one between them. */
function Ajtok() {
  return (
    <ul className="ajtok" role="list">
      {ASZTAL.ajtok.map((a) => (
        <li key={a.id} className={`ajto ajto-${a.id}`}>
          <a href={cel(a.id).href} {...(cel(a.id).hu ? { hrefLang: 'hu' } : {})}>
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

/** The footer: the legal links and the provider's name (the imprint holds the rest). `aktualis`: the legal page that this page is, plain text there. */
export function MuhelyLablec({ aktualis }: { aktualis?: LablecKulcs | 'cra' } = {}) {
  const L = KERET.lablec
  const { eles } = useEpites()
  return (
    <footer className="ml">
      <p className="ml-nev" lang="hu">{VALLALKOZO.jogiNev}</p>
      <nav aria-label={L.jogi}>
        <ul role="list">
          {L.lista.map((b) => (
            <li key={b.kulcs}>
              {b.kulcs === aktualis ? (
                <span aria-current="page">{b.felirat}</span>
              ) : (
                <a href={b.href} {...(b.hrefLang ? { hrefLang: b.hrefLang } : {})}>
                  {b.felirat}
                </a>
              )}
            </li>
          ))}
          {/* The Hungarian-only CRA pre-screening, where this build has it; marked data-csak-hu (the language check leaves it out of the pair comparison). */}
          {craOldalVan(eles) && (
            <li data-csak-hu="">
              {aktualis === 'cra' ? (
                <span aria-current="page">
                  <ErtekJel ertek={CRA_LINKEK.lablec} />
                </span>
              ) : (
                <a href={utvonal('craElozures')}>
                  <ErtekJel ertek={CRA_LINKEK.lablec} />
                </a>
              )}
            </li>
          )}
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
          <div className="rajz-keret" dangerouslySetInnerHTML={{ __html: asztalRajz({ kep: KEPERNYO, cim: ASZTAL.rajzAlt }) }} />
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

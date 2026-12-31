import type { ReactNode } from 'react'
import { VALASZIDO, VALLALKOZO, levelCim } from '@/content/alapadatok'
import { CRA_KARTYA } from '@/content/cra-elozures'
import { ASZF_ELSO_RESZ, CSOMAGOK_KAPCSOLAT, CSOMAGOK_LAB, CSOMAGOK_OLDAL, MARAD, TOVABBI_SZOLGALTATASOK, szolgaltatasLevel, type Blokk, type Szolgaltatas } from '@/content/csomagok'
import { GEPRENDELET } from '@/content/jogszabalyok'
import { isAmountKey } from '@/data/pricing'
import { isKerdes } from '@/content/kerdes'
import { LANC } from '@/content/lanc'
import { GARANCIA_MONDAT, nagybetuvel } from '@/content/kozos'
import { EVEK, MUNKAIM_OLDAL, ROLLIN_KEP } from '@/content/munkaim'
import { ELO_FELIRAT, MUNKAK, SAJAT_HONLAP, TENYEK, type Munka } from '@/content/munkak'
import { RESZEK } from '@/content/reszek'
import { BEMUTATKOZO } from '@/content/szegmensek/bemutatkozo'
import { GEPKONYV } from '@/content/szegmensek/gepkonyv'
import { LAPSZABASZAT } from '@/content/szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from '@/content/szegmensek/termekleiras'
import type { Szegmens } from '@/content/szegmensek/tipus'
import { ASZTAL, type AjtoId } from '@/content/asztal'
import { TEMA_KEPEK } from '../tema-kulcs'
import { utvonal } from '../utvonal'
import { AFA, ErtekJel, arakkal, craOldalVan, huf, mailto, useEpites } from '../util'
import { LAPOK, MuhelyFejlec, MuhelyLablec } from './Asztal'
import { ALLO_FEDES } from './allo-adat'
import { alloKep } from './nyelvi-kep'
import { ADAT_UT, GOMB, GORBE_TOL } from './jaras-adat'
import { Lanc } from './Lanc'

// The three part pages (/weboldal/, /mernoki/, /egyedi/) and the contact page (/kapcsolat/) as sheets of the technical drawing ("B · Rajzlap", the owner-approved UI spec of
// 2026-12-14; DESIGN.md): the header, a way back to the workbench, the part's sentence beside the close-up of its object, then each section as a detail (its balloon letter and its name) and each
// offer as a specification row (no rounded card): position code and audience, name, price between two hairlines, the request tag and a secondary link on the left; the lead and the
// contents table (Poz. | Tartalmazza, the last row what it does not contain) on the right. The words are the approved ones from where they live; the drawing's labels: the text PR of
// 2026-12-22, approved by its merge (src/content/reszek.ts). Everything is static HTML; the page scripts only add the analytics, the still's particle formation and the small one-shot motions (mozdulat*.css).

/** A part's code (W-01, M-02, E-03; the contact page K-00), and an offer's position code under it (W-01.1, W-01.2, …). "B · Rajzlap" UI; approved with the text PR of 2026-12-22, by its merge. */
const KOD = { ...(Object.fromEntries(ASZTAL.ajtok.map((a) => [a.id, a.kod])) as Record<AjtoId, string>), kapcsolat: ASZTAL.fejlec.kod }
const poz = (resz: AjtoId, n: number) => `${KOD[resz]}.${n}`

/** A section's heading as the drawing's detail mark: the detail balloon (a letter) and the section's name, a plain heading in sentence case (the facelift of 2026-12-16: no mono uppercase label). */
function ReszletCim({ id, betu, cim }: { id: string; betu: string; cim: string }) {
  return (
    <h2 id={id} className="reszlet-cim">
      <svg className="reszlet-ballon" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
        <circle cx="15" cy="15" r="13" pathLength="1" />
        <text x="15" y="16">
          {betu}
        </text>
      </svg>
      <span>{cim}</span>
    </h2>
  )
}

/**
 * The request button as a cable-marker tag in the part's colour; the link itself is the focus ring's wrapper (the tag's clip-path would cut an outline). It carries no code:
 * the offer's position code stands over its name already, so the tag keeps to one line in the specification's 330 px column (the Rajzlap plan, Specifikacio).
 */
function Gomb({ href, felirat, esemeny, cimke }: { href: string; felirat: string; esemeny: string; cimke?: string }) {
  return (
    <a className="gomb cimke-a" href={href} data-esemeny={esemeny} {...(cimke ? { 'aria-label': cimke } : {})}>
      <span className="cimke">{felirat}</span>
    </a>
  )
}

/** The copy button of the mail address (src/site/masolas-futtat.ts; not shown without script, resz.css) and the line it answers in. Its words travel in the markup, so the script has no language. */
function CimMasolas() {
  const M = RESZEK.masolas
  return (
    <>
      <button type="button" className="masolas hiv" data-masolas={VALLALKOZO.email} data-kesz={M.kesz} data-hiba={M.hiba} data-esemeny="email">
        {M.gomb}
      </button>
      <span className="masolas-allapot" role="status" />
    </>
  )
}

/** The one address under a request button, as text, and its copy button: the request button only opens a mail program, so where none is set up the visitor can still see and copy it (one click selects it all, resz.css). */
const Cim = () => (
  <>
    <span className="aj-email" data-masolando="">
      {VALLALKOZO.email}
    </span>
    <CimMasolas />
  </>
)

/** The reading line on an offer's divider (15, mozdulat-resz.css): drawn down as the offer is read. Decoration; without scroll-driven animations the divider stays the plain hairline. */
function OlvasoVonal() {
  return (
    <span className="aj-olvaso" aria-hidden="true">
      <i />
    </span>
  )
}

const kulso = (href: string) => /^https?:\/\//.test(href)

/** The text with some strings kept on one line (a date with its suffix); the text content stays as it is. */
function Egysoros({ szoveg, vedett }: { szoveg: string; vedett: readonly string[] }): ReactNode {
  const re = new RegExp(`(${vedett.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`)
  return szoveg.split(re).map((resz, i) =>
    i % 2 === 1 ? (
      <span className="nb" key={i}>
        {resz}
      </span>
    ) : (
      resz
    ),
  )
}

function Lista({ elemek }: { elemek: readonly (string | { kerdes: string } | null)[] }) {
  return (
    <ul className="aj-lista" role="list">
      {elemek.map((e, i) => (e === null ? null : <li key={i}>{isKerdes(e) ? <ErtekJel ertek={e} /> : e}</li>))}
    </ul>
  )
}

/**
 * The still's overlay (the dash-dot centre line and the two numbered balloons with their leader lines), drawn over the picture in the picture's own 480 x 440 box. It was baked into the picture
 * until 2026-12-16; now scripts/allokep.mjs writes its geometry (allo-adat.ts) and the page draws it, so it can be drawn in once the still has formed (mozdulat-resz.css, 06). Decoration: the picture's
 * alt text says what the picture shows. Each centre-line piece scales from its own start, so its transform origin is that point.
 */
function AlloFedes({ resz }: { resz: AjtoId }) {
  const f = ALLO_FEDES[resz]
  return (
    <svg className="rh-fedes" viewBox="0 0 480 440" aria-hidden="true" focusable="false">
      <g className="r-kozep">
        {f.tengely.map(([x1, y1, x2, y2]) => (
          <line key={`${x1},${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} style={{ transformOrigin: `${x1}px ${y1}px` }} />
        ))}
      </g>
      {f.ballonok.map((b) => (
        <g key={b.n} className={`r-ballon r-ballon-${resz}`}>
          <line className="r-mutato-vonal" x1={b.ex} y1={b.ey} x2={b.ax} y2={b.ay} pathLength="1" />
          <circle className="r-mutato-pont" cx={b.ax} cy={b.ay} r="2.6" />
          <circle className="r-ballon-kor" cx={b.bx} cy={b.by} r="16" />
          <text className="r-ballon-szam" x={b.bx} y={b.by + 1}>
            {b.n}
          </text>
        </g>
      ))}
      <Jaras resz={resz} />
    </svg>
  )
}

/** The marks of the still's small play (14, jaras-adat.ts), not drawn until the script plays it: the reading and the chart's line on the plan, or the pointer and the pressed button's ring on the sample page. */
function Jaras({ resz }: { resz: AjtoId }) {
  return (
    <g className="rh-jaras" data-jaras={resz}>
      {resz === 'mernoki' ? (
        <>
          <path className="rh-gorbe" d={`M${ADAT_UT.slice(GORBE_TOL).map(([x, y]) => `${x} ${y}`).join('L')}`} pathLength="1" />
          <circle className="rh-adat" r="4.5" />
        </>
      ) : (
        <>
          <g transform={`translate(${GOMB.x} ${GOMB.y}) rotate(${GOMB.fok})`}>
            <rect className="rh-nyomas" x={-GOMB.w / 2} y={-GOMB.h / 2} width={GOMB.w} height={GOMB.h} rx={GOMB.h / 2} />
          </g>
          <g className="rh-mutato">
            <path d="M0 0V19L4.8 14.8L8 22L11 20.7L7.9 13.6H14.4Z" />
          </g>
        </>
      )}
    </g>
  )
}

/** The way back and the part's sentence beside the close-up of its object. */
function ReszHos({ resz, h1, lead, ajanlatok, rajzAlt, darabok }: { resz: AjtoId; h1: string; lead: ReactNode; ajanlatok: string; rajzAlt: string; darabok: readonly string[] }) {
  return (
    <section className="rh" aria-labelledby="h1">
      <div className="rh-szoveg">
        <a className="vissza" href={utvonal('fooldal')}>
          <span aria-hidden="true">←</span> {RESZEK.vissza}
        </a>
        <h1 id="h1">{h1}</h1>
        <p className="rh-lead">{lead}</p>
        {/* Below the two-column opening the offers are screens away (the works come first): a way straight to them, named as their heading is. The page script scrolls there and leaves no # in the
            address (resz-<id>.ts); without it this is a plain in-page link. */}
        <p className="rh-ugras">
          <a className="hiv" href="#ajanlatok-cim" data-ugras="">
            {ajanlatok}
          </a>
        </p>
      </div>
      {/* The close-up is a baked still of the 3D scene with an exploded view (scripts/allokep.mjs): the same light language on every device, no WebGL needed. It is the same size on a phone.
          One still per theme (the bodies are filled with the paper): the page shows the one of its theme (muhely.css, [data-tema-kep]); the other is not displayed and, being lazy, not fetched. */}
      <div className="rh-rajz">
        {TEMA_KEPEK.map(([tema, utotag]) => (
          <img
            key={tema}
            className="rh-allo"
            data-tema-kep={tema}
            src={`${alloKep(resz, utotag)}-1x.webp`}
            srcSet={`${alloKep(resz, utotag)}-1x.webp 480w, ${alloKep(resz, utotag)}-2x.webp 960w`}
            sizes="(min-width: 1000px) 440px, min(70vw, 440px)"
            width="480"
            height="440"
            alt={rajzAlt}
            decoding="async"
            loading="lazy"
          />
        ))}
        <AlloFedes resz={resz} />
      </div>
      {/* the drawing's parts list: what its two balloons mark */}
      <ul className="rh-darabok" role="list">
        {darabok.map((d, i) => (
          <li key={d}>
            <b>{i + 1}</b> {d}
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * (The amount carries `data-porog`: it rolls once like a meter drum when it comes into view, src/site/mozdulat-futtat.ts, 01; its text never changes.)
 * The price line between two hairlines, one format on every offer (the facelift of 2026-12-16): the amount from pricing.ts large, the words around it ("havi" before it, "egyszeri díj"
 * after it) small, the VAT mark under it; or "Egyedi ajánlat" in the same place where the offer has no amount. A text that is not one amount with words around it is shown whole.
 */
function Ar({ szoveg }: { szoveg: string | undefined }) {
  if (szoveg === undefined)
    return (
      <p className="aj-ar aj-ar-egyedi">
        <b>{CSOMAGOK_OLDAL.egyediAjanlat}</b>
      </p>
    )
  const resz = /^([^{]*)\{ar:(\w+)\}([^{]*)$/.exec(szoveg)
  const kulcs = resz?.[2]
  return (
    <>
      {resz && kulcs && isAmountKey(kulcs) ? (
        <p className="aj-ar">
          {resz[1]!.trim() && <span className="aj-elotag">{resz[1]!.trim()}</span>}
          <b data-porog="">{huf(kulcs)}</b>
          {resz[3]!.trim() && <span className="aj-utotag">{resz[3]!.trim()}</span>}
        </p>
      ) : (
        <p className="aj-ar">
          <b>{arakkal(szoveg)}</b>
        </p>
      )}
      <p className="aj-afa">{AFA}</p>
    </>
  )
}

/** The contents table of a package: a numbered row per item it contains, the last row what it does not contain (soft ink). */
function Tartalom({ tartalmaz, nem }: { tartalmaz: readonly (string | { kerdes: string } | null)[]; nem: readonly string[] }) {
  const A = RESZEK.ajanlat
  const sorok = tartalmaz.filter((e) => e !== null)
  return (
    <table className="aj-tabla">
      <thead>
        <tr>
          <th scope="col">{A.poz}</th>
          <th scope="col">{A.tartalmazza}</th>
        </tr>
      </thead>
      <tbody>
        {sorok.map((e, i) => (
          <tr key={i}>
            <td className="aj-tabla-poz">.{i + 1}</td>
            <td>{isKerdes(e) ? <ErtekJel ertek={e} /> : e}</td>
          </tr>
        ))}
        {nem.length > 0 && (
          <tr className="aj-tabla-nem">
            <td className="aj-tabla-poz" aria-hidden="true">
              –
            </td>
            <td>
              {A.nemTartalmazza} {nem.join(', ')}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

/**
 * An entry package as one sheet: who it is for, its name and price, the request button and the first-part promise on the left; what it contains, what it does not, what it needs and when it is
 * ready on the right. `arasLepcsok`: whether the priced steps after the package (hosting) stand here too; on the web page hosting has a sheet of its own.
 */
function Csomag({ adat, arasLepcsok, kod }: { adat: Szegmens; arasLepcsok: boolean; kod: string }) {
  const { demok } = useEpites()
  const { belepo, hos, lepcsok, demo } = adat
  const ar = belepo.ar
  if (!ar || isKerdes(ar)) throw new Error(`part pages: the entry price of ${adat.id} must come from pricing.ts`)
  const T = CSOMAGOK_OLDAL.tenyek
  // The sheet's text links: the demo (a local one only when its folder is in this build), then the package's second link (an external demo takes its label from it, so there they are one link).
  const helyi = demo?.mappa !== undefined
  const linkek: { felirat: string; href: string; nev?: string; demo: boolean }[] = []
  if (demo && (demo.mappa === undefined || demok.includes(demo.mappa)))
    linkek.push({ felirat: helyi ? (demo.felirat ?? RESZEK.ajanlat.kiprobal) : (hos.masodlagos?.felirat ?? demo.cim), href: demo.href, nev: demo.cim, demo: true })
  if (hos.masodlagos && (helyi || linkek.length === 0)) linkek.push({ ...hos.masodlagos, demo: false })
  const utana = lepcsok.filter((l) => arasLepcsok || l.ar === undefined)
  return (
    <article className="aj" id={adat.id} data-szakasz={adat.id} aria-labelledby={`${adat.id}-cim`}>
      <div className="aj-bal">
        <OlvasoVonal />
        <p className="aj-kinek">
          <code aria-hidden="true">{kod}</code> {hos.kinek}
        </p>
        <h3 id={`${adat.id}-cim`}>{belepo.nev}</h3>
        <p className="aj-ar">
          <b data-porog="">{huf(ar.osszeg)}</b>
          <span className="aj-utotag">{ar.utotag}</span>
        </p>
        <p className="aj-afa">{AFA}</p>
        {/* the promise stands between the price and the request, where it is weighed */}
        <p className="aj-garancia">
          {GARANCIA_MONDAT} <a href={ASZF_ELSO_RESZ}>{hos.garancia}</a>
        </p>
        <p className="aj-gombok">
          <Gomb href={mailto(adat.kapcsolat.level)} felirat={hos.gomb.felirat} esemeny="fo-gomb" />
          <Cim />
          {linkek.map((link) => (
            <a
              key={link.href}
              className="aj-link hiv"
              href={link.href}
              {...(link.demo ? { 'data-esemeny': 'demo' } : {})}
              {...(kulso(link.href) ? { rel: 'noopener' } : {})}
              {...(link.nev && link.nev !== link.felirat ? { 'aria-label': `${link.felirat} – ${link.nev}` } : {})}
            >
              {link.felirat}
            </a>
          ))}
        </p>
      </div>
      {demo?.mappa !== undefined && demok.includes(demo.mappa) && <DemoKep mappa={demo.mappa} href={demo.href} />}
      <div className="aj-jobb">
        <p className="aj-hos">{hos.cim}</p>
        <p className="aj-lead">{belepo.leiras}</p>
        <Tartalom tartalmaz={belepo.tartalmaz} nem={belepo.nemTartalmaz} />
        <dl className="aj-tenyek">
          <div>
            <dt>{T.kell}</dt>
            <dd>
              <Lista elemek={belepo.kell} />
            </dd>
          </div>
          {belepo.ido && (
            <div>
              <dt>{CSOMAGOK_OLDAL.adatlap.hatarido}</dt>
              <dd>{belepo.ido}</dd>
            </div>
          )}
        </dl>
        {utana.length > 0 && (
          <div className="aj-utana">
            <p className="aj-cimke">{RESZEK.ajanlat.utana}</p>
            {utana.map((l) => (
              <p key={l.nev}>
                <strong>{l.nev}</strong> {l.szoveg}
                {l.ar && !isKerdes(l.ar) && (
                  <span className="aj-utana-ar">
                    {' '}
                    {/* A monthly fee is written with "Havi" before the amount, never with "/ hó" after it (check:megrendeles, FORBIDDEN_HOURLY). */}
                    {l.ar.utotag.trim() === '/ hó' ? `${RESZEK.ajanlat.havi} ${huf(l.ar.osszeg)}` : `${huf(l.ar.osszeg)}${l.ar.utotag}`} {AFA}
                  </span>
                )}
              </p>
            ))}
          </div>
        )}
        {adat.csomagMondatok.map((m) => (
          <p key={m} className="aj-mondat">
            <Egysoros szoveg={m} vedett={[GEPRENDELET.alkalmazasTol]} />
          </p>
        ))}
      </div>
    </article>
  )
}

/** The demo's own screen beside its offer: a second way to the same place for the eye and the mouse. The text link in the left column stays the one a keyboard and a screen reader meet. */
function DemoKep({ mappa, href }: { mappa: string; href: string }) {
  return (
    <figure className="aj-demo">
      <a href={href} tabIndex={-1} aria-hidden="true" data-esemeny="demo">
        <img src={`/work/demo-${mappa}-640.webp`} srcSet={`/work/demo-${mappa}-640.webp 640w, /work/demo-${mappa}-1200.webp 1200w`} sizes="(min-width: 1200px) 340px, (min-width: 900px) 420px, 92vw" width="640" height="400" alt="" loading="lazy" decoding="async" />
      </a>
      <figcaption>{RESZEK.ajanlat.demoKep}</figcaption>
    </figure>
  )
}

function Blokkok({ blokkok }: { blokkok: Blokk[] }) {
  const { demok } = useEpites()
  return (
    <>
      {blokkok.map((b, i) => {
        switch (b.tipus) {
          case 'p':
            return <p key={i}>{b.szoveg}</p>
          case 'dij':
            // an amount never stands without its VAT mark (check-megrendeles.mjs counts them on the Hungarian pages; this holds the English text to it too)
            if (b.szoveg.includes('{ar:') !== b.szoveg.includes('{afa}')) throw new Error(`An amount and its VAT mark go together: ${b.szoveg}`)
            return (
              <p className="aj-dij" key={i}>
                {arakkal(b.szoveg).replace('{afa}', AFA)}
              </p>
            )
          case 'minta':
            return demok.includes(b.mappa) ? (
              <p key={i}>
                <a className="aj-link hiv" href={`/demos/${b.mappa}/`} data-esemeny="demo">
                  {b.felirat}
                </a>
              </p>
            ) : null
          case 'ul':
            return <Lista key={i} elemek={b.elemek} />
          case 'arSor':
            return (
              <p key={i}>
                {arakkal(b.szoveg)} <span className="aj-afa">{AFA}</span>
              </p>
            )
        }
      })}
    </>
  )
}

/** A further service as one sheet: the name and the price (or "Egyedi ajánlat") on the left, its text and its nested rows on the right. `demo`: a demo of the same kind of work. */
function SzolgaltatasLap({ s, demo, kod }: { s: Szolgaltatas; demo?: { href: string; nev: string; mappa: string }; kod: string }) {
  return (
    <article className="aj" id={s.id} data-szakasz={s.id} aria-labelledby={`${s.id}-cim`}>
      <div className="aj-bal">
        <OlvasoVonal />
        <p className="aj-kinek">
          <code aria-hidden="true">{kod}</code>
        </p>
        <h3 id={`${s.id}-cim`}>{s.cim}</h3>
        <Ar szoveg={s.ar} />
        <p className="aj-gombok">
          <Gomb href={mailto(szolgaltatasLevel(s.cim))} felirat={s.gomb} esemeny="email" cimke={`${s.gomb} – ${s.cim}`} />
          <Cim />
          {demo && (
            <a className="aj-link hiv" href={demo.href} data-esemeny="demo" aria-label={`${RESZEK.ajanlat.kiprobal} – ${demo.nev}`}>
              {RESZEK.ajanlat.kiprobal}
            </a>
          )}
        </p>
      </div>
      {demo && <DemoKep mappa={demo.mappa} href={demo.href} />}
      <div className="aj-jobb">
        <Blokkok blokkok={s.blokkok} />
        {s.alsorok?.map((a) => (
          <div className="aj-al" key={a.cim}>
            <h4>{a.cim}</h4>
            <Ar szoveg={a.ar} />
            <Blokkok blokkok={a.blokkok} />
          </div>
        ))}
        {s.zaro && <Blokkok blokkok={s.zaro} />}
      </div>
    </article>
  )
}

const szolgaltatas = (id: string): Szolgaltatas => {
  const s = TOVABBI_SZOLGALTATASOK.find((x) => x.id === id)
  if (!s) throw new Error(`part pages: no service "${id}" in src/content/csomagok.ts`)
  return s
}

/** A local demo of the works list, only when its folder is in this build. */
function useDemo(id: 'kezikonyv' | 'lapszabaszat' | 'adatgyujto'): { href: string; nev: string; mappa: string } | undefined {
  const { demok } = useEpites()
  const t = TENYEK.find((x) => x.id === id)
  return t && demok.includes(id) ? { href: t.href, nev: t.nev, mappa: id } : undefined
}

/** The terms' foot under the offers (CSOMAGOK_LAB): the price-final paragraph and the payment paragraph with its one link to the terms. `cra`: the page offers the CRA pre-screening, which has no advance. */
function Feltetelek({ cra = false }: { cra?: boolean }) {
  const [elo, utan] = CSOMAGOK_LAB.fizetes.replace('{cra}', cra ? `${CRA_KARTYA.eloleg} ` : '').split('{aszf}') as [string, string]
  return (
    <div className="feltetelek">
      <p>{CSOMAGOK_LAB.dij}</p>
      <p data-szakasz="vege">
        {arakkal(elo)}
        <a href={ASZF_ELSO_RESZ}>{CSOMAGOK_LAB.aszf}</a>
        {utan}
      </p>
    </div>
  )
}

/** What the client keeps (MARAD): a section of its own after the offers, each point one short fact from the terms, with the link to them. Not a reading-depth mark: the terms' foot stays the page's "vege". */
function Marad({ betu = 'C' }: { betu?: string }) {
  const [elo, utan] = MARAD.zaro.split('{aszf}') as [string, string]
  return (
    <section className="marad" aria-labelledby="marad-cim">
      <ReszletCim id="marad-cim" betu={betu} cim={MARAD.cim} />
      <dl>
        {MARAD.sorok.map((s) => (
          <div key={s.cim}>
            <dt>{s.cim}</dt>
            <dd>{s.szoveg}</dd>
          </div>
        ))}
      </dl>
      <p>
        {elo}
        <a href="/aszf/">{CSOMAGOK_LAB.aszf}</a>
        {utan}
      </p>
    </section>
  )
}

/** One finished work: the picture, what it was, what I did, what the client got, the technology, the live link. */
function MunkaLap({ m, alairas, telefon }: { m: Munka; alairas?: string; telefon?: { src: string; alt: string } }) {
  const C = MUNKAIM_OLDAL.cimkek
  return (
    <article className="munka" aria-labelledby={`munka-${m.id}`}>
      <figure className="munka-kep">
        {/* the box the picture is developed in (mozdulat-resz.css, 12): the blue print is a layer over the picture, never the picture itself */}
        <div className="munka-kep-lap">
          <img src={`${m.kep.alap}.webp`} width={m.kep.szelesseg} height={m.kep.magassag} alt={m.kep.alt} loading="lazy" decoding="async" />
        </div>
        {telefon && <img className="munka-telefon" src={telefon.src} width={780} height={928} alt={telefon.alt} loading="lazy" decoding="async" />}
        {alairas && <figcaption>{alairas}</figcaption>}
      </figure>
      <div className="munka-szoveg">
        <p className="aj-kinek">{m.fajta}</p>
        <h3 id={`munka-${m.id}`}>{m.nev}</h3>
        {m.sorok.map((s) => (
          <p className="munka-sor" key={s}>
            {s}
          </p>
        ))}
        <dl className="aj-tenyek">
          {m.feladat && (
            <div>
              <dt>{C.feladat}</dt>
              <dd>{m.feladat}</dd>
            </div>
          )}
          {m.amitCsinaltam && (
            <div>
              <dt>{C.amitCsinaltam}</dt>
              <dd>{m.amitCsinaltam}</dd>
            </div>
          )}
          {m.amitKap && (
            <div>
              <dt>{C.amitKap}</dt>
              <dd>{m.amitKap}</dd>
            </div>
          )}
        </dl>
        {m.technika && (
          <p className="munka-tech">
            {C.technika} {m.technika}
          </p>
        )}
        <p>
          <a className="aj-link hiv" href={m.elo.href} rel="noopener">
            {m.elo.felirat}
          </a>
        </p>
      </div>
    </article>
  )
}

/** The site's own data sheet: the visitor's browser measures this page (src/site/adatlap-futtat.ts fills the values and shows it). Its place is kept from the first paint, so the page does not grow; without script it is not there: nothing is measured then. */
function Adatlap() {
  const { sugo, elsoSzoveg, fajlok, fajlokErtek, fajlokTar, suti, mas, masNincs, meres } = SAJAT_HONLAP.adatlap
  return (
    <div className="adatlap" data-adatlap="" data-fajlok={fajlokErtek} data-tar={fajlokTar} data-nincs={masNincs} data-meres={meres}>
      <p>{sugo}</p>
      <dl>
        {[elsoSzoveg, fajlok, suti, mas].map((nev, i) => (
          <div key={nev}>
            <dt>{nev}</dt>
            <dd data-ertek={i}>…</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const munka = (id: string): Munka => {
  const m = MUNKAK.find((x) => x.id === id)
  if (!m) throw new Error(`part pages: no work "${id}" in src/content/munkak.ts`)
  return m
}

/** The page frame shared by the four pages: the header with this page marked, the content, the footer. `data-oldal` and the `data-szakasz` marks: the reading depth (src/site/meres.ts). */
function ReszOldal({ resz, lap, children }: { resz: AjtoId | 'kapcsolat'; lap: string; children: ReactNode }) {
  return (
    <div className={`muhely resz resz-${resz}`} id="top" data-hatter={resz}>
      <MuhelyFejlec lap={lap} aktualis={resz} />
      <main id="tartalom" tabIndex={-1} data-oldal={resz}>
        {children}
      </main>
      <MuhelyLablec lap={LAPOK[resz]} />
    </div>
  )
}

/** DomInterior's line and address as the contact page has them (approved 2026-12-16). */
const DOMINTERIOR = RESZEK.kapcsolat.partnerek[2]

export function Weboldal() {
  const R = RESZEK.weboldal
  return (
    <ReszOldal resz="weboldal" lap={utvonal('weboldal')}>
      <ReszHos
        resz="weboldal"
        h1={R.h1}
        lead={
          <>
            {R.lead} {R.mas.elo}
            <a className="hiv" href="#egyedi" data-ugras="">
              {R.mas.link}
            </a>
            {R.mas.utan}
          </>
        }
        ajanlatok={R.ajanlatokCim}
        rajzAlt={R.rajzAlt}
        darabok={R.darabok}
      />
      {/* The works come first, right under the sentence (the facelift of 2026-12-16): what was made before what it costs. */}
      <section className="munkak" data-szakasz="munkak" aria-labelledby="munkak-cim">
        <ReszletCim id="munkak-cim" betu="A" cim={R.munkakCim} />
        <MunkaLap m={munka('lelek-es-nyelv')} telefon={{ src: '/work/lelek-es-nyelv-telefon.webp', alt: R.telefonAlt }} />
        {/* Two works without a picture side by side: DomInterior in the contact page's approved words (no picture: the client's consent to one is not on record), and this website. */}
        <div className="munka munka-par">
          <article className="munka-szoveg" aria-labelledby="munka-dominterior">
            <h3 id="munka-dominterior">{DOMINTERIOR.nev}</h3>
            <p>{nagybetuvel(DOMINTERIOR.sor)}.</p>
            <p>
              <a className="aj-link hiv" href={DOMINTERIOR.href} hrefLang={DOMINTERIOR.nyelv} rel="noopener">
                {ELO_FELIRAT}
              </a>
            </p>
          </article>
          <article className="munka-szoveg" aria-labelledby="munka-sajat">
            <h3 id="munka-sajat">{SAJAT_HONLAP.cim}</h3>
            <p>{SAJAT_HONLAP.szoveg}</p>
            <p className="munka-tech">
              {MUNKAIM_OLDAL.cimkek.technika} {SAJAT_HONLAP.technika}
            </p>
            <Adatlap />
          </article>
        </div>
      </section>
      <section className="ajanlatok" aria-labelledby="ajanlatok-cim">
        <ReszletCim id="ajanlatok-cim" betu="B" cim={R.ajanlatokCim} />
        <Csomag adat={BEMUTATKOZO} arasLepcsok={false} kod={poz('weboldal', 1)} />
        <Csomag adat={TERMEKLEIRAS} arasLepcsok={false} kod={poz('weboldal', 2)} />
        <SzolgaltatasLap s={szolgaltatas('egyedi')} kod={poz('weboldal', 3)} />
        <SzolgaltatasLap s={szolgaltatas('uzemeltetes')} kod={poz('weboldal', 4)} />
        <Feltetelek />
      </section>
      <Marad />
    </ReszOldal>
  )
}

export function Mernoki() {
  const R = RESZEK.mernoki
  const { eles } = useEpites()
  const adatgyujto = useDemo('adatgyujto')
  return (
    <ReszOldal resz="mernoki" lap={utvonal('mernoki')}>
      <ReszHos
        resz="mernoki"
        h1={R.h1}
        lead={
          <>
            {R.lead} {R.mas.elo}
            <a className="hiv" href={`${utvonal('weboldal')}#egyedi`}>
              {R.mas.link}
            </a>
            {R.mas.utan}
          </>
        }
        ajanlatok={R.ajanlatokCim}
        rajzAlt={R.rajzAlt}
        darabok={R.darabok}
      />
      {/* What the sentence above says, as a working model the visitor can take apart (2026-12-29, a draft for the owner): the proof before the works and the prices. */}
      <Lanc fej={<ReszletCim id="lanc-cim" betu="A" cim={LANC.cim} />} demo={adatgyujto?.href} ajanlat={szolgaltatas('adatok')} />
      {/* The one engineering work with a team, first under the sentence (the facelift of 2026-12-16): Rollin was a software task (the rental software and the program that runs the docking
          stations), no longer a part of its own (2026-12-15). */}
      <section className="munkak" data-szakasz="munkak" aria-labelledby="munkak-cim">
        <ReszletCim id="munkak-cim" betu="B" cim={R.munkakCim} />
        <MunkaLap m={munka('rollin')} alairas={ROLLIN_KEP.alairas} />
      </section>
      <section className="ajanlatok" aria-labelledby="ajanlatok-cim">
        <ReszletCim id="ajanlatok-cim" betu="C" cim={R.ajanlatokCim} />
        <Csomag adat={GEPKONYV} arasLepcsok kod={poz('mernoki', 1)} />
        <Csomag adat={LAPSZABASZAT} arasLepcsok kod={poz('mernoki', 2)} />
        <SzolgaltatasLap s={szolgaltatas('rendelolap')} kod={poz('mernoki', 3)} />
        <SzolgaltatasLap s={szolgaltatas('adatok')} kod={poz('mernoki', 4)} {...(adatgyujto ? { demo: adatgyujto } : {})} />
        <SzolgaltatasLap s={szolgaltatas('automatizalas')} kod={poz('mernoki', 5)} />
        {/* The Hungarian-only CRA pre-screening: only where this build has the page; marked data-csak-hu for the language check. */}
        {craOldalVan(eles) && (
          <article className="aj aj-cra" id="cra" data-szakasz="cra" aria-labelledby="cra-cim" data-csak-hu="">
            <div className="aj-bal">
              <OlvasoVonal />
              <p className="aj-kinek">
                <code aria-hidden="true">{poz('mernoki', 6)}</code>
              </p>
              <h3 id="cra-cim">{CRA_KARTYA.cim}</h3>
              {/* the way in stands where every offer has its action, under the name (one frame for every row) */}
              <p className="aj-gombok">
                <a className="aj-link hiv" href={utvonal('craElozures')}>
                  {CRA_KARTYA.gomb}
                </a>
              </p>
            </div>
            <div className="aj-jobb">
              <p>{CRA_KARTYA.szoveg}</p>
            </div>
          </article>
        )}
        <Feltetelek cra={craOldalVan(eles)} />
      </section>
      <Marad betu="D" />
    </ReszOldal>
  )
}

/** A hyphenated compound ("AI-fejlesztés") stays on one line: wrapped in `.nb` (white-space: nowrap), as src/site/kotojeles.ts does for headings. The text stays the same. */
function egyben(szoveg: string) {
  return szoveg.split(/([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+)/u).map((d, i) => (i % 2 ? <span key={i} className="nb">{d}</span> : d))
}

export function Kapcsolat() {
  const R = RESZEK.kapcsolat
  const K = CSOMAGOK_KAPCSOLAT
  return (
    <ReszOldal resz="kapcsolat" lap={utvonal('kapcsolat')}>
      <section className="kapcs" aria-labelledby="h1">
        <a className="vissza" href={utvonal('fooldal')}>
          <span aria-hidden="true">←</span> {RESZEK.vissza}
        </a>
        {/* The mail address stands with the title, on one line beside it where there is room (under it where there is not): the page's one action, never broken after the @
            on a screen wider than a phone (the review of 2026-12-16 found it on two lines in the four columns). */}
        <div className="kapcs-fej">
          <h1 id="h1">{R.h1}</h1>
          <p className="kapcs-email">
            <a href={levelCim({ targy: K.targy })} data-esemeny="email">
              <span data-masolando="">
                {VALLALKOZO.email.split('@')[0]}@<wbr />
                {VALLALKOZO.email.split('@')[1]}
              </span>
            </a>
            <CimMasolas />
            <span className="kapcs-valasz">
              <ErtekJel ertek={VALASZIDO} />
            </span>
          </p>
        </div>
        {/* Four blocks, each a heading and one body (the body in a div), so that from 600 px the bodies start on one line however the headings wrap (a subgrid, resz.css). */}
        <div className="kapcs-racs">
          <div className="kapcs-uzenet">
            <h2>{K.cim}</h2>
            <div>
              <p className="rh-lead">{K.szoveg}</p>
            </div>
          </div>
          {/* Who the visitor talks to (the home page's name links here) and how the work goes: two blocks beside the message on a wide screen, under it on a phone (before the partners). */}
          <div className="kapcs-rolam" id={R.rolamHorgony}>
            <h2>{R.rolamCim}</h2>
            <div>
              <p className="rh-lead">{R.rolam}</p>
              <p className="kapcs-egyedul">{EVEK.zaro}</p>
            </div>
          </div>
          <div className="kapcs-hogyan">
            <h2>{R.lepesekCim}</h2>
            <ol className="kapcs-lepesek" role="list">
              {R.lepesek.map((l, i) => (
                <li key={l.cim}>
                  <svg className="reszlet-ballon" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
                    <circle cx="15" cy="15" r="13" pathLength="1" />
                    <text x="15" y="16">
                      {i + 1}
                    </text>
                  </svg>
                  <div>
                    <h3>{l.cim}</h3>
                    <p>{l.szoveg}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="kapcs-partner">
            <h2>{R.partnerekCim}</h2>
            <ul className="kapcs-partnerek" role="list">
              {R.partnerek.map((p) => (
                <li key={p.nev}>
                  {'href' in p ? (
                    <a className="hiv" href={p.href} rel="noopener" {...('nyelv' in p ? { hrefLang: p.nyelv } : {})}>
                      {p.nev}
                    </a>
                  ) : (
                    <span>{p.nev}</span>
                  )}
                  <small>{egyben(p.sor)}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </ReszOldal>
  )
}

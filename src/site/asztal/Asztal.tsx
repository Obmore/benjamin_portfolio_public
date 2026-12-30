import { ASZTAL, type Ajto, type AjtoId } from '@/content/asztal'
import { VALASZIDO, VALLALKOZO } from '@/content/alapadatok'
import { CRA_LINKEK } from '@/content/cra-elozures'
import { KERET, type LablecKulcs } from '@/content/keret'
import { NYELV } from '@/content/nyelv'
import { RESZEK } from '@/content/reszek'
import { OB_UT } from '../ob-jel'
import { NyelvValto } from '../fooldal/NyelvValto'
import { MAGYAR_NAV } from '@/content/en/nyelvek'
import { cel, utvonal } from '../utvonal'
import { ErtekJel, craOldalVan, useEpites } from '../util'
import { LANC } from '@/content/lanc'
import { MUNKAK } from '@/content/munkak'
import { MUNKAIM_OLDAL, ROLLIN_KEP } from '@/content/munkaim'
import { MAX, MIN, hexSor, kezdet, uzenet } from '../lanc-mag'
import { sorRajz } from './sor'
import { TEMA_VALTO } from '../tema-kulcs'

// The home page as a technical drawing sheet (concept "B · Rajzlap", the owner-approved UI spec of 2026-12-14; DESIGN.md): the page frame, the header, one sentence of real text,
// the parts list (the two doors) beside the drawing, and the title block as the footer. Everything is static HTML built here: the drawing is a finished picture without a script, and the page scripts
// (src/site/asztal/asztal.ts, src/site/sor-futtat.ts) only make it work.

/** The parts in the parts list's order. Their numbers (1, 2) are the header's, the list's and the drawing's balloons. */
const SORREND = ['weboldal', 'mernoki'] as const satisfies readonly AjtoId[]
export const SZAMOK = Object.fromEntries(SORREND.map((id, i) => [id, i + 1])) as Record<AjtoId, number>
const ajto = (id: AjtoId): Ajto => ASZTAL.ajtok.find((a) => a.id === id)!

/** The sheet's date in the title block: the month of the build (a drawing is dated when it is issued). */
const KELT = new Date().toISOString().slice(0, 7)

/** The four workbench sheets and their numbers in the title block ("Lap 1 / 5"); the legal pages carry no sheet number. */
export const LAPOK = { fooldal: 1, weboldal: 2, mernoki: 3, kapcsolat: 4 } as const
const LAPOK_SZAMA = Object.keys(LAPOK).length

/** A coordinate to two decimals: the products above are 61.49999999999999 and the like in floating point, which every page would carry as written. */
const kerek = (v: number) => Math.round(v * 100) / 100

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
      <line className="obj-tiszta" x1={kerek(m * 2.05)} y1={kerek(m * 0.62)} x2={kerek(w - m * 0.3)} y2={kerek(m * 0.62)} />
      <circle className="obj-csomo" cx={kerek(w - m * 0.2)} cy={kerek(m * 0.62)} r={kerek(m * 0.13)} />
      <circle className="obj-mag" cx={kerek(w - m * 0.2)} cy={kerek(m * 0.62)} r={kerek(m * 0.06)} />
    </svg>
  )
}

/** The sheet's frame on a desktop: a hairline 12 px inside the page's edge, zone numbers 1–8 along the top and letters A–D down the left. Decoration only. */
function LapKeret() {
  return (
    <div className="lapkeret" aria-hidden="true">
      <div className="lapkeret-f">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <div className="lapkeret-b">
        {['A', 'B', 'C', 'D'].map((b) => (
          <span key={b}>{b}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * The header: the mark and name, the two parts as plain sentence-case links with their small numbers, the contact page as a gold cable-marker tag (code K-00), HU · EN
 * (DESIGN.md, section 2). It also draws the sheet's frame. `lap`: this page's own address (the language switch needs it); `aktualis`: the part (or the contact page) that this
 * page is, marked `aria-current`.
 */
export function MuhelyFejlec({ lap, aktualis }: { lap: string; aktualis?: AjtoId | 'kapcsolat' }) {
  const most = (id: AjtoId | 'kapcsolat') => (aktualis === id ? { 'aria-current': 'page' as const } : {})
  return (
    <>
      <a className="ugras" href="#tartalom">
        {KERET.ugras}
      </a>
      <LapKeret />
      <header className="mf fejlec" data-fejlec="">
        <a className="mf-marka" href={cel('fooldal').href} {...(cel('fooldal').hu ? { hrefLang: 'hu' as const } : {})} aria-label={KERET.fooldal}>
          <ObJelvonal />
          <b>{VALLALKOZO.nev}</b>
        </a>
        <nav className="mf-nav" aria-label={KERET.fonav}>
          {SORREND.map((id) => (
            <a key={id} className={`mf-link mf-${id}`} {...hivatkozas(id)} {...most(id)}>
              <span className="mf-szam" aria-hidden="true">
                {SZAMOK[id]}
              </span>
              {cel(id).hu ? MAGYAR_NAV[id] : ajto(id).resz}
            </a>
          ))}
        </nav>
        <a className="mf-kapcsolat cimke-a" {...hivatkozas('kapcsolat')} {...most('kapcsolat')}>
          <span className="cimke">
            <code aria-hidden="true">{ASZTAL.fejlec.kod}</code>
            {cel('kapcsolat').hu ? MAGYAR_NAV.kapcsolat : ASZTAL.fejlec.kapcsolat}
          </span>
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

/**
 * The doors as the drawing's parts list: a row per part (54 px balloon | title and line | the part's tag with its code).
 * The balloons carry the header's numbers; each row says its part (`data-resz`) for the page script.
 */
function Ajtok() {
  return (
    <div className="tetelek">
      <p className="tetelek-fej" aria-hidden="true">
        <span>{ASZTAL.tetelek.tetel}</span>
        <span>{ASZTAL.tetelek.megnevezes}</span>
      </p>
      <ul className="ajtok" role="list">
        {SORREND.map((id) => {
          const a = ajto(id)
          return (
            <li key={id} className={`ajto ajto-${id}`}>
              <a href={cel(id).href} data-resz={id} {...(cel(id).hu ? { hrefLang: 'hu' } : {})}>
                <span className="ballon" aria-hidden="true">
                  {SZAMOK[id]}
                </span>
                <span className="ajto-szoveg">
                  <span className="ajto-cim">{a.cim}</span>
                  <span className="ajto-leiras">{a.leiras}</span>
                </span>
                <span className="cimke cimke-kicsi" aria-hidden="true">
                  <code>{a.kod}</code>
                  <span className="cimke-nyil">→</span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
      {/* One line of proof: who I have worked with (the contact page has the works' lines and links) and when the answer comes. */}
      <p className="bizonyitek">
        <a className="hiv" href={cel('kapcsolat').href} {...(cel('kapcsolat').hu ? { hrefLang: 'hu' as const } : {})}>
          {ASZTAL.bizonyitek.cim}
        </a>
        : {ASZTAL.bizonyitek.nevek}.{' '}
        <span className="bizonyitek-ido">
          <ErtekJel ertek={VALASZIDO} />
        </span>
      </p>
    </div>
  )
}

/** The motion control's schematic switch: one lever that lies closed (gold, motion on) or turns up about its left contact (paused); the stylesheet turns it with `aria-pressed` (mozdulat-fooldal.css, 09). */
function Kapcsolo() {
  return (
    <svg className="kapcsolo" width="46" height="18" viewBox="0 0 46 18" aria-hidden="true" focusable="false">
      <line className="kapcsolo-vezetek" x1="0" y1="12" x2="11.6" y2="12" />
      <circle className="kapcsolo-pont" cx="14" cy="12" r="2.4" />
      <line className="kapcsolo-karo" x1="16.4" y1="12" x2="30.6" y2="12" />
      <circle className="kapcsolo-pont" cx="33" cy="12" r="2.4" />
      <line className="kapcsolo-vezetek" x1="35.4" y1="12" x2="46" y2="12" />
    </svg>
  )
}

/**
 * The theme switch (the owner's pick of 2026-12-17: in the title block, beside the motion control): a changeover switch whose lever lies on the upper contact (light) or the lower one
 * (dark). Three paths, unnamed to keep every page small (muhely.css styles them by place): the leads, the three contacts, the lever; the stylesheet turns the lever and shows the theme's code from the theme on <html> (muhely.css), so the picture
 * is right before the first paint. The head snippet (src/site/jel-fej.ts) owns the button: it flips the theme on a press, stores the pick and keeps `aria-pressed` (pressed: dark).
 * Hidden on a page without script (it needs the "js" class).
 */
function TemaValto() {
  const T = ASZTAL.tema
  return (
    <button type="button" className="tema-valto" aria-pressed="false" aria-label={T.nev} {...{ [TEMA_VALTO]: '' }}>
      <svg className="valto" width="40" height="24" viewBox="0 0 40 24" aria-hidden="true">
        <path d="M0 12h9.6M32.4 4.5H40M32.4 19.5H40" />
        <path d="M9.6 12a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M27.6 4.5a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M27.6 19.5a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0" />
        <path d="M13.6 12L28 5.8" />
      </svg>
      <span>{T.felirat}</span>
      {/* both codes in one cell, the other one invisible: the button keeps its width when the theme changes; drawn by CSS from data-kod, so the name stays `nev` (a button's
          content is presentational: nothing in it is read apart from the name) */}
      <span className="tema-kod">
        <code data-kod={T.vilagos} />
        <code data-kod={T.sotet} />
      </span>
    </button>
  )
}

/**
 * The footer as the drawing's title block: the motion control (only where something moves) and the theme switch (every page), Készítette, Jelmondat, Lapok (the legal links) and the sheet number.
 * `aktualis`: the legal page that this page is, plain text there; `lap`: this sheet's number (the four workbench pages); `mozgas`: whether something on the page keeps moving
 * (only the home page: its working drawing; the background is still on every page and a part page's still forms in under 2.5 s), and so whether it has the control.
 * The control is a real toggle button (`aria-pressed`: paused), hidden until the page script has seen that motion is allowed (src/site/asztal/asztal.ts).
 */
export function MuhelyLablec({ aktualis, lap, mozgas = false }: { aktualis?: LablecKulcs | 'cra'; lap?: number; mozgas?: boolean } = {}) {
  const L = KERET.lablec
  const F = L.fejlec
  const S = ASZTAL.szunet
  const { eles } = useEpites()
  return (
    <footer className="ml">
      {/* The first cell: the motion control where something moves (shown by the page script once motion is allowed), else the sheet's date; then the theme switch. */}
      <div className="ml-elso">
        {mozgas && (
          <div className="ml-mozgas" data-mozgas-cella="" hidden>
            <button type="button" className="szunet" aria-pressed="false" aria-label={S.nev} data-szunet="">
              <Kapcsolo />
              <span className="szunet-felirat">{S.felirat}</span>
              {/* the state's code is drawn by CSS from data-kod: the button's name stays "Mozgás: szünet" and its state is aria-pressed, so no visible text may be missing from the name */}
              <code className="szunet-be" aria-hidden="true" data-kod={S.be} />
              <code className="szunet-ki" aria-hidden="true" data-kod={S.szunet} />
            </button>
          </div>
        )}
        <div className="ml-kelt">
          <span className="ml-cimke">{F.kelt}</span>
          <p>
            <time dateTime={KELT}>{KELT}</time>
          </p>
        </div>
        <TemaValto />
      </div>
      <div className="ml-tabla">
        <div className="ml-cella ml-keszitette">
          <span className="ml-cimke">{F.keszitette}</span>
          {/* Evtv. 16. § (4): the registration number stands beside the name. One paragraph: the privacy notice's size budget is tight. */}
          <p className="ml-nev">
            {/* the legal name is Hungarian in both languages: marked only where the page is not */}
            {NYELV === 'hu' ? VALLALKOZO.jogiNev : <span lang="hu">{VALLALKOZO.jogiNev}</span>}
            <br />
            {L.nyilvantartasi}: {VALLALKOZO.nyilvantartasiSzam}
          </p>
        </div>
        <div className="ml-cella ml-jelmondat">
          <span className="ml-cimke">{F.jelmondat}</span>
          <p>{KERET.jelmondat}</p>
        </div>
        <div className="ml-cella ml-lapok">
          <span className="ml-cimke">{F.lapok}</span>
          <nav aria-label={L.jogi}>
            <ul role="list">
              {L.lista.map((b) => (
                <li key={b.kulcs} {...(b.csakHu ? { 'data-csak-hu': '' } : {})}>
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
        </div>
        {lap !== undefined && (
          <div className="ml-cella ml-lap">
            <span className="ml-cimke">{F.lap}</span>
            <p>
              {/* the number's digit rolls once: on the home sheet when the sheet has been put together (src/site/mozdulat-futtat.ts, 03), on the other sheets when the title block
                  comes into view (2026-12-17; a page without the motions' script keeps the plain number) */}
              <span data-porog="" data-porog-kesl={lap === LAPOK.fooldal ? '700' : '0'}>
                {lap}
              </span>{' '}
              / {LAPOK_SZAMA}
            </p>
          </div>
        )}
      </div>
    </footer>
  )
}

/**
 * The home page's stage (sor.ts, sor-futtat.ts; the owner's pick of 2026-12-30): the drawing is the first screen, and it works. Under it the controls in one row, as on the chain's sheet.
 * The bytes are for the eye; a screen reader has the slider, the button and the verdict.
 */
function Sor() {
  const { a, fok } = kezdet()
  const hova = cel('mernoki', '#lanc')
  const F = LANC.felulet
  const T = { ...LANC.jegyzet, rendben: F.rendben, riasztas: F.riasztas, nincsFriss: F.nincsFriss, friss: F.friss, regi: F.regi }
  return (
    <div className="sor" data-sor={JSON.stringify(T)}>
      <div className="sor-szin">
        <div className="sor-doboz" dangerouslySetInnerHTML={{ __html: sorRajz({ cim: LANC.sor.alt, minta: a.minta, fok, szavak: { rendben: F.rendben, friss: F.friss, hatar: F.hatar } }).replace(/(\d)\.(\d) °C/, NYELV === 'hu' ? '$1,$2 °C' : '$1.$2 °C') }} />
        {/* the words over the drawing stand at places of its own stage (sor.css), in real text of the page's own size */}
        <div className="sor-feliratok">
          <p className="sor-lepesek">
            {LANC.sor.lepesek.map((l) => (
              <span key={l}>{l} </span>
            ))}
          </p>
          <p className="sor-uzenet" aria-hidden="true">
            <span>{LANC.vezetek}</span>
            <code data-bajtok="">{hexSor(uzenet(fok))}</code>
          </p>
        </div>
      </div>
      <div className="sor-kezelo">
        <div className="sor-csuszka">
          <label htmlFor="sor-fok">{LANC.sor.huzza}</label>
          <output htmlFor="sor-fok">{`${Math.round(fok)} °C`}</output>
          <input id="sor-fok" type="range" min={MIN} max={MAX} step={1} defaultValue={Math.round(fok)} />
          {/* the drawing moves by itself, so its own stop stands beside it (WCAG 2.2.2); the title block's switch is at the end of the page */}
          <button type="button" className="sor-kapcs" aria-pressed="true" data-meres="">
            <svg className="kapcsolo" width="46" height="18" viewBox="0 0 46 18" aria-hidden="true" focusable="false">
              <line className="kapcsolo-vezetek" x1="0" y1="12" x2="11.6" y2="12" />
              <circle className="kapcsolo-pont" cx="14" cy="12" r="2.4" />
              <line className="kapcsolo-karo" x1="16.4" y1="12" x2="30.6" y2="12" />
              <circle className="kapcsolo-pont" cx="33" cy="12" r="2.4" />
              <line className="kapcsolo-vezetek" x1="35.4" y1="12" x2="46" y2="12" />
            </svg>
            <span>{LANC.kapcsolok.meres}</span>
            <code aria-hidden="true" data-be={LANC.kapcsolok.be} data-ki={LANC.kapcsolok.ki} />
          </button>
        </div>
        <button type="button" data-ront="">
          {LANC.jegyzet.ront}
        </button>
        <p className="sor-itelet" role="status">
          {LANC.jegyzet.jo}
        </p>
        <a className="hiv sor-lanc" href={hova.href} {...(hova.hu ? { hrefLang: 'hu' as const } : {})}>
          {LANC.jegyzet.link}
        </a>
      </div>
    </div>
  )
}

/** Under the first screen: the two finished works, each with its picture, what the task was (the approved sentence of the part pages) and the way to the whole story. */
function Munkaim() {
  const C = MUNKAIM_OLDAL.cimkek
  const hova = { 'lelek-es-nyelv': 'weboldal', rollin: 'mernoki' } as const
  return (
    <section className="fm" aria-labelledby="fm-cim">
      <h2 id="fm-cim">{RESZEK.mernoki.munkakCim}</h2>
      {MUNKAK.map((m) => (
        <article key={m.id} className={`fm-munka fm-${hova[m.id]}`}>
          <figure>
            <img src={`${m.kep.alap}.webp`} width={m.kep.szelesseg} height={m.kep.magassag} alt={m.kep.alt} loading="lazy" decoding="async" />
            {m.id === 'lelek-es-nyelv' && <img className="fm-telefon" src="/work/lelek-es-nyelv-telefon.webp" width={780} height={928} alt={RESZEK.weboldal.telefonAlt} loading="lazy" decoding="async" />}
            {m.id === 'rollin' && <figcaption>{ROLLIN_KEP.alairas}</figcaption>}
          </figure>
          <div>
            <p className="fm-fajta">
              {m.fajta}
              {m.id === 'rollin' && `, ${m.sorok[0]!.charAt(0).toLowerCase()}${m.sorok[0]!.slice(1)}`}
            </p>
            <h3>{m.nev}</h3>
            <p className="fm-cimke">{C.feladat}</p>
            <p>{m.feladat}</p>
            <p className="fm-ut">
              <a className="hiv" href={cel(hova[m.id]).href} {...(cel(hova[m.id]).hu ? { hrefLang: 'hu' as const } : {})}>
                {ajto(hova[m.id]).resz}
              </a>
              <a className="hiv" href={m.elo.href} rel="noopener">
                {m.elo.felirat}
              </a>
            </p>
          </div>
        </article>
      ))}
    </section>
  )
}

export function Asztal({ lap }: { lap: string }) {
  const K = ASZTAL.kicker
  return (
    <div className="muhely" id="top" data-hatter="fooldal">
      <MuhelyFejlec lap={lap} />
      <main id="tartalom" tabIndex={-1}>
        <section className="szinpad sor-lap" aria-labelledby="nyito-cim">
          <div className="hos">
            {/* The name leads to who the visitor talks to (the contact page's "Kivel beszél", #benjamin in both languages). */}
            <p className="hos-elo">
              <a className="hiv" href={cel('kapcsolat', `#${RESZEK.kapcsolat.rolamHorgony}`).href} {...(cel('kapcsolat').hu ? { hrefLang: 'hu' as const } : {})}>
                <b>{K.nev}</b>
              </a>
              , {K.foglalkozas}
            </p>
            <h1 id="nyito-cim">
              {ASZTAL.h1.map((sor) => (
                <span key={sor}>{sor}</span>
              ))}
            </h1>
            <p className="hos-lead">{ASZTAL.lead}</p>
          </div>
          <Ajtok />
          <Sor />
        </section>
        <Munkaim />
      </main>
      <MuhelyLablec lap={LAPOK.fooldal} mozgas />
    </div>
  )
}

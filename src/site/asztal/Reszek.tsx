import type { ReactNode } from 'react'
import { VALLALKOZO, levelCim } from '@/content/alapadatok'
import { ASZF_ELSO_RESZ, CSOMAGOK_KAPCSOLAT, CSOMAGOK_LAB, CSOMAGOK_OLDAL, TOVABBI_SZOLGALTATASOK, szolgaltatasLevel, type Blokk, type Szolgaltatas } from '@/content/csomagok'
import { GEPRENDELET } from '@/content/jogszabalyok'
import { isKerdes } from '@/content/kerdes'
import { GARANCIA_MONDAT } from '@/content/kozos'
import { EVEK, MUNKAIM_OLDAL, ROLLIN_KEP } from '@/content/munkaim'
import { MUNKAK, SAJAT_HONLAP, TENYEK, type Munka } from '@/content/munkak'
import { RESZEK } from '@/content/reszek'
import { BEMUTATKOZO } from '@/content/szegmensek/bemutatkozo'
import { GEPKONYV } from '@/content/szegmensek/gepkonyv'
import { LAPSZABASZAT } from '@/content/szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from '@/content/szegmensek/termekleiras'
import type { Szegmens } from '@/content/szegmensek/tipus'
import type { AjtoId } from '@/content/asztal'
import { utvonal } from '../utvonal'
import { AFA, ErtekJel, arakkal, craOldalVan, huf, mailto, useEpites } from '../util'
import { KEPERNYO, MuhelyFejlec, MuhelyLablec } from './Asztal'
import { asztalRajz } from './rajz'

// The three part pages (/weboldal/, /mernoki/, /egyedi/) and the contact page (/kapcsolat/) of the new site (concept "B · Műhelyasztal", DESIGN.md): the header, a way back to the workbench,
// the part's sentence beside the close-up of its object on the board, then the offers as sheets. The words are the approved ones from where they live; only the page sentences are new
// (src/content/reszek.ts, drafts). Everything is static HTML; the page script only adds the analytics.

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

/** The way back and the part's sentence beside the close-up of its object. */
function ReszHos({ resz, kicker, h1, lead, rajzAlt }: { resz: AjtoId; kicker: string; h1: string; lead: string; rajzAlt: string }) {
  return (
    <section className="rh" aria-labelledby="h1">
      <div className="rh-szoveg">
        <a className="vissza" href={utvonal('fooldal')}>
          <span aria-hidden="true">←</span> {RESZEK.vissza}
        </a>
        <p className="rh-kicker">{kicker}</p>
        <h1 id="h1">{h1}</h1>
        <p className="rh-lead">{lead}</p>
      </div>
      <div className="rh-rajz" dangerouslySetInnerHTML={{ __html: asztalRajz({ kep: KEPERNYO, cim: rajzAlt, kozeli: resz }) }} />
    </section>
  )
}

/** The price line: the amount from pricing.ts, its suffix and the VAT mark. */
function Ar({ szoveg }: { szoveg: string | undefined }) {
  if (szoveg === undefined) return <p className="aj-ar">{CSOMAGOK_OLDAL.egyediAjanlat}</p>
  return (
    <p className="aj-ar">
      <b>{arakkal(szoveg)}</b> <span className="aj-afa">{AFA}</span>
    </p>
  )
}

/**
 * An entry package as one sheet: who it is for, its name and price, the request button and the first-part promise on the left; what it contains, what it does not, what it needs and when it is
 * ready on the right. `arasLepcsok`: whether the priced steps after the package (hosting) stand here too; on the web page hosting has a sheet of its own.
 */
function Csomag({ adat, arasLepcsok }: { adat: Szegmens; arasLepcsok: boolean }) {
  const { demok } = useEpites()
  const { belepo, hos, lepcsok, demo } = adat
  const ar = belepo.ar
  if (!ar || isKerdes(ar)) throw new Error(`part pages: the entry price of ${adat.id} must come from pricing.ts`)
  const T = CSOMAGOK_OLDAL.tenyek
  // The sheet's one text link: the demo (a local one only when its folder is in this build), or the package's second link.
  const link =
    demo && (demo.mappa === undefined || demok.includes(demo.mappa))
      ? { felirat: demo.mappa ? RESZEK.ajanlat.kiprobal : (hos.masodlagos?.felirat ?? demo.cim), href: demo.href, nev: demo.cim, demo: true }
      : hos.masodlagos
        ? { felirat: hos.masodlagos.felirat, href: hos.masodlagos.href, nev: undefined, demo: false }
        : null
  const utana = lepcsok.filter((l) => arasLepcsok || l.ar === undefined)
  return (
    <article className="aj" id={adat.id} aria-labelledby={`${adat.id}-cim`}>
      <div className="aj-bal">
        <p className="aj-kinek">{hos.kinek}</p>
        <h3 id={`${adat.id}-cim`}>{belepo.nev}</h3>
        <p className="aj-ar">
          <b>{huf(ar.osszeg)}</b>
          {ar.utotag} <span className="aj-afa">{AFA}</span>
        </p>
        <p className="aj-gombok">
          <a className="gomb" href={mailto(adat.kapcsolat.level)} data-esemeny="fo-gomb">
            {hos.gomb.felirat}
          </a>
          {link && (
            <a
              className="aj-link"
              href={link.href}
              {...(link.demo ? { 'data-esemeny': 'demo' } : {})}
              {...(kulso(link.href) ? { rel: 'noopener' } : {})}
              {...(link.nev && link.nev !== link.felirat ? { 'aria-label': `${link.felirat} – ${link.nev}` } : {})}
            >
              {link.felirat} <span aria-hidden="true">→</span>
            </a>
          )}
        </p>
        <p className="aj-garancia">
          {GARANCIA_MONDAT} <a href={ASZF_ELSO_RESZ}>{hos.garancia}</a>
        </p>
      </div>
      <div className="aj-jobb">
        <p className="aj-hos">{hos.cim}</p>
        <p>{belepo.leiras}</p>
        <dl className="aj-tenyek">
          <div>
            <dt>{T.tartalmaz}</dt>
            <dd>
              <Lista elemek={belepo.tartalmaz} />
            </dd>
          </div>
          <div>
            <dt>{T.nemTartalmaz}</dt>
            <dd>
              <Lista elemek={belepo.nemTartalmaz} />
            </dd>
          </div>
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

function Blokkok({ blokkok }: { blokkok: Blokk[] }) {
  return (
    <>
      {blokkok.map((b, i) => {
        switch (b.tipus) {
          case 'p':
            return <p key={i}>{b.szoveg}</p>
          case 'dij':
            return (
              <p className="aj-dij" key={i}>
                {b.szoveg}
              </p>
            )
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
function SzolgaltatasLap({ s, demo }: { s: Szolgaltatas; demo?: { href: string; nev: string } }) {
  return (
    <article className="aj" id={s.id} aria-labelledby={`${s.id}-cim`}>
      <div className="aj-bal">
        <h3 id={`${s.id}-cim`}>{s.cim}</h3>
        <Ar szoveg={s.ar} />
        <p className="aj-gombok">
          <a className="gomb" href={mailto(szolgaltatasLevel(s.cim))} data-esemeny="email" aria-label={`${s.gomb} – ${s.cim}`}>
            {s.gomb}
          </a>
          {demo && (
            <a className="aj-link" href={demo.href} data-esemeny="demo" aria-label={`${RESZEK.ajanlat.kiprobal} – ${demo.nev}`}>
              {RESZEK.ajanlat.kiprobal} <span aria-hidden="true">→</span>
            </a>
          )}
        </p>
      </div>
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
function useDemo(id: 'kezikonyv' | 'lapszabaszat' | 'adatgyujto'): { href: string; nev: string } | undefined {
  const { demok } = useEpites()
  const t = TENYEK.find((x) => x.id === id)
  return t && demok.includes(id) ? { href: t.href, nev: t.nev } : undefined
}

/** The terms' foot under the offers (CSOMAGOK_LAB): the price-final paragraph and the payment paragraph with its one link to the terms. */
function Feltetelek() {
  const [elo, utan] = CSOMAGOK_LAB.fizetes.split('{aszf}') as [string, string]
  return (
    <div className="feltetelek">
      <p>{CSOMAGOK_LAB.dij}</p>
      <p>
        {arakkal(elo)}
        <a href={ASZF_ELSO_RESZ}>{CSOMAGOK_LAB.aszf}</a>
        {utan}
      </p>
    </div>
  )
}

/** One finished work: the picture, what it was, what I did, what the client got, the technology, the live link. */
function MunkaLap({ m, alairas }: { m: Munka; alairas?: string }) {
  const C = MUNKAIM_OLDAL.cimkek
  return (
    <article className="munka" aria-labelledby={`munka-${m.id}`}>
      <figure className="munka-kep">
        <img src={`${m.kep.alap}.webp`} width={m.kep.szelesseg} height={m.kep.magassag} alt={m.kep.alt} loading="lazy" decoding="async" />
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
          <a className="aj-link" href={m.elo.href} rel="noopener">
            {m.elo.felirat} <span aria-hidden="true">→</span>
          </a>
        </p>
      </div>
    </article>
  )
}

const munka = (id: string): Munka => {
  const m = MUNKAK.find((x) => x.id === id)
  if (!m) throw new Error(`part pages: no work "${id}" in src/content/munkak.ts`)
  return m
}

/** The page frame shared by the four pages: the header with this page marked, the content, the footer. */
function ReszOldal({ resz, lap, children }: { resz: AjtoId | 'kapcsolat'; lap: string; children: ReactNode }) {
  return (
    <div className={`muhely resz resz-${resz}`} id="top">
      <MuhelyFejlec lap={lap} aktualis={resz} />
      <main id="tartalom" tabIndex={-1}>
        {children}
      </main>
      <MuhelyLablec />
    </div>
  )
}

export function Weboldal() {
  const R = RESZEK.weboldal
  return (
    <ReszOldal resz="weboldal" lap={utvonal('weboldal')}>
      <ReszHos resz="weboldal" kicker={R.kicker} h1={R.h1} lead={R.lead} rajzAlt={R.rajzAlt} />
      <section className="ajanlatok" aria-labelledby="ajanlatok-cim">
        <h2 id="ajanlatok-cim">{R.ajanlatokCim}</h2>
        <Csomag adat={BEMUTATKOZO} arasLepcsok={false} />
        <Csomag adat={TERMEKLEIRAS} arasLepcsok={false} />
        <SzolgaltatasLap s={szolgaltatas('egyedi')} />
        <SzolgaltatasLap s={szolgaltatas('uzemeltetes')} />
        <Feltetelek />
      </section>
      <section className="munkak" aria-labelledby="munkak-cim">
        <h2 id="munkak-cim">{R.munkakCim}</h2>
        <MunkaLap m={munka('lelek-es-nyelv')} />
        <article className="munka munka-sajat" aria-labelledby="munka-sajat">
          <div className="munka-szoveg">
            <h3 id="munka-sajat">{SAJAT_HONLAP.cim}</h3>
            <p>{SAJAT_HONLAP.szoveg}</p>
            <p className="munka-tech">
              {MUNKAIM_OLDAL.cimkek.technika} {SAJAT_HONLAP.technika}
            </p>
          </div>
        </article>
      </section>
    </ReszOldal>
  )
}

export function Mernoki() {
  const R = RESZEK.mernoki
  const { eles } = useEpites()
  const adatgyujto = useDemo('adatgyujto')
  return (
    <ReszOldal resz="mernoki" lap={utvonal('mernoki')}>
      <ReszHos resz="mernoki" kicker={R.kicker} h1={R.h1} lead={R.lead} rajzAlt={R.rajzAlt} />
      <section className="ajanlatok" aria-labelledby="ajanlatok-cim">
        <h2 id="ajanlatok-cim">{R.ajanlatokCim}</h2>
        <Csomag adat={GEPKONYV} arasLepcsok />
        <Csomag adat={LAPSZABASZAT} arasLepcsok />
        <SzolgaltatasLap s={szolgaltatas('rendelolap')} />
        <SzolgaltatasLap s={szolgaltatas('adatok')} {...(adatgyujto ? { demo: adatgyujto } : {})} />
        <SzolgaltatasLap s={szolgaltatas('automatizalas')} />
        {/* The Hungarian-only CRA pre-screening: only where this build has the page; marked data-csak-hu for the language check. */}
        {craOldalVan(eles) && (
          <article className="aj aj-cra" id="cra" aria-labelledby="cra-cim" data-csak-hu="">
            <div className="aj-bal">
              <h3 id="cra-cim">{R.craCim}</h3>
            </div>
            <div className="aj-jobb">
              <p>{R.craSzoveg}</p>
              <p>
                <a className="aj-link" href={utvonal('craElozures')}>
                  {R.craCim} <span aria-hidden="true">→</span>
                </a>
              </p>
            </div>
          </article>
        )}
        <Feltetelek />
      </section>
    </ReszOldal>
  )
}

export function Egyedi() {
  const R = RESZEK.egyedi
  return (
    <ReszOldal resz="egyedi" lap={utvonal('egyedi')}>
      <ReszHos resz="egyedi" kicker={R.kicker} h1={R.h1} lead={R.lead} rajzAlt={R.rajzAlt} />
      <section className="munkak" aria-labelledby="pelda-cim">
        <h2 id="pelda-cim">{R.peldaCim}</h2>
        <MunkaLap m={munka('rollin')} alairas={ROLLIN_KEP.alairas} />
      </section>
      <section className="ajanlatok" aria-labelledby="indul-cim">
        <h2 id="indul-cim">{R.ajanlatCim}</h2>
        <article className="aj" aria-labelledby="indul-cim">
          <div className="aj-bal">
            <p className="aj-ar">{CSOMAGOK_OLDAL.egyediAjanlat}</p>
            <p className="aj-gombok">
              <a className="gomb" href={mailto(szolgaltatasLevel(R.kicker))} data-esemeny="email">
                {szolgaltatas('egyedi').gomb}
              </a>
            </p>
          </div>
          <div className="aj-jobb">
            <p>{R.ajanlatSzoveg}</p>
            <p>{EVEK.zaro}</p>
          </div>
        </article>
      </section>
    </ReszOldal>
  )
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
        <p className="rh-kicker">{R.kicker}</p>
        <h1 id="h1">{R.h1}</h1>
        <div className="kapcs-racs">
          <div>
            <h2>{K.cim}</h2>
            <p className="rh-lead">
              {K.szoveg} {K.masodik}
            </p>
            <p className="kapcs-email">
              <span className="aj-cimke">{R.emailCim}</span>
              <a href={levelCim({ targy: K.targy })} data-esemeny="email">
                {VALLALKOZO.email}
              </a>
            </p>
            <p>
              <a className="aj-link" href={VALLALKOZO.linkedin} rel="noopener">
                {R.linkedin} <span aria-hidden="true">→</span>
              </a>
            </p>
            <p className="kapcs-egyedul">{EVEK.zaro}</p>
          </div>
          <div>
            <h2>{R.partnerekCim}</h2>
            <ul className="kapcs-partnerek" role="list">
              {R.partnerek.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </ReszOldal>
  )
}

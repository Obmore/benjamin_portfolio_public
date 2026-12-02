import { JEL } from '@/content/fooldal'
import { levelCim } from '@/content/alapadatok'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG, UJ_KEP, ertekMegjelenik, kartyaErtekek, type KartyaId } from '@/content/bemutatok'
import { teny, type MunkaId } from '@/content/munkak'
import { GEPKONYV } from '@/content/szegmensek/gepkonyv'
import { LAPSZABASZAT } from '@/content/szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from '@/content/szegmensek/termekleiras'
import { AFA, Kerdes, Kep, huf, useEpites } from '../util'
import { Nyil } from './Nyil'

const T = KARTYA_SZOVEG

/** The time of a card's package, as its segment page states it (null: not stated yet; a demo without a package has no entry). */
const SZEGMENS_IDO: Partial<Record<KartyaId, string | null>> = {
  'termekoldal-ellenorzo': TERMEKLEIRAS.belepo.ido,
  kezikonyv: GEPKONYV.belepo.ido,
  lapszabaszat: LAPSZABASZAT.belepo.ido,
}

/** What a card shows for one bemutató: the existing three come from the works' facts (name, address, picture) and the home page's wording; the new one carries its own (src/content/bemutatok.ts). */
function kartyaAdat(id: KartyaId) {
  const a = KARTYAK[id]
  if (id === 'termekoldal-ellenorzo') {
    return { nev: a.nev ?? '', mireJo: a.mireJo ?? '', href: `/demos/${id}/`, kep: UJ_KEP }
  }
  const t = teny(id as MunkaId)
  const mondat = JEL.munkak.tetelek.find((m) => m.id === id)?.mondat
  if (!t.kep || !mondat) throw new Error(`BemutatoKartyak: a(z) ${id} bemutatónak nincs képe vagy főoldali mondata`)
  return { nev: t.nev, mireJo: mondat, href: t.href, kep: t.kep }
}

/**
 * The demo cards (Látványpékség v1, brief item 2): what a demo is for, how long it takes, the price and the call to action. One card per demo that is in this build (a link never points at a
 * 404). The price is the entry package's own (src/content/belepok.ts, an amount of src/data/pricing.ts, AAM) and the time is its segment page's; a demo without a fixed package (Gépadatok egy
 * helyen) has no price and its "Ársáv" row links to that part of "Csomagok és árak"; a package without a stated time shows a placeholder in the preview and no row in the live build
 * (ELES_BUILD), see src/content/bemutatok.ts. The card is built from the tokens only, so a theme change repaints it.
 */
export function BemutatoKartyak() {
  const { eles, demok } = useEpites()
  const kartyak = KARTYA_SORREND.filter((id) => demok.includes(id))
  if (kartyak.length === 0) return null
  return (
    <section className="bk" id="bemutatok" aria-labelledby="bemutatok-cim">
      <div className="in">
        <h2 className="h2" id="bemutatok-cim">
          {T.cim}
        </h2>
        <p className="bk-bev">{T.bevezeto}</p>
        <ul className="bk-lista">
          {kartyak.map((id) => {
            const k = kartyaAdat(id)
            const a = KARTYAK[id]
            const { ido: idoErtek, ar: arErtek } = kartyaErtekek(id, SZEGMENS_IDO[id])
            const ido = ertekMegjelenik(idoErtek, eles)
            const ar = ertekMegjelenik(arErtek, eles)
            return (
              <li className="bk-k" id={`bemutato-${id}`} key={id}>
                <a className="bk-kep" href={k.href} tabIndex={-1} aria-hidden="true" data-esemeny="demo">
                  <Kep alap={k.kep.alap} szelesseg={k.kep.szelesseg} magassag={k.kep.magassag} alt="" meretek="(min-width: 1024px) 440px, (min-width: 727px) 50vw, calc(100vw - 60px)" />
                </a>
                <div className="bk-szov">
                  <p className="bk-fajta">
                    <span className="mb-fajta">{T.fajta}</span>
                    {a.uj ? <span className="mb-fajta bk-uj">{T.uj}</span> : null}
                  </p>
                  <h3 className="bk-h3">{k.nev}</h3>
                  <p className="bk-mondat">{k.mireJo}</p>
                  <ul className="bk-adat mono">
                    {ido.fajta === 'nincs' ? null : (
                      <li>
                        <span className="bk-cimke">{T.ido}</span>
                        {ido.fajta === 'helyorzo' ? <Kerdes szoveg={ido.kerdes} /> : <span>{ido.ertek}</span>}
                      </li>
                    )}
                    <li>
                      <span className="bk-cimke">{T.ar}</span>
                      {ar.fajta === 'ertek' ? (
                        <span>
                          {huf(ar.ertek.osszeg)}
                          {ar.ertek.utotag} <span className="bk-afa">{AFA}</span>
                        </span>
                      ) : ar.fajta === 'helyorzo' ? (
                        <Kerdes szoveg={ar.kerdes} />
                      ) : (
                        <a className="lnk tlnk" href={a.arHorgony ? `${T.arNelkul.href}#${a.arHorgony}` : T.arNelkul.href}>
                          {T.arNelkul.felirat}
                        </a>
                      )}
                    </li>
                  </ul>
                  <div className="bk-akciok">
                    <a className="mb-cta mb-cta-teli" href={levelCim({ targy: `${k.nev} – ${T.targy}` })} data-esemeny="email">
                      {T.gomb}
                      <Nyil kulso={false} />
                    </a>
                    <a className="lnk tlnk" href={k.href} data-esemeny="demo">
                      {T.proba}
                      <span className="sr">: {k.nev}</span>
                    </a>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

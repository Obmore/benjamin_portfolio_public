import { JEL } from '@/content/fooldal'
import { levelCim } from '@/content/alapadatok'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG, UJ_KEP, ertekMegjelenik, type KartyaId } from '@/content/bemutatok'
import { teny, type MunkaId } from '@/content/munkak'
import { AFA, Kerdes, Kep, huf, useEpites } from '../util'
import { Nyil } from './Nyil'

const T = KARTYA_SZOVEG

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
 * The demo cards (Látványpékség v1, brief item 2): what a demo is for, how long it takes, the "…-tól" price band and the call to action. One card per demo that is in this build (the same rule as the
 * work blocks: a link never points at a 404). The time and the price band are the owner's: in the preview a placeholder shows, in the live build (ELES_BUILD) a card has no price, its "Ársáv" row
 * links to "Csomagok és árak" and the time row is left out (src/content/bemutatok.ts). The card is built from the tokens only, so a theme change repaints it.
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
            const ido = ertekMegjelenik(a.ido, eles)
            const ar = ertekMegjelenik(a.ar, eles)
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
                        <a className="lnk tlnk" href={T.arNelkul.href}>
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

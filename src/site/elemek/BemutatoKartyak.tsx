import { levelCim } from '@/content/alapadatok'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG, ertekMegjelenik, kartyaErtekek } from '@/content/bemutatok'
import { SZEGMENS_IDO, kartyaAdat } from '@/content/bemutatok-kartya'
import { ALLOMAS_MUNKAK } from '@/content/munkak'
import { AFA, Kerdes, Kep, huf, useEpites } from '../util'
import { Nyil } from './Nyil'

const T = KARTYA_SZOVEG

/**
 * The demo cards (Látványpékség v1, brief item 2): what a demo is for, how long it takes, the price and the call to action. One card per demo that is in this build (a link never points at a
 * 404). The price is the entry package's own (src/content/belepok.ts, an amount of src/data/pricing.ts, AAM) and the time is its segment page's; a demo without a fixed package (Gépadatok egy
 * helyen) has no price and its "Ár" row links to that part of "Csomagok és árak"; a package without a stated time shows a placeholder in the preview and no row in the live build
 * (ELES_BUILD), see src/content/bemutatok.ts. The card is built from the tokens only, so a theme change repaints it.
 */
/**
 * `vilag`: the page has a live world behind it (/munkaim/, src/site/vilag-aloldal/): the section and each card are its stops (`data-al-megallo`: a card lights its demo's screen on the works
 * station, a card with no screen there and the section's head light none), and the card's kind, name and price are marked for the world's tag (`data-alv-*`).
 */
export function BemutatoKartyak({ vilag = false }: { vilag?: boolean }) {
  const { eles, demok } = useEpites()
  const kartyak = KARTYA_SORREND.filter((id) => demok.includes(id))
  if (kartyak.length === 0) return null
  return (
    <section className="bk" id="bemutatok" aria-labelledby="bemutatok-cim" {...(vilag ? { 'data-al-megallo': '-' } : {})}>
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
            const kepernyo = (ALLOMAS_MUNKAK as readonly string[]).indexOf(id)
            return (
              <li className="bk-k" id={`bemutato-${id}`} key={id} {...(vilag ? { 'data-al-megallo': kepernyo >= 0 ? String(kepernyo) : '-' } : {})}>
                <a className="bk-kep" href={k.href} tabIndex={-1} aria-hidden="true" data-esemeny="demo">
                  <Kep alap={k.kep.alap} szelesseg={k.kep.szelesseg} magassag={k.kep.magassag} alt="" meretek="(min-width: 1024px) 440px, (min-width: 727px) 50vw, calc(100vw - 60px)" />
                </a>
                <div className="bk-szov">
                  <p className="bk-fajta">
                    <span className="mb-fajta" data-alv-fajta="">
                      {T.fajta}
                    </span>
                    {a.uj ? <span className="mb-fajta bk-uj">{T.uj}</span> : null}
                  </p>
                  <h3 className="bk-h3" data-alv-nev="">
                    {k.nev}
                  </h3>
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
                        <span data-alv-ar="">
                          <span data-porog="">{huf(ar.ertek.osszeg)}</span>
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

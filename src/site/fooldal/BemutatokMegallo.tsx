import { levelCim } from '@/content/alapadatok'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG, ertekMegjelenik, kartyaErtekek } from '@/content/bemutatok'
import { SZEGMENS_IDO, kartyaAdat } from '@/content/bemutatok-kartya'
import { KALAND } from '@/content/kaland'
import { AFA, Kerdes, huf, useEpites } from '../util'
import { nyelvhatar } from '../utvonal'

const T = KARTYA_SZOVEG
const G = KALAND.gepadat

/**
 * The world's Bemutatók stop (Látványpékség v1, owner decision 2026-12-03: it replaces the Gépadat stop; the first scene's ribbon of the demo machine's real trace stays behind it). One card per demo that is in
 * this build, the same data and words as the cards of /munkaim/ (src/content/bemutatok.ts, bemutatok-kartya.ts), without their pictures (the world is the picture here): what the demo is for, the entry package's price and time, one button that writes the
 * mail, one link that opens the demo. The ribbon's own words (what it is, and that its data are simulated) stand under the cards. The box is the stop's label (src/site/vilag-fooldal/cimkek-lap.ts);
 * `data-cimke-szeles` asks the layer for the wide column the cards need in the narrow band layout; `data-cimke-dokk` is the desktop world's docked column (concept B, owner pick 2026-12-07, "Szalag"): there the
 * cards are the rows of an accordion (src/site/vilag-fooldal/harmonika-lap.ts), the heading the button, the lead a world-only variant without the word "kártya". The new mark of a demo is `data-uj` on its heading (the column draws it beside the name).
 * One row is open in the markup (the demo whose trace the ribbon draws, Gépadatok egy helyen, else the first of the build), and that row is the first of this section, so the first look shows it. The others carry `data-zarva` and keep the cards' own order after it. /munkaim/ keeps `KARTYA_SORREND`. The plain page, the poster and a phone show this without the world's script. A shut row keeps its name and the "Kipróbálom" link; the sentence, the time, the price and the mail button stay in the row for when it opens. The package sentence stays in the Partnerek section.
 */
export function BemutatokMegallo() {
  const { eles, demok } = useEpites()
  const kartyak = KARTYA_SORREND.filter((id) => demok.includes(id))
  const nyitott = kartyak.includes('adatgyujto') ? 'adatgyujto' : kartyak[0]
  const sorrend = nyitott ? [nyitott, ...kartyak.filter((id) => id !== nyitott)] : kartyak
  return (
    <section className="vf-megallo" id="vilag-bemutatok" data-vilag-megallo="bemutatok" data-vilag-cim={T.megallo} aria-labelledby="h-vilag-bemutatok">
      <div className="vf-panel vf-cimke vf-bemutatok" data-cimke-szeles="" data-cimke-dokk="">
        <h2 id="h-vilag-bemutatok">{T.cim}</h2>
        <p>
          <span className="vf-bev-lap">{T.bevezeto}</span>
          <span className="vf-bev-vilag" data-vilag-csak="" hidden>
            {T.bevezetoVilag}
          </span>
        </p>
        <ul className="vf-kartyak">
          {sorrend.map((id) => {
            const k = kartyaAdat(id)
            const a = KARTYAK[id]
            const { ido: idoErtek, ar: arErtek } = kartyaErtekek(id, SZEGMENS_IDO[id])
            const ido = ertekMegjelenik(idoErtek, eles)
            const ar = ertekMegjelenik(arErtek, eles)
            return (
              <li className="vf-kartya" key={id} id={`vilag-bemutato-${id}`}>
                <div className="vf-kartya-szov" data-zarva={id === nyitott ? undefined : ''}>
                  <p className="vf-fajta">
                    <span>{T.fajta}</span>
                    {a.uj ? <span className="vf-uj">{T.uj}</span> : null}
                  </p>
                  <h3 data-uj={a.uj ? T.uj : undefined}>{k.nev}</h3>
                  <p>{k.mireJo}</p>
                  <ul className="vf-adat">
                    {ido.fajta === 'nincs' ? null : (
                      <li>
                        <span className="vf-cimke-szo">{T.ido}</span>
                        {ido.fajta === 'helyorzo' ? <Kerdes szoveg={ido.kerdes} /> : <span>{ido.ertek}</span>}
                      </li>
                    )}
                    <li>
                      <span className="vf-cimke-szo">{T.ar}</span>
                      {ar.fajta === 'ertek' ? (
                        <span>
                          <span data-porog="">{huf(ar.ertek.osszeg)}</span>
                          {ar.ertek.utotag} <span className="vf-afa">{AFA}</span>
                        </span>
                      ) : ar.fajta === 'helyorzo' ? (
                        <Kerdes szoveg={ar.kerdes} />
                      ) : (
                        <a className="lnk tlnk" href={a.arHorgony ? `${T.arNelkul.href}#${a.arHorgony}` : T.arNelkul.href} {...nyelvhatar(a.arHorgony ? `${T.arNelkul.href}#${a.arHorgony}` : T.arNelkul.href)}>
                          {T.arNelkul.felirat}
                        </a>
                      )}
                    </li>
                  </ul>
                  <div className="vf-kartya-akciok">
                    <a className="vf-cta" href={levelCim({ targy: `${k.nev} – ${T.targy}` })} data-esemeny="email">
                      {T.gomb}
                      <span className="vf-cta-nyil" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
                          <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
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
        {/* the ribbon behind the cards is the demo machine's real trace (the Gépadatok egy helyen demo's data): what it is (only beside the ribbon: world only), and that its data are simulated (everywhere) */}
        <p className="vf-jegyzet">
          <span data-vilag-csak="" hidden>
            {G.mondat}
          </span>{' '}
          <span>{G.szimulalt}</span>
        </p>
      </div>
    </section>
  )
}

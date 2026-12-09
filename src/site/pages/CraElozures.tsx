import type { ReactNode } from 'react'
import { VALLALKOZO } from '@/content/alapadatok'
import { CRA_OLDAL } from '@/content/cra-elozures'
import { PorSav } from '../aloldal/Vilagkep'
import { JelFejlec } from '../fooldal/Fejlec'
import { JelLablec } from '../fooldal/Lablec'
import { utvonal } from '../utvonal'
import { AFA, ErtekJel, arakkal } from '../util'

// The CRA pre-screening page (/cra-elozures/), Hungarian only, on the shared layer like the legal pages: the page header with the world's still, prose at 640 px (src/site/jogi.css),
// the shared footer. The text is src/content/cra-elozures.ts; the price comes from src/data/pricing.ts (arakkal), the one contact address from VALLALKOZO. No form, no phone, no script of its own
// beyond the theme key and the analytics (src/site/cra-elozures.ts). The page is built only where its gate allows (oldalElo in src/content/oldalak.ts).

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

export function CraElozures() {
  const O = CRA_OLDAL
  const M = O.minta
  return (
    <div className="page al" id="top">
      <JelFejlec keret={{ oldal: 'aloldal', lap: utvonal('craElozures'), sajatKapcsolat: true }} />
      <main id="tartalom" className="tsec" tabIndex={-1}>
        <section className="ph" aria-labelledby="h1">
          <div className="in">
            <h1 className="ph-h1 cra-h1" id="h1">
              {O.cim}
            </h1>
            <PorSav />
          </div>
        </section>
        <section className="pr">
          <div className="in">
            <article className="pr-szoveg">
              <p className="cra-bev">
                <Egysoros szoveg={O.bevezeto} vedett={O.egysoros} />
              </p>

              <h2 id="kinek">{O.kinek.cim}</h2>
              <p>{O.kinek.szoveg}</p>

              <h2 id="mit-kap">{O.kap.cim}</h2>
              <p>{O.kap.szoveg}</p>

              <h2 id="mit-nem">{O.nem.cim}</h2>
              <p>{O.nem.szoveg}</p>

              <h2 id="folyamat">{O.folyamat.cim}</h2>
              <ol>
                {O.folyamat.lepesek.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>

              <h2 id="ido-es-ar">{O.idoAr.cim}</h2>
              <p>{O.idoAr.ido}</p>
              <p>
                {O.idoAr.arElo} <strong className="cra-ar">{arakkal(O.idoAr.ar)}</strong> {O.idoAr.arUtan} {AFA}. {O.idoAr.feltetel}
              </p>

              <h2 id="minta">{M.cim}</h2>
              <p>{M.szoveg}</p>
              <div className="cra-minta">
                <p className="cra-jelzes">{M.jelzes}</p>
                <p className="cra-minta-bev">{M.bevezeto}</p>
                <table className="cra-tabla" role="table">
                  <caption>{M.tablaCim}</caption>
                  <colgroup>
                    <col className="cra-c1" />
                    <col />
                    <col />
                  </colgroup>
                  <thead className="cra-fej" role="rowgroup">
                    <tr role="row">
                      <th scope="col" role="columnheader">
                        {M.fejlec.terulet}
                      </th>
                      <th scope="col" role="columnheader">
                        {M.fejlec.megfigyeles}
                      </th>
                      <th scope="col" role="columnheader">
                        {M.fejlec.teendo}
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {M.sorok.map((s) => (
                      <tr key={s.terulet} role="row">
                        <th scope="row" role="rowheader">
                          {s.terulet}
                        </th>
                        <td role="cell" data-cimke={M.fejlec.megfigyeles}>
                          {s.megfigyeles}
                        </td>
                        <td role="cell" data-cimke={M.fejlec.teendo}>
                          {s.teendo}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h2 id="kapcsolat">{O.kapcsolat.cim}</h2>
              <p>
                <a className="nb" href={`mailto:${VALLALKOZO.email}`} data-esemeny="email">
                  {VALLALKOZO.email}
                </a>
              </p>
              <p>
                {O.kapcsolat.frissitesElo} <ErtekJel ertek={O.kapcsolat.frissites} />
              </p>
            </article>
          </div>
        </section>
      </main>
      <JelLablec aloldal aktualis="cra" />
    </div>
  )
}

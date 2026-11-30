import { JEL } from '@/content/fooldal'
import { KALAND } from '@/content/kaland'
import { PALYAZAT_BE } from '@/content/kapcsolok'
import { PALYAZAT } from '@/content/palyazat'
import { GEPADAT_SOROK } from '@/content/panelek'

function FejezetLink({ link, nev }: { link: { href: string; felirat: string; kulso?: boolean }; nev?: string }) {
  return (
    <p className="vf-link">
      <a className="lnk tlnk" href={link.href} {...(link.kulso ? { target: '_blank', rel: 'noopener' } : {})} {...(nev ? { 'aria-label': nev } : {})}>
        {link.felirat}
      </a>
    </p>
  )
}

/**
 * The four world chapter panels on the home page (three in a build without the Pályázat chapter, src/content/kapcsolok.ts; stage 3, docs/vilag-panelek.md §4): the accessible copy of what the scene shows, as real HTML.
 * Every string comes from src/content/ (src/content/panelek.ts lists the unapproved ones). Hidden in plain mode, shown in world mode; the layout rules
 * that place them are in the page's own stylesheet (fooldal/vilag-elrendezes.css), so the world layout is there from the first paint.
 */
export function VilagMegallok() {
  const { gepadat: G, honlap: H, evek: E } = KALAND
  return (
    <div className="vf-megallok" data-vilag-csak="" hidden>
      <section className="vf-megallo" id="vilag-gepadat" data-vilag-megallo="gepadat" data-vilag-cim={G.cim} aria-labelledby="h-vilag-gepadat">
        <div className="vf-panel">
          <h2 id="h-vilag-gepadat">{G.cim}</h2>
          <p>{G.mondat}</p>
          {/* the range sentence ends with the simulated-data notice, so the notice is said once */}
          <p className="vf-jegyzet">{G.ikerOsszegzes}</p>
          <details className="vf-reszlet">
            <summary>{G.ikerCim}</summary>
            <ul className="vf-lista mono">
              {GEPADAT_SOROK.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </details>
          <FejezetLink link={G.link} />
        </div>
      </section>
      <section className="vf-megallo" id="vilag-honlap" data-vilag-megallo="honlap" data-vilag-cim={H.cim} aria-labelledby="h-vilag-honlap">
        <div className="vf-panel">
          <h2 id="h-vilag-honlap">{H.cim}</h2>
          <p>{H.mondat}</p>
          <p className="vf-jegyzet">{H.minta}</p>
          <p className="vf-jegyzet">{H.meretek}</p>
          <FejezetLink link={H.link} />
        </div>
      </section>
      <section className="vf-megallo" id="vilag-evek" data-vilag-megallo="evek" data-vilag-cim={E.cim} aria-labelledby="h-vilag-evek">
        <div className="vf-panel">
          <h2 id="h-vilag-evek">{E.cim}</h2>
          <p>{E.mondat}</p>
          <details className="vf-reszlet">
            <summary>{E.tablazat.felirat}</summary>
            <table className="vf-evek">
              <caption className="sr">{E.tablazat.felirat}</caption>
              <thead>
                <tr>
                  <th scope="col">{E.tablazat.ev}</th>
                  <th scope="col">{E.tablazat.terulet}</th>
                </tr>
              </thead>
              <tbody>
                {E.sorok.map((sor, i) => (
                  <tr key={i}>
                    <td className="mono">{sor.ev}</td>
                    <td>{sor.terulet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <p className="vf-jegyzet">{E.zaro}</p>
          <FejezetLink link={JEL.munkak.mind} />
        </div>
      </section>
      {PALYAZAT_BE && (
        <section className="vf-megallo" id="vilag-palyazat" data-vilag-megallo="palyazat" data-vilag-cim={PALYAZAT.cim} aria-labelledby="h-vilag-palyazat">
          <div className="vf-panel">
            <h2 id="h-vilag-palyazat">{PALYAZAT.cim}</h2>
            <p>{PALYAZAT.vallalas}</p>
            <h3 className="vf-alcim">{PALYAZAT.ikerCim}</h3>
            <ol className="vf-lista">
              {PALYAZAT.lapok.map((l) => (
                <li key={l.cim}>
                  <b>{l.cim}</b>: <span>{l.mondat}</span>
                </li>
              ))}
            </ol>
            <p className="vf-jegyzet">{PALYAZAT.hatar}</p>
            <FejezetLink link={PALYAZAT.level} nev={PALYAZAT.level.nev} />
          </div>
        </section>
      )}
    </div>
  )
}

import { KALAND } from '@/content/kaland'

function FejezetLink({ link }: { link: { href: string; felirat: string; kulso?: boolean } }) {
  return (
    <a className="lnk tlnk" href={link.href} {...(link.kulso ? { target: '_blank', rel: 'noopener' } : {})}>
      {link.felirat}
    </a>
  )
}

/** The four world chapter panels on the home page: hidden in plain mode, unhidden when the 3D world runs as the page's backdrop. */
export function VilagMegallok() {
  const { gepadat: G, honlap: H, evek: E, palyazat: P } = KALAND
  return (
    <div className="vf-megallok" data-vilag-csak="" hidden>
      <section className="vf-megallo" id="vilag-gepadat" data-vilag-megallo="gepadat" data-vilag-cim={G.cim} aria-labelledby="h-vilag-gepadat">
        <div className="vf-panel">
          <h2 id="h-vilag-gepadat">{G.cim}</h2>
          <p>{G.mondat}</p>
          <p className="vf-jegyzet">{G.szimulalt}</p>
          <p>
            <FejezetLink link={G.link} />
          </p>
        </div>
      </section>
      <section className="vf-megallo" id="vilag-honlap" data-vilag-megallo="honlap" data-vilag-cim={H.cim} aria-labelledby="h-vilag-honlap">
        <div className="vf-panel">
          <h2 id="h-vilag-honlap">{H.cim}</h2>
          <p>{H.mondat}</p>
          <p className="vf-jegyzet">{H.minta}</p>
          <p>
            <FejezetLink link={H.link} />
          </p>
        </div>
      </section>
      <section className="vf-megallo" id="vilag-evek" data-vilag-megallo="evek" data-vilag-cim={E.cim} aria-labelledby="h-vilag-evek">
        <div className="vf-panel">
          <h2 id="h-vilag-evek">{E.cim}</h2>
          <p>{E.mondat}</p>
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
                  <td>{sor.ev}</td>
                  <td>{sor.terulet}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{E.zaro}</p>
        </div>
      </section>
      <section className="vf-megallo" id="vilag-palyazat" data-vilag-megallo="palyazat" data-vilag-cim={P.cim} aria-labelledby="h-vilag-palyazat">
        <div className="vf-panel">
          <h2 id="h-vilag-palyazat">{P.cim}</h2>
          <p>{P.vallalas}</p>
          <ul>
            {P.lapok.map((l) => (
              <li key={l.cim}>
                <b>{l.cim}</b>: {l.mondat}
              </li>
            ))}
          </ul>
          <p className="vf-jegyzet">{P.hatar}</p>
          <p>
            <a className="lnk tlnk" href={P.level.href} aria-label={P.level.nev}>
              {P.level.felirat}
            </a>
          </p>
        </div>
      </section>
    </div>
  )
}

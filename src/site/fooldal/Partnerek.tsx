import { JEL } from '@/content/fooldal'
import { nyelvhatar } from '../utvonal'

/**
 * Partners (a bus with four stations) and the line to the packages page: a section of the plain home page only. The world has no stop for it any more (Látványpékség v1, owner decision 2026-12-03);
 * its line to the packages moved into the Bemutatók stop (src/site/fooldal/BemutatokMegallo.tsx). Hidden in world mode (fooldal/vilag-elrendezes.css).
 */
export function Partnerek() {
  const P = JEL.partnerek
  return (
    <section className="tsec sec-partners" id="partnerek" aria-labelledby="h-partnerek">
      <div className="in">
        <h2 className="h2" id="h-partnerek">
          {P.cim}
        </h2>
        <div className="bus full">
          <ul className="slots">
            {P.nevek.map((nev) => (
              <li key={nev}>
                <span className="slot">{nev}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="offers full">
          <p className="offtxt">
            {P.ajanlat}
            <a className="lnk tlnk" href={P.link.href} {...nyelvhatar(P.link.href)}>
              {P.link.felirat}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

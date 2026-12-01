import { JEL } from '@/content/fooldal'
import { KALAND } from '@/content/kaland'

/**
 * Partners (a bus with four stations) and the line to the packages page. In world mode the box is the Partnerek stop's label (src/site/vilag-fooldal/cimkek-lap.ts): the stop has no object
 * of its own, so the label stands in its room and the world keeps the rest of the screen; the class does nothing on the plain page.
 */
export function Partnerek() {
  const P = JEL.partnerek
  return (
    <section className="tsec sec-partners" id="partnerek" aria-labelledby="h-partnerek" data-vilag-megallo="partnerek" data-vilag-cim={KALAND.fooldal.megallok.partnerek}>
      <div className="in vf-cimke">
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
            <a className="lnk tlnk" href={P.link.href}>
              {P.link.felirat}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

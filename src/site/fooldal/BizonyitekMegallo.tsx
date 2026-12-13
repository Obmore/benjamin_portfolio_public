import { BIZONYITEK } from '@/content/hat-megallo'
import { KALAND } from '@/content/kaland'

const B = BIZONYITEK

/**
 * The world's Bizonyíték stop (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03): it stands where "Évek" stood, without the years, the employer and the CV (Benjámin's decisions of
 * 2026-11-04/05). Two areas of work; for each, the proof the visitor can open (a demo to try, a team work, a client work: each is a link) and what the area means for the customer; the closing
 * sentence is the "Évek" section's own. The picture behind the label is the works station's wall of screens, drawn from the works' own pictures (the wall is one stop, the five screens pass by as the
 * visitor goes on). The Gépadatok demo's data are simulated, and its row says so. Every sentence is approved text of the /munkaim/ page (J); the headings and the column words are Ú
 * (src/content/panelek.ts). The box is the stop's label (src/site/vilag-fooldal/cimkek-lap.ts); `data-cimke-dokk` asks the layer for a short column docked at the left under the control bar (concept B, owner pick 2026-12-07: the proofs
 * stand on the world's screens as markers, jelolok-lap.ts, so the label is no longer the wide card); the two areas are an accordion there, one open at a time (harmonika-lap.ts). In the docked label the proof list and the
 * word over it are not drawn (owner decision 2026-12-08: the works stand on the world's cards only; vilag-fooldal.css hides them visually, the rows stay in the page for the keyboard and the screen reader and a focused link
 * lights its marker). One area is open in the markup, the first, which the world's accordion already opens. The other carries `data-zarva`: its name and its work links stay on the page, and its two sentences wait.
 * The plain page, the poster and a phone show that without the world's script. The section's closing sentence waits with the shut area, so it does not read as that area's paragraph, and comes back when the area opens. The accordion (harmonika-lap.ts) opens the same area and toggles the same attribute. The order of the areas, and the card order of /munkaim/, do not change.
 */
export function BizonyitekMegallo() {
  return (
    <section className="vf-megallo" id="vilag-bizonyitek" data-vilag-megallo="bizonyitek" data-vilag-cim={B.megallo} aria-labelledby="h-vilag-bizonyitek">
      <div className="vf-panel vf-cimke vf-bizonyitek" data-cimke-dokk="">
        <h2 id="h-vilag-bizonyitek">{B.cim}</h2>
        <ul className="vf-teruletek">
          {B.teruletek.map((t, i) => (
            <li className="vf-terulet" key={t.id} data-zarva={i === 0 ? undefined : ''}>
              <h3 className="vf-terulet-cim">{t.cim}</h3>
              <p className="vf-jegyzet">{t.mit}</p>
              <p className="vf-cimke-szo vf-bizonyitekok-szo">{B.bizonyitekCimke}</p>
              <ul className="vf-bizonyitekok">
                {t.bizonyitekok.map((b) => (
                  <li key={b.id} data-munka={b.id}>
                    <span className="vf-fajta">
                      <span>{b.fajta}</span>
                    </span>
                    <a className="lnk tlnk" href={b.href} {...(b.kulso ? { target: '_blank', rel: 'noopener' } : { 'data-esemeny': 'demo' })}>
                      {b.nev}
                    </a>
                    {b.szimulalt ? <span className="vf-jegyzet">{KALAND.gepadat.szimulalt}</span> : null}
                  </li>
                ))}
              </ul>
              <p className="vf-cimke-szo">{B.jelentesCimke}</p>
              <p>{t.jelentes}</p>
            </li>
          ))}
        </ul>
        <p className="vf-zaro">{B.zaro}</p>
      </div>
    </section>
  )
}

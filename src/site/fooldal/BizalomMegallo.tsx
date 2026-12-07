import { BIZALOM, PORTRE } from '@/content/hat-megallo'

const Z = BIZALOM

/**
 * The world's Bizalom stop (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03): who it is for, who it is not for, and how a job goes, in five steps with their times. The picture behind the
 * label is the small scene of five nodes on a line, one node per step (src/vilag/bizalom.ts; it carries no data and no number). The portrait stands here only when a real file exists (`PORTRE`): there is
 * none yet, so the stop shows none and no placeholder. Telephone, CV and capacity do not appear (Benjámin's decisions). The sentences that exist in the approved copy are word for word; the headings,
 * the steps' times and the composed lines are Ú (src/content/panelek.ts). The box is the stop's label (src/site/vilag-fooldal/cimkek-lap.ts); `data-cimke-dokk` asks the layer for a short column docked at the
 * left under the control bar (concept B, owner pick 2026-12-07), where the three blocks marked `data-szakasz` are an accordion, one open at a time (harmonika-lap.ts) and each step stands on its node of the
 * world's line as a marker (`data-munka` is the node's id, jelolok-lap.ts). Without the world (the plain page, a touch screen) the markup is what it was: the two lists side by side, then the steps.
 */
export function BizalomMegallo() {
  return (
    <section className="vf-megallo" id="vilag-bizalom" data-vilag-megallo="bizalom" data-vilag-cim={Z.megallo} aria-labelledby="h-vilag-bizalom">
      <div className="vf-panel vf-cimke vf-bizalom" data-cimke-dokk="">
        <h2 id="h-vilag-bizalom">{Z.cim}</h2>
        {PORTRE ? <img className="vf-portre" src={PORTRE.fajl} width={PORTRE.szelesseg} height={PORTRE.magassag} alt={PORTRE.alt} loading="lazy" decoding="async" /> : null}
        <div className="vf-bizalom-listak">
          <div data-szakasz="">
            <p className="vf-cimke-szo">{Z.kinekValoCimke}</p>
            <ul className="vf-lista vf-lista-igen">
              {Z.kinekValo.map((k) => (
                <li key={k.kinek}>
                  <span className="vf-kinek">{k.kinek}</span> <span>{k.mit}</span>
                </li>
              ))}
            </ul>
          </div>
          <div data-szakasz="">
            <p className="vf-cimke-szo">{Z.kinekNemCimke}</p>
            <ul className="vf-lista vf-lista-nem">
              {Z.kinekNem.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="vf-folyamat" data-szakasz="">
          <p className="vf-cimke-szo">{Z.folyamatCimke}</p>
          <ol className="vf-lepesek">
            {Z.lepesek.map((l, i) => (
              <li key={l.cim} data-munka={`lepes-${i}`}>
                <span className="vf-cimke-szo">{l.mikor}</span>
                <strong>{l.cim}</strong>
                {l.szoveg ? <span>{l.szoveg}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

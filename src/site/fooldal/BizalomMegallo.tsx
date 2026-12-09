import { BIZALOM, PORTRE } from '@/content/hat-megallo'

const Z = BIZALOM

/**
 * The world's Menetrend stop (it was "Bizalom" until the owner's card pick of 2026-12-09, concept B "Menetrend kijárattal"; the ids and class names keep the old name): how a job goes, in five steps with
 * their times, and the exit after the last one; and who it is for and who it is not for. The picture behind the label is the small scene of five nodes on a line that forks after the last node (src/vilag/bizalom.ts;
 * it carries no data and no number). The portrait stands here only when a real file exists (`PORTRE`): there is none yet, so the stop shows none and no placeholder. Telephone, CV and capacity do not appear
 * (Benjámin's decisions). The sentences that exist in the approved copy are word for word; the heading, the steps' times and the composed lines, and the exit's two words, are Ú that the owner approved (src/content/panelek.ts keeps the status of each).
 * The box is the stop's label (src/site/vilag-fooldal/cimkek-lap.ts); `data-cimke-dokk` asks the layer for a short column docked at the left under the control bar, where the two lists marked `data-szakasz` are an
 * accordion, one open at a time (harmonika-lap.ts). The steps and the exit stand on the world's line as numbered markers with their tags always lit (`data-munka` is the part's id, jelolok-lap.ts), so
 * the docked column does not draw them (vilag-fooldal.css hides the block visually and leaves it in the page for the screen reader). In the page's flow (the plain page, a touch screen) the steps come first,
 * numbered down a thin line, then the exit's two ways, then the two lists.
 */
export function BizalomMegallo() {
  return (
    <section className="vf-megallo" id="vilag-bizalom" data-vilag-megallo="bizalom" data-vilag-cim={Z.megallo} aria-labelledby="h-vilag-bizalom">
      <div className="vf-panel vf-cimke vf-bizalom" data-cimke-dokk="">
        <h2 id="h-vilag-bizalom">{Z.cim}</h2>
        {PORTRE ? <img className="vf-portre" src={PORTRE.fajl} width={PORTRE.szelesseg} height={PORTRE.magassag} alt={PORTRE.alt} loading="lazy" decoding="async" /> : null}
        <div className="vf-folyamat">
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
          <ul className="vf-kijarat">
            <li data-munka="kijarat-0" data-vege="tovabb">
              <strong>{Z.kijarat.tovabb}</strong>
            </li>
            <li data-munka="kijarat-1" data-vege="megall">
              <strong>{Z.kijarat.megall}</strong>
              <span className="vf-jegyzet">{Z.kijarat.jegyzet}</span>
            </li>
          </ul>
        </div>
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
      </div>
    </section>
  )
}

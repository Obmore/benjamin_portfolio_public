import { levelCim } from '@/content/alapadatok'
import { ESET } from '@/content/hat-megallo'
import { KALAND } from '@/content/kaland'
import { MINTAK, blokkRacs, honlapRGBA, honlapSorrend } from '@/content/mintak'
import { AFA, ErtekJel, huf } from '../util'

const H = KALAND.honlap
const E = ESET

const HONLAP_RACS = blokkRacs(MINTAK.honlap.kep.szelesseg, MINTAK.honlap.kep.magassag, MINTAK.honlap.racs.oszlop)
/** The column and row pixel edges of the Honlap block grid, and the non-background block indices in the sample button's order. */
const HONLAP_X = [...Array.from({ length: HONLAP_RACS.oszlop }, (_, c) => HONLAP_RACS.blokk(0, c).x0), MINTAK.honlap.kep.szelesseg].join(' ')
const HONLAP_Y = [...Array.from({ length: HONLAP_RACS.sor }, (_, r) => HONLAP_RACS.blokk(r, 0).y0), MINTAK.honlap.kep.magassag].join(' ')
const HONLAP_SORREND = honlapSorrend(honlapRGBA(), MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor)
  .map((b) => b.sor * MINTAK.honlap.racs.oszlop + b.oszlop)
  .join(' ')

/**
 * The world's Eset stop (Látványpékség v1, owner decisions 2026-12-02 and 2026-12-03): one real client work, the Lélek & Nyelv site, as challenge, solution and result, with the package that looks
 * like it and the two buttons. The picture behind the label is the work's own screenshot drawn as a mosaic of block means (the Honlap scene of the first chapter). The stop's id stays `honlap`, like
 * the chapter's and the game's: the world's object has that id. The three sentences are the /munkaim/ page's own (J); the result has no number and no quotation (no sourced value). The sample game
 * (the blocks of the picture) stays under the case as a small control. The box is the stop's label (src/site/vilag-fooldal/cimkek-lap.ts).
 *
 * One row is open in the markup, the last one (the result): the mosaic is the finished site, so that sentence is the idea the picture carries. The challenge and the solution stay on the page, shut,
 * and open without a script. The package, the mail button and the live link stay with the open idea. Not exclusive: a visitor can open the other rows beside it.
 */
export function EsetMegallo() {
  const nyitott = E.sorok.length - 1
  return (
    <section className="vf-megallo" id="vilag-honlap" data-vilag-megallo="honlap" data-vilag-cim={E.megallo} aria-labelledby="h-vilag-honlap">
      <div className="vf-panel vf-cimke vf-eset" data-cimke-dokk="">
        <p className="vf-fajta">
          <span>{E.megallo}</span>
          <span>{E.fajta}</span>
        </p>
        <h2 id="h-vilag-honlap">{E.cim}</h2>
        <div className="vf-sorok">
          {E.sorok.map((r, i) => (
            <details key={r.cimke} className="vf-sor" open={i === nyitott ? true : undefined}>
              <summary className="vf-cimke-szo">{r.cimke}</summary>
              <p>{r.szoveg}</p>
            </details>
          ))}
        </div>
        <ul className="vf-adat">
          <li>
            <span className="vf-cimke-szo">{E.csomag.cimke}</span>
            <span className="vf-ertek">
              <span>{E.csomag.nev}</span>
              <span>
                <span data-porog="">{huf(E.csomag.ar.osszeg)}</span>
                {E.csomag.ar.utotag} <span className="vf-afa">{AFA}</span>
              </span>
            </span>
          </li>
          {E.csomag.ido === null ? null : (
            <li>
              <span className="vf-cimke-szo">{E.csomag.idoCimke}</span>
              <span>
                <ErtekJel ertek={E.csomag.ido} />
              </span>
            </li>
          )}
        </ul>
        <div className="vf-kartya-akciok">
          <a className="vf-cta" href={levelCim(E.level)} data-esemeny="email">
            {E.gomb}
            <span className="vf-cta-nyil" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
                <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </a>
          <a className="lnk tlnk" href={E.elo.href} target="_blank" rel="noopener">
            {E.elo.felirat}
          </a>
        </div>
        {/* The mosaic's sentences and the Honlap game control belong together: world only (hidden elsewhere, the page's other visitors have no picture to explain). In the world's docked column they are one
            section, shut at first, under the original picture's own name (harmonika-lap.ts); the sentences and the control inside are the same as before. */}
        <div className="vf-jatek-blokk" data-szakasz="" data-vilag-csak="" hidden>
          <p className="vf-cimke-szo">{KALAND.jatek.honlap.kep}</p>
          <p className="vf-jegyzet" data-vilag-csak="" hidden>
            {H.minta}
          </p>
          <p className="vf-jegyzet" data-vilag-csak="" hidden>
            {H.meretek}
          </p>
          {/* The Honlap game control: the sample button, the block readout, and the original picture with the block outline. */}
          <div className="vf-honlap" data-vilag-csak="" hidden data-jatek="honlap" data-x={HONLAP_X} data-y={HONLAP_Y} data-sorrend={HONLAP_SORREND}>
            <button type="button" className="lnk tlnk" id="vilag-honlap-minta">
              {KALAND.jatek.honlap.gomb}
            </button>
            <output htmlFor="vilag-honlap-minta" aria-live="polite" data-sablon={KALAND.jatek.honlap.sablon} />
            <details className="vf-reszlet">
              <summary>{KALAND.jatek.honlap.kep}</summary>
              <div className="vf-kep">
                <img
                  src={MINTAK.honlap.kep.utvonal}
                  width={MINTAK.honlap.kep.szelesseg}
                  height={MINTAK.honlap.kep.magassag}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span className="vf-kep-keret" aria-hidden="true" hidden />
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  )
}

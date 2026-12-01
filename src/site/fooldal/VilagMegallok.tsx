import { JEL } from '@/content/fooldal'
import { KALAND } from '@/content/kaland'
import { gepadatAdatok } from '@/content/gepadat-olvasat'
import { PALYAZAT_BE } from '@/content/kapcsolok'
import { PALYAZAT } from '@/content/palyazat'
import { GEPADAT_SOROK } from '@/content/panelek'
import { MINTAK, blokkRacs, honlapRGBA, honlapSorrend } from '@/content/mintak'
import { ALLOMAS_MUNKAK } from '@/content/munkak'

function FejezetLink({ link, nev }: { link: { href: string; felirat: string; kulso?: boolean }; nev?: string }) {
  return (
    <p className="vf-link">
      <a className="lnk tlnk" href={link.href} {...(link.kulso ? { target: '_blank', rel: 'noopener' } : {})} {...(nev ? { 'aria-label': nev } : {})}>
        {link.felirat}
      </a>
    </p>
  )
}

/** The value texts of the Évek range: index 0 is no row, index k is row k of the years table (the range's value is the index). */
const EVEK_SZOVEGEK: readonly string[] = [KALAND.jatek.evek.nincs, ...KALAND.evek.sorok.map((s) => KALAND.jatek.evek.sor(s.ev, s.terulet))]
const HONLAP_RACS = blokkRacs(MINTAK.honlap.kep.szelesseg, MINTAK.honlap.kep.magassag, MINTAK.honlap.racs.oszlop)
/** The column and row pixel edges of the Honlap block grid, and the non-background block indices in the sample button's order. */
const HONLAP_X = [...Array.from({ length: HONLAP_RACS.oszlop }, (_, c) => HONLAP_RACS.blokk(0, c).x0), MINTAK.honlap.kep.szelesseg].join(' ')
const HONLAP_Y = [...Array.from({ length: HONLAP_RACS.sor }, (_, r) => HONLAP_RACS.blokk(r, 0).y0), MINTAK.honlap.kep.magassag].join(' ')
const HONLAP_SORREND = honlapSorrend(honlapRGBA(), MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor)
  .map((b) => b.sor * MINTAK.honlap.racs.oszlop + b.oszlop)
  .join(' ')

/**
 * The four world chapter panels on the home page (three in a build without the Pályázat chapter, src/content/kapcsolok.ts; stage 3, docs/vilag-panelek.md §4): the accessible copy of what the scene shows, as real HTML.
 * Every string comes from src/content/ (src/content/panelek.ts lists the unapproved ones). Hidden in plain mode, shown in world mode; the layout rules
 * that place them are in the page's own stylesheet (fooldal/vilag-elrendezes.css), so the world layout is there from the first paint. Each panel is its stop's label (`.vf-cimke`): the label
 * layer (src/site/vilag-fooldal/cimkek-lap.ts) pins it beside the chapter's object in the world while the visitor is at that stop.
 */
export function VilagMegallok() {
  const { gepadat: G, honlap: H, munkak: M, evek: E } = KALAND
  const munkak = ALLOMAS_MUNKAK.map((id) => {
    const t = M.tetelek.find((x) => x.id === id)
    if (!t) throw new Error(`VilagMegallok: the works station names ${id}, the home page's works do not`)
    return t
  })
  return (
    <div className="vf-megallok" data-vilag-csak="" hidden>
      <section className="vf-megallo" id="vilag-gepadat" data-vilag-megallo="gepadat" data-vilag-cim={G.cim} aria-labelledby="h-vilag-gepadat">
        <div className="vf-panel vf-cimke">
          <h2 id="h-vilag-gepadat">{G.cim}</h2>
          <p>{G.mondat}</p>
          {/* the range sentence ends with the simulated-data notice, so the notice is said once */}
          <p className="vf-jegyzet">{G.ikerOsszegzes}</p>
          {/* the game control, docs/brief/4-jatekos-reteg.md 4.1; the page module src/site/fooldal/jatekok.ts wires it; no pin by default, the output shows the readout of the first minute */}
          <div className="vf-jatek" data-jatek="gepadat">
            <label htmlFor="vilag-gepadat-ido">{KALAND.jatek.gepadat}</label>
            <output htmlFor="vilag-gepadat-ido" aria-live="off" className="mono">{G.olvasat(0)}</output>
            <input id="vilag-gepadat-ido" type="range" min={0} max={MINTAK.gepadat.ertekek.length - 1} step={1} defaultValue={0} aria-valuetext={G.olvasat(0)} {...gepadatAdatok(MINTAK.gepadat.ertekek, MINTAK.gepadat.kezdetPerc)} />
          </div>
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
        <div className="vf-panel vf-cimke">
          <h2 id="h-vilag-honlap">{H.cim}</h2>
          <p>{H.mondat}</p>
          <p className="vf-jegyzet">{H.minta}</p>
          <p className="vf-jegyzet">{H.meretek}</p>
          {/* The Honlap game control: the sample button, the block readout, and the original picture with the block outline. */}
          <div className="vf-honlap" data-jatek="honlap" data-x={HONLAP_X} data-y={HONLAP_Y} data-sorrend={HONLAP_SORREND}>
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
          <FejezetLink link={H.link} />
        </div>
      </section>
      {/* The works station (owner decision 2026-12-01): one stop per work, in the station's order. Each stop's box is the label the label layer pins beside that work's screen
          (src/site/vilag-fooldal/cimkek-lap.ts); without the world's boxes it is laid out as a panel. The five stops are one key of the rail (data-vilag-fejezet). */}
      <section className="vf-munkak" aria-labelledby="h-vilag-munkak">
        <h2 id="h-vilag-munkak" className="sr">
          {M.cim}
        </h2>
        {munkak.map((t) => (
          <article
            className="vf-megallo vf-munka"
            key={t.id}
            id={`vilag-munka-${t.id}`}
            data-vilag-megallo={`munka-${t.id}`}
            data-vilag-cim={M.cim}
            data-vilag-fejezet="munkak"
            aria-labelledby={`h-vilag-munka-${t.id}`}
          >
            <div className="vf-panel vf-cimke">
              <h3 id={`h-vilag-munka-${t.id}`}>{t.cim}</h3>
              <p>{t.mondat}</p>
              <FejezetLink link={t.link} />
            </div>
          </article>
        ))}
      </section>
      <section className="vf-megallo" id="vilag-evek" data-vilag-megallo="evek" data-vilag-cim={E.cim} aria-labelledby="h-vilag-evek">
        <div className="vf-panel vf-cimke">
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
          {/* the game control, docs/brief/4-jatekos-reteg.md 4.3; src/site/fooldal/jatekok.ts wires it: 0 = no row, k = row k of the table; nothing highlighted by default.
              The output under the range says the chosen row (the range's own value text), so a choice made in the world is visible while the table stays closed; not live, the range announces it. */}
          <div className="vf-jatek" data-jatek="evek">
            <label htmlFor="vilag-evek-idoszak">{KALAND.jatek.evek.felirat}</label>
            <input id="vilag-evek-idoszak" type="range" min={0} max={E.sorok.length} step={1} defaultValue={0} aria-valuetext={KALAND.jatek.evek.nincs} data-szovegek={JSON.stringify(EVEK_SZOVEGEK)} />
            <output htmlFor="vilag-evek-idoszak" aria-live="off">{KALAND.jatek.evek.nincs}</output>
          </div>
          <p className="vf-jegyzet">{E.zaro}</p>
          <FejezetLink link={JEL.munkak.mind} />
        </div>
      </section>
      {PALYAZAT_BE && (
        <section className="vf-megallo" id="vilag-palyazat" data-vilag-megallo="palyazat" data-vilag-cim={PALYAZAT.cim} aria-labelledby="h-vilag-palyazat">
          <div className="vf-panel vf-cimke">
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

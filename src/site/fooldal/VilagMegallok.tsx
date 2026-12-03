import { KALAND } from '@/content/kaland'
import { MINTAK, blokkRacs, honlapRGBA, honlapSorrend } from '@/content/mintak'
import { ALLOMAS_MUNKAK } from '@/content/munkak'
import { BemutatokMegallo } from './BemutatokMegallo'

function FejezetLink({ link, nev }: { link: { href: string; felirat: string; kulso?: boolean }; nev?: string }) {
  return (
    <p className="vf-link">
      <a className="lnk tlnk" href={link.href} {...(link.kulso ? { target: '_blank', rel: 'noopener' } : {})} {...(nev ? { 'aria-label': nev } : {})}>
        {link.felirat}
      </a>
    </p>
  )
}

const HONLAP_RACS = blokkRacs(MINTAK.honlap.kep.szelesseg, MINTAK.honlap.kep.magassag, MINTAK.honlap.racs.oszlop)
/** The column and row pixel edges of the Honlap block grid, and the non-background block indices in the sample button's order. */
const HONLAP_X = [...Array.from({ length: HONLAP_RACS.oszlop }, (_, c) => HONLAP_RACS.blokk(0, c).x0), MINTAK.honlap.kep.szelesseg].join(' ')
const HONLAP_Y = [...Array.from({ length: HONLAP_RACS.sor }, (_, r) => HONLAP_RACS.blokk(r, 0).y0), MINTAK.honlap.kep.magassag].join(' ')
const HONLAP_SORREND = honlapSorrend(honlapRGBA(), MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor)
  .map((b) => b.sor * MINTAK.honlap.racs.oszlop + b.oszlop)
  .join(' ')

/**
 * The world chapter panels on the home page (Látványpékség v1, owner decision 2026-12-03: Évek, Pályázat and Partnerek are not stops any more; the Gépadat stop is the Bemutatók stop,
 * src/site/fooldal/BemutatokMegallo.tsx): the accessible copy of what the scene shows, as real HTML.
 * Every string comes from src/content/ (src/content/panelek.ts lists the unapproved ones). Hidden in plain mode, shown in world mode; the layout rules
 * that place them are in the page's own stylesheet (fooldal/vilag-elrendezes.css), so the world layout is there from the first paint. Each panel is its stop's label (`.vf-cimke`): the label
 * layer (src/site/vilag-fooldal/cimkek-lap.ts) pins it beside the chapter's object in the world while the visitor is at that stop.
 */
export function VilagMegallok() {
  const { honlap: H, munkak: M } = KALAND
  const munkak = ALLOMAS_MUNKAK.map((id) => {
    const t = M.tetelek.find((x) => x.id === id)
    if (!t) throw new Error(`VilagMegallok: the works station names ${id}, the home page's works do not`)
    return t
  })
  return (
    <div className="vf-megallok" data-vilag-csak="" hidden>
      <BemutatokMegallo />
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
    </div>
  )
}

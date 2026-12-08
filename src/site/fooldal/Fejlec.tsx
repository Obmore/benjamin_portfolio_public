import { VALLALKOZO } from '@/content/alapadatok'
import { JEL } from '@/content/fooldal'
import { KERET } from '@/content/keret'
import { MOZGAS } from '@/content/mozgas'
import { RETEG } from '@/content/retegek'
import { TEMA } from '@/content/tema'
import { AlTalaj } from '../aloldal/Vilagkep'
import { OB_UT } from '../ob-jel'
import { MAGYAR_NAV } from '@/content/en/nyelvek'
import { cel, utvonal } from '../utvonal'
import { NyelvValto } from './NyelvValto'

/** Which page the shared header is on: the home page (anchors, the current section marked by the page script) or any other page. */
export type KeretOldal =
  | { oldal: 'fooldal' }
  /**
   * `aktualis`: the nav link that is this page ("munkak" on /munkaim/, "csomagok" on /megrendeles/); `sajatKapcsolat`: the page has its own #kapcsolat, so "Kapcsolat" stays on the page;
   * `vilag`: the page can have the live world behind it (src/site/vilag-aloldal/), so the bar carries its "Mozgás" key (shown only in the world's layout, src/site/aloldal/elo.css).
   */
  | { oldal: 'aloldal'; lap: string; aktualis?: 'munkak' | 'csomagok'; sajatKapcsolat?: boolean; vilag?: boolean }

/**
 * The one header of the site: three links and the "Téma" key (it opens the menu of the palette and of light / dark / system that src/site/tema-tar.ts builds; script only, disabled until its
 * script is ready). On the home page's plain view (design system 5.1) it is the OB mark in the lane and the links are the page's own sections (Csomagok goes to the packages page). On every
 * other page (`aloldal`) it is the world's bar (concept B, owner's choice 2026-12-07; src/site/aloldal/aloldal.css): the site's name with the signal dot, the links in the world's mono type, the
 * "Téma" pill, over the world's ground (`AlTalaj`). There the links are real pages; the one that is the page itself carries aria-current (`aktualis`) and "Kapcsolat" goes to the page's own
 * #kapcsolat when it has one (`sajatKapcsolat`). The words and the addresses are those of the build's language (src/content/keret.ts, the page registry): the English pass builds the English pages with the English words.
 * Every header carries the language switch, the pair "HU | EN" after the "Téma" key (NyelvValto).
 */
export function JelFejlec({ keret = { oldal: 'fooldal' } }: { keret?: KeretOldal }) {
  const fooldal = keret.oldal === 'fooldal'
  const sz = KERET
  const aktualis = keret.oldal === 'aloldal' ? keret.aktualis : undefined
  const sajatKapcsolat = keret.oldal === 'aloldal' && keret.sajatKapcsolat === true
  const vilag = keret.oldal === 'aloldal' && keret.vilag === true
  const most = (nev: 'munkak' | 'csomagok') => (aktualis === nev ? { 'aria-current': 'page' as const } : {})
  /** A nav link to another page: in the live build, while the English page is not approved, it leads to the Hungarian page and says so (its word in Hungarian, lang="hu"), as the English imprint always did. */
  const navLink = (id: 'fooldal' | 'munkaim' | 'csomagok', kulcs: 'munkak' | 'csomagok' | 'kapcsolat', extra: { 'aria-current'?: 'page' } = {}, horgony = '') => {
    const c = cel(id, horgony)
    return (
      <a className="lnk" href={c.href} {...(c.hu ? { lang: 'hu', hrefLang: 'hu' } : {})} {...extra}>
        {c.hu ? MAGYAR_NAV[kulcs] : JEL.nav[kulcs]}
      </a>
    )
  }
  const temaKulcs = (
    <span className="tmenu-wrap">
      <button type="button" className="tkey" aria-label={TEMA.gomb} aria-expanded="false" data-jel-js="" disabled>
        <span className="tmenu-sw" data-paletta="aranypor" aria-hidden="true" />
        <span className="tk-l">{TEMA.gomb}</span>
      </button>
    </span>
  )
  if (!fooldal) {
    // The subpage: the world's bar. The name's accessible name starts with its visible text (WCAG 2.5.3) and says where it goes.
    return (
      <>
        <a className="ugras" href="#tartalom">
          {sz.ugras}
        </a>
        <AlTalaj />
        <header className="tsec fejlec al-sav" data-fejlec>
          <a className="al-marka" href={utvonal('fooldal')} {...(cel('fooldal').hu ? { hrefLang: 'hu' } : {})} aria-label={sz.fooldal}>
            {VALLALKOZO.nev}
          </a>
          <nav className="al-nav" aria-label={sz.fonav}>
            {navLink('munkaim', 'munkak', most('munkak'))}
            {navLink('csomagok', 'csomagok', most('csomagok'))}
            {sajatKapcsolat ? (
              <a className="lnk" href="#kapcsolat">
                {JEL.nav.kapcsolat}
              </a>
            ) : (
              navLink('fooldal', 'kapcsolat', {}, '#kapcsolat')
            )}
          </nav>
          {/* The live world's pause (WCAG 2.2.2): in the page from the start, so the bar does not shift when the world arrives; the world's controller enables it (disabled, like the "Téma" key, until its script runs).
              Not a .tkey: the theme menu takes the first .tkey of the page (src/site/keret.ts). */}
          {vilag && (
            <button type="button" className="alv-mozgas" role="switch" aria-checked="true" data-alv-mozgas="" disabled>
              {MOZGAS.felirat}
              <span className="alv-szo" aria-hidden="true">
                {MOZGAS.allapot.be}
              </span>
            </button>
          )}
          {temaKulcs}
          <NyelvValto lap={keret.lap} />
        </header>
      </>
    )
  }
  return (
    <>
      <a className="ugras" href="#tartalom">
        {sz.ugras}
      </a>
      <header className="tsec hdr fejlec" data-fejlec>
        <div className="in">
          <div className="lane">
            <a className="mklink" href={utvonal('fooldal')} aria-label={sz.fooldal}>
              <svg className="mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
                <rect width="64" height="64" fill="var(--tinta)" />
                <path fill="var(--papir)" d={OB_UT} />
              </svg>
            </a>
          </div>
          <div className="hr">
            <nav aria-label={sz.fonav}>
              <a className="lnk" href="#munkak" data-sec="munkak">
                {JEL.nav.munkak}
              </a>
              {navLink('csomagok', 'csomagok')}
              <a className="lnk" href="#kapcsolat" data-sec="kapcsolat">
                {JEL.nav.kapcsolat}
              </a>
            </nav>
            <button type="button" className="szkey" role="switch" aria-checked="false" data-rt-kulcs="" disabled>
              <span className="tk-l">{RETEG.kulcs}</span>
            </button>
            {temaKulcs}
            <NyelvValto lap={utvonal('fooldal')} />
          </div>
        </div>
      </header>
    </>
  )
}

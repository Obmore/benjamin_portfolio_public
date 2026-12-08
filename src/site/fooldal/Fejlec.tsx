import { VALLALKOZO } from '@/content/alapadatok'
import { JEL } from '@/content/fooldal'
import { MOZGAS } from '@/content/mozgas'
import { RETEG } from '@/content/retegek'
import { TEMA_EN, TEMA_HU } from '@/content/tema'
import { AlTalaj } from '../aloldal/Vilagkep'
import { OB_UT } from '../ob-jel'

/** Which page the shared header is on: the home page (anchors, the current section marked by the page script) or any other page. */
export type KeretOldal =
  | { oldal: 'fooldal' }
  /**
   * `aktualis`: the nav link that is this page ("munkak" on /munkaim/, "csomagok" on /megrendeles/); `sajatKapcsolat`: the page has its own #kapcsolat, so "Kapcsolat" stays on the page;
   * `vilag`: the page can have the live world behind it (src/site/vilag-aloldal/), so the bar carries its "Mozgás" key (shown only in the world's layout, src/site/aloldal/elo.css).
   */
  | { oldal: 'aloldal'; nyelv: 'hu' | 'en'; aktualis?: 'munkak' | 'csomagok'; sajatKapcsolat?: boolean; vilag?: boolean }

const SZOVEG = {
  hu: { ugras: 'Ugrás a tartalomra', fonav: 'Fő navigáció', fooldal: `${VALLALKOZO.nev}, főoldal`, kapcsolo: TEMA_HU.gomb },
  // The English labels are the owner-approved proposals of the design system (5.1); the navigation label is the one the English imprint already had.
  en: { ugras: 'Skip to content', fonav: 'Pages', fooldal: `${VALLALKOZO.nev} home page`, kapcsolo: TEMA_EN.gomb },
} as const

/**
 * The one header of the site: three links and the "Téma" key (it opens the menu of the palette and of light / dark / system that src/site/tema-tar.ts builds; script only, disabled until its
 * script is ready). On the home page's plain view (design system 5.1) it is the OB mark in the lane and the links are the page's own sections (Csomagok goes to the packages page). On every
 * other page (`aloldal`) it is the world's bar (concept B, owner's choice 2026-12-07; src/site/aloldal/aloldal.css): the site's name with the signal dot, the links in the world's mono type, the
 * "Téma" pill, over the world's ground (`AlTalaj`). There the links are real pages; the one that is the page itself carries aria-current (`aktualis`) and "Kapcsolat" goes to the page's own
 * #kapcsolat when it has one (`sajatKapcsolat`). The nav labels stay Hungarian on the English imprint: each link goes to a Hungarian page.
 */
export function JelFejlec({ keret = { oldal: 'fooldal' } }: { keret?: KeretOldal }) {
  const fooldal = keret.oldal === 'fooldal'
  const nyelv = keret.oldal === 'aloldal' ? keret.nyelv : 'hu'
  const sz = SZOVEG[nyelv]
  const aktualis = keret.oldal === 'aloldal' ? keret.aktualis : undefined
  const sajatKapcsolat = keret.oldal === 'aloldal' && keret.sajatKapcsolat === true
  const vilag = keret.oldal === 'aloldal' && keret.vilag === true
  const most = (nev: 'munkak' | 'csomagok') => (aktualis === nev ? { 'aria-current': 'page' as const } : {})
  const magyar = nyelv === 'en' ? { lang: 'hu', hrefLang: 'hu' } : {}
  const temaKulcs = (
    <span className="tmenu-wrap">
      <button type="button" className="tkey" aria-label={sz.kapcsolo} aria-expanded="false" data-jel-js="" disabled>
        <span className="tmenu-sw" data-paletta="aranypor" aria-hidden="true" />
        <span className="tk-l">{sz.kapcsolo}</span>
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
          <a className="al-marka" href="/" aria-label={sz.fooldal}>
            {VALLALKOZO.nev}
          </a>
          <nav className="al-nav" aria-label={sz.fonav}>
            <a className="lnk" href="/munkaim/" {...magyar} {...most('munkak')}>
              {JEL.nav.munkak}
            </a>
            <a className="lnk" href="/megrendeles/" {...magyar} {...most('csomagok')}>
              {JEL.nav.csomagok}
            </a>
            <a className="lnk" href={sajatKapcsolat ? '#kapcsolat' : '/#kapcsolat'} {...magyar}>
              {JEL.nav.kapcsolat}
            </a>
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
            <a className="mklink" href="/" aria-label={sz.fooldal}>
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
              <a className="lnk" href="/megrendeles/">
                {JEL.nav.csomagok}
              </a>
              <a className="lnk" href="#kapcsolat" data-sec="kapcsolat">
                {JEL.nav.kapcsolat}
              </a>
            </nav>
            <button type="button" className="szkey" role="switch" aria-checked="false" data-rt-kulcs="" disabled>
              <span className="tk-l">{RETEG.kulcs}</span>
            </button>
            {temaKulcs}
          </div>
        </div>
      </header>
    </>
  )
}

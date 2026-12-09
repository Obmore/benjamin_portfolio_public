import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SITE_URL, TELEFON, VALLALKOZO } from '@/content/alapadatok'
import { CRA_META } from '@/content/cra-elozures'
import { CSOMAGOK_META } from '@/content/csomagok'
import { JEL, META } from '@/content/fooldal'
import { isKerdes } from '@/content/kerdes'
import { MUNKAIM_META } from '@/content/munkaim'
import { NYELV } from '@/content/nyelv'
import { OLDALAK, type OldalId } from '@/content/oldalak'
import { KERET } from '@/content/keret'
import { PAROK, angolElo } from '@/content/en/nyelvek'
import { PorSav } from './aloldal/Vilagkep'
import { JelFejlec } from './fooldal/Fejlec'
import { JelLablec, type LablecAktualis } from './fooldal/Lablec'
import { Hiba404 } from './retegek/Hiba'
import { Csomagok } from './pages/Csomagok'
import { CraElozures } from './pages/CraElozures'
import { Fooldal } from './pages/Fooldal'
import { Munkaim } from './pages/Munkaim'
import { kotojelesekEgyben } from './kotojeles'
import { cel } from './utvonal'
import { EpitesContext, type Epites } from './util'

// Build-idejű megjelenítés: a vite.config.ts `oldalak` bővítménye hívja minden oldalsablonra.
// A böngészőbe nem kerül React; az interakciót a lapok saját belépő szkriptje adja (src/site/main.ts, megrendeles.ts, munkaim.ts, keret.ts).

/** Egy oldal fejlécadata és tartalma. Új oldal = új bejegyzés itt (az `OldalId` típus ezt ki is kényszeríti). */
interface OldalTartalom {
  cim: string
  leiras: string
  elem: ReactElement
}

/** Az og.png minden oldalon ugyanaz, ezért az alt szövege is közös. A képen a nyitás saját szavai állnak (scripts/og-kep.mjs olvassa őket a lapból), az alt ugyanezekből készül. */
const OG_KEP_ALT = `${JEL.kicker}: ${JEL.h1.sorok.join(' ')} ${JEL.alcim.elso}`

const TARTALMAK: Record<OldalId, OldalTartalom> = {
  fooldal: { cim: META.cim, leiras: META.leiras, elem: <Fooldal /> },
  munkaim: { cim: MUNKAIM_META.cim, leiras: MUNKAIM_META.leiras, elem: <Munkaim /> },
  csomagok: { cim: CSOMAGOK_META.cim, leiras: CSOMAGOK_META.leiras, elem: <Csomagok /> },
  craElozures: { cim: CRA_META.cim, leiras: CRA_META.leiras, elem: <CraElozures /> },
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function telefonSzam(): string | undefined {
  return TELEFON && !isKerdes(TELEFON) ? TELEFON.href.replace(/^tel:/, '') : undefined
}

function strukturaltAdat(utvonal: string, nev: string, leiras: string) {
  const personId = `${SITE_URL}/#szemely`
  const telefon = telefonSzam()
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Person',
      '@id': personId,
      name: VALLALKOZO.nev,
      jobTitle: VALLALKOZO.szakma,
      email: VALLALKOZO.email,
      address: { '@type': 'PostalAddress', addressCountry: 'HU' },
      sameAs: [VALLALKOZO.linkedin],
    },
    {
      '@type': 'ProfessionalService',
      '@id': `${SITE_URL}/#szolgaltatas`,
      name: VALLALKOZO.jogiNev,
      description: META.leiras,
      url: `${SITE_URL}/`,
      email: VALLALKOZO.email,
      ...(telefon ? { telephone: telefon } : {}),
      founder: { '@id': personId },
      address: {
        '@type': 'PostalAddress',
        streetAddress: VALLALKOZO.szekhely.utca,
        postalCode: VALLALKOZO.szekhely.iranyitoszam,
        addressLocality: VALLALKOZO.szekhely.telepules,
        addressCountry: 'HU',
      },
      areaServed: { '@type': 'Country', name: VALLALKOZO.helyszin },
    },
  ]
  if (utvonal !== OLDALAK.find((o) => o.id === 'fooldal')!.utvonal) {
    graph.push({
      '@type': 'WebPage',
      inLanguage: NYELV,
      name: nev,
      description: leiras,
      url: `${SITE_URL}${utvonal}`,
      about: { '@id': `${SITE_URL}/#szolgaltatas` },
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** The language-specific head parts: the Open Graph locale, the share picture (the English one carries the opening's English words), and the page's alternates in the other language. */
const OG_LOCALE = NYELV === 'hu' ? { sajat: 'hu_HU', masik: 'en_GB' } : { sajat: 'en_GB', masik: 'hu_HU' }
const OG_KEP = NYELV === 'hu' ? '/og.png' : '/og-en.png'

/** The `<link rel="alternate">` lines of a page that exists in both languages (hu, en and x-default = the Hungarian one); none for a page without a counterpart or while the English page is not live. */
function nyelviAlternatak(utvonal: string, eles: boolean): string[] {
  const par = PAROK.find((p) => p.hu === utvonal || p.en === utvonal)
  if (!par || !angolElo(par.id, eles)) return []
  return [['hu', par.hu], ['en', par.en], ['x-default', par.hu]].map(([nyelv, href]) => `<link rel="alternate" hreflang="${nyelv}" href="${SITE_URL}${href}" />`)
}

function fej(utvonal: string, cim: string, leiras: string, eles: boolean): string {
  const url = `${SITE_URL}${utvonal}`
  const json = JSON.stringify(strukturaltAdat(utvonal, cim, leiras)).replace(/</g, '\\u003c')
  return [
    `<title>${esc(cim)}</title>`,
    `<meta name="description" content="${esc(leiras)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...nyelviAlternatak(utvonal, eles),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="${OG_LOCALE.sajat}" />`,
    ...(nyelviAlternatak(utvonal, eles).length ? [`<meta property="og:locale:alternate" content="${OG_LOCALE.masik}" />`] : []),
    `<meta property="og:title" content="${esc(cim)}" />`,
    `<meta property="og:description" content="${esc(leiras)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}${OG_KEP}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(OG_KEP_ALT)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${json}</script>`,
  ]
    .join('\n    ')
}

interface Megjelenitett {
  fej: string
  test: string
}

export function renderOldal(id: string, epites: Epites): Megjelenitett {
  const oldal = OLDALAK.find((o) => o.id === id)
  if (!oldal) throw new Error(`Ismeretlen oldal: ${id}`)
  // Nincs csendes tartalék: a bejegyzés nélküli azonosító build-hiba (korábban a főoldal készült el helyette).
  const tartalom = TARTALMAK[oldal.id]
  if (!tartalom) throw new Error(`Nincs tartalom az oldalhoz: ${id} (src/site/render.tsx TARTALMAK)`)
  const test = kotojelesekEgyben(
    renderToStaticMarkup(<EpitesContext.Provider value={epites}>{tartalom.elem}</EpitesContext.Provider>),
  )
  return { fej: fej(oldal.utvonal, tartalom.cim, tartalom.leiras, epites.eles), test }
}

/**
 * The shared header and footer for the pages built from hand-written templates (the legal pages and 404). The template holds a marker
 * <!--keret:fejlec:hu--> or <!--keret:lablec:hu:impresszum--> (language, and for the footer the entry that is the page itself; without it no entry is); <!--keret:porsav--> is the world's still
 * under the heading. The language in the marker must be the language of the build (the English pass builds the English templates), so a template cannot say one language and get the other's words.
 * `oldal` is the page's own address (the language switch needs it), `eles` the live build.
 */
export function renderKeret(jel: string, beallitas: { eles: boolean; oldal: string } = { eles: false, oldal: '' }): string {
  const [mit, nyelv, aktualis] = jel.split(':')
  if (mit === 'retegek' && nyelv === 'hiba') return kotojelesekEgyben(renderToStaticMarkup(<Hiba404 />))   // the 404's stack
  if (mit === 'porsav' && nyelv === undefined) return renderToStaticMarkup(<PorSav />)   // the still under a legal page's or the 404's heading (src/site/aloldal/Vilagkep.tsx)
  if (mit === 'csomagoklink' && nyelv === 'en' && NYELV === 'en') {   // the English imprint's related link: the English packages page, or (live build, page not approved yet) the Hungarian one, said so
    const c = cel('csomagok')
    return renderToStaticMarkup(
      <li>
        <a className="lnk tlnk" href={c.href} {...(c.hu ? { hrefLang: 'hu' } : {})}>
          {c.hu ? `${KERET.csomagokLink.felirat} (${KERET.csomagokLink.nyelvJelzo})` : KERET.csomagokLink.felirat}
        </a>
      </li>,
    )
  }
  if (nyelv !== 'hu' && nyelv !== 'en') throw new Error("Ismeretlen keret-jelölő: " + jel)
  if (nyelv !== NYELV) throw new Error(`keret-jelölő: "${jel}" says ${nyelv}, but this build is ${NYELV}`)
  const elem =
    mit === 'fejlec' ? (
      <JelFejlec keret={{ oldal: 'aloldal', lap: beallitas.oldal }} />
    ) : mit === 'lablec' ? (
      <JelLablec aloldal aktualis={(aktualis || null) as LablecAktualis} />
    ) : null
  if (!elem) throw new Error("Ismeretlen keret-jelölő: " + jel)
  return kotojelesekEgyben(renderToStaticMarkup(<EpitesContext.Provider value={{ eles: beallitas.eles, demok: [], ev: new Date().getFullYear() }}>{elem}</EpitesContext.Provider>))
}

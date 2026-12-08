import type { ReactNode } from 'react'
import { NYILVANTARTO, VALLALKOZO } from '@/content/alapadatok'
import { ErtekJel } from '../util'

/** Which footer entry is the page one stands on: it is plain ink text there, not a link (design system 5.16). */
export type LablecAktualis = 'impresszum' | 'aszf' | 'adatkezeles' | null

interface Bejegyzes {
  kulcs: LablecAktualis
  href: string
  felirat: string
  hrefLang?: string
}

const HU: Bejegyzes[] = [
  { kulcs: 'impresszum', href: '/impresszum/', felirat: 'Impresszum' },
  { kulcs: 'aszf', href: '/aszf/', felirat: 'ÁSZF' },
  { kulcs: 'adatkezeles', href: '/adatkezeles/', felirat: 'Adatkezelési tájékoztató' },
]

// The English labels are the ones the English imprint already had.
const EN: Bejegyzes[] = [
  { kulcs: 'impresszum', href: '/en/imprint/', felirat: 'Imprint' },
  { kulcs: 'aszf', href: '/aszf/', felirat: 'Terms (Hungarian)', hrefLang: 'hu' },
  { kulcs: 'adatkezeles', href: '/adatkezeles/', felirat: 'Privacy notice (Hungarian)', hrefLang: 'hu' },
]

const ADATCIM = {
  hu: { szekhely: 'Székhely', nyilv: 'Nyilvántartási szám', ado: 'Adószám', jogi: 'Jogi információk és további oldalak', fel: 'Az elejére' },
  en: { szekhely: 'Registered seat', nyilv: 'Registration number', ado: 'Tax number', jogi: 'Legal information', fel: 'Back to the top' },
} as const

/**
 * The one footer of the site: the provider data of Ekertv. 4. § with the legal links. On the home page's plain view the earth symbol (where the line ends) stands before it, drawn by the page
 * script; the other pages (`aloldal`) have no line, so no earth: their footer is the world's hairline and mono labels (src/site/aloldal/aloldal.css).
 * The home page's footer also carries "Az elejére": a link to the opening, for the 3D world's end of the page (the contact end's ground plate goes on into the footer, vilag-fooldal.css);
 * it is `data-vilag-csak`, so it shows only while the world runs (and, there, only in the layout with the pinned labels).
 */
export function JelLablec({ aloldal, nyelv = 'hu', aktualis = null }: { aloldal?: boolean; nyelv?: 'hu' | 'en'; aktualis?: LablecAktualis }) {
  const { szekhely } = VALLALKOZO
  const lista = nyelv === 'en' ? EN : HU
  const cim = ADATCIM[nyelv]
  const bejegyzes = (b: Bejegyzes): ReactNode =>
    b.kulcs === aktualis ? (
      <span aria-current="page">{b.felirat}</span>
    ) : (
      <a href={b.href} {...(b.hrefLang ? { hrefLang: b.hrefLang } : {})}>
        {b.felirat}
      </a>
    )
  return (
    <footer className="tsec foot">
      <div className="in">
        {aloldal ? null : <div className="earth" aria-hidden="true" />}
        <div className="fdata">
          <p className="fnev">
            <b>{VALLALKOZO.rovidNev}</b> <a href={`mailto:${VALLALKOZO.email}`}>{VALLALKOZO.email}</a>
          </p>
          <nav aria-label={cim.jogi}>
            <ul>
              {lista.map((b) => (
                <li key={b.kulcs}>{bejegyzes(b)}</li>
              ))}
            </ul>
          </nav>
          <dl className="fadat">
            <div>
              <dt>{cim.szekhely}</dt>
              <dd>
                {szekhely.iranyitoszam} {szekhely.telepules}, {szekhely.utca}
              </dd>
            </div>
            <div>
              <dt>{cim.nyilv}</dt>
              <dd>
                {VALLALKOZO.nyilvantartasiSzam}
                <ErtekJel ertek={NYILVANTARTO}>{(s) => <>, {s}</>}</ErtekJel>
              </dd>
            </div>
            <div>
              <dt>{cim.ado}</dt>
              <dd>{VALLALKOZO.adoszam}</dd>
            </div>
          </dl>
        </div>
      </div>
      {aloldal ? null : (
        <a className="vf-fel" href="#nyitas" data-vilag-csak="" hidden>
          {cim.fel} <span aria-hidden="true">↑</span>
        </a>
      )}
    </footer>
  )
}

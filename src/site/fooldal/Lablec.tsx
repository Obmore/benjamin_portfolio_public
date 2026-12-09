import type { ReactNode } from 'react'
import { NYILVANTARTO, VALLALKOZO } from '@/content/alapadatok'
import { CRA_LINKEK } from '@/content/cra-elozures'
import { KERET, type LablecBejegyzes, type LablecKulcs } from '@/content/keret'
import { utvonal } from '../utvonal'
import { ErtekJel, craOldalVan, useEpites } from '../util'

/** Which footer entry is the page one stands on: it is plain ink text there, not a link (design system 5.16). */
export type LablecAktualis = LablecKulcs | 'cra' | null

/**
 * The one footer of the site: the provider data of Ekertv. 4. § with the legal links. On the home page's plain view the earth symbol (where the line ends) stands before it, drawn by the page
 * script; the other pages (`aloldal`) have no line, so no earth: their footer is the world's hairline and mono labels (src/site/aloldal/aloldal.css).
 * The home page's footer also carries "Az elejére": a link to the opening, for the 3D world's end of the page (the contact end's ground plate goes on into the footer, vilag-fooldal.css);
 * it is `data-vilag-csak`, so it shows only while the world runs (and, there, only in the layout with the pinned labels).
 * The Hungarian build's footer also links the CRA pre-screening page where this build has it (`craOldalVan`); that entry is marked `data-csak-hu` (the language check leaves it out of the pair comparison).
 */
export function JelLablec({ aloldal, aktualis = null }: { aloldal?: boolean; aktualis?: LablecAktualis }) {
  const { szekhely } = VALLALKOZO
  const cim = KERET.lablec
  const { eles } = useEpites()
  const bejegyzes = (b: LablecBejegyzes): ReactNode =>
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
              {cim.lista.map((b) => (
                <li key={b.kulcs}>{bejegyzes(b)}</li>
              ))}
              {craOldalVan(eles) && (
                <li data-csak-hu="">
                  {aktualis === 'cra' ? (
                    <span aria-current="page">
                      <ErtekJel ertek={CRA_LINKEK.lablec} />
                    </span>
                  ) : (
                    <a href={utvonal('craElozures')}>
                      <ErtekJel ertek={CRA_LINKEK.lablec} />
                    </a>
                  )}
                </li>
              )}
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
              <dt>{cim.nyilvantartasi}</dt>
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

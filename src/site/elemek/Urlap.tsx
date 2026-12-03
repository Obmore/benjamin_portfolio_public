import { VALLALKOZO } from '@/content/alapadatok'
import { KALAND } from '@/content/kaland'

const U = KALAND.kapcsolat.urlap

/**
 * The four-field contact form next to the mailto (Látványpékség v1, brief item 7): name, e-mail, "Miben segíthetek?" and the optional "Honnan hallott rólam?". Version 1 composes the mail in
 * the visitor's own mail program (src/site/elemek/masolo.ts `urlapKuldes`: nothing leaves the page); an endpoint is the owner's later decision. The strings are read from this markup by the
 * script (no second copy). Closed under a summary, so the contact end stays as short as it was; without script the button stays off and the address and the links above it do the work.
 */
export function Urlap() {
  return (
    <details className="urlap vf-reszlet">
      <summary>{U.cim}</summary>
      <form className="urlap-form" data-urlap="" data-cimzett={VALLALKOZO.email} data-targy={U.targy} data-nev={U.nev} data-email={U.email} data-miben={U.miben} data-honnan={U.honnan} data-kesz={U.kesz}>
        <label className="urlap-mezo">
          <span className="urlap-cimke">{U.nev}</span>
          <input name="nev" type="text" autoComplete="name" required />
        </label>
        <label className="urlap-mezo">
          <span className="urlap-cimke">{U.email}</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="urlap-mezo urlap-szeles">
          <span className="urlap-cimke">{U.miben}</span>
          <textarea name="miben" rows={3} required />
        </label>
        <label className="urlap-mezo urlap-szeles">
          <span className="urlap-cimke">
            {U.honnan} <span className="urlap-opc">({U.nemKotelezo})</span>
          </span>
          <input name="honnan" type="text" />
        </label>
        <div className="urlap-akcio urlap-szeles">
          <button type="submit" className="urlap-gomb" disabled data-urlap-js="">
            {U.gomb}
          </button>
          <p className="urlap-jegyzet">{U.megjegyzes}</p>
        </div>
        <span className="sr" role="status" data-urlap-allapot="" />
      </form>
    </details>
  )
}

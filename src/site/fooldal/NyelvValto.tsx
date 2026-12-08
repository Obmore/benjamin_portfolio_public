import { KERET } from '@/content/keret'
import { NYELV } from '@/content/nyelv'
import { masikNyelv } from '../utvonal'
import { useEpites } from '../util'

/**
 * The language switch: the pair "HU | EN" in the header, before the "Téma" key, on every page. The page's own language is plain text marked `aria-current` (the half-filled one in the design),
 * the other is a real link to the same page in that language (`lap`: this page's own address; a page without a counterpart, such as the terms, leads to the other language's home page).
 * No script, no cookie and no stored choice: the link is the whole mechanism; the pages' scripts only carry the #fragment over (`data-nyelv-masik`). In the live build the pair is not drawn
 * while the other language's page is not approved (ANGOL_ELES in src/content/beallitasok.ts).
 */
export function NyelvValto({ lap }: { lap: string }) {
  const { eles } = useEpites()
  const masik = masikNyelv(lap, eles)
  if (!masik) return null
  const K = KERET.nyelv
  const elem = (nyelv: 'hu' | 'en') =>
    nyelv === NYELV ? (
      <span className="nyelv-most" lang={nyelv} aria-current="true">
        {K[nyelv].felirat}
      </span>
    ) : (
      <a className="nyelv-masik" href={masik.href} lang={nyelv} hrefLang={nyelv} aria-label={K[nyelv].nev} data-nyelv-masik="" {...(masik.azonos ? {} : { 'data-nyelv-fooldal': '' })}>
        {K[nyelv].felirat}
      </a>
    )
  return (
    <div className="nyelv" role="group" aria-label={K.csoport}>
      {elem('hu')}
      <span className="nyelv-vonal" aria-hidden="true" />
      {elem('en')}
    </div>
  )
}

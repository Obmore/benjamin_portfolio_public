import { BemutatokMegallo } from './BemutatokMegallo'
import { BizalomMegallo } from './BizalomMegallo'
import { BizonyitekMegallo } from './BizonyitekMegallo'
import { EsetMegallo } from './EsetMegallo'

/**
 * The world stops' panels on the home page (Látványpékség v1, owner decisions 2026-12-02 "Hat megálló, ahogy javaslom" and 2026-12-03 "A meglévő jelenetek"): the accessible copy of what each scene shows,
 * as real HTML. The six stops are Nyitás (the page's own first screen), Bemutatók (the ribbon of the demo machine's real trace, BemutatokMegallo.tsx), Eset (the Lélek & Nyelv block mosaic, EsetMegallo.tsx; the
 * stop's id stays `honlap`), Bizonyíték (the works station's wall of screens, one stop for the five, BizonyitekMegallo.tsx), Bizalom (the small scene of five nodes, BizalomMegallo.tsx) and Kapcsolat (the address,
 * the plain page's own contact end). Every string comes from src/content/ (src/content/panelek.ts lists the unapproved ones). Hidden in plain mode, shown in world mode; the layout rules that place them are in the
 * page's own stylesheet (fooldal/vilag-elrendezes.css), so the world layout is there from the first paint. Each panel is its stop's label (`.vf-cimke`): the label layer (src/site/vilag-fooldal/cimkek-lap.ts) pins it
 * beside the stop's object in the world while the visitor is at that stop.
 */
export function VilagMegallok() {
  return (
    <div className="vf-megallok" data-vilag-csak="" hidden>
      <BemutatokMegallo />
      <EsetMegallo />
      <BizonyitekMegallo />
      <BizalomMegallo />
    </div>
  )
}

// The return strip of the seven demos under /demos/ (design system 5.18): the one edge of the site on a demo, his mark and one link. The demos are
// self-contained files under public/demos/ that the build copies as they are, so vite.config.ts puts the strip in after the build (the same way as the page-turn
// opt-in): a head part (fonts, the strip's colours per theme, print) and the strip itself as the first element of <body>.
// The strip is a declarative shadow root: nothing of the demo's own CSS reaches it and it reaches nothing of the demo, and it shows without script.
// Its colours are custom properties of the host, the site's one palette (jel-tokens.css, read by src/site/jel-fej.ts): a strip in the Rajzlap system's colours on every demo,
// whatever the demo's own theme is. The link is the system's one link pattern (ink, underlined in gold). The demo's document gets no colour-scheme and no token file.

import { OB_UT } from './ob-jel.ts'
import { jelFejjel, type TokenErtekek } from './jel-fej.ts'

export interface DemoSav {
  /** The link's label (existing copy). */
  felirat: string
  /** Where it goes: the part page that offers this kind of work (/mernoki/ or /weboldal/), or the home page. */
  cel: string
  /** The demo's own column, px, with its 24 px side padding: the strip's edges stand on the demo's, not on a grid of their own. */
  szel: number
  /** One link around mark and label (a demo with no plate of its own), instead of the mark's own link plus the label's link. */
  egy?: boolean
}

export const DEMO_SAV: Record<string, DemoSav> = {
  adatgyujto: { felirat: 'Vissza az ajánlathoz', cel: '/mernoki/', szel: 1240 },
  kezikonyv: { felirat: 'Vissza az ajánlathoz', cel: '/mernoki/', szel: 1120 },
  lapszabaszat: { felirat: 'Vissza az ajánlathoz', cel: '/mernoki/', szel: 1240 },
  tudaslap: { felirat: 'Ott Benjámin főoldala', cel: '/', szel: 1120, egy: true },
  'muszaki-felmeres': { felirat: 'Ott Benjámin főoldala', cel: '/', szel: 876, egy: true },
  'termekoldal-ellenorzo': { felirat: 'Vissza az ajánlathoz', cel: '/weboldal/', szel: 1240 },
  // An English page: its one link goes to the English home page, so the strip has no Hungarian word.
  'open-dental': { felirat: 'Ott Benjámin’s home page', cel: '/en/', szel: 1100, egy: true },
}

const JELOLO = 'data-ob-sav'
const NEV = 'Ott Benjámin'
const MARK_NEV = `${NEV}, főoldal`

function tokenBlokk(t: TokenErtekek): string {
  return `--papir:${t.papir};--lap:${t.lap};--tinta:${t.tinta};--jel:${t.jel}`
}

/** The head part: the strip's own font name, the host's colours, and its place in print (none). */
function savFej(ertekek: TokenErtekek): string {
  return `<style ${JELOLO}>
      @font-face{font-family:'ObArchivo';font-style:normal;font-weight:400 800;font-stretch:68% 112%;font-display:block;src:url(/fonts/archivo-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191-2193,U+2197,U+2212,U+2215,U+2713}
      @font-face{font-family:'ObArchivo';font-style:normal;font-weight:400 800;font-stretch:68% 112%;font-display:block;src:url(/fonts/archivo-latin-ext.woff2) format('woff2');unicode-range:U+0150-0151,U+0170-0171}
      #ob-sav{display:block;width:100%;flex:none;grid-column:1/-1;margin:0;padding:0;${tokenBlokk(ertekek)}}
      @media print{#ob-sav{display:none}}
    </style>`
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
.sav{height:44px;background:var(--papir);border-bottom:1px solid var(--lap);font-family:ObArchivo,Arial,sans-serif;font-weight:400;font-stretch:100%;font-size:16px;line-height:22px;color:var(--tinta);-webkit-text-size-adjust:100%}
.be{height:100%;margin:0 auto;padding:0 16px;display:flex;align-items:flex-start;gap:12px}
@media (min-width:727px){.be{padding:0 24px;gap:16px}}
@media (max-width:359px){.be{padding:0 12px;gap:8px}}
.m{display:block;width:32px;height:32px;line-height:0;flex:none;margin-top:6px}
.m svg{display:block;width:32px;height:32px}
a{text-decoration:none}
.vissza{position:relative;display:inline-flex;align-items:flex-start;gap:12px;min-height:44px;color:var(--tinta);font-weight:600;white-space:nowrap}
.vissza:after{content:"";position:absolute;left:0;right:0;bottom:11px;height:1px;background:var(--jel)}
.vissza.egy{gap:16px}.vissza.egy:after{left:48px}
.t{align-self:center}
@media (max-width:726px){.vissza.egy{gap:12px}.vissza.egy:after{left:44px}}
@media (max-width:359px){.vissza{font-size:15px}}
a:focus-visible{outline:2px dashed var(--jel);outline-offset:3px;border-radius:0}
@media (prefers-reduced-motion:no-preference){.vissza:hover:after,.vissza:focus-visible:after{animation:ujra 120ms linear}@keyframes ujra{from{transform:scaleX(0);transform-origin:left}to{transform:scaleX(1);transform-origin:left}}}
`.replace(/\n/g, '')

const JEL_SVG = `<svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true" focusable="false"><rect width="64" height="64" fill="var(--tinta)"/><path fill="var(--papir)" d="${OB_UT}"/></svg>`

/** The strip: the first element of <body>. */
function savTest(demo: DemoSav, ugras = ''): string {
  // The skip link is slotted by name; the fallback link (below) has no slot, so it is rendered only where the shadow root did not attach.
  const tartalom = demo.egy
    ? `<a class="vissza egy" href="${demo.cel}"><span class="m" aria-hidden="true">${JEL_SVG}</span><span class="t">${demo.felirat}</span></a>`
    : `<a class="m" href="/" aria-label="${MARK_NEV}">${JEL_SVG}</a><a class="vissza" href="${demo.cel}"><span class="t">${demo.felirat}</span></a>`
  return `<div id="ob-sav" role="navigation" aria-label="${NEV}" ${JELOLO}><template shadowrootmode="open"><style>${CSS}</style><slot name="ugras"></slot><div class="sav"><div class="be" style="max-width:${demo.szel}px">${tartalom}</div></div></template>${ugras.replace('<a class="skip"', '<a slot="ugras" class="skip"')}<a href="${demo.cel}" data-ob-sav-fallback>${demo.felirat}</a></div>`
}

/** A built demo page with the shared head and the strip. Idempotent; throws when the page has no <head> or no <body>. */
export function demoKerettel(html: string, nev: string, ertekek: TokenErtekek): string {
  const demo = DEMO_SAV[nev]
  if (!demo) throw new Error(`demoKerettel: no strip is defined for the demo "${nev}"`)
  if (html.includes(JELOLO)) return html
  const fejjel = jelFejjel(html, ertekek, false).replace(/<\/head>/i, () => savFej(ertekek) + '\n  </head>')
  if (!/<body[^>]*>/i.test(fejjel)) throw new Error(`demoKerettel: no <body> in the demo "${nev}"`)
  // The demo's own skip link (when it has one) moves into the strip's navigation landmark as a slotted child: it stays the first focusable thing and is
  // not content outside a landmark; it is out of flow until it has focus, so the strip is still the first thing in the layout. Browsers without declarative shadow DOM
  // (Firefox before 123, Safari before 16.4) do not attach the shadow root: they render the host's light children, the skip link and one plain link back.
  let ugras = ''
  const elotte = fejjel.replace(/(<body[^>]*>)\s*(<a class="skip"[^>]*>[^<]*<\/a>)?/i, (_m, nyito: string, skip?: string) => {
    ugras = skip ?? ''
    return nyito
  })
  // A demo that has a skip link and it was not taken would silently keep a landmark-less skip link: fail the build instead.
  if (/class="skip"/.test(elotte.slice(elotte.search(/<body/i))) && !ugras) throw new Error(`demoKerettel: the skip link of the demo "${nev}" is not the first child of <body>`)
  return elotte.replace(/<body[^>]*>/i, (nyito) => nyito + savTest(demo, ugras))
}

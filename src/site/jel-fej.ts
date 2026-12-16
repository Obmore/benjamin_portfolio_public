// The shared head of every page and of the four demos: the one source of the theme snippet and
// of the colours it needs. vite.config.ts puts it into the <head> of every page the build processes and, after the build, into the demos.
// No colour is typed here or in a page template: the paper colour for the browser chrome and the strip's colours are read from
// src/site/fooldal/jel-tokens.css, the only place the palette is declared (one palette, the :root rule).

import { PALETTAK, PALETTA_ALAP, PALETTA_KULCS, TEMA_ERTEKEK, TEMA_KULCS } from './tema-kulcs.ts'

/** The tokens the head and the demos' return strip need: the paper (the browser chrome's colour), the panel, the ink and the gold (the strip's link and focus). */
const MEZOK = ['papir', 'lap', 'tinta', 'jel'] as const
type Mezo = (typeof MEZOK)[number]
export type TokenErtekek = Record<Mezo, string>

/**
 * Every `selector { declarations }` block of the CSS at any depth (inside @media / @supports too). `torzs` is the block's own declaration text:
 * nested blocks are left out. Comments are dropped and strings are copied whole (with backslash escapes) in the same pass, so braces and `/*`
 * inside a data URL are text; an unquoted url(...) is copied whole up to its `)`. Limitation: escapes inside an unquoted url().
 */
function szabalyok(css: string): { szelektor: string; torzs: string }[] {
  const ki: { szelektor: string; torzs: string }[] = []
  const verem = [{ szelektor: '', torzs: '', fuggo: '' }] // the first frame is the file itself
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    const felso = verem[verem.length - 1]
    if (c === '/' && css[i + 1] === '*') {
      const vege = css.indexOf('*/', i + 2)
      i = vege < 0 ? css.length : vege + 1
    } else if (css.startsWith('url(', i) && !/^url\(\s*["']/.test(css.slice(i, i + 12))) {
      const vege = css.indexOf(')', i)
      felso.fuggo += css.slice(i, vege < 0 ? css.length : vege + 1)
      i = vege < 0 ? css.length : vege
    } else if (c === '"' || c === "'") {
      let j = i + 1
      while (j < css.length && css[j] !== c) j += css[j] === '\\' ? 2 : 1
      felso.fuggo += css.slice(i, j + 1)
      i = j
    } else if (c === '{') {
      verem.push({ szelektor: felso.fuggo.replace(/\s+/g, ' ').trim(), torzs: '', fuggo: '' })
      felso.fuggo = ''
    } else if (c === '}' && verem.length > 1) {
      felso.torzs += felso.fuggo
      ki.push({ szelektor: felso.szelektor, torzs: felso.torzs })
      verem.pop()
      verem[verem.length - 1].fuggo = ''
    } else if (c === ';') {
      felso.torzs += felso.fuggo + ';'
      felso.fuggo = ''
    } else felso.fuggo += c
  }
  return ki
}

/**
 * Reads the sRGB hex values of the four tokens from the token file's text: the one palette is the `:root` rule (src/site/fooldal/jel-tokens.css). A missing
 * rule, a missing or non-hex token and two different hex values of one token all throw: a value is never picked silently.
 */
export function tokenErtekek(css: string): TokenErtekek {
  const blokkok = szabalyok(css)
    .filter((s) => s.szelektor === ':root')
    .map((s) => s.torzs)
  if (!blokkok.length) throw new Error('jel-fej: the :root token rule was not found in jel-tokens.css')
  const ki = {} as TokenErtekek
  for (const mezo of MEZOK) {
    const re = new RegExp(`(?:^|[\\s;])--${mezo}\\s*:\\s*(#[0-9a-fA-F]{6})(?![0-9a-fA-F])`, 'g')
    const gyujt = new Map<string, string>() // lower-case value -> first spelling
    for (const b of blokkok) for (const m of b.matchAll(re)) if (!gyujt.has(m[1].toLowerCase())) gyujt.set(m[1].toLowerCase(), m[1])
    const ertekek = [...gyujt.values()]
    if (!ertekek.length) throw new Error(`jel-fej: --${mezo} is not a hex value in the :root rule of jel-tokens.css`)
    if (ertekek.length > 1) throw new Error(`jel-fej: --${mezo} has different hex values in jel-tokens.css: ${ertekek.join(', ')}`)
    ki[mezo] = ertekek[0]
  }
  return ki
}

/**
 * Before first paint: the "js" class and, on the site's pages, `data-tema="vilagos"` and the palette's name on <html> (the one light brand, "Cianotípia"; nothing on screen depends on
 * them yet, the selectors are kept for the demos and the tests, and for a second set). A demo still reads its stored choices ("jel-tema", "jel-paletta") as before; the colours no longer
 * depend on them (jel-tokens.css has one palette), and the strip on a demo is the site's one set (src/site/visszasav.ts).
 * On the site's pages (`metak`), in a browser that has the ::-webkit-scrollbar parts (Chrome, Edge, Brave, Safari; not Firefox), it also measures the
 * width of the browser's own classic bar on a hidden box and, when there is one (Windows, Linux, a Mac set to always show bars; not an overlay bar),
 * puts `data-sav` and `--sav` (that width) on <html>: src/site/keret.css then draws the bar's parts at exactly that width, so no page gets narrower or
 * wider. The box is not under the parts' rules, so the measure is the browser's own bar again after a zoom (the resolution changes, it is re-measured).
 * It also listens for `pagereveal`: when a view transition runs into a page and the visitor came from this page's parent (the home page, `/` or `/en/`), `data-vonnan` is "be" on <html>
 * until the transition has finished, then "ki" (src/site/asztal/resz.css: a part page names its still for the object hand-off and shows it at once; src/site/elet-futtat.ts skips the particle
 * formation). Without the event or without a transition nothing is set and the formation runs as it always did.
 * Written on one line: the snippet is copied into every page as it is, and the privacy notice has a size check (scripts/check-privacy.mjs).
 */
function temaSzkript(metak: boolean): string {
  return `<script>
      (function () {
        var r = document.documentElement
        r.classList.add('js')${
          metak
            ? `
        r.setAttribute('data-tema', 'vilagos')
        r.setAttribute('data-paletta', '${PALETTA_ALAP}')`
            : `
        var t = null, p = null
        try { t = localStorage.getItem('${TEMA_KULCS}'); p = localStorage.getItem('${PALETTA_KULCS}') } catch (e) {}
        if (${JSON.stringify(TEMA_ERTEKEK)}.indexOf(t) < 0) t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'sotet' : 'vilagos'
        if (${JSON.stringify(PALETTAK)}.indexOf(p) < 0) p = '${PALETTA_ALAP}'
        r.setAttribute('data-tema', t)
        r.setAttribute('data-paletta', p)`
        }${
          metak
            ? `
        try{if(CSS.supports('selector(::-webkit-scrollbar)')){var s=function(){var d=document.createElement('div');d.style.cssText='position:absolute;width:99px;height:9px;overflow:scroll;visibility:hidden';r.appendChild(d);var w=d.offsetWidth-d.clientWidth;r.removeChild(d);w>0?r.style.setProperty('--sav',w+'px'):r.style.removeProperty('--sav');r.toggleAttribute('data-sav',w>0)},z=function(){matchMedia('(resolution:'+devicePixelRatio+'dppx)').addEventListener('change',function(){s();z()},{once:true})};s();z()}}catch(e){}
        try{addEventListener('pagereveal',function(e){var v=e.viewTransition,f=document.referrer;if(v&&f){var u=new URL(f);if(u.origin===location.origin&&u.pathname===location.pathname.replace(/[^/]+\\/$/,'')){var g=function(){r.setAttribute('data-vonnan','ki')};r.setAttribute('data-vonnan','be');v.finished.then(g,g)}}})}catch(e){}`
            : ''
        }
      })()
    </script>`
}

/** The browser chrome's colour: the paper. */
function temaMetak(ertekek: TokenErtekek): string {
  return `<meta name="theme-color" content="${ertekek.papir}" />`
}

const FEJ_VEGE = /<\/head>/i
const JELZO = 'data-jel-fej'

/** The shared head: the theme-color metas (site pages only: a demo keeps its own) and the theme snippet. */
export function jelFejResz(ertekek: TokenErtekek, oldal: boolean): string {
  const szkript = temaSzkript(oldal).replace('<script>', `<script ${JELZO}>`)
  return (oldal ? `${temaMetak(ertekek)}\n    ` : '') + szkript
}

/**
 * Puts the shared head before </head> (the built demos). A page that already has it is returned as it is, so a build and a rebuild give the
 * same file. Throws without a </head>.
 */
export function jelFejjel(html: string, ertekek: TokenErtekek, oldal: boolean): string {
  if (html.includes(JELZO)) return html
  if (!FEJ_VEGE.test(html)) throw new Error('jelFejjel: no </head> in the page')
  return html.replace(FEJ_VEGE, () => jelFejResz(ertekek, oldal) + '\n  </head>')
}

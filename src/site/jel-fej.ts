// The shared head of every page and of the four demos: the one source of the theme snippet and
// of the colours it needs. vite.config.ts puts it into the <head> of every page the build processes and, after the build, into the demos.
// No colour is typed here or in a page template: the paper colours for the browser chrome and the strip's colours are read from
// src/site/fooldal/jel-tokens.css, the only place the palette is declared (the light set is the :root rule, the dark set the :root[data-tema="sotet"] rule).

import { PALETTAK, PALETTA_ALAP, PALETTA_KULCS, TEMA_ALAP, TEMA_ERTEKEK, TEMA_ESEMENY, TEMA_KULCS, TEMA_RENDSZER, TEMA_VALTO, type Tema } from './tema-kulcs.ts'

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

/** The selector of each theme's token rule in jel-tokens.css: the light set is the base (a page without script shows it), the dark set overrides it. */
export const TEMA_SZELEKTOR: Record<Tema, string> = { vilagos: ':root', sotet: ':root[data-tema="sotet"]' }

/**
 * Reads the sRGB hex values of the four tokens from the token file's text: by default the light set, the `:root` rule (src/site/fooldal/jel-tokens.css); `szelektor` names
 * another rule (the dark set: `TEMA_SZELEKTOR.sotet`). A missing rule, a missing or non-hex token and two different hex values of one token all throw: a value is never picked silently.
 */
export function tokenErtekek(css: string, szelektor = ':root'): TokenErtekek {
  const egyezik = (s: string) => s.replace(/\s+/g, '').replace(/'/g, '"') === szelektor.replace(/\s+/g, '').replace(/'/g, '"')
  const blokkok = szabalyok(css)
    .filter((s) => egyezik(s.szelektor))
    .map((s) => s.torzs)
  if (!blokkok.length) throw new Error(`jel-fej: the ${szelektor} token rule was not found in jel-tokens.css`)
  const ki = {} as TokenErtekek
  for (const mezo of MEZOK) {
    const re = new RegExp(`(?:^|[\\s;])--${mezo}\\s*:\\s*(#[0-9a-fA-F]{6})(?![0-9a-fA-F])`, 'g')
    const gyujt = new Map<string, string>() // lower-case value -> first spelling
    for (const b of blokkok) for (const m of b.matchAll(re)) if (!gyujt.has(m[1].toLowerCase())) gyujt.set(m[1].toLowerCase(), m[1])
    const ertekek = [...gyujt.values()]
    if (!ertekek.length) throw new Error(`jel-fej: --${mezo} is not a hex value in the ${szelektor} rule of jel-tokens.css`)
    if (ertekek.length > 1) throw new Error(`jel-fej: --${mezo} has different hex values in jel-tokens.css: ${ertekek.join(', ')}`)
    ki[mezo] = ertekek[0]
  }
  return ki
}

/** The paper colour of each theme, for the browser chrome (the theme-color meta), read from the token file. */
export type TemaPapir = Record<Tema, string>

/**
 * The site pages' theme code (see temaSzkript), minified by hand because every page carries it (the privacy notice has a size budget): `D` document, `T` the stored pick or null,
 * `A` the theme with nothing stored, `G` sets every switch's `aria-pressed`, `S` applies a theme (attribute, the two metas, the switches; with `k`, the event when it changed), `N` applies
 * the stored pick or the default.
 */
function temaResz(papir: TemaPapir): string {
  // M: the system's dark query (only where the site follows the system); A: the theme of a visitor who has picked nothing; T: the stored pick, if valid (else Q); C: the theme on <html>;
  // H: one meta's content; G: the switch's pressed state; S: apply a theme (and send the event when `k` and it changed); N: apply the stored pick or the default.
  const sys = TEMA_RENDSZER ? `M=matchMedia('(prefers-color-scheme:dark)'),` : ''
  const alap = TEMA_RENDSZER ? `M.matches?'sotet':'vilagos'` : `'${TEMA_ALAP}'`
  // Q: a pick that the storage refused (blocked site data, a full or read-only store), kept in memory so that it holds on this page; null while the storage works, and null
  // after a press back to the system's theme (then the system decides again, as with a working storage)
  const tarol = TEMA_RENDSZER ? `u==A()?localStorage.removeItem(K):localStorage.setItem(K,u)` : `localStorage.setItem(K,u)`
  const kovet = TEMA_RENDSZER ? `try{M.addEventListener('change',function(){T()||N(1)})}catch(e){}` : ''
  return (
    `var D=document,K='${TEMA_KULCS}',P=${JSON.stringify(papir)},V='[${TEMA_VALTO}]',Q=null,${sys}` +
    `A=function(){return ${alap}},` +
    `T=function(){try{var t=localStorage.getItem(K)}catch(e){}return P.hasOwnProperty(t)?t:Q},` +
    `C=function(){return r.getAttribute('data-tema')},` +
    `H=function(n,c){var m=D.querySelector('meta[name='+n+']');m&&m.setAttribute('content',c)},` +
    `G=function(){var g=D.querySelector(V);g&&g.setAttribute('aria-pressed',C()=='sotet')},` +
    `S=function(t,k){var e=C();r.setAttribute('data-tema',t);H('theme-color',P[t]);H('color-scheme',t=='sotet'?'dark':'light');G();k&&e!=t&&dispatchEvent(new CustomEvent(${TEMA_ESEMENY === TEMA_KULCS ? 'K' : `'${TEMA_ESEMENY}'`},{detail:t}))},` +
    `N=function(k){S(T()||A(),k)};N(0);addEventListener('DOMContentLoaded',G);` +
    `addEventListener('storage',function(e){(e.key==K||e.key==null)&&N(1)});addEventListener('pageshow',function(e){e.persisted&&N(1)});${kovet}` +
    `addEventListener('click',function(e){var g=e.target;if(g.closest&&g.closest(V)){var u=C()=='sotet'?'vilagos':'sotet';try{${tarol};Q=null}catch(x){Q=${TEMA_RENDSZER ? `u==A()?null:u` : 'u'}}S(u,1)}});`
  )
}

/**
 * Before first paint: the "js" class and, on the site's pages, the theme on <html> (`data-tema`, "vilagos" or "sotet": src/site/fooldal/jel-tokens.css carries a set for each).
 * The theme is the visitor's stored pick ("jel-tema" in localStorage, written only by a press of the title block's theme switch), else the system's theme (TEMA_RENDSZER, the owner's
 * word of 2026-12-17; with it off, TEMA_ALAP); with the system followed, a pick equal to the system's theme is not stored (the key is removed), and a change of the system's setting
 * applies while nothing is stored. The same snippet keeps the browser chrome in step (the theme-color meta: the theme's paper; the color-scheme meta: light or dark) and owns the
 * switch on every page: a click on the page's `[data-tema-valto]` button flips the theme, stores the pick and sets its `aria-pressed` (pressed: the dark theme); a change in another tab
 * (the storage event) and a return from the back/forward cache apply the stored pick again. Each change sends the `jel-tema` window event (detail: the theme), so a script that drew
 * with the old colours (the 3D scene, the drawing's life) can read the tokens again. A page without script never has a theme attribute: it shows the light set, and the switch is
 * hidden (it needs the "js" class). The site pages no longer get `data-paletta`: nothing reads it.
 * A demo reads its stored choices ("jel-tema", "jel-paletta") as before and follows the system when nothing is stored; it keeps its own theme-color meta.
 * On the site's pages (`metak`), in a browser that has the ::-webkit-scrollbar parts (Chrome, Edge, Brave, Safari; not Firefox), it also measures the
 * width of the browser's own classic bar on a hidden box and, when there is one (Windows, Linux, a Mac set to always show bars; not an overlay bar),
 * puts `data-sav` and `--sav` (that width) on <html>: src/site/keret.css then draws the bar's parts at exactly that width, so no page gets narrower or
 * wider. The box is not under the parts' rules, so the measure is the browser's own bar again after a zoom (the resolution changes, it is re-measured).
 * On a part page (`atadas`: the pages an object is handed to) it also listens for `pagereveal`: when a view transition runs into the page from its parent (the home page, `/` or `/en/`),
 * `data-vonnan` is "be" on <html> until the transition has finished, then "ki" (src/site/asztal/resz.css: the page names its still for the object hand-off and shows it at once;
 * src/site/elet-futtat.ts skips the particle formation). Without the event or without a transition nothing is set and the formation runs as it always did. A view transition is
 * same-origin only, so the referrer's path is enough. Only there: every byte of the snippet lands on every page, the privacy notice's too (its size check).
 * Written on one line without spaces: the snippet is copied into every page as it is, and the privacy notice has a size check (scripts/check-privacy.mjs).
 */
function temaSzkript(papir: TemaPapir | null, atadas = false): string {
  if (papir) {
    // one line, no spaces: the snippet is copied into every page as it is
    return (
      `<script>(function(){var r=document.documentElement;r.classList.add('js');${temaResz(papir)}` +
      `try{if(CSS.supports('selector(::-webkit-scrollbar)')){var s=function(){var d=D.createElement('div');d.style.cssText='position:absolute;width:99px;height:9px;overflow:scroll;visibility:hidden';r.appendChild(d);var w=d.offsetWidth-d.clientWidth;r.removeChild(d);w>0?r.style.setProperty('--sav',w+'px'):r.style.removeProperty('--sav');r.toggleAttribute('data-sav',w>0)},z=function(){matchMedia('(resolution:'+devicePixelRatio+'dppx)').addEventListener('change',function(){s();z()},{once:true})};s();z()}}catch(e){}` +
      (atadas
        ? `addEventListener('pagereveal',function(e){var v=e.viewTransition;if(v&&D.referrer.replace(/^\\w+:\\/\\/[^/]+|\\?.*/g,'')==location.pathname.replace(/[^/]+\\/$/,'')){r.setAttribute('data-vonnan','be');v.finished.finally(function(){r.setAttribute('data-vonnan','ki')})}});`
        : '') +
      `})()</script>`
    )
  }
  const ervenyes = JSON.stringify(TEMA_ERTEKEK)
  return `<script>
      (function () {
        var r = document.documentElement
        r.classList.add('js')
        var t = null, p = null
        try { t = localStorage.getItem('${TEMA_KULCS}'); p = localStorage.getItem('${PALETTA_KULCS}') } catch (e) {}
        if (${ervenyes}.indexOf(t) < 0) t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'sotet' : 'vilagos'
        if (${JSON.stringify(PALETTAK)}.indexOf(p) < 0) p = '${PALETTA_ALAP}'
        r.setAttribute('data-tema', t)
        r.setAttribute('data-paletta', p)
      })()
    </script>`
}

/** The browser chrome's colour: the light paper (a page without script); the head snippet sets the theme's own paper before the first paint. */
function temaMetak(ertekek: TokenErtekek): string {
  return `<meta name="theme-color" content="${ertekek.papir}" />`
}

const FEJ_VEGE = /<\/head>/i
const JELZO = 'data-jel-fej'

/**
 * The shared head: the theme-color meta (site pages only: a demo keeps its own) and the theme snippet. `ertekek` is the light set; `sotet` the dark set's values, needed on a site page
 * (the snippet puts the dark paper into the theme-color meta); `atadas` on a part page, which an object is handed to (the `pagereveal` listener).
 */
export function jelFejResz(ertekek: TokenErtekek, oldal: boolean, sotet?: TokenErtekek, atadas = false): string {
  if (oldal && !sotet) throw new Error('jelFejResz: a site page needs the dark set too')
  const szkript = temaSzkript(oldal && sotet ? { vilagos: ertekek.papir, sotet: sotet.papir } : null, atadas).replace('<script>', `<script ${JELZO}>`)
  return (oldal ? `${temaMetak(ertekek)}\n    ` : '') + szkript
}

/**
 * Puts the shared head before </head> (the built demos). A page that already has it is returned as it is, so a build and a rebuild give the
 * same file. Throws without a </head>.
 */
export function jelFejjel(html: string, ertekek: TokenErtekek, oldal: boolean, sotet?: TokenErtekek): string {
  if (html.includes(JELZO)) return html
  if (!FEJ_VEGE.test(html)) throw new Error('jelFejjel: no </head> in the page')
  return html.replace(FEJ_VEGE, () => jelFejResz(ertekek, oldal, sotet) + '\n  </head>')
}

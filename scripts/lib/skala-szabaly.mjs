// The Rajzlap design system's scales (owner-approved plan of 2026-12-15; DESIGN.md): every font size and every line width of the site's stylesheets comes from the tokens of
// src/site/rendszer.css, and the tokens themselves hold exactly the scales. Used by scripts/check-skala.mjs; tested by scripts/skala-szabaly.test.mjs.

/** The eleven type styles and their sizes in px of the reference sheet; cim-1 also has its phone size (30 px under 1100 px). */
export const BETU = { 'cim-1': [48, 30], 'cim-2': [25], 'cim-3': [19], 'torzs-l': [17], torzs: [15], 'torzs-xs': [14], 'torzs-s': [13], 'mono-ar': [30], 'mono-ballon': [13], 'mono-meret': [12], 'mono-kod': [11] }
/** The lines: the ISO 128 √2 series (four steps) and the focus ring. */
export const VONAL = { hajszal: 0.7, vekony: 1, kozep: 1.4, vastag: 2, fokusz: 1.5 }

const STILUS = Object.keys(BETU).join('|')
const MERET_TOKEN = new RegExp(`^var\\(--(?:${STILUS})-meret\\)$`)
const VONAL_TOKEN = new RegExp(`var\\(--vonal-(?:${Object.keys(VONAL).join('|')})\\)`, 'g')
/** Properties that draw a line (their length is a line width). */
const VONAL_TULAJDONSAG = /^(?:stroke-width|border|border-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?(?:-width)?|border-width|outline|outline-width|text-decoration-thickness|column-rule(?:-width)?)$/

const vakit = (t) => t.replace(/[^\n]/g, ' ')

/** Blank out comments and quoted strings, keeping offsets and newlines. */
function tisztit(css) {
  return css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, vakit).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, vakit)
}

/** Every declaration of the CSS with its property, value, enclosing selector (the innermost rule's prelude) and 1-based line. */
export function deklaraciok(css) {
  const text = tisztit(css)
  const ki = []
  const verem = []
  let start = 0
  const sorAt = (i) => text.slice(0, i).split('\n').length
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '{') {
      verem.push(text.slice(start, i).trim().replace(/\s+/g, ' '))
      start = i + 1
    } else if (c === ';' || c === '}') {
      const resz = text.slice(start, i)
      const kettospont = resz.indexOf(':')
      if (verem.length && kettospont > 0 && !/^\s*@/.test(resz)) {
        const tul = resz.slice(0, kettospont).trim().toLowerCase()
        if (/^-?-?[a-z0-9-]+$/.test(tul)) {
          const elotte = resz.length - resz.trimStart().length
          ki.push({ tulajdonsag: tul, ertek: resz.slice(kettospont + 1).replace(/!important/, '').trim(), szelektor: verem[verem.length - 1], sor: sorAt(start + elotte) })
        }
      }
      if (c === '}') verem.pop()
      start = i + 1
    }
  }
  return ki
}

/** The scale errors of one stylesheet of the site (not the token file): font sizes not from a type token, line widths not from a line token. */
export function skalaHibak(css, fajl = 'css') {
  const hibak = []
  for (const { tulajdonsag, ertek, szelektor, sor } of deklaraciok(css)) {
    // The scrollbar's parts use borders as padding around the thumb, at the measured width of the browser's own bar: not lines (muhely.css).
    if (szelektor.includes('::-webkit-scrollbar')) continue
    if (tulajdonsag === 'font-size') {
      if (!MERET_TOKEN.test(ertek) && ertek !== 'inherit') hibak.push(`${fajl}:${sor}: font-size ${ertek} is not a type token (var(--<style>-meret), src/site/rendszer.css)`)
    } else if (VONAL_TULAJDONSAG.test(tulajdonsag)) {
      // the colour of a line (color-mix(), a gradient, …) is not its width: such functions are dropped; calc(), min(), max() and clamp() stay, so a computed width is caught
      const maradek = ertek
        .replace(VONAL_TOKEN, '')
        .replace(/var\(--[a-z0-9-]+\)/g, '')
        .replace(/\b(?!(?:calc|min|max|clamp)\()[a-z-]+\((?:[^()]|\([^()]*\))*\)/g, '')
      const hossz = /(?<![\w.#-])(?:\d*\.)?\d+(?:px|em|rem|%|pt)?(?![\w%])/g
      for (const [m] of maradek.matchAll(hossz)) {
        if (Number.parseFloat(m) !== 0) hibak.push(`${fajl}:${sor}: ${tulajdonsag} ${ertek}: the width ${m} is not a line token (var(--vonal-…), src/site/rendszer.css)`)
      }
      if (/\b(?:thin|medium|thick)\b/.test(maradek)) hibak.push(`${fajl}:${sor}: ${tulajdonsag} ${ertek}: a keyword width is not a line token`)
      const masVar = [...ertek.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]).filter((n) => !n.startsWith('vonal-'))
      if (tulajdonsag === 'stroke-width' || tulajdonsag.endsWith('-width') || tulajdonsag === 'text-decoration-thickness') {
        for (const n of masVar) hibak.push(`${fajl}:${sor}: ${tulajdonsag} var(--${n}) is not a line token`)
      }
    }
  }
  return hibak
}

/** The token file's own errors: the eleven styles with exactly their sizes (as calc(N * var(--k))), the five lines with exactly their widths. */
export function tokenHibak(css, fajl = 'src/site/rendszer.css') {
  const hibak = []
  const meretek = new Map()
  const vonalak = new Map()
  for (const { tulajdonsag, ertek, sor } of deklaraciok(css)) {
    let m
    if ((m = /^--([a-z0-9-]+)-meret$/.exec(tulajdonsag))) {
      const n = /^calc\(\s*(\d+(?:\.\d+)?)\s*\*\s*var\(--k\)\s*\)$/.exec(ertek)
      if (!n) hibak.push(`${fajl}:${sor}: --${m[1]}-meret must be calc(<px of the sheet> * var(--k)), is ${ertek}`)
      else meretek.set(m[1], [...(meretek.get(m[1]) ?? []), Number(n[1])])
    } else if ((m = /^--vonal-([a-z]+)$/.exec(tulajdonsag))) {
      vonalak.set(m[1], ertek)
    }
  }
  for (const [stilus, ertekek] of meretek) {
    if (!(stilus in BETU)) hibak.push(`${fajl}: --${stilus}-meret is not one of the eleven type styles`)
    else for (const v of ertekek) if (!BETU[stilus].includes(v)) hibak.push(`${fajl}: --${stilus}-meret is ${v}, the style's size is ${BETU[stilus].join(' or ')}`)
  }
  for (const stilus of Object.keys(BETU)) if (!meretek.has(stilus)) hibak.push(`${fajl}: the type style ${stilus} is missing`)
  for (const [nev, px] of Object.entries(VONAL)) {
    const ertek = vonalak.get(nev)
    if (ertek === undefined) hibak.push(`${fajl}: the line --vonal-${nev} is missing`)
    else if (Number.parseFloat(ertek) !== px || !/^\d*\.?\d+px$/.test(ertek)) hibak.push(`${fajl}: --vonal-${nev} is ${ertek}, the scale says ${px}px`)
  }
  for (const nev of vonalak.keys()) if (!(nev in VONAL)) hibak.push(`${fajl}: --vonal-${nev} is not one of the five lines`)
  return hibak
}

/** Presentation attributes in markup sources (TS/TSX): a stroke width or font size typed into an SVG attribute bypasses the scales. */
export function jelolesHibak(forras, fajl = 'ts') {
  const hibak = []
  const re = /\b(stroke-width|strokeWidth|font-size|fontSize)\s*[=:]\s*["'{]/g
  for (const m of forras.matchAll(re)) hibak.push(`${fajl}:${forras.slice(0, m.index).split('\n').length}: ${m[1]} in markup: use a class with a token (src/site/rendszer.css)`)
  return hibak
}

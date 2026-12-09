import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

// The glass of the desktop world (src/site/vilag-fooldal/uveg.css): the four text tokens on the translucent fill keep 4.5:1 (WCAG 2.x AA) over the worst backdrops the world puts under the three
// kinds of glass: the docked label (`kartya`), the markers' tags (`cimke`) and the Téma menu (`menu`). The fill is `--lap` at the element's alpha over a backdrop colour that the glass has first blurred,
// saturated and then shifted in tone by `--uveg-licht` (a brightness: below 1 in the dark themes, above 1 in the light ones, so the world's brightest, respectively darkest, spot under the text is
// pulled toward the fill and the fill can be as translucent as it is). The alphas, the brightness and the tokens are READ from the files; the backdrops are measured values.
//
// The backdrops: on 2026-12-08/09, captures of the world per palette and theme (the label, the markers and the bar hidden; SwiftShader), blurred with the element's own blur (26 px, 18 px, 26 px),
// saturated 1.7, and then the brightest pixel, the darkest pixel and the pixel that is the worst for each text colour (at the chosen alpha and at 8 points lower, with the dark themes' brightness .72 and .6 and the light themes' 1.06 and 1) of all. The regions: `kartya` the
// column the docked label covers (x 16-358, y 72-560 at 1366 x 768; 12-26 scroll positions); `cimke` where tags can lie (x 380-1240, y 80-740) in the frames from scroll position 0.33 on, where the
// stops that have tags (Munkák 0.52, Bizalom 0.73) and the flights toward them are, 11 frames; `menu` the panel under the Téma key (x 940-1340, y 56-330), all 16 frames, hero included (it opens
// anywhere). The colours below are BEFORE the brightness. If the blur, the saturation, the picture of the world or the regions change, measure again and update this table; a change of the alphas,
// the brightness or the tokens is caught here without it, and so is a change of the blur or the saturation in the CSS (the last test).
const BACKDROPS = {
  'aranypor-sotet': {
    kartya: ['#0A0703', '#B6A777'],
    cimke: ['#0B0804', '#B7B0A2'],
    menu: ['#0A0703', '#DCC660', '#DCC662'],
  },
  'aranypor-vilagos': {
    kartya: ['#A79D8A', '#F8F0DD'],
    cimke: ['#C99B52', '#F8F0DD'],
    menu: ['#503605', '#503607', '#F8F0DD'],
  },
  'cianotipia-sotet': {
    kartya: ['#000E22', '#5B6578'],
    cimke: ['#010D23', '#B6B0A7'],
    menu: ['#000E22', '#EAB03D'],
  },
  'cianotipia-vilagos': {
    kartya: ['#92A0AD', '#ECF2EE'],
    cimke: ['#B4B1A8', '#ECF2EE', '#F49F6E', '#F69F6E'],
    menu: ['#7F4104', '#ECF2EE'],
  },
  'smaragd-sotet': {
    kartya: ['#000D08', '#008B51'],
    cimke: ['#010E09', '#B5B0A4'],
    menu: ['#000D08', '#72DBC0'],
  },
  'smaragd-vilagos': {
    kartya: ['#8EA49A', '#EAF4EC'],
    cimke: ['#54BF8F', '#5EBD8B', '#EAF4EC'],
    menu: ['#065032', '#EAF4EC'],
  },
}

/** The custom property each element reads its alpha from. */
const ALFA = { kartya: '--uveg-alfa', cimke: '--uveg-alfa-cimke', menu: '--uveg-alfa-menu' }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const jelCss = fs.readFileSync(path.join(root, 'src/site/fooldal/jel-tokens.css'), 'utf8')
const uvegCss = fs.readFileSync(path.join(root, 'src/site/vilag-fooldal/uveg.css'), 'utf8')

const SEL = {
  aranypor: { vilagos: ':root:not([data-tema="sotet"]),:root [data-tema="vilagos"]{', sotet: ':root[data-tema="sotet"],:root [data-tema="sotet"]{' },
  cianotipia: { vilagos: ':root[data-paletta="cianotipia"]:not([data-tema="sotet"]),:root[data-paletta="cianotipia"] [data-tema="vilagos"]{', sotet: ':root[data-paletta="cianotipia"][data-tema="sotet"],:root[data-paletta="cianotipia"] [data-tema="sotet"]{' },
  smaragd: { vilagos: ':root[data-paletta="smaragd"]:not([data-tema="sotet"]),:root[data-paletta="smaragd"] [data-tema="vilagos"]{', sotet: ':root[data-paletta="smaragd"][data-tema="sotet"],:root[data-paletta="smaragd"] [data-tema="sotet"]{' },
}
function token(palette, tema, name) {
  const start = jelCss.indexOf(SEL[palette][tema])
  assert.ok(start >= 0, `${palette} ${tema} block in jel-tokens.css`)
  const block = jelCss.slice(start + SEL[palette][tema].length, jelCss.indexOf('}', start))
  const m = new RegExp(`--${name}:(#[0-9a-f]{6});`, 'i').exec(block)
  assert.ok(m, `--${name} in ${palette} ${tema}`)
  return m[1]
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The rule block of uveg.css that sets the glass custom properties of a theme: the light default, the explicit dark theme, and the system-dark fallback. */
const BLOCK = {
  vilagos: /:root\.vilag-var\s*\{([^}]*--uveg-alfa:[^}]*)\}/,
  sotet: /:root\.vilag-var\[data-tema='sotet'\]\s*\{([^}]*--uveg-alfa:[^}]*)\}/,
  rendszer: /prefers-color-scheme: dark\)\s*\{\s*:root\.vilag-var:not\(\[data-tema\]\)\s*\{([^}]*--uveg-alfa:[^}]*)\}/,
}
/** A number written in uveg.css for a theme: `62%` is 0.62, `0.72` is 0.72. */
function value(theme, name) {
  const block = BLOCK[theme].exec(uvegCss)
  assert.ok(block, `the ${theme} custom property block in uveg.css`)
  const m = new RegExp(`${name}:\\s*([\\d.]+)(%?)`).exec(block[1])
  assert.ok(m, `${name} in the ${theme} block of uveg.css`)
  return m[2] ? Number(m[1]) / 100 : Number(m[1])
}

test('the system-dark fallback of uveg.css uses the dark values', () => {
  for (const name of [...Object.values(ALFA), '--uveg-licht']) assert.equal(value('rendszer', name), value('sotet', name), name)
})

test('the dark themes darken and the light themes lighten the backdrop, and every alpha leaves the glass translucent', () => {
  assert.ok(value('sotet', '--uveg-licht') < 1, 'dark: brightness below 1')
  assert.ok(value('vilagos', '--uveg-licht') > 1, 'light: brightness above 1')
  for (const theme of ['sotet', 'vilagos']) for (const name of Object.values(ALFA)) assert.ok(value(theme, name) <= 0.9, `${name} (${theme}) leaves some of the world through`)
})

for (const [combo, elements] of Object.entries(BACKDROPS)) {
  const [palette, tema] = combo.split('-')
  for (const [element, backdrops] of Object.entries(elements)) {
    test(`glass fill: text tokens keep 4.5:1 over the measured worst backdrops (${palette}, ${tema}, ${element})`, () => {
      const a = value(tema, ALFA[element])
      const b = value(tema, '--uveg-licht')
      const lap = rgb(token(palette, tema, 'lap'))
      for (const back of backdrops) {
        const shifted = rgb(back).map((v) => Math.min(255, v * b))
        const fill = lap.map((v, i) => a * v + (1 - a) * shifted[i])
        for (const name of ['tinta', 'tinta-halk', 'kezel', 'jel-szoveg']) {
          const c = contrast(rgb(token(palette, tema, name)), fill)
          assert.ok(c >= 4.5, `--${name} on the ${element} glass over ${back} at ${Math.round(a * 100)} %, brightness ${b}: ${c.toFixed(2)}:1`)
        }
      }
    })
  }
}

test('the rules read the tokens, and the blur and saturation are the ones the backdrops were measured with', () => {
  const rule = (selector) => {
    const i = uvegCss.indexOf(selector)
    assert.ok(i >= 0, `${selector} in uveg.css`)
    return uvegCss.slice(i, uvegCss.indexOf('}', uvegCss.indexOf('box-shadow', i)))
  }
  const kartya = rule(":root.vilag-var .vf-cimke[data-cimke='be']:not(#nyitas):not([data-cimke-lemez]):not([data-cimke-urlap]) {")
  const cimke = rule(':root.vilag-var .vf-jelolo-cimke {')
  const menu = rule(':root.vilag-var:not(.vf-folyam) .vsav .tmenu {')
  for (const [name, css, blur, alfa] of [['kartya', kartya, 26, '--uveg-alfa'], ['cimke', cimke, 18, '--uveg-alfa-cimke'], ['menu', menu, 26, '--uveg-alfa-menu']]) {
    assert.ok(css.includes(`blur(${blur}px) saturate(1.7) brightness(var(--uveg-licht))`), `${name}: blur(${blur}px) saturate(1.7) brightness(var(--uveg-licht))`)
    assert.ok(css.includes(`var(--lap) var(${alfa})`), `${name}: fill is --lap at var(${alfa})`)
  }
})

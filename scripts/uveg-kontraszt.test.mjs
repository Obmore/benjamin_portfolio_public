import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

// The glass of the desktop world (src/site/vilag-fooldal/uveg.css): the four text tokens on the translucent label fill keep 4.5:1 (WCAG 2.x AA) over the worst backdrops the world puts under
// the label. The fill is `--lap` at the alpha written in uveg.css over a backdrop colour; the alpha and the tokens are READ from the files, the backdrops are measured values.
//
// The backdrops: on 2026-12-08, 12-26 captures of the world under the docked label's area per palette and theme (the label hidden, the camera at evenly spaced scroll positions, SwiftShader),
// blurred with the label's own 26 px blur, saturated 1.7 and brightened 1.06 as its backdrop-filter does, then the brightest and the darkest pixel of all (and the pixel that is the worst for
// each text colour: here they coincide with those two). Dark themes: the brightest is what hurts; light themes: the darkest. If the label's blur, saturation or brightness changes, or the world's picture
// changes a lot (new colours, a brighter scene), measure again and update this table; a change of the tokens or of the alpha is caught here without it.
const BACKDROPS = {
  'aranypor-sotet': ['#0B0704', '#C1B17F'],
  'aranypor-vilagos': ['#B1A692', '#FFFEEA'],
  'cianotipia-sotet': ['#000E24', '#616B7F'],
  'cianotipia-vilagos': ['#9BA9B6', '#FBFFFC'],
  'smaragd-sotet': ['#000E09', '#009356'],
  'smaragd-vilagos': ['#97AEA3', '#F8FFFA'],
}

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

/** The alpha (a fraction) the dark and the light themes use, read from the custom property rules of uveg.css. */
function alfa(tema) {
  const re = tema === 'sotet' ? /:root\.vilag-var\[data-tema='sotet'\]\s*\{[^}]*--uveg-alfa:\s*(\d+)%/ : /:root\.vilag-var\s*\{[^}]*--uveg-alfa:\s*(\d+)%/
  const m = re.exec(uvegCss)
  assert.ok(m, `--uveg-alfa of the ${tema} theme in uveg.css`)
  return Number(m[1]) / 100
}

test('the system-dark fallback of uveg.css uses the dark alpha', () => {
  const m = /prefers-color-scheme: dark\)\s*\{\s*:root\.vilag-var:not\(\[data-tema\]\)\s*\{[^}]*--uveg-alfa:\s*(\d+)%/.exec(uvegCss)
  assert.ok(m, 'the system-dark block')
  assert.equal(Number(m[1]) / 100, alfa('sotet'))
})

for (const [combo, backdrops] of Object.entries(BACKDROPS)) {
  const [palette, tema] = combo.split('-')
  test(`glass fill: text tokens keep 4.5:1 over the measured worst backdrops (${palette}, ${tema})`, () => {
    const a = alfa(tema)
    const lap = rgb(token(palette, tema, 'lap'))
    for (const back of backdrops) {
      const fill = lap.map((v, i) => a * v + (1 - a) * rgb(back)[i])
      for (const name of ['tinta', 'tinta-halk', 'kezel', 'jel-szoveg']) {
        const c = contrast(rgb(token(palette, tema, name)), fill)
        assert.ok(c >= 4.5, `--${name} on the glass over ${back} at ${Math.round(a * 100)} %: ${c.toFixed(2)}:1`)
      }
    }
  })
}

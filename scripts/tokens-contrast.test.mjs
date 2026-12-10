import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

// WCAG 2.x contrast of the colour pairs the site relies on, computed from src/site/fooldal/jel-tokens.css (the values are read, not copied).

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const channel = (hex, i) => {
  const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2)
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

test('the type token: Archivo only, no other family in the stack', () => {
  const fonts = fs.readFileSync(path.join(root, 'src/site/fonts.css'), 'utf8')
  assert.match(fonts, /--font-sans:\s*"Archivo", "Archivo Fallback"/)
  assert.doesNotMatch(fonts, /DM Sans|JetBrains|--font-mono/)
})

const jelCss = fs.readFileSync(path.join(root, 'src/site/fooldal/jel-tokens.css'), 'utf8')
// The three palettes: Aranypor is the base rule of the token file, the others are the same rule under html[data-paletta].
const PALETTAK = ['aranypor', 'cianotipia', 'smaragd']
const LIGHT_SEL = {
  aranypor: ':root:not([data-tema="sotet"]),:root [data-tema="vilagos"]{',
  ...Object.fromEntries(PALETTAK.slice(1).map((p) => [p, `:root[data-paletta="${p}"]:not([data-tema="sotet"]),:root[data-paletta="${p}"] [data-tema="vilagos"]{`])),
}
const DARK_SEL = {
  aranypor: ':root[data-tema="sotet"],:root [data-tema="sotet"]{',
  ...Object.fromEntries(PALETTAK.slice(1).map((p) => [p, `:root[data-paletta="${p}"][data-tema="sotet"],:root[data-paletta="${p}"] [data-tema="sotet"]{`])),
}
/** The text of the (first) rule block that starts with the selector, without its braces. */
function ruleBlock(selector, label) {
  const start = jelCss.indexOf(selector)
  assert.ok(start >= 0, `${label} is in jel-tokens.css`)
  return jelCss.slice(start + selector.length, jelCss.indexOf('}', start))
}
function jelToken(theme, name, palette = 'aranypor') {
  const block = ruleBlock(theme === 'light' ? LIGHT_SEL[palette] : DARK_SEL[palette], `the ${theme} token block of ${palette}`)
  const match = new RegExp(`--${name}:(#[0-9a-f]{6});`, 'i').exec(block)
  assert.ok(match, `--${name} is a #rrggbb token in the ${theme} block of ${palette} in jel-tokens.css`)
  return match[1].toLowerCase()
}
const forPalettes = (fn) => { for (const palette of PALETTAK) fn(palette) }

// [label, foreground, background, minimum]: 4.5 for text, 3 for graphics (the three pens are lines and markers, never text).
const JEL_PAIRS = [
  ['ink on paper', 'tinta', 'papir', 4.5],
  ['ink on the light sheet', 'tinta', 'lap', 4.5],
  ['soft ink on paper', 'tinta-halk', 'papir', 4.5],
  ['soft ink on the light sheet', 'tinta-halk', 'lap', 4.5],
  ['link blue as text on paper', 'kezel', 'papir', 4.5],
  ['link blue as text on the light sheet', 'kezel', 'lap', 4.5],
  ['the signal button: its text on the signal pen', 'jel-tinta', 'jel', 4.5],
  ['signal pen as small text on paper (the kicker, the stops\' numbers)', 'jel-szoveg', 'papir', 4.5],
  ['signal pen as small text on the second paper', 'jel-szoveg', 'papir-2', 4.5],
  ['signal pen as small text on the light sheet', 'jel-szoveg', 'lap', 4.5],
  ['signal pen on paper', 'jel', 'papir', 3],
  ['signal pen on the light sheet', 'jel', 'lap', 3],
  ['blue pen on paper', 'kezel', 'papir', 3],
  ['green pen on paper', 'be', 'papir', 3],
  ['green pen on the light sheet', 'be', 'lap', 3],
]
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    for (const [label, fg, bg, min] of JEL_PAIRS) {
      test(`contrast (${palette}, ${theme}): ${label} (--${fg} on --${bg}) is at least ${min}`, () => {
        const ratio = contrast(jelToken(theme, fg, palette), jelToken(theme, bg, palette))
        assert.ok(ratio >= min, `${jelToken(theme, fg, palette)} on ${jelToken(theme, bg, palette)} is ${ratio.toFixed(2)}`)
      })
    }
  }
})

// The text selection (src/site/keret.css): the signal pen at N % over the page, the ink as its text colour. The share N is read from the rule, so changing it re-runs this test with the new value;
// the pen is composited over the paper and over the light sheet (a panel), in sRGB as the browser mixes it.
const keretForras = fs.readFileSync(path.join(root, 'src/site/keret.css'), 'utf8')
const selectionRule = /::selection\s*\{\s*background:\s*color-mix\(in srgb,\s*var\(--jel\)\s*(\d+)%,\s*transparent\);\s*color:\s*var\(--tinta\);\s*\}/.exec(keretForras)
test('the selection rule is the signal pen over transparent under the ink, from tokens only', () => {
  assert.ok(selectionRule, 'keret.css has the ::selection rule in this exact form')
  const share = Number(selectionRule[1])
  assert.ok(share >= 20 && share <= 60, `${share} % is a tint, not a fill`)
})
const rgbOf = (hex) => [0, 1, 2].map((i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16))
const hexOf = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mixOver = (pen, under, share) => hexOf(rgbOf(pen).map((v, i) => v * share + rgbOf(under)[i] * (1 - share)))
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    for (const under of ['papir', 'lap']) {
      test(`contrast (${palette}, ${theme}): the selected ink (--tinta) on the selection over --${under} is at least 4.5`, () => {
        const share = Number(selectionRule[1]) / 100
        const bg = mixOver(jelToken(theme, 'jel', palette), jelToken(theme, under, palette), share)
        const ratio = contrast(jelToken(theme, 'tinta', palette), bg)
        assert.ok(ratio >= 4.5, `${jelToken(theme, 'tinta', palette)} on ${bg} is ${ratio.toFixed(2)}`)
      })
    }
  }
})

// ---- The palettes: exactly these twelve values per theme, in the stored-choice rule. Cianotípia is the owner's
// choice of 2026-11-30 (replacing Grafit) and keeps its values; Aranypor (the default) and Smaragd are the 2026-12-02 additions. The dark --lap of Cianotípia is #16253B so the
// separation test below keeps its bound. ----
const PALETTE_ERTEKEK = {
  aranypor: {
    light: { papir: '#f5f0e5', 'papir-2': '#ece5d6', lap: '#fbf8f0', oldal: '#dcd2bc', tinta: '#1d170e', 'tinta-halk': '#5a5140', jel: '#a06a00', 'jel-forro': '#b5790a', 'jel-szoveg': '#865903', 'jel-tinta': '#ffffff', kezel: '#1d4fa8', be: '#0b7a5a' },
    dark: { papir: '#0c0a08', 'papir-2': '#15110c', lap: '#282015', oldal: '#3e301e', tinta: '#f4ecdd', 'tinta-halk': '#bbaf99', jel: '#f2b84b', 'jel-forro': '#ffd98a', 'jel-szoveg': '#f2b84b', 'jel-tinta': '#1e1405', kezel: '#9cc4f5', be: '#7bd8b0' },
  },
  cianotipia: {
    light: { papir: '#eef1ef', 'papir-2': '#e3e8e7', lap: '#f9fbfa', oldal: '#cfd8da', tinta: '#0a1a33', 'tinta-halk': '#425268', jel: '#d2430f', 'jel-forro': '#b7580a', 'jel-szoveg': '#aa3b16', 'jel-tinta': '#ffffff', kezel: '#1d46b8', be: '#0b7466' },
    dark: { papir: '#07111f', 'papir-2': '#0d1a2c', lap: '#16253b', oldal: '#22354f', tinta: '#e5eef8', 'tinta-halk': '#a8b9cf', jel: '#ff7a45', 'jel-forro': '#ffb55e', 'jel-szoveg': '#ff7a45', 'jel-tinta': '#1b0c06', kezel: '#86b8ff', be: '#4ed2b4' },
  },
  smaragd: {
    light: { papir: '#edf3ee', 'papir-2': '#e0eae3', lap: '#f8fbf9', oldal: '#cbd8cf', tinta: '#0a2018', 'tinta-halk': '#425a4e', jel: '#0b7a4a', 'jel-forro': '#0f9d6b', 'jel-szoveg': '#0b6840', 'jel-tinta': '#ffffff', kezel: '#1b4fb5', be: '#0b6e80' },
    dark: { papir: '#06100d', 'papir-2': '#0c1a15', lap: '#142921', oldal: '#22443a', tinta: '#e3f1ea', 'tinta-halk': '#9fb8ac', jel: '#3ee0a0', 'jel-forro': '#9bf5cf', 'jel-szoveg': '#3ee0a0', 'jel-tinta': '#03150e', kezel: '#7cc4ff', be: '#b6f26b' },
  },
}
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    test(`B1: the ${theme} block of ${palette} in jel-tokens.css holds exactly its palette`, () => {
      for (const [name, hex] of Object.entries(PALETTE_ERTEKEK[palette][theme])) assert.equal(jelToken(theme, name, palette), hex, `--${name}`)
      assert.equal(Object.keys(PALETTE_ERTEKEK[palette][theme]).length, 12)
    })
  }
  test(`B1: ${palette}'s dark rule carries no grain tile (a display has no fibre) and its light rule carries the tile`, () => {
    const dark = ruleBlock(DARK_SEL[palette], palette)
    assert.match(dark, /--grain:none;/, 'dark rule: --grain is none')
    assert.ok(!/grain-d|data:image/.test(dark), 'dark rule: no tile')
    assert.match(ruleBlock(LIGHT_SEL[palette], palette), /--grain:var\(--grain-l\);/)
  })
  test(`B1: the picker's swatch of ${palette} shows its night paper, signal and link blue`, () => {
    const sw = ruleBlock(`.tmenu-sw[data-paletta="${palette}"]{`, `the swatch of ${palette}`)
    const d = PALETTE_ERTEKEK[palette].dark
    assert.equal(sw.toLowerCase(), `--sw-a:${d.papir};--sw-b:${d.jel};--sw-c:${d.kezel};`)
  })
})
test('B1: the system-dark media rule carries the default palette\'s dark values, and only the default has one (a page with script always has data-tema)', () => {
  const at = jelCss.indexOf('@media (prefers-color-scheme: dark){:root:not([data-tema]){')
  assert.ok(at >= 0, 'the media rule exists')
  const media = jelCss.slice(at, jelCss.indexOf('}}', at))
  for (const [name, hex] of Object.entries(PALETTE_ERTEKEK.aranypor.dark)) assert.ok(new RegExp(`--${name}:${hex};`, 'i').test(media), `--${name} ${hex} in the media rule`)
  assert.match(media, /--grain:none;/)
  assert.equal(jelCss.split('@media (prefers-color-scheme: dark)').length - 1, 2, 'one media rule for the tokens and one for color-scheme')
  assert.ok(!/@media[^{]*\{:root\[data-paletta/.test(jelCss), 'no palette rule is wrapped in a media query of the system theme')
})
test('B1: the base rules do not name a palette and every other palette\'s selector does (so the base is the default and nothing else)', () => {
  assert.ok(!LIGHT_SEL.aranypor.includes('data-paletta') && !DARK_SEL.aranypor.includes('data-paletta'))
  for (const palette of PALETTAK.slice(1)) for (const sel of [LIGHT_SEL, DARK_SEL]) assert.ok(sel[palette].includes(`data-paletta="${palette}"`))
  assert.ok(!jelCss.includes('--grain-d'), 'the dark tile is not defined at all')
})
// The price plate of the record panel stands on --papir-2: ink and soft ink read on it in both themes of every palette.
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    for (const fg of ['tinta', 'tinta-halk']) {
      test(`B2 (${palette}, ${theme}): the price plate's --${fg} on --papir-2 is at least 4.5`, () => {
        const ratio = contrast(jelToken(theme, fg, palette), jelToken(theme, 'papir-2', palette))
        assert.ok(ratio >= 4.5, `${ratio.toFixed(2)}`)
      })
    }
  }
})
test('B1: the P3 pens of Cianotípia carry its values (the other palettes have none: their pens are sRGB)', () => {
  assert.ok(jelCss.includes('--jel:oklch(0.58 0.21 37);--jel-forro:oklch(0.57 0.16 51);'))
  assert.ok(jelCss.includes('--jel:oklch(0.73 0.20 41);--jel-forro:oklch(0.83 0.15 68);'))
  assert.equal(jelCss.split('oklch(0.5 0.1 100)').length - 1, 1, 'one @supports block')
  assert.equal(jelCss.split('@media (color-gamut: p3)').length - 1, 1, 'one gamut block')
})

// B2: the pairs of 08 1.2 on the faces the home page draws (the four tight ones first); text 4.5, lines and controls 3
const PAIRS_12 = [
  ['dark', 'jel', 'oldal', 3], ['dark', 'kezel', 'oldal', 4.5], ['light', 'tinta-halk', 'oldal', 4.5], ['light', 'jel', 'oldal', 3],
  ['light', 'tinta', 'papir-2', 4.5], ['dark', 'tinta', 'oldal', 4.5], ['light', 'tinta-halk', 'papir-2', 4.5], ['dark', 'tinta-halk', 'oldal', 4.5],
  ['light', 'kezel', 'oldal', 4.5], ['dark', 'kezel', 'papir-2', 4.5], ['dark', 'be', 'oldal', 3], ['dark', 'jel-forro', 'lap', 3], ['light', 'jel-forro', 'lap', 3],
]
forPalettes((palette) => {
  for (const [theme, fg, bg, min] of PAIRS_12) {
    test(`B2 (${palette}, ${theme}): --${fg} on --${bg} is at least ${min}`, () => {
      const ratio = contrast(jelToken(theme, fg, palette), jelToken(theme, bg, palette))
      assert.ok(ratio >= min, `${ratio.toFixed(2)}`)
    })
  }
  test(`B2 (${palette}): dark faces keep their separation (lap on papir, oldal on lap)`, () => {
    assert.ok(contrast(jelToken('dark', 'lap', palette), jelToken('dark', 'papir', palette)) >= 1.22)
    assert.ok(contrast(jelToken('dark', 'oldal', palette), jelToken('dark', 'lap', palette)) >= 1.22)
  })
})

// S11 (Rétegek): the depth face of a sheet n levels behind the front is color-mix(in oklab, --lap (100% - n * step), target): the target is --papir in the dark theme (30 % a level) and --tinta in the light (9 %), declared in
// src/site/retegek/retegek.css. --tinta-halk reads on both faces (n = 1, 2) in both themes at 4.5 or more.
const retegekCss = fs.readFileSync(path.join(root, 'src/site/retegek/retegek.css'), 'utf8')
const srgb = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const unsrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const toOklab = (hex) => {
  const [r, g, b] = [0, 1, 2].map((i) => srgb(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const fromOklab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, unsrgb(c))) * 255).toString(16).padStart(2, '0')).join('')
}
const mixOklab = (a, b, pa) => { const A = toOklab(a), B = toOklab(b); return fromOklab(A.map((v, i) => v * pa + B[i] * (1 - pa))) }
const DEPTH = { light: { target: 'tinta', step: 0.09 }, dark: { target: 'papir', step: 0.3 } }
test('S11: the depth mix declared in retegek.css is the ruled one (dark: --papir, 30 %; light: --tinta, 9 %)', () => {
  assert.match(retegekCss, /:root \{[^}]*--mixt: var\(--tinta\); --mixp: 9%;/)
  assert.match(retegekCss, /:root\[data-tema="sotet"\] \{ --mixt: var\(--papir\); --mixp: 30%; \}/)
  assert.match(retegekCss, /color-mix\(in oklab, var\(--lap\) calc\(100% - var\(--n\) \* var\(--mixp\)\), var\(--mixt\)\)/)
})
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    for (const n of [1, 2]) {
      test(`S11 (${palette}, ${theme}): --tinta-halk on the depth face of level ${n} is at least 4.5`, () => {
        const face = mixOklab(jelToken(theme, 'lap', palette), jelToken(theme, DEPTH[theme].target, palette), 1 - n * DEPTH[theme].step)
        const ratio = contrast(jelToken(theme, 'tinta-halk', palette), face)
        assert.ok(ratio >= 4.5, `${face}: ${ratio.toFixed(2)}`)
      })
    }
  }
})

// The subpages' ground (src/site/aloldal/aloldal.css, concept B 2026-12-07; it replaced the /munkaim/ halo of UI PR 1): the signal pen's glow over the paper, with the bokeh discs of
// the same sheet on top. Text stands anywhere on it, so the soft ink, the ink, the link blue and the accent word (the pen as large type, 3:1) are held on the strongest face: the glow
// at its full strength over the darker paper of the two, with the densest disc stacked on it, in both themes of every palette.
const munkaimCss = fs.readFileSync(path.join(root, 'src/site/munkaim.css'), 'utf8')
const aloldalCss = fs.readFileSync(path.join(root, 'src/site/aloldal/aloldal.css'), 'utf8')
const talajSzam = (rule, name) => {
  const m = new RegExp(`${rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*--${name}: ([.\\d]+)%?;`).exec(aloldalCss)
  assert.ok(m, `${rule} sets --${name} in aloldal.css`)
  return Number(m[1])
}
const talaj = Object.fromEntries(['light', 'dark'].map((theme) => {
  const rule = theme === 'light' ? ':root' : ':root[data-tema="sotet"]'
  return [theme, { izzas: talajSzam(rule, 'vk-izzas') / 100, boke: talajSzam(rule, 'vk-boke') }]
}))
const over = (fg, bg, alpha) => '#' + [0, 1, 2].map((i) => Math.round(parseInt(fg.slice(1 + i * 2, 3 + i * 2), 16) * alpha + parseInt(bg.slice(1 + i * 2, 3 + i * 2), 16) * (1 - alpha)).toString(16).padStart(2, '0')).join('')
test('ground: the glow is drawn from the theme number, the system dark rule repeats the stored dark choice, and the bokeh discs are at most 14 %', () => {
  assert.match(aloldalCss, /color-mix\(in srgb, var\(--jel\) var\(--vk-izzas\), transparent\)/)
  for (const name of ['vk-izzas', 'vk-boke']) assert.equal(talajSzam(':root:not([data-tema])', name), talajSzam(':root[data-tema="sotet"]', name), name)
  // every disc of the ground's ::after (both lists: the wide and the upright screen), the pen's share of each
  const discs = [...aloldalCss.matchAll(/\.al-talaj::after \{[^}]*\}/g)].flatMap((m) => [...m[0].matchAll(/radial-gradient\(circle [^,]+, color-mix\(in srgb, var\(--jel\) ([.\d]+)%, transparent\)/g)].map((d) => Number(d[1])))
  assert.ok(discs.length >= 10, `the discs are found (${discs.length})`)
  assert.ok(Math.max(...discs) <= 14, `max ${Math.max(...discs)} %`)
})
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    for (const [label, fg, min] of [['soft ink', 'tinta-halk', 4.5], ['ink', 'tinta', 4.5], ['link blue', 'kezel', 4.5], ['the signal pen (the accent word, large type)', 'jel', 3]]) {
      test(`ground (${palette}, ${theme}): ${label} on the strongest face of the ground is at least ${min}`, () => {
        const jel = jelToken(theme, 'jel', palette)
        const face = over(jel, over(jel, jelToken(theme, 'papir-2', palette), talaj[theme].izzas), 0.14 * talaj[theme].boke)
        const ratio = contrast(jelToken(theme, fg, palette), face)
        assert.ok(ratio >= min, `${face}: ${ratio.toFixed(2)}`)
      })
    }
  }
})
test('UI 1: the solid link pill is the sheet colour on the blue pen (the same pair as link blue on the sheet), in both themes of every palette', () => {
  forPalettes((palette) => { for (const theme of ['light', 'dark']) assert.ok(contrast(jelToken(theme, 'lap', palette), jelToken(theme, 'kezel', palette)) >= 4.5, `${palette} ${theme}`) })
  assert.match(munkaimCss, /\.mb-cta-teli \{ background: var\(--kezel\); color: var\(--lap\); \}/)
})

test('the signal pen as small text: the opening\'s kicker, the stops\' numbers and the bar\'s menu hover use --jel-szoveg (--jel is held at 3:1, for pens and large type), and in a dark theme the two are the same colour', () => {
  const css = (file) => fs.readFileSync(path.join(root, file), 'utf8')
  const rule = (file, selector) => {
    const text = css(file)
    const start = text.indexOf(selector)
    assert.ok(start >= 0, `${selector} is in ${file}`)
    return text.slice(start, text.indexOf('}', start))
  }
  assert.match(rule('src/site/fooldal/vilag-elrendezes.css', ':root.vilag-var #nyitas .kick {'), /color: var\(--jel-szoveg\);/)
  assert.match(rule('src/site/fooldal/megallok.css', "content: '0' counter(terulet) / '';"), /color: var\(--jel-szoveg\);/)
  assert.match(rule('src/site/vilag-fooldal/vilag-fooldal.css', "content: '0' counter(bemutato) / '';"), /color: var\(--jel-szoveg\);/)
  assert.match(css('src/site/vilag-sav/sav.css'), /\.vsav-menu nav a:hover, \.vsav-menu nav a:focus-visible \{ color: var\(--jel-szoveg\); \}/)
  forPalettes((palette) => {
    assert.equal(jelToken('dark', 'jel-szoveg', palette), jelToken('dark', 'jel', palette), `${palette} dark`)
    assert.notEqual(jelToken('light', 'jel-szoveg', palette), jelToken('light', 'jel', palette), `${palette} light: a further step than the pen`)
  })
})

test('the demo card\'s call to action is the signal pen with its own ink (--jel-tinta on --jel, in the contrast pairs above) and keeps the blue pill rule for a link to a page of this site', () => {
  const cardsCss = fs.readFileSync(path.join(root, 'src/site/elemek/bemutato-kartyak.css'), 'utf8')
  assert.match(cardsCss, /\.bk-akciok \.mb-cta-teli \{ background: var\(--jel\); border-color: var\(--jel\); color: var\(--jel-tinta\); \}/)
  assert.match(munkaimCss, /\.mb-cta-teli \{ background: var\(--kezel\); color: var\(--lap\); \}/)
})

// The "Téma" key and the menu's rows (src/site/keret.css, src/site/tema-menu.css) take the hover face color-mix(in oklch, --kezel 12%, --lap). Their label (--tinta) reads on it at 4.5 or more, in both
// themes of every palette; the legends (--tinta-halk) stand on the plain sheet. The oklab mix stands in for the oklch one: both mix the lightness linearly, which is what the contrast follows (the
// hue path differs, the luminance by well under a step).
const keretCss = fs.readFileSync(path.join(root, 'src/site/keret.css'), 'utf8')
const menuCss = fs.readFileSync(path.join(root, 'src/site/tema-menu.css'), 'utf8')
test('menu: the key and the rows declare the ruled hover face (--kezel 12 % into --lap)', () => {
  assert.ok(keretCss.includes('.szkey:hover, .tkey:hover { background: color-mix(in oklch, var(--kezel) 12%, var(--lap)); }'))
  assert.ok(menuCss.includes('.tmenu-o:hover { background: color-mix(in oklch, var(--kezel) 12%, var(--lap)); }'))
})
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    test(`menu (${palette}, ${theme}): --tinta on the hover face is at least 4.5, and the legend's --tinta-halk on the sheet`, () => {
      const face = mixOklab(jelToken(theme, 'kezel', palette), jelToken(theme, 'lap', palette), 0.12)
      assert.ok(contrast(jelToken(theme, 'tinta', palette), face) >= 4.5, `${face}: ${contrast(jelToken(theme, 'tinta', palette), face).toFixed(2)}`)
      assert.ok(contrast(jelToken(theme, 'tinta-halk', palette), jelToken(theme, 'lap', palette)) >= 4.5)
    })
  }
})

// The scrollbars (src/site/keret.css, owner pick 2026-12-09, "B Jelvonal"): the thumb is the soft ink (--tinta-halk, a UI part: read at 4.5 against the page and the sheet), the track clear, and where the parts are drawn the held thumb
// is the signal pen (--jel, 3:1 on the page and the sheet: JEL_PAIRS above). The standard `scrollbar-color` is the bar of every browser; the ::-webkit-scrollbar parts are drawn only where the head snippet has measured a classic bar of the
// browser's own (html[data-sav], src/site/jel-fej.ts) and only at that measured width (var(--sav)), so no size of a bar, and so no width of the page, ever changes (a 12 px part bar had moved the WebKit specs at 430, 727 and 1180 px).
// The rules are read here, so the colours cannot move to a token this file does not hold to its ratio, and no other size creeps in.
test('scrollbars: the thumb is --tinta-halk on a clear track, from tokens only, and the bar keeps its size', () => {
  assert.match(keretCss, /:root:has\(\.jel-oldal\) \{ scrollbar-color: var\(--tinta-halk\) transparent; \}/)
  const rules = keretCss.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.ok(!/scrollbar-(width|gutter)/.test(rules), 'no scrollbar-width or scrollbar-gutter (the bar\'s size, and so the page\'s width, stays the browser\'s)')
  // every ::-webkit-scrollbar part sits in the one gated block, under the measured classic bar, in forced colours not at all
  const blokkKezdet = rules.indexOf('@supports selector(::-webkit-scrollbar)')
  assert.ok(blokkKezdet >= 0, 'the parts are in one @supports selector(::-webkit-scrollbar) block')
  let melyseg = 0
  let vege = rules.indexOf('{', blokkKezdet)
  for (; vege < rules.length; vege++) {
    if (rules[vege] === '{') melyseg++
    else if (rules[vege] === '}' && --melyseg === 0) break
  }
  const blokk = rules.slice(blokkKezdet, vege + 1)
  assert.ok(!/::-webkit-scrollbar/.test(rules.slice(0, blokkKezdet) + rules.slice(vege + 1)), 'no ::-webkit-scrollbar part outside the gated block')
  assert.match(blokk, /@media \(forced-colors: none\)/)
  const szabalyok = [...blokk.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }))
  assert.ok(szabalyok.length > 0)
  for (const { sel, body } of szabalyok) {
    for (const s of sel.split(/,(?![^(]*\))/)) assert.match(s.trim(), /^(?:html\[data-sav\]|:where\(html\[data-sav\], html\[data-sav\] \.jel-oldal \*\))/, `under the measured bar only: ${s.trim()}`)
    for (const [, prop, ertek] of body.matchAll(/(?:^|;)\s*((?:min-|max-)?(?:width|height))\s*:\s*([^;]+)/g)) {
      if (prop === 'width' || prop === 'height') assert.equal(ertek.trim(), 'var(--sav)', `${sel}: the part's ${prop} is the measured width of the browser's own bar`)
    }
    for (const [, ertek] of body.matchAll(/(?:color|background(?:-color)?)\s*:\s*([^;]+)/g)) {
      assert.ok(!/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i.test(ertek), `${sel}: colours from tokens only (${ertek.trim()})`)
    }
  }
  assert.match(blokk, /::-webkit-scrollbar-thumb[^{]*\{[^}]*background: var\(--tinta-halk\)/)
  assert.match(blokk, /::-webkit-scrollbar-thumb:hover[^{]*\{[^}]*background-color: var\(--jel\)/)
})
forPalettes((palette) => {
  for (const theme of ['light', 'dark']) {
    test(`scrollbars (${palette}, ${theme}): the thumb (--tinta-halk) is at least 4.5 against the page and the sheet`, () => {
      for (const under of ['papir', 'lap']) {
        const ratio = contrast(jelToken(theme, 'tinta-halk', palette), jelToken(theme, under, palette))
        assert.ok(ratio >= 4.5, `--tinta-halk on --${under}: ${ratio.toFixed(2)}`)
      }
    })
  }
})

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

// The text selection (src/site/asztal/muhely.css): the signal pen at N % over the page, the ink as its text colour. The share N is read from the rule, so changing it re-runs this test with the new value;
// the pen is composited over the paper and over the light sheet (a panel), in sRGB as the browser mixes it.
const keretForras = fs.readFileSync(path.join(root, 'src/site/asztal/muhely.css'), 'utf8')
const selectionRule = /::selection\s*\{\s*background:\s*color-mix\(in srgb,\s*var\(--jel\)\s*(\d+)%,\s*transparent\);\s*color:\s*var\(--tinta\);\s*\}/.exec(keretForras)
test('the selection rule is the signal pen over transparent under the ink, from tokens only', () => {
  assert.ok(selectionRule, 'muhely.css has the ::selection rule in this exact form')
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

// The scrollbars (src/site/asztal/muhely.css, owner pick 2026-12-09, "B Jelvonal"): the thumb is the soft ink (--tinta-halk, a UI part: read at 4.5 against the page and the sheet), the track clear, and where the parts are drawn the held thumb
// is the signal pen (--jel, 3:1 on the page and the sheet: JEL_PAIRS above). The standard `scrollbar-color` is the bar of every browser; the ::-webkit-scrollbar parts are drawn only where the head snippet has measured a classic bar of the
// browser's own (html[data-sav], src/site/jel-fej.ts) and only at that measured width (var(--sav)), so no size of a bar, and so no width of the page, ever changes (a 12 px part bar had moved the WebKit specs at 430, 727 and 1180 px).
// The rules are read here, so the colours cannot move to a token this file does not hold to its ratio, and no other size creeps in.
test('scrollbars: the thumb is --tinta-halk on a clear track, from tokens only, and the bar keeps its size', () => {
  const keretCss = keretForras
  assert.match(keretCss, /:root:has\(\.muhely-oldal\) \{ scrollbar-color: var\(--tinta-halk\) transparent; \}/)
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
    for (const s of sel.split(/,(?![^(]*\))/)) assert.match(s.trim(), /^(?:html\[data-sav\]|:where\(html\[data-sav\], html\[data-sav\] \.muhely-oldal \*\))/, `under the measured bar only: ${s.trim()}`)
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

// The drawing sheet's pens ("B · Rajzlap", the owner-approved UI spec of 2026-12-14), from the always-on rule of jel-tokens.css: the small labels (--rajz-cimke: zone numbers,
// table heads, codes) read as text on the paper and the second paper; the hatching (--rajz-sraff) is a graphic on the paper; the cyan tag's text (--cian-tinta) reads on --cian.
const RAJZ_SEL = ':root{--cian:'
function rajzToken(name) {
  const block = '--cian:' + ruleBlock(RAJZ_SEL, 'the always-on pen rule (--cian, the drawing pens)')
  const match = new RegExp(`--${name}:(#[0-9a-f]{6});`, 'i').exec(block)
  assert.ok(match, `--${name} is a #rrggbb token in the always-on rule of jel-tokens.css`)
  return match[1].toLowerCase()
}
test('the drawing pens carry the approved values', () => {
  assert.equal(rajzToken('rajz-cimke'), '#8a7d66')
  assert.equal(rajzToken('rajz-sraff'), '#6d5f48')
  assert.equal(rajzToken('cian-tinta'), '#04161b')
})
for (const [label, fg, bg, min] of [
  ['the drawing labels on paper', () => rajzToken('rajz-cimke'), () => jelToken('dark', 'papir'), 4.5],
  ['the drawing labels on the second paper', () => rajzToken('rajz-cimke'), () => jelToken('dark', 'papir-2'), 4.5],
  ['the hatching on paper (a graphic)', () => rajzToken('rajz-sraff'), () => jelToken('dark', 'papir'), 3],
  ['the cyan tag: its text on the cyan pen', () => rajzToken('cian-tinta'), () => rajzToken('cian'), 4.5],
  ['the cyan pen on paper (a graphic)', () => rajzToken('cian'), () => jelToken('dark', 'papir'), 3],
]) {
  test(`contrast (the drawing sheet): ${label} is at least ${min}`, () => {
    const ratio = contrast(fg(), bg())
    assert.ok(ratio >= min, `${fg()} on ${bg()} is ${ratio.toFixed(2)}`)
  })
}

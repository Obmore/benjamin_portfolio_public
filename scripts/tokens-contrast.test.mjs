import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

// WCAG 2.x contrast of the colour pairs the site relies on, computed from src/site/fooldal/jel-tokens.css (the values are read, not copied). Since the Rajzlap design system
// (owner-approved plan of 2026-12-15) the file holds fifteen tokens per set, no palette picker. Since 2026-12-16 (owner pick) the default set is the light "Cianotípia" (blueprint ink
// on cool paper, the :root rule); since 2026-12-17 (owner pick "D3") the dark set is the :root[data-tema="sotet"] rule, night-blue paper with the same orange and blue roles.
// Every pair below is held in both sets.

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

test('the type tokens: Archivo and Martian Mono, no other family in the stacks', () => {
  const fonts = fs.readFileSync(path.join(root, 'src/site/fonts.css'), 'utf8')
  assert.match(fonts, /--font-sans:\s*"Archivo", "Archivo Fallback"/)
  assert.doesNotMatch(fonts, /DM Sans|JetBrains/)
  const rendszer = fs.readFileSync(path.join(root, 'src/site/rendszer.css'), 'utf8')
  assert.match(rendszer, /--font-mono:\s*"Martian Mono", ui-monospace, monospace;/)
})

const jelCss = fs.readFileSync(path.join(root, 'src/site/fooldal/jel-tokens.css'), 'utf8')
const rules = jelCss.replace(/\/\*[\s\S]*?\*\//g, '').trim()
// the two rules, in this order: the light set (the base) and the dark set, which is for screens only (light ink on white paper would print as pale grey)
const RULE = /^:root\{([^{}]*)\}\s*@media not print\{:root\[data-tema="sotet"\]\{([^{}]*)\}\}$/.exec(rules)

// The design system's two sets: exactly these fifteen values each. Light: the owner's 2026-12-16 pick, "Cianotípia" (--jel and --oldal a hair darker than picked, see the token file's
// header). Dark: the owner's 2026-12-17 pick "D3", "Cianotípia" at night, as picked.
const KESZLETEK = {
  vilagos: {
    papir: '#eef1ef', 'papir-2': '#e3e8e7', lap: '#f9fbfa', oldal: '#c2cdd0', tinta: '#0a1a33', 'tinta-halk': '#425268', 'rajz-cimke': '#54667c', 'rajz-sraff': '#78899e',
    jel: '#b93c0f', 'jel-forro': '#e8601c', 'jel-tinta': '#ffffff', cian: '#1d46b8', 'cian-forro': '#4a6fe0', 'cian-tinta': '#ffffff', be: '#0b7466',
  },
  sotet: {
    papir: '#07111f', 'papir-2': '#0d1a2c', lap: '#16253b', oldal: '#22354f', tinta: '#e5eef8', 'tinta-halk': '#a8b9cf', 'rajz-cimke': '#7f93ae', 'rajz-sraff': '#5a7090',
    jel: '#ff7a45', 'jel-forro': '#ffb55e', 'jel-tinta': '#1b0c06', cian: '#86b8ff', 'cian-forro': '#cfe3ff', 'cian-tinta': '#06142a', be: '#4ed2b4',
  },
}
const TORZS = { vilagos: RULE?.[1] ?? '', sotet: RULE?.[2] ?? '' }
function tokenIn(set, name) {
  const match = new RegExp(`(?:^|;)--${name}:(#[0-9a-f]{6})(?=;|$)`, 'i').exec(TORZS[set])
  assert.ok(match, `--${name} is a #rrggbb token in the ${set} set of jel-tokens.css`)
  return match[1].toLowerCase()
}

test('two sets: the light :root rule and the dark :root[data-tema="sotet"] rule, each with exactly the fifteen tokens and its colour scheme', () => {
  assert.ok(RULE, 'the file is the :root rule and then the :root[data-tema="sotet"] rule under @media not print (comments aside), nothing else')
  for (const [set, paletta] of Object.entries(KESZLETEK)) {
    const declared = [...TORZS[set].matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1])
    assert.deepEqual(declared.sort(), Object.keys(paletta).sort(), set)
    for (const [name, hex] of Object.entries(paletta)) assert.equal(tokenIn(set, name), hex, `${set} --${name}`)
  }
  assert.match(TORZS.vilagos, /color-scheme:light/)
  assert.match(TORZS.sotet, /color-scheme:dark/)
})

test('no remnant of the old palettes or of a theme picker: no palette attribute, no system-following rule in CSS (the head snippet decides the theme)', () => {
  for (const gone of ['data-paletta', 'prefers-color-scheme', '@property', 'grain', 'kezel', 'jel-szoveg', 'tmenu', 'oklch', 'aranypor', 'smaragd']) {
    assert.ok(!rules.includes(gone), `jel-tokens.css does not use ${gone}`)
  }
})

// [label, foreground, background, minimum]: 4.5 for text, 3 for graphics (lines, markers, the focus ring).
const PARS = [
  ['ink on paper', 'tinta', 'papir', 4.5],
  ['ink on the second paper', 'tinta', 'papir-2', 4.5],
  ['ink on the panel', 'tinta', 'lap', 4.5],
  ['soft ink on paper', 'tinta-halk', 'papir', 4.5],
  ['soft ink on the second paper', 'tinta-halk', 'papir-2', 4.5],
  ['soft ink on the panel', 'tinta-halk', 'lap', 4.5],
  ['the drawing labels on paper', 'rajz-cimke', 'papir', 4.5],
  ['the drawing labels on the second paper', 'rajz-cimke', 'papir-2', 4.5],
  ['the gold tag: its text on gold', 'jel-tinta', 'jel', 4.5],
  ['the cyan tag: its text on cyan', 'cian-tinta', 'cian', 4.5],
  ['the ink tag: paper text on ink', 'papir', 'tinta', 4.5],
  ['gold as small text (balloon numbers, position numbers) on paper', 'jel', 'papir', 4.5],
  ['gold as small text on the second paper', 'jel', 'papir-2', 4.5],
  ['cyan as small text on paper', 'cian', 'papir', 4.5],
  ['cyan as small text on the second paper', 'cian', 'papir-2', 4.5],
  ['the ok pen as a word on paper', 'be', 'papir', 4.5],
  ['the focus ring (gold) on paper', 'jel', 'papir', 3],
  ['the focus ring (gold) on the panel', 'jel', 'lap', 3],
  ['the signal dot (hot gold) on paper', 'jel-forro', 'papir', 3],
  ['the hot cyan on paper', 'cian-forro', 'papir', 3],
  ['the hatching on paper (a graphic)', 'rajz-sraff', 'papir', 3],
]
for (const set of Object.keys(KESZLETEK)) {
  const token = (name) => tokenIn(set, name)
  for (const [label, fg, bg, min] of PARS) {
    test(`contrast (${set}): ${label} (--${fg} on --${bg}) is at least ${min}`, () => {
      const ratio = contrast(token(fg), token(bg))
      assert.ok(ratio >= min, `${token(fg)} on ${token(bg)} is ${ratio.toFixed(2)}`)
    })
  }

  test(`the faces keep their separation, and the divider is decoration, not an edge (${set}, DESIGN.md)`, () => {
    // On a light page the panel can only be lighter than the paper, so the step is small (1.09); the edge line carries the rest. On the dark set the panel is a step up from the paper.
    assert.ok(contrast(token('lap'), token('papir')) >= 1.05, 'the panel on paper')
    assert.ok(contrast(token('papir-2'), token('papir')) >= 1.05, 'the second paper on paper')
    const oldal = contrast(token('oldal'), token('papir'))
    assert.ok(oldal >= 1.4 && oldal < 3, `the divider on paper is ${oldal.toFixed(2)}: visible, and below 3 so it is never a control's only edge`)
  })
}

// The text selection (src/site/asztal/muhely.css): the signal pen at N % over the page, the ink as its text colour. The share N is read from the rule.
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
for (const set of Object.keys(KESZLETEK)) for (const under of ['papir', 'papir-2', 'lap']) {
  const token = (name) => tokenIn(set, name)
  test(`contrast (${set}): the selected ink (--tinta) on the selection over --${under} is at least 4.5`, () => {
    const bg = mixOver(token('jel'), token(under), Number(selectionRule[1]) / 100)
    const ratio = contrast(token('tinta'), bg)
    assert.ok(ratio >= 4.5, `${token('tinta')} on ${bg} is ${ratio.toFixed(2)}`)
  })
}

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
for (const set of Object.keys(KESZLETEK)) for (const under of ['papir', 'lap']) {
  const token = (name) => tokenIn(set, name)
  test(`scrollbars (${set}): the thumb (--tinta-halk) is at least 4.5 and the held thumb (--jel) at least 3 against --${under}`, () => {
    assert.ok(contrast(token('tinta-halk'), token(under)) >= 4.5)
    assert.ok(contrast(token('jel'), token(under)) >= 3)
  })
}

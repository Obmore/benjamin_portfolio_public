import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { palettaErtekek, temaErtekek } from '../src/site/jel-fej.ts'

const real = fs.readFileSync(new URL('../src/site/fooldal/jel-tokens.css', import.meta.url), 'utf8')

const LIGHT = ':root:not([data-tema="sotet"]),:root [data-tema="vilagos"]'
const DARK = ':root[data-tema="sotet"],:root [data-tema="sotet"]'
const rule = (sel, v) => `${sel}{--papir:${v[0]};--lap:${v[1]};--tinta:${v[2]};--kezel:${v[3]};--jel:#D2430F}`
// The default palette (Aranypor) is the base rule of the real file.
const LV = ['#F5F0E5', '#FBF8F0', '#1D170E', '#1D4FA8']
const DV = ['#0C0A08', '#282015', '#F4ECDD', '#9CC4F5']
const want = {
  vilagos: { papir: LV[0], lap: LV[1], tinta: LV[2], kezel: LV[3] },
  sotet: { papir: DV[0], lap: DV[1], tinta: DV[2], kezel: DV[3] },
}

test('the real token file gives the four hex values per theme', () => {
  assert.deepEqual(temaErtekek(real), want)
})

test('a pretty-printed file reads the same', () => {
  const pretty = real
    .replace(/\{/g, ' {\n    ')
    .replace(/;/g, ';\n    ')
    .replace(/\}/g, '\n}\n')
    .replace(/,:root/g, ',\n  :root')
    .replace(/:\s*(#|oklch)/g, ': $1')
  assert.deepEqual(temaErtekek(pretty), want)
  const hand = `/* c */\n${LIGHT.replace(',', ' ,\n  ')}   {\n  --papir :  ${LV[0]} ;\n  --lap: ${LV[1]};\n--tinta:${LV[2]}\n;--kezel: ${LV[3]}\n}\n\n${DARK.replace(',', ',\n')}{\n  --papir: ${DV[0]};  --lap: ${DV[1]};\n  --tinta: ${DV[2]}; --kezel: ${DV[3]};\n}`
  assert.deepEqual(temaErtekek(hand), want)
})

test('a minified file reads the same', () => {
  const min = real.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};,])\s*/g, '$1').replace(/\n/g, '')
  assert.deepEqual(temaErtekek(min), want)
})

test('rules beside and inside at-rules are found', () => {
  const beside = `@media (prefers-color-scheme: dark){:root:not([data-tema]){--papir:#000000}}\n${rule(LIGHT, LV)}\n${rule(DARK, DV)}\n@media (color-gamut: p3){@supports (color: oklch(0.5 0.1 100)){${LIGHT}{--jel:oklch(0.6 0.2 29)}${DARK}{--jel:oklch(0.7 0.2 32)}}}`
  assert.deepEqual(temaErtekek(beside), want)
  const inside = `@layer tokens{@media all{${rule(LIGHT, LV)}${rule(DARK, DV)}}}`
  assert.deepEqual(temaErtekek(inside), want)
})

test('a missing rule throws and names the theme', () => {
  assert.throws(() => temaErtekek(rule(LIGHT, LV)), /sotet token rule was not found/)
  assert.throws(() => temaErtekek(rule(DARK, DV)), /vilagos token rule was not found/)
})

test('a missing or non-hex token throws and names the theme and token', () => {
  const noLap = `${rule(LIGHT, LV)}${rule(DARK, DV).replace(`--lap:${DV[1]};`, '')}`
  assert.throws(() => temaErtekek(noLap), /--lap \(sotet\)/)
  const oklch = `${rule(LIGHT, LV).replace(`--tinta:${LV[2]}`, '--tinta:oklch(0.2 0.02 200)')}${rule(DARK, DV)}`
  assert.throws(() => temaErtekek(oklch), /--tinta \(vilagos\)/)
})

test('a value is never picked silently: a different hex in an earlier at-rule block or twice in one block throws; a nested rule is not the block', () => {
  const dark = rule(DARK, DV)
  const earlier = `@media (min-width:1px){${LIGHT}{--papir:#AAAAAA}}${rule(LIGHT, LV)}${dark}`
  assert.throws(() => temaErtekek(earlier), /--papir \(vilagos\).*#AAAAAA, #F5F0E5/)
  const nested = `${LIGHT}{&:hover{--papir:#AAAAAA} --papir:${LV[0]};--lap:${LV[1]};--tinta:${LV[2]};--kezel:${LV[3]}}${dark}`
  assert.deepEqual(temaErtekek(nested), want)
  const twice = `${LIGHT}{--papir:${LV[0]};--papir:#AAAAAA;--lap:${LV[1]};--tinta:${LV[2]};--kezel:${LV[3]}}${dark}`
  assert.throws(() => temaErtekek(twice), /--papir \(vilagos\).*#F5F0E5, #AAAAAA/)
})

test('an identical restatement passes', () => {
  assert.deepEqual(temaErtekek(`${rule(LIGHT, LV)}${rule(DARK, DV)}@media all{${LIGHT}{--papir:#f5f0e5}}`), want)
})

test('strings are text: braces, comment openers and escaped quotes inside them do not break the scan', () => {
  const grain = ':root{--g:url("data:image/svg+xml;utf8,<svg>{ /* }</svg>");--h:"a\\"}b"}'
  assert.deepEqual(temaErtekek(`${grain}${rule(LIGHT, LV)}${rule(DARK, DV)}`), want)
})

test('an unquoted url() with a quote or brace is opaque text', () => {
  const css = `:root{--u:url(a"b{c.png)}${rule(LIGHT, LV)}${rule(DARK, DV)}`
  assert.deepEqual(temaErtekek(css), want)
})

test('selector spacing and quote style do not matter', () => {
  const l = ":root:not( [data-tema='sotet'] ) , :root [ data-tema = 'vilagos' ]"
  assert.deepEqual(temaErtekek(`${rule(l, LV)}${rule(DARK, DV)}`), want)
})

// Palettes: the default one is the base rule, every other one is the same rule under html[data-paletta].
const pl = (p, mod) => (mod === 'vilagos' ? `:root[data-paletta="${p}"]:not([data-tema="sotet"]),:root[data-paletta="${p}"] [data-tema="vilagos"]` : `:root[data-paletta="${p}"][data-tema="sotet"],:root[data-paletta="${p}"] [data-tema="sotet"]`)
const CL = ['#EEF1EF', '#F9FBFA', '#0A1A33', '#1D46B8']
const CD = ['#07111F', '#16253B', '#E5EEF8', '#86B8FF']
const SL = ['#EDF3EE', '#F8FBF9', '#0A2018', '#1B4FB5']
const SD = ['#06100D', '#142921', '#E3F1EA', '#7CC4FF']
const wantOf = (l, d) => ({
  vilagos: { papir: l[0], lap: l[1], tinta: l[2], kezel: l[3] },
  sotet: { papir: d[0], lap: d[1], tinta: d[2], kezel: d[3] },
})
const alap = `${rule(LIGHT, LV)}${rule(DARK, DV)}`
const mind = `${alap}${rule(pl('cianotipia', 'vilagos'), CL)}${rule(pl('cianotipia', 'sotet'), CD)}${rule(pl('smaragd', 'vilagos'), SL)}${rule(pl('smaragd', 'sotet'), SD)}`

test('the real token file gives the four hex values per theme of each of the three palettes', () => {
  assert.deepEqual(palettaErtekek(real), {
    aranypor: want,
    cianotipia: wantOf(CL, CD),
    smaragd: wantOf(SL, SD),
  })
  assert.deepEqual(temaErtekek(real, 'cianotipia'), wantOf(CL, CD))
})

test('a palette reads its own rules and never the default ones', () => {
  assert.deepEqual(palettaErtekek(mind), { aranypor: want, cianotipia: wantOf(CL, CD), smaragd: wantOf(SL, SD) })
  // Order in the file does not matter and the palette rules do not leak into the default.
  const forditva = `${rule(pl('smaragd', 'sotet'), SD)}${rule(pl('smaragd', 'vilagos'), SL)}${rule(pl('cianotipia', 'sotet'), CD)}${rule(pl('cianotipia', 'vilagos'), CL)}${alap}`
  assert.deepEqual(palettaErtekek(forditva), palettaErtekek(mind))
})

test('a palette with a missing rule or token throws and names the palette', () => {
  assert.throws(() => palettaErtekek(alap), /vilagos token rule of cianotipia was not found/)
  const nincsSotet = `${alap}${rule(pl('cianotipia', 'vilagos'), CL)}${rule(pl('cianotipia', 'sotet'), CD)}${rule(pl('smaragd', 'vilagos'), SL)}`
  assert.throws(() => palettaErtekek(nincsSotet), /sotet token rule of smaragd was not found/)
  const nincsLap = `${alap}${rule(pl('cianotipia', 'vilagos'), CL)}${rule(pl('cianotipia', 'sotet'), CD).replace(`--lap:${CD[1]};`, '')}`
  assert.throws(() => temaErtekek(nincsLap, 'cianotipia'), /--lap \(sotet of cianotipia\)/)
})

test('a palette rule of another palette is not mistaken for the asked one', () => {
  const csakSmaragd = `${alap}${rule(pl('smaragd', 'vilagos'), SL)}${rule(pl('smaragd', 'sotet'), SD)}`
  assert.throws(() => temaErtekek(csakSmaragd, 'cianotipia'), /cianotipia/)
  assert.deepEqual(temaErtekek(csakSmaragd, 'smaragd'), wantOf(SL, SD))
})

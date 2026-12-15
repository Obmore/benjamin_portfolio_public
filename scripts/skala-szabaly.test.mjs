import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { deklaraciok, jelolesHibak, skalaHibak, tokenHibak } from './lib/skala-szabaly.mjs'

// scripts/check-skala.mjs: font sizes and line widths only from the tokens of src/site/rendszer.css, and the tokens hold exactly the design system's scales.

test('the real token file holds exactly the scales', () => {
  assert.deepEqual(tokenHibak(fs.readFileSync(new URL('../src/site/rendszer.css', import.meta.url), 'utf8')), [])
})

test('a type token is accepted, any other font size fails', () => {
  assert.deepEqual(skalaHibak('a { font-size: var(--torzs-meret); }'), [])
  assert.deepEqual(skalaHibak('a { font-size: var(--cim-1-meret) !important; }'), [])
  assert.deepEqual(skalaHibak('a { font-size: inherit; }'), [])
  for (const rossz of ['16px', '1.2em', '90%', 'clamp(22px, 7.7vw, 44px)', 'var(--sajat-meret)', 'calc(var(--torzs-meret) + 1px)', 'small']) {
    const h = skalaHibak(`a { font-size: ${rossz}; }`)
    assert.equal(h.length, 1, rossz)
    assert.match(h[0], /not a type token/)
  }
})

test('a line token is accepted, any other line width fails', () => {
  for (const jo of [
    'border: var(--vonal-vekony) solid var(--oldal)',
    'border-top: var(--vonal-kozep) solid var(--tinta)',
    'border: 0',
    'border-left: 0',
    'border: 0 solid transparent',
    'stroke-width: var(--vonal-hajszal)',
    'outline: var(--vonal-fokusz) dashed var(--jel)',
    'text-decoration-thickness: var(--vonal-vastag)',
    'border-right: var(--vonal-vekony) solid color-mix(in srgb, currentColor 35%, transparent)',
    'outline: none',
  ]) {
    assert.deepEqual(skalaHibak(`a { ${jo}; }`), [], jo)
  }
  for (const rossz of [
    'border: 1px solid var(--oldal)',
    'border-top: 1.5px solid var(--tinta)',
    'stroke-width: 1.25',
    'stroke-width: .8',
    'outline: 2px solid var(--jel)',
    'text-decoration-thickness: 1.5px',
    'border-bottom-width: 3px',
    'border: thin solid red',
    'border-width: calc(var(--vonal-vekony) * 2)',
    'stroke-width: var(--ter-1)',
  ]) {
    assert.ok(skalaHibak(`a { ${rossz}; }`).length >= 1, rossz)
  }
})

test('other properties are not lines: radius, offset, collapse, spacing', () => {
  assert.deepEqual(skalaHibak('a { border-radius: 50%; outline-offset: 5px; border-collapse: collapse; padding: 3px; width: 1px; }'), [])
})

test('rules nest: at-rules, comments and strings do not confuse the scan; the scrollbar parts are exempt', () => {
  const css = `/* font-size: 9px; */ @media (min-width: 1px) { .a { content: "font-size: 9px;"; font-size: var(--torzs-s-meret); } @supports (x: y) { .b { stroke-width: 3; } } }
    html[data-sav] *::-webkit-scrollbar-thumb:vertical { border-width: 2px calc(max(0px, var(--sav) - 3px) / 2); }`
  const h = skalaHibak(css, 'x.css')
  assert.equal(h.length, 1)
  assert.match(h[0], /^x\.css:1: stroke-width 3/)
  const d = deklaraciok('.a{color:red}\n.b {\n  font-size: 1px;\n}')
  assert.deepEqual(d.map((x) => [x.szelektor, x.tulajdonsag, x.sor]), [['.a', 'color', 1], ['.b', 'font-size', 3]])
})

test('a token file that leaves the scales fails', () => {
  const jo = fs.readFileSync(new URL('../src/site/rendszer.css', import.meta.url), 'utf8')
  assert.match(tokenHibak(jo.replace('--torzs-meret: calc(15 * var(--k))', '--torzs-meret: calc(16 * var(--k))')).join('\n'), /--torzs-meret is 16/)
  assert.match(tokenHibak(jo.replace('--torzs-meret: calc(15 * var(--k))', '--torzs-meret: 15px')).join('\n'), /must be calc/)
  assert.match(tokenHibak(jo.replace('--vonal-kozep: 1.4px', '--vonal-kozep: 1.5px')).join('\n'), /--vonal-kozep is 1.5px/)
  assert.match(tokenHibak(jo.replace(/--mono-kod-meret[^;]*;/, '')).join('\n'), /mono-kod is missing/)
  assert.match(tokenHibak(`${jo}\n:root { --uj-meret: calc(16 * var(--k)); --vonal-uj: 3px; }`).join('\n'), /--uj-meret is not one of the eleven[\s\S]*--vonal-uj is not one of the five/)
})

test('a stroke width or font size typed into markup fails', () => {
  assert.equal(jelolesHibak('<line class="a" x1="0"/>').length, 0)
  assert.equal(jelolesHibak('<line stroke-width="1.6" x1="0"/>').length, 1)
  assert.equal(jelolesHibak('<text fontSize={12}>x</text>').length, 1)
  assert.equal(jelolesHibak("const s = { strokeWidth: '2' }").length, 1)
})

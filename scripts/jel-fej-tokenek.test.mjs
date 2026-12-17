import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { TEMA_SZELEKTOR, jelFejResz, tokenErtekek } from '../src/site/jel-fej.ts'

// The head snippet and the demos' strip read four tokens from the :root rule of src/site/fooldal/jel-tokens.css (the light set, the default); the head snippet also reads the dark
// set's paper from the :root[data-tema="sotet"] rule (owner pick "D3", 2026-12-17) for the browser chrome.

const real = fs.readFileSync(new URL('../src/site/fooldal/jel-tokens.css', import.meta.url), 'utf8')

const V = ['#EEF1EF', '#F9FBFA', '#0A1A33', '#B93C0F']
const want = { papir: V[0], lap: V[1], tinta: V[2], jel: V[3] }
const rule = (v = V, sel = ':root') => `${sel}{--papir:${v[0]};--lap:${v[1]};--tinta:${v[2]};--jel:${v[3]};--cian:#1D46B8}`

test('the real token file gives the four hex values', () => {
  assert.deepEqual(tokenErtekek(real), want)
})

test('a pretty-printed and a minified file read the same', () => {
  const pretty = real.replace(/\{/g, ' {\n    ').replace(/;/g, ';\n    ').replace(/\}/g, '\n}\n').replace(/:\s*#/g, ': #')
  assert.deepEqual(tokenErtekek(pretty), want)
  const min = real.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};,])\s*/g, '$1').replace(/\n/g, '')
  assert.deepEqual(tokenErtekek(min), want)
})

test('a missing rule, a missing token or a non-hex token throws and names it', () => {
  assert.throws(() => tokenErtekek('html{--papir:#000000}'), /:root token rule was not found/)
  assert.throws(() => tokenErtekek(rule().replace(`--lap:${V[1]};`, '')), /--lap is not a hex value/)
  assert.throws(() => tokenErtekek(rule().replace(`--tinta:${V[2]}`, '--tinta:oklch(0.2 0.02 200)')), /--tinta is not a hex value/)
})

test('a value is never picked silently: two different hex values of one token throw, an identical restatement passes', () => {
  assert.throws(() => tokenErtekek(`@media (min-width:1px){:root{--papir:#AAAAAA}}${rule()}`), /--papir has different hex values.*#AAAAAA, #EEF1EF/)
  assert.throws(() => tokenErtekek(`:root{--papir:${V[0]};--papir:#AAAAAA;--lap:${V[1]};--tinta:${V[2]};--jel:${V[3]}}`), /--papir has different hex values/)
  assert.deepEqual(tokenErtekek(`${rule()}@media all{:root{--papir:#eef1ef}}`), want)
})

test('a nested rule is not the block, and another selector is not :root', () => {
  assert.deepEqual(tokenErtekek(`:root{&:hover{--papir:#AAAAAA} --papir:${V[0]};--lap:${V[1]};--tinta:${V[2]};--jel:${V[3]}}`), want)
  assert.deepEqual(tokenErtekek(`${rule(['#111111', '#111111', '#111111', '#111111'], ':root[data-x]')}${rule()}`), want)
})

test('strings and unquoted url() are text: braces, comment openers and escaped quotes inside them do not break the scan', () => {
  assert.deepEqual(tokenErtekek(`:root{--g:url("data:image/svg+xml;utf8,<svg>{ /* }</svg>");--h:"a\\"}b"}${rule()}`), want)
  assert.deepEqual(tokenErtekek(`:root{--u:url(a"b{c.png)}${rule()}`), want)
})

test('the dark set is read from its own rule, and the light read never takes a value from it', () => {
  assert.deepEqual(tokenErtekek(real, TEMA_SZELEKTOR.sotet), { papir: '#07111F', lap: '#16253B', tinta: '#E5EEF8', jel: '#FF7A45' })
  assert.deepEqual(tokenErtekek(real), want)
  assert.throws(() => tokenErtekek(rule(), TEMA_SZELEKTOR.sotet), /:root\[data-tema="sotet"\] token rule was not found/)
})

test('a site page\'s head carries both papers for the browser chrome; a site page without the dark set is refused', () => {
  const vilagos = tokenErtekek(real)
  const sotet = tokenErtekek(real, TEMA_SZELEKTOR.sotet)
  const fej = jelFejResz(vilagos, true, sotet)
  assert.match(fej, /<meta name="theme-color" content="#EEF1EF" \/>/)
  assert.ok(fej.includes('{"vilagos":"#EEF1EF","sotet":"#07111F"}'), 'the snippet knows both papers')
  assert.ok(fej.includes("localStorage.getItem(K)") && fej.includes("'jel-tema'"), 'the snippet reads the stored choice')
  assert.throws(() => jelFejResz(vilagos, true), /needs the dark set/)
  // a demo keeps its own theme-color and follows its stored choice or the system, as before
  assert.doesNotMatch(jelFejResz(vilagos, false), /theme-color/)
})

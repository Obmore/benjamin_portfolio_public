import assert from 'node:assert/strict'
import test from 'node:test'
import { ArgHiba, NEZETEK, argumentumok, osszeveto, terv, utNev } from './lib/kepes-bizonyitek.mjs'

test('no arguments: the home page, all four views, the local preview, one picture per CSS pixel', () => {
  const a = argumentumok([])
  assert.deepEqual(a.utak, ['/'])
  assert.equal(a.alap, 'http://localhost:4173')
  assert.equal(a.elotte, null)
  assert.equal(a.dsf, 1)
  assert.deepEqual(a.nezetek.map((n) => n.nev), ['asztali-vilag', 'asztali-tartalek', 'telefon', 'telefon-tartalek'])
})

test('the views are the desktop and the phone, each in its live form and as the fallback', () => {
  for (const n of NEZETEK) assert.equal(n.mozgas === 'reduce', n.nev.endsWith('-tartalek'))
  assert.ok(NEZETEK.filter((n) => n.vilag).every((n) => n.szelesseg === 1440))
  assert.ok(NEZETEK.filter((n) => n.erintes).every((n) => n.szelesseg === 390))
})

test('options are read, and a bad one stops the script with the usage', () => {
  const a = argumentumok(['--alap', 'https://preview.ottbenjamin.hu', '--elotte', 'https://ottbenjamin.hu', '--dsf', '2', '--nezet', 'telefon,asztali-vilag', '/en/', '/munkaim/'])
  assert.equal(a.dsf, 2)
  assert.deepEqual(a.nezetek.map((n) => n.nev), ['asztali-vilag', 'telefon'])
  assert.deepEqual(a.utak, ['/en/', '/munkaim/'])
  assert.throws(() => argumentumok(['--dsf', '3']), ArgHiba)
  assert.throws(() => argumentumok(['--nezet', 'tablet']), /unknown view: tablet/)
  assert.throws(() => argumentumok(['munkaim']), /starts with one "\/"/)
  assert.throws(() => argumentumok(['//other.test/x']), /starts with one "\/"/)
  assert.throws(() => argumentumok(['--alap']), /needs a value/)
  assert.throws(() => argumentumok(['--alap', 'preview.ottbenjamin.hu']), /not an http/)
})

test('file names come from the path', () => {
  assert.equal(utNev('/'), 'fooldal')
  assert.equal(utNev('/en/munkaim/'), 'en-munkaim')
  assert.equal(utNev('/weboldal/?x=1#a'), 'weboldal')
})

test('with a "before" site every shot is taken twice, from the same path and view', () => {
  const l = terv({ alap: 'http://localhost:4173', elotte: 'https://ottbenjamin.hu', utak: ['/', '/en/'], nezetek: NEZETEK.slice(0, 2) })
  assert.equal(l.length, 8)
  assert.deepEqual(l.slice(0, 2).map((x) => [x.forras, x.url, x.fajl]), [
    ['utana', 'http://localhost:4173/', 'utana/fooldal--asztali-vilag.png'],
    ['elotte', 'https://ottbenjamin.hu/', 'elotte/fooldal--asztali-vilag.png'],
  ])
  assert.equal(terv({ alap: 'http://x.test', elotte: null, utak: ['/'], nezetek: NEZETEK }).length, 4)
})

test('the contact sheet puts "before" left of "after", lists console errors and escapes them', () => {
  const nezet = NEZETEK[0]
  const html = osszeveto([
    { forras: 'utana', ut: '/', nezet, url: 'http://x.test/', fajl: 'utana/fooldal--asztali-vilag.png', hibak: ['<boom>'], megjegyzes: '' },
    { forras: 'elotte', ut: '/', nezet, url: 'http://y.test/', fajl: 'elotte/fooldal--asztali-vilag.png', hibak: [], megjegyzes: 'world refused' },
  ])
  assert.ok(html.indexOf('Előtte') < html.indexOf('Utána'))
  assert.match(html, /&lt;boom&gt;/)
  assert.doesNotMatch(html, /<boom>/)
  assert.match(html, /world refused/)
})

test('two paths with the same name do not overwrite each other', () => {
  const l = terv({ alap: 'http://x.test', elotte: null, utak: ['/a/b', '/a-b', '/a/b?x=1'], nezetek: NEZETEK.slice(0, 1) })
  assert.deepEqual(l.map((x) => x.fajl), ['utana/a-b--asztali-vilag.png', 'utana/a-b-2--asztali-vilag.png', 'utana/a-b-3--asztali-vilag.png'])
})

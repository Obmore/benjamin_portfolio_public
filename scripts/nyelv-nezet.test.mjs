import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { NYELVEK, nyelviFajlok, nyelviOldalak, oldalNyelve } from './lib/nyelv-nezet.mjs'
import { ellenorizNyelviModulok } from './lib/modul-szkriptek.mjs'

function fixture(files) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'nyelv-'))
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dist, rel)), { recursive: true })
    fs.writeFileSync(path.join(dist, rel), text)
  }
  return fs.realpathSync(dist)
}

// two passes into one dist: each has its own entry, a script it appends by URL, a sheet it loads from a script, and its own world file; the horgony script is the same file in both
const pages = {
  'index.html': '<script type="module" src="/assets/fooldal-aaaaaaaa.js"></script><link rel="stylesheet" href="/assets/fooldal-aaaaaaaa.css">',
  'aszf/index.html': '<script type="module" src="/assets/jogi-aaaaaaaa.js"></script>',
  'en/index.html': '<script type="module" src="/assets/en-fooldal-bbbbbbbb.js"></script><link rel="modulepreload" href="/assets/tema-bbbbbbbb.js"><link rel="stylesheet" href="/assets/fooldal-aaaaaaaa.css">',
  'assets/fooldal-aaaaaaaa.js': 'import "./horgony-futtat-cccccccc.js"; const w="/vilag/vilag-aaaaaaaa.js"; const s="/assets/lazy-aaaaaaaa.css"',
  'assets/en-fooldal-bbbbbbbb.js': 'import "./horgony-futtat-cccccccc.js"; const w="/vilag/vilag-bbbbbbbb.js"; const m="a message ending in /nowhere.js"',
  'assets/jogi-aaaaaaaa.js': '',
  'assets/tema-bbbbbbbb.js': '',
  'assets/horgony-futtat-cccccccc.js': '',
  'assets/fooldal-aaaaaaaa.css': '',
  'assets/lazy-aaaaaaaa.css': '',
  'vilag/vilag-aaaaaaaa.js': 'hu world',
  'vilag/vilag-bbbbbbbb.js': 'en world',
}

test('a page belongs to the English pass by its folder', () => {
  assert.deepEqual(NYELVEK, ['hu', 'en'])
  assert.equal(oldalNyelve('en/works/index.html'), 'en')
  assert.equal(oldalNyelve('en\\works\\index.html'), 'en')
  assert.equal(oldalNyelve('munkaim/index.html'), 'hu')
  assert.equal(oldalNyelve('demos/kezikonyv/index.html'), 'hu')
  const dist = fixture(pages)
  assert.deepEqual(nyelviOldalak(dist, 'en').map((f) => path.relative(dist, f)), [path.join('en', 'index.html')])
})

test('each language gets the files its own pages load, through the scripts, and its own world file', () => {
  const dist = fixture(pages)
  const rel = (set) => [...set].map((f) => path.relative(dist, f).replaceAll('\\', '/')).sort()
  const hu = nyelviFajlok(dist, 'hu')
  assert.deepEqual(rel(hu.js), ['assets/fooldal-aaaaaaaa.js', 'assets/horgony-futtat-cccccccc.js', 'assets/jogi-aaaaaaaa.js'])
  assert.deepEqual(rel(hu.css), ['assets/fooldal-aaaaaaaa.css', 'assets/lazy-aaaaaaaa.css'])
  assert.deepEqual(rel(hu.world), ['vilag/vilag-aaaaaaaa.js'])
  const en = nyelviFajlok(dist, 'en')
  assert.deepEqual(rel(en.js), ['assets/en-fooldal-bbbbbbbb.js', 'assets/horgony-futtat-cccccccc.js', 'assets/tema-bbbbbbbb.js'])
  assert.deepEqual(rel(en.css), ['assets/fooldal-aaaaaaaa.css'])
  assert.deepEqual(rel(en.world), ['vilag/vilag-bbbbbbbb.js'])
  assert.equal(en.missing.size, 0, 'a string that only looks like a path is not a reference')
})

test('a page that names a file that is not in the build is reported as missing', () => {
  const dist = fixture({ ...pages, 'en/index.html': '<script type="module" src="/assets/gone-bbbbbbbb.js"></script>' })
  assert.deepEqual([...nyelviFajlok(dist, 'en').missing].map((f) => path.basename(f)), ['gone-bbbbbbbb.js'])
})

test('every language loads exactly one copy of a standalone script, and a missing second pass is reported', () => {
  const dist = fixture(pages)
  assert.deepEqual(ellenorizNyelviModulok(dist, ['horgony']), [])
  assert.equal(ellenorizNyelviModulok(dist, ['masolo']).length, 2)
  const csakMagyar = fixture(Object.fromEntries(Object.entries(pages).filter(([k]) => !k.startsWith('en/'))))
  const hibak = ellenorizNyelviModulok(csakMagyar, ['horgony'])
  assert.equal(hibak.length, 1)
  assert.match(hibak[0], /no English page was built/)
  assert.deepEqual(ellenorizNyelviModulok(csakMagyar, ['horgony'], ['hu']), [])
})

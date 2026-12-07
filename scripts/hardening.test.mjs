// The pure helpers of the stage 6 hardening report (scripts/lib/hardening.mjs).
import assert from 'node:assert/strict'
import test from 'node:test'
import { HALOZAT_PROFILOK, becsultIdo, formaz, halozatiSzabalyBent, hibak, sor, vilagAzElsoBetoltesben } from './lib/hardening.mjs'

test('becsultIdo adds one RTT per round and the bit time of the bytes', () => {
  // 50 000 B = 400 000 bit at 400 kbit/s = 1 s, plus 2 rounds of 0.4 s.
  assert.ok(Math.abs(becsultIdo(50_000, { kbps: 400, rttMs: 400 }, 2) - 1.8) < 1e-9)
  assert.equal(becsultIdo(0, { kbps: 400, rttMs: 0 }, 5), 0)
})

test('becsultIdo is monotonic in bytes and in the slowness of the profile', () => {
  const p = HALOZAT_PROFILOK
  assert.ok(becsultIdo(200_000, p['slow-3g']) > becsultIdo(100_000, p['slow-3g']))
  assert.ok(becsultIdo(100_000, p['2g']) > becsultIdo(100_000, p['slow-3g']))
  assert.ok(becsultIdo(100_000, p['slow-3g']) > becsultIdo(100_000, p['4g']))
})

test('becsultIdo rejects nonsense input', () => {
  assert.throws(() => becsultIdo(-1, { kbps: 1, rttMs: 0 }), RangeError)
  assert.throws(() => becsultIdo(NaN, { kbps: 1, rttMs: 0 }), RangeError)
  assert.throws(() => becsultIdo(1, { kbps: 0, rttMs: 0 }), RangeError)
  assert.throws(() => becsultIdo(1, { kbps: 1, rttMs: -1 }), RangeError)
})

test('sor and hibak: a null limit only reports, a number limit fails above it and passes at it', () => {
  const rows = [sor('a', 5, null, 'B'), sor('b', 10, 10, 'B'), sor('c', 11, 10, 'B')]
  assert.deepEqual(rows.map((r) => r.ok), [true, true, false])
  assert.deepEqual(hibak(rows).map((r) => r.nev), ['c'])
})

test('formaz prints bytes as KB, seconds with two decimals (an overrun of a few hundredths shows)', () => {
  assert.equal(formaz(2048, 'B'), '2.00 KB (2048 B)')
  assert.equal(formaz(1.84, 's'), '1.84 s')
  assert.notEqual(formaz(5.53, 's'), formaz(5.5, 's'))
})

test('vilagAzElsoBetoltesben finds world URLs only, ignoring query and hash', () => {
  const urlek = ['/assets/index-abc.js', '/vilag/vilag-12345678.js?x=1', '/assets/vilag-szoveg.css', '/fonts/a.woff2']
  assert.deepEqual(vilagAzElsoBetoltesben(urlek), ['/vilag/vilag-12345678.js?x=1'])
  assert.deepEqual(vilagAzElsoBetoltesben(['/assets/x.js']), [])
})

test('halozatiSzabalyBent reads both rule names from script text', () => {
  assert.deepEqual(halozatiSzabalyBent('a.connection?.saveData; b.effectiveType'), { saveData: true, effectiveType: true })
  assert.deepEqual(halozatiSzabalyBent('nothing'), { saveData: false, effectiveType: false })
})

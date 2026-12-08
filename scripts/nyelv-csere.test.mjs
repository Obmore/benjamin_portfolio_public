import assert from 'node:assert/strict'
import test from 'node:test'
import { ikerUtvonal } from './lib/nyelv-csere.mjs'

const gyoker = '/repo'
const van = (...fajlok) => (f) => fajlok.includes(f)

test('a content module with a twin resolves to the twin', () => {
  assert.equal(ikerUtvonal('/repo/src/content/fooldal.ts', gyoker, van('/repo/src/content/en/fooldal.ts')), '/repo/src/content/en/fooldal.ts')
})

test('a nested content module keeps its folder in the twin path', () => {
  assert.equal(ikerUtvonal('/repo/src/content/szegmensek/gepkonyv.ts', gyoker, van('/repo/src/content/en/szegmensek/gepkonyv.ts')), '/repo/src/content/en/szegmensek/gepkonyv.ts')
})

test('a content module without a twin stays as it is', () => {
  assert.equal(ikerUtvonal('/repo/src/content/mintak.ts', gyoker, van()), null)
})

test('a twin is never swapped again, and files outside src/content are never swapped', () => {
  assert.equal(ikerUtvonal('/repo/src/content/en/fooldal.ts', gyoker, () => true), null)
  assert.equal(ikerUtvonal('/repo/src/site/render.tsx', gyoker, () => true), null)
  assert.equal(ikerUtvonal('/repo/src/data/pricing.ts', gyoker, () => true), null)
})

test('a query string rides along, and Windows separators are accepted', () => {
  assert.equal(ikerUtvonal('/repo/src/content/fooldal.ts?x=1', gyoker, van('/repo/src/content/en/fooldal.ts')), '/repo/src/content/en/fooldal.ts?x=1')
  assert.equal(ikerUtvonal('C:\\repo\\src\\content\\fooldal.ts', 'C:\\repo', van('C:/repo/src/content/en/fooldal.ts')), 'C:/repo/src/content/en/fooldal.ts')
})

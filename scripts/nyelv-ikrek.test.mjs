import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import * as HU from '../src/content/alapadatok.ts'
import * as EN from '../src/content/en/alapadatok.ts'
import { OLDALAK as HU_OLDALAK, STATIKUS_OLDALAK as HU_STATIKUS } from '../src/content/oldalak.ts'
import { OLDALAK as EN_OLDALAK, STATIKUS_OLDALAK as EN_STATIKUS } from '../src/content/en/oldalak.ts'
import { PAROK, angolElo, masikNyelv } from '../src/content/en/nyelvek.ts'
import { ANGOL_ELES } from '../src/content/beallitasok.ts'

const gyoker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const olvas = (rel) => fs.readFileSync(path.join(gyoker, rel), 'utf8')

test('the legal facts of the English twin are the Hungarian module\'s own (the English imprint states the same things)', () => {
  for (const kulcs of ['nev', 'jogiNev', 'rovidNev', 'nyilvantartasiSzam', 'adoszam', 'email', 'linkedin']) assert.equal(EN.VALLALKOZO[kulcs], HU.VALLALKOZO[kulcs], kulcs)
  assert.deepEqual(EN.VALLALKOZO.szekhely, HU.VALLALKOZO.szekhely)
  assert.equal(EN.SITE_URL, HU.SITE_URL)
  assert.equal(EN.TELEFON, HU.TELEFON)
  assert.equal(EN.levelCim({ targy: 'Hi', torzs: 'a b' }), HU.levelCim({ targy: 'Hi', torzs: 'a b' }))
})

test('the English registry has the same page ids, in the same order, as the Hungarian one, under /en/', () => {
  assert.deepEqual(EN_OLDALAK.map((o) => o.id), HU_OLDALAK.map((o) => o.id))
  for (const o of EN_OLDALAK) assert.ok(o.utvonal.startsWith('/en/'), o.utvonal)
  for (const o of EN_STATIKUS) assert.ok(o.utvonal.startsWith('/en/'), o.utvonal)
  assert.equal(new Set([...HU_OLDALAK, ...EN_OLDALAK].map((o) => o.utvonal)).size, HU_OLDALAK.length + EN_OLDALAK.length)
  assert.ok(HU_STATIKUS.every((o) => !o.utvonal.startsWith('/en/')), 'the Hungarian registry no longer holds an English page')
})

test('every English template is the Hungarian one with lang="en" (the words come from the twins, never from the template)', () => {
  for (const o of HU_OLDALAK) {
    const en = EN_OLDALAK.find((e) => e.id === o.id)
    assert.equal(olvas(en.sablon), olvas(o.sablon).replace('lang="hu"', 'lang="en"'), `${en.sablon} must equal ${o.sablon} but for lang`)
  }
})

test('the pairs cover every Hungarian page that has an English one, and the live gate names each of them', () => {
  assert.deepEqual(PAROK.map((p) => p.id), [...HU_OLDALAK.map((o) => o.id), 'imprint'])
  assert.deepEqual(Object.keys(ANGOL_ELES).sort(), PAROK.map((p) => p.id).sort())
  for (const p of PAROK) {
    assert.equal(angolElo(p.id, false), true, 'a preview build has every English page')
    assert.equal(angolElo(p.id, true), ANGOL_ELES[p.id])
  }
})

test('the language pair leads to the counterpart, to the other home page when there is none, and to nothing while the English page is unapproved', () => {
  assert.deepEqual(masikNyelv('/munkaim/', 'hu', false), { href: '/en/works/', azonos: true })
  assert.deepEqual(masikNyelv('/en/packages/', 'en', false), { href: '/megrendeles/', azonos: true })
  assert.deepEqual(masikNyelv('/aszf/', 'hu', false), { href: '/en/', azonos: false })
  assert.deepEqual(masikNyelv('/en/imprint/', 'en', true), { href: '/impresszum/', azonos: true })
  // the live gate under test is the test's own (the real one changes whenever the owner approves a page)
  const kapu = { fooldal: false, munkaim: false, csomagok: false, imprint: true }
  assert.equal(masikNyelv('/munkaim/', 'hu', true, kapu), null, 'the live build has no link to an unapproved page')
  assert.deepEqual(masikNyelv('/impresszum/', 'hu', true, kapu), { href: '/en/imprint/', azonos: true }, 'the imprint is approved')
  assert.equal(masikNyelv('/aszf/', 'hu', true, kapu), null, 'no English home page in the live build: nowhere to go')
  assert.deepEqual(masikNyelv('/aszf/', 'hu', true, { ...kapu, fooldal: true }), { href: '/en/', azonos: false }, 'the terms lead to the English home page once it is approved')
  assert.deepEqual(masikNyelv('/munkaim/', 'hu', true, { ...kapu, munkaim: true }), { href: '/en/works/', azonos: true })
})

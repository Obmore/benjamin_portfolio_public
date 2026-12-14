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
import { CSOMAGOK_LAB as HU_LAB } from '../src/content/csomagok.ts'
import { CSOMAGOK_LAB as EN_LAB } from '../src/content/en/csomagok.ts'

const gyoker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const olvas = (rel) => fs.readFileSync(path.join(gyoker, rel), 'utf8')

test('the legal facts of the English twin are the Hungarian module\'s own (the English imprint states the same things)', () => {
  for (const kulcs of ['jogiNev', 'rovidNev', 'nyilvantartasiSzam', 'adoszam', 'email', 'linkedin']) assert.equal(EN.VALLALKOZO[kulcs], HU.VALLALKOZO[kulcs], kulcs)
  assert.equal(EN.VALLALKOZO.nev.split(' ').reverse().join(' '), HU.VALLALKOZO.nev, 'the display name is the same two words, in English order')
  assert.deepEqual(EN.VALLALKOZO.szekhely, HU.VALLALKOZO.szekhely)
  assert.equal(EN.SITE_URL, HU.SITE_URL)
  assert.equal(EN.TELEFON, HU.TELEFON)
  assert.equal(EN.levelCim({ targy: 'Hi', torzs: 'a b' }), HU.levelCim({ targy: 'Hi', torzs: 'a b' }))
})

// A Hungarian page has an English twin when the live gate (ANGOL_ELES) names it; a Hungarian-only page (the CRA pre-screening) is in neither the English registry nor that gate.
const vanAngol = (o) => Object.hasOwn(ANGOL_ELES, o.id)

test('the English registry has the same page ids, in the same order, as the Hungarian pages that have an English twin, under /en/', () => {
  assert.deepEqual(EN_OLDALAK.map((o) => o.id), HU_OLDALAK.filter(vanAngol).map((o) => o.id))
  assert.deepEqual(HU_OLDALAK.filter((o) => !vanAngol(o)).map((o) => o.id), ['craElozures'], 'the one Hungarian-only page is the CRA pre-screening')
  for (const o of EN_OLDALAK) assert.ok(o.utvonal.startsWith('/en/'), o.utvonal)
  for (const o of EN_STATIKUS) assert.ok(o.utvonal.startsWith('/en/'), o.utvonal)
  assert.equal(new Set([...HU_OLDALAK, ...EN_OLDALAK].map((o) => o.utvonal)).size, HU_OLDALAK.length + EN_OLDALAK.length)
  assert.ok(HU_STATIKUS.every((o) => !o.utvonal.startsWith('/en/')), 'the Hungarian registry no longer holds an English page')
})

test('every English template is the Hungarian one with lang="en" (the words come from the twins, never from the template)', () => {
  for (const o of HU_OLDALAK.filter(vanAngol)) {
    const en = EN_OLDALAK.find((e) => e.id === o.id)
    assert.equal(olvas(en.sablon), olvas(o.sablon).replace('lang="hu"', 'lang="en"'), `${en.sablon} must equal ${o.sablon} but for lang`)
  }
})

test('the pairs cover every Hungarian page that has an English one, and the live gate names each of them', () => {
  assert.deepEqual(PAROK.map((p) => p.id), [...HU_OLDALAK.filter(vanAngol).map((o) => o.id), 'imprint'])
  assert.deepEqual(Object.keys(ANGOL_ELES).sort(), PAROK.map((p) => p.id).sort())
  for (const p of PAROK) {
    assert.equal(angolElo(p.id, false), true, 'a preview build has every English page')
    assert.equal(angolElo(p.id, true), ANGOL_ELES[p.id])
  }
})

test('the language pair leads to the counterpart, to the other home page when there is none, and to nothing while the English page is unapproved', () => {
  assert.deepEqual(masikNyelv('/weboldal/', 'hu', false), { href: '/en/website/', azonos: true })
  assert.deepEqual(masikNyelv('/en/engineering/', 'en', false), { href: '/mernoki/', azonos: true })
  assert.deepEqual(masikNyelv('/aszf/', 'hu', false), { href: '/en/', azonos: false })
  assert.deepEqual(masikNyelv('/en/imprint/', 'en', true), { href: '/impresszum/', azonos: true })
  // The live build follows the gate: a page leads to its English counterpart only when that page is approved (the test reads the gate, so flipping a page does not break it).
  for (const [hu, id, en] of [['/weboldal/', 'weboldal', '/en/website/'], ['/mernoki/', 'mernoki', '/en/engineering/'], ['/egyedi/', 'egyedi', '/en/custom/'], ['/kapcsolat/', 'kapcsolat', '/en/contact/']]) {
    assert.deepEqual(masikNyelv(hu, 'hu', true), ANGOL_ELES[id] ? { href: en, azonos: true } : null, `${hu}: the live build has no link to an unapproved page`)
  }
  assert.deepEqual(masikNyelv('/impresszum/', 'hu', true), { href: '/en/imprint/', azonos: true }, 'the imprint is approved')
  assert.deepEqual(masikNyelv('/aszf/', 'hu', true), ANGOL_ELES.fooldal ? { href: '/en/', azonos: false } : null, 'a page with no counterpart leads to the English home page, when that is approved; else nowhere')
  // The Hungarian-only CRA page has no counterpart either: its language switch leads to the English home page (when approved), never to an English CRA page.
  assert.deepEqual(masikNyelv('/cra-elozures/', 'hu', false), { href: '/en/', azonos: false })
  assert.deepEqual(masikNyelv('/cra-elozures/', 'hu', true), ANGOL_ELES.fooldal ? { href: '/en/', azonos: false } : null)
})

test('the English packages foot ends with one sentence on the language of the quote and the terms; the Hungarian foot is unchanged', () => {
  assert.equal(HU_LAB.fizetes.split('{aszf}').length, 2)
  assert.equal(EN_LAB.fizetes.split('{aszf}').length, 2, 'the one link to the terms stays')
  assert.match(EN_LAB.fizetes, /Details: \{aszf\}\. I write quotes and correspond in English if you prefer; the terms are available in Hungarian only\.$/)
  assert.ok(!/Hungarian only/.test(HU_LAB.fizetes + HU_LAB.dij), 'the Hungarian page has no such sentence')
})

import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG, UJ_KEP, ertekMegjelenik } from '../src/content/bemutatok.ts'
import { kerdes } from '../src/content/kerdes.ts'
import { TENYEK } from '../src/content/munkak.ts'
import { isAmountKey } from '../src/data/pricing.ts'

const fajl = (rel) => new URL(`../${rel}`, import.meta.url)

test('the demo cards: one record for each id, ids unique, every demo folder exists', () => {
  assert.equal(new Set(KARTYA_SORREND).size, KARTYA_SORREND.length)
  assert.deepEqual(Object.keys(KARTYAK).sort(), [...KARTYA_SORREND].sort())
  for (const id of KARTYA_SORREND) assert.ok(existsSync(fajl(`public/demos/${id}/index.html`)), id)
})

test('the existing demos come from the works facts (name, address and picture are not repeated here); the new demo carries its own', () => {
  const tenyIdk = new Set(TENYEK.map((t) => t.id))
  for (const id of KARTYA_SORREND) {
    const k = KARTYAK[id]
    if (id === 'termekoldal-ellenorzo') {
      assert.ok(k.nev && k.mireJo && k.uj === true, 'the new demo has its own name, sentence and the "new" mark')
      assert.equal(tenyIdk.has(id), false, 'it is not a work fact: the cards are its only place')
    } else {
      assert.ok(tenyIdk.has(id), `${id} is a work fact`)
      assert.equal(k.nev, undefined)
      assert.equal(k.mireJo, undefined)
    }
  }
  for (const f of [`${UJ_KEP.alap}-640.webp`, `${UJ_KEP.alap}-1200.webp`]) assert.ok(existsSync(fajl(`public${f}`)), f)
})

test('a price on a card is an amount of src/data/pricing.ts; no price is written here', () => {
  for (const id of KARTYA_SORREND) {
    const { ar } = KARTYAK[id]
    if (ar !== null && !(typeof ar === 'object' && 'kerdes' in ar)) {
      assert.ok(isAmountKey(ar.osszeg), `${id}: ${ar.osszeg} is not a key of AMOUNTS`)
      assert.equal(typeof ar.utotag, 'string')
    }
  }
})

test('the call to action says the approved words', () => {
  assert.equal(KARTYA_SZOVEG.gomb, 'Ilyet szeretnék a saját adatainkkal')
})

test('an open price or time shows its placeholder in the preview and never in the live build', () => {
  const q = kerdes('x')
  assert.deepEqual(ertekMegjelenik(q, false), { fajta: 'helyorzo', kerdes: 'x' })
  assert.deepEqual(ertekMegjelenik(q, true), { fajta: 'nincs' })
  assert.deepEqual(ertekMegjelenik(null, false), { fajta: 'nincs' })
  assert.deepEqual(ertekMegjelenik(null, true), { fajta: 'nincs' })
  assert.deepEqual(ertekMegjelenik('2 hét', true), { fajta: 'ertek', ertek: '2 hét' })
  assert.deepEqual(ertekMegjelenik({ osszeg: 'orderFormSheet', utotag: '-tól' }, true), { fajta: 'ertek', ertek: { osszeg: 'orderFormSheet', utotag: '-tól' } })
})

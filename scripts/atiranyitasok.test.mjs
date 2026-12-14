import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ATIRANYITASOK, atiranyitasokEpitesre } from '../src/content/atiranyitasok.ts'

test('while the English home page is not built, the old English addresses lead to the Hungarian home page; nothing else changes', () => {
  assert.equal(atiranyitasokEpitesre(true), ATIRANYITASOK)
  const zarva = atiranyitasokEpitesre(false)
  assert.equal(zarva.length, ATIRANYITASOK.length)
  for (const [i, a] of zarva.entries()) {
    const eredeti = ATIRANYITASOK[i]
    if (eredeti.nyelv === 'en' && eredeti.to === '/en/') assert.equal(a.to, '/', a.from)
    else assert.deepEqual(a, eredeti)
  }
  assert.ok(zarva.some((a) => a.nyelv === 'en'), 'the list still has the old English addresses')
})

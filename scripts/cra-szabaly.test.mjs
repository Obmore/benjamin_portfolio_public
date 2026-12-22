import assert from 'node:assert/strict'
import test from 'node:test'
import { ENGEDETT_MONDAT, latszoSzoveg, szoveghibak } from './lib/cra-szabaly.mjs'

test('the page text is read without scripts, styles and comments, with entities decoded and attribute texts added', () => {
  const html = '<head><title>A &amp; B</title><meta name="description" content="Leírás" /><script>var audit=1</script><style>.audit{}</style></head><body><!-- audit --><p>Egy&nbsp;sor <a aria-label="Név">link</a></p></body>'
  const szoveg = latszoSzoveg(html)
  assert.match(szoveg, /A & B/)
  assert.match(szoveg, /Egy sor/)
  assert.match(szoveg, /Leírás/)
  assert.match(szoveg, /Név/)
  assert.doesNotMatch(szoveg, /audit/)
})

test('forbidden expressions are found in any case and spelling', () => {
  for (const rossz of ['CRA-kész termék', 'cra megfelelő', 'Megfelelőségi felmérés', 'tanúsított labor', 'Audit', 'már forgalomban lévő termékekre is', 'kedvező ár', '50% előleg', 'fizetési határidő 8 nap']) {
    assert.notEqual(szoveghibak(rossz).length, 0, rossz)
  }
})

test('"tanúsítás" and "megfelelőségértékelés" may stand only after "nem"', () => {
  assert.deepEqual(szoveghibak('Ez nem tanúsítás, nem megfelelőségértékelés és nem jogi tanácsadás.'), [])
  assert.equal(szoveghibak('Tanúsítás készül.').length, 1)
  assert.equal(szoveghibak('Ez megfelelőségértékelés.').length, 1)
  assert.equal(szoveghibak('nem tanúsítás, de megfelelőségértékelés').length, 1)
})

test('the one approved payment sentence passes, once and word for word; any other mention of an advance does not', () => {
  assert.deepEqual(szoveghibak(`Ár: termékenként. ${ENGEDETT_MONDAT} Ha nem folytatja, nem fizet.`), [])
  assert.equal(szoveghibak(`${ENGEDETT_MONDAT} ${ENGEDETT_MONDAT}`).length, 1)
  assert.notEqual(szoveghibak(`${ENGEDETT_MONDAT} 50% előleg jár.`).length, 0)
  assert.equal(szoveghibak('Előleget kérek, a számlát a második rész átadása után küldöm.').length, 1)
})

test('the approved wording passes', () => {
  assert.deepEqual(szoveghibak('CRA-előszűrés hálózatra csatlakozó termékekhez. A megfelelőségi nyilatkozat kiadása és a termék besorolásáért viselt felelősség a gyártóé. Ha nem folytatja, nem fizet.'), [])
})

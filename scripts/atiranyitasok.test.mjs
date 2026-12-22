import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ATIRANYITASOK, KARRIER_HELYE, atiranyitasokEpitesre } from '../src/content/atiranyitasok.ts'
import { atiranyitasHibak, atiranyitasOldal, csereKifejezes, kulsoCel } from '../src/site/atiranyitas.ts'

test('while the English home page is not built, the old English addresses lead to the Hungarian home page; nothing else changes', () => {
  assert.equal(atiranyitasokEpitesre(true), ATIRANYITASOK)
  const zarva = atiranyitasokEpitesre(false)
  assert.equal(zarva.length, ATIRANYITASOK.length)
  for (const [i, a] of zarva.entries()) {
    const eredeti = ATIRANYITASOK[i]
    if (eredeti.nyelv === 'en') {
      assert.equal(a.to, eredeti.to === '/en/website/' ? '/weboldal/' : '/mernoki/', a.from)
      assert.equal(a.horgonyok['#szolgaltatas-gepkonyv'], '/mernoki/#gepkonyv')
    } else assert.deepEqual(a, eredeti)
  }
  assert.ok(zarva.some((a) => a.nyelv === 'en'), 'the list still has the old English addresses')
})

test('the list has no error, and the CV and the experience lead to the career site', () => {
  assert.deepEqual(atiranyitasHibak(ATIRANYITASOK), [])
  for (const from of ['/cv/', '/tapasztalat/']) {
    const a = ATIRANYITASOK.find((x) => x.from === from)
    assert.ok(a && a.to.startsWith(`${KARRIER_HELYE}/`) && kulsoCel(a.to), from)
  }
})

test('an address on the career site is a valid target; another host, a query or a second hash is not', () => {
  const alap = { from: '/proba/', cim: 'Átirányítás', link: 'Tovább' }
  assert.deepEqual(atiranyitasHibak([{ ...alap, to: `${KARRIER_HELYE}/` }]), [])
  assert.deepEqual(atiranyitasHibak([{ ...alap, to: `${KARRIER_HELYE}/cv/#evek` }]), [])
  for (const to of ['https://masik.example/', `${KARRIER_HELYE}.masik.example/`, `${KARRIER_HELYE}/?a=1`, `${KARRIER_HELYE}/#a#b`, `${KARRIER_HELYE}/ cv/`, 'http://ottbenjamin.hu/', 'https://ottbenjamin.hu@masik.example/', '//masik.example/', `${KARRIER_HELYE}/\\masik.example`, `${KARRIER_HELYE}/\tcv/`, `${KARRIER_HELYE}/\ncv/`, '/\tmasik.example/', 'HTTPS://OTTBENJAMIN.HU/'])
    assert.equal(atiranyitasHibak([{ ...alap, to }]).length, 1, to)
})

test('a target on the career site is written as it is: nothing of the visitor is carried there, and the canonical is its own address', () => {
  assert.equal(csereKifejezes(`${KARRIER_HELYE}/`), JSON.stringify(`${KARRIER_HELYE}/`))
  assert.equal(csereKifejezes('/weboldal/'), '"/weboldal/" + location.search + location.hash')
  const a = ATIRANYITASOK.find((x) => x.from === '/cv/')
  const ertekek = { papir: '#fff', lap: '#fff', tinta: '#000', jel: '#c90' }
  const oldal = atiranyitasOldal(a, ertekek, ertekek)
  assert.equal(a.to, `${KARRIER_HELYE}/#kapcsolat`)
  assert.ok(oldal.includes(`<link rel="canonical" href="${KARRIER_HELYE}/" />`))
  assert.ok(oldal.includes(`<meta http-equiv="refresh" content="0; url=${KARRIER_HELYE}/#kapcsolat" />`))
  assert.ok(oldal.includes(`location.replace("${KARRIER_HELYE}/#kapcsolat")`))
})

test('an old anchor goes to its new place with the query, any other hash behaves as before', () => {
  const a = ATIRANYITASOK.find((x) => x.from === '/megrendeles/')
  const cel = (hash) => new Function('location', `return ${csereKifejezes(a.to, a.horgonyok)}`)({ search: '?a=1', hash })
  assert.equal(cel('#szolgaltatas-bemutatkozo'), '/weboldal/?a=1#bemutatkozo')
  assert.equal(cel('#szolgaltatas-lapszabaszat'), '/mernoki/?a=1#lapszabaszat')
  assert.equal(cel('#kapcsolat'), '/kapcsolat/?a=1')
  assert.equal(cel('#mas'), '/weboldal/?a=1#mas')
  assert.equal(cel('#evek'), `${KARRIER_HELYE}/#palya`)
  assert.equal(cel(''), '/weboldal/?a=1')
})

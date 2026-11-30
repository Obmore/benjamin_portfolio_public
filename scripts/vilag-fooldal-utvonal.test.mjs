import assert from 'node:assert/strict'
import test from 'node:test'
import { csakSimaHorgony } from '../src/site/vilag-fooldal/sima-horgony.ts'
import { MEGALLOK, MEGALLO_P, aktualisMegallo, horgonyok, megallokLista, partnerekHely, utvonalHely } from '../src/site/vilag-fooldal/utvonal.ts'
import { ATMENET_FEL, atmenetLista, fejezetLista } from '../src/vilag/idovonal.ts'

const EPS = 1e-12

test('MEGALLO_P: values in MEGALLOK order are strictly increasing and match the route positions', () => {
  const vart = [0, 0.15, 0.39, 0.56, 0.76, 0.8, 1]
  const ertekek = MEGALLOK.map((id) => MEGALLO_P[id])
  assert.equal(ertekek.length, vart.length)
  for (let i = 0; i < ertekek.length; i++) {
    assert.ok(Math.abs(ertekek[i] - vart[i]) < EPS, `index ${i}: ${ertekek[i]} !== ${vart[i]}`)
    if (i > 0) assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
})

test('horgonyok: 7 equal stops and strictly increasing anchors on overlap', () => {
  assert.deepEqual(horgonyok([], 800, 4800), [])

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, 4800)
  assert.deepEqual(
    h.map((x) => x.y),
    [0, 800, 1600, 2400, 3200, 4000, 4800],
  )
  const hLablec = horgonyok(meretek, 800, 5600)
  assert.equal(hLablec[hLablec.length - 1].y, 4800)
  assert.equal(utvonalHely(4800, hLablec), 1)
  assert.equal(utvonalHely(5600, hLablec), 1)
  assert.equal(aktualisMegallo(5600, hLablec), 'kapcsolat')

  const atfedo = MEGALLOK.map((id, i) => ({ id, teteje: i === 2 ? 800 : i * 800, magassag: 800 }))
  const hAtfedo = horgonyok(atfedo, 800, 4800)
  for (let i = 1; i < hAtfedo.length; i++) {
    assert.ok(hAtfedo[i].y > hAtfedo[i - 1].y, `anchor ${i} (${hAtfedo[i].y}) <= anchor ${i - 1} (${hAtfedo[i - 1].y})`)
  }
})

test('utvonalHely: anchor values, midpoint interpolation, clamping and identical y', () => {
  assert.equal(utvonalHely(100, []), 0)

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, 4800)
  for (const pont of h) {
    assert.ok(Math.abs(utvonalHely(pont.y, h) - pont.p) < EPS)
  }
  assert.ok(Math.abs(utvonalHely(400, h) - (h[0].p + h[1].p) / 2) < EPS)
  assert.equal(utvonalHely(-50, h), h[0].p)
  assert.equal(utvonalHely(6000, h), h[h.length - 1].p)

  const azonosY = [
    { id: 'nyitas', y: 100, p: 0 },
    { id: 'gepadat', y: 100, p: 0.15 },
    { id: 'kapcsolat', y: 200, p: 1 },
  ]
  assert.equal(utvonalHely(100, azonosY), 0.15)
})

test('aktualisMegallo: nearest anchor and earlier stop on a tie', () => {
  assert.equal(aktualisMegallo(0, []), 'nyitas')

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, 4800)
  assert.equal(aktualisMegallo(100, h), 'nyitas')
  assert.equal(aktualisMegallo(700, h), 'gepadat')
  assert.equal(aktualisMegallo(400, h), 'nyitas')
  assert.equal(aktualisMegallo(1200, h), 'gepadat')

  const azonosY = [
    { id: 'partnerek', y: 1000, p: 0.8 },
    { id: 'kapcsolat', y: 1000, p: 1 },
  ]
  assert.equal(aktualisMegallo(1000, azonosY), 'kapcsolat')
})

test('csakSimaHorgony: plain-only anchors and non-matching fragments', () => {
  for (const h of ['#munkak', '#retegek', '#naplo', '#munkaim', '#projektek', '#kompetenciak', '#demok', '#munka', '#muhely']) {
    assert.equal(csakSimaHorgony(h), true, h)
  }
  for (const h of ['#kapcsolat', '#partnerek', '', '#%E0']) {
    assert.equal(csakSimaHorgony(h), false, h)
  }
  assert.equal(
    csakSimaHorgony('#h-munkak'),
    false,
    '#h-munkak is a child id inside #munkak and returns false in Node because document is undefined',
  )
})

test('horgonyok with a top inset centres short panels in the free area and places tall panels at the inset', () => {
  const nezet = 740
  const fent = 114
  const max = 6000
  const szabadKozep = fent + (nezet - fent) / 2
  const m = [
    { id: 'nyitas', teteje: 114, magassag: 320 },
    { id: 'gepadat', teteje: 1000, magassag: 300 },
    { id: 'honlap', teteje: 2000, magassag: 700 },
    { id: 'evek', teteje: 2000, magassag: 700 },
    { id: 'palyazat', teteje: 3200, magassag: 360 },
    { id: 'partnerek', teteje: 4200, magassag: 340 },
    { id: 'kapcsolat', teteje: 5200, magassag: 280 },
  ]
  const h = horgonyok(m, nezet, max, fent)

  assert.equal(h.length, MEGALLOK.length)
  assert.equal(h[0].y, 0)
  assert.ok(Math.abs(m[1].teteje + m[1].magassag / 2 - h[1].y - szabadKozep) < EPS)
  assert.ok(Math.abs(m[2].teteje - h[2].y - fent) < EPS)
  for (let i = 1; i < h.length; i++) {
    assert.ok(h[i].y > h[i - 1].y)
  }
  const utolso = h[h.length - 1]
  assert.ok(utolso.y < max)
  assert.ok(Math.abs(m[6].teteje + m[6].magassag / 2 - utolso.y - szabadKozep) < EPS)
})

test('stops without Pályázat: the six other stops in order, at the same route positions', () => {
  const nelkul = megallokLista(false)
  assert.deepEqual(nelkul, ['nyitas', 'gepadat', 'honlap', 'evek', 'partnerek', 'kapcsolat'])
  assert.deepEqual(megallokLista(true), [...MEGALLOK])
  const teljes = fejezetLista(true)
  for (const id of ['honlap', 'evek', 'palyazat']) {
    assert.equal(MEGALLO_P[id], teljes.find((f) => f.id === id).nyugalom)
  }
  const ertekek = nelkul.map((id) => MEGALLO_P[id])
  for (let i = 1; i < ertekek.length; i++) {
    assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
  const h = horgonyok(
    nelkul.map((id, i) => ({ id, teteje: i * 800, magassag: 800 })),
    800,
    4000,
  )
  assert.deepEqual(h.map((x) => x.id), nelkul)
  assert.deepEqual(h.map((x) => x.y), [0, 800, 1600, 2400, 3200, 4000])
})

test('Partnerek without Pályázat: just before the hand-over into Kapcsolat, after the Évek rest', () => {
  assert.equal(partnerekHely(true), 0.8)
  assert.equal(MEGALLO_P.partnerek, 0.8)
  const kezdet = atmenetLista(false).at(-1) - ATMENET_FEL
  const evek = fejezetLista(false).find((f) => f.id === 'evek')
  assert.ok(partnerekHely(false) < kezdet)
  assert.ok(partnerekHely(false) > evek.nyugalom)
  assert.ok(Math.abs(partnerekHely(false) - 0.6) < EPS)
  assert.ok(Math.abs((kezdet - partnerekHely(false)) - (atmenetLista(true).at(-1) - ATMENET_FEL - 0.8)) < EPS)
})

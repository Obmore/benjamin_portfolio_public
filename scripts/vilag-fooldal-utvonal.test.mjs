import assert from 'node:assert/strict'
import test from 'node:test'
import { csakSimaHorgony } from '../src/site/vilag-fooldal/sima-horgony.ts'
import { MEGALLOK, MEGALLO_P, MUNKA_MEGALLOK, aktualisMegallo, horgonyok, megallokLista, munkaHely, partnerekHely, utvonalHely } from '../src/site/vilag-fooldal/utvonal.ts'
import { ALLOMAS_MUNKAK } from '../src/content/munkak.ts'
import { ATMENET_FEL, atmenetLista, fejezetAt, fejezetLista, jelenetPl, lathatok, munkaPl } from '../src/vilag/idovonal.ts'
import { nezetNev } from '../src/vilag/nezet.ts'

const EPS = 1e-12

test('MEGALLO_P: values in MEGALLOK order are strictly increasing and match the route positions', () => {
  const vart = [0, 0.15, 0.39, 0.465, 0.4993, 0.5336, 0.5679, 0.6022, 0.717, 0.834, 0.84, 1]
  const ertekek = MEGALLOK.map((id) => MEGALLO_P[id])
  assert.equal(ertekek.length, vart.length)
  for (let i = 0; i < ertekek.length; i++) {
    assert.ok(Math.abs(ertekek[i] - vart[i]) < 1e-9, `index ${i}: ${ertekek[i]} !== ${vart[i]}`)
    if (i > 0) assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
})

// every stop one viewport tall, one after the other: the last one's anchor is the bottom of the page
const N = MEGALLOK.length
const ALJA = (N - 1) * 800

test('horgonyok: equal stops and strictly increasing anchors on overlap', () => {
  assert.equal(N, 12)
  assert.deepEqual(horgonyok([], 800, ALJA), [])

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, ALJA)
  assert.deepEqual(
    h.map((x) => x.y),
    MEGALLOK.map((_, i) => i * 800),
  )
  const hLablec = horgonyok(meretek, 800, ALJA + 800)
  assert.equal(hLablec[hLablec.length - 1].y, ALJA)
  assert.equal(utvonalHely(ALJA, hLablec), 1)
  assert.equal(utvonalHely(ALJA + 800, hLablec), 1)
  assert.equal(aktualisMegallo(ALJA + 800, hLablec), 'kapcsolat')

  const atfedo = MEGALLOK.map((id, i) => ({ id, teteje: i === 2 ? 800 : i * 800, magassag: 800 }))
  const hAtfedo = horgonyok(atfedo, 800, ALJA)
  for (let i = 1; i < hAtfedo.length; i++) {
    assert.ok(hAtfedo[i].y > hAtfedo[i - 1].y, `anchor ${i} (${hAtfedo[i].y}) <= anchor ${i - 1} (${hAtfedo[i - 1].y})`)
  }
})

test('utvonalHely: anchor values, midpoint interpolation, clamping and identical y', () => {
  assert.equal(utvonalHely(100, []), 0)

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, ALJA)
  for (const pont of h) {
    assert.ok(Math.abs(utvonalHely(pont.y, h) - pont.p) < EPS)
  }
  assert.ok(Math.abs(utvonalHely(400, h) - (h[0].p + h[1].p) / 2) < EPS)
  assert.equal(utvonalHely(-50, h), h[0].p)
  assert.equal(utvonalHely(ALJA + 1200, h), h[h.length - 1].p)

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

  assert.equal(h.length, m.length)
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

test('stops without Pályázat: the eleven other stops in order, at the same route positions', () => {
  const nelkul = megallokLista(false)
  assert.deepEqual(nelkul, ['nyitas', 'gepadat', 'honlap', ...MUNKA_MEGALLOK, 'evek', 'partnerek', 'kapcsolat'])
  assert.deepEqual(megallokLista(true), [...MEGALLOK])
  const teljes = fejezetLista(true)
  for (const id of ['gepadat', 'honlap', 'evek', 'palyazat']) {
    assert.equal(MEGALLO_P[id], teljes.find((f) => f.id === id).nyugalom)
  }
  const ertekek = nelkul.map((id) => MEGALLO_P[id])
  for (let i = 1; i < ertekek.length; i++) {
    assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
  const h = horgonyok(
    nelkul.map((id, i) => ({ id, teteje: i * 800, magassag: 800 })),
    800,
    (nelkul.length - 1) * 800,
  )
  assert.deepEqual(h.map((x) => x.id), nelkul)
  assert.deepEqual(h.map((x) => x.y), nelkul.map((_, i) => i * 800))
})

test('Partnerek without Pályázat: just before the hand-over into Kapcsolat, after the Évek rest', () => {
  assert.equal(partnerekHely(true), 0.84)
  assert.equal(MEGALLO_P.partnerek, 0.84)
  const kezdet = atmenetLista(false).at(-1) - ATMENET_FEL
  const evek = fejezetLista(false).find((f) => f.id === 'evek')
  assert.ok(partnerekHely(false) < kezdet)
  assert.ok(partnerekHely(false) > evek.nyugalom)
  assert.ok(Math.abs(partnerekHely(false) - 0.72) < EPS)
  assert.ok(Math.abs((kezdet - partnerekHely(false)) - (atmenetLista(true).at(-1) - ATMENET_FEL - 0.84)) < EPS)
})

test('works stops: one per work in the station\'s order, each where the station\'s camera rests at that screen, all inside the works chapter and its own look', () => {
  assert.deepEqual(MUNKA_MEGALLOK, ALLOMAS_MUNKAK.map((id) => `munka-${id}`))
  const munkak = fejezetLista(true).find((f) => f.id === 'munkak')
  assert.ok(Math.abs(munkaHely(0) - munkak.nyugalom) < EPS, 'the route lane\'s Munkák key goes to the first work')
  MUNKA_MEGALLOK.forEach((id, k) => {
    const p = MEGALLO_P[id]
    assert.equal(p, munkaHely(k))
    assert.ok(Math.abs(jelenetPl('munkak', p) - munkaPl(k, MUNKA_MEGALLOK.length)) < EPS, `${id}: the station's own progress`)
    assert.equal(fejezetAt(p).id, 'munkak', id)
    // nothing of another scene is drawn at a work's stop, and the look is the station's Színpad
    const l = lathatok(p)
    assert.equal(l.length, 1, id)
    assert.equal(l[0].jelenet, 'munkak', id)
    assert.ok(l[0].gain > 0.999, id)
    assert.equal(nezetNev(p), 'szinpad', id)
  })
})

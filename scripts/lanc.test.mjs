import assert from 'node:assert/strict'
import test from 'node:test'
import { BORDA, ELAVULT, HATAR, HOSSZ, KERES, bordak, crc16, fogad, gorbe, kezdet, lepes, olvas, uzenet } from '../src/site/lanc-mag.ts'
import { ELO, GORBE_HOSSZ, fokSzoveg, kepGorbe } from '../src/site/asztal/kepernyo.ts'

// The arithmetic of the measurement chain on the engineering page (src/site/lanc-mag.ts): what it shows as real has to be real.

test('the CRC-16/MODBUS gives the published check value, and a frame carries its low byte first', () => {
  // the catalogue's check value of CRC-16/MODBUS for the ASCII string "123456789"
  assert.equal(crc16([...'123456789'].map((c) => c.charCodeAt(0))), 0x4b37)
  // a whole frame with its own check sum gives zero
  for (const fok of [20, 52.1, 70, 95]) assert.equal(crc16(uzenet(fok)), 0)
  // "read one register from 0 of slave 1", as in every Modbus example: 84 0A
  assert.deepEqual(KERES.slice(6), [0x84, 0x0a])
  assert.deepEqual(uzenet(52.1).slice(0, 5), [0x01, 0x03, 0x02, 0x02, 0x09])
})

test('a frame reads back as what was sent, below zero too; every damage of one, two or three bits is caught, and some of four are not', () => {
  for (const fok of [-12.5, 0, 20, 52.1, 95]) assert.deepEqual([olvas(uzenet(fok)).fok, olvas(uzenet(fok)).egyezik], [fok, true])
  // the page says "every error of up to three bits": counted through, all of them. A CRC is linear, so the damage alone decides, whatever the message is; the start value is taken out with an empty frame.
  const alap = crc16([0, 0, 0, 0, 0, 0, 0])
  const egy = Array.from({ length: 56 }, (_, i) => crc16(Array.from({ length: 7 }, (_, b) => (b === i >> 3 ? 1 << (i & 7) : 0))) ^ alap)
  let negy = 0
  for (let i = 0; i < 56; i++) {
    assert.notEqual(egy[i], 0)
    for (let j = i + 1; j < 56; j++) {
      assert.notEqual(egy[i] ^ egy[j], 0)
      for (let k = j + 1; k < 56; k++) {
        const h = egy[i] ^ egy[j] ^ egy[k]
        assert.notEqual(h, 0, `bits ${i}, ${j}, ${k}`)
        for (let l = k + 1; l < 56; l++) if (egy[l] === h) negy++
      }
    }
  }
  assert.equal(negy, 236)
  // and the interface's own reading agrees with it on every single bit
  for (let i = 0; i < 56; i++) {
    const u = uzenet(63.4)
    u[i >> 3] ^= 1 << (i & 7)
    assert.equal(olvas(u).egyezik, false, `bit ${i}`)
  }
})

test('without the check sum an answer to another question is still not read: address, function and length are looked at always', () => {
  const jo = fogad({ minta: [], uzenet: 0, eldobva: 0, hamis: 0 }, uzenet(50), true, 50)
  for (const b of [0, 1, 2]) {
    const u = uzenet(60)
    u[b] ^= 0x10
    const a = fogad(jo, u, false, 60)
    assert.deepEqual([a.minta.at(-1).sors, a.minta.at(-1).fok, a.hamis], ['eldobva', 50, 0], `byte ${b}`)
  }
})

test('a held value counts its age, and one good message makes it fresh', () => {
  let a = fogad({ minta: [], uzenet: 0, eldobva: 0, hamis: 0 }, uzenet(50), true, 50)
  const rossz = uzenet(51)
  rossz[4] ^= 1
  const regi = Array.from({ length: ELAVULT }, () => (a = fogad(a, rossz, true, 51)).minta.at(-1).regi)
  assert.deepEqual(regi, [1, 2, 3])
  // the held stretch is not drawn as a measurement
  assert.equal((gorbe(a.minta).tartott.match(/M/g) ?? []).length, ELAVULT)
  assert.equal(fogad(a, uzenet(51), true, 51).minta.at(-1).regi, 0)
})

test('the alarm starts above 70 and ends below 68; a value on the limit does not start it', () => {
  let a = { minta: [], uzenet: 0, eldobva: 0, hamis: 0 }
  const riaszt = [69.9, 70, 70.1, 69, 68, 67.9, 69.5].map((fok) => {
    a = fogad(a, uzenet(fok), true, fok)
    return a.minta.at(-1).riaszt
  })
  assert.deepEqual(riaszt, [false, false, true, true, true, false, false])
})

test('a damaged message: dropped with the check (the last good value stays), a false value without it', () => {
  const jo = fogad({ minta: [], uzenet: 0, eldobva: 0, hamis: 0 }, uzenet(50), true, 50)
  const rossz = uzenet(51)
  rossz[3] ^= 0x20
  const eldob = fogad(jo, rossz, true, 51)
  assert.deepEqual([eldob.minta.at(-1), eldob.eldobva, eldob.hamis], [{ fok: 50, riaszt: false, sors: 'eldobva', regi: 1 }, 1, 0])
  const atenged = fogad(jo, rossz, false, 51)
  assert.deepEqual([atenged.minta.at(-1).sors, atenged.minta.at(-1).fok, atenged.eldobva, atenged.hamis], ['hamis', 870.2, 0, 1])
  // only the check sum is damaged: without the check the value is still what the machine sent
  const csakOsszeg = uzenet(51)
  csakOsszeg[6] ^= 1
  assert.equal(fogad(jo, csakOsszeg, false, 51).minta.at(-1).sors, 'jo')
})

test('the first picture: a full chart with one alarm that has ended; the reading settles at what is set', () => {
  const { a, fok } = kezdet()
  assert.equal(a.minta.length, HOSSZ)
  assert.equal((gorbe(a.minta).riasztas.match(/M/g) ?? []).length, 1)
  assert.equal(a.minta.at(-1).riaszt, false)
  let f = fok
  for (let n = 0; n < 60; n++) f = lepes(f, 80, n)
  assert.ok(Math.abs(f - 80) < 1.5)
  // the rib gauge: empty at 20 °C, eight ribs exactly at the limit, never over its own count
  assert.deepEqual([bordak(20), bordak(HATAR - 0.1), bordak(HATAR), bordak(400)], [0, 7, 8, BORDA])
})

test('the laptop on the home page draws the readings it got: the curve ends at the last one inside its box, and a damaged message leaves a gap in it with the held value', () => {
  let { a, fok } = kezdet()
  const { x, y, w, h } = ELO.gorbe
  const g = kepGorbe(a.minta)
  assert.equal(g.tartott, '')
  assert.equal(g.vonal.match(/M/g).length, 1)
  assert.equal(g.vonal.match(/[ML]/g).length, Math.min(GORBE_HOSSZ, a.minta.length))
  assert.equal(g.x, x + w)
  assert.ok(g.vonal.endsWith(`L${g.x} ${g.y}`))
  for (const [, , py] of g.vonal.matchAll(/[ML](\d+) (\d+)/g)) assert.ok(+py >= y && +py <= y + h, py)
  // a hotter motor stands higher
  assert.ok(kepGorbe(fogad(a, uzenet(fok + 10), true, fok + 10).minta).y < g.y)
  // a damaged message
  const rossz = uzenet(fok)
  rossz[3] ^= 4
  const t = kepGorbe(fogad(a, rossz, true, fok).minta)
  assert.match(t.tartott, /^M\d+ \d+H\d+$/)
  assert.equal(t.y, g.y)
  assert.equal(t.vonal.match(/M/g).length, 2)
  assert.equal(fokSzoveg(51.84, ','), '51,8 °C')
  assert.equal(fokSzoveg(52, '.'), '52.0 °C')
})

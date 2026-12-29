import assert from 'node:assert/strict'
import test from 'node:test'
import { BORDA, HATAR, HOSSZ, KERES, bordak, crc16, fogad, gorbe, kezdet, lepes, olvas, uzenet } from '../src/site/lanc-mag.ts'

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

test('a frame reads back as what was sent, below zero too; any single changed bit is caught', () => {
  for (const fok of [-12.5, 0, 20, 52.1, 95]) assert.deepEqual([olvas(uzenet(fok)).fok, olvas(uzenet(fok)).egyezik], [fok, true])
  for (let b = 0; b < 7; b++)
    for (let n = 0; n < 8; n++) {
      const u = uzenet(63.4)
      u[b] ^= 1 << n
      assert.equal(olvas(u).egyezik, false, `byte ${b}, bit ${n}`)
    }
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
  assert.deepEqual([eldob.minta.at(-1), eldob.eldobva, eldob.hamis], [{ fok: 50, riaszt: false, sors: 'eldobva' }, 1, 0])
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

import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX, MIN } from '../src/site/lanc-mag.ts'
import { SOR } from '../src/site/asztal/sor-adat.ts'
import { bordaDb } from '../src/site/sor-mag.ts'

// The home page's drawing (src/site/sor-mag.ts): the machine's ribs follow the temperature.

test('at least one rib is full, all of them at the top of the scale', () => {
  const db = SOR.motor.bordak.length
  assert.deepEqual([bordaDb(MIN, db), bordaDb(MAX, db), bordaDb(MAX + 9, db)], [1, db, db])
})

import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { MAX, MIN, kezdet } from '../src/site/lanc-mag.ts'
import { SOR } from '../src/site/asztal/sor-adat.ts'
import { IV, bordaDb, elsoPontok, ivUt, ivX, karTol } from '../src/site/sor-mag.ts'
import { LAP } from './modellek/plotter.mjs'

// The stage of the home page (src/site/sor-mag.ts): the machine's ribs, the pen and the paper follow the temperature.

test('the pen stands on the sheet at every temperature, and the arm stays inside the way it was drawn for', () => {
  for (const fok of [MIN - 40, MIN, 52, 70, MAX, MAX + 40]) assert.ok(ivX(fok) >= IV.x0 && ivX(fok) <= IV.x1, `${fok}`)
  assert.ok(ivX(40) < ivX(60))
  assert.equal(karTol(IV.nyug, [270, -29]), 'translate(0.00 0.00)')
})

test('at least one rib is full, all of them at the top of the scale', () => {
  const db = SOR.motor.bordak.length
  assert.deepEqual([bordaDb(MIN, db), bordaDb(MAX, db), bordaDb(MAX + 9, db)], [1, db, db])
})

test('the line on the paper ends at the pen, runs towards the viewer, and is broken where the pen was up', () => {
  const p = elsoPontok(kezdet().a.minta)
  assert.equal(p.at(-1).t, 0)
  assert.match(ivUt(p, 0), new RegExp(`L${p.at(-1).x} ${IV.py}$`))
  assert.equal(ivUt([{ x: 1, t: 0 }, { x: 2, t: 10, fel: true }, { x: 3, t: 20 }, { x: 4, t: 30 }], 30), `M1 ${IV.py + 30}M2 ${IV.py + 20}M3 ${IV.py + 10}L4 ${IV.py}`)
})

test('the page knows the sheet, the pen\'s rest and the arm\'s way as the model sets them', () => {
  assert.deepEqual([IV.w, IV.h, IV.nyug], [LAP.w, LAP.h, LAP.nyil.x1])
  const kod = fs.readFileSync(new URL('./modellek/rajz-epit.mjs', import.meta.url), 'utf8')
  const [, x0, x1] = /const UT_U = \[(\d+) \/ 1400, (\d+) \/ 1400\]/.exec(kod).map(Number)
  assert.ok(x0 <= IV.x0 && IV.x0 < IV.nyug && IV.nyug < IV.x1 && IV.x1 <= x1, 'the arm would run out of its cut-out')
})

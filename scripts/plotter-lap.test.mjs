import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { KEP, KEP_MS, KEP_URES_MS, TERV, TERV_MS, TERV_URES_MS, kepAllapot, tervAllapot } from '../src/site/asztal/epul.ts'
import { LAP } from './modellek/plotter.mjs'

// The workbench at work (DESIGN.md section 3c, motion 13): the plotter's sheet and its pen's rest are set in scripts/modellek/plotter.mjs (LAP) and drawn by lapterv.mjs, the arm's travel on the
// line drawing is cut out by rajz-epit.mjs, and the motion (src/site/asztal/epul.ts) repeats their numbers, because the site's code does not import the model scripts. If they part, the pen
// draws beside its lines or the arm runs out of its cut-out. That the pictures' own content lies inside the motion's boxes is checked on the pictures, in e2e/epul.spec.ts.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('the motion knows the sheet and the pen\'s rest as the model sets them', () => {
  assert.deepEqual([TERV.w, TERV.h], [LAP.w, LAP.h])
  assert.equal(TERV.nyug, LAP.nyil.x1)
  assert.ok(TERV.x0 < TERV.nyug && TERV.nyug < TERV.x1 && TERV.x1 < TERV.jobb && TERV.jobb < TERV.w && TERV.y0 < TERV.y1 && TERV.y1 < TERV.h)
})

test('the line drawing\'s cut-outs are made for the same travel', () => {
  const kod = fs.readFileSync(path.join(root, 'scripts/modellek/rajz-epit.mjs'), 'utf8')
  assert.ok(kod.includes(`const UT_U = [${TERV.x0} / ${TERV.w}, ${TERV.x1} / ${TERV.w}]`), 'rajz-epit.mjs, UT_U')
  assert.ok(kod.includes(`const NYUG_U = ${TERV.nyug} / ${TERV.w}`), 'rajz-epit.mjs, NYUG_U')
})

test('a play begins and ends on the still form, and a first play starts blank', () => {
  // the pen's half: nothing covered and the pen at rest, lifted, at both ends
  assert.deepEqual(tervAllapot(0), { takar: 0, tinta: TERV.x0, toll: TERV.nyug, le: 0 })
  assert.deepEqual(tervAllapot(TERV_MS), { takar: 1, tinta: TERV.jobb, toll: TERV.nyug, le: 0 })
  assert.deepEqual(tervAllapot(TERV_URES_MS), { takar: 1, tinta: TERV.x0, toll: TERV.x0, le: 0 })
  // the laptop's half: nothing covered at 0; at the end every row, every piece and the ground are whole, the outlines gone, the caret in the picture's own place
  assert.equal(kepAllapot(0).takar, 0)
  const vege = kepAllapot(KEP_MS)
  assert.equal(vege.sor, KEP.kod.hossz.length - 1)
  assert.equal(vege.x, KEP.bal.w)
  assert.ok(vege.elemek.every((e) => e === 1) && vege.alap === 1 && vege.vazEro === 0)
  assert.deepEqual(vege.kurzor, { x: KEP.kurzor.x, y: KEP.kurzor.y })
  const ures = kepAllapot(KEP_URES_MS)
  assert.equal(ures.takar, 1)
  assert.ok(ures.sor === 0 && ures.x === KEP.kod.x && ures.alap === 0 && [...ures.vaz, ...ures.elemek].every((e) => e === 0))
})

test('the ink never runs ahead of the pen or goes back, and while the pen is on the paper it stands where the ink ends', () => {
  let elozo = -1
  for (let ms = TERV_URES_MS; ms <= TERV_MS; ms += 5) {
    const a = tervAllapot(ms)
    assert.ok(a.tinta >= elozo, `${ms} ms: the ink goes back`)
    elozo = a.tinta
    if (a.le > 0) assert.equal(a.toll, Math.min(a.tinta, TERV.x1), `${ms} ms: the pen is down away from the line's end`)
    if (a.tinta > TERV.x0 && a.tinta < TERV.x1) assert.equal(a.le, 1, `${ms} ms: ink with the pen lifted`)
  }
})

test('the source is typed forwards, a row at a time, and every row whole before the next', () => {
  let [sor, x] = [0, 0]
  for (let ms = 0; ms <= KEP_MS; ms += 5) {
    const a = kepAllapot(ms)
    assert.ok(a.sor === sor ? a.x >= x : a.sor === sor + 1, `${ms} ms: row ${a.sor} after row ${sor}`)
    ;[sor, x] = [a.sor, a.x]
  }
})

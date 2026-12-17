import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { LAP } from './modellek/plotter.mjs'

// The plotter's sheet (DESIGN.md section 3c, motion 10): its picture and its last arrow are set in scripts/modellek/plotter.mjs (LAP), drawn by lapterv.mjs, and the scene
// (src/vilag/index.ts) repeats the numbers, because the site's code does not import the model scripts. If they part, the pen draws beside the arrow or the paper strip leaves a piece
// of the hidden arrow showing (the review of 2026-12-17).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const kod = fs.readFileSync(path.join(root, 'src/vilag/index.ts'), 'utf8')
const szam = (re) => {
  const m = re.exec(kod)
  assert.ok(m, `src/vilag/index.ts has ${re}`)
  return m.slice(1).map(Number)
}

test('the scene knows the sheet picture and its arrow as the model sets them', () => {
  assert.deepEqual(szam(/const LAP_W = (\d+)\s/), [LAP.w])
  assert.deepEqual(szam(/const LAP_H = (\d+)\s/), [LAP.h])
  assert.deepEqual(szam(/const NYIL = \{ x0: (\d+), x1: (\d+), y: (\d+) \}/), [LAP.nyil.x0, LAP.nyil.x1, LAP.nyil.y])
})

test('the paper strip covers the whole arrow: its round cap, its head, and a margin for the filtering', () => {
  const [bal, jobb, fent, lent] = szam(/const TAKARO = \{ x0: NYIL\.x0 - (\d+), x1: NYIL\.x1 \+ (\d+), y0: NYIL\.y - (\d+), y1: NYIL\.y \+ (\d+) \}/)
  const { vastag, fej } = LAP.nyil
  assert.ok(bal >= vastag / 2 + 2, `the strip starts ${bal} px left of the arrow, its cap reaches ${vastag / 2}`)
  assert.ok(jobb >= 2, 'the strip ends past the head\'s tip')
  const fel = Math.max(fej.f, vastag / 2) + 4
  assert.ok(fent >= fel && lent >= fel, `the strip reaches ${fent}/${lent} px above and below the arrow, the head ${fej.f}`)
  // the blank band the strip shows (BELYEG higher up) stays on the sheet, inside its frame
  const [belyeg] = szam(/const BELYEG = (\d+)\s/)
  assert.ok(LAP.nyil.y - fent - belyeg > 60, 'the blank band lies under the sheet\'s top frame and its ticks')
})

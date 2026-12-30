import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { SOR } from '../src/site/asztal/sor-adat.ts'

// The home page's drawing (src/site/asztal/sor-adat.ts) is generated from the model (scripts/modellek/asztal.glb, motor.mjs) by scripts/modellek/rajz-epit.mjs. This test regenerates it and fails
// when the committed file is out of step with the model: rebuild the glb, then run `node scripts/modellek/rajz-epit.mjs` and commit both (DESIGN.md section 4b).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('the committed drawing is what the model gives (hidden lines removed), within its size budget', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rajz-'))
  const ki = path.join(tmp, 'sor-adat.ts')
  execFileSync(process.execPath, [path.join(root, 'scripts/modellek/rajz-epit.mjs'), path.join(root, 'scripts/modellek/asztal.glb'), ki], { stdio: 'pipe' })
  const uj = fs.readFileSync(ki, 'utf8')
  const regi = fs.readFileSync(path.join(root, 'src/site/asztal/sor-adat.ts'), 'utf8')
  assert.equal(uj, regi, 'src/site/asztal/sor-adat.ts is out of step with the model: run node scripts/modellek/rajz-epit.mjs')
  fs.rmSync(tmp, { recursive: true })
})

test('the drawing data has the three objects, both screens and the plotter\'s moving parts', () => {
  assert.deepEqual([SOR.laptop.kepernyo.length, SOR.plotter.kepernyo.length], [6, 6])
  for (const nev of ['motor', 'laptop', 'plotter']) {
    assert.ok(SOR[nev].sziluett.startsWith('M'), `${nev} has a silhouette`)
    assert.ok(SOR[nev].vonal.kontur.length > 10, `${nev} has outlines`)
    // the cable starts at the object, not in the air beside it
    const [x0, y0, x1, y1] = SOR[nev].doboz
    const [x, y] = SOR[nev].kabel
    assert.ok(x > x0 - 8 && x < x1 + 8 && y > y0 - 8 && y < y1 + 8, `${nev}: the cable's end is at the object`)
  }
  // each a layer of its own: its paper, its lines, and the cut-out of what stands before it
  for (const nev of ['szan', 'toll']) {
    assert.ok(SOR[nev].sziluett.startsWith('M') && SOR[nev].takar.startsWith('M'), `${nev} has a silhouette and a cut-out`)
    assert.ok(SOR[nev].vonal.kontur.length > 0, `${nev} has outlines`)
  }
  assert.ok(SOR.tollEmel > 0, 'the pen has a lift')
})

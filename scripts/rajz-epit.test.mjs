import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// The home drawing (src/site/asztal/rajz-adat.ts) is generated from the 3D model (public/vilag/asztal.glb) by scripts/modellek/rajz-epit.mjs. This test regenerates it and fails when the
// committed file is out of step with the model: rebuild the glb, then run `node scripts/modellek/rajz-epit.mjs` and commit both (DESIGN.md section 4b).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('the committed home drawing is what the model gives (hidden lines removed), within its size budget', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rajz-'))
  const ki = path.join(tmp, 'rajz-adat.ts')
  execFileSync(process.execPath, [path.join(root, 'scripts/modellek/rajz-epit.mjs'), path.join(root, 'public/vilag/asztal.glb'), ki], { stdio: 'pipe' })
  const uj = fs.readFileSync(ki, 'utf8')
  const regi = fs.readFileSync(path.join(root, 'src/site/asztal/rajz-adat.ts'), 'utf8')
  assert.equal(uj, regi, 'src/site/asztal/rajz-adat.ts is out of step with public/vilag/asztal.glb: run node scripts/modellek/rajz-epit.mjs')
  fs.rmSync(tmp, { recursive: true })
})

test('the drawing data has both screens, both balloons and both cables', () => {
  const t = fs.readFileSync(path.join(root, 'src/site/asztal/rajz-adat.ts'), 'utf8')
  const adat = JSON.parse(/RajzAdat = (.*) as RajzAdat/s.exec(t)[1])
  assert.deepEqual(Object.keys(adat.kepernyok).sort(), ['l_kepernyo', 'm_kepernyo'])
  assert.deepEqual(Object.keys(adat.ballonok).sort(), ['mernoki', 'weboldal'])
  assert.deepEqual(adat.kabel.map((k) => k.szin).sort(), ['arany', 'cian'])
  for (const resz of ['weboldal', 'mernoki']) assert.ok(adat[resz].kontur.length > 20, `${resz} has outlines`)
})

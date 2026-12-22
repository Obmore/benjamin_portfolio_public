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
  assert.deepEqual(Object.keys(adat.kepernyok).sort(), ['g_lap', 'l_kepernyo'])
  assert.deepEqual(Object.keys(adat.ballonok).sort(), ['mernoki', 'weboldal'])
  assert.deepEqual(adat.kabel.map((k) => k.szin).sort(), ['arany', 'cian'])
  for (const resz of ['weboldal', 'mernoki']) assert.ok(adat[resz].kontur.length > 20, `${resz} has outlines`)
  // the plotter's moving parts, each a layer of its own: its paper, its lines, and the cut-out of what stands before it
  for (const nev of ['szan', 'toll']) {
    assert.ok(adat[nev].sziluett.startsWith('M') && adat[nev].takar.startsWith('M'), `${nev} has a silhouette and a cut-out`)
    assert.ok(adat[nev].vonal.kontur.length > 0, `${nev} has outlines`)
  }
  assert.ok(adat.tollEmel > 0, 'the pen has a lift')
})

/** The distance from point p to the nearest drawn line of a path set (each path: one absolute M, then relative l / v / h pieces). */
function tavolsag([px, py], utak) {
  let legkisebb = Infinity
  for (const d of utak) {
    let x = 0, y = 0
    for (const [, k, sz] of d.matchAll(/([Mlvh])([^Mlvh]*)/g)) {
      const n = (sz.match(/-?\d*\.?\d+/g) ?? []).map(Number)
      const lepesek = k === 'v' ? n.map((v) => [0, v]) : k === 'h' ? n.map((v) => [v, 0]) : Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]])
      for (const [a, b] of lepesek) {
        if (k === 'M') { x = a; y = b; continue }
        const h2 = a * a + b * b
        const t = h2 ? Math.min(1, Math.max(0, ((px - x) * a + (py - y) * b) / h2)) : 0
        legkisebb = Math.min(legkisebb, Math.hypot(px - x - a * t, py - y - b * t))
        x += a; y += b
      }
    }
  }
  return legkisebb
}

test('each balloon points at its object: the leader line ends on a drawn line, not in the air', () => {
  const adat = JSON.parse(/RajzAdat = (.*) as RajzAdat/s.exec(fs.readFileSync(path.join(root, 'src/site/asztal/rajz-adat.ts'), 'utf8'))[1])
  // (the plotter's balloon points at its arm, a layer of its own)
  for (const [resz, vonal] of [['weboldal', adat.weboldal], ['mernoki', adat.szan.vonal]]) {
    const t = tavolsag(adat.ballonok[resz], Object.values(vonal).flat())
    assert.ok(t < 8, `${resz}: the balloon's point is ${t.toFixed(1)} units from the object (the drawing is 920 wide)`)
  }
})

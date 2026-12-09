// The Bizalom scene (Látványpékség v1, owner decision 2026-12-03: the small, data-free new scene): a line of nodes, one per step of the stop's "Hogyan megy" row. Pure: no DOM, no GL.
// What the tests hold on to: the node count is the number of the label's steps, the scene carries no data (no label, no sample, no value), the geometry stays inside the numbers it was written with,
// the formation runs along the line in the steps' order, and the camera is finite and continuous at every aspect. The home page's stop has the exit (owner pick 2026-12-09, "Menetrend kijárattal": the line forks
// after the last node, a way on and a way out); a subpage's line has none, so the default builder is tested as it was and the exit has its own tests.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { BIZ, KIJARAT, VONAL_CSOPORT, bizalomAdat, csomopontX } from '../src/vilag/bizalom.ts'
import { CSOPORT_MAX, VONAL_KULCS, VONAL_RETEG, celSarkok } from '../src/vilag/cel.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = await createServer({
  configFile: false,
  root,
  logLevel: 'warn',
  appType: 'custom',
  resolve: { alias: { '@': path.resolve(root, 'src') } },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})
after(async () => { await server.close() })
const { BIZALOM } = await server.ssrLoadModule('/src/content/hat-megallo.ts')

const ASPEKTEK = [0.49, 0.75, 1, 1.6, 2.4]
const N = BIZALOM.lepesek.length

test('bizalom: one node per step of the label\'s "Hogyan megy" row (the engine\'s constant, the builder and the page agree)', async () => {
  const forras = await readFile(path.join(root, 'src/vilag/index.ts'), 'utf8')
  assert.equal(Number(/const BIZALOM_LEPESEK = (\d+)/.exec(forras)?.[1]), N, 'src/vilag/index.ts BIZALOM_LEPESEK is the number of steps')
  const a = bizalomAdat(N)
  assert.equal(a.csomopontok, N)
  assert.equal(a.celok.filter((c) => c.gyuru).length, N, 'one ring per node')
  assert.throws(() => bizalomAdat(1), /at least two nodes/)
  assert.throws(() => bizalomAdat(2.5), /at least two nodes/)
  assert.doesNotThrow(() => bizalomAdat(VONAL_CSOPORT))
  assert.throws(() => bizalomAdat(VONAL_CSOPORT + 1), /at most/, 'one group per node, the last group is the line')
})

test('bizalom: node i is group i (the page lights one step and the others fall back), the line itself is the last group and never dims, and each node has a box and an anchor for the page\'s marker', () => {
  const a = bizalomAdat(N)
  assert.equal(VONAL_CSOPORT, CSOPORT_MAX - 1)
  for (let i = 0; i < N; i++) {
    const csomo = a.celok.filter((c) => c.csoport === i)
    assert.ok(csomo.length >= 3, `node ${i} has its ring, its core and its tick`)
    assert.ok(csomo.every((c) => c.a[0] === csomopontX(i, N)), `every target of group ${i} stands on node ${i}`)
  }
  const vonal = a.celok.filter((c) => c.csoport === VONAL_CSOPORT)
  assert.equal(vonal.length, N - 1 + 2, 'the links between the nodes, the lead-in and the lead-out')
  assert.ok(a.celok.every((c) => c.csoport !== undefined && (c.csoport === VONAL_CSOPORT || (c.csoport >= 0 && c.csoport < N))), 'no target without a group')
  for (let i = 0; i < N; i++) {
    const sarkok = a.csomoSarkok(i)
    assert.equal(sarkok.length, 4)
    const x = sarkok.map((s) => s[0])
    const y = sarkok.map((s) => s[1])
    assert.ok(Math.min(...x) < csomopontX(i, N) && Math.max(...x) > csomopontX(i, N), 'the box straddles the node')
    assert.ok(Math.min(...y) <= -BIZ.tick + 1e-9 && Math.max(...y) >= BIZ.tick - 1e-9, 'the box is as tall as the tick')
    assert.ok(Math.min(...x) >= a.doboz.x0 && Math.max(...x) <= a.doboz.x1 && Math.min(...y) >= a.doboz.y0 && Math.max(...y) <= a.doboz.y1, 'inside the scene\'s box')
    assert.deepEqual(a.csomoHorgony(i), [csomopontX(i, N), BIZ.tick, 0], 'the anchor is the top of the tick')
  }
  // neighbouring boxes do not overlap, so two markers never point at the same place
  for (let i = 1; i < N; i++) assert.ok(a.csomoSarkok(i)[0][0] > a.csomoSarkok(i - 1)[1][0], `box ${i} starts after box ${i - 1} ends`)
})

test('bizalom: with the exit the line forks after the last node: two more parts (the way on, the way out), each its own group, the way out leaves the line and ends in a bar below it', () => {
  const a = bizalomAdat(N, true)
  assert.equal(a.kijarat, true)
  assert.equal(a.csomopontok, N)
  assert.equal(a.reszek, N + 2, 'the nodes, then the way on and the way out')
  assert.equal(bizalomAdat(N).reszek, N, 'without the exit the parts are the nodes')
  assert.equal(bizalomAdat(N).kijarat, false)
  assert.doesNotThrow(() => bizalomAdat(VONAL_CSOPORT - 2, true))
  assert.throws(() => bizalomAdat(VONAL_CSOPORT - 1, true), /at most/, 'the exit takes two groups: the nodes and the exit fit in the groups before the line\'s')
  assert.ok(N + 2 <= VONAL_CSOPORT, 'the home page\'s five steps and the exit fit')
  const tovabb = a.celok.filter((c) => c.csoport === N)
  const kilep = a.celok.filter((c) => c.csoport === N + 1)
  assert.ok(tovabb.length >= 1 && tovabb.every((c) => c.a[1] === 0 && (c.d?.[1] ?? 0) === 0), 'the way on is the line\'s lead-out, on the line')
  assert.ok(kilep.length >= 4, 'the way out is a few segments and a bar')
  assert.ok(a.celok.every((c) => c.csoport !== undefined && (c.csoport === VONAL_CSOPORT || (c.csoport >= 0 && c.csoport < N + 2))), 'no target without a group')
  assert.ok(kilep.every((c) => c.a[1] <= 0), 'the way out never rises above the line')
  const lent = Math.min(...kilep.map((c) => Math.min(c.a[1], c.a[1] + (c.d?.[1] ?? 0))))
  assert.ok(Math.abs(lent - (-KIJARAT.le - KIJARAT.sav)) < 1e-9, 'it ends in a bar whose foot is the lowest point')
  const x1 = csomopontX(N - 1, N)
  assert.ok(kilep.every((c) => c.a[0] > x1), 'it leaves after the last node')
  // the nodes are as they were: node i is group i on node i
  for (let i = 0; i < N; i++) assert.ok(a.celok.filter((c) => c.csoport === i).every((c) => c.a[0] === csomopontX(i, N)))
  // the box holds the exit and is taller than the line's own
  assert.ok(a.doboz.y0 < bizalomAdat(N).doboz.y0)
  const sarkok = celSarkok(a.celok)
  assert.ok(Math.min(...sarkok.map((s) => s[1])) >= a.doboz.y0 - 1e-9 && Math.max(...sarkok.map((s) => s[0])) <= a.doboz.x1 + 1e-9, 'the box holds every target')
  // each exit part has a box inside the scene's and an anchor for its marker: the way on at the end of the line, the way out on top of its bar; the boxes keep apart from each other and from the last node's
  const kutyu = [N - 1, N, N + 1].map((i) => a.csomoSarkok(i))
  for (const i of [N, N + 1]) {
    const sa = a.csomoSarkok(i)
    assert.equal(sa.length, 4)
    const xs = sa.map((c) => c[0])
    const ys = sa.map((c) => c[1])
    assert.ok(Math.min(...xs) >= a.doboz.x0 && Math.max(...ys) <= a.doboz.y1 && Math.min(...ys) >= a.doboz.y0, `part ${i}'s box is inside the scene's`)
  }
  assert.ok(Math.max(...kutyu[0].map((c) => c[0])) <= Math.min(...kutyu[1].map((c) => c[0])) + 1e-9, 'the way on starts after the last node\'s box')
  assert.deepEqual(a.csomoHorgony(N + 1), [x1 + KIJARAT.vege, -KIJARAT.le + KIJARAT.sav, 0], 'the way out\'s marker stands on top of its bar')
  assert.equal(a.csomoHorgony(N)[1], BIZ.tick, 'the way on\'s marker stands at the height of the nodes\' markers')
  assert.deepEqual(a.csomoHorgony(0), [csomopontX(0, N), BIZ.tick, 0], 'the nodes\' anchors did not move')
})

test('bizalom: with the exit the lines still read as the line\'s own group, the way on and the way out are their groups, and every number is finite', () => {
  const a = bizalomAdat(N, true)
  const v = a.vonalak
  const csoport = (reteg) => {
    const out = []
    for (let i = v.tol[reteg]; i < v.tol[reteg] + v.db[reteg]; i++) out.push(Math.floor(v.adat[i * VONAL_KULCS + 4] / 4))
    return out
  }
  const szal = csoport(VONAL_RETEG.szal)
  assert.ok(szal.includes(N) && szal.includes(N + 1), 'hairlines of the way on and the way out')
  assert.ok(szal.every((g) => g === VONAL_CSOPORT || g === N || g === N + 1), 'the spine is the line\'s, the exit\'s hairlines are theirs')
  assert.equal(szal.filter((g) => g === VONAL_CSOPORT).length, 2, 'the spine is one hairline')
  assert.deepEqual(csoport(VONAL_RETEG.vezeto), Array.from({ length: 2 * N }, (_, i) => Math.floor(i / 2)), 'the drop lines are the nodes\'')
  assert.ok([...v.adat].every(Number.isFinite))
  for (const c of a.celok) assert.ok([...c.a, ...(c.d ?? [])].every(Number.isFinite) && (c.kes ?? 0) < 1)
  // the formation of the exit comes after the last node's (the line reads left to right, then forks)
  const utolso = a.celok.filter((c) => c.gyuru).at(-1)
  assert.ok(a.celok.filter((c) => c.csoport === N + 1).every((c) => (c.kes ?? 0) >= utolso.kes), 'the way out forms after the last node')
})

test('bizalom: the scene carries no data: no label, no sample, no value, no light, and the scene is a formation scene of the engine\'s shape', () => {
  const a = bizalomAdat(N)
  assert.equal(a.id, 'bizalom')
  assert.deepEqual([...a.feliratok], [])
  for (const pl of [0, 0.3, 0.7, 1]) {
    assert.equal(a.minta(pl, 1), null)
    assert.equal(a.feny(pl), null)
    assert.equal(a.padloFeny(pl), null)
  }
  const cs = a.csoportok(0.5)
  assert.equal(cs.length, CSOPORT_MAX * 4)
  for (let i = 0; i < CSOPORT_MAX; i++) assert.equal(cs[i * 4 + 3], 1, `group ${i} is fully there`)
  assert.ok(a.resz > 0 && a.resz <= 1 && a.ero > 0)
  const l = Math.hypot(...a.erkezes)
  assert.ok(Math.abs(l - 1) < 1e-9, 'the arrival direction is a unit vector')
})

test('bizalom: the nodes are evenly spaced and centred, and the formation runs left to right in the steps\' order, the first node alone hot', () => {
  const a = bizalomAdat(N)
  const xs = Array.from({ length: N }, (_, i) => csomopontX(i, N))
  assert.ok(Math.abs(xs[0] + xs[N - 1]) < 1e-12, 'centred on the origin')
  for (let i = 1; i < N; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - BIZ.kozt) < 1e-12, `spacing at ${i}`)
  const gyurük = a.celok.filter((c) => c.gyuru)
  assert.deepEqual(gyurük.map((c) => c.a[0]), xs)
  for (let i = 1; i < N; i++) assert.ok(gyurük[i].kes > gyurük[i - 1].kes, `node ${i} forms after node ${i - 1}`)
  assert.deepEqual(gyurük.map((c) => c.hot > 0.5), xs.map((_, i) => i === 0), 'only the first node (where the visitor writes) is hot')
  for (const c of a.celok) {
    assert.ok((c.kes ?? 0) >= 0 && (c.kes ?? 0) < 1, `delay ${c.kes} is on the formation clock`)
    assert.ok([...c.a, ...(c.d ?? [])].every(Number.isFinite))
  }
  // a target is settled before the formation clock ends: the last delay plus the settling time is within the clock (1 + idotartam)
  assert.ok(Math.max(...a.celok.map((c) => c.kes ?? 0)) + a.idotartam <= 1 + a.idotartam)
})

test('bizalom: the box holds every target, the lines stay inside the stage, and the object the page\'s label stands beside is not a flat strip', () => {
  const a = bizalomAdat(N)
  const sarkok = celSarkok(a.celok)
  const xs = sarkok.map((s) => s[0])
  const ys = sarkok.map((s) => s[1])
  assert.ok(Math.min(...xs) >= a.doboz.x0 - 1e-9 && Math.max(...xs) <= a.doboz.x1 + 1e-9)
  assert.ok(Math.min(...ys) >= a.doboz.y0 - 1e-9 && Math.max(...ys) <= a.doboz.y1 + 1e-9)
  assert.ok(a.doboz.y1 - a.doboz.y0 > 1, 'the ticks give the box a height, so the leader line and the label have an object to stand beside')
  const v = a.vonalak
  assert.ok(v.db[VONAL_RETEG.padlo] > 0 && v.db[VONAL_RETEG.vezeto] === 2 * N && v.db[VONAL_RETEG.keret] === 16 && v.db[VONAL_RETEG.szal] === 2, 'floor, one drop line per node, the frame\'s eight crop marks, the spine')
  assert.ok([...v.adat].every(Number.isFinite))
})

test('bizalom: the spine, the frame and the floor are the line\'s own group (they never dim when one step is lit), and each drop line is its node\'s group', () => {
  const v = bizalomAdat(N).vonalak
  // a line vertex is x y z, layer, colour class + 4 x group, gain (cel.ts VONAL_KULCS); the shader takes the group as floor(class / 4)
  const csoport = (reteg) => {
    const out = []
    for (let i = v.tol[reteg]; i < v.tol[reteg] + v.db[reteg]; i++) out.push(Math.floor(v.adat[i * VONAL_KULCS + 4] / 4))
    return out
  }
  for (const reteg of [VONAL_RETEG.szal, VONAL_RETEG.keret, VONAL_RETEG.padlo]) assert.ok(csoport(reteg).every((g) => g === VONAL_CSOPORT), `layer ${reteg} is the line's group`)
  // two vertices per drop line, in node order
  assert.deepEqual(csoport(VONAL_RETEG.vezeto), Array.from({ length: 2 * N }, (_, i) => Math.floor(i / 2)))
})

test('bizalom: the formation clock and the camera are continuous, finite at every aspect, and the picture is complete at the chapter\'s rest position', async () => {
  const { FEJEZETEK, ATMENET_KOZEP, ATMENET_FEL, jelenetPl } = await import('../src/vilag/idovonal.ts')
  const a = bizalomAdat(N)
  let ora0 = 0
  for (let i = 0; i <= 200; i++) {
    const pl = i / 200
    const o = a.ora(pl)
    assert.ok(o >= ora0 - 1e-12, 'the clock never runs back')
    ora0 = o
    for (const asp of ASPEKTEK) {
      const p = a.poz(pl, asp, undefined)
      assert.ok([...p.eye, ...p.tgt, p.fov, p.forma].every(Number.isFinite), `finite at ${pl} / ${asp}`)
      assert.ok(p.forma >= 0 && p.forma <= 1)
      assert.ok(p.eye[2] > 4, 'the camera is in front of the line, at a distance')
    }
  }
  assert.ok(Math.abs(a.ora(1) - (1 + a.idotartam)) < 1e-9, 'the clock ends at 1 + the settling time')
  // the camera does not jump between two steps of the progress
  for (const asp of ASPEKTEK) {
    let p0 = a.poz(0, asp, undefined)
    for (let i = 1; i <= 400; i++) {
      const p = a.poz(i / 400, asp, undefined)
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(p.eye[k] - p0.eye[k]) < 0.5, `eye ${k} jumps at ${i / 400} / ${asp}`)
      p0 = p
    }
  }
  // at the chapter's rest position the picture has formed (its nodes are in, the post stack's bloom is calm)
  const rest = FEJEZETEK.find((f) => f.id === 'bizalom')
  assert.ok(a.poz(jelenetPl('bizalom', rest.nyugalom), 1.6, undefined).forma > 0.95, 'formed at the rest position')
  // and the rest position sits a hair before the next hand-over begins
  assert.ok(rest.nyugalom < ATMENET_KOZEP[2] - ATMENET_FEL)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { KEZDO_RES, lagy, utvonal, VIZSZINTES, ZAJ_IDO, zaj, zajSzint } from '../src/site/asztal/vezeto.ts'

// The leader line's geometry and motion curves (src/site/asztal/vezeto.ts, DESIGN.md "Motion"): 8 px from the tag, 40 px straight, ending on the balloon's edge;
// noisy for 120 ms, then straight; the page's easing.

const cimke = { right: 600, top: 490, height: 30 }
const reteg = { left: 100, top: 50 }

test('the leader starts 8 px right of the tag, runs 40 px straight, and ends on the balloon edge', () => {
  const pt = utvonal(cimke, { x: 1200, y: 205, r: 16 }, reteg)
  assert.equal(pt.length, 3)
  assert.deepEqual(pt[0], [600 + KEZDO_RES - 100, 505 - 50])
  assert.deepEqual(pt[1], [pt[0][0] + VIZSZINTES, pt[0][1]])
  const [ex, ey] = pt[2]
  assert.ok(Math.abs(Math.hypot(ex - 1100, ey - 155) - 16) < 1e-9, 'on the circle')
  assert.ok(ex < 1100 && ey > 155, 'on the side that faces the knee')
})

test('bends: an x-less bend is above the knee; a first bend on the start height replaces the knee', () => {
  const v = utvonal(cimke, { x: 1200, y: 205, r: 16, at: [{ y: 205 }] }, reteg)
  assert.deepEqual(v[2], [v[1][0], 155])
  const g = utvonal(cimke, { x: 1200, y: 205, r: 16, at: [{ x: 640, y: 505 }, { x: 640, y: 197 }] }, reteg)
  assert.equal(g.length, 4)
  assert.deepEqual(g[1], [540, 455])
  assert.deepEqual(g[2], [540, 147])
})

test('a balloon closer than its radius to the last point adds no backwards segment', () => {
  const pt = utvonal(cimke, { x: 650, y: 505, r: 16 }, reteg)
  assert.equal(pt.length, 2)
})

test('the noise is zero at both ends and small everywhere', () => {
  assert.equal(zaj(0), 0)
  assert.ok(Math.abs(zaj(1)) < 1e-12)
  for (let u = 0; u <= 1; u += 0.01) assert.ok(Math.abs(zaj(u)) <= 1)
  assert.ok([0.2, 0.4, 0.6].some((u) => Math.abs(zaj(u)) > 0.2), 'not flat')
})

test('the noise holds for 120 ms, then settles straight by the end', () => {
  assert.equal(zajSzint(0, 600), 1)
  assert.equal(zajSzint(ZAJ_IDO, 600), 1)
  assert.ok(zajSzint(300, 600) < 1 && zajSzint(300, 600) > 0)
  assert.equal(zajSzint(600, 600), 0)
  assert.equal(zajSzint(200, 200), 0)
})

test('the easing is cubic-bezier(0.2, 0, 0, 1): monotone, 0 to 1, fast start', () => {
  assert.equal(lagy(0), 0)
  assert.equal(lagy(1), 1)
  let elozo = 0
  for (let x = 0.05; x < 1; x += 0.05) {
    const y = lagy(x)
    assert.ok(y >= elozo)
    elozo = y
  }
  assert.ok(lagy(0.5) > 0.8, 'an ease-out')
})

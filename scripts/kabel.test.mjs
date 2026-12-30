import assert from 'node:assert/strict'
import { test } from 'node:test'
import { csatlakozok, kabelIv, kabelKoveti } from '../src/vilag/kabel.ts'

// The cable of the home scene (src/vilag/kabel.ts), with the model's own anchors (public/vilag/asztal.glb): it goes straight into both sockets and lies on the desk between them.
const rad = (d) => (d * Math.PI) / 180
const [a, d] = csatlakozok([-0.1112, 0.006, -0.1608], rad(-24), [-0.1603, 0.0052, 0.3839], rad(-18))
const iv = kabelIv(a, d)
const irany = (p, q) => {
  const [x, z] = [q[0] - p[0], q[2] - p[2]]
  const l = Math.hypot(x, z)
  return [x / l, z / l]
}
const skalar = (u, v) => u[0] * v[0] + u[1] * v[1]

test('the cable starts and ends in the two sockets, straight along the plugs', () => {
  assert.deepEqual(iv[0].map((n) => n.toFixed(4)), a.hely.map((n) => n.toFixed(4)))
  assert.deepEqual(iv.at(-1).map((n) => n.toFixed(4)), d.hely.map((n) => n.toFixed(4)))
  assert.ok(skalar(irany(iv[0], iv[2]), a.ki) > 0.999, 'out of the laptop at a right angle')
  assert.ok(skalar(irany(iv.at(-1), iv.at(-3)), d.ki) > 0.999, 'into the plotter at a right angle')
})

test('it lies on the desk in its middle, never under it, without a sharp bend, in even steps', () => {
  for (const p of iv) assert.ok(p[1] > 0.0027, 'never under the desk')
  assert.ok(iv.slice(24, 73).every((p) => p[1] < 0.003), 'the middle lies on the desk')
  for (let i = 2; i < iv.length; i++) {
    assert.ok(skalar(irany(iv[i - 2], iv[i - 1]), irany(iv[i - 1], iv[i])) > 0.97, `a sharp bend at ${i}`)
  }
  const l = iv.slice(1).map((p, i) => Math.hypot(p[0] - iv[i][0], p[2] - iv[i][2]))
  assert.ok(Math.max(...l) / Math.min(...l) < 1.05, 'even steps')
})

test('an end follows the machine that is lifted, the middle stays', () => {
  assert.deepEqual(kabelKoveti(0), [1, 0])
  assert.deepEqual(kabelKoveti(1), [0, 1])
  assert.deepEqual(kabelKoveti(0.5), [0, 0])
})

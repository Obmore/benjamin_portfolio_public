// The world's label layer, its geometry (src/vilag/cimkek.ts): a label goes beside its object, never on it while there is room, and its leader line runs from the edge facing the object to
// the object. Pure: no DOM, no GL.
import assert from 'node:assert/strict'
import test from 'node:test'
import { cimkeHely, szetvalaszt, targyDoboz } from '../src/vilag/cimkek.ts'
import { mul, nez, persp } from '../src/vilag/matek.ts'

const vpAt = (sw, sh) => mul(persp((50 * Math.PI) / 180, sw / sh, 0.1, 200, 0), nez([0, 0, 5], [0, 0, 0]).m)
const teglalap = (cx, cy, z, w, h) => [
  [cx - w / 2, cy - h / 2, z],
  [cx + w / 2, cy - h / 2, z],
  [cx + w / 2, cy + h / 2, z],
  [cx - w / 2, cy + h / 2, z],
]
const K = { sw: 1280, sh: 800, fent: 56, lent: 0, szel: 16, res: 24 }
const W = 320
const H = 120

test('targyDoboz: the projected box of an object facing the camera, null behind the camera or off the canvas, unclipped across the edge', () => {
  const vp = vpAt(1280, 800)
  const d = targyDoboz(teglalap(0, 0, 0, 2, 1.25), vp, 1280, 800)
  assert.ok(d)
  assert.equal(Math.abs((d.x0 + d.x1) / 2 - 640) <= 1, true)
  assert.equal(Math.abs((d.y0 + d.y1) / 2 - 400) <= 1, true)
  const ar = (d.x1 - d.x0) / (d.y1 - d.y0)
  assert.equal(Math.abs(ar - 2 / 1.25) < 0.01, true, `the ratio of the rectangle: ${ar}`)
  assert.equal(targyDoboz(teglalap(0, 0, 10, 2, 1.25), vp, 1280, 800), null, 'behind the camera')
  assert.equal(targyDoboz(teglalap(100, 0, 0, 2, 1.25), vp, 1280, 800), null, 'far off to the side')
  const szelen = targyDoboz(teglalap(3, 0, 0, 2, 1.25), vp, 1280, 800)
  assert.ok(szelen)
  assert.equal(szelen.x0 < 1280 && szelen.x1 > 1280, true, 'crosses the right edge and is not clipped')
  assert.equal(targyDoboz([], vp, 1280, 800), null)
})

test('cimkeHely: beside the object on the side with more room, its top clamped below the control bar', () => {
  const bal = { x0: 80, y0: 200, x1: 400, y1: 500 }
  const a = cimkeHely(bal, null, W, H, K)
  assert.deepEqual([a.lathato, a.oldal, a.x, a.y], [true, 'jobb', 400 + 24, 200])
  const jobb = { x0: 880, y0: 200, x1: 1200, y1: 500 }
  const b = cimkeHely(jobb, null, W, H, K)
  assert.deepEqual([b.oldal, b.x], ['bal', 880 - 24 - W])
  const magas = { x0: 80, y0: -40, x1: 400, y1: 300 }
  assert.equal(cimkeHely(magas, null, W, H, K).y, 72, 'below the bar: 56 + 16')
  const lent = { x0: 80, y0: 760, x1: 400, y1: 900 }
  assert.equal(cimkeHely(lent, null, W, H, K).y, 800 - 16 - H, 'above the bottom margin')
  // a tie goes right
  const kozep = { x0: 540, y0: 300, x1: 740, y1: 500 }
  assert.equal(cimkeHely(kozep, null, W, H, K).oldal, 'jobb')
  // the label never covers its object while it is beside it
  for (const d of [bal, jobb, kozep]) {
    const h = cimkeHely(d, null, W, H, K)
    assert.equal(h.x + W <= d.x0 || h.x >= d.x1, true)
  }
})

test('cimkeHely: on a phone the label goes below or above, inside the side margins; with no room anywhere it is pinned to the bottom', () => {
  const T = { sw: 390, sh: 844, fent: 113, lent: 0, szel: 16, res: 24 }
  const w = 358
  const fent = { x0: 16, y0: 180, x1: 374, y1: 420 }
  const a = cimkeHely(fent, null, w, H, T)
  assert.equal(a.oldal, 'alatt')
  assert.equal(a.y, 420 + 24)
  assert.equal(a.x >= 16 && a.x <= 390 - 16 - w, true)
  const lent = { x0: 16, y0: 520, x1: 374, y1: 760 }
  const b = cimkeHely(lent, null, w, H, T)
  assert.equal(b.oldal, 'felett')
  assert.equal(b.y, 520 - 24 - H)
  const keskeny = cimkeHely({ x0: 60, y0: 300, x1: 330, y1: 500 }, null, 200, H, T)
  assert.equal(keskeny.x >= 16 && keskeny.x <= 390 - 16 - 200, true)
  const teli = cimkeHely({ x0: 0, y0: 0, x1: 390, y1: 844 }, null, w, H, T)
  assert.deepEqual([teli.oldal, teli.y], ['alatt', 844 - 16 - H])
})

test('cimkeHely: a hidden label, the leader line from the facing edge to the anchor, none when the anchor is inside the label, whole px, the same answer twice', () => {
  assert.deepEqual(cimkeHely(null, null, W, H, K), { lathato: false, x: 0, y: 0, oldal: 'jobb', vonal: null })
  const d = { x0: 80.4, y0: 200.6, x1: 400.2, y1: 500.3 }
  const h = cimkeHely(d, { x: 300, y: 250 }, W, H, K)
  assert.equal(h.oldal, 'jobb')
  assert.deepEqual(h.vonal, { x1: h.x, y1: h.y + H / 2, x2: 300, y2: 250 })
  for (const v of [h.x, h.y, ...Object.values(h.vonal)]) assert.equal(Number.isInteger(v), true)
  // without an anchor: the nearest point of the box to the label's centre (here on the box's right edge)
  const n = cimkeHely(d, null, W, H, K)
  assert.equal(n.vonal.x2, 400)
  // the other sides start on their facing edges
  const b = cimkeHely({ x0: 880, y0: 200, x1: 1200, y1: 500 }, { x: 1000, y: 300 }, W, H, K)
  assert.deepEqual([b.vonal.x1, b.vonal.y1], [b.x + W, b.y + H / 2])
  const T = { sw: 390, sh: 844, fent: 113, lent: 0, szel: 16, res: 24 }
  const a = cimkeHely({ x0: 16, y0: 180, x1: 374, y1: 420 }, { x: 195, y: 300 }, 358, H, T)
  assert.deepEqual([a.vonal.x1, a.vonal.y1], [a.x + 179, a.y])
  const f = cimkeHely({ x0: 16, y0: 520, x1: 374, y1: 760 }, { x: 195, y: 600 }, 358, H, T)
  assert.deepEqual([f.vonal.x1, f.vonal.y1], [f.x + 179, f.y + H])
  // pinned over its object, with the anchor under the label: no line
  const teli = cimkeHely({ x0: 0, y0: 0, x1: 390, y1: 844 }, { x: 100, y: 844 - 16 - 60 }, 358, H, T)
  assert.equal(teli.vonal, null)
  assert.deepEqual(cimkeHely(d, { x: 300, y: 250 }, W, H, K), h)
})

test('szetvalaszt: labels on one side end apart and inside the bounds; other sides and hidden labels are not moved', () => {
  const d = { x0: 80, y0: 300, x1: 400, y1: 400 }
  const harom = [0, 1, 2].map(() => cimkeHely(d, { x: 300, y: 350 }, W, H, K))
  const meretek = harom.map(() => ({ w: W, h: H }))
  const ki = szetvalaszt(harom, meretek, harom.map(() => ({ x: 300, y: 350 })), K)
  const y = ki.map((h) => h.y).sort((a, b) => a - b)
  for (let i = 1; i < y.length; i++) assert.equal(y[i] >= y[i - 1] + H + 24, true, `${y}`)
  for (const h of ki) {
    assert.equal(h.y >= 72 && h.y + H <= 800 - 16, true)
    assert.equal(h.vonal.x2, 300)
    assert.equal(h.vonal.y1, h.y + H / 2, 'the line follows the moved label')
  }
  // near the bottom the stack moves up instead of running off the canvas
  const lent = [0, 1, 2].map(() => cimkeHely({ x0: 80, y0: 640, x1: 400, y1: 700 }, null, W, H, K))
  const ki2 = szetvalaszt(lent, meretek, [null, null, null], K)
  for (const h of ki2) assert.equal(h.y + H <= 800 - 16, true)
  const y2 = ki2.map((h) => h.y).sort((a, b) => a - b)
  for (let i = 1; i < y2.length; i++) assert.equal(y2[i] >= y2[i - 1] + H + 24, true)
  // different sides, and a hidden label, stay where they were
  const vegyes = [cimkeHely(d, null, W, H, K), cimkeHely({ x0: 880, y0: 300, x1: 1200, y1: 400 }, null, W, H, K), cimkeHely(null, null, W, H, K)]
  const ki3 = szetvalaszt(vegyes, [{ w: W, h: H }, { w: W, h: H }, { w: W, h: H }], [null, null, null], K)
  assert.deepEqual(ki3, vegyes)
  assert.notEqual(ki3[0], vegyes[0], 'a new array of new objects')
})

test('targyDoboz: the same projection and cut-off as the world\'s own point-to-screen (jatek.ts kepre), so a label and a click find the same place', async () => {
  const { kepre } = await import('../src/vilag/jatek.ts')
  for (const [sw, sh] of [[1280, 800], [390, 844]]) {
    const vp = mul(persp((44 * Math.PI) / 180, sw / sh, 0.1, 200, 0), nez([1.2, 0.8, 6], [0.4, 0.2, 0]).m)
    for (const s of [teglalap(0, 0, 0, 2, 1.25), teglalap(-1.5, 0.6, -2, 1.6, 1), teglalap(0.5, -0.4, 1.5, 0.8, 0.5)]) {
      const d = targyDoboz(s, vp, sw, sh)
      const p = s.map((c) => kepre(vp, c, sw, sh))
      if (p.some((x) => x === null)) {
        assert.equal(d, null)
        continue
      }
      assert.ok(d)
      assert.equal(Math.abs(d.x0 - Math.min(...p.map((x) => x.x))) < 1e-6, true)
      assert.equal(Math.abs(d.x1 - Math.max(...p.map((x) => x.x))) < 1e-6, true)
      assert.equal(Math.abs(d.y0 - Math.min(...p.map((x) => x.y))) < 1e-6, true)
      assert.equal(Math.abs(d.y1 - Math.max(...p.map((x) => x.y))) < 1e-6, true)
    }
    // a corner just past kepre's cut-off is behind the camera for both
    const mogott = [[1.2, 0.8, 6.2]]
    assert.equal(kepre(vp, mogott[0], sw, sh), null)
    assert.equal(targyDoboz(mogott, vp, sw, sh), null)
  }
})

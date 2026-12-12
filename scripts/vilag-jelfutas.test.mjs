// The opening's picture "Jelfutás" (src/vilag/jelfutas.ts): its layout and its camera over the route's first stretch. Pure: no DOM, no GL.
// What the tests hold on to: the signal, the page outline and the dust band stay inside the stage at every aspect and above the text's half of the screen, the outline never reaches under the
// chapter rail, the two pictures (this one and the first scene's ribbon) hand over smoothly and never both vanish, and the camera is continuous.
import assert from 'node:assert/strict'
import test from 'node:test'
import { FEJEZETEK } from '../src/vilag/idovonal.ts'
import { JELFUTAS_VEGE, JELFUTAS_ZOOM, KERET_ARANY, jelfutasElrendezes, jelfutasKamera, jelfutasZona, szondaSzinpad } from '../src/vilag/jelfutas.ts'

const ASPEKTEK = [0.46, 0.55, 0.75, 1, 1.25, 1.6, 1.78, 2.4]

test('layout: the page outline keeps its proportions and stays inside the stage at every aspect', () => {
  for (const asp of ASPEKTEK) {
    const e = jelfutasElrendezes(asp)
    assert.ok(Math.abs(e.kh / e.kw - KERET_ARANY) < 1e-9, `aspect ${asp}: the outline's proportions`)
    assert.ok(e.kx > 0 && e.kx + e.kw < asp, `aspect ${asp}: the outline is inside the width`)
    // wide: the outline stays in the upper half. tall: it sits in the middle band, the seam between the stacked offers
    const teteje = asp >= 1 ? 0.5 : 0.9
    assert.ok(e.ky > 0 && e.ky + e.kh < teteje, `aspect ${asp}: the outline stays on the screen (under ${teteje})`)
  }
})

test('layout: the signal runs from the left of the screen into the outline\'s door, at the outline\'s mid height', () => {
  for (const asp of ASPEKTEK) {
    const e = jelfutasElrendezes(asp)
    assert.ok(e.x0 < 0, `aspect ${asp}: it starts left of the screen`)
    assert.ok(e.x1 > e.kx && e.x1 < e.kx + 0.02, `aspect ${asp}: it ends at the outline's left edge`)
    assert.ok(Math.abs(e.ky + e.kh / 2 - e.yAlap) < 1e-9, `aspect ${asp}: the door is at the outline's mid height`)
    assert.ok(e.yAlap - e.amp > 0, `aspect ${asp}: the line's extremes are on the screen`)
  }
})

test('layout: from a tablet up the outline leaves the right edge free for the chapter rail', () => {
  for (const asp of ASPEKTEK.filter((a) => a >= 0.75)) {
    const e = jelfutasElrendezes(asp)
    assert.ok(asp - (e.kx + e.kw) >= 0.115, `aspect ${asp}: a gap of ${(asp - (e.kx + e.kw)).toFixed(3)} stage units`)
  }
})

test('layout: continuous in the aspect (no jump while a window is resized)', () => {
  let a = jelfutasElrendezes(0.4)
  for (let asp = 0.4; asp <= 2.6; asp += 0.01) {
    const b = jelfutasElrendezes(asp)
    for (const k of ['kx', 'ky', 'kw', 'yAlap', 'amp']) assert.ok(Math.abs(b[k] - a[k]) < 0.03, `${k} at aspect ${asp.toFixed(2)}`)
    a = b
  }
})

test('camera: at the top of the page only this picture, once the ribbon has taken over only the ribbon', () => {
  const t = jelfutasKamera(0)
  assert.deepEqual([t.suly, t.szalag, t.zoom, t.eltol], [1, 0, 1, 0])
  const v = jelfutasKamera(JELFUTAS_VEGE)
  assert.equal(v.suly, 0)
  assert.equal(jelfutasKamera(0.1).szalag, 1)
  assert.ok(Math.abs(jelfutasKamera(1).zoom - JELFUTAS_ZOOM) < 1e-9)
})

test('camera: the weights are monotone, and while one picture fades the other is already there (never an empty screen)', () => {
  let s = 1
  let z = 0
  for (let p = 0; p <= 0.12; p += 0.0005) {
    const k = jelfutasKamera(p)
    assert.ok(k.suly <= s + 1e-12, `the picture's weight only falls (p ${p.toFixed(4)})`)
    assert.ok(k.zoom >= z - 1e-12, `the zoom only grows (p ${p.toFixed(4)})`)
    s = k.suly
    z = k.zoom
    assert.ok(k.suly + k.szalag >= 0.5, `at p ${p.toFixed(4)} the two weights add up to ${(k.suly + k.szalag).toFixed(2)}: something is on screen`)
  }
})

test('the stations: raw on the left, clean in the middle, the page at the outline', () => {
  const e = jelfutasElrendezes(1.6)
  assert.equal(jelfutasZona(e.x0 + 0.05, e), 0)
  assert.equal(jelfutasZona(e.x0 + (e.x1 - e.x0) * 0.7, e), 1)
  assert.equal(jelfutasZona(e.kx + e.kw / 2, e), 2)
})

test('the probe: the pointer\'s device coordinates become stage units (x 0..aspect, y 0..1 down)', () => {
  assert.deepEqual(szondaSzinpad(-1, 1, 1.6), { x: 0, y: 0 })
  assert.deepEqual(szondaSzinpad(1, -1, 1.6), { x: 1.6, y: 1 })
  const m = szondaSzinpad(0, 0, 2)
  assert.equal(m.x, 1)
  assert.equal(m.y, 0.5)
  assert.deepEqual(szondaSzinpad(9, -9, 1), { x: 1, y: 1 }, 'clamped to the stage')
})

test('the Gépadat key rests where the ribbon has taken over: past the hand-over, the opening picture gone, the ribbon at full weight', () => {
  const g = FEJEZETEK.find((f) => f.id === 'gepadat')
  assert.ok(g.nyugalom >= JELFUTAS_VEGE, 'after the opening picture has faded')
  const k = jelfutasKamera(g.nyugalom)
  assert.deepEqual([k.suly, k.szalag], [0, 1])
})

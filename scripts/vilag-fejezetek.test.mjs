// The formation chapter of the world (V5 "Kapcsolat"; the Évek and Pályázat chapters left the route 2026-12-03): the route's scenes and hand-overs, the generic target/line packing, and the Kapcsolat builder. Pure: no DOM, no GL.
// What the tests hold on to: everything that carries meaning is the site's own data (the address), the geometry
// stays inside the numbers it was written with, the camera is continuous, and a chapter never prints over another one.
import assert from 'node:assert/strict'
import path from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { CEL_FLOAT, CEL_SZEL, CEL_TEXEL, VONAL_KULCS, VONAL_RETEG, VonalEpito, celTomb, hash01 } from '../src/vilag/cel.ts'
import { BETU_SZEL, feliratSorok } from '../src/vilag/feliratok.ts'
import { ATMENET_FEL, ATMENET_KOZEP, ELSO_SZAKASZ, FEJEZETEK, SZAKASZOK, cimLathato, jelenetPl, lathatok } from '../src/vilag/idovonal.ts'
import { CEL_MAX, KAPCS, futasok, kapcsolatAdat, lepesValaszt } from '../src/vilag/kapcsolat.ts'
import { cimSorok } from '../src/vilag/kapcsolat-raszter.ts'
import { mul, nez, persp, projekt } from '../src/vilag/matek.ts'

const ASPEKTEK = [0.49, 0.75, 1, 1.6, 2.4]

// the content file imports through Vite's resolution (extensionless imports, the page's own data), so it is loaded the way the site's own render path loads it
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
const { KALAND: KALAND_ALAP } = await server.ssrLoadModule('/src/content/kaland.ts')
const KALAND = KALAND_ALAP

// ---------------------------------------------------------------------------------------------------------------------------------
// the route: scenes, hand-overs, captions
test('route: the scenes follow each other, overlap only in the hand-overs, and every chapter\'s rest position is covered by exactly its own scene', () => {
  assert.deepEqual(SZAKASZOK.map((s) => s.jelenet), ['reszecskek', 'munkak', 'bizalom', 'kapcsolat'])
  assert.equal(SZAKASZOK[0].tol, 0)
  assert.equal(SZAKASZOK[0].ig, ELSO_SZAKASZ)
  assert.equal(SZAKASZOK.at(-1).ig, 1)
  ATMENET_KOZEP.forEach((k, i) => {
    assert.equal(Math.abs(SZAKASZOK[i + 1].tol - (k - ATMENET_FEL)) < 1e-12, true, `scene ${i + 1} begins half a hand-over before its centre`)
    if (i + 1 < ATMENET_KOZEP.length) assert.equal(Math.abs(SZAKASZOK[i + 1].ig - (ATMENET_KOZEP[i + 1] + ATMENET_FEL)) < 1e-12, true)
  })
  // a hand-over centre is where the chapter takes over
  for (const [i, f] of FEJEZETEK.slice(2).entries()) assert.equal(f.tol, ATMENET_KOZEP[i], f.id)
  for (const f of FEJEZETEK) {
    const l = lathatok(f.nyugalom)
    const sajat = l.filter((x) => x.gain > 0.999)
    assert.equal(sajat.length, 1, `${f.id}: one scene at full weight at its rest position`)
    assert.equal(sajat[0].jelenet, f.jelenet, f.id)
    assert.equal(l.length, 1, `${f.id}: nothing else is drawn there`)
  }
})

test('route: the scene weights add up to 1 in a hand-over, at most two scenes overlap, and the progress is each scene\'s own 0..1', () => {
  let legtobb = 0
  for (let i = 0; i <= 2000; i++) {
    const p = i / 2000
    const l = lathatok(p)
    legtobb = Math.max(legtobb, l.length)
    // a scene whose weight is below 0.003 is not drawn at all, so the sum is 1 up to that
    assert.equal(Math.abs(l.reduce((a, x) => a + x.gain, 0) - 1) < 0.0035, true, `weights at ${p}`)
    for (const x of l) {
      assert.equal(x.pl >= 0 && x.pl <= 1, true, `${x.jelenet} progress at ${p}`)
      assert.equal(x.pl, jelenetPl(x.jelenet, p))
    }
  }
  assert.equal(legtobb, 2)
  assert.equal(jelenetPl('kapcsolat', 0), 0)
  assert.equal(jelenetPl('kapcsolat', 1), 1)
  assert.equal(jelenetPl('nincs-ilyen', 0.5), 0)
  // the first scene's own progress is the first ELSO_SZAKASZ of the route
  assert.equal(Math.abs(jelenetPl('reszecskek', 0.2) - 0.2 / ELSO_SZAKASZ) < 1e-12, true)
})

test('route: the captions never print over each other, and each is fully there at its chapter\'s rest position', () => {
  for (const f of FEJEZETEK) {
    const mind = FEJEZETEK.map((g) => [g.id, cimLathato(g.id, f.nyugalom)])
    for (const [id, v] of mind) {
      if (id === f.id) {
        if (f.id !== 'gepadat') assert.equal(v > 0.999, true, `${id} at its own rest position`)
      } else assert.equal(v < 0.001, true, `${id} is gone at ${f.id}'s rest position`)
    }
  }
  for (let i = 0; i <= 2000; i++) {
    const p = i / 2000
    const v = FEJEZETEK.map((g) => cimLathato(g.id, p)).sort((a, b) => b - a)
    assert.equal(v[0] <= 1.0000001 && v.at(-1) >= -1e-12, true)
    // between the first two chapters the caption is the old scene's own (it is not changed here); the later hand-overs hand one caption to the next with little overlap
    if (p > ELSO_SZAKASZ) assert.equal(v[1] < 0.35, true, `two captions at ${p}: ${v[0]}, ${v[1]}`)
  }
})

// ---------------------------------------------------------------------------------------------------------------------------------
// the packing: targets and lines
test('targets: copies are expanded, every record is 16 floats in four texels and the texture row is 1024 texels wide', () => {
  assert.equal(CEL_TEXEL, 4)
  assert.equal(CEL_FLOAT, 16)
  assert.equal(CEL_SZEL, 1024)
  const { adat, db } = celTomb([
    { a: [1, 2, 3], d: [4, 0, 0], gain: 0.5, kes: 0.25, hot: 1, meret: 2, folyas: 0.1, szoras: 0.2, csoport: 3, ismet: 3 },
    { a: [9, 8, 7], gyuru: true },
    { a: [0, 0, 0], ismet: 0.2 },
  ])
  assert.equal(db, 5, 'three copies, a ring, a point (an ismet below one is one copy)')
  assert.equal(adat.length, db * CEL_FLOAT)
  const r = (i) => Array.from(adat.slice(i * CEL_FLOAT, (i + 1) * CEL_FLOAT))
  assert.deepEqual(r(0), [1, 2, 3, 0.5, 4, 0, 0, 0.25, 1, 2, Math.fround(0.1), Math.fround(0.2), 3, 0, 0, 0])
  assert.deepEqual(r(0), r(2))
  assert.equal(r(3)[13], 1, 'a ring')
  assert.equal(r(3)[3], 1, 'the default gain')
  assert.equal(r(3)[9], 1, 'the default size')
})

test('lines: the segments are sorted by layer, every vertex is 6 floats, and the layers know where they start', () => {
  const b = new VonalEpito()
  b.seg([0, 0, 0], [1, 0, 0], VONAL_RETEG.szal, 1, 0.5)
  b.seg([0, 0, 0], [0, 1, 0], VONAL_RETEG.padlo, 0, 0.7, 0.1)
  b.vonal([[0, 0, 0], [1, 1, 0], [2, 0, 0]], VONAL_RETEG.keret, 2, (i) => i)
  b.seg([0, 0, 1], [0, 0, 2], VONAL_RETEG.padlo, 0, 1)
  const v = b.epit()
  assert.equal(v.adat.length % VONAL_KULCS, 0)
  assert.deepEqual([...v.db], [4, 0, 4, 2])
  assert.deepEqual([...v.tol], [0, 4, 4, 8])
  for (let l = 0; l < 4; l++) for (let i = v.tol[l]; i < v.tol[l] + v.db[l]; i++) assert.equal(v.adat[i * VONAL_KULCS + 3], l, `vertex ${i} is on layer ${l}`)
  // the ramp: the gain at the two ends of a segment
  const kulcs = (i) => v.adat[i * VONAL_KULCS + 5]
  assert.deepEqual([kulcs(0), kulcs(1)], [Math.fround(0.7), Math.fround(0.1)])
})

test('hash: the deterministic hash is in [0, 1), repeatable and not constant', () => {
  const s = new Set()
  for (let i = 0; i < 200; i++) {
    const h = hash01(i, 7, 3)
    assert.equal(h >= 0 && h < 1, true)
    assert.equal(h, hash01(i, 7, 3))
    s.add(h)
  }
  assert.equal(s.size > 190, true)
})

test('math: the projection puts the target at the middle of the screen and a point behind the camera nowhere', () => {
  const v = nez([0, 2, 10], [0, 1, 0])
  const vp = mul(persp((46 * Math.PI) / 180, 1.6, 0.1, 200, 0), v.m)
  const u = projekt(vp, [0, 1, 0])
  assert.notEqual(u, null)
  assert.equal(Math.abs(u[0] - 0.5) < 1e-6 && Math.abs(u[1] - 0.5) < 1e-6, true)
  assert.equal(projekt(vp, [0, 2, 20]), null, 'behind the camera')
})

// ---------------------------------------------------------------------------------------------------------------------------------
// chapter 5, Kapcsolat
/** A synthetic bitmap: `sorok` lines of `h1` rows each; every line has the given runs [x0, x1) on each of the rows in [y0, y1) (relative to the line). */
function raszter(w, sorok, h1, futamok) {
  const on = new Uint8Array(w * h1 * sorok)
  for (let s = 0; s < sorok; s++) for (const [x0, x1, y0, y1] of futamok) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) on[(s * h1 + y) * w + x] = 1
  return { w, h: h1 * sorok, on, sorok }
}

test('Kapcsolat: a run is a horizontal stretch of ink on a sampled row, and the step is chosen so that the runs fit the budget', () => {
  const r = raszter(40, 1, 20, [[2, 10, 4, 12], [14, 30, 4, 12]])
  const f = futasok(r, 4)
  // rows 2, 6, 10, 14, 18: the ink is on rows 4..11, so rows 6 and 10 carry two runs each
  assert.deepEqual(f.map((x) => x.y), [6, 6, 10, 10])
  assert.deepEqual(f.slice(0, 2), [{ y: 6, x0: 2, x1: 10 }, { y: 6, x0: 14, x1: 30 }])
  assert.equal(lepesValaszt(r), 2, 'a small picture keeps the finest step')
  // a dense picture raises the step until it fits
  const sur = raszter(200, 2, 60, Array.from({ length: 30 }, (_, i) => [i * 6, i * 6 + 3, 0, 60]))
  const l = lepesValaszt(sur, 120)
  assert.equal(l > 2, true)
  assert.equal(futasok(sur, l).length <= 120 || l === 12, true)
  assert.equal(CEL_MAX <= 2048, true)
})

test('Kapcsolat: the targets reproduce the bitmap\'s runs, sit inside the ink\'s box, are typed from the left and line after line, and the cursor arrives last', () => {
  const r = raszter(60, 2, 24, [[4, 14, 4, 20], [20, 26, 4, 20], [30, 52, 8, 20]])
  const K = kapcsolatAdat(r)
  const fut = futasok(r, K.lepes)
  assert.equal(K.celok.length, fut.length + 1, 'one target per run and the cursor')
  const body = K.celok.slice(0, -1)
  const kurzor = K.celok.at(-1)
  // the runs: every target is a segment of the run's length along x, at the run's row
  body.forEach((c, i) => {
    assert.equal(Math.abs(c.d[0] - (fut[i].x1 - fut[i].x0) * K.pixel) < 1e-9, true)
    assert.equal(c.d[1], 0)
    assert.equal(c.a[0] >= K.doboz.x0 - 1e-9 && c.a[0] + c.d[0] <= K.doboz.x1 + 1e-9, true, 'inside the ink\'s box (x)')
    assert.equal(c.a[1] >= K.doboz.y0 - 1e-9 && c.a[1] <= K.doboz.y1 + 1e-9, true, 'inside the ink\'s box (y)')
    assert.equal(c.kes >= 0 && c.kes < 1, true)
  })
  // the box is KAPCS.szeles wide and centred on the origin
  assert.equal(Math.abs(K.doboz.x1 - K.doboz.x0 - KAPCS.szeles) < 1e-9, true)
  assert.equal(Math.abs(K.doboz.x0 + K.doboz.x1) < 1e-9, true)
  // typed from the left: within a line the delay grows with x on average; the second line is later than the first
  const elso = body.filter((c, i) => fut[i].y < 24)
  const masodik = body.filter((c, i) => fut[i].y >= 24)
  assert.equal(Math.min(...masodik.map((c) => c.kes)) > Math.min(...elso.map((c) => c.kes)), true)
  assert.equal(Math.max(...elso.map((c) => c.kes)) < Math.max(...masodik.map((c) => c.kes)), true)
  const balrol = [...elso].sort((a, b) => a.a[0] - b.a[0])
  assert.equal(balrol[0].kes < balrol.at(-1).kes, true)
  // the cursor: last, hot, to the right of the last glyph of the last line
  assert.equal(kurzor.kes > Math.max(...body.map((c) => c.kes)), true)
  assert.equal(kurzor.hot, 1)
  assert.equal(kurzor.a[0] > Math.max(...masodik.map((c) => c.a[0] + c.d[0])), true)
  assert.equal(K.celok.reduce((a, c) => a + Math.max(1, Math.round(c.ismet ?? 1)), 0) < 16 * 1024, true)
})

test('Kapcsolat: a bitmap without ink is an error, the stage has no labels (the address is real text in the DOM), and the camera ends in front of the text', () => {
  assert.throws(() => kapcsolatAdat({ w: 10, h: 10, on: new Uint8Array(100), sorok: 1 }), /no ink/)
  // the address is much wider than it is tall (two lines of about fifteen characters)
  const r = raszter(400, 2, 44, [[10, 130, 8, 36], [150, 250, 8, 36], [270, 390, 8, 36]])
  const K = kapcsolatAdat(r)
  assert.equal(K.feliratok.length, 0)
  assert.equal(K.minta(1, 1.6), null)
  for (const asp of ASPEKTEK) {
    let e = K.poz(0, asp, null)
    for (let i = 1; i <= 300; i++) {
      const p = K.poz(i / 300, asp, null)
      for (let j = 0; j < 3; j++) assert.equal(Math.abs(p.eye[j] - e.eye[j]) < 1.2 * (1 + 1 / Math.max(asp, 0.3)), true, `eye ${j} at ${i / 300} for ${asp}`)
      e = p
    }
    // at the end the whole text is on the screen
    const p = K.poz(1, asp, null)
    const vp = mul(persp(p.fov, asp, 0.1, 300, 0), nez(p.eye, p.tgt).m)
    for (const x of [K.doboz.x0, K.doboz.x1]) for (const y of [K.doboz.y0, K.doboz.y1]) {
      const u = projekt(vp, [x, y, 0])
      assert.notEqual(u, null)
      assert.equal(u[0] > 0 && u[0] < 1 && u[1] > 0 && u[1] < 1, true, `the text's corner ${x},${y} on a ${asp} screen: ${u}`)
    }
  }
  assert.equal(K.ertek(0, 1.6), 0)
  assert.equal(K.ertek(1, 1.6), 1)
  assert.equal(K.padlo, KAPCS.padlo)
})

test('Kapcsolat: the address is written in two lines, split before the "@", and the chapter\'s words are the page\'s own', () => {
  assert.deepEqual(cimSorok('ott.benjamin.ev@ottbenjamin.hu'), ['ott.benjamin.ev', '@ottbenjamin.hu'])
  assert.deepEqual(cimSorok('nincs-kukac'), ['nincs-kukac'])
  assert.equal(KALAND.kapcsolat.adat.includes('@'), true)
  assert.equal(KALAND.kapcsolat.href, `mailto:${KALAND.kapcsolat.adat}`)
  assert.equal(KALAND.kapcsolat.cim, 'Kapcsolat')
  assert.equal(KALAND.kapcsolat.valaszido.length > 0, true)
})

// ---------------------------------------------------------------------------------------------------------------------------------
// the labels of the formation scenes
test('labels: a label wraps in its column, and none runs off the screen\'s edge', () => {
  assert.deepEqual(feliratSorok({ szoveg: 'rövid', pont: [0, 0, 0], tip: 'terulet', sor: 36 }), { sor: 1, betu: 5 })
  const hosszu = feliratSorok({ szoveg: 'x'.repeat(100), pont: [0, 0, 0], tip: 'terulet', sor: 36 })
  assert.equal(hosszu.sor >= 3, true, `a long label takes ${hosszu.sor} lines`)
  assert.equal(BETU_SZEL, 8.4)
})

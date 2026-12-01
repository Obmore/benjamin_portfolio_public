// The camera director (owner decision 2026-12-01: the world frames its object beside the page's label, never under it). The page keeps a room for the current stop's label and hands the rest
// of the screen to the world (src/vilag/cimkek.ts szabadTer); the world draws its scenes for that area and places their pictures in it (matek.ts persp with a Keretezes); the label stands in
// its room level with its object (zonaHely). Pure: no DOM, no GL.
import assert from 'node:assert/strict'
import test from 'node:test'
import { celSarkok } from '../src/vilag/cel.ts'
import { FEKVO, FEKVO_MIN, OLDALT_MIN, SZABAD_MIN, cimkeHely, elonyOldal, keretezes, metszet, szabadTer, targyDoboz, zonaHely } from '../src/vilag/cimkek.ts'
import { honlapSarkok } from '../src/vilag/jatek.ts'
import { TELJES_KERET, mul, nez, persp, projekt } from '../src/vilag/matek.ts'
import { PICW, ZP } from '../src/vilag/palya.ts'

const K = { sw: 1280, sh: 800, fent: 56, lent: 0, szel: 16, res: 24 }
const TELEFON = { sw: 390, sh: 844, fent: 113, lent: 0, szel: 16, res: 24 }
const benne = (b, a) => b.x0 >= a.x0 - 1e-9 && b.y0 >= a.y0 - 1e-9 && b.x1 <= a.x1 + 1e-9 && b.y1 <= a.y1 + 1e-9
const fedi = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

test('szabadTer: from OLDALT_MIN wide the room right of a label column, under it the room above a band at the bottom; the rail and the bar are kept out; whole px', () => {
  assert.equal(OLDALT_MIN, 900)
  assert.deepEqual(szabadTer(K, 384, 400, 142), { x0: 16 + 384 + 24, y0: 56, x1: 1280 - 142, y1: 800 })
  assert.deepEqual(szabadTer(K, 384, 400), { x0: 424, y0: 56, x1: 1280, y1: 800 }, 'no rail')
  assert.deepEqual(szabadTer(TELEFON, 358, 300), { x0: 0, y0: 113, x1: 390, y1: 844 - 16 - 300 - 24 })
  const tablet = { sw: 768, sh: 1024, fent: 97, lent: 0, szel: 16, res: 24 }
  assert.deepEqual(szabadTer(tablet, 384, 300, 132), { x0: 0, y0: 97, x1: 636, y1: 1024 - 340 })
  // a label that stands under its object at any width (Kapcsolat)
  assert.deepEqual(szabadTer(K, 640, 300, 142, true), { x0: 0, y0: 56, x1: 1138, y1: 800 - 340 })
  for (const d of [szabadTer(K, 383.4, 401.6, 141.7), szabadTer(TELEFON, 357.5, 299.5)]) {
    for (const v of Object.values(d)) assert.equal(Number.isInteger(v), true, `whole px: ${JSON.stringify(d)}`)
  }
})

test('szabadTer: the room never shrinks below a third of what it is cut from (a very large label then overlaps the edge of the room)', () => {
  assert.equal(SZABAD_MIN, 1 / 3)
  const t = szabadTer(TELEFON, 358, 700)
  assert.equal(t.y1, Math.round(113 + (844 - 113) / 3))
  const s = szabadTer(K, 1000, 400, 142)
  assert.equal(s.x0, Math.round((1138 * 2) / 3))
})

test('elonyOldal: the column at the left from OLDALT_MIN or on a screen on its side, the band at the bottom otherwise or for a label that asks for it', () => {
  assert.deepEqual([FEKVO_MIN, FEKVO], [640, 1.3])
  assert.equal(elonyOldal(1280, 800), 'bal')
  assert.equal(elonyOldal(900, 1200), 'bal', 'from OLDALT_MIN whatever the height')
  assert.equal(elonyOldal(899, 1200), 'alatt')
  assert.equal(elonyOldal(390, 844), 'alatt')
  assert.equal(elonyOldal(768, 1024), 'alatt', 'a tablet upright')
  assert.equal(elonyOldal(844, 390), 'bal', 'a phone on its side')
  assert.equal(elonyOldal(800, 600), 'bal', 'a small window on its side')
  assert.equal(elonyOldal(639, 300), 'alatt', 'too narrow for a column and a third of the room')
  assert.equal(elonyOldal(700, 600), 'alatt', 'not enough on its side')
  assert.equal(elonyOldal(1280, 800, true), 'alatt')
  // szabadTer follows the same rule
  const fekvo = { sw: 844, sh: 390, fent: 56, lent: 0, szel: 16, res: 24 }
  assert.deepEqual(szabadTer(fekvo, 384, 500, 133), { x0: 424, y0: 56, x1: 711, y1: 390 })
})

test('keretezes: the whole canvas is the identity; an area maps the scene\'s own device coordinates onto it', () => {
  assert.deepEqual(keretezes(null, 1280, 800), TELJES_KERET)
  assert.deepEqual(keretezes({ x0: 0, y0: 0, x1: 1280, y1: 800 }, 1280, 800), { sx: 1, sy: 1, tx: 0, ty: 0 })
  assert.deepEqual(keretezes({ x0: 10, y0: 10, x1: 10, y1: 40 }, 1280, 800), TELJES_KERET, 'an empty area: the whole canvas')
  const d = { x0: 424, y0: 56, x1: 1138, y1: 800 }
  const k = keretezes(d, 1280, 800)
  // the scene's corners (-1, 1) and (1, -1) land on the area's top left and bottom right
  const kepre = (x, y) => [((k.sx * x + k.tx) * 0.5 + 0.5) * 1280, (1 - ((k.sy * y + k.ty) * 0.5 + 0.5)) * 800]
  const [ax, ay] = kepre(-1, 1)
  const [bx, by] = kepre(1, -1)
  for (const [a, b] of [[ax, 424], [ay, 56], [bx, 1138], [by, 800]]) assert.equal(Math.abs(a - b) < 1e-9, true, `${a} vs ${b}`)
})

test('persp with a framing: a picture drawn for the area lands in the area, undistorted; the default is the old projection; depth and the cut-off behind the camera do not change', () => {
  const fov = (50 * Math.PI) / 180
  const v = nez([0, 0, 5], [0, 0, 0]).m
  assert.deepEqual([...persp(fov, 1.6, 0.1, 200, 0.2)], [...persp(fov, 1.6, 0.1, 200, 0.2, TELJES_KERET)])
  const d = { x0: 424, y0: 56, x1: 1138, y1: 800 }
  const asp = (d.x1 - d.x0) / (d.y1 - d.y0)
  const kr = keretezes(d, 1280, 800)
  const vp = mul(persp(fov, asp, 0.1, 200, 0, kr), v)
  const vpSajat = mul(persp(fov, asp, 0.1, 200, 0), v)
  // a point at the scene's own centre lands at the area's centre; a 1 x 1 square stays square on the screen
  const c = projekt(vp, [0, 0, 0])
  assert.equal(Math.abs(c[0] * 1280 - (424 + 1138) / 2) < 1e-3 && Math.abs((1 - c[1]) * 800 - 428) < 1e-3, true, `centre ${c}`)
  const a = projekt(vp, [-0.5, -0.5, 0])
  const b = projekt(vp, [0.5, 0.5, 0])
  const wpx = (b[0] - a[0]) * 1280
  const hpx = (b[1] - a[1]) * 800
  assert.equal(Math.abs(wpx - hpx) < 1e-3, true, `square: ${wpx} x ${hpx}`)
  // every point of the scene's own viewport maps by the same affine rule (so the scene's own fit for its aspect is kept)
  for (const p of [[1, 0.3, -2], [-2.2, 1.1, 0.5], [0.4, -1.7, -6]]) {
    const s = projekt(vpSajat, p)
    const k = projekt(vp, p)
    const ex = (kr.sx * (s[0] * 2 - 1) + kr.tx) * 0.5 + 0.5
    const ey = (kr.sy * (s[1] * 2 - 1) + kr.ty) * 0.5 + 0.5
    assert.equal(Math.abs(k[0] - ex) < 1e-5 && Math.abs(k[1] - ey) < 1e-5, true, `${p}: ${k} vs ${ex},${ey}`)
  }
  assert.equal(projekt(vp, [0, 0, 10]), null, 'behind the camera stays behind it')
  // the lens shift is kept, scaled with the area
  const ys = 0.25
  const e = projekt(mul(persp(fov, asp, 0.1, 200, ys, kr), v), [0, 0, 0])
  assert.equal(Math.abs((e[1] * 2 - 1) - (kr.sy * ys + kr.ty)) < 1e-5, true)
})

test('metszet: the overlap of two boxes, null when they only touch or are apart', () => {
  assert.deepEqual(metszet({ x0: 0, y0: 0, x1: 100, y1: 50 }, { x0: 40, y0: 20, x1: 200, y1: 200 }), { x0: 40, y0: 20, x1: 100, y1: 50 })
  assert.equal(metszet({ x0: 0, y0: 0, x1: 100, y1: 50 }, { x0: 100, y0: 0, x1: 200, y1: 50 }), null)
  assert.equal(metszet({ x0: 0, y0: 0, x1: 10, y1: 10 }, { x0: 20, y0: 20, x1: 30, y1: 30 }), null)
})

test('cimkeHely with a preferred side: it wins while it has room (a pixel of slack), else the side with more room as before', () => {
  const d = { x0: 440, y0: 200, x1: 640, y1: 400 }
  const a = cimkeHely(d, null, 384, 200, K, 'bal')
  assert.deepEqual([a.oldal, a.x, a.y], ['bal', 440 - 24 - 384, 200])
  assert.equal(cimkeHely(d, null, 384, 200, K).oldal, 'jobb', 'without a preference the right has more room')
  // the world eases its frame: 0.4 px short of the room still counts as room
  const e = cimkeHely({ x0: 423.6, y0: 56, x1: 1138, y1: 800 }, null, 384, 474, K, 'bal')
  assert.deepEqual([e.oldal, e.x], ['bal', 16])
  // preferred below: under the object at its left edge, inside the margins
  const t = cimkeHely({ x0: 120, y0: 150, x1: 270, y1: 330 }, null, 358, 300, TELEFON, 'alatt')
  assert.deepEqual([t.oldal, t.x, t.y], ['alatt', 16, 330 + 24])
  // no room on the preferred side: the old rules
  const n = cimkeHely({ x0: 100, y0: 200, x1: 400, y1: 400 }, null, 384, 200, K, 'bal')
  assert.equal(n.oldal, 'jobb')
})

test('zonaHely: the label in its room level with its object, never on the object or the room; the line to the anchor or the nearest point; no object: the room\'s start, no line', () => {
  const szabad = szabadTer(K, 384, 300, 142)
  const targy = { x0: 616, y0: 156, x1: 946, y1: 551 }
  const h = zonaHely(szabad, targy, null, 384, 300, K, 'bal')
  assert.deepEqual([h.lathato, h.oldal, h.x, h.y], [true, 'bal', 16, 156])
  const cimke = { x0: h.x, y0: h.y, x1: h.x + 384, y1: h.y + 300 }
  assert.equal(fedi(cimke, targy), false)
  assert.equal(fedi(cimke, szabad), false)
  assert.ok(h.vonal)
  assert.deepEqual([h.vonal.x1, h.vonal.y1], [16 + 384, 156 + 150])
  assert.deepEqual([h.vonal.x2, h.vonal.y2], [616, 306], 'the object\'s point nearest the label')
  const k = zonaHely(szabad, targy, { x: 700, y: 300 }, 384, 300, K, 'bal')
  assert.deepEqual([k.vonal.x2, k.vonal.y2], [700, 300])
  // an object low on the screen: the label's top is clamped so it stays on the screen
  const lent = zonaHely(szabad, { x0: 600, y0: 700, x1: 900, y1: 790 }, null, 384, 300, K, 'bal')
  assert.equal(lent.y, 800 - 16 - 300)
  const ures = zonaHely(szabad, null, null, 384, 300, K, 'bal')
  assert.deepEqual([ures.lathato, ures.x, ures.y, ures.vonal], [true, 16, 56 + 16, null])
  // a phone: in the band at the bottom, across from the object
  const tsz = szabadTer(TELEFON, 358, 300)
  const t = zonaHely(tsz, { x0: 120, y0: 158, x1: 270, y1: 337 }, null, 358, 300, TELEFON, 'alatt')
  assert.deepEqual([t.oldal, t.x, t.y], ['alatt', 16, 844 - 16 - 300])
  assert.equal(fedi({ x0: t.x, y0: t.y, x1: t.x + 358, y1: t.y + 300 }, tsz), false)
  assert.deepEqual([t.vonal.x1, t.vonal.y1], [16 + 179, 844 - 16 - 300])
  const tu = zonaHely(tsz, null, null, 358, 300, TELEFON, 'alatt')
  assert.deepEqual([tu.x, tu.y, tu.vonal], [16, 844 - 16 - 300, null])
  // a phone on its side with the rail at the right, a wide label under its object (Kapcsolat): it stays left of the rail, across from an object that reaches right of where it could start
  const fekvo = { sw: 844, sh: 390, fent: 56, lent: 0, szel: 16, res: 24 }
  const fsz = szabadTer(fekvo, 640, 150, 133, true)
  assert.equal(fsz.x1, 711)
  const f = zonaHely(fsz, { x0: 190, y0: 80, x1: 420, y1: 160 }, null, 640, 150, fekvo, 'alatt')
  assert.equal(f.oldal, 'alatt')
  assert.equal(f.x + 640 <= fsz.x1 - 16, true, `the label ends at ${f.x + 640}, the rail starts at ${fsz.x1}`)
  assert.equal(f.x >= 16, true)
})

test('celSarkok: the eight corners of the box that holds every target, segment ends included; none for no targets', () => {
  const s = celSarkok([{ a: [0, 0, 0] }, { a: [1, 2, -3], d: [2, -4, 1] }, { a: [-1, 0.5, 0] }])
  assert.equal(s.length, 8)
  const xs = s.map((p) => p[0])
  const ys = s.map((p) => p[1])
  const zs = s.map((p) => p[2])
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)], [-1, 3, -2, 2, -3, 0])
  assert.deepEqual(celSarkok([]), [])
})

test('honlapSarkok: the picture\'s four corners, PICW wide and hp high around picY, standing at ZP; the box of their projection holds every block centre', async () => {
  const { honlapCellaKozep } = await import('../src/vilag/jatek.ts')
  const geo = { oszlop: 40, sor: 48, hp: 12, picY: 6.5 }
  const s = honlapSarkok(geo)
  assert.equal(s.length, 4)
  for (const p of s) assert.equal(p[2], ZP)
  assert.deepEqual([Math.min(...s.map((p) => p[0])), Math.max(...s.map((p) => p[0]))], [-PICW / 2, PICW / 2])
  assert.deepEqual([Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[1]))], [0.5, 12.5])
  const vp = mul(persp((40 * Math.PI) / 180, 1.6, 0.1, 200, 0), nez([0, 6.5, ZP + 30], [0, 6.5, ZP]).m)
  const d = targyDoboz(s, vp, 1280, 800)
  assert.ok(d)
  for (const [r, c] of [[0, 0], [47, 39], [20, 13]]) {
    const p = projekt(vp, honlapCellaKozep(r, c, geo))
    const x = p[0] * 1280
    const y = (1 - p[1]) * 800
    assert.equal(benne({ x0: x, y0: y, x1: x, y1: y }, d), true, `block ${r},${c}`)
  }
})

// Stage 4 "Játékos réteg", phase 4a (docs/brief/4-jatekos-reteg.md): the pure logic of the chapter mini-games. Written before the wiring: these tests hold the facts each game returns
// (a minute of the run, a block of the picture and its pixels, a lane of the years, the address) to the data and the cameras the chapters already use. Pure: no DOM, no GL.
import assert from 'node:assert/strict'
import test from 'node:test'
import { MINTAK, blokkAtlag, blokkRacs, honlapRGBA, honlapSorrend as tartalomSorrend } from '../src/content/mintak.ts'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal.ts'
import { szondaMinta } from '../src/vilag/feliratok.ts'
import { ELSO_SZAKASZ, FEJEZETEK, jelenetPl } from '../src/vilag/idovonal.ts'
import {
  BURST_LECSENGES,
  HOSSZU_NYOMAS,
  JATEK_ESEMENY,
  KOPPINTAS_IDO,
  KOPPINTAS_MOZGAS,
  NEM_VILAG,
  UJRAGEPELES_HOSSZ,
  blokkKepponton,
  burstErosseg,
  burstErtek,
  cimMenu,
  cimTalalat,
  gepadatLepes,
  gepadatPont,
  honlapCella,
  honlapCellaKozep,
  honlapSorozat,
  honlapSorrend,
  kepre,
  nyomasFajta,
  ujragepeles,
  ujragepelesAllas,
  vilagKattintas,
} from '../src/vilag/jatek.ts'
import { kapcsolatAdat } from '../src/vilag/kapcsolat.ts'
import { mul, nez, persp } from '../src/vilag/matek.ts'
import { NEZETEK, nezetAt } from '../src/vilag/nezet.ts'
import { FOV, palya } from '../src/vilag/palya.ts'
import path from 'node:path'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const G = MINTAK.gepadat
const H = MINTAK.honlap
const P = palya(G.ertekek, H.racs.oszlop, H.racs.sor, G.kezdetPerc)
const N = G.ertekek.length
const SW = 1280
const SH = 800
const nyugalom = (id) => FEJEZETEK.find((f) => f.id === id).nyugalom

/** The frame's matrix for a camera pose, the way the engine builds it. */
const matrix = (eye, tgt, fov, asp, shift = 0) => mul(persp(fov, asp, 0.1, 200, shift), nez(eye, tgt).m)

/** The first scene at its own progress `pl` (chapter 1 and 2), with the Mérőműszer camera. */
function elsoVp(pl, asp = SW / SH) {
  const p = P.poz(pl, asp, NEZETEK.muszer.kamera)
  return { vp: matrix(p.eye, p.tgt, FOV, asp, p.shift ?? 0), eye: p.eye, forma: p.forma, feny: null, kep: null }
}

test('the contract: one event name', () => {
  assert.equal(JATEK_ESEMENY, 'vilag:jatek')
})

test('Gépadat: the control steps inside the run, and every minute it names is a real sample', () => {
  assert.equal(N, 480, 'the morning shift, minute by minute')
  assert.equal(gepadatLepes(0, -1, N), 0)
  assert.equal(gepadatLepes(0, 1, N), 1)
  assert.equal(gepadatLepes(475, 10, N), 479)
  assert.equal(gepadatLepes(12.4, 0, N), 12, 'whole minutes only')
  assert.equal(gepadatLepes(3, 5, 0), 0, 'an empty run has nothing to step to')
})

test('Gépadat: the screen point of a minute is the point the probe names (the same projection, so the ring and the probe never disagree)', () => {
  let probaltak = 0
  for (const pl of [0.05, 0.15, 0.3]) {
    const vet = elsoVp(pl)
    for (let i = 0; i < N; i += 24) {
      const pt = gepadatPont(P, i, vet.vp, SW, SH)
      if (!pt || pt.x < 0 || pt.x > SW || pt.y < 0 || pt.y > SH) continue
      probaltak++
      const m = szondaMinta(P, N, vet, SW, SH, pt.x, pt.y)
      assert.ok(m, `the probe names a sample at minute ${i}`)
      // two minutes can land on the same pixel: the one named sits exactly where minute i does
      assert.ok(Math.hypot(m.x - pt.x, m.y - pt.y) < 1e-6, `minute ${i}: the probe sits on the ring`)
    }
  }
  assert.ok(probaltak >= 10, `enough minutes on screen to mean something (${probaltak})`)
  // behind the camera there is no point
  const mogotte = matrix([0, 0, -300], [0, 0, -400], FOV, 1.6)
  assert.equal(gepadatPont(P, 0, mogotte, SW, SH), null)
})

test('Honlap: every block centre, seen from where chapter 2 reads best, is named as that block; a point off the picture names none', () => {
  const geo = { oszlop: H.racs.oszlop, sor: H.racs.sor, hp: P.hp, picY: P.picY }
  const pl = nyugalom('honlap') / ELSO_SZAKASZ
  for (const asp of [0.6, 1, 1.6, 2.2]) {
    const { vp } = elsoVp(pl, asp)
    const sh = 800
    const sw = sh * asp
    let lathato = 0
    for (let r = 0; r < geo.sor; r++) {
      for (let c = 0; c < geo.oszlop; c++) {
        const k = kepre(vp, honlapCellaKozep(r, c, geo), sw, sh)
        assert.ok(k, 'the picture is in front of the camera')
        if (k.x < 0 || k.x > sw || k.y < 0 || k.y > sh) continue
        lathato++
        assert.deepEqual(honlapCella(vp, sw, sh, k.x, k.y, geo), { sor: r, oszlop: c }, `aspect ${asp}, block ${r},${c}`)
      }
    }
    assert.equal(lathato, geo.sor * geo.oszlop, `aspect ${asp}: the whole picture is on screen where the chapter reads best`)
    // outside the picture: left of its left edge, and above its top edge
    const bal = kepre(vp, [-0.6 * 10, P.picY, -66], sw, sh)
    assert.equal(honlapCella(vp, sw, sh, bal.x, bal.y, geo), null)
    const fent = kepre(vp, [0, P.picY + 0.6 * P.hp, -66], sw, sh)
    assert.equal(honlapCella(vp, sw, sh, fent.x, fent.y, geo), null)
  }
  // behind the camera: nothing
  assert.equal(honlapCella(matrix([0, 0, -300], [0, 0, -400], FOV, 1.6), SW, SH, 640, 400, geo), null)
})

test('Honlap: the blocks tile the original picture with no gap and no overlap, the last row is the 12 px left over, and the block means are measured on the same grid', () => {
  const { szelesseg, magassag } = H.kep
  const racs = blokkRacs(szelesseg, magassag, H.racs.oszlop)
  assert.equal(racs.sor, H.racs.sor, 'the grid has the rows the table has')
  const fedes = new Uint8Array(szelesseg * magassag)
  for (let r = 0; r < racs.sor; r++) {
    for (let c = 0; c < racs.oszlop; c++) {
      const b = blokkKepponton(r, c, szelesseg, magassag, H.racs.oszlop)
      assert.deepEqual(b, racs.blokk(r, c))
      assert.ok(b.x1 > b.x0 && b.y1 > b.y0, `block ${r},${c} is not empty`)
      for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) fedes[y * szelesseg + x]++
    }
  }
  assert.ok(fedes.every((n) => n === 1), 'every pixel belongs to exactly one block')
  const utolso = blokkKepponton(racs.sor - 1, 0, szelesseg, magassag, H.racs.oszlop)
  assert.equal(utolso.y1 - utolso.y0, 12, 'the last row covers what is left: 12 px of 928')
  // blokkAtlag uses the same grid: a picture whose pixel value is its block's index gives back that index as every block's mean
  const w = 39
  const h = 47
  const o = 4
  const rr = blokkRacs(w, h, o)
  const kep = new Uint8Array(w * h * 4)
  for (let r = 0; r < rr.sor; r++) {
    for (let c = 0; c < o; c++) {
      const b = rr.blokk(r, c)
      for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) kep.set([r * o + c, 0, 0, 255], (y * w + x) * 4)
    }
  }
  const atl = blokkAtlag(kep, w, h, o)
  for (let i = 0; i < o * rr.sor; i++) assert.equal(atl.rgb[i * 3], i, `block ${i} is measured on its own pixels`)
})

test('Honlap: the button walks a fixed order of content blocks, never the background, two presses in a row never show the same block', () => {
  const rgba = honlapRGBA()
  const { oszlop, sor } = H.racs
  const s1 = honlapSorrend(rgba, oszlop, sor)
  const s2 = honlapSorrend(rgba, oszlop, sor)
  assert.deepEqual(s1, s2, 'the same order on every visit')
  assert.ok(s1.length > 100 && s1.length < oszlop * sor, `some blocks are background, most are not (${s1.length})`)
  const kulcs = (r, c) => {
    const i = (r * oszlop + c) * 4
    return `${rgba[i]},${rgba[i + 1]},${rgba[i + 2]}`
  }
  const db = new Map()
  for (let r = 0; r < sor; r++) for (let c = 0; c < oszlop; c++) db.set(kulcs(r, c), (db.get(kulcs(r, c)) ?? 0) + 1)
  const hatter = [...db.entries()].sort((a, b) => b[1] - a[1])[0][0]
  assert.ok(s1.every((b) => kulcs(b.sor, b.oszlop) !== hatter), 'no background block')
  assert.equal(new Set(s1.map((b) => `${b.sor},${b.oszlop}`)).size, s1.length, 'each block once')
  for (let k = 0; k < 50; k++) assert.notDeepEqual(honlapSorozat(k, s1), honlapSorozat(k + 1, s1))
  assert.deepEqual(honlapSorozat(s1.length, s1), s1[0], 'the order repeats')
  assert.deepEqual(honlapSorozat(-1, s1), s1[s1.length - 1])
  assert.equal(honlapSorozat(0, []), null)
})

test('Kapcsolat: the replay starts from nothing, types the whole address in its time, never shows more than the route does, and leaves the route\'s clock alone otherwise', () => {
  const teljes = 1.3
  assert.equal(ujragepeles(0.8, null, 10, teljes), 0.8)
  assert.equal(ujragepeles(teljes, 5, 5, teljes), 0, 'at its start the address is gone')
  assert.ok(Math.abs(ujragepeles(teljes, 5, 5 + UJRAGEPELES_HOSSZ / 2, teljes) - teljes / 2) < 1e-9)
  assert.equal(ujragepeles(teljes, 5, 5 + UJRAGEPELES_HOSSZ, teljes), teljes, 'over: the route\'s clock again')
  assert.equal(ujragepeles(0.4, 5, 5 + UJRAGEPELES_HOSSZ * 0.9, teljes), 0.4, 'never above the route\'s own clock')
  assert.equal(ujragepeles(0.9, 5, 4, teljes), 0.9, 'a start in the future changes nothing')
})

test('Kapcsolat: a point over the drawn address hits, a point well outside it does not', () => {
  const raszter = (w, sorok, h1, futamok) => {
    const on = new Uint8Array(w * h1 * sorok)
    for (let s = 0; s < sorok; s++) for (const [x0, x1, y0, y1] of futamok) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) on[(s * h1 + y) * w + x] = 1
    return { w, h: h1 * sorok, on, sorok }
  }
  const K = kapcsolatAdat(raszter(400, 2, 44, [[10, 130, 8, 36], [150, 250, 8, 36], [270, 390, 8, 36]]))
  const pl = jelenetPl('kapcsolat', nyugalom('kapcsolat'))
  const asp = 1.6
  const c = K.poz(pl, asp, NEZETEK.muszer.kamera)
  const vp = matrix(c.eye, c.tgt, c.fov, asp, c.shift ?? 0)
  const kozep = kepre(vp, [(K.doboz.x0 + K.doboz.x1) / 2, (K.doboz.y0 + K.doboz.y1) / 2, 0], SW, SH)
  assert.ok(cimTalalat(K.doboz, vp, SW, SH, kozep.x, kozep.y))
  const jobb = kepre(vp, [K.doboz.x1, (K.doboz.y0 + K.doboz.y1) / 2, 0], SW, SH)
  assert.equal(cimTalalat(K.doboz, vp, SW, SH, jobb.x + 50, jobb.y), false)
  assert.equal(cimTalalat(K.doboz, matrix([0, 0, -300], [0, 0, -400], FOV, asp), SW, SH, 640, 400), false, 'behind the camera')
})

test('press kinds: a short still press is a tap, a long still press is a long press, any drag is a scroll', () => {
  assert.equal(nyomasFajta(0, 0, 120), 'koppintas')
  assert.equal(nyomasFajta(3, 4, 300), 'koppintas')
  assert.equal(nyomasFajta(0, 0, HOSSZU_NYOMAS), 'hosszu')
  assert.equal(nyomasFajta(0, 0, 380), null, 'between the two: nothing')
  assert.equal(nyomasFajta(9, 0, 100), null, 'moved: a scroll')
  assert.equal(nyomasFajta(0, 12, 900), null)
})

test('Gépadat: at the Bemutatók stop (the ribbon rest position), the minute the e2e spec taps (102) is on screen and the probe names it back, wide and narrow', () => {
  for (const [w, h] of [
    [1280, 720],
    [360, 740],
  ]) {
    const asp = w / h
    const pl = jelenetPl('reszecskek', MEGALLO_P.bemutatok)
    const poz = P.poz(pl, asp, nezetAt(MEGALLO_P.bemutatok).kamera)
    const vp = matrix(poz.eye, poz.tgt, FOV, asp, poz.shift)
    const pt = gepadatPont(P, 102, vp, w, h)
    assert.ok(pt && pt.x >= 0 && pt.x <= w && pt.y >= 0 && pt.y <= h, `minute 102 on screen at ${w}x${h}`)
    const m = szondaMinta(P, N, { vp, eye: poz.eye, forma: 0, feny: null, kep: null }, w, h, pt.x, pt.y)
    assert.ok(m)
    assert.equal(m.i, 102)
    if (w === 1280) assert.ok(pt.x > w / 2)
  }
})

test('press kinds: a mouse click counts at any length within the move limit, a touch or pen tap only when short and still', () => {
  assert.equal(vilagKattintas('mouse', 0, 3, 2000), true)
  assert.equal(vilagKattintas('mouse', 0, 0, 100, 2), false)
  assert.equal(vilagKattintas('mouse', KOPPINTAS_MOZGAS + 1, 0, 100), false)
  assert.equal(vilagKattintas('touch', 0, 0, KOPPINTAS_IDO), true)
  assert.equal(vilagKattintas('touch', 0, 0, HOSSZU_NYOMAS), false)
  assert.equal(vilagKattintas('pen', KOPPINTAS_MOZGAS + 1, 0, 50), false)
})

test('world input: the controls and the panel boxes belong to the page, a stop section belongs to the world', () => {
  const lista = NEM_VILAG.split(',').map((s) => s.trim())
  assert.ok(lista.includes('.vf-panel'))
  assert.ok(lista.includes('[data-vilag-megallo] > .in'))
  assert.ok(!lista.includes('.vf-megallo'))
})

// KALAND loads through Vite's resolution (kaland.ts uses extensionless imports), as in scripts/vilag-fejezetek.test.mjs
const gyoker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vite = await createServer({
  configFile: false,
  root: gyoker,
  logLevel: 'warn',
  appType: 'custom',
  resolve: { alias: { '@': path.resolve(gyoker, 'src') } },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})
after(async () => {
  await vite.close()
})
const { KALAND } = await vite.ssrLoadModule('/src/content/kaland.ts')

test('Honlap burst: the burst decays exponentially and scales pointer strength up to the cap', () => {
  assert.equal(BURST_LECSENGES, 3)
  assert.equal(burstErtek(0), 1)
  assert.equal(burstErtek(-0.2), 1)
  assert.ok(Math.abs(burstErtek(0.5) - Math.exp(-1.5)) <= 1e-12)
  assert.ok(burstErtek(1) < 0.05)
  assert.equal(burstErtek(3), 0)
  assert.equal(burstErosseg(0.3, 0), 0.3)
  assert.equal(burstErosseg(0, 1), 4)
  assert.equal(burstErosseg(0.5, 0.25), 1)
  assert.equal(burstErosseg(5, 0), 4)
})

test('Kapcsolat replay progress: reports normalized progress during a run and zero outside it', () => {
  assert.equal(ujragepelesAllas(null, 5), 0)
  assert.equal(ujragepelesAllas(5, 5), 0.001)
  assert.ok(Math.abs(ujragepelesAllas(5, 5 + UJRAGEPELES_HOSSZ / 2) - 0.5) <= 1e-9)
  assert.equal(ujragepelesAllas(5, 5 + UJRAGEPELES_HOSSZ), 0)
  assert.equal(ujragepelesAllas(5, 4), 0)
})

test('Kapcsolat context menu: matches only when a press started on the address within the tap movement tolerance', () => {
  assert.equal(cimMenu(null, 10, 10), false)
  assert.equal(cimMenu({ x: 10, y: 10 }, 10, 10), true)
  assert.equal(cimMenu({ x: 10, y: 10 }, 10 + KOPPINTAS_MOZGAS, 10), true)
  assert.equal(cimMenu({ x: 10, y: 10 }, 10 + KOPPINTAS_MOZGAS + 1, 10), false)
})

test('Honlap order: the world module re-exports the content module function', () => {
  assert.equal(tartalomSorrend, honlapSorrend)
})

test('Honlap panel: renders the grid coordinates, block order, original image, output and button from the content', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { VilagMegallok } = await vite.ssrLoadModule('/src/site/fooldal/VilagMegallok.tsx')
  const { JEL } = await vite.ssrLoadModule('/src/content/fooldal.ts')
  const html = renderToStaticMarkup(createElement(VilagMegallok))
  const nyito = html.match(/<div\b[^>]*\bdata-jatek="honlap"[^>]*>/)
  assert.notEqual(nyito, null)
  const attr = (tag, nev) => {
    const m = tag.match(new RegExp(`\\b${nev}="([^"]*)"`))
    return m ? m[1] : null
  }
  const { oszlop, sor } = H.racs
  const xStr = attr(nyito[0], 'data-x')
  const yStr = attr(nyito[0], 'data-y')
  assert.notEqual(xStr, null)
  assert.notEqual(yStr, null)
  const x = xStr.split(' ').map((s) => {
    assert.match(s, /^\d+$/)
    return Number(s)
  })
  const y = yStr.split(' ').map((s) => {
    assert.match(s, /^\d+$/)
    return Number(s)
  })
  assert.equal(x.length, oszlop + 1)
  assert.equal(y.length, sor + 1)
  for (let r = 0; r < sor; r++) {
    for (let c = 0; c < oszlop; c++) {
      assert.deepEqual(
        { x0: x[c], x1: x[c + 1], y0: y[r], y1: y[r + 1] },
        blokkKepponton(r, c, H.kep.szelesseg, H.kep.magassag, oszlop),
      )
    }
  }
  const sorrendStr = attr(nyito[0], 'data-sorrend')
  assert.notEqual(sorrendStr, null)
  assert.deepEqual(
    sorrendStr.split(' ').map(Number),
    honlapSorrend(honlapRGBA(), oszlop, sor).map((b) => b.sor * oszlop + b.oszlop),
  )
  const honlapBlokk = html.slice(nyito.index, html.indexOf('</section>', nyito.index))
  const img = honlapBlokk.match(/<img\b[^>]*>/)
  assert.notEqual(img, null)
  assert.equal(attr(img[0], 'src'), H.kep.utvonal)
  assert.equal(attr(img[0], 'width'), String(H.kep.szelesseg))
  assert.equal(attr(img[0], 'height'), String(H.kep.magassag))
  assert.equal(attr(img[0], 'alt'), '')
  assert.equal(attr(img[0], 'loading'), 'lazy')
  assert.equal(attr(img[0], 'decoding'), 'async')
  assert.equal(`/work/${JEL.nyito.honlap.kep.fajl}`, H.kep.utvonal)
  const output = honlapBlokk.match(/<output\b[^>]*>/)
  assert.notEqual(output, null)
  assert.equal(attr(output[0], 'aria-live'), 'polite')
  assert.equal(attr(output[0], 'data-sablon'), KALAND.jatek.honlap.sablon)
  const gomb = honlapBlokk.match(/<button\b([^>]*)>([^<]*)<\/button>/)
  assert.notEqual(gomb, null)
  assert.equal(attr(gomb[0], 'type'), 'button')
  assert.equal(gomb[2], KALAND.jatek.honlap.gomb)
  const keret = honlapBlokk.match(/<span\b[^>]*\bclass="[^"]*\bvf-kep-keret\b[^"]*"[^>]*>/)
  assert.notEqual(keret, null)
  assert.equal(attr(keret[0], 'aria-hidden'), 'true')
})

test('Honlap sentence: formats 1-indexed row and column numbers and inclusive pixel ranges without leftover placeholders', () => {
  const t0 = blokkKepponton(0, 0, H.kep.szelesseg, H.kep.magassag, H.racs.oszlop)
  assert.equal(
    KALAND.jatek.honlap.blokk(0, 0, t0),
    `1. sor, 1. oszlop: az eredeti kép 0\u{2013}${t0.x1 - 1}. és 0\u{2013}${t0.y1 - 1}. képpontja közötti terület átlagszíne.`,
  )
  const sr = H.racs.sor - 1
  const sc = H.racs.oszlop - 1
  const tUtolso = blokkKepponton(sr, sc, H.kep.szelesseg, H.kep.magassag, H.racs.oszlop)
  const utolso = KALAND.jatek.honlap.blokk(sr, sc, tUtolso)
  assert.ok(utolso.startsWith(`${H.racs.sor}. sor, ${H.racs.oszlop}. oszlop`))
  assert.ok(utolso.includes(`${H.kep.szelesseg - 1}.`))
  assert.ok(utolso.includes(`${H.kep.magassag - 1}.`))
  assert.ok(!utolso.includes('{'))
})

// The works station (src/vilag/munkaallomas.ts): a screen per work drawn from its real picture's block means, a walk that rests at each screen and peels it into its layers. Pure: no DOM, no GL.
// These tests hold the screens to the pictures (every drawn block is a block that stands out from its picture's background, and each one is drawn exactly once), the walk to its stops, and the
// camera to the screens at the three viewports the world is checked at.
import assert from 'node:assert/strict'
import test from 'node:test'
import { MUNKA_KEPEK, munkaRGB } from '../src/content/munka-mintak.ts'
import { CSOPORT_MAX, VONAL_KULCS, celTomb } from '../src/vilag/cel.ts'
import { kepre } from '../src/vilag/jatek.ts'
import { mul, nez, persp } from '../src/vilag/matek.ts'
import { ALLOMAS, KEPERNYO_MAX, KUSZOB, RETEG_CSOPORT, SETA, blokkJelek, hatterFenyesseg, munkaAllomasAdat, munkaTalalat } from '../src/vilag/munkaallomas.ts'

const KEPEK = MUNKA_KEPEK.map((k) => ({ id: k.id, oszlop: k.racs.oszlop, sor: k.racs.sor, rgb: munkaRGB(k) }))
const A = munkaAllomasAdat(KEPEK)
const NEZETEK = [
  [1280, 800],
  [768, 1024],
  [390, 844],
]
const matrix = (pl, sw, sh) => {
  const p = A.poz(pl, sw / sh, null)
  return mul(persp(p.fov, sw / sh, 0.1, 300, 0), nez(p.eye, p.tgt).m)
}
const vasznon = (q, sw, sh) => q !== null && q.x >= 0 && q.x <= sw && q.y >= 0 && q.y <= sh

/** A synthetic picture: `oszlop` x `sor` blocks of the background byte, with some blocks set. */
function kep(oszlop, sor, hatter, kulon = {}) {
  const rgb = new Uint8Array(oszlop * sor * 3).fill(hatter)
  for (const [i, v] of Object.entries(kulon)) rgb.set(v, Number(i) * 3)
  return { id: 'proba', oszlop, sor, rgb }
}

test('Munkák-állomás: one screen per work, in order, in a row on the stage, each as wide as the station says and as tall as its picture\'s grid', () => {
  assert.deepEqual(
    A.kepernyok.map((k) => k.id),
    MUNKA_KEPEK.map((k) => k.id),
  )
  for (const [i, k] of A.kepernyok.entries()) {
    assert.equal(k.sz, ALLOMAS.sz)
    assert.equal(k.mag, (ALLOMAS.sz * KEPEK[i].sor) / KEPEK[i].oszlop)
    if (i > 0) assert.equal(Math.abs(k.x - A.kepernyok[i - 1].x - ALLOMAS.kozt) < 1e-9, true, 'evenly spaced')
    assert.equal(k.z <= 0, true, 'the row bows away from the camera')
  }
  assert.equal(Math.abs(A.kepernyok[0].x + A.kepernyok.at(-1).x) < 1e-9, true, 'centred on the stage')
})

test('Munkák-állomás: every drawn block is a block of the picture that stands out from its background, each drawn exactly once, and nothing else is on a screen', () => {
  for (const [i, k] of A.kepernyok.entries()) {
    const kp = KEPEK[i]
    const jelek = blokkJelek(kp)
    const bw = k.sz / kp.oszlop
    const bh = k.mag / kp.sor
    const bal = k.x - k.sz / 2
    const teto = ALLOMAS.emel + k.mag
    const latott = new Uint8Array(kp.oszlop * kp.sor)
    const celok = A.celok.filter((c) => c.csoport === i)
    for (const c of celok) {
      assert.equal(c.a[2], k.z, 'on the screen\'s plane')
      assert.equal(c.d[1], 0, 'a run along a row')
      const r = Math.round((teto - c.a[1]) / bh - 0.5)
      const c0 = Math.round((c.a[0] - bal) / bw - 0.5)
      assert.equal(Math.abs(c.a[1] - (teto - (r + 0.5) * bh)) < 1e-9, true, 'on a row\'s centre')
      assert.equal(Math.abs(c.d[0] - (c.ismet - 1) * bw) < 1e-9, true, 'as long as its blocks')
      for (let cc = c0; cc < c0 + c.ismet; cc++) {
        const j = jelek[r * kp.oszlop + cc]
        assert.ok(j, `${k.id}: block ${r},${cc} is background`)
        assert.equal(j.hot, c.hot > 0.5, `${k.id}: block ${r},${cc} in its pen`)
        assert.equal(latott[r * kp.oszlop + cc], 0, `${k.id}: block ${r},${cc} drawn twice`)
        latott[r * kp.oszlop + cc] = 1
      }
      assert.equal(c.kes >= 0 && c.kes <= 1, true, 'the delay is on the clock')
    }
    const rajzolt = jelek.filter(Boolean).length
    assert.equal(latott.reduce((a, b) => a + b, 0), rajzolt, `${k.id}: every drawn block is drawn`)
    assert.equal(k.blokkok, rajzolt)
    // a real picture: some of it is background, some of it is drawn
    assert.equal(rajzolt > 0.25 * jelek.length && rajzolt < jelek.length, true, `${k.id}: ${rajzolt} drawn`)
  }
  // the screens and the layers fit the target texture
  assert.equal(celTomb(A.celok).db < 1024 * 16, true)
  for (const c of A.celok) assert.equal(c.csoport >= 0 && c.csoport < CSOPORT_MAX, true)
  assert.equal(A.vonalak.adat.length % VONAL_KULCS, 0)
  assert.equal(A.vonalak.db.reduce((a, b) => a + b, 0) * VONAL_KULCS, A.vonalak.adat.length)
})

test('Munkák-állomás: the background is the median of the picture; a block is drawn by how far it stands from it, in the hot pen only where its colour is saturated', () => {
  // a white page with one black block and one saturated blue block
  const p = kep(5, 3, 255, { 6: [0, 0, 0], 8: [20, 60, 230] })
  assert.equal(hatterFenyesseg(p), 1)
  const j = blokkJelek(p)
  assert.deepEqual(
    j.map((x, i) => (x ? i : -1)).filter((i) => i >= 0),
    [6, 8],
  )
  assert.equal(j[6].hot, false, 'black is not a colour')
  assert.equal(j[6].gain, 1, 'the most a block can stand out')
  assert.equal(j[8].hot, true, 'the blue button')
  // a uniform picture has nothing to draw; a block just under the threshold is background
  assert.equal(blokkJelek(kep(4, 2, 128)).every((x) => x === null), true)
  const halvany = kep(3, 1, 128, { 1: [133, 133, 133] })
  assert.equal(blokkJelek(halvany)[1], null, `a difference under ${KUSZOB} is background`)
  // a dark page draws its light text the same way
  const sotet = blokkJelek(kep(5, 1, 10, { 2: [240, 240, 240] }))
  assert.equal(sotet[2] !== null && sotet[2].gain > 0.9, true)
  assert.throws(() => blokkJelek({ id: 'x', oszlop: 2, sor: 2, rgb: new Uint8Array(5) }), /expected 12/)
})

test('Munkák-állomás: the same pictures build the same station; it holds one to five screens', () => {
  const B = munkaAllomasAdat(KEPEK)
  assert.deepEqual(B.celok, A.celok)
  assert.deepEqual(B.vonalak, A.vonalak)
  assert.throws(() => munkaAllomasAdat([]), /1 to 5/)
  assert.throws(() => munkaAllomasAdat(Array.from({ length: KEPERNYO_MAX + 1 }, () => KEPEK[0])), /1 to 5/)
  const egy = munkaAllomasAdat([KEPEK[0]])
  assert.equal(egy.fokusz(0.5), 0)
  assert.equal(egy.plFokusz(0), SETA.a)
  assert.equal(egy.szet(0.6), 1)
})

test('Munkák-állomás: the walk goes from the first screen to the last, rests on each with it peeled, and the layers move to the next screen only while closed', () => {
  const S = A.kepernyok.length
  assert.equal(A.fokusz(0), 0)
  assert.equal(A.fokusz(SETA.a), 0)
  assert.equal(A.fokusz(SETA.b), S - 1)
  assert.equal(A.fokusz(1), S - 1)
  for (let k = 0; k < S; k++) {
    const pl = A.plFokusz(k)
    assert.equal(A.fokusz(pl), k, `the stop of screen ${k}`)
    assert.equal(A.szet(pl), 1, `screen ${k} is peeled at its stop`)
    assert.equal(A.minta(pl, 1.6), k)
    // the stop lasts: a little before and after it the camera still rests there
    assert.equal(A.fokusz(Math.max(0, pl - 0.03)), k)
    assert.equal(A.fokusz(Math.min(1, pl + 0.03)), k)
  }
  assert.equal(A.szet(0), 0, 'nothing is peeled before the station has formed')
  let elozo = A.fokusz(0)
  let kk = 0
  for (let i = 1; i <= 4000; i++) {
    const pl = i / 4000
    const f = A.fokusz(pl)
    assert.equal(f >= elozo - 1e-12, true, 'the walk never turns back')
    const most = Math.round(f)
    if (most !== kk) {
      assert.equal(A.szet(pl), 0, `the layers jump to screen ${most} only while closed`)
      assert.equal(A.szet((i - 1) / 4000), 0)
      kk = most
    }
    elozo = f
  }
  assert.equal(kk, S - 1)
})

test('Munkák-állomás: the groups move the screen being looked at forward and dim the rest; the layers are as visible as the screen is peeled; the floor never moves', () => {
  const S = A.kepernyok.length
  for (const pl of [0, 0.1, A.plFokusz(1), 0.5, A.plFokusz(3), 1]) {
    const g = A.csoportok(pl)
    assert.equal(g.length, CSOPORT_MAX * 4)
    const f = A.fokusz(pl)
    const s = A.szet(pl)
    for (let k = 0; k < S; k++) {
      assert.equal(g[k * 4 + 2], Math.fround(k === Math.round(f) ? ALLOMAS.elore * s : 0), 'a Float32Array holds the groups')
      assert.equal(g[k * 4 + 3] >= 0.45 * 0.55 - 1e-6 && g[k * 4 + 3] <= 1, true)
    }
    assert.equal(g[RETEG_CSOPORT.szabaly * 4 + 3], Math.fround(s))
    assert.equal(g[RETEG_CSOPORT.adat * 4 + 3], Math.fround(s))
    assert.deepEqual([...g.subarray(RETEG_CSOPORT.padlo * 4, RETEG_CSOPORT.padlo * 4 + 4)], [0, 0, 0, 1])
  }
  // the screen at its stop is the brightest, and it has stepped forward
  const g = A.csoportok(A.plFokusz(2))
  assert.equal(g[2 * 4 + 3], 1)
  assert.equal(g[1 * 4 + 3] < 1 && g[3 * 4 + 3] < 1, true)
  const s = A.sarkok(2, A.plFokusz(2))
  for (const p of s) assert.equal(Math.abs(p[2] - (A.kepernyok[2].z + ALLOMAS.elore)) < 1e-6, true)
  assert.deepEqual(A.horgony(2, A.plFokusz(2)), [(s[2][0] + s[3][0]) / 2, s[2][1], s[2][2]])
  // the layers stand behind the screen, each further back than the one before
  const r1 = A.retegSarkok(1, A.plFokusz(2))
  const r2 = A.retegSarkok(2, A.plFokusz(2))
  assert.equal(r1[0][2] < s[0][2] && r2[0][2] < r1[0][2], true)
  assert.deepEqual(A.retegSarkok(0, A.plFokusz(2)), s)
  assert.equal(A.retegSarkok(1, 0), null, 'no layer before anything is peeled')
  // with fewer screens the groups of the missing ones are dark
  const ket = munkaAllomasAdat(KEPEK.slice(0, 2)).csoportok(0.5)
  for (let k = 2; k < RETEG_CSOPORT.szabaly; k++) assert.equal(ket[k * 4 + 3], 0)
})

test('Munkák-állomás: the camera is continuous, and at every stop the screen and its peeled layers are on the canvas at 1280 x 800, 768 x 1024 and 390 x 844', () => {
  for (const [sw, sh] of NEZETEK) {
    const asp = sw / sh
    let e = A.poz(0, asp, null)
    for (let i = 1; i <= 400; i++) {
      const p = A.poz(i / 400, asp, null)
      for (let j = 0; j < 3; j++) {
        assert.equal(Math.abs(p.eye[j] - e.eye[j]) < 0.6 * (1 + 1.6 / Math.max(asp, 0.45)), true, `eye ${j} at ${i / 400} for ${sw} x ${sh}`)
        assert.equal(Math.abs(p.tgt[j] - e.tgt[j]) < 0.4, true, `target ${j} at ${i / 400} for ${sw} x ${sh}`)
      }
      assert.equal(p.forma >= 0 && p.forma <= 1, true)
      e = p
    }
    for (let k = 0; k < A.kepernyok.length; k++) {
      const pl = A.plFokusz(k)
      const vp = matrix(pl, sw, sh)
      for (const [nev, sarok] of [
        ['screen', A.sarkok(k, pl)],
        ['rules', A.retegSarkok(1, pl)],
        ['data', A.retegSarkok(2, pl)],
      ]) {
        for (const p of sarok) {
          const q = kepre(vp, p, sw, sh)
          assert.equal(vasznon(q, sw, sh), true, `${nev} of screen ${k} at ${sw} x ${sh}: ${JSON.stringify(q)}`)
        }
      }
    }
  }
  // a wide screen sees the whole row before the walk starts
  const vp = matrix(0, 1280, 800)
  for (let k = 0; k < A.kepernyok.length; k++) for (const p of A.sarkok(k, 0)) assert.equal(vasznon(kepre(vp, p, 1280, 800), 1280, 800), true, `screen ${k} in the overview`)
})

test('Munkák-állomás: a click on a screen finds that screen, and the gap between two screens finds none', () => {
  for (const [sw, sh] of NEZETEK) {
    for (const pl of [0, ...A.kepernyok.map((_, k) => A.plFokusz(k))]) {
      const vp = matrix(pl, sw, sh)
      for (let k = 0; k < A.kepernyok.length; k++) {
        const q = A.sarkok(k, pl).map((p) => kepre(vp, p, sw, sh))
        const x = (q[0].x + q[1].x + q[2].x + q[3].x) / 4
        const y = (q[0].y + q[1].y + q[2].y + q[3].y) / 4
        if (x < 0 || x > sw || y < 0 || y > sh) continue
        assert.equal(munkaTalalat(A, vp, sw, sh, pl, x, y), k, `screen ${k} at ${pl} on ${sw} x ${sh}`)
        if (k + 1 < A.kepernyok.length) {
          const r = A.sarkok(k + 1, pl).map((p) => kepre(vp, p, sw, sh))
          const gx = (Math.max(q[1].x, q[2].x) + Math.min(r[0].x, r[3].x)) / 2
          assert.equal(munkaTalalat(A, vp, sw, sh, pl, gx, y), null, `between ${k} and ${k + 1}`)
        }
      }
    }
  }
  // a screen with a corner behind the camera is never hit
  const hata = mul(persp(ALLOMAS.fov, 1.6, 0.1, 300, 0), nez([0, 2, -30], [0, 2, -60]).m)
  assert.equal(munkaTalalat(A, hata, 1280, 800, 0, 640, 400), null)
})

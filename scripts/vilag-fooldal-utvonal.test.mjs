import assert from 'node:assert/strict'
import test from 'node:test'
import { csakSimaHorgony } from '../src/site/vilag-fooldal/sima-horgony.ts'
import { ERKEZES, MEGALLOK, MEGALLO_P, aktualisMegallo, aktualisMegalloFolyam, horgonyok, megerkezett, munkaHely, munkaPihenoHely, munkaSetan, szeleVarhat, nyitoLathato, nyitoVeg, utvonalHely, utvonalY } from '../src/site/vilag-fooldal/utvonal.ts'
import { ALLOMAS_MUNKAK } from '../src/content/munkak.ts'
import { ATMENET_FEL, ATMENET_KOZEP, FEJEZETEK, MUNKA_PIHENO, fejezetAt, jelenetPl, lathatok, munkaPihen, munkaPl } from '../src/vilag/idovonal.ts'
import { sm } from '../src/vilag/matek.ts'
import { nezetNev } from '../src/vilag/nezet.ts'

const EPS = 1e-12

test('MEGALLO_P: values in MEGALLOK order are strictly increasing and match the route positions', () => {
  const vart = [0, 0.15, 0.39, 0.5336, 0.775, 1]
  const ertekek = MEGALLOK.map((id) => MEGALLO_P[id])
  assert.equal(ertekek.length, vart.length)
  for (let i = 0; i < ertekek.length; i++) {
    assert.ok(Math.abs(ertekek[i] - vart[i]) < 1e-9, `index ${i}: ${ertekek[i]} !== ${vart[i]}`)
    if (i > 0) assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
})

// every stop one viewport tall, one after the other: the last one's anchor is the bottom of the page
const N = MEGALLOK.length
const ALJA = (N - 1) * 800

test('horgonyok: equal stops and strictly increasing anchors on overlap', () => {
  assert.equal(N, 6)
  assert.deepEqual(horgonyok([], 800, ALJA), [])

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, ALJA)
  assert.deepEqual(
    h.map((x) => x.y),
    MEGALLOK.map((_, i) => i * 800),
  )
  const hLablec = horgonyok(meretek, 800, ALJA + 800)
  assert.equal(hLablec[hLablec.length - 1].y, ALJA)
  assert.equal(utvonalHely(ALJA, hLablec), 1)
  assert.equal(utvonalHely(ALJA + 800, hLablec), 1)
  assert.equal(aktualisMegallo(ALJA + 800, hLablec), 'kapcsolat')

  const atfedo = MEGALLOK.map((id, i) => ({ id, teteje: i === 2 ? 800 : i * 800, magassag: 800 }))
  const hAtfedo = horgonyok(atfedo, 800, ALJA)
  for (let i = 1; i < hAtfedo.length; i++) {
    assert.ok(hAtfedo[i].y > hAtfedo[i - 1].y, `anchor ${i} (${hAtfedo[i].y}) <= anchor ${i - 1} (${hAtfedo[i - 1].y})`)
  }
})

test('utvonalHely: anchor values, midpoint interpolation, clamping and identical y', () => {
  assert.equal(utvonalHely(100, []), 0)

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, ALJA)
  for (const pont of h) {
    assert.ok(Math.abs(utvonalHely(pont.y, h) - pont.p) < EPS)
  }
  assert.ok(Math.abs(utvonalHely(400, h) - (h[0].p + h[1].p) / 2) < EPS)
  assert.equal(utvonalHely(-50, h), h[0].p)
  assert.equal(utvonalHely(ALJA + 1200, h), h[h.length - 1].p)

  const azonosY = [
    { id: 'nyitas', y: 100, p: 0 },
    { id: 'bemutatok', y: 100, p: 0.15 },
    { id: 'kapcsolat', y: 200, p: 1 },
  ]
  assert.equal(utvonalHely(100, azonosY), 0.15)
})

test('aktualisMegallo: nearest anchor and earlier stop on a tie', () => {
  assert.equal(aktualisMegallo(0, []), 'nyitas')

  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 }))
  const h = horgonyok(meretek, 800, 4800)
  assert.equal(aktualisMegallo(100, h), 'nyitas')
  assert.equal(aktualisMegallo(700, h), 'bemutatok')
  assert.equal(aktualisMegallo(400, h), 'nyitas')
  assert.equal(aktualisMegallo(1200, h), 'bemutatok')

  const azonosY = [
    { id: 'honlap', y: 1000, p: 0.39 },
    { id: 'kapcsolat', y: 1000, p: 1 },
  ]
  assert.equal(aktualisMegallo(1000, azonosY), 'kapcsolat')
})

test('csakSimaHorgony: plain-only anchors and non-matching fragments', () => {
  for (const h of ['#munkak', '#retegek', '#naplo', '#munkaim', '#projektek', '#kompetenciak', '#demok', '#munka', '#muhely']) {
    assert.equal(csakSimaHorgony(h), true, h)
  }
  for (const h of ['#kapcsolat', '#partnerek', '', '#%E0']) {
    assert.equal(csakSimaHorgony(h), false, h)
  }
  assert.equal(
    csakSimaHorgony('#h-munkak'),
    false,
    '#h-munkak is a child id inside #munkak and returns false in Node because document is undefined',
  )
})

test('horgonyok with a top inset centres short panels in the free area and places tall panels at the inset', () => {
  const nezet = 740
  const fent = 114
  const max = 6000
  const szabadKozep = fent + (nezet - fent) / 2
  const m = [
    { id: 'nyitas', teteje: 114, magassag: 320 },
    { id: 'bemutatok', teteje: 1000, magassag: 300 },
    { id: 'honlap', teteje: 2000, magassag: 700 },
    { id: 'kapcsolat', teteje: 5200, magassag: 280 },
  ]
  const h = horgonyok(m, nezet, max, fent)

  assert.equal(h.length, m.length)
  assert.equal(h[0].y, 0)
  assert.ok(Math.abs(m[1].teteje + m[1].magassag / 2 - h[1].y - szabadKozep) < EPS)
  assert.ok(Math.abs(m[2].teteje - h[2].y - fent) < EPS)
  for (let i = 1; i < h.length; i++) {
    assert.ok(h[i].y > h[i - 1].y)
  }
  const utolso = h[h.length - 1]
  assert.ok(utolso.y < max)
  assert.ok(Math.abs(m[3].teteje + m[3].magassag / 2 - utolso.y - szabadKozep) < EPS)
})

test('stops: the opening, the first scene\'s two chapters, the works wall, Bizalom, Kapcsolat, each at its chapter\'s rest position (the wall at its middle screen)', () => {
  assert.deepEqual([...MEGALLOK], ['nyitas', 'bemutatok', 'honlap', 'bizonyitek', 'bizalom', 'kapcsolat'])
  const nyugalom = (id) => FEJEZETEK.find((f) => f.id === id).nyugalom
  // the Bemutatók stop is the first chapter's ribbon, the Honlap stop (named Eset) the second chapter's mosaic
  assert.equal(MEGALLO_P.bemutatok, nyugalom('gepadat'))
  assert.equal(MEGALLO_P.honlap, nyugalom('honlap'))
  assert.equal(MEGALLO_P.bizalom, nyugalom('bizalom'))
  assert.equal(MEGALLO_P.kapcsolat, nyugalom('kapcsolat'))
  const ertekek = MEGALLOK.map((id) => MEGALLO_P[id])
  for (let i = 1; i < ertekek.length; i++) {
    assert.ok(ertekek[i] > ertekek[i - 1], `not strictly increasing at ${i}`)
  }
  const h = horgonyok(
    MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 })),
    800,
    (MEGALLOK.length - 1) * 800,
  )
  assert.deepEqual(h.map((x) => x.id), [...MEGALLOK])
  assert.deepEqual(h.map((x) => x.y), MEGALLOK.map((_, i) => i * 800))
})

test('Bizonyíték stop: the one stop of the works wall, where the station\'s camera rests at the middle screen, inside the works chapter and its own look, with nothing else drawn', () => {
  const munkak = FEJEZETEK.find((f) => f.id === 'munkak')
  assert.ok(Math.abs(munkaHely(0) - munkak.nyugalom) < EPS, 'the route lane\'s Munkák key goes to the first screen')
  const kozep = Math.floor((ALLOMAS_MUNKAK.length - 1) / 2)
  const p = MEGALLO_P.bizonyitek
  assert.equal(p, munkaHely(kozep))
  assert.ok(Math.abs(jelenetPl('munkak', p) - munkaPl(kozep, ALLOMAS_MUNKAK.length)) < EPS, 'the station\'s own progress')
  assert.equal(fejezetAt(p).id, 'munkak')
  // the first and the last screen of the wall are on both sides of the stop, so the camera walks the whole wall between Eset and Bizalom
  assert.ok(munkaHely(0) < p && p < munkaHely(ALLOMAS_MUNKAK.length - 1))
  // nothing of another scene is drawn at the stop, and the look is the station's Színpad
  const l = lathatok(p)
  assert.equal(l.length, 1)
  assert.equal(l[0].jelenet, 'munkak')
  assert.ok(l[0].gain > 0.999)
  assert.equal(nezetNev(p), 'szinpad')
})

test('horgonyok felulrol: every stop is anchored at its top under the bar, however short it is (the touch layout: a window above a card)', () => {
  const nezet = 800
  const fent = 113
  // short stops (under the free screen) would be centred; from the top they are not
  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: 800 + i * 600, magassag: 600 }))
  const kozepen = horgonyok(meretek, nezet, 9999, fent)
  const felulrol = horgonyok(meretek, nezet, 9999, fent, true)
  for (let i = 1; i < N; i++) {
    assert.equal(felulrol[i].y, meretek[i].teteje - fent, `stop ${i}: top minus the bar`)
    assert.notEqual(kozepen[i].y, felulrol[i].y, `stop ${i}: the centred anchor is another place`)
  }
  assert.equal(felulrol[0].y, 0, 'the opening stays at the top of the page')
  // the last stop is held to the bottom of the page
  const alja = horgonyok(meretek, nezet, 3500, fent, true)
  assert.equal(alja[N - 1].y, 3500)
  for (let i = 1; i < N; i++) assert.ok(alja[i].y > alja[i - 1].y, 'strictly increasing')
  // the camera follows the scroll between the anchors, as in the other layout
  const mid = (felulrol[1].y + felulrol[2].y) / 2
  const p = utvonalHely(mid, felulrol)
  assert.ok(p > MEGALLO_P[MEGALLOK[1]] && p < MEGALLO_P[MEGALLOK[2]], 'between the two stops')
  assert.equal(aktualisMegallo(felulrol[3].y, felulrol), MEGALLOK[3])
})

test('aktualisMegalloFolyam: the stop changes when the card ends above the middle of the screen, not halfway between the anchors', () => {
  const nezet = 800
  const fent = 113
  const elore = nezet / 2 - fent
  // a stop is a window (480 px) and a tall card: the anchors are 1500 px apart
  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: 800 + i * 1500, magassag: 1500 }))
  const h = horgonyok(meretek, nezet, 99999, fent, true)
  for (let i = 1; i < N - 1; i++) {
    const kovetkezo = h[i + 1].y
    assert.equal(aktualisMegalloFolyam(h[i].y, h, elore), MEGALLOK[i], `stop ${i}: at its own anchor`)
    assert.equal(aktualisMegalloFolyam(kovetkezo - elore - 1, h, elore), MEGALLOK[i], `stop ${i}: still current while the next card's window is below the middle of the screen`)
    assert.equal(aktualisMegalloFolyam(kovetkezo - elore, h, elore), MEGALLOK[i + 1], `stop ${i + 1}: current as soon as the card above ends at the middle of the screen`)
    // the nearest-anchor rule names the next stop from the half way point of the 1500 px on (+750), while the card still fills the screen
    assert.equal(aktualisMegallo(h[i].y + 800, h), MEGALLOK[i + 1], 'the nearest-anchor rule had left the stop already')
    assert.equal(aktualisMegalloFolyam(h[i].y + 800, h, elore), MEGALLOK[i], 'a card read to its last screen is still its stop')
    assert.equal(aktualisMegalloFolyam(h[i].y + 1100, h, elore), MEGALLOK[i], 'and so it is with the card ending below the middle')
  }
  assert.equal(aktualisMegalloFolyam(0, h, elore), MEGALLOK[0])
  assert.equal(aktualisMegalloFolyam(1e9, h, elore), MEGALLOK[N - 1])
  assert.equal(aktualisMegalloFolyam(10, [], elore), 'nyitas')
  assert.equal(aktualisMegalloFolyam(h[2].y - 1, h, -50), MEGALLOK[1], 'a negative lead counts as none')
})

test('utvonalY: the inverse of utvonalHely, so a resize keeps the visitor at the same place on the route (the anchors move, the route position stays)', () => {
  assert.equal(utvonalY(0.5, []), 0)
  const kicsi = horgonyok(MEGALLOK.map((id, i) => ({ id, teteje: i * 700, magassag: 700 })), 700, (N - 1) * 700)
  const nagy = horgonyok(MEGALLOK.map((id, i) => ({ id, teteje: i * 1100, magassag: 1100 })), 1100, (N - 1) * 1100)
  // at every stop and between stops: from a scroll offset of the small layout to its route position, and back from the big layout's anchors to the same position
  for (const y of [0, 350, 700, 1234, 2100, 2800, (N - 1) * 700]) {
    const p = utvonalHely(y, kicsi)
    assert.ok(Math.abs(utvonalY(p, kicsi) - y) < 1e-6, `round trip at ${y}`)
    const y2 = utvonalY(p, nagy)
    assert.ok(Math.abs(utvonalHely(y2, nagy) - p) < 1e-9, `the same place on the big layout from ${y}`)
  }
  // a stop's own position lands on that stop's anchor in the other layout
  for (const h of kicsi) assert.equal(utvonalY(h.p, nagy), nagy.find((x) => x.id === h.id).y)
  // outside the route: the first and the last anchor
  assert.equal(utvonalY(-1, nagy), nagy[0].y)
  assert.equal(utvonalY(2, nagy), nagy[N - 1].y)
})


test('nyitoVeg / nyitoLathato: the opening\'s words are gone before the bar and before the next stop is pinned, and come back whole at the top', () => {
  // 1920 x 1080: the bar is 56 px, the words start at 678, the second anchor is 1024 away: the bar comes first (622 - 4 = 618), a quarter of the way earlier
  const meretek = MEGALLOK.map((id, i) => ({ id, teteje: 56 + i * 1024, magassag: 1024 }))
  const h = horgonyok(meretek, 1080, 5 * 1024, 56)
  assert.equal(h[1].y, 1024)
  const nagy = nyitoVeg(678, 56, h)
  assert.equal(nagy, 0.75 * Math.min(678 - 56 - 4, 512))
  // 1280 x 720: the words start at 338, so the bar's edge (278) comes before the half way to the second anchor (332)
  const kicsi = horgonyok(MEGALLOK.map((id, i) => ({ id, teteje: 56 + i * 664, magassag: 664 })), 720, 5 * 664, 56)
  assert.equal(nyitoVeg(338, 56, kicsi), 0.75 * (338 - 56 - 4))
  // a window with no room at all (the words already under the bar) still gets a fade of 48 px; one anchor only: the bar's edge decides
  assert.equal(nyitoVeg(40, 56, kicsi), 48)
  assert.equal(nyitoVeg(500, 56, [h[0]]), 0.75 * (500 - 56 - 4))
  // the fade: whole at the top and for the first 8 % of the way, a straight line to nothing at the end, nothing after it; no end known: whole
  assert.equal(nyitoLathato(0, nagy), 1)
  assert.equal(nyitoLathato(0.08 * nagy, nagy), 1)
  assert.ok(Math.abs(nyitoLathato(0.54 * nagy, nagy) - 0.5) < 1e-9)
  assert.equal(nyitoLathato(nagy, nagy), 0)
  assert.equal(nyitoLathato(nagy * 3, nagy), 0)
  assert.equal(nyitoLathato(-50, nagy), 1)
  assert.equal(nyitoLathato(100, 0), 1)
  // gone strictly before the stop changes (aktualisMegallo names the second stop from half way to its anchor on)
  assert.ok(nagy <= h[1].y / 2 && kicsi && nyitoVeg(338, 56, kicsi) <= kicsi[1].y / 2)
})

test('megerkezett: a stop\'s markers wait for the camera, not for the stop change half way, and go again once it leaves', () => {
  // 1280 x 800: every stop one screen tall, the anchors 800 px apart
  const h = horgonyok(MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 })), 800, (N - 1) * 800)
  const P = (id) => MEGALLO_P[id]
  for (const [id, elozo, kov] of [
    ['bizonyitek', 'honlap', 'bizalom'],
    ['bizalom', 'bizonyitek', 'kapcsolat'],
  ]) {
    const fel = (P(id) + P(elozo)) / 2
    // half way (where aktualisMegallo already names the stop): the camera is not there yet, from either side
    assert.equal(aktualisMegallo(utvonalY(fel + 1e-6, h), h), id)
    assert.equal(megerkezett(id, fel + 1e-6, h), false, `${id}: not at the half way`)
    assert.equal(megerkezett(id, (P(id) + P(kov)) / 2 - 1e-6, h), false, `${id}: not at the half way on the far side`)
    // at the stop, and within ERKEZES.be of the way to either neighbour
    assert.equal(megerkezett(id, P(id), h), true)
    assert.equal(megerkezett(id, P(id) - ERKEZES.be * (P(id) - P(elozo)), h), true)
    assert.equal(megerkezett(id, P(id) + ERKEZES.be * (P(kov) - P(id)), h), true)
    // just past `be` it is not there for a camera that comes; one that was there stays until `ki`, and not past it
    const ki = P(id) - ((ERKEZES.be + ERKEZES.ki) / 2) * (P(id) - P(elozo))
    assert.equal(megerkezett(id, ki, h), false)
    assert.equal(megerkezett(id, ki, h, true), true)
    assert.equal(megerkezett(id, P(id) + (ERKEZES.ki + 0.01) * (P(kov) - P(id)), h, true), false)
    // the share is of the way on each side: Bizonyíték's previous stop is nearer than its next one
    if (id === 'bizonyitek') assert.equal(megerkezett(id, P(id) + 0.9 * ERKEZES.be * (P(id) - P(elozo)) * ((P(kov) - P(id)) / (P(id) - P(elozo))), h), true)
  }
  assert.ok(ERKEZES.be < ERKEZES.ki && ERKEZES.ki < 0.5, 'the markers go before the next stop is named')
  // a stop that is not among the anchors, a missing place, the last stop at the end of the route
  assert.equal(megerkezett('bizalom', P('bizalom'), []), false)
  assert.equal(megerkezett('bizalom', Number.NaN, h), false)
  assert.equal(megerkezett('kapcsolat', 1, h), true)
})

test('munkaPihen: the works walk rests exactly where the station\'s focus is flat (munkaallomas.ts `fokusz`), and nowhere else', () => {
  const S = ALLOMAS_MUNKAK.length
  // the station's focus, written as the world writes it: the steps between two screens eased over their middle
  const fokusz = (pl) => {
    const u = (S - 1) * Math.min(1, Math.max(0, (pl - munkaPl(0, S)) / (munkaPl(S - 1, S) - munkaPl(0, S))))
    const k0 = Math.min(Math.floor(u), S - 2)
    return k0 + sm(MUNKA_PIHENO, 1 - MUNKA_PIHENO, u - k0)
  }
  for (let i = 0; i <= 4000; i++) {
    const pl = munkaPl(0, S) + ((munkaPl(S - 1, S) - munkaPl(0, S)) * i) / 4000
    const k = munkaPihen(pl, S)
    const f = fokusz(pl)
    if (k !== null) assert.equal(f, k, `pl ${pl}: a rest at screen ${k}, the focus is ${f}`)
    // between two rests the focus is on its way: not a whole screen, or (at a rest's very edge) leaving it within a hair
    else assert.ok(f !== Math.round(f) || fokusz(pl + 1e-6) !== f || fokusz(pl - 1e-6) !== f, `pl ${pl}: no rest, but the focus stands at screen ${f}`)
  }
  // still flying in before the first screen: no rest
  assert.equal(munkaPihen(munkaPl(0, S) - 1e-6, S), null)
  assert.equal(munkaPihen(Number.NaN, S), null)
})

test('munkaPihenoHely and munkaSetan: every screen of the works walk is a rest with markers; flying in, between screens and the hand-over to Menetrend are not', () => {
  const S = ALLOMAS_MUNKAK.length
  const negyed = (munkaHely(1) - munkaHely(0)) * MUNKA_PIHENO
  const kifele = ATMENET_KOZEP[1] - ATMENET_FEL
  for (let k = 0; k < S; k++) {
    assert.equal(munkaPihenoHely(munkaHely(k)), k)
    assert.equal(munkaSetan(munkaHely(k)), true, `screen ${k} is on the walk`)
    // the whole rest on the side away from the walk's ends (the last screen's rest ends where the hand-over begins)
    if (k < S - 1) assert.equal(munkaPihenoHely(munkaHely(k) + negyed * 0.99), k)
    if (k > 0) assert.equal(munkaPihenoHely(munkaHely(k) - negyed * 0.99), k)
    // half way to the next screen the camera is on its way
    if (k < S - 1) assert.equal(munkaPihenoHely((munkaHely(k) + munkaHely(k + 1)) / 2), null)
  }
  // the walk begins at the first screen's rest: just before it (and at the page's stop change, half way from Eset) the camera still flies in
  const fel = (MEGALLO_P.honlap + MEGALLO_P.bizonyitek) / 2
  assert.ok(fel < munkaHely(0), 'the page names Bizonyíték before the walk begins')
  assert.equal(munkaSetan(fel), false)
  assert.equal(munkaPihenoHely(munkaHely(0) - 1e-4), null)
  assert.equal(munkaSetan(munkaHely(0) - 1e-4), false)
  assert.equal(munkaSetan(munkaHely(0) - 1e-4, true), true, 'a camera that was on the walk keeps it a hair past its end')
  // the hand-over into Menetrend: no rest, off the walk; it begins after the last screen
  assert.ok(munkaHely(S - 1) < kifele)
  assert.equal(munkaPihenoHely(kifele), null)
  assert.equal(munkaSetan(kifele), false)
  assert.equal(munkaSetan(kifele - 1e-6), true)
  // Bizonyíték's own stop is on the walk, and the walk ends before the page names Menetrend
  assert.equal(munkaSetan(MEGALLO_P.bizonyitek), true)
  assert.ok(kifele < (MEGALLO_P.bizonyitek + MEGALLO_P.bizalom) / 2)
  assert.equal(munkaSetan(Number.NaN), false)
  assert.equal(munkaPihenoHely(Number.NaN), null)
})

test('szeleVarhat: edge markers only near the stop by the arrival share, never at the rest of another works screen', () => {
  const h = horgonyok(MEGALLOK.map((id, i) => ({ id, teteje: i * 800, magassag: 800 })), 800, (N - 1) * 800)
  const P = (id) => MEGALLO_P[id]
  assert.equal(szeleVarhat('bizonyitek', P('bizonyitek'), h), true)
  assert.equal(szeleVarhat('bizalom', P('bizalom'), h), true)
  // the second screen's rest, near its end (CI 2026-12-10: camera 0.5045 was inside the leaving share)
  const masodik = munkaHely(1) + 0.24 * (munkaHely(2) - munkaHely(1))
  assert.equal(munkaPihenoHely(masodik), 1)
  assert.equal(szeleVarhat('bizonyitek', masodik, h), false)
  assert.equal(szeleVarhat('bizonyitek', 0.5045, h), false)
  // the fourth screen's rest (past the stop): none either
  assert.equal(szeleVarhat('bizonyitek', munkaHely(3), h), false)
  // past the arrival share: none, though the leaving one would still hold
  const ki = P('bizonyitek') - ((ERKEZES.be + ERKEZES.ki) / 2) * (P('bizonyitek') - P('honlap'))
  assert.equal(szeleVarhat('bizonyitek', ki, h), false)
})

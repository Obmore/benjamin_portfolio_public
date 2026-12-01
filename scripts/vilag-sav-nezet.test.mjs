// Pure view-state tests of the world home page's unified control bar (src/site/vilag-sav/nezet.ts).
import assert from 'node:assert/strict'
import path from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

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
const { savNezet } = await server.ssrLoadModule('/src/site/vilag-sav/nezet.ts')

const MEGALLOK = [
  { id: 'a', cim: 'A' },
  { id: 'b', cim: 'B' },
  { id: 'c', cim: 'C' },
]

test('savNezet: aktualis stop, progress and fallback', () => {
  const b = savNezet({ megallok: MEGALLOK, aktualis: 'b', szunetel: false, hangBe: false, sotet: null })
  assert.equal(b.aktualisIndex, 1)
  assert.equal(b.haladas, 0.5)
  assert.deepEqual(b.fejezetek.map((f) => f.aktualis), [false, true, false])

  const c = savNezet({ megallok: MEGALLOK, aktualis: 'c', szunetel: false, hangBe: false, sotet: null })
  assert.equal(c.aktualisIndex, 2)
  assert.equal(c.haladas, 1)
  assert.deepEqual(c.fejezetek.map((f) => f.aktualis), [false, false, true])

  const ismeretlen = savNezet({ megallok: MEGALLOK, aktualis: 'x', szunetel: false, hangBe: false, sotet: null })
  assert.equal(ismeretlen.aktualisIndex, 0)
  assert.equal(ismeretlen.haladas, 0)
  assert.deepEqual(ismeretlen.fejezetek.map((f) => f.aktualis), [true, false, false])
})

test('savNezet: empty and single-stop lists', () => {
  const ures = savNezet({ megallok: [], aktualis: 'a', szunetel: false, hangBe: false, sotet: null })
  assert.equal(ures.aktualisIndex, -1)
  assert.equal(ures.haladas, 0)
  assert.deepEqual(ures.fejezetek, [])

  const egy = savNezet({ megallok: [{ id: 'a', cim: 'A' }], aktualis: 'a', szunetel: false, hangBe: false, sotet: null })
  assert.equal(egy.aktualisIndex, 0)
  assert.equal(egy.haladas, 0)
  assert.deepEqual(egy.fejezetek, [{ id: 'a', cim: 'A', aktualis: true }])
})

test('savNezet: motion, sound and theme switch views', () => {
  const szunetelt = savNezet({ megallok: MEGALLOK, aktualis: 'a', szunetel: true, hangBe: true, sotet: null })
  assert.equal(szunetelt.mozgas.be, false)
  assert.equal(szunetelt.mozgas.szo, 'ki')
  assert.equal(szunetelt.hang.be, true)
  assert.equal(szunetelt.hang.szo, 'be')
  assert.equal(szunetelt.tema, null)

  const sotet = savNezet({ megallok: MEGALLOK, aktualis: 'a', szunetel: false, hangBe: false, sotet: true })
  assert.equal(sotet.mozgas.be, true)
  assert.equal(sotet.mozgas.szo, 'be')
  assert.equal(sotet.hang.be, false)
  assert.equal(sotet.hang.szo, 'ki')
  assert.deepEqual(sotet.tema, { be: true, szo: 'be' })
})

test('savNezet: stops that share a chapter are one key, the first of them, and any of them makes it current', () => {
  const megallok = [
    { id: 'honlap', cim: 'Honlap' },
    { id: 'munka-a', cim: 'Munkák', fejezet: 'munkak' },
    { id: 'munka-b', cim: 'Munkák', fejezet: 'munkak' },
    { id: 'munka-c', cim: 'Munkák', fejezet: 'munkak' },
    { id: 'evek', cim: 'Évek' },
  ]
  const alap = { megallok, szunetel: false, hangBe: false, sotet: null }
  const elso = savNezet({ ...alap, aktualis: 'munka-a' })
  assert.deepEqual(elso.fejezetek.map((f) => f.id), ['honlap', 'munka-a', 'evek'], 'the key goes to the chapter\'s first stop')
  assert.equal(elso.aktualisIndex, 1)
  assert.equal(elso.haladas, 0.5)
  for (const id of ['munka-b', 'munka-c']) {
    const v = savNezet({ ...alap, aktualis: id })
    assert.equal(v.aktualisIndex, 1, id)
    assert.deepEqual(v.fejezetek.map((f) => f.aktualis), [false, true, false], id)
  }
  assert.equal(savNezet({ ...alap, aktualis: 'evek' }).haladas, 1)
})

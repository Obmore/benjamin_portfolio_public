// Checks the build without the Pályázat chapter: every module that reads PALYAZAT_BE is loaded through Vite
// with __VILAG_PALYAZAT__ defined as false, the way ELES_BUILD=1 without VILAG_PALYAZAT compiles them.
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
  cacheDir: path.join(root, 'node_modules/.vite-palyazat-ki'),
  define: { __VILAG_PALYAZAT__: 'false' },
  resolve: { alias: { '@': path.resolve(root, 'src') } },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})
after(async () => { await server.close() })

const { PALYAZAT_BE } = await server.ssrLoadModule('/src/content/kapcsolok.ts')
const panelek = await server.ssrLoadModule('/src/content/panelek.ts')
const utvonal = await server.ssrLoadModule('/src/site/vilag-fooldal/utvonal.ts')
const { FEJEZETEK, ELSO_SZAKASZ } = await server.ssrLoadModule('/src/vilag/idovonal.ts')
const { KULCSKOCKAK, kulcskockaLista } = await server.ssrLoadModule('/src/vilag/nezet.ts')
const { PALYAZAT, PALYAZAT_VALLALAS_SZUK } = await server.ssrLoadModule('/src/content/palyazat.ts')
const { VilagMegallok } = await server.ssrLoadModule('/src/site/fooldal/VilagMegallok.tsx')
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')

test('the define reaches the switch: PALYAZAT_BE is strictly false', () => {
  assert.strictEqual(PALYAZAT_BE, false)
})

test('stops omit palyazat in panelek.ts and utvonal.ts', () => {
  const elvart = ['nyitas', 'gepadat', 'honlap', ...utvonal.MUNKA_MEGALLOK, 'evek', 'partnerek', 'kapcsolat']
  assert.equal(utvonal.MUNKA_MEGALLOK.length, 5)
  assert.deepEqual(panelek.MEGALLOK, elvart)
  assert.deepEqual(utvonal.MEGALLOK, elvart)
})

test('chapters omit palyazat in idovonal.ts', () => {
  assert.deepEqual(
    FEJEZETEK.map((f) => f.id),
    ['gepadat', 'honlap', 'munkak', 'evek', 'kapcsolat'],
  )
})

test('Partnerek stop position matches partnerekHely(false) at 0.72', () => {
  assert.strictEqual(utvonal.MEGALLO_P.partnerek, utvonal.partnerekHely(false))
  assert.ok(Math.abs(utvonal.MEGALLO_P.partnerek - 0.72) < 1e-12)
})

test('camera look keyframes match kulcskockaLista(false)', () => {
  assert.deepEqual(KULCSKOCKAK, kulcskockaLista(false))
  assert.deepEqual(KULCSKOCKAK, [
    { p: 0, nezet: 'muszer' },
    { p: 0.22 * ELSO_SZAKASZ, nezet: 'aramlas' },
    { p: 0.5 * ELSO_SZAKASZ, nezet: 'aramlas' },
    { p: 0.85 * ELSO_SZAKASZ, nezet: 'szinpad' },
    { p: ELSO_SZAKASZ, nezet: 'szinpad' },
    { p: 0.62, nezet: 'szinpad' },
    { p: 0.67, nezet: 'muszer' },
    { p: 0.74, nezet: 'muszer' },
    { p: 0.78, nezet: 'aramlas' },
    { p: 1, nezet: 'aramlas' },
  ])
})

test('rendered VilagMegallok omits palyazat panel and all chapter strings', () => {
  const html = renderToStaticMarkup(createElement(VilagMegallok))
  const megallok = [...html.matchAll(/data-vilag-megallo="([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(megallok, ['gepadat', 'honlap', ...utvonal.MUNKA_MEGALLOK, 'evek'])
  assert.ok(!html.includes('data-vilag-megallo="palyazat"'))
  assert.ok(!html.includes('id="vilag-palyazat"'))
  const tiltott = [
    PALYAZAT.vallalas,
    PALYAZAT.ikerCim,
    PALYAZAT.hatar,
    PALYAZAT.level.nev,
    ...PALYAZAT.lapok.map((l) => l.mondat),
    PALYAZAT_VALLALAS_SZUK,
  ]
  for (const s of tiltott) {
    assert.ok(!html.includes(s), `unexpected Pályázat string in HTML: "${s}"`)
  }
})

test('PANEL_UJ_SZOVEGEK omits all Pályázat strings when PALYAZAT_BE is false', () => {
  const palyazatSzovegek = [
    PALYAZAT.cim,
    PALYAZAT.vallalas,
    PALYAZAT.ikerCim,
    PALYAZAT.hatar,
    PALYAZAT.level.nev,
    ...PALYAZAT.lapok.flatMap((l) => [l.cim, l.mondat]),
  ]
  for (const s of palyazatSzovegek) {
    assert.ok(!panelek.PANEL_UJ_SZOVEGEK.includes(s), `unexpected Pályázat string in PANEL_UJ_SZOVEGEK: "${s}"`)
  }
})

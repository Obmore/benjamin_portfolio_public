// Stage 3, the information panels of the world home page (docs/vilag-panelek.md §8 test 11): the panels' facts come from the data, and every unapproved (Ú) string they render is listed.
// The panels' data lives in src/content/panelek.ts; the components only render it, so checking the data here checks what the page can show. The e2e spec checks the rendered page.
import assert from 'node:assert/strict'
import path from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { FEJEZETEK } from '../src/vilag/idovonal.ts'

// the content files import through Vite's resolution (extensionless imports), so they and the panel components are loaded the way the site's own render path loads them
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
const { KALAND } = await server.ssrLoadModule('/src/content/kaland.ts')
const { MEGALLOK, MUNKA_MEGALLOK, PANEL_JOVAHAGYOTT, PANEL_UJ_SZOVEGEK } = await server.ssrLoadModule('/src/content/panelek.ts')
const { KARTYA_SORREND, KARTYA_SZOVEG } = await server.ssrLoadModule('/src/content/bemutatok.ts')
const { VilagMegallok } = await server.ssrLoadModule('/src/site/fooldal/VilagMegallok.tsx')
const { EpitesContext } = await server.ssrLoadModule('/src/site/util.tsx')
const UTVONAL = await server.ssrLoadModule('/src/site/vilag-fooldal/utvonal.ts')
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')

/** The text runs of a rendered panel: every text node and every aria-label, entities decoded. */
function szovegek(html) {
  const dek = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
  const ki = [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => dek(m[1]))
  for (const m of html.replace(/<[^>]+>/g, '\u0000').split('\u0000')) if (m.trim()) ki.push(dek(m))
  return ki
}
/** The world panels as the build renders them: with every demo of the build (preview: all four cards). */
const epites = { eles: false, demok: [...KARTYA_SORREND], ev: 2026 }
const RENDER = [renderToStaticMarkup(createElement(EpitesContext.Provider, { value: epites }, createElement(VilagMegallok)))]

const MUNKA = ['munka-kezikonyv', 'munka-lapszabaszat', 'munka-adatgyujto', 'munka-rollin', 'munka-lelek-es-nyelv']

test('panels: the stops are the six of the route (the works chapter one stop per work), and the same list the scroll-to-route mapping uses', () => {
  assert.deepEqual(MEGALLOK, ['nyitas', 'bemutatok', 'honlap', ...MUNKA, 'kapcsolat'])
  assert.deepEqual([...MUNKA_MEGALLOK], MUNKA)
  assert.deepEqual([...MEGALLOK], [...UTVONAL.MEGALLOK], 'the same stops as the scroll-to-route mapping')
  assert.ok(!MEGALLOK.some((m) => ['gepadat', 'evek', 'palyazat', 'partnerek'].includes(m)), 'Gépadat, Évek, Pályázat and Partnerek are not stops any more')
  const fejezetek = FEJEZETEK.map((f) => f.id)
  // a works stop stands for the works chapter; the first stop that belongs to a chapter is where its route key goes (the Bemutatók stop sits on the first chapter's ribbon)
  const fejezetSor = [...new Set(MEGALLOK.map((m) => (m.startsWith('munka-') ? 'munkak' : m === 'bemutatok' ? 'gepadat' : m)))]
  assert.deepEqual(fejezetSor.filter((m) => fejezetek.includes(m)), fejezetek, 'every world chapter has a stop, in the route order')
})

test('panels: the works stops are the home page\'s own works, each with its own words and link, one rail key between them', () => {
  const html = RENDER[0]
  const megallok = [...html.matchAll(/data-vilag-megallo="(munka-[^"]+)"[^>]*data-vilag-fejezet="munkak"/g)].map((m) => m[1])
  assert.deepEqual(megallok, MUNKA)
  for (const id of MUNKA) {
    const t = KALAND.munkak.tetelek.find((x) => `munka-${x.id}` === id)
    assert.ok(t, `${id} is a work of the home page`)
    const blokk = html.slice(html.indexOf(`data-vilag-megallo="${id}"`))
    const vege = blokk.indexOf('</article>')
    const sajat = blokk.slice(0, vege)
    assert.ok(sajat.includes('vf-cimke'), `${id}: its box is the label the label layer pins`)
    for (const s of [t.cim, t.mondat, t.link.felirat]) assert.ok(szovegek(sajat).includes(s), `${id}: ${s}`)
    assert.ok(sajat.includes(`href="${t.link.href}"`), `${id}: its own link`)
  }
})

test('panels: the Bemutatók stop shows one card per demo of the build, each with its own mail button and demo link', () => {
  const html = RENDER[0]
  const blokk = html.slice(html.indexOf('data-vilag-megallo="bemutatok"'), html.indexOf('data-vilag-megallo="honlap"'))
  assert.ok(blokk.includes('vf-cimke') && blokk.includes('data-cimke-szeles'), 'the box is the label the layer pins, in the wide column')
  const kartyak = [...blokk.matchAll(/id="vilag-bemutato-([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(kartyak, [...KARTYA_SORREND], 'the cards of the build, in the cards\' order')
  assert.equal([...blokk.matchAll(/data-esemeny="email"/g)].length, KARTYA_SORREND.length, 'one mail button per card')
  assert.ok(szovegek(blokk).includes(KARTYA_SZOVEG.cim))
  // a build without a demo does not show its card
  const kevesebb = renderToStaticMarkup(createElement(EpitesContext.Provider, { value: { ...epites, demok: KARTYA_SORREND.slice(0, 2) } }, createElement(VilagMegallok)))
  assert.equal([...kevesebb.matchAll(/id="vilag-bemutato-/g)].length, 2)
})

test('panels: the dimension labels are said once, by the Honlap panel', () => {
  const { szeles, magas } = KALAND.gepadat.feliratok
  assert.ok(KALAND.honlap.meretek.includes(szeles) && KALAND.honlap.meretek.includes(magas))
})

test('panels: the simulated-data notice of the Bemutatók ribbon is the approved one, and is not a string of the Ú list', () => {
  assert.ok(PANEL_JOVAHAGYOTT.includes(KALAND.gepadat.szimulalt))
  assert.ok(!PANEL_UJ_SZOVEGEK.includes(KALAND.gepadat.szimulalt))
})

test('panels: every Ú string a panel renders is on the approval list, and no string is on both lists', () => {
  const uj = new Set(PANEL_UJ_SZOVEGEK)
  for (const s of PANEL_JOVAHAGYOTT) assert.ok(!uj.has(s), `approved and unapproved at once: ${s}`)
  // the Ú fields of the world chapters that a panel shows (docs/vilag-panelek.md §4 "Status"): each must be on the list
  const k = KALAND
  for (const s of [KARTYA_SZOVEG.megallo, k.gepadat.mondat, k.honlap.minta, k.honlap.meretek, k.jatek.honlap.gomb, k.jatek.honlap.kep, k.jatek.honlap.sablon]) {
    assert.ok(uj.has(s), `missing from PANEL_UJ_SZOVEGEK: ${s}`)
  }
})

test('panels: no placeholder reaches a panel (the ELES_BUILD=1 preview deploy would stop)', () => {
  for (const s of [...PANEL_UJ_SZOVEGEK, ...PANEL_JOVAHAGYOTT]) assert.ok(typeof s === 'string' && !s.includes('[KÉRDÉS'), s)
})

test('panels: every text a world panel renders is an approved or a listed Ú string (no new wording, no unlisted proposal)', () => {
  const ismert = [...PANEL_UJ_SZOVEGEK, ...PANEL_JOVAHAGYOTT]
  for (const html of RENDER) {
    for (const t of szovegek(html)) {
      if (t === ' ') continue // the joiner between two sentences
      const tiszta = t.replace(/^: /, '') // the screen-reader suffix of a link (": the demo's name")
      assert.ok(ismert.some((s) => s === tiszta || s === tiszta.trim()), `a panel renders a string that is on neither list: ${JSON.stringify(t)}`)
    }
  }
})

test('panels: every number a world panel renders is in the data it came from', () => {
  const adat = [...PANEL_UJ_SZOVEGEK, ...PANEL_JOVAHAGYOTT].join(' ')
  for (const html of RENDER) {
    for (const t of szovegek(html)) for (const n of t.match(/\d+(?:[,:]\d+)?/g) ?? []) assert.ok(adat.includes(n), n)
  }
})

test('the head script\'s quick gate is the world\'s own gate (same software-renderer list, same plain-only fragments)', async () => {
  const { readFile } = await import('node:fs/promises')
  const { SZOFTVERES } = await import('../src/vilag/kapu.ts')
  const { SIMA_HORGONYOK } = await import('../src/site/vilag-fooldal/sima-horgony.ts')
  const fej = await readFile(path.join(root, 'index.html'), 'utf8')
  assert.ok(fej.includes(`/${SZOFTVERES.source}/i.test(`), 'the head script tests the renderer with SZOFTVERES of src/vilag/kapu.ts')
  assert.ok(fej.includes(`'|${[...SIMA_HORGONYOK].join('|')}|'`), 'the head script knows the plain-only fragments of sima-horgony.ts')
  for (const s of ['prefers-reduced-motion: no-preference', '(hover: hover) and (pointer: fine)', "getItem('vilag-nezet') !== 'sima'", 'failIfMajorPerformanceCaveat: !soft', 'saveData', 'prefers-reduced-data: reduce', 'n.webdriver !== true || w.__vilagProba !== undefined']) assert.ok(fej.includes(s), s)
})

// Stage 3, the information panels of the world home page (docs/vilag-panelek.md §8 test 11): the panels' facts come from the data, and every unapproved (Ú) string they render is listed.
// The panels' data lives in src/content/panelek.ts; the components only render it, so checking the data here checks what the page can show. The e2e spec checks the rendered page.
import assert from 'node:assert/strict'
import path from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { GEPADAT_MAX, GEPADAT_MIN, MINTAK, gepadatIdo } from '../src/content/mintak.ts'
import { IDOVONAL, evSzoveg } from '../src/content/tapasztalat.ts'
import { FEJEZETEK } from '../src/vilag/idovonal.ts'
import { palya } from '../src/vilag/palya.ts'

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
const { KALAND: KALAND_ALAP } = await server.ssrLoadModule('/src/content/kaland.ts')
const { PALYAZAT } = await server.ssrLoadModule('/src/content/palyazat.ts')
// the Pályázat chapter left KALAND for src/content/palyazat.ts, the build switch; the tests below read it as KALAND.palyazat as before
const KALAND = { ...KALAND_ALAP, palyazat: PALYAZAT }
const { GEPADAT_INDEXEK, GEPADAT_SOROK, MEGALLOK, megallokLista, PANEL_JOVAHAGYOTT, PANEL_UJ_SZOVEGEK } = await server.ssrLoadModule('/src/content/panelek.ts')
const { VilagMegallok } = await server.ssrLoadModule('/src/site/fooldal/VilagMegallok.tsx')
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
const RENDER = [renderToStaticMarkup(createElement(VilagMegallok))]

const G = MINTAK.gepadat
const szam = (x) => x.toFixed(1).replace('.', ',').replace('-', '\u{2212}')

const MUNKA = ['munka-kezikonyv', 'munka-lapszabaszat', 'munka-adatgyujto', 'munka-rollin', 'munka-lelek-es-nyelv']

test('panels: the stops are the route chapters in order (the works chapter one stop per work), plus the opening and Partnerek', () => {
  assert.deepEqual(MEGALLOK, ['nyitas', 'gepadat', 'honlap', ...MUNKA, 'evek', 'palyazat', 'partnerek', 'kapcsolat'])
  assert.deepEqual([...MEGALLOK], [...UTVONAL.MEGALLOK], 'the same stops as the scroll-to-route mapping')
  const fejezetek = FEJEZETEK.map((f) => f.id)
  // a works stop stands for the works chapter; the chapter's first stop is where its route key goes
  const fejezetSor = [...new Set(MEGALLOK.map((m) => (m.startsWith('munka-') ? 'munkak' : m)))]
  assert.deepEqual(fejezetSor.filter((m) => fejezetek.includes(m)), fejezetek, 'every world chapter has a stop, in the route order')
})

test('panels: a build without the Pályázat chapter has the eleven other stops, in the same order', () => {
  assert.deepEqual([...megallokLista(true)], ['nyitas', 'gepadat', 'honlap', ...MUNKA, 'evek', 'palyazat', 'partnerek', 'kapcsolat'])
  assert.deepEqual([...megallokLista(false)], ['nyitas', 'gepadat', 'honlap', ...MUNKA, 'evek', 'partnerek', 'kapcsolat'])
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

test('panels: the Gépadat list uses the route\'s own hour marks and extremes (one rule, not two)', () => {
  const P = palya(G.ertekek, MINTAK.honlap.racs.oszlop, MINTAK.honlap.racs.sor, G.kezdetPerc)
  assert.deepEqual([...GEPADAT_INDEXEK.ora], [...P.oraIdx])
  assert.equal(GEPADAT_INDEXEK.max, P.iMax)
  assert.equal(GEPADAT_INDEXEK.min, P.iMin)
})

test('panels: every number in the Gépadat list is a sample of the run at its own clock time', () => {
  const ertekek = new Set(G.ertekek.map(szam))
  const orak = new Set([...G.ertekek.map((_, i) => gepadatIdo(i)), gepadatIdo(G.muszakValtas.perc - G.kezdetPerc)])
  for (const sor of GEPADAT_SOROK) {
    for (const ido of sor.match(/\d{1,2}:\d{2}/g) ?? []) assert.ok(orak.has(ido), `${ido} is a clock time of the run (${sor})`)
    for (const v of sor.match(/\u{2212}?\d+,\d/gu) ?? []) assert.ok(ertekek.has(v), `${v} is a reading of the run (${sor})`)
  }
  assert.ok(GEPADAT_SOROK.some((s) => s.includes(szam(GEPADAT_MAX))), 'the maximum is listed')
  assert.ok(GEPADAT_SOROK.some((s) => s.includes(szam(GEPADAT_MIN))), 'the minimum is listed')
  assert.ok(KALAND.gepadat.ikerOsszegzes.includes(szam(GEPADAT_MIN)) && KALAND.gepadat.ikerOsszegzes.includes(szam(GEPADAT_MAX)), 'the range sentence states the true range')
})

test('panels: the dimension labels are said once, by the Honlap panel', () => {
  const { szeles, magas } = KALAND.gepadat.feliratok
  assert.ok(KALAND.honlap.meretek.includes(szeles) && KALAND.honlap.meretek.includes(magas))
  assert.ok(!GEPADAT_SOROK.includes(szeles) && !GEPADAT_SOROK.includes(magas))
})

test('panels: the simulated-data notice is inside the range sentence, and is not a panel string of its own', () => {
  assert.ok(KALAND.gepadat.ikerOsszegzes.endsWith(KALAND.gepadat.szimulalt))
  const minden = [...PANEL_UJ_SZOVEGEK, ...PANEL_JOVAHAGYOTT]
  assert.ok(!minden.includes(KALAND.gepadat.szimulalt))
})

test('panels: the years table is the page\'s own data, row for row (no typed year)', () => {
  assert.deepEqual(KALAND.evek.sorok.map((s) => s.ev), IDOVONAL.map(evSzoveg))
})

test('panels: every Ú string a panel renders is on the approval list, and no string is on both lists', () => {
  const uj = new Set(PANEL_UJ_SZOVEGEK)
  for (const s of PANEL_JOVAHAGYOTT) assert.ok(!uj.has(s), `approved and unapproved at once: ${s}`)
  // the Ú fields of the world chapters that a panel shows (docs/vilag-panelek.md §4 "Status"): each must be on the list
  const k = KALAND
  for (const s of [k.gepadat.mondat, k.gepadat.ikerOsszegzes, k.gepadat.ikerCim, k.honlap.minta, k.honlap.meretek, k.evek.mondat, k.palyazat.cim, k.palyazat.vallalas, k.palyazat.hatar, k.palyazat.ikerCim, k.palyazat.level.nev, ...k.palyazat.lapok.flatMap((l) => [l.cim, l.mondat]), ...GEPADAT_SOROK]) {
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
      if (t === ': ' || t === ' ') continue // the joiners between a sheet's title and its sentence, between two sentences
      assert.ok(ismert.some((s) => s === t || s === t.trim()), `a panel renders a string that is on neither list: ${JSON.stringify(t)}`)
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

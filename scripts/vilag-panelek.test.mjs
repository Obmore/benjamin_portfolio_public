// Stage 3, the information panels of the world home page: the panels' facts come from the data, and every unapproved (Ú) string they render is listed.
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
const { MEGALLOK, PANEL_JOVAHAGYOTT, PANEL_UJ_SZOVEGEK } = await server.ssrLoadModule('/src/content/panelek.ts')
const { BIZALOM, BIZONYITEK, ESET, PORTRE } = await server.ssrLoadModule('/src/content/hat-megallo.ts')
const { levelCim } = await server.ssrLoadModule('/src/content/alapadatok.ts')
const { KARTYA_SORREND, KARTYA_SZOVEG } = await server.ssrLoadModule('/src/content/bemutatok.ts')
const { JEL } = await server.ssrLoadModule('/src/content/fooldal.ts')
const { VilagMegallok } = await server.ssrLoadModule('/src/site/fooldal/VilagMegallok.tsx')
const { EpitesContext } = await server.ssrLoadModule('/src/site/util.tsx')
const UTVONAL = await server.ssrLoadModule('/src/site/vilag-fooldal/utvonal.ts')
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')

/** The text runs of a rendered panel: every text node and every aria-label, entities decoded. */
function szovegek(html) {
  const dek = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
  const ki = [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => dek(m[1]))
  // an amount stands in a span of its own for the drum roll (src/site/elemek/porgo.ts, `data-porog`): that span is a motion hook, not a break in the words, so the amount and its suffix read as one string
  const szoveg = html.replace(/<span data-porog="">([^<]*)<\/span>/g, '$1')
  for (const m of szoveg.replace(/<[^>]+>/g, '\u0000').split('\u0000')) if (m.trim()) ki.push(dek(m))
  return ki
}
/** The world panels as the build renders them: with every demo of the build (preview: all four cards). */
const epites = { eles: false, demok: [...KARTYA_SORREND], ev: 2026 }
const RENDER = [renderToStaticMarkup(createElement(EpitesContext.Provider, { value: epites }, createElement(VilagMegallok)))]

/** The part of the rendered panels from one stop's element to the next one's (the last stop of the list ends at the end of the markup). */
const megallo = (id, kovetkezo) => {
  const html = RENDER[0]
  const tol = html.indexOf(`data-vilag-megallo="${id}"`)
  assert.ok(tol >= 0, `${id} is rendered`)
  return html.slice(tol, kovetkezo ? html.indexOf(`data-vilag-megallo="${kovetkezo}"`) : undefined)
}

test('panels: the stops are the six of the route (the wall of the works one stop), and the same list the scroll-to-route mapping uses', () => {
  assert.deepEqual(MEGALLOK, ['nyitas', 'bemutatok', 'honlap', 'bizonyitek', 'bizalom', 'kapcsolat'])
  assert.deepEqual([...MEGALLOK], [...UTVONAL.MEGALLOK], 'the same stops as the scroll-to-route mapping')
  assert.ok(!MEGALLOK.some((m) => ['gepadat', 'evek', 'palyazat', 'partnerek'].includes(m) || m.startsWith('munka-')), 'Gépadat, Évek, Pályázat, Partnerek and the five works are not stops any more')
  const fejezetek = FEJEZETEK.map((f) => f.id)
  // the Bemutatók stop sits on the first chapter's ribbon, the Bizonyíték stop on the works chapter's wall; the others have their own chapter's id
  const fejezetSor = MEGALLOK.map((m) => ({ bemutatok: 'gepadat', bizonyitek: 'munkak' })[m] ?? m)
  assert.deepEqual(fejezetSor.filter((m) => fejezetek.includes(m)), fejezetek, 'every world chapter has a stop, in the route order')
  // the stops' elements come in the same order in the markup (the Nyitás and Kapcsolat stops are the page's own sections)
  const html = RENDER[0]
  const sor = ['bemutatok', 'honlap', 'bizonyitek', 'bizalom'].map((id) => html.indexOf(`data-vilag-megallo="${id}"`))
  assert.ok(sor.every((i, k) => i >= 0 && (k === 0 || i > sor[k - 1])), 'the four panels are rendered in the route\'s order')
})

test('panels: the Eset stop is the Lélek & Nyelv case in the /munkaim/ page\'s own sentences, with the package, the mail button and the live link, and keeps the Honlap game control', () => {
  const blokk = megallo('honlap', 'bizonyitek')
  const sz = szovegek(blokk)
  assert.ok(blokk.includes('vf-cimke') && blokk.includes('data-cimke-dokk'), 'its box is the label the layer pins, as the docked column')
  assert.equal([...blokk.matchAll(/data-szakasz=""/g)].length, 1, 'the mosaic\'s sentences and the game control are one block (the world\'s accordion shuts it)')
  assert.ok(/<div[^>]*vf-jatek-blokk[^>]*data-vilag-csak=""[^>]*hidden/.test(blokk), 'the block is world only and hidden in the page\'s own flow')
  assert.ok(blokk.indexOf('vf-jatek-blokk') < blokk.indexOf('id="vilag-honlap-minta"') && blokk.indexOf('vf-jatek-blokk') < blokk.indexOf('data-jatek="honlap"'), 'the control is inside the block')
  for (const t of [ESET.megallo, ESET.fajta, ESET.cim, ESET.csomag.cimke, ESET.csomag.nev, ESET.csomag.ido, ESET.csomag.idoCimke, ESET.gomb, ESET.elo.felirat, ...ESET.sorok.flatMap((r) => [r.cimke, r.szoveg])]) {
    assert.ok(sz.includes(t), `Eset: ${t}`)
  }
  assert.deepEqual(ESET.sorok.map((r) => r.cimke), ['Kihívás', 'Megoldás', 'Eredmény'])
  // one row open in the markup (the result: the mosaic is the finished site), the other two shut, so a page with no script shows the same row; every sentence stays in the page
  const sorAllapot = [...blokk.matchAll(/<details class="vf-sor"([^>]*)>([\s\S]*?)<\/details>/g)]
  assert.equal(sorAllapot.length, ESET.sorok.length, 'one disclosure per row')
  assert.deepEqual(
    sorAllapot.map((m) => /\sopen(?:=|>|\s)/.test(m[1] + '>') ),
    [false, false, true],
    'the result row is the open one',
  )
  for (const [i, r] of ESET.sorok.entries()) {
    assert.ok(sorAllapot[i][2].includes(r.cimke) && sorAllapot[i][2].includes(r.szoveg), `${r.cimke} stays in its row`)
  }
  assert.ok(blokk.includes(`href="${levelCim(ESET.level).replace(/&/g, '&amp;')}"`) && blokk.includes('data-esemeny="email"'), 'the mail button writes the package\'s own prefilled mail')
  assert.ok(blokk.includes(`href="${ESET.elo.href}"`) && blokk.includes('rel="noopener"'), 'the live site opens in a new tab')
  assert.ok(blokk.includes('id="vilag-honlap-minta"') && blokk.includes('data-jatek="honlap"'), 'the Honlap game control is still there, with the ids the game and the specs use')
  // the result row has no number and no quotation: there is no sourced value for either (the number of the price and the time are the package\'s)
  const eredmeny = ESET.sorok.find((r) => r.cimke === 'Eredmény').szoveg
  assert.ok(!/\d/.test(eredmeny) && !/[„"”]/.test(eredmeny), 'no number and no quotation in the result row')
  assert.ok(sz.some((t) => /129\s000\s+Ft/.test(t)), 'the package\'s price, from pricing.ts')
})

test('panels: the Bizonyíték stop has two areas, each with two proofs that open on a click, what it means for the customer, and the closing sentence; the simulated-data notice stands under the demo', () => {
  const blokk = megallo('bizonyitek', 'bizalom')
  const sz = szovegek(blokk)
  assert.ok(blokk.includes('vf-cimke') && blokk.includes('data-cimke-dokk') && !blokk.includes('data-cimke-szeles'), 'its box is the label the layer pins, as the docked column')
  assert.equal(BIZONYITEK.teruletek.length, 2)
  for (const t of BIZONYITEK.teruletek) {
    assert.equal(t.bizonyitekok.length, 2, `${t.id}: two proofs`)
    for (const x of [t.cim, t.mit, t.jelentes]) assert.ok(sz.includes(x), `${t.id}: ${x}`)
    for (const b of t.bizonyitekok) {
      assert.ok(sz.includes(b.fajta) && sz.includes(b.nev), `${t.id}: ${b.nev}`)
      assert.ok(blokk.includes(`href="${b.href}"`), `${t.id}: ${b.nev} opens on a click`)
    }
  }
  // one area open in the markup (the first, which the world's accordion opens), the other shut, so a page with no script shows the same area; both areas' words stay in the page
  const teruletAllapot = [...blokk.matchAll(/<li class="vf-terulet"([^>]*)>/g)].map((m) => m[1].includes('data-zarva'))
  assert.deepEqual(teruletAllapot, [false, true], 'the first area is open, the other stays shut')
  assert.ok(sz.includes(BIZONYITEK.zaro))
  assert.equal(sz.filter((t) => t === KALAND.gepadat.szimulalt).length, 1, 'the simulated-data notice, once, under the Gépadatok demo')
  assert.ok(BIZONYITEK.teruletek[0].bizonyitekok.some((b) => b.id === 'adatgyujto' && b.szimulalt))
  // no years, no employer, no CV (Benjámin\'s decisions of 2026-11-04/05)
  assert.ok(!/\b(19|20)\d\d\b/.test(sz.join(' ')), 'no year list')
  assert.ok(!/önéletrajz|CV|munkáltató/i.test(sz.join(' ')))
})

test('panels: the Menetrend stop (it was Bizalom) shows the five steps, then the exit\'s two ways, then who it is for and who it is not for; it has no portrait or placeholder while there is no real file, and no telephone, CV or capacity', () => {
  const blokk = megallo('bizalom')
  const sz = szovegek(blokk)
  assert.ok(blokk.includes('vf-cimke') && blokk.includes('data-cimke-dokk') && !blokk.includes('data-cimke-szeles'), 'the box is the label the layer pins, as the docked column')
  assert.equal(PORTRE, null, 'there is no portrait file yet (the owner sends it)')
  assert.ok(!blokk.includes('<img') && !blokk.includes('vf-portre'), 'no portrait and no placeholder')
  assert.equal(BIZALOM.kinekValo.length, 4)
  assert.equal(BIZALOM.kinekNem.length, 3)
  assert.equal(BIZALOM.lepesek.length, 5)
  for (const t of [BIZALOM.cim, BIZALOM.kijarat.tovabb, BIZALOM.kijarat.megall, BIZALOM.kijarat.jegyzet, BIZALOM.kinekValoCimke, BIZALOM.kinekNemCimke, BIZALOM.folyamatCimke, ...BIZALOM.kinekNem, ...BIZALOM.kinekValo.flatMap((k) => [k.kinek, k.mit]), ...BIZALOM.lepesek.flatMap((l) => [l.mikor, l.cim, ...(l.szoveg ? [l.szoveg] : [])])]) {
    assert.ok(sz.includes(t), `Bizalom: ${t}`)
  }
  assert.deepEqual([...blokk.matchAll(/<li data-munka="(lepes-\d)"><span class="vf-cimke-szo">/g)].map((m) => m[1]), ['lepes-0', 'lepes-1', 'lepes-2', 'lepes-3', 'lepes-4'], 'one list item per step, each carrying the id of its node in the world')
  // the exit: the way on and the way out, each carrying the id of its part in the world and the word the marker draws (`data-vege`); the way out has the approved sentence of the last step as its note
  assert.deepEqual([...blokk.matchAll(/<li data-munka="(kijarat-\d)" data-vege="(\w+)">/g)].map((m) => `${m[1]}:${m[2]}`), ['kijarat-0:tovabb', 'kijarat-1:megall'])
  assert.ok(blokk.includes(`<strong>${BIZALOM.kijarat.tovabb}</strong>`) && blokk.includes(`<strong>${BIZALOM.kijarat.megall}</strong><span class="vf-jegyzet">${BIZALOM.kijarat.jegyzet}</span>`))
  assert.equal(BIZALOM.kijarat.jegyzet, BIZALOM.lepesek[4].szoveg, 'the way out\'s note is the last step\'s approved sentence, word for word')
  // the order in the page's flow: heading, the steps with the exit, then the two lists; the steps are not an accordion block (the world draws them on its line, the docked column only the lists)
  const hely = (x) => blokk.indexOf(x)
  assert.ok(hely('<h2') < hely('class="vf-folyamat"') && hely('class="vf-folyamat"') < hely('class="vf-lepesek"') && hely('class="vf-lepesek"') < hely('class="vf-kijarat"') && hely('class="vf-kijarat"') < hely('class="vf-bizalom-listak"'))
  assert.equal([...blokk.matchAll(/data-szakasz=""/g)].length, 2, 'two accordion blocks: who it is for and who it is not for; the steps are none')
  assert.ok(!/<div class="vf-folyamat"[^>]*data-szakasz/.test(blokk))
  assert.ok(!/telefon|önéletrajz|\bCV\b|kapacitás|szabad hely/i.test(sz.join(' ')), 'no telephone, CV or capacity')
  // the steps' sentences that exist in the approved copy are cut from it word for word (the fee before the work, the eight working days after the first part)
  assert.ok(BIZALOM.lepesek[3].szoveg.startsWith('A díjat a munka előtt írásban rögzítem'))
  assert.ok(BIZALOM.lepesek[4].szoveg.includes('8 munkanapon belül írásban jelzi, hogy nem folytatja'))
})

test('panels: the Bemutatók stop shows one card per demo of the build, each with its own mail button and demo link', () => {
  const blokk = megallo('bemutatok', 'honlap')
  assert.ok(blokk.includes('vf-cimke') && blokk.includes('data-cimke-szeles'), 'the box is the label the layer pins, in the wide column')
  assert.ok(blokk.includes('data-cimke-dokk'), 'and the docked column of the desktop world (concept B), where the cards are the rows of an accordion')
  // the lead: the page's own sentence, and the world's variant that does not call the rows cards (world only, hidden in the page's own flow)
  assert.ok(new RegExp(`<span class="vf-bev-lap">${KARTYA_SZOVEG.bevezeto}</span>`).test(blokk), 'the page keeps its own lead')
  assert.ok(new RegExp(`<span class="vf-bev-vilag" data-vilag-csak="" hidden="">${KARTYA_SZOVEG.bevezetoVilag}</span>`).test(blokk), 'the docked column has the world-only lead')
  assert.ok(!/kártya/i.test(KARTYA_SZOVEG.bevezetoVilag), 'the column\'s lead names no cards')
  // the new demo's mark is on its heading (the column draws it beside the name); the old demos have none
  assert.equal([...blokk.matchAll(/<h3 data-uj="Új">/g)].length, 1)
  const kartyak = [...blokk.matchAll(/id="vilag-bemutato-([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(kartyak, ['adatgyujto', ...KARTYA_SORREND.filter((id) => id !== 'adatgyujto')], 'this section leads with the open Gépadatok row; /munkaim/ keeps KARTYA_SORREND')
  assert.equal([...blokk.matchAll(/data-esemeny="email"/g)].length, KARTYA_SORREND.length, 'one mail button per card')
  assert.ok(szovegek(blokk).includes(KARTYA_SZOVEG.cim))
  // one row open in the markup (the ribbon's own demo), the others shut, so a page with no script shows the same row
  const sorAllapot = (id) => {
    const m = blokk.match(new RegExp(`id="vilag-bemutato-${id}">([\\s\\S]*?)</li>`))
    assert.ok(m, id)
    const div = m[1].match(/<div class="vf-kartya-szov"([^>]*)>/)
    assert.ok(div, `${id}: the row`)
    return div[1].includes('data-zarva')
  }
  assert.equal(sorAllapot('adatgyujto'), false, 'the Gépadatok row is the open one')
  for (const id of KARTYA_SORREND) if (id !== 'adatgyujto') assert.equal(sorAllapot(id), true, `${id} is shut in the markup`)
  assert.equal(blokk.includes(JEL.partnerek.ajanlat), false, 'the package sentence left this stop')
  assert.ok(blokk.includes(KALAND.gepadat.szimulalt), 'the simulated-data notice stays')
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

test('panels: the Ú fields of the world chapters that a panel shows are on one of the two lists, and no string is on both', () => {
  const uj = new Set(PANEL_UJ_SZOVEGEK)
  const jovahagyott = new Set(PANEL_JOVAHAGYOTT)
  for (const s of PANEL_JOVAHAGYOTT) assert.ok(!uj.has(s), `approved and unapproved at once: ${s}`)
  // the strings typed for the world that a panel shows: each has a status, so a new one cannot slip in unlisted
  const k = KALAND
  for (const s of [KARTYA_SZOVEG.megallo, KARTYA_SZOVEG.bevezetoVilag, k.gepadat.mondat, k.honlap.minta, k.honlap.meretek, k.jatek.honlap.gomb, k.jatek.honlap.kep, k.jatek.honlap.sablon]) {
    assert.ok(uj.has(s) || jovahagyott.has(s), `on neither list: ${s}`)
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

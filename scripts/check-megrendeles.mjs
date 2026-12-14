// The offer pages' check (`npm run check:megrendeles`), over dist/ after `npm run build`.
// Since the workbench rebuild (2026-12-14) the offers live on two part pages instead of the old /megrendeles/ page: /weboldal/ (the web offers) and /mernoki/ (the engineering ones);
// /egyedi/ and /kapcsolat/ carry no amount. The old addresses are redirect stubs (src/content/atiranyitasok.ts, checked by check-static-pages.mjs).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { typedAmount } from './lib/ar-szabaly.mjs'
import { FORBIDDEN_HOURLY, amountProblems, foundAmounts, grouped, typedPriceLiteral } from './lib/megrendeles-szabaly.mjs'
import { walk } from './lib/walk.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ottbenjamin.hu'
const EMAIL = 'ott.benjamin.ev@ottbenjamin.hu'

const errors = []

function read(filePath) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing ${path.relative(root, filePath)}`)
    return ''
  }
  return fs.readFileSync(filePath, 'utf8')
}

function mustInclude(label, html, snippet) {
  if (!html.includes(snippet)) errors.push(`${label}: missing ${JSON.stringify(snippet)}`)
}

function mustNotInclude(label, html, snippet) {
  if (html.includes(snippet)) errors.push(`${label}: must not contain ${JSON.stringify(snippet)}`)
}

function count(html, re) {
  return [...html.matchAll(re)].length
}

const bodyOf = (html) => {
  const stripped = html.replace(/<script[\s\S]*?<\/script>/g, '')
  return stripped.slice(stripped.indexOf('<body'))
}

// The package amounts and the thresholds come from src/data/pricing.ts only (parsed here, so this file types no amount).
const pricingSource = read(path.join(root, 'src/data/pricing.ts'))
const block = (name) => pricingSource.match(new RegExp(`export const ${name} = \\{([\\s\\S]*?)\\} as const`))?.[1] ?? ''
const readNumbers = (text) => Object.fromEntries([...text.matchAll(/^\s*(\w+):\s*([\d_]+),/gm)].map((m) => [m[1], Number(m[2].replaceAll('_', ''))]))
const AMOUNTS = readNumbers(block('AMOUNTS'))
const THRESHOLDS = readNumbers(block('THRESHOLDS'))
if (Object.keys(AMOUNTS).length === 0) errors.push('pricing.ts: could not read AMOUNTS')
if (!('depositFrom' in THRESHOLDS)) errors.push('pricing.ts: could not read THRESHOLDS.depositFrom')

// Each page: its price places (the price key and how many times the page shows it, each with its own „AAM (áfamentes)” label), the sheets every old link and the redirect list
// may land on (each id exactly once), how many offers say "Egyedi ajánlat" instead of an amount, and whether the terms' foot (the deposit threshold, the link to the terms) stands under them.
// craPrescreen is shown on /cra-elozures/ only (check-cra-elozures.mjs).
const PAGES = {
  weboldal: {
    places: { introSite: 1, productDescriptionsTrial: 1, hosting: 1, hostingWithEdits: 1 },
    ids: ['bemutatkozo', 'termekleiras', 'egyedi', 'uzemeltetes'],
    custom: 1,
    foot: true,
  },
  mernoki: {
    // hosting twice: the manual's yearly upkeep after delivery and the order form's hosting on request; orderFormSheet twice: the board-cutting order form and the order form from the client's own sheet.
    places: { machineManualEntry: 1, hosting: 2, orderFormSheet: 2, orderForm: 1 },
    ids: ['gepkonyv', 'lapszabaszat', 'rendelolap', 'adatok', 'automatizalas'],
    custom: 2,
    foot: true,
  },
  egyedi: { places: {}, ids: [], custom: 1, foot: false },
  kapcsolat: { places: {}, ids: [], custom: 0, foot: false },
}
const shownSomewhere = new Set(Object.values(PAGES).flatMap((p) => Object.keys(p.places)))
for (const key of Object.keys(AMOUNTS)) {
  if (key !== 'craPrescreen' && !shownSomewhere.has(key)) errors.push(`pricing.ts: the amount ${key} has no place on the offer pages; add it to PAGES here`)
}

for (const [id, page] of Object.entries(PAGES)) {
  const label = `/${id}/`
  const html = read(path.join(dist, id, 'index.html'))
  if (!html) continue

  // Public and indexable, one canonical address, a title.
  mustNotInclude(label, html, '<meta name="robots"')
  mustInclude(label, html, `<link rel="canonical" href="${SITE}/${id}/" />`)
  mustInclude(label, html, `<meta property="og:url" content="${SITE}/${id}/" />`)
  if (count(html, /rel="canonical"/g) !== 1) errors.push(`${label}: canonical must appear exactly once`)
  if (!/<title>[^<]{10,}<\/title>/.test(html)) errors.push(`${label}: no title`)
  // The head (title, description, structured data) carries no amount.
  const head = html.slice(0, html.indexOf('<body'))
  if (/\d(?:[\d\s .]|&nbsp;)*(?:&nbsp;|[\s ])?Ft\b/.test(head)) errors.push(`${label}: the head (meta, JSON-LD) must not carry an amount`)

  // The shared layer: the workbench header with this page current (the contact page is the header's button), the footer, the dark brand.
  mustInclude(label, html, '<body class="muhely-oldal">')
  mustInclude(label, html, '<footer class="ml">')
  mustInclude(label, html, `href="/${id}/" aria-current="page"`)
  mustInclude(label, html, 'href="/adatkezeles/"')

  // One business address, no other one, no form; every mail link opens a letter with a subject (the approved subject lines of the content files).
  const addresses = [...html.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)].map((m) => m[0])
  if (addresses.length === 0) errors.push(`${label}: no e-mail address found`)
  for (const address of new Set(addresses)) if (address !== EMAIL) errors.push(`${label}: unexpected e-mail address ${JSON.stringify(address)}`)
  for (const m of html.matchAll(/href="mailto:([^"]*)"/g)) {
    if (!m[1].startsWith(`${EMAIL}?subject=`)) errors.push(`${label}: a mail link without a subject: ${m[0].slice(0, 80)}`)
  }
  mustNotInclude(label, html, '<form')
  if (id === 'kapcsolat') mustInclude(label, html, 'subject=Megrendel%C3%A9s')

  // No foreign scripts: one local module script, the page's own entry; it appends the analytics as a standalone file (`?worker&url&<page>`) that no HTML tag names.
  const external = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]).filter((attrs) => /\bsrc="/.test(attrs))
  if (external.length !== 1 || !/type="module"/.test(external[0]) || !new RegExp(`src="/assets/${id}-[\\w-]+\\.js"`).test(external[0])) {
    errors.push(`${label}: expected exactly one local module script (the page's own entry), found ${JSON.stringify(external)}`)
  }
  if (/\/assets\/fooldal-/.test(html)) errors.push(`${label}: must not load the home page entry`)
  const entryFile = new RegExp(`src="/assets/(${id}-[\\w-]+\\.js)"`).exec(html)?.[1]
  const entrySource = entryFile && fs.existsSync(path.join(dist, 'assets', entryFile)) ? fs.readFileSync(path.join(dist, 'assets', entryFile), 'utf8') : ''
  const meres = /assets\/(meres-futtat-[\w-]+\.js)/.exec(entrySource)?.[1]
  if (!meres || !fs.existsSync(path.join(dist, 'assets', meres))) errors.push(`${label}: the page entry must load the standalone meres-futtat script (a built file under dist/assets)`)
  else if (html.includes(meres)) errors.push(`${label}: ${meres} must be appended by the entry, not named in the HTML`)

  // Every sheet id exactly once.
  for (const sheet of page.ids) {
    const n = count(html, new RegExp(`\\bid="${sheet}"`, 'g'))
    if (n !== 1) errors.push(`${label}: id="${sheet}" must appear exactly once, found ${n}`)
  }

  // Amounts: only pricing.ts amounts, each in its places, each with its own „AAM (áfamentes)” label; the threshold once, only in the terms' foot.
  const body = bodyOf(html)
  const foots = [...body.matchAll(/<div class="feltetelek">([\s\S]*?)<\/div>/g)]
  if (foots.length !== (page.foot ? 1 : 0)) errors.push(`${label}: the terms' foot (div.feltetelek) must appear ${page.foot ? 'exactly once' : 'nowhere'}, found ${foots.length}`)
  const foot = foots[0]?.[1] ?? ''
  const outside = foots[0] ? body.replace(foots[0][0], '') : body
  const expected = {}
  let places = 0
  for (const [key, n] of Object.entries(page.places)) {
    if (!(key in AMOUNTS)) errors.push(`${label}: the check names a price key that pricing.ts lacks: ${key}`)
    else expected[AMOUNTS[key]] = (expected[AMOUNTS[key]] ?? 0) + n
    places += n
  }
  errors.push(...amountProblems(outside, expected, `${label} (outside the terms' foot)`))
  const shown = foundAmounts(outside).length
  if (shown !== places) errors.push(`${label}: ${places} price places expected outside the terms' foot, found ${shown}`)
  const labels = count(body, /AAM \(áfamentes\)/g)
  if (labels !== places) errors.push(`${label}: „AAM (áfamentes)” must appear exactly ${places} times (one per price place), found ${labels}`)
  if (page.foot) {
    // The threshold: exactly once, in the foot, with "-os", no AAM mark; found by its element, not by its value (149 000 is also two package prices).
    errors.push(...amountProblems(foot, { [THRESHOLDS.depositFrom]: 1 }, `${label} (the terms' foot must show the deposit threshold exactly once and nothing else)`))
    if (!foot.includes(`${grouped(THRESHOLDS.depositFrom)}-os`)) errors.push(`${label}: the threshold must be followed by "-os"`)
    if (foot.includes('AAM')) errors.push(`${label}: the terms' foot must carry no AAM mark`)
    if (count(foot, /<a\b/g) !== 1 || !foot.includes('href="/aszf/#elso-resz"')) errors.push(`${label}: the terms' foot must hold exactly one link, to /aszf/#elso-resz`)
  }
  // The offers without an amount say "Egyedi ajánlat" in their price line, nowhere else.
  const custom = count(body, /Egyedi ajánlat/g)
  const customLines = count(body, /<p class="aj-ar">Egyedi ajánlat<\/p>/g)
  if (custom !== page.custom || customLines !== page.custom) errors.push(`${label}: "Egyedi ajánlat" must stand exactly in ${page.custom} amount-less price line(s), found ${custom} (${customLines} in a price line)`)

  mustNotInclude(label, html, 'alanyi adómentes')
  if (FORBIDDEN_HOURLY.test(html)) errors.push(`${label}: must not carry the hourly price "4 900 Ft/hó" (any space-like grouping)`)
  mustNotInclude(label, html, 'Két munkanapon')
}

// The home page names no amount (the doors lead to the offers), and links every part page and the contact page.
const main = read(path.join(dist, 'index.html'))
if (main) {
  mustInclude('main', main, `<link rel="canonical" href="${SITE}/" />`)
  mustInclude('main', main, `<meta property="og:url" content="${SITE}/" />`)
  if (foundAmounts(bodyOf(main)).length !== 0) errors.push('main: the home page must show no amount (the prices live on the part pages)')
  for (const id of Object.keys(PAGES)) if (!main.includes(`href="/${id}/"`)) errors.push(`main: must link /${id}/`)
  // No CV, career timeline or technology list on the site (owner's decision, 2026-11-04).
  mustNotInclude('main', main, '/cv/')
  mustNotInclude('main', main, 'Önéletrajz')
}

// No built page except the redirect stubs links an old offer address (the old service pages and the old offer page).
// One exception, on purpose: the terms (ÁSZF, a contract text) still link "a csomagok és árak oldala" at /megrendeles/, which now redirects to /weboldal/. Changing contract wording
// is the owner's decision (open since 2026-12-14); until then the redirect keeps the link working.
const OLD_PAGES = ['/termekleiras/', '/gepkonyv/', '/lapszabaszat/', '/bemutatkozo-oldal/', '/megrendeles/', '/munkaim/', '/en/packages/', '/en/works/']
for (const file of walk(dist, (f) => f.endsWith('.html') && !path.relative(dist, f).startsWith('demos'))) {
  const html = fs.readFileSync(file, 'utf8')
  const rel = path.relative(dist, file).replaceAll('\\', '/')
  if (/http-equiv="refresh"/.test(html)) continue
  for (const old of OLD_PAGES) if (html.includes(`href="${old}`) && !(rel === 'aszf/index.html' && old === '/megrendeles/')) errors.push(`${rel}: links the old address ${old}; point it at the part page that offers it`)
}

// The page texts live in the content files and the page components: no typed amount there, every {ar:key} placeholder names a pricing.ts amount, and the
// threshold placeholder {kuszob:…} stands only in the one foot field (CSOMAGOK_LAB.fizetes).
const sources = [
  'src/content/csomagok.ts',
  'src/content/reszek.ts',
  'src/content/asztal.ts',
  'src/site/asztal/Reszek.tsx',
  'src/site/asztal/Asztal.tsx',
  'src/content/belepok.ts',
  ...fs.readdirSync(path.join(root, 'src/content/szegmensek')).filter((n) => n.endsWith('.ts') && n !== 'tipus.ts').map((n) => `src/content/szegmensek/${n}`),
]
let kuszobDb = 0
for (const file of sources) {
  const source = read(path.join(root, file))
  // Any typed amount (spaces, NBSP, &nbsp; or none before "Ft") must be a placeholder.
  const literal = typedPriceLiteral(source)
  if (literal) errors.push(`${file}: write prices as {ar:…} placeholders, not literals (${JSON.stringify(literal)})`)
  for (const m of source.matchAll(/\{ar:(\w+)\}/g)) {
    if (!(m[1] in AMOUNTS)) errors.push(`${file}: unknown price key ${m[1]}`)
  }
  for (const m of source.matchAll(/\{kuszob:(\w+)\}/g)) {
    kuszobDb++
    if (!(m[1] in THRESHOLDS)) errors.push(`${file}: unknown threshold key ${m[1]}`)
    const lab = source.match(/export const CSOMAGOK_LAB = \{[\s\S]*?\n\}/)?.[0] ?? ''
    if (file !== 'src/content/csomagok.ts' || !lab.includes(m[0])) errors.push(`${file}: {kuszob:…} is allowed only in the foot field CSOMAGOK_LAB.fizetes`)
  }
}
if (kuszobDb !== 1) errors.push(`sources: the threshold placeholder must be used exactly once (the terms' foot), found ${kuszobDb}`)

// The page content is prerendered into the HTML; the client scripts carry no prices.
const assetsDir = path.join(dist, 'assets')
if (fs.existsSync(assetsDir)) {
  for (const name of fs.readdirSync(assetsDir).filter((file) => file.endsWith('.js'))) {
    const source = fs.readFileSync(path.join(assetsDir, name), 'utf8')
    const typedPrice = typedAmount(source)
    if (typedPrice) errors.push(`dist/assets/${name}: must not contain a typed price ${JSON.stringify(typedPrice)}`)
    if (source.includes('SHOW_ORDER_LINK')) errors.push(`dist/assets/${name}: must not contain SHOW_ORDER_LINK`)
  }
}

// Wording that must not come back anywhere in the build: the old price and the wrong VAT wording.
const distText = walk(dist, () => true)
  .map((filePath) => {
    const buf = fs.readFileSync(filePath)
    return buf.includes(0) ? '' : buf.toString('utf8')
  })
  .join('\n')
if (/59[  ]000|59&nbsp;000/.test(distText)) errors.push('dist: must not contain „59 000”')
if (distText.includes('alanyi adómentes')) errors.push('dist: must not contain „alanyi adómentes”')

if (errors.length > 0) {
  console.error('Offer pages check failed:\n')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(`Offer pages check passed (${Object.keys(PAGES).map((id) => `/${id}/`).join(', ')}).`)

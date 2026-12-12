import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { walk } from './lib/walk.mjs'
import { appendedScripts } from './lib/megrendeles-szabaly.mjs'
import { NYELVEK, nyelviFajlok, nyelviOldalak } from './lib/nyelv-nezet.mjs'

// One language per run: `node scripts/check-budgets.mjs [hu|en]` (default hu; `npm run check:size` runs both). The site is built in two passes into one dist/ (the Hungarian pages, then the pages
// under /en/), so "everything under assets/" would add the two passes' copies: every row is the files ONE language's pages load (scripts/lib/nyelv-nezet.mjs), and the budgets are the same
// for both languages (an English page is not allowed to weigh more than a Hungarian one).
const NYELV = process.argv[2] ?? 'hu'
if (!NYELVEK.includes(NYELV)) {
  console.error(`Unknown language ${JSON.stringify(NYELV)}; use one of ${NYELVEK.join(', ')}.`)
  process.exit(1)
}
const EN = NYELV === 'en'
const elotag = EN ? '[en] ' : ''
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const mainRel = EN ? 'en/index.html' : 'index.html'
const orderRel = EN ? 'en/packages/index.html' : 'megrendeles/index.html'
const legalRel = EN ? 'en/imprint/index.html' : 'aszf/index.html'
const orderName = EN ? '/en/packages/' : '/megrendeles/'
const orderEntry = EN ? 'en-csomagok-' : 'csomagok-'
const mainHtmlPath = path.join(dist, mainRel)
const orderHtmlPath = path.join(dist, orderRel)

// Gzip budgets (level 9) for JS and CSS, raw bytes for fonts. They WARN, they do not fail (owner, 2026-11-30: a spectacular site is the goal, the numbers are weighed, not obeyed):
// a row over its budget prints OVER and a warning, and the PR says why the growth is worth it. What still fails the check are the structural rules below (missing files, exactly one
// world file, no tag under /vilag/, the /megrendeles/ stylesheet and font rules): they keep the plain page first and the world lazy, which is functional, not a size.
const MAIN_BUDGETS = {
  entryJs: 76900,
  allJs: 160 * 1024,
  // TEMPORARY (owner decision 2026-11-16, "Ideiglenesen emeljük"): 11776 -> 12800 B for the new home page's own stylesheet and its tablet layout.
  css: 12800,
  // TEMPORARY, 21 KB -> 24 KB (owner's raise for the Rétegek PR): the stacks' own lazy sheet (src/site/retegek/retegek.css) and its 404 rules.
  otherCss: 24 * 1024,
  fonts: 120 * 1024,
  // TEMPORARY, 60 KB -> 74 KB (owner decision 2026-11-16): the home page's headlines use the wide width master (archivo-latin 71 KB).
  preloadFonts: 74 * 1024,
}

// The adventure world (src/vilag/): ONE lazy file `vilag/vilag-<hash>.js` of its own, outside `assets/` and so outside `allJs`, with a budget of its own.
// Owner's frame (2026-11-25): 250 KB gzip for the JS and 2 MB raw for every other file under vilag/ (textures, models, audio: none today). A warning since 2026-11-30, like the rest.
const WORLD_BUDGETS = {
  js: 250 * 1024,
  assets: 2 * 1024 * 1024,
}

const ORDER_BUDGETS = {
  js: 15 * 1024,
  css: 10 * 1024,
  pageCss: 7.5 * 1024, // 2 KB -> 7.5 KB, TEMPORARY (owner, 2026-11-18: "Ideiglenes emelés"): the one page sheet carries the shared sheets it imports (measured 6.96 KB); to be cut back or restructured in PR 9.
  // 60 KB -> 74 KB, TEMPORARY: /megrendeles/ preloads the same two files as the home page (see MAIN_BUDGETS).
  preloadFonts: 74 * 1024,
}

function gzipSize(filePath) {
  const buf = fs.readFileSync(filePath)
  return zlib.gzipSync(buf, { level: 9 }).length
}

function fileSize(filePath) {
  return fs.statSync(filePath).size
}

function attrs(tag) {
  const out = {}
  for (const match of tag.matchAll(/([a-zA-Z_:][\w:.-]*)=(?:"([^"]*)"|'([^']*)')/g)) {
    out[match[1]] = match[2] ?? match[3] ?? ''
  }
  return out
}

function collectFromHtml(html, htmlFilePath) {
  const htmlDir = path.dirname(htmlFilePath)
  const entryJs = new Set()
  const cssFiles = new Set()
  const preloadFonts = new Set()

  const resolveHref = (href) => {
    const clean = href.split('?')[0].split('#')[0]
    if (clean.startsWith('/')) return path.join(dist, clean.slice(1))
    return path.join(htmlDir, clean)
  }

  for (const match of html.matchAll(/<script\b[^>]*>/gi)) {
    const a = attrs(match[0])
    if (a.src) entryJs.add(path.normalize(resolveHref(a.src)))
  }

  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(match[0])
    const rel = (a.rel ?? '').toLowerCase()
    if (rel === 'modulepreload' && a.href) entryJs.add(path.normalize(resolveHref(a.href)))
    if (rel === 'stylesheet' && a.href) cssFiles.add(path.normalize(resolveHref(a.href)))
    if (rel === 'preload' && a.as === 'font' && a.href) {
      preloadFonts.add(path.normalize(resolveHref(a.href)))
    }
  }

  return { entryJs, cssFiles, preloadFonts }
}

function sum(files, measurer) {
  let total = 0
  const rows = []
  for (const file of files) {
    if (!fs.existsSync(file)) {
      console.error(`Missing file: ${file}`)
      process.exit(1)
    }
    const size = measurer(file)
    total += size
    rows.push({ file: path.relative(dist, file), size })
  }
  return { total, rows }
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`
}

function printRows(title, rows, unit = 'gzip') {
  console.log(`${title}:`)
  if (rows.length === 0) {
    console.log('  (none)')
    return
  }
  for (const row of rows) console.log(`  ${row.file}: ${kb(row.size)} ${unit}`)
}

// The live build (ELES_BUILD=1) builds only the English pages the owner has approved (src/content/beallitasok.ts, ANGOL_ELES): until the English home page and the packages page are both in, there is
// nothing to budget for the English pages, and the Hungarian budgets above are the whole check.
if (EN && process.env.ELES_BUILD === '1' && !(fs.existsSync(mainHtmlPath) && fs.existsSync(orderHtmlPath))) {
  console.log('Budget check (English pages): skipped, the English home page and packages page are not part of this live build.')
  process.exit(0)
}
if (!fs.existsSync(mainHtmlPath)) {
  console.error(`dist/${mainRel} missing. Run npm run build first.`)
  process.exit(1)
}

if (!fs.existsSync(orderHtmlPath)) {
  console.error(`dist/${orderRel} missing. Run npm run build first.`)
  process.exit(1)
}

const mainHtml = fs.readFileSync(mainHtmlPath, 'utf8')
const orderHtml = fs.readFileSync(orderHtmlPath, 'utf8')
const main = collectFromHtml(mainHtml, mainHtmlPath)
const order = collectFromHtml(orderHtml, orderHtmlPath)

const mainJsGzip = sum([...main.entryJs], gzipSize)
const mainCssGzip = sum([...main.cssFiles], gzipSize)
// The scripts the page really loads: its entry plus every standalone script the entry appends (keret, masolo-futtat, meres-futtat). They are found from the built entry's own
// references (absolute "/assets/x.js" and relative "./x.js", "../assets/x.js" strings, static and dynamic imports), followed transitively, never by name; every file counts once.
// The traversal stops at dist/vilag/ and files under dist/vilag/ are dropped here: the world is measured on its own below.
const worldDir = path.join(dist, 'vilag')
const withoutWorld = (files) => files.filter((file) => !path.normalize(file).startsWith(worldDir + path.sep))
const scriptIo = {
  read: (file) => (path.normalize(file).startsWith(worldDir + path.sep) ? '' : fs.readFileSync(file, 'utf8')),
  exists: (file) => fs.existsSync(file),
}
const orderOwnEntries = [...order.entryJs].filter((file) => path.basename(file).startsWith(orderEntry))
let orderAppended = []
try {
  orderAppended = withoutWorld(appendedScripts(orderOwnEntries, dist, scriptIo))
} catch (error) {
  console.error(`${orderName}: ${error.message}`)
  process.exit(1)
}
if (orderOwnEntries.length === 0 || orderAppended.length === 0) {
  console.error(`${orderName}: no appended standalone script found from the built entry (${orderEntry}*.js); the JS row would measure the entry alone`)
  process.exit(1)
}
const orderJsFiles = [...new Set([...order.entryJs, ...orderAppended].map((file) => path.normalize(file)))]
const orderJsGzip = sum(orderJsFiles, gzipSize)
const orderCssGzip = sum([...order.cssFiles], gzipSize)

// The files this language's pages load (scripts/lib/nyelv-nezet.mjs): for the Hungarian pass they are exactly the files under assets/ of a Hungarian-only build.
const nyelvFajlok = nyelviFajlok(dist, NYELV)
if (nyelvFajlok.missing.size > 0) {
  console.error(`Referenced but missing in dist: ${[...nyelvFajlok.missing].map((file) => path.relative(dist, file)).join(', ')}`)
  process.exit(1)
}
// A performance budget counts what one page loads (web.dev, performance budgets: the limit is for that page's own resources). The standalone demos
// under /demos/ are other documents. Their scripts stay on disk and a visit to a demo still downloads them; they are not part of a visit to the site,
// so they are not in the 160 KB main JS line. Nothing else moves: demo stylesheets stay in Other CSS, and deleting a demo does not pass this line.
const demoRoot = path.join(dist, 'demos') + path.sep
const isDemoScript = (file) => path.normalize(file).startsWith(demoRoot) && file.endsWith('.js')
const allReferencedJs = [...nyelvFajlok.js].sort()
const demoJsFiles = allReferencedJs.filter(isDemoScript)
const mainJsFiles = allReferencedJs.filter((file) => !isDemoScript(file))
const mainAllJsGzip = sum(mainJsFiles, gzipSize)
const demoJsGzip = sum(demoJsFiles, gzipSize)

// Every other stylesheet: per-page and lazily loaded CSS that no other line measures.
const mainCssSet = new Set([...main.cssFiles].map((file) => path.normalize(file)))
const otherCssFiles = [...nyelvFajlok.css].filter((file) => !mainCssSet.has(path.normalize(file))).sort()
const otherCssGzip = sum(otherCssFiles, gzipSize)

const fontFiles = walk(path.join(dist, 'fonts'), (file) => file.endsWith('.woff2'))
const fontsRaw = sum(fontFiles, fileSize)
const mainPreloadRaw = sum([...main.preloadFonts], fileSize)
const orderPreloadRaw = sum([...order.preloadFonts], fileSize)

// Since PR 6 /megrendeles/ is a page of the shared layer (like the legal pages): one entry of its own (src/site/megrendeles.ts, built as csomagok-*.js) and
// shared modules only, judged by the built files' identity: every other JS file it loads must be one that the home page or a legal page (/aszf/) loads too.
// No home chunk. Its stylesheet is one page sheet named csomagok-*.css (it carries the shared sheets it imports).
const legalHtmlPath = path.join(dist, legalRel)
if (!fs.existsSync(legalHtmlPath)) {
  console.error(`dist/${legalRel} missing. Run npm run build first.`)
  process.exit(1)
}
const legal = collectFromHtml(fs.readFileSync(legalHtmlPath, 'utf8'), legalHtmlPath)
const ownEntries = new Set([...attrsOfScripts(orderHtml)].map((src) => path.normalize(path.join(dist, src.split('?')[0].replace(/^\//, '')))))
function attrsOfScripts(html) {
  return [...html.matchAll(/<script\b[^>]*>/gi)].map((m) => attrs(m[0]).src).filter(Boolean)
}
const sharedJs = new Set([...main.entryJs, ...legal.entryJs])
const extraJs = [...order.entryJs].filter((file) => !sharedJs.has(file) && !(ownEntries.has(file) && path.basename(file).startsWith(orderEntry)))
const extraCss = [...order.cssFiles].filter((file) => !main.cssFiles.has(file))

let failed = false
if (!EN && demoJsFiles.length === 0) {
  failed = true
  console.error('Demo scripts under dist/demos/ are missing from the Hungarian pages. They stay served, and they stay out of the main JS budget; do not delete them to pass the line.')
}

// The world: exactly one JS file of its own per language under dist/vilag/ (the two passes each write one), measured on its own; no page loads it with a tag, and the home page's entry script
// fetches it by URL (a tag would be a new head tag).
const worldFiles = walk(worldDir, () => true)
const allWorldJs = worldFiles.filter((file) => /^vilag-[\w-]{8}\.js$/.test(path.basename(file)))
const worldJs = allWorldJs.filter((file) => nyelvFajlok.world.has(path.normalize(file)))
if (allWorldJs.length !== NYELVEK.length) {
  failed = true
  console.error(`dist/vilag: expected exactly one vilag-<hash>.js per language (${NYELVEK.length}), found ${allWorldJs.length}`)
}
if (worldJs.length !== 1) {
  failed = true
  console.error(`${EN ? 'English' : 'Hungarian'} pages: expected exactly one vilag-<hash>.js named by their scripts, found ${worldJs.length}`)
}
const worldJsGzip = sum(worldJs, gzipSize)
const worldAssetsRaw = sum(worldFiles.filter((file) => !allWorldJs.includes(file)), fileSize)
for (const page of nyelviOldalak(dist, NYELV)) {
  if (/<(?:script|link)\b[^>]*\/vilag\//i.test(fs.readFileSync(page, 'utf8'))) {
    failed = true
    console.error(`${path.relative(dist, page)}: loads the world with a tag; it must be fetched and started by a script, never linked from the head`)
  }
}

if (extraJs.length > 0) {
  failed = true
  console.error(
    `${orderName} loads JS that is neither its own entry (${orderEntry}*.js) nor loaded by the home page or a legal page too: ${extraJs.map((file) => path.relative(dist, file)).join(', ')}`,
  )
}

const pageCssOk = extraCss.length === 1 && path.basename(extraCss[0]).startsWith(orderEntry)
if (!pageCssOk) {
  failed = true
  console.error(
    `${orderName} must add exactly one page stylesheet named ${orderEntry}*.css to the main CSS, found: ${
      extraCss.map((file) => path.relative(dist, file)).join(', ') || '(none)'
    }`,
  )
}
const pageCssGzip = sum(pageCssOk ? extraCss : [], gzipSize)

const checks = [
  [elotag + 'Main entry JS (gzip)', mainJsGzip.total, MAIN_BUDGETS.entryJs],
  [elotag + 'Main all JS (gzip)', mainAllJsGzip.total, MAIN_BUDGETS.allJs],
  [elotag + 'Main CSS (gzip)', mainCssGzip.total, MAIN_BUDGETS.css],
  [elotag + 'Other CSS (gzip)', otherCssGzip.total, MAIN_BUDGETS.otherCss],
  [elotag + 'Fonts total (raw)', fontsRaw.total, MAIN_BUDGETS.fonts],
  [elotag + 'Main preload fonts (raw)', mainPreloadRaw.total, MAIN_BUDGETS.preloadFonts],
  [elotag + orderName + ' JS (gzip)', orderJsGzip.total, ORDER_BUDGETS.js],
  [elotag + `${orderName} page stylesheet ${orderEntry}*.css (gzip)`, pageCssGzip.total, ORDER_BUDGETS.pageCss],
  [elotag + orderName + ' CSS (gzip)', orderCssGzip.total, ORDER_BUDGETS.css],
  [elotag + orderName + ' preload fonts (raw)', orderPreloadRaw.total, ORDER_BUDGETS.preloadFonts],
  [elotag + 'World JS vilag/vilag-*.js (gzip, outside allJs)', worldJsGzip.total, WORLD_BUDGETS.js],
  [elotag + 'World other files vilag/ (raw)', worldAssetsRaw.total, WORLD_BUDGETS.assets],
]

console.log(`\nBudget check, ${EN ? 'English' : 'Hungarian'} pages (gzip level 9 for JS/CSS, raw bytes for fonts)\n`)
console.log('| Asset | Size | Budget | Status |')
console.log('| --- | ---: | ---: | --- |')

const tulLepett = []
for (const [label, size, budget] of checks) {
  const ok = size <= budget
  if (!ok) tulLepett.push(label)
  console.log(`| ${label} | ${kb(size)} (${size} B) | ${kb(budget)} | ${ok ? 'OK' : 'OVER (warning)'} |`)
}

console.log('')
printRows('Main entry JS files', mainJsGzip.rows)
printRows('Main all JS files', mainAllJsGzip.rows)
printRows('Demo JS under /demos/ (not in Main all JS; a site visit does not download these)', demoJsGzip.rows)
printRows('Main CSS files', mainCssGzip.rows)
printRows('Other CSS files (everything except the main page CSS)', otherCssGzip.rows)
printRows('Main preload fonts', mainPreloadRaw.rows, 'raw')
printRows(`${orderName} JS files`, orderJsGzip.rows)
printRows(`${orderName} CSS files`, orderCssGzip.rows)
printRows(`${orderName} preload fonts`, orderPreloadRaw.rows, 'raw')
printRows('World JS (outside allJs)', worldJsGzip.rows)
printRows('World other files', worldAssetsRaw.rows, 'raw')
printRows('Font files', fontsRaw.rows, 'raw')

if (![...order.preloadFonts].some((file) => file.endsWith('archivo-latin.woff2'))) {
  failed = true
  console.error(`\n${orderName} must preload archivo-latin.woff2.`)
}

for (const label of tulLepett) console.warn(`\nWARNING: over budget: ${label}. Not a failure; say in the PR why the growth is worth it.`)

if (failed) {
  console.error('\nBudget check failed.')
  process.exit(1)
}

console.log('\nBudget check passed (' + (EN ? 'English' : 'Hungarian') + ' pages).')

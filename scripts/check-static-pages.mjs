import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { atiranyitasokEpitesre } from '../src/content/atiranyitasok.ts'
import { atiranyitasHtml, atiranyitasVisszaesesiSzkript, csereKifejezes, kulsoCel } from '../src/site/atiranyitas.ts'
import { VART_MODULOK, ellenorizChunkok, ellenorizModulSzkriptek, ellenorizNyelviModulok } from './lib/modul-szkriptek.mjs'
import { PAROK, angolElo } from '../src/content/en/nyelvek.ts'
import { OLDALAK, oldalElo } from '../src/content/oldalak.ts'
import { walk } from './lib/walk.mjs'

// The redirect list as this build wrote it (the old English addresses fall back to / while the English home page is not live: atiranyitasokEpitesre).
const ATIRANYITASOK = atiranyitasokEpitesre(angolElo('fooldal', process.env.ELES_BUILD === '1'))

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const notFoundPath = path.join(dist, '404.html')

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

const notFound = read(notFoundPath)

// One generated stub per entry of src/content/atiranyitasok.ts, and no other stub (every built page that refreshes is on the list).
if (!fs.existsSync(dist)) errors.push('dist/ is missing. Run npm run build first.')
for (const { from, to, cim, link, nyelv, horgonyok } of ATIRANYITASOK) {
  const label = `redirect ${from}`
  const stub = read(path.join(dist, from.slice(1), 'index.html'))
  const [target] = to.split('#')
  // A target on the career site is another site's page: nothing of it is in dist, and its canonical is its own address.
  const kulso = kulsoCel(to)
  if (!kulso && !fs.existsSync(path.join(dist, target.slice(1), 'index.html'))) errors.push(`${label}: the target ${target} has no page in dist`)
  // Every new place of an old anchor exists: the page is built and, where an anchor is named, it has that id.
  for (const cel of Object.values(horgonyok ?? {})) {
    if (kulsoCel(cel)) continue
    const [ut, id] = cel.split('#')
    const oldal = path.join(dist, ut.slice(1), 'index.html')
    if (!fs.existsSync(oldal)) errors.push(`${label}: the anchor target ${cel} has no page in dist`)
    else if (id && !read(oldal).includes(` id="${id}"`)) errors.push(`${label}: the anchor target ${cel} has no such id`)
  }
  if (!stub) continue
  mustInclude(label, stub, '<meta name="robots" content="noindex" />')
  mustInclude(label, stub, `<meta http-equiv="refresh" content="0; url=${atiranyitasHtml(to)}" />`)
  mustInclude(label, stub, `<link rel="canonical" href="${kulso ? '' : 'https://ev.ottbenjamin.hu'}${atiranyitasHtml(target)}" />`)
  mustInclude(label, stub, `location.replace(${csereKifejezes(to, horgonyok)})`)
  mustInclude(label, stub, `<title>${atiranyitasHtml(cim)}</title>`)
  // An English stub that leads to a Hungarian page says so (hreflang="hu"), as every link that leaves the language does (check:nyelv).
  const kilep = nyelv === 'en' && !to.startsWith('/en/') ? ' hreflang="hu"' : ''
  mustInclude(label, stub, `<a href="${atiranyitasHtml(to)}"${kilep}>${atiranyitasHtml(link)}</a>`)
  mustInclude(label, stub, 'data-jel-fej')
  if (count(stub, /rel="canonical"/g) !== 1) errors.push(`${label}: canonical must appear exactly once`)
  if (count(stub, /<form\b|<style\b|<link rel="stylesheet"/gi) !== 0) errors.push(`${label}: must not contain a form or a stylesheet`)
  if (Buffer.byteLength(stub, 'utf8') > 8 * 1024) errors.push(`${label}: file is ${Buffer.byteLength(stub, 'utf8')} B; keep it small (≤ 8 KB)`)
}
{
  const listed = new Set(ATIRANYITASOK.map((a) => path.join(dist, a.from.slice(1), 'index.html')))
  for (const file of walk(dist, (f) => path.basename(f) === 'index.html')) {
    if (!listed.has(file) && /http-equiv="refresh"/i.test(fs.readFileSync(file, 'utf8'))) errors.push(`${path.relative(dist, file)}: a redirect stub that is not in src/content/atiranyitasok.ts`)
  }
}

if (notFound) {
  mustInclude('404', notFound, '<meta name="robots" content="noindex" />')
  mustInclude('404', notFound, '<meta name="color-scheme" content="light" />')
  mustInclude('404', notFound, 'Ez az oldal nem található.')
  mustInclude('404', notFound, 'This page could not be found.')
  mustInclude('404', notFound, 'href="/"')
  // The way to write is the header's Kapcsolat button (the contact page holds the address); the page itself prints no e-mail address.
  mustInclude('404', notFound, 'href="/kapcsolat/"')
  if (count(notFound, /ott\.benjamin\.ev@ottbenjamin\.hu/g) !== 0) errors.push('404: the e-mail address belongs on the contact page, not on the 404 page')
  mustInclude('404', notFound, 'Vissza a főoldalra')
  // The fallback for spellings no stub covers (other case, accented, no trailing slash) is generated from the same list.
  mustInclude('404', notFound, atiranyitasVisszaesesiSzkript(ATIRANYITASOK))
  // Hand-written literals, so that a bug shared by the generator and its expectation cannot pass: the table of the fallback and the exact stub expression.
  mustInclude('404', notFound, '"/rendeles/":"/weboldal/"')
  mustInclude('404', notFound, '"/megrendelés/":"/weboldal/"')
  mustInclude('404', notFound, "location.replace((i < 0 ? t : t.slice(0, i)) + location.search + (i < 0 ? location.hash : t.slice(i)))")
  mustInclude('/megrendelo/ stub', read(path.join(dist, 'megrendelo/index.html')), ': "/weboldal/" + location.search + location.hash })(')
  mustInclude('/megrendelo/ stub', read(path.join(dist, 'megrendelo/index.html')), '"#szolgaltatas-gepkonyv":["/mernoki/","#gepkonyv"]')
  // The old service addresses land on the part page that offers them, with no hash in the address (the owner's rule, 2026-12-10).
  mustInclude('/gepkonyv/ stub', read(path.join(dist, 'gepkonyv/index.html')), ': "/mernoki/" + location.search + location.hash })(')
  // The old offer page is a redirect now: nothing links it (the typo redirect is a script).
  mustNotInclude('404', notFound, 'href="/megrendeles')
  mustNotInclude('404', notFound, '<form')
  mustNotInclude('404', notFound, '<input')
  mustNotInclude('404', notFound, '<textarea')
  mustNotInclude('404', notFound, '<select')
  mustNotInclude('404', notFound, 'gtag')
  mustNotInclude('404', notFound, 'googletagmanager')
  // The SVG namespace of the inline drawings is an identifier, not a request.
  // The fallback script's table holds the career site's addresses (the CV and the experience lead there): targets, not requests. Only the list's own career targets are taken out; every other URL is an error.
  const kulsoCelok = ATIRANYITASOK.filter((a) => kulsoCel(a.to)).map((a) => a.to)
  const external = [...kulsoCelok.reduce((szoveg, cel) => szoveg.split(cel).join(''), notFound).matchAll(/https?:\/\/[^\s"'<>]+/gi)].map((match) => match[0]).filter((url) => url !== 'http://www.w3.org/2000/svg')
  if (external.length > 0) {
    errors.push(`404: unexpected external URL ${JSON.stringify(external)}`)
  }
  if (Buffer.byteLength(notFound, 'utf8') > 16 * 1024) {
    errors.push(`404: file is ${Buffer.byteLength(notFound, 'utf8')} B; keep it small (≤ 16 KB)`)
  }
}

// Every page and every demo carries the shared head snippet (theme before first paint): a template that lost its marker would silently go without it.
// A page with a closed gate (`eles: false` in src/content/oldalak.ts) is not built in the live build and so not expected there.
const ELES_BUILD = process.env.ELES_BUILD === '1'
const jelFejOldalak = [
  ...OLDALAK.filter((o) => oldalElo(o, ELES_BUILD)).map((o) => (o.utvonal === '/' ? 'index.html' : `${o.utvonal.slice(1)}index.html`)),
  'impresszum/index.html',
  'aszf/index.html',
  'adatkezeles/index.html',
  'vasarloi-tajekoztato/index.html',
  ...PAROK.filter((p) => angolElo(p.id, ELES_BUILD)).map((p) => `${p.en.slice(1)}index.html`),
  '404.html',
  'demos/adatgyujto/index.html',
  'demos/kezikonyv/index.html',
  'demos/lapszabaszat/index.html',
  'demos/muszaki-felmeres/index.html',
  'demos/tudaslap/index.html',
  'demos/termekoldal-ellenorzo/index.html',
  'demos/open-dental/index.html',
]
for (const page of jelFejOldalak) {
  const html = read(path.join(dist, page))
  if (html) mustInclude(page, html, 'data-jel-fej')
}

const mainHtmlPath = path.join(dist, 'index.html')
const mainHtml = read(mainHtmlPath)
if (mainHtml) {
  const htmlDir = path.dirname(mainHtmlPath)
  const entryFiles = new Set()
  for (const match of mainHtml.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const tag = match[0]
    const src = tag.match(/\bsrc="([^"]+)"/)?.[1]
    const href = tag.match(/\bhref="([^"]+)"/)?.[1]
    const rel = tag.match(/\brel="([^"]+)"/)?.[1]?.toLowerCase() ?? ''
    const url = src ?? ((rel === 'stylesheet' || rel === 'modulepreload') ? href : null)
    if (!url) continue
    const clean = url.split('?')[0].split('#')[0]
    const file = clean.startsWith('/') ? path.join(dist, clean.slice(1)) : path.join(htmlDir, clean)
    if (fs.existsSync(file)) entryFiles.add(file)
  }
  const banned = [
    'Ez az oldal nem található.',
    'This page could not be found.',
    'Vissza a főoldalra',
    'Hiba 404',
    'Tovább a megrendeléshez',
  ]
  for (const file of entryFiles) {
    const text = fs.readFileSync(file, 'utf8')
    for (const snippet of banned) {
      if (text.includes(snippet)) {
        errors.push(
          `main entry ${path.relative(dist, file)} must not contain 404/redirect copy ${JSON.stringify(snippet)}`,
        )
      }
    }
  }
}

// The module scripts of every built page equal the expected set (scripts/lib/modul-szkriptek.mjs), and no standalone module became a shared chunk.
// The live build (ELES_BUILD=1) leaves out the English pages the owner has not approved (ANGOL_ELES) and a Hungarian page with a closed gate (src/content/oldalak.ts): those pages are not expected, and the English pages count as a language of their own
// (one copy of each standalone script) only when the three app pages are all in, since the standalone scripts are spread over them.
if (fs.existsSync(dist)) {
  const ELES = process.env.ELES_BUILD === '1'
  const nincs = new Set([
    ...PAROK.filter((p) => !angolElo(p.id, ELES)).map((p) => `${p.en.slice(1)}index.html`),
    ...OLDALAK.filter((o) => !oldalElo(o, ELES)).map((o) => `${o.utvonal.slice(1)}index.html`),
  ])
  const vart = new Map([...VART_MODULOK].filter(([rel]) => !nincs.has(rel)))
  const teljesAngol = ['fooldal', 'munkaim', 'csomagok'].every((id) => angolElo(id, ELES))
  errors.push(...ellenorizModulSzkriptek(dist, vart), ...ellenorizChunkok(dist, undefined, teljesAngol ? 2 : 1 + (PAROK.some((p) => angolElo(p.id, ELES)) ? 1 : 0)), ...ellenorizNyelviModulok(dist, undefined, teljesAngol ? ['hu', 'en'] : ['hu']))
}

if (errors.length > 0) {
  console.error('Static pages check failed:\n')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log('Static pages check passed.')

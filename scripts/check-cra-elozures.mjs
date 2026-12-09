// The check of the CRA pre-screening page (/cra-elozures/), run over dist/ after `npm run build` (part of `npm run check` as `check:cra`).
// The page is Hungarian only and sits behind a gate (the `eles` field in src/content/oldalak.ts, the switch CRA_ELOZURES_ELES in src/content/beallitasok.ts):
//   - where the page is part of the build (the preview build always, the live build once the gate is open) it is held to the rules below;
//   - in the live build with the gate closed it must not exist at all: no page, no link to it, no sitemap row.
// Rules for the built page: the head (canonical, title, no noindex), one local module script (the page's own entry, which appends the theme key and the analytics, nothing else), one contact address and
// no form or phone link, the one price from src/data/pricing.ts with its VAT label and no other amount, the wording rules (scripts/lib/cra-szabaly.mjs), no amount in the structured data, and no link from an
// English page. The sources carry no typed amount.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { OLDALAK, oldalElo } from '../src/content/oldalak.ts'
import { latszoSzoveg, szoveghibak } from './lib/cra-szabaly.mjs'
import { amountProblems, grouped, typedPriceLiteral } from './lib/megrendeles-szabaly.mjs'
import { walk } from './lib/walk.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ottbenjamin.hu'
const EMAIL = 'ott.benjamin.ev@ottbenjamin.hu'
const ELES = process.env.ELES_BUILD === '1'
const errors = []
const hibaz = (hol, uzenet) => errors.push(`${hol}: ${uzenet}`)

const oldal = OLDALAK.find((o) => o.id === 'craElozures')
if (!oldal) {
  console.error('src/content/oldalak.ts has no craElozures page.')
  process.exit(1)
}
const rel = (f) => path.relative(dist, f).replaceAll('\\', '/')
const htmlFajlok = walk(dist, (f) => f.endsWith('.html') && !rel(f).startsWith('demos/'))
const pageFile = path.join(dist, oldal.utvonal.slice(1), 'index.html')
const eloKell = oldalElo(oldal, ELES)

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html missing. Run npm run build first.')
  process.exit(1)
}

const sitemap = fs.existsSync(path.join(dist, 'sitemap.xml')) ? fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8') : ''
const sitemapban = sitemap.includes(`<loc>${SITE}${oldal.utvonal}</loc>`)

if (!eloKell) {
  // the live build with a closed gate: the page does not exist
  if (fs.existsSync(pageFile)) hibaz(oldal.utvonal, 'is built although its gate is closed (live build)')
  if (sitemapban) hibaz('sitemap.xml', `lists ${oldal.utvonal} although its gate is closed`)
  for (const f of htmlFajlok) if (fs.readFileSync(f, 'utf8').includes(`href="${oldal.utvonal}`)) hibaz(rel(f), `links ${oldal.utvonal} although its gate is closed`)
  report(`CRA page check passed (live build: the page is not built, as its gate is closed).`)
}

const html = fs.existsSync(pageFile) ? fs.readFileSync(pageFile, 'utf8') : ''
if (!html) {
  hibaz(oldal.utvonal, 'is not built')
  report()
}

const must = (cond, uzenet) => {
  if (!cond) hibaz(oldal.utvonal, uzenet)
}
const darab = (re) => [...html.matchAll(re)].length

// the head
must(html.includes(`<link rel="canonical" href="${SITE}${oldal.utvonal}" />`), 'canonical is missing or wrong')
must(html.includes(`<meta property="og:url" content="${SITE}${oldal.utvonal}" />`), 'og:url is missing or wrong')
must(darab(/rel="canonical"/g) === 1, 'canonical must appear exactly once')
must(/<html lang="hu">/.test(html), 'the page must say lang="hu"')
must(!/<meta\s+name="robots"/i.test(html), 'the page is public and indexable: no robots meta')
must(!/<link\b[^>]*hreflang/i.test(html), 'a Hungarian-only page has no hreflang alternates (its language switch leads to the English home page)')
must(/<title>[^<]*CRA-előszűrés[^<]*<\/title>/.test(html), 'the title must name the service "CRA-előszűrés"')
must(sitemapban, 'is missing from the sitemap')
const fej = html.slice(0, html.indexOf('<body'))
must(!/\d(?:[\d\s .]|&nbsp;)*(?:&nbsp;|[\s ])?Ft\b/.test(fej), 'the head (meta, structured data) must not carry an amount')
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  if (/"(?:offers|price|priceCurrency|makesOffer)"/.test(m[1])) hibaz(oldal.utvonal, 'the structured data must carry no offer or price')
}

// scripts: one local module script, the entry; it appends the theme key and the analytics as standalone files, and no HTML tag names them
const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1])
const kulso = scripts.filter((a) => /\bsrc="/.test(a))
if (kulso.length !== 1 || !/type="module"/.test(kulso[0]) || /src="https?:/.test(kulso[0]) || !/src="\/assets\/craElozures-[\w-]+\.js"/.test(kulso[0])) hibaz(oldal.utvonal, `expected exactly one local module script (the page's own entry), found ${JSON.stringify(kulso)}`)
const belepo = /src="\/assets\/(craElozures-[\w-]+\.js)"/.exec(html)?.[1]
const belepoForras = belepo && fs.existsSync(path.join(dist, 'assets', belepo)) ? fs.readFileSync(path.join(dist, 'assets', belepo), 'utf8') : ''
for (const mod of ['keret', 'meres-futtat']) {
  const epitett = new RegExp(`assets/(${mod}-[\\w-]+\\.js)`).exec(belepoForras)?.[1]
  if (!epitett || !fs.existsSync(path.join(dist, 'assets', epitett))) hibaz(oldal.utvonal, `the page entry must load the standalone ${mod} script (a built file under dist/assets)`)
  else if (html.includes(epitett)) hibaz(oldal.utvonal, `${epitett} must be appended by the entry, not named in the HTML`)
}
for (const mod of ['masolo-futtat', 'vilag-aloldal-futtat', 'mikro-futtat']) if (new RegExp(`assets/${mod}-[\\w-]+\\.js`).test(belepoForras)) hibaz(oldal.utvonal, `the page entry must not load ${mod} (no contact field, no world, no price animation here)`)
must(!/\/assets\/fooldal-/.test(html), 'must not load the home page entry')

// contact: the one address, no form, no phone link
const cimek = [...html.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)].map((m) => m[0])
must(cimek.length > 0, 'no e-mail address found')
for (const cim of new Set(cimek)) if (cim !== EMAIL) hibaz(oldal.utvonal, `unexpected e-mail address ${JSON.stringify(cim)}`)
must(/<main[\s\S]*href="mailto:ott\.benjamin\.ev@ottbenjamin\.hu"[\s\S]*<\/main>/.test(html), 'the contact section must link the business address')
must(!/<form\b|<input\b|<textarea\b|<select\b/i.test(html), 'must not contain a form')
must(!/href="tel:/i.test(html), 'must not carry a phone link')
for (const m of html.matchAll(/href="mailto:[^"]*"/g)) if (m[0] !== `href="mailto:${EMAIL}"`) hibaz(oldal.utvonal, `the mail link must be the plain business address, found ${m[0]}`)

// the price: the one amount of pricing.ts, once, in the rendered grouping, with the VAT label; the page shows no other amount
const pricing = fs.readFileSync(path.join(root, 'src/data/pricing.ts'), 'utf8')
const amounts = pricing.match(/export const AMOUNTS = \{([\s\S]*?)\} as const/)?.[1] ?? ''
const ar = Number(/^\s*craPrescreen:\s*([\d_]+),/m.exec(amounts)?.[1]?.replaceAll('_', ''))
if (!Number.isFinite(ar) || ar <= 0) hibaz('pricing.ts', 'AMOUNTS.craPrescreen is missing')
else {
  const test = html.slice(html.indexOf('<body'))
  const main = test.slice(test.indexOf('<main'), test.indexOf('</main>'))
  for (const p of amountProblems(main, { [ar]: 1 }, oldal.utvonal)) errors.push(p)
  must(main.includes(`<strong class="cra-ar">${grouped(ar)}</strong>`), 'the price must stand in <strong class="cra-ar"> in the rendered grouping')
  must(darab(/AAM \(áfamentes\)/g) === 1, `„AAM (áfamentes)” must appear exactly once beside the price, found ${darab(/AAM \(áfamentes\)/g)}`)
}

// the wording
for (const h of szoveghibak(latszoSzoveg(html))) hibaz(oldal.utvonal, h)
must(!/\balt="[^"]*"/.test(html.slice(html.indexOf('<main'), html.indexOf('</main>'))), 'the page body carries no picture')

// the sample is marked as invented, and the page says what it is not
const szoveg = latszoSzoveg(html)
for (const kell of ['kitalált termék, példa', 'Példa: Wi-Fi-s hőmérséklet-adatgyűjtő (kitalált termék)', 'nem tanúsítás', 'nem jogi tanácsadás']) if (!szoveg.includes(kell)) hibaz(oldal.utvonal, `the text must contain ${JSON.stringify(kell)}`)

// no English page links to it (it has no English twin; its entry links are Hungarian-build only)
for (const f of htmlFajlok.filter((f) => rel(f).startsWith('en/'))) if (fs.readFileSync(f, 'utf8').includes(`href="${oldal.utvonal}`)) hibaz(rel(f), `an English page must not link ${oldal.utvonal}`)

// sources: no typed amount, every price placeholder names a pricing.ts amount
for (const file of ['src/content/cra-elozures.ts', 'src/site/pages/CraElozures.tsx']) {
  const forras = fs.readFileSync(path.join(root, file), 'utf8')
  const literal = typedPriceLiteral(forras)
  if (literal) hibaz(file, `write the price as an {ar:…} placeholder, not a literal (${JSON.stringify(literal)})`)
  for (const m of forras.matchAll(/\{ar:(\w+)\}/g)) if (!new RegExp(`^\\s*${m[1]}:`, 'm').test(amounts)) hibaz(file, `unknown price key ${m[1]}`)
}

report()

function report(vege) {
  if (errors.length > 0) {
    console.error('CRA page check failed:\n')
    for (const e of errors) console.error(`- ${e}`)
    process.exit(1)
  }
  console.log(vege ?? `CRA page check passed (${ELES ? 'live build, gate open' : 'preview build'}).`)
  process.exit(0)
}

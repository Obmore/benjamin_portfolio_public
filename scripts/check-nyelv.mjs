// The language check over dist/ (run after `npm run build`; part of `npm run check` as `check:nyelv`): the site is Hungarian and English, built in two passes (the Hungarian pass, then `vite build --mode en`).
// What it holds together, for every pair of pages in src/content/en/nyelvek.ts (PAROK):
//   1. both pages are built (or, in the live build, only the English pages the owner approved: ANGOL_ELES; an unapproved English page, its hreflang link and its sitemap row must not exist);
//   2. each page says its language right: <html lang>, canonical, og:url, og:locale, the hreflang trio (hu, en, x-default) on both pages, the Open Graph picture, `inLanguage` of the structured data;
//   3. the language pair in the header leads to the other page of the pair (a page without a counterpart leads to the other language's home page);
//   4. the two pages have the same body: the same tags and ids in the same order (spans and the pair itself aside), the same links to the other pages of the site, the same amounts of money;
//   5. the English pages have no Hungarian word in their text (names and quotations in the allowed list, whole elements marked lang="hu" aside), no "Ft" amount and no euro;
//   6. the English scripts (everything the English pages load, the world included) have no Hungarian string literal but the allowed ones (scripts/lib/nyelv-szabaly.mjs, each with its reason);
//   7. the sitemap lists both pages of a pair, each with its alternates;
//   8. no page links to an address of the site that is not built (in the live build an English page the owner has not approved does not exist: links to it must lead to the Hungarian page);
//   9. in the live build, an English page's link to the Hungarian page of a pair whose English page is not approved says so: hreflang="hu" (its word is Hungarian, with lang="hu", where it is a nav link);
//  10. no English page carries an entry marked `data-csak-hu` (the Hungarian build's links to a Hungarian-only page are left out of the pair comparison in 4, and must not exist in English).
// The rules are in scripts/lib/nyelv-szabaly.mjs (unit-tested); what the pages look like to a visitor in the world is checked by e2e/vilag-nyelv.spec.ts.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAROK, angolElo } from '../src/content/en/nyelvek.ts'
import { foundAmounts } from './lib/megrendeles-szabaly.mjs'
import { nyelviFajlok, nyelviOldalak } from './lib/nyelv-nezet.mjs'
import { angolOsszegek, elsoElteres, fejHibak, huCsakElemek, jsMagyarLiteralok, magyarSzavak, olvashatoSzoveg, osszegDarabok, penzHibak, vazSorozat } from './lib/nyelv-szabaly.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ev.ottbenjamin.hu'
const ELES = process.env.ELES_BUILD === '1'
const errors = []

const pageFile = (ut) => path.join(dist, ut.slice(1), 'index.html')
const rel = (f) => path.relative(dist, f).replaceAll('\\', '/')
const hibaz = (hol, uzenet) => errors.push(`${hol}: ${uzenet}`)
const olvas = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null)
const linkek = (html) => [...html.matchAll(/<a\b[^>]*>/gi)].map((m) => ({ tag: m[0], href: /\bhref="([^"]*)"/.exec(m[0])?.[1] ?? null }))
const darab = (html, re) => [...html.matchAll(re)].length

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html missing. Run npm run build first.')
  process.exit(1)
}

const sitemap = olvas(path.join(dist, 'sitemap.xml')) ?? ''
const sitemapSorok = new Map([...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => [/<loc>([^<]+)<\/loc>/.exec(m[1])?.[1], m[1]]))

for (const par of PAROK) {
  const enVan = angolElo(par.id, ELES)
  const statikus = par.id === 'imprint'
  const huHtml = olvas(pageFile(par.hu))
  const enHtml = olvas(pageFile(par.en))
  const hol = `${par.id} (${par.hu} | ${par.en})`

  if (huHtml === null) {
    hibaz(hol, `the Hungarian page ${par.hu} is not built`)
    continue
  }
  if (!enVan) {
    // the live build without the owner's approval: no English page, no link to it, no sitemap row
    if (enHtml !== null) hibaz(hol, `the English page ${par.en} is built although ANGOL_ELES says it is not approved (live build)`)
    if (sitemapSorok.has(`${SITE}${par.en}`)) hibaz(hol, `the sitemap lists ${par.en}, which is not approved`)
    for (const h of fejHibak(huHtml, { nyelv: 'hu', ut: par.hu, par: null, site: SITE, kep: statikus ? null : '/og.png', statikus })) hibaz(`${hol} [hu]`, h)
    if (new RegExp(`href="${par.en.replace(/[/]/g, '\\/')}`).test(huHtml)) hibaz(hol, `the Hungarian page links ${par.en}, which is not approved`)
    continue
  }
  if (enHtml === null) {
    hibaz(hol, `the English page ${par.en} is not built (did the second pass, \`vite build --mode en\`, run?)`)
    continue
  }

  // 2. the head
  for (const h of fejHibak(huHtml, { nyelv: 'hu', ut: par.hu, par, site: SITE, kep: statikus ? null : '/og.png', statikus })) hibaz(`${hol} [hu]`, h)
  for (const h of fejHibak(enHtml, { nyelv: 'en', ut: par.en, par, site: SITE, kep: statikus ? null : '/og-en.png', statikus })) hibaz(`${hol} [en]`, h)
  if (!statikus && !fs.existsSync(path.join(dist, 'og-en.png'))) hibaz(hol, 'dist/og-en.png is missing (public/og-en.png: `node scripts/og-kep.mjs en`)')

  // 3. the language pair
  for (const [nyelv, html, masik] of [['hu', huHtml, par.en], ['en', enHtml, par.hu]]) {
    const csoport = html.match(/<div class="nyelv"[\s\S]*?<\/div>/)?.[0]
    if (!csoport) {
      hibaz(`${hol} [${nyelv}]`, 'no language pair (div.nyelv) in the page')
      continue
    }
    const a = linkek(csoport).filter((l) => /data-nyelv-masik/.test(l.tag))
    if (a.length !== 1) hibaz(`${hol} [${nyelv}]`, `the language pair must hold exactly one link to the other language, found ${a.length}`)
    else if (a[0].href !== masik) hibaz(`${hol} [${nyelv}]`, `the language pair leads to ${a[0].href}, expected ${masik}`)
    else if (/data-nyelv-fooldal/.test(a[0].tag)) hibaz(`${hol} [${nyelv}]`, 'the pair of a page with a counterpart must not be marked data-nyelv-fooldal')
    if (!/aria-current="true"/.test(csoport)) hibaz(`${hol} [${nyelv}]`, 'the language pair marks no current language (aria-current)')
    if (darab(html, /<div class="nyelv"/g) !== 1) hibaz(`${hol} [${nyelv}]`, 'the page must carry exactly one language pair')
  }

  // 4. the same body
  const a = vazSorozat(huHtml)
  const b = vazSorozat(enHtml)
  const elter = elsoElteres(a, b)
  if (elter) hibaz(hol, `the two pages' tags and ids differ (HU ${a.length} tags, EN ${b.length}) from the tag ${elter.index} on: HU "${elter.hu}" | EN "${elter.en}"`)
  for (const masikPar of PAROK) {
    if (!angolElo(masikPar.id, ELES)) continue
    const hu = linkek(huHtml).filter((l) => l.href === masikPar.hu && !/data-nyelv-masik/.test(l.tag)).length
    const en = linkek(enHtml).filter((l) => l.href === masikPar.en && !/data-nyelv-masik/.test(l.tag)).length
    if (hu !== en) hibaz(hol, `links to ${masikPar.id}: the Hungarian page has ${hu} (${masikPar.hu}), the English page ${en} (${masikPar.en})`)
    // a page of one language never links the other language's page of the pair (the language pair excepted)
    const hamis = linkek(enHtml).filter((l) => l.href === masikPar.hu && !/data-nyelv-masik/.test(l.tag)).length
    if (hamis > 0) hibaz(hol, `the English page links the Hungarian ${masikPar.hu} ${hamis} times (use the English page ${masikPar.en})`)
    const hamisHu = linkek(huHtml).filter((l) => l.href === masikPar.en && !/data-nyelv-masik/.test(l.tag)).length
    if (hamisHu > 0) hibaz(hol, `the Hungarian page links the English ${masikPar.en} ${hamisHu} times (use ${masikPar.hu})`)
  }
  const huOsszeg = osszegDarabok(foundAmounts(huHtml).map((x) => x.value))
  const enOsszeg = osszegDarabok(angolOsszegek(enHtml))
  if (JSON.stringify(huOsszeg, Object.keys(huOsszeg).sort()) !== JSON.stringify(enOsszeg, Object.keys(enOsszeg).sort())) hibaz(hol, `the amounts differ: Hungarian page ${JSON.stringify(huOsszeg)} | English page ${JSON.stringify(enOsszeg)} (value: how many times)`)

  // 5. the English page's own words and money
  const szavak = magyarSzavak(olvashatoSzoveg(enHtml))
  if (szavak.size > 0) hibaz(`${hol} [en]`, `Hungarian words in the English text (mark an element lang="hu" if it is Hungarian on purpose, or add the name to ENGEDELYEZETT_SZAVAK with its reason): ${[...szavak].map(([s, n]) => `${s}×${n}`).join(' ')}`)
  for (const h of penzHibak(enHtml)) hibaz(`${hol} [en]`, h)

  // 7. the sitemap
  for (const ut of [par.hu, par.en]) {
    const sor = sitemapSorok.get(`${SITE}${ut}`)
    if (!sor) {
      hibaz(hol, `the sitemap has no row for ${ut}`)
      continue
    }
    for (const [lang, ut2] of [['hu', par.hu], ['en', par.en], ['x-default', par.hu]]) {
      if (!new RegExp(`hreflang="${lang}"[^>]*href="${SITE}${ut2.replace(/[/]/g, '\\/')}"|href="${SITE}${ut2.replace(/[/]/g, '\\/')}"[^>]*hreflang="${lang}"`).test(sor)) hibaz(hol, `the sitemap row of ${ut} has no ${lang} alternate for ${ut2}`)
    }
  }
}

// 5b. the pages that have no counterpart (terms, privacy notice, buyer information, the Hungarian-only CRA page where it is built, 404): their language pair leads to the other language's home page and is marked
const fooldalPar = PAROK.find((p) => p.id === 'fooldal')
if (angolElo('fooldal', ELES)) {
  for (const ut of ['/aszf/', '/adatkezeles/', '/vasarloi-tajekoztato/', '/cra-elozures/']) {
    const html = olvas(pageFile(ut))
    if (!html) continue
    const a = linkek(html.match(/<div class="nyelv"[\s\S]*?<\/div>/)?.[0] ?? '').filter((l) => /data-nyelv-masik/.test(l.tag))
    if (a.length !== 1 || a[0].href !== fooldalPar.en || !/data-nyelv-fooldal/.test(a[0].tag)) hibaz(ut, `its language pair must lead to ${fooldalPar.en} and be marked data-nyelv-fooldal, found ${JSON.stringify(a)}`)
  }
}

// 6. the English scripts
if (nyelviOldalak(dist, 'en').length > 0) {
  const fajlok = nyelviFajlok(dist, 'en')
  const latott = new Map()
  for (const f of [...fajlok.js, ...fajlok.world]) {
    for (const lit of jsMagyarLiteralok(fs.readFileSync(f, 'utf8'))) {
      const kulcs = `${rel(f).replace(/-[\w-]{8}\.js$/, '')}: ${lit}`
      latott.set(kulcs, (latott.get(kulcs) ?? 0) + 1)
    }
  }
  for (const [kulcs] of latott) hibaz('English scripts', `a Hungarian string literal that is not allowed (JS_ENGEDELY in scripts/lib/nyelv-szabaly.mjs): ${JSON.stringify(kulcs)}`)
}

// 8. every link to an address of the site leads to a file that is built
const htmlFajlok = (mappa) => fs.readdirSync(mappa, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? htmlFajlok(path.join(mappa, e.name)) : e.name.endsWith('.html') ? [path.join(mappa, e.name)] : []))
const letezik = (ut) => {
  const f = path.join(dist, decodeURIComponent(ut))
  return ut.endsWith('/') ? fs.existsSync(path.join(f, 'index.html')) : fs.existsSync(f) || fs.existsSync(path.join(f, 'index.html'))
}
for (const f of htmlFajlok(dist)) {
  const html = fs.readFileSync(f, 'utf8')
  for (const { href } of linkek(html)) {
    if (!href || !href.startsWith('/') || href.startsWith('//')) continue
    const ut = href.replace(/[?#].*$/, '')
    if (!letezik(ut)) hibaz(rel(f), `links to ${href}, which is not built`)
  }
}

// 9. the links that leave the language say so
for (const f of htmlFajlok(path.join(dist, 'en'))) {
  const html = fs.readFileSync(f, 'utf8')
  for (const { tag, href } of linkek(html)) {
    if (!href) continue
    const ut = href.replace(/[?#].*$/, '')
    const par = PAROK.find((p) => p.hu === ut && p.id !== 'imprint')
    if (!par || angolElo(par.id, ELES)) continue
    if (!/\bhreflang="hu"/i.test(tag)) hibaz(rel(f), `its link to ${href} leaves the language (the English page is not approved) but has no hreflang="hu": ${tag}`)
  }
}

// 10. an English page carries no entry that exists in the Hungarian build only (`data-csak-hu`: the links to the Hungarian-only CRA page and the CRA sheet of /mernoki/)
for (const f of htmlFajlok(path.join(dist, 'en'))) {
  const elemek = huCsakElemek(fs.readFileSync(f, 'utf8'))
  if (elemek.length > 0) hibaz(rel(f), `an English page must not carry a Hungarian-only entry (data-csak-hu): ${elemek[0]}`)
}

if (errors.length > 0) {
  console.error('Language check failed:\n')
  for (const e of errors) console.error(`- ${e}`)
  process.exit(1)
}
console.log(`Language check passed (${ELES ? 'live build: only the approved English pages' : 'preview build: every English page'}).`)

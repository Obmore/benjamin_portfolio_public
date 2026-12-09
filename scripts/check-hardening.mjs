// Stage 6 hardening check over dist/ (run after `npm run build`): `node scripts/check-hardening.mjs`, part of `npm run check` (`check:hardening`) since stage 6.
// check-budgets.mjs owns the per-file budgets (entry JS, CSS, fonts, world JS 250 KB gzip, world assets 2 MB). This one adds what it does not look at:
//   1. the FIRST LOAD of the home page as a whole (HTML + entry scripts + stylesheets + preloaded fonts, all gzip level 9 except fonts raw) and its estimated time on slow-network models;
//   2. what a visitor downloads when the world opens (first load + world JS + world assets), the music apart: it comes only after the Hang key;
//   3. the world is not in the first load (no tag under /vilag/ in any built page, and the entry script names the connection rules it must keep).
// The limits below are guide marks just above the values measured in stage 6 (see HARDENING_LIMITS). A row over its mark WARNS, it does not fail (owner, 2026-11-30: a spectacular site
// is the goal, sizes are weighed, not obeyed). What fails is functional: the world must not be in the first load, and the connection rules (saveData, effectiveType) must stay in the code.
// `--json` prints the rows as JSON, `--report-only` never fails (for the manual look before stage 6 starts).
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { walk } from './lib/walk.mjs'
import { appendedScripts } from './lib/megrendeles-szabaly.mjs'
import { NYELVEK, nyelviFajlok, nyelviOldalak } from './lib/nyelv-nezet.mjs'
import { HALOZAT_PROFILOK, becsultIdo, formaz, halozatiSzabalyBent, hibak, sor, vilagAzElsoBetoltesben } from './lib/hardening.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const json = process.argv.includes('--json')
const csakJelent = process.argv.includes('--report-only')
// One language per run (`node scripts/check-hardening.mjs [hu|en]`, default hu; `npm run check:hardening` runs both): the site is built in two passes into one dist/, and every row
// is the files ONE language's pages load (scripts/lib/nyelv-nezet.mjs). The marks are the same for both languages.
const NYELV = process.argv.slice(2).find((a) => NYELVEK.includes(a)) ?? 'hu'
const EN = NYELV === 'en'
const FOOLDAL = EN ? 'en/index.html' : 'index.html'
const elotag = EN ? '[en] ' : ''

// Stage 6 (2026-11-30), measured on main aabedc9 + stage 6: first load of / 201.0 KB (205,835 B), slow-3g model 4.9 s. The limits are that plus about 8 % slack, rounded
// (docs/hardening-kezi-lista.md step 1). Warnings only: going over prints OVER and the PR says why. null = report only.
export const HARDENING_LIMITS = {
  firstLoadGzip: 217 * 1024,
  worldOpenTotal: 250 * 1024 + 2 * 1024 * 1024 + 200 * 1024,
  slow3gFirstLoadSeconds: 5.5,
}

const gz = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length
const raw = (file) => fs.statSync(file).size

function attrs(tag) {
  const out = {}
  for (const m of tag.matchAll(/([a-zA-Z_:][\w:.-]*)=(?:"([^"]*)"|'([^']*)')/g)) out[m[1]] = m[2] ?? m[3] ?? ''
  return out
}

function ellenoriz() {
  const htmlPath = path.join(dist, FOOLDAL)
  // the live build (ELES_BUILD=1) builds only the approved English pages (ANGOL_ELES): without the English home page there is nothing to measure
  if (EN && process.env.ELES_BUILD === '1' && !fs.existsSync(htmlPath)) {
    console.log('Hardening check (English pages): skipped, the English home page is not part of this live build.')
    process.exit(0)
  }
  if (!fs.existsSync(htmlPath)) {
    console.error(`dist/${FOOLDAL} missing. Run npm run build first.`)
    process.exit(1)
  }
  const html = fs.readFileSync(htmlPath, 'utf8')
  const abs = (href) => path.join(dist, href.split('?')[0].split('#')[0].replace(/^\//, ''))
  const scripts = new Set()
  const styles = new Set()
  const fonts = new Set()
  // images the page preloads (the server renderer writes one for every <img> without loading="lazy" or fetchPriority="low"): not in the FIRST LOAD sum (calibrated without them), shown on a row of their own
  const kepek = new Set()
  for (const m of html.matchAll(/<script\b[^>]*>/gi)) {
    const a = attrs(m[0])
    if (a.src) scripts.add(abs(a.src))
  }
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0])
    const rel = (a.rel ?? '').toLowerCase()
    if (rel === 'modulepreload' && a.href) scripts.add(abs(a.href))
    if (rel === 'stylesheet' && a.href) styles.add(abs(a.href))
    if (rel === 'preload' && a.as === 'font' && a.href) fonts.add(abs(a.href))
    if (rel === 'preload' && a.as === 'image' && a.href) kepek.add(abs(a.href))
  }
  const hianyzo = [...scripts, ...styles, ...fonts, ...kepek].filter((f) => !fs.existsSync(f))
  if (hianyzo.length) {
    console.error(`Referenced but missing in dist: ${hianyzo.map((f) => path.relative(dist, f)).join(', ')}`)
    process.exit(1)
  }

  // The scripts the page really loads: its entries plus every standalone script they append, followed through their own references (as check-budgets.mjs does); the world is cut off.
  const vilagDirAbs = path.join(dist, 'vilag')
  const io = {
    read: (f) => (path.normalize(f).startsWith(vilagDirAbs + path.sep) ? '' : fs.readFileSync(f, 'utf8')),
    exists: (f) => fs.existsSync(f),
  }
  for (const f of appendedScripts([...scripts], dist, io)) {
    if (!path.normalize(f).startsWith(vilagDirAbs + path.sep)) scripts.add(path.normalize(f))
  }

  const htmlGz = zlib.gzipSync(Buffer.from(html), { level: 9 }).length
  const jsGz = [...scripts].reduce((n, f) => n + gz(f), 0)
  const cssGz = [...styles].reduce((n, f) => n + gz(f), 0)
  const fontRaw = [...fonts].reduce((n, f) => n + raw(f), 0)
  const elsoBetoltes = htmlGz + jsGz + cssGz + fontRaw
  const kepRaw = [...kepek].reduce((n, f) => n + raw(f), 0)

  const vilagDir = path.join(dist, 'vilag')
  const nyelvFajlok = nyelviFajlok(dist, NYELV)
  const vilagFajlok = walk(vilagDir, () => true)
  const osszesVilagJs = vilagFajlok.filter((f) => /^vilag-[\w-]{8}\.js$/.test(path.basename(f)))
  const vilagJs = osszesVilagJs.filter((f) => nyelvFajlok.world.has(path.normalize(f)))
  const vilagJsGz = vilagJs.reduce((n, f) => n + gz(f), 0)
  // The music (src/vilag/hang.ts) is fetched only after the Hang key, never when the world opens: it has its own rows, and the world's own download and its time model leave it out. The total keeps it, as the worst case (the key pressed).
  const vilagEgyebFajlok = vilagFajlok.filter((f) => !osszesVilagJs.includes(f))
  const zeneFajlok = vilagEgyebFajlok.filter((f) => /^zene-[0-9a-f]{8}\.mp3$/.test(path.basename(f)))
  const zeneRaw = zeneFajlok.reduce((n, f) => n + raw(f), 0)
  const vilagEgyeb = vilagEgyebFajlok.filter((f) => !zeneFajlok.includes(f)).reduce((n, f) => n + raw(f), 0)
  const vilagNyitva = elsoBetoltes + vilagJsGz + vilagEgyeb + zeneRaw

  const sorok = [
    sor(elotag + 'Home page HTML (gzip)', htmlGz, null, 'B'),
    sor(elotag + 'Home page scripts incl. appended ones (gzip)', jsGz, null, 'B'),
    sor(elotag + 'Home page stylesheets (gzip)', cssGz, null, 'B'),
    sor(elotag + 'Home page preloaded fonts (raw)', fontRaw, null, 'B'),
    sor(elotag + 'FIRST LOAD of / (sum of the four above)', elsoBetoltes, HARDENING_LIMITS.firstLoadGzip, 'B'),
    sor(elotag + `Home page preloaded images (raw, ${kepek.size} file${kepek.size === 1 ? '' : 's'}; not in the sum, they share the pipe)`, kepRaw, null, 'B'),
    sor(elotag + 'World JS (gzip, lazy)', vilagJsGz, null, 'B'),
    sor(elotag + 'World other files (raw, lazy; the music has its own row)', vilagEgyeb, null, 'B'),
    sor(elotag + 'Music (raw, fetched only after the Hang key)', zeneRaw, null, 'B'),
    sor(elotag + 'Everything a visitor downloads once the world is open, with the music if the Hang key is pressed', vilagNyitva, HARDENING_LIMITS.worldOpenTotal, 'B'),
  ]
  for (const [nev, profil] of Object.entries(HALOZAT_PROFILOK)) {
    sorok.push(sor(elotag + `Estimated first load on ${nev} (model, 2 rounds)`, becsultIdo(elsoBetoltes, profil, 2), nev === 'slow-3g' ? HARDENING_LIMITS.slow3gFirstLoadSeconds : null, 's'))
  }
  sorok.push(sor(elotag + 'Estimated world download on slow-3g (model, after the click)', becsultIdo(vilagJsGz + vilagEgyeb, HALOZAT_PROFILOK['slow-3g'], 1), null, 's'))
  sorok.push(sor(elotag + 'Estimated world download on 2g (model, after the click)', becsultIdo(vilagJsGz + vilagEgyeb, HALOZAT_PROFILOK['2g'], 1), null, 's'))
  sorok.push(sor(elotag + 'Estimated music download on slow-3g (model, after the Hang key)', becsultIdo(zeneRaw, HALOZAT_PROFILOK['slow-3g'], 1), null, 's'))
  sorok.push(sor(elotag + 'Estimated music download on 2g (model, after the Hang key)', becsultIdo(zeneRaw, HALOZAT_PROFILOK['2g'], 1), null, 's'))

  const problemak = []
  const elsoUrlek = [...scripts, ...styles, ...fonts].map((f) => '/' + path.relative(dist, f).split(path.sep).join('/'))
  const vilagBent = vilagAzElsoBetoltesben(elsoUrlek)
  if (vilagBent.length) problemak.push(`the first load of / contains world files: ${vilagBent.join(', ')}`)
  if (vilagJs.length !== 1) problemak.push(`the ${EN ? 'English' : 'Hungarian'} pages name ${vilagJs.length} world files (vilag-<hash>.js), expected exactly one`)
  for (const oldal of nyelviOldalak(dist, NYELV)) {
    if (/<(?:script|link)\b[^>]*\/vilag\//i.test(fs.readFileSync(oldal, 'utf8'))) problemak.push(`${path.relative(dist, oldal)} links the world with a tag`)
  }
  const belepoSzoveg = [...nyelvFajlok.js].map((f) => fs.readFileSync(f, 'utf8')).join('\n')
  const szabaly = halozatiSzabalyBent(belepoSzoveg)
  if (vilagJs.length > 0 && !szabaly.saveData) problemak.push('no built script under assets/ mentions saveData: the save-data rule of the warm-up seems lost')
  if (vilagJs.length > 0 && !szabaly.effectiveType) problemak.push('no built script under assets/ mentions effectiveType: the slow-connection rule of the warm-up seems lost')

  return { sorok, problemak }
}

const { sorok, problemak } = ellenoriz()
const rosszak = hibak(sorok)
if (json) {
  console.log(JSON.stringify({ sorok, problemak }, null, 2))
} else {
  console.log(`\nHardening report, ${EN ? 'English' : 'Hungarian'} pages (gzip level 9 for JS/CSS/HTML, raw bytes for fonts and world assets; times are MODELS, not measurements)\n`)
  console.log('| Row | Value | Limit | Status |')
  console.log('| --- | ---: | ---: | --- |')
  for (const s of sorok) console.log(`| ${s.nev} | ${formaz(s.ertek, s.egyseg)} | ${s.limit === null ? 'report only' : formaz(s.limit, s.egyseg)} | ${s.limit === null ? '-' : s.ok ? 'OK' : 'OVER (warning)'} |`)
  for (const p of problemak) console.error(`PROBLEM: ${p}`)
}
for (const s of rosszak) console.warn(`WARNING: over the guide mark: ${s.nev}. Not a failure; say in the PR why the growth is worth it.`)
if (problemak.length && !csakJelent) {
  console.error('\nHardening check failed.')
  process.exit(1)
}
if (!json) console.log(`\nHardening check passed (${EN ? 'English' : 'Hungarian'} pages).`)

import fs from 'node:fs'
import path from 'node:path'
import { walk } from './walk.mjs'
import { NYELVEK, nyelviFajlok, nyelviOldalak } from './nyelv-nezet.mjs'

// The one place that says which local module scripts each built page carries (in document order, names without Vite's content hash).
// A page that is not listed expects none (demos, redirect stubs): a new page or entry module is added here, in the same change that adds it.
const JOGI_OLDALAK = ['404.html', 'adatkezeles', 'aszf', 'impresszum']
export const VART_MODULOK = new Map([
  // The home page's entry is built as fooldal-<hash>.js (the entry's key).
  ['index.html', ['fooldal']],
  ...JOGI_OLDALAK.map((p) => [p.endsWith('.html') ? p : `${p}/index.html`, ['tema-tar', 'jogi']]),
  // The page entry appends the theme key, the contact end and the analytics as scripts of their own (`?worker&url&megr`): the head carries the entry only.
  ['megrendeles/index.html', ['csomagok']],
  // /munkaim/ (with the former /tapasztalat/ as its "Évek" section): the entry appends the same three standalone scripts and the Rollin scene as a fourth one, appended near the block (`?worker&url&munk`).
  ['munkaim/index.html', ['munkaim']],
  // /cra-elozures/ (Hungarian only, built where its gate is open: src/content/oldalak.ts): the entry appends the theme key and the analytics as scripts of their own (`?worker&url&cra`).
  ['cra-elozures/index.html', ['craElozures']],
  // The English pages (the second build pass, `vite build --mode en`): the same entries, named `en-<page>` after the pass's entry keys. The English imprint is a legal page: its head carries the entry
  // only, and the theme module is a modulepreload there (the English pass shares it between its own entries, the Hungarian legal pages list it as a tag).
  ['en/index.html', ['en-fooldal']],
  ['en/works/index.html', ['en-munkaim']],
  ['en/packages/index.html', ['en-csomagok']],
  ['en/imprint/index.html', ['en-imprint']],
])

// Standalone modules (src/site/<name>-futtat.ts, started by a loader as a script of their own): each is bundled once, as `<name>-futtat-<hash>.js`, and never as a shared chunk named after the module.
// A module shared by page entries would become a chunk with a script tag in every page that uses it; the pages' script lists above are fixed.
export const ONALLO_MODULOK = ['horgony', 'masolo', 'meres', 'rollin', 'retegek', 'mikro', 'vilag-aloldal']
// Chunks that only exist when a module is shared or dynamically imported across entries.
const TILOS_CHUNKOK = [/^preload-helper(?:-|\.)/, /^rolldown-runtime(?:-|\.)/]

const stripHash = (file) => file.replace(/-[\w-]{8}\.js$/, '')

/** The names (without the hash) of a page's `<script type="module" src="…">` tags, in document order. */
export function modulSzkriptek(html) {
  const names = []
  for (const [, attrs] of html.matchAll(/<script\b([^>]*)>/gi)) {
    if (!/\btype="module"/.test(attrs)) continue
    const src = attrs.match(/\bsrc="([^"]*)"/)?.[1]
    if (!src) continue
    names.push(src.startsWith('/assets/') ? stripHash(src.slice('/assets/'.length)) : src)
  }
  return names
}

/** Errors for every built page whose module scripts differ from `vart` (a page that is not listed expects none). */
export function ellenorizModulSzkriptek(dist, vart = VART_MODULOK) {
  const errors = []
  const pages = walk(dist, (f) => f.endsWith('.html') && !path.relative(dist, f).replaceAll('\\', '/').startsWith('demos/'))
  const seen = new Set()
  for (const file of pages) {
    const rel = path.relative(dist, file).replaceAll('\\', '/')
    seen.add(rel)
    const expected = vart.get(rel) ?? []
    const actual = modulSzkriptek(fs.readFileSync(file, 'utf8'))
    if (actual.join(',') !== expected.join(',')) errors.push(`${rel}: module scripts [${actual.join(', ')}], expected [${expected.join(', ')}]`)
  }
  for (const rel of vart.keys()) if (!seen.has(rel)) errors.push(`${rel}: listed in VART_MODULOK but not built`)
  return errors
}

/**
 * Errors for a shared chunk named after a standalone module (anything but its own `<name>-futtat-<hash>.js`), for a missing standalone file, and for the helper chunks.
 * `nyelvSzam` = how many build passes wrote into `dist` (the Hungarian pass, then the English one): each pass writes its own copy of a module whose content differs between the languages,
 * so one to `nyelvSzam` own files are right here; that each language loads exactly one is `ellenorizNyelviModulok`.
 */
export function ellenorizChunkok(dist, onallo = ONALLO_MODULOK, nyelvSzam = 1) {
  const errors = []
  const assets = walk(path.join(dist, 'assets'), (f) => f.endsWith('.js')).map((f) => path.basename(f))
  for (const name of onallo) {
    const own = assets.filter((f) => new RegExp(`^${name}-futtat-[\\w-]{8}\\.js$`).test(f))
    if (own.length < 1 || own.length > nyelvSzam) errors.push(`dist/assets: expected ${nyelvSzam === 1 ? 'exactly one' : `one per language (1 to ${nyelvSzam})`} ${name}-futtat-<hash>.js, found ${own.length}`)
    for (const f of assets) if (f.startsWith(`${name}-`) && !own.includes(f)) errors.push(`dist/assets/${f}: a chunk named after the standalone module "${name}" (shared chunk)`)
  }
  for (const f of assets) if (TILOS_CHUNKOK.some((re) => re.test(f))) errors.push(`dist/assets/${f}: helper chunk (a module is shared or dynamically imported across entries)`)
  return errors
}

/** Errors for a language whose pages do not load exactly one copy of each standalone module (`<name>-futtat-<hash>.js`), found through the pages' own references (scripts/lib/nyelv-nezet.mjs). */
export function ellenorizNyelviModulok(dist, onallo = ONALLO_MODULOK, nyelvek = NYELVEK) {
  const errors = []
  for (const nyelv of nyelvek) {
    if (nyelviOldalak(dist, nyelv).length === 0) {
      errors.push(`dist: no ${nyelv === 'en' ? 'English' : 'Hungarian'} page was built${nyelv === 'en' ? ' (the second pass, `vite build --mode en`, did not run)' : ''}`)
      continue
    }
    const betoltott = [...nyelviFajlok(dist, nyelv).js].map((f) => path.basename(f))
    for (const name of onallo) {
      const db = betoltott.filter((f) => new RegExp(`^${name}-futtat-[\\w-]{8}\\.js$`).test(f)).length
      if (db !== 1) errors.push(`${nyelv} pages: expected exactly one ${name}-futtat-<hash>.js to be loaded, found ${db}`)
    }
  }
  return errors
}

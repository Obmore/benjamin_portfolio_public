// The files of one language in a built dist/. The site is built in two passes into one folder (the Hungarian pass, then `vite build --mode en` for the pages under /en/), and the two passes
// write their own copies of every script and sheet that differs between them (`jel-<hash>.js` twice, `vilag-<hash>.js` twice). A check that adds up "everything under assets/" would add both:
// the checks that budget or count files therefore ask for the files ONE language's pages load, found from the built pages themselves (never by name), followed through the files' own references.
import fs from 'node:fs'
import path from 'node:path'
import { walk } from './walk.mjs'

export const NYELVEK = ['hu', 'en']

/** The language of a built page by its path under dist/: everything under en/ is English, every other page (the demos included) is Hungarian. */
export const oldalNyelve = (rel) => (String(rel).replaceAll('\\', '/').startsWith('en/') ? 'en' : 'hu')

/** The built HTML pages of one language (absolute paths). */
export function nyelviOldalak(dist, nyelv) {
  return walk(dist, (f) => f.endsWith('.html')).filter((f) => oldalNyelve(path.relative(dist, f)) === nyelv)
}

function attrs(tag) {
  const out = {}
  for (const m of tag.matchAll(/([a-zA-Z_:][\w:.-]*)=(?:"([^"]*)"|'([^']*)')/g)) out[m[1]] = m[2] ?? m[3] ?? ''
  return out
}

/** The scripts and sheets a page's own tags name (`<script src>`, modulepreload, stylesheet), as absolute paths in dist/; a file that is not there is returned under `missing`. */
export function oldalFajlai(dist, htmlFile) {
  const html = fs.readFileSync(htmlFile, 'utf8')
  const abs = (href) => path.normalize(href.startsWith('/') ? path.join(dist, href.split('?')[0].split('#')[0].slice(1)) : path.resolve(path.dirname(htmlFile), href.split('?')[0].split('#')[0]))
  const js = new Set()
  const css = new Set()
  for (const m of html.matchAll(/<script\b[^>]*>/gi)) {
    const a = attrs(m[0])
    if (a.src) js.add(abs(a.src))
  }
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0])
    const rel = (a.rel ?? '').toLowerCase()
    if (rel === 'modulepreload' && a.href) js.add(abs(a.href))
    if (rel === 'stylesheet' && a.href) css.add(abs(a.href))
  }
  return { js, css }
}

/**
 * Every script and sheet that one language's pages load, directly or through the references inside the built scripts (static and dynamic imports, the URL strings of appended scripts,
 * a lazily loaded sheet), each once. `world` = the files under dist/vilag/ those scripts name: they are not followed (the world is measured on its own).
 * Returns { js, css, world, missing } as Sets of normalized absolute paths (`missing`: references to files that are not in the build).
 */
export function nyelviFajlok(dist, nyelv) {
  const worldDir = path.join(dist, 'vilag') + path.sep
  const js = new Set()
  const css = new Set()
  const world = new Set()
  const missing = new Set()
  const queue = []
  const felvesz = (set, file) => {
    const f = path.normalize(file)
    if (f.startsWith(worldDir)) {
      if (fs.existsSync(f)) world.add(f)
      else missing.add(f)
      return
    }
    if (!fs.existsSync(f)) {
      missing.add(f)
      return
    }
    if (set.has(f)) return
    set.add(f)
    if (set === js) queue.push(f)
  }
  for (const page of nyelviOldalak(dist, nyelv)) {
    const { js: pj, css: pc } = oldalFajlai(dist, page)
    for (const f of pj) felvesz(js, f)
    for (const f of pc) felvesz(css, f)
  }
  while (queue.length > 0) {
    const file = queue.pop()
    const text = fs.readFileSync(file, 'utf8')
    for (const m of text.matchAll(/["'`]([^"'`\n]+?\.(js|css))(?:\?[^"'`]*)?["'`]/g)) {
      const ref = m[1]
      if (!/^(?:\/|\.{1,2}\/)/.test(ref)) continue
      const target = ref.startsWith('/') ? path.join(dist, ref) : path.resolve(path.dirname(file), ref)
      // a string that only looks like a path (a message, a regular expression) is not a reference: only files that exist count, and only inside dist/
      if (!path.normalize(target).startsWith(dist + path.sep) || !fs.existsSync(target)) continue
      felvesz(m[2] === 'js' ? js : css, target)
    }
  }
  return { js, css, world, missing }
}

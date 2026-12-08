import fs from 'node:fs'

// The English build pass (`vite build --mode en`) reads the site's text from the English twins of the content modules: src/content/en/<x>.ts stands in for src/content/<x>.ts.
// The swap is the whole mechanism: no Hungarian file changes, and a page's bundle holds the text of one language only (nothing of the other language is parsed, shipped or tree-shaken).
// Rules of the twin tree (src/content/en/):
//   - a twin exports everything the Hungarian module exports (the tsc check on the typed twins enforces the shape: scripts/nyelv.test.mjs checks the rest);
//   - a twin takes the parts that are the same in both languages from the Hungarian module (`../x`) and the English parts from its sibling twins (`./x`). Imports made BY a twin are never
//     swapped, so `../x` is always the Hungarian module and `./x` always the English one;
//   - everything outside src/content/en/ that imports src/content/<x> gets the twin when there is one, and the Hungarian module when there is none (a module with no text needs no twin).

const slash = (s) => s.replaceAll('\\', '/')

/**
 * The twin of a resolved module id, or null when the module is not a content module, is itself a twin, or has no twin.
 * `gyoker`: the repo root. `letezik`: file-exists check (injected so the rule can be tested without a disk).
 */
export function ikerUtvonal(feloldott, gyoker, letezik = fs.existsSync) {
  const [fajl, ...lekerdezes] = slash(feloldott).split('?')
  const tartalom = `${slash(gyoker).replace(/\/$/, '')}/src/content/`
  const ikrek = `${tartalom}en/`
  if (!fajl.startsWith(tartalom) || fajl.startsWith(ikrek)) return null
  const iker = `${ikrek}${fajl.slice(tartalom.length)}`
  return letezik(iker) ? [iker, ...lekerdezes].join('?') : null
}

/** The Vite plugin of the English pass (put it first in `plugins`; it needs `enforce: 'pre'` so that it sees the import before any other resolver). */
export function nyelvCsere(gyoker) {
  return {
    name: 'nyelv-csere',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || importer.startsWith('\0') || source.startsWith('\0') || source.startsWith('virtual:')) return null
      if (slash(importer).startsWith(`${slash(gyoker).replace(/\/$/, '')}/src/content/en/`)) return null
      const feloldva = await this.resolve(source, importer, { ...options, skipSelf: true })
      if (!feloldva || feloldva.external) return null
      const iker = ikerUtvonal(feloldva.id, gyoker)
      return iker ? { ...feloldva, id: iker } : null
    },
  }
}

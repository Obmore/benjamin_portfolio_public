// The design system's scales (DESIGN.md, "Betű" and "Vonal"; rules in scripts/lib/skala-szabaly.mjs): fails on any font size or line width of the site's stylesheets that is not a
// token of src/site/rendszer.css, on a token file that leaves the scales, and on a stroke width or font size typed into the markup's SVG. Runs on the sources, before the build.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { walk } from './lib/walk.mjs'
import { jelolesHibak, skalaHibak, tokenHibak } from './lib/skala-szabaly.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rel = (f) => path.relative(root, f).replaceAll('\\', '/')
const TOKEN_FAJL = path.join(root, 'src/site/rendszer.css')

const hibak = [...tokenHibak(fs.readFileSync(TOKEN_FAJL, 'utf8'), rel(TOKEN_FAJL))]
let lapok = 0
for (const fajl of walk(path.join(root, 'src/site'), (f) => f.endsWith('.css'))) {
  if (fajl === TOKEN_FAJL) continue
  lapok++
  hibak.push(...skalaHibak(fs.readFileSync(fajl, 'utf8'), rel(fajl)))
}
for (const fajl of walk(path.join(root, 'src/site'), (f) => /\.(ts|tsx)$/.test(f))) hibak.push(...jelolesHibak(fs.readFileSync(fajl, 'utf8'), rel(fajl)))

if (hibak.length) {
  console.error('Scale check failed:\n')
  for (const h of hibak) console.error(`- ${h}`)
  process.exit(1)
}
console.log(`Scale check passed: ${lapok} stylesheets use only the type and line tokens of src/site/rendszer.css.`)

// Run after `ELES_BUILD=1 npm run build` (without VILAG_PALYAZAT): no file under dist/ may contain a distinctive string of the Pályázat chapter (read from src/content/palyazat.ts as it ships).
// The flag `--elvart-jelen` inverts the expectation (after a normal build every rendered string must be found), which shows the check is not vacuous; not in CI (CI builds without ELES_BUILD, so the chapter is in).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')
const elvartJelen = process.argv.includes('--elvart-jelen')
const KITERJESZTESEK = new Set(['.html', '.js', '.mjs', '.css', '.json', '.xml', '.txt', '.svg', '.webmanifest'])

async function palyazatBetolt() {
  const server = await createServer({
    configFile: false,
    root,
    logLevel: 'warn',
    appType: 'custom',
    resolve: { alias: { '@': path.resolve(root, 'src') } },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const { PALYAZAT, PALYAZAT_VALLALAS_SZUK } = await server.ssrLoadModule('/src/content/palyazat.ts')
    return { PALYAZAT, PALYAZAT_VALLALAS_SZUK }
  } finally {
    await server.close()
  }
}

function fajlokGyujt(dir) {
  if (!fs.existsSync(dir)) return []
  const ki = []
  for (const b of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, b.name)
    if (b.isDirectory()) ki.push(...fajlokGyujt(p))
    else if (b.isFile() && KITERJESZTESEK.has(path.extname(b.name))) ki.push(p)
  }
  return ki.sort()
}

function uEscape(s, upper) {
  let ki = ''
  for (const ch of s) {
    const code = ch.charCodeAt(0)
    if (code > 0x7f) {
      const hex = code.toString(16).padStart(4, '0')
      ki += `\\u${upper ? hex.toUpperCase() : hex.toLowerCase()}`
    } else {
      ki += ch
    }
  }
  return ki
}

function formak(s) {
  return [s, uEscape(s, false), uEscape(s, true)]
}

const fajlok = fajlokGyujt(distDir)
if (fajlok.length === 0) {
  console.error('check-palyazat: dist/ is missing or has no built files to check (build first)')
  process.exitCode = 1
} else {
  const { PALYAZAT, PALYAZAT_VALLALAS_SZUK } = await palyazatBetolt()
  // the bare word "Pályázat" (PALYAZAT.cim) is used elsewhere on the site, so it is not checked
  const ELVART = [
    ...new Set([
      PALYAZAT.ikerCim,
      PALYAZAT.hatar,
      ...PALYAZAT.lapok.map((l) => l.mondat),
      PALYAZAT.level.nev,
      PALYAZAT.vallalas,
    ]),
  ]
  const TILTOTT = [...new Set([...ELVART, PALYAZAT_VALLALAS_SZUK])]
  const olvasott = fajlok.map((f) => ({
    rel: path.relative(distDir, f).replaceAll('\\', '/'),
    tartalom: fs.readFileSync(f, 'utf8'),
  }))
  if (elvartJelen) {
    let hianyzik = false
    for (const s of ELVART) {
      const ff = formak(s)
      const hol = olvasott.filter((f) => ff.some((m) => f.tartalom.includes(m))).map((f) => f.rel)
      if (hol.length > 0) {
        console.log(`check-palyazat: "${s}" found in ${hol.join(', ')}`)
      } else {
        console.error(`check-palyazat: "${s}" NOT found`)
        hianyzik = true
      }
    }
    process.exitCode = hianyzik ? 1 : 0
  } else {
    let talalat = 0
    for (const f of olvasott) {
      for (const s of TILTOTT) {
        if (formak(s).some((m) => f.tartalom.includes(m))) {
          console.error(`check-palyazat: ${f.rel}: "${s}"`)
          talalat++
        }
      }
    }
    if (talalat > 0) {
      console.error(`check-palyazat: ${talalat} Pályázat chapter string match(es) found in dist/`)
      process.exitCode = 1
    } else {
      console.log(`check-palyazat: ${olvasott.length} files under dist/, none contains a string of the Pályázat chapter`)
      process.exitCode = 0
    }
  }
}

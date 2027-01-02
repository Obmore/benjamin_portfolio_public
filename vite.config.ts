import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build as viteBuild, createServer, defineConfig, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { VAT_LABEL, formatHuf, isPriceKey } from './src/data/pricing.ts'
import { insertAt } from './src/site/html-beszuras.ts'
import { tartalomjegyzek } from './src/site/tartalomjegyzek.ts'
import { LAPCSERE_BEKAPCSOLAS, withLapcsereBekapcsolas } from './src/site/lapcsere-fej.ts'
import { TEMA_SZELEKTOR, jelFejResz, tokenErtekek } from './src/site/jel-fej.ts'
import { DEMO_SAV, demoKerettel } from './src/site/visszasav.ts'
import { atiranyitasHibak, atiranyitasOldal, atiranyitasVisszaesesiSzkript } from './src/site/atiranyitas.ts'
import { atiranyitasokEpitesre } from './src/content/atiranyitasok.ts'
import { KERESHETO_DEMOK, OLDALAK, STATIKUS_OLDALAK, oldalElo } from './src/content/oldalak.ts'
import { OLDALAK as OLDALAK_EN, STATIKUS_OLDALAK as STATIKUS_EN } from './src/content/en/oldalak.ts'
import { PAROK, angolElo } from './src/content/en/nyelvek.ts'
import { elesBuild, helyorzok, kapuUzenet } from './scripts/lib/helyorzo-kapu.mjs'
import { nyelvCsere } from './scripts/lib/nyelv-csere.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const SITE = 'https://ev.ottbenjamin.hu'
// Éles build: a Deploy workflow állítja (ELES_BUILD=1). A helyőrző-kapu leállítja a buildet, ha egy oldalon „[KÉRDÉS: …]” maradt.
const ELES = elesBuild()
// The redirect list of this build: the old English addresses fall back to the Hungarian home page while the English home page is not approved (ANGOL_ELES.fooldal).
const ATIRANYITASOK_EPITES = atiranyitasokEpitesre(angolElo('fooldal', ELES))

/** The paper and chrome colours of both themes, read from the token file (the only place the palette is declared). */
const temaErtekekFajlbol = (gyoker: string) => tokenErtekek(fs.readFileSync(path.join(gyoker, 'src/site/fooldal/jel-tokens.css'), 'utf8'))
/** The dark set's values (the head snippet's theme-color for the dark theme). */
const sotetErtekekFajlbol = (gyoker: string) => tokenErtekek(fs.readFileSync(path.join(gyoker, 'src/site/fooldal/jel-tokens.css'), 'utf8'), TEMA_SZELEKTOR.sotet)

// Static pages read their prices from src/data/pricing.ts: {{huf:orderForm}} and {{vat}}.
function pricePlaceholders(): Plugin {
  return {
    name: 'price-placeholders',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const out = html.replace(/\{\{(huf:(\w+)|vat)\}\}/g, (placeholder, _kind: string, key?: string) => {
          if (placeholder === '{{vat}}') return VAT_LABEL.hu
          if (!key || !isPriceKey(key)) throw new Error(`${context.path}: unknown price ${placeholder}`)
          return formatHuf(key, 'hu', '&nbsp;')
        })
        const leftover = out.match(/\{\{[^}]*\}\}/)
        if (leftover) throw new Error(`${context.path}: unresolved placeholder ${leftover[0]}`)
        return out
      },
    },
  }
}

// The demos are self-contained files under public/demos/, which Vite copies as they are (transformIndexHtml never sees
// them). Their built copies get the same opt-in after the build, and the shared head and the return strip (src/site/visszasav.ts); the files under
// public/ stay untouched.
const LAPCSERE_DEMOK = Object.keys(DEMO_SAV)

/** The page-turn opt-in, inline in the head of every built HTML page (source: src/site/lapcsere-fej.ts). */
function lapcsere(angol: boolean): Plugin {
  let outDir = ''
  let buildFailed = false
  return {
    name: 'lapcsere-bekapcsolas',
    transformIndexHtml: { order: 'post', handler: (html) => withLapcsereBekapcsolas(html) },
    buildEnd(error) {
      buildFailed = !!error
    },
    configResolved(config) {
      // Only a real build: the dev server also calls closeBundle when it stops.
      // The English pass writes pages only: the demos were finished by the Hungarian pass.
      outDir = config.command === 'build' && !angol ? path.resolve(config.root, config.build.outDir) : ''
    },
    // closeBundle runs after the bundle is written, and public/ is copied into outDir by then. This is for one-shot builds
    // (`vite build`), not `build --watch`. Vite also calls closeBundle after a failed build: then do nothing, so that a
    // "missing file" error here cannot hide the real one.
    closeBundle: {
      order: 'post',
      handler() {
        if (!outDir || buildFailed) return
        for (const name of LAPCSERE_DEMOK) {
          const file = path.join(outDir, 'demos', name, 'index.html')
          if (!fs.existsSync(file)) throw new Error(`lapcsere: ${file} is missing (copied from public/demos/${name}/index.html)`)
          const html = fs.readFileSync(file, 'utf8')
          const kesz = demoKerettel(html.includes(LAPCSERE_BEKAPCSOLAS) ? html : withLapcsereBekapcsolas(html), name, temaErtekekFajlbol(root))
          if (kesz !== html) fs.writeFileSync(file, kesz)
        }
      },
    },
  }
}

/** A public/demos alatti bemutatók, amelyek ebben a buildben megvannak. */
function bemutatok(): string[] {
  const dir = path.join(root, 'public/demos')
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir).filter((name) => fs.existsSync(path.join(dir, name, 'index.html')))
}

interface RenderModul {
  renderOldal(id: string, epites: { eles: boolean; demok: string[]; ev: number }): { fej: string; test: string }
  renderKeret(jel: string, beallitas?: { eles: boolean; oldal: string }): string
}

// Az oldalak HTML-je build közben készül React-komponensekből (src/site/render.tsx); a böngészőbe
// csak a src/site/main.ts kerül. Fejlesztéskor a dev szerver tölti be a renderelőt, buildkor egy
// rövid életű, beágyazott Vite-szerver.
function oldalak(kiegeszito: Plugin[]): Plugin {
  // A szerver ígéretét tároljuk, nem a szervert: a HTML-bemenetek párhuzamosan renderelődnek, és
  // `??= await createServer()` esetén mind külön szervert indított (2026-11-04: 4 db). Ezek
  // dependencia-optimalizálói ugyanabba a node_modules/.vite/deps mappába neveztek át (Windows:
  // EPERM), és csak az utolsó záródott be.
  let beagyazott: Promise<ViteDevServer> | null = null
  const renderelo = async (server?: ViteDevServer): Promise<RenderModul> => {
    if (server) return (await server.ssrLoadModule('/src/site/render.tsx')) as RenderModul
    beagyazott ??= createServer({
      configFile: false,
      root,
      logLevel: 'warn',
      appType: 'custom',
      plugins: [...kiegeszito, react()],
      define: { __ELES__: JSON.stringify(ELES) },
      resolve: { alias: { '@': path.resolve(root, 'src') } },
      // watch: null – különben a beágyazott szerver fájlfigyelői nyitva tartják a build folyamatát.
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    })
    return (await (await beagyazott).ssrLoadModule('/src/site/render.tsx')) as RenderModul
  }
  return {
    name: 'oldalak',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        // <!--jel-fej--> in the head: the shared head (theme-color metas and the theme snippet, src/site/jel-fej.ts). <!--keret:...--> in the body:
        // the shared header and footer of the hand-written pages (legal pages, 404). <!--oldal:id--> : a whole page rendered from its React component.
        // A part page (the two parts, in either language) also gets the listener for the object hand-off from the home page.
        const atadas = /<!--oldal:(weboldal|mernoki)-->/.test(html)
        let ki = html.includes('<!--jel-fej-->') ? insertAt(html, '<!--jel-fej-->', jelFejResz(temaErtekekFajlbol(root), true, sotetErtekekFajlbol(root), atadas)) : html
        // <!--atiranyitasok--> in the head of 404.html: the fallback script for old spellings, generated from src/content/atiranyitasok.ts.
        if (ki.includes('<!--atiranyitasok-->')) ki = insertAt(ki, '<!--atiranyitasok-->', atiranyitasVisszaesesiSzkript(ATIRANYITASOK_EPITES))
        // <!--toc:Label--> in a legal page: the contents list of the page's own <h2 id="…"> headings (src/site/tartalomjegyzek.ts); the label is the page's own wording.
        ki = ki.replace(/<!--toc:([^>]+?)-->/, (_m, cimke: string) => tartalomjegyzek(ki, cimke))
        const keretek = [...ki.matchAll(/<!--keret:([a-z:]+)-->/g)]
        const jel = ki.match(/<!--oldal:(\w+)-->/)
        if (!jel && keretek.length === 0) return ki
        const modul = await renderelo(ctx.server)
        for (const [jelolo, mit] of keretek) ki = insertAt(ki, jelolo, modul.renderKeret(mit, { eles: ELES, oldal: ctx.path.replace(/index\.html$/, '') }))
        if (!jel) return ki
        const { fej, test } = modul.renderOldal(jel[1], { eles: ELES, demok: bemutatok(), ev: new Date().getFullYear() })
        const kesz = insertAt(insertAt(ki, '<!--oldal-fej-->', fej), jel[0], test)
        // A rendered page holds its list's place as <div class="toc-hely" data-toc="Label"></div> (src/site/pages/CraElozures.tsx): filled from the finished page.
        return kesz.replace(/<div class="toc-hely" data-toc="([^"]+)"><\/div>/, (_m, cimke: string) => tartalomjegyzek(kesz, cimke))
      },
    },
    async closeBundle() {
      const szerver = beagyazott
      beagyazott = null
      // Ha az indítás hibázott, azt a renderelés már jelentette; itt csak a zárás a dolgunk.
      await (await szerver?.catch(() => null))?.close()
    },
  }
}

/**
 * The 3D workbench (src/vilag/index.ts, three.js) is built here as ONE self-contained ES module of its own, `vilag/vilag-<hash>.js` in the output, from a build of its own that no page entry shares
 * anything with: no shared chunk, no new head tag, no script on any page, and nothing counted in the pages' `allJs` (the files are outside `assets/`; scripts/check-budgets.mjs measures them against
 * their own budget). The home page's script (src/site/asztal/asztal.ts) links it by URL in JS (`virtual:vilag-url`), still with no tag and no shared chunk.
 * The module has no top-level side effect: `inditas()` starts it.
 */
let vilagFajl: string | null = null
function vilag(kiegeszito: Plugin[]): Plugin {
  let kimenet: { fileName: string; code: string } | null = null
  return {
    name: 'vilag-csomag',
    apply: 'build',
    async buildStart() {
      const eredmeny = await viteBuild({
        configFile: false,
        root,
        logLevel: 'warn',
        plugins: kiegeszito,
        define: { __ELES__: JSON.stringify(ELES) },
        resolve: { alias: { '@': path.resolve(root, 'src') } },
        build: {
          write: false,
          minify: true,
          lib: { entry: path.resolve(root, 'src/vilag/index.ts'), formats: ['es'], fileName: () => 'vilag/vilag-[hash].js' },
          rollupOptions: { output: { entryFileNames: 'vilag/vilag-[hash].js', codeSplitting: false } },
        },
      })
      const kimenetek = (Array.isArray(eredmeny) ? eredmeny : [eredmeny]).flatMap((r) => ('output' in r ? r.output : []))
      const fajlok = kimenetek.filter((o) => o.type === 'chunk')
      if (kimenetek.length !== 1 || fajlok.length !== 1) throw new Error(`vilag: expected exactly one file, got ${kimenetek.map((o) => o.fileName).join(', ')}`)
      kimenet = { fileName: fajlok[0].fileName, code: fajlok[0].code }
      vilagFajl = kimenet.fileName
    },
    generateBundle() {
      if (!kimenet) throw new Error('vilag: the world was not built')
      this.emitFile({ type: 'asset', fileName: kimenet.fileName, source: kimenet.code })
    },
  }
}

function vilagUrl(): Plugin {
  let command: 'build' | 'serve' | null = null
  let base = '/'
  return {
    name: 'vilag-url',
    configResolved(config) {
      command = config.command
      base = config.base
    },
    resolveId(id) {
      if (id === 'virtual:vilag-url') return '\0virtual:vilag-url'
    },
    load(id) {
      if (id !== '\0virtual:vilag-url') return
      if (command === null) throw new Error('vilagUrl: virtual:vilag-url was loaded before configResolved ran')
      if (command === 'serve') return 'export default "/src/vilag/index.ts"'
      if (!vilagFajl) throw new Error('vilagUrl: virtual:vilag-url was loaded before vilag() built the world file')
      return `export default ${JSON.stringify(base + vilagFajl)}`
    },
  }
}

/** One sitemap row; a page that exists in both languages lists both addresses (and x-default, the Hungarian one) as alternates, on each of the two rows. */
function sitemapSor(utvonal: string): string {
  const par = PAROK.find((p) => p.hu === utvonal || p.en === utvonal)
  const alt = par && angolElo(par.id, ELES)
    ? [['hu', par.hu], ['en', par.en], ['x-default', par.hu]].map(([lang, href]) => `\n    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE}${href}" />`).join('')
    : ''
  return `  <url>\n    <loc>${SITE}${utvonal}</loc>${alt}\n  </url>`
}

function sitemap(): string {
  const sorok: string[] = []
  // The live build lists only the pages that are in it (a page with a closed gate, `eles: false` in src/content/oldalak.ts, is not built).
  for (const oldal of OLDALAK) if (oldalElo(oldal, ELES)) sorok.push(sitemapSor(oldal.utvonal))
  for (const oldal of STATIKUS_OLDALAK) {
    if ('sitemap' in oldal && oldal.sitemap === false) continue
    sorok.push(sitemapSor(oldal.utvonal))
  }
  for (const utvonal of KERESHETO_DEMOK) sorok.push(sitemapSor(utvonal))
  // The English pages of this build (the live build lists only the approved ones).
  for (const oldal of [...OLDALAK_EN, ...STATIKUS_EN]) {
    const par = PAROK.find((p) => p.en === oldal.utvonal)
    if (par && angolElo(par.id, ELES)) sorok.push(sitemapSor(oldal.utvonal))
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sorok.join('\n')}\n</urlset>\n`
}

function walkHtml(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walkHtml(full)
    return entry.name.endsWith('.html') ? [full] : []
  })
}

// A kimenet utómunkája: sitemap az épülő oldalakból, az átirányító oldalak és az éles helyőrző-kapu. (A /cv/ mappa 2026-11-05 óta nincs a repóban;
// a régi címe átirányító oldal, 2026-12-21 óta a karrier-oldal felé, src/content/atiranyitasok.ts.) Az átirányító oldalak csak buildkor készülnek: a dev szervernek nincs.
function kimenet(angol: boolean): Plugin {
  return {
    name: 'kimenet',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        // The English pass has no sitemap, redirect stubs or demos of its own (the Hungarian pass wrote them, and the sitemap lists the English pages too): it only runs the gate below on its pages.
        if (!angol) {
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
          // One static redirect stub per entry of src/content/atiranyitasok.ts.
          const hibak = atiranyitasHibak(ATIRANYITASOK_EPITES)
          // Compared the way the 404 fallback compares: NFC and case-insensitive.
          const egyseges = (s: string) => s.normalize('NFC').toLowerCase().replaceAll('\\', '/')
          const foglalt = new Set(Object.keys(bundle).map(egyseges))
          const publikus = fs.existsSync(path.join(root, 'public')) ? fs.readdirSync(path.join(root, 'public'), { recursive: true, encoding: 'utf8' }).map(egyseges) : []
          for (const a of ATIRANYITASOK_EPITES) {
            const fajl = egyseges(`${a.from.slice(1)}index.html`)
            // A stub must not replace a real page, an HTML entry or a file the public/ folder would copy to the same place.
            if (foglalt.has(fajl) || publikus.includes(fajl) || publikus.includes(egyseges(a.from.slice(1, -1)))) hibak.push(`from ${a.from} collides with a page, an HTML entry or a file under public/`)
          }
          if (hibak.length) this.error(`src/content/atiranyitasok.ts:\n- ${hibak.join('\n- ')}`)
          const ertekek = temaErtekekFajlbol(root)
          const sotet = sotetErtekekFajlbol(root)
          for (const a of ATIRANYITASOK_EPITES) this.emitFile({ type: 'asset', fileName: `${a.from.slice(1)}index.html`, source: atiranyitasOldal(a, ertekek, sotet) })
        }
        if (!ELES) return
        const fajlok = Object.values(bundle)
          .filter((chunk) => chunk.type === 'asset' && chunk.fileName.endsWith('.html'))
          .map((chunk) => ({ utvonal: chunk.fileName, szoveg: String(chunk.type === 'asset' ? chunk.source : '') }))
        if (!angol) {
          for (const file of walkHtml(path.join(root, 'public'))) {
            fajlok.push({ utvonal: path.relative(path.join(root, 'public'), file), szoveg: fs.readFileSync(file, 'utf8') })
          }
        }
        const talalat = helyorzok(fajlok)
        if (talalat.length) this.error(kapuUzenet(talalat))
      },
    },
  }
}

function decodePathname(urlPath: string): string {
  const pathname = urlPath.split('?')[0] ?? '/'
  try {
    return decodeURIComponent(pathname)
  } catch {
    return pathname
  }
}

function fileInside(distRoot: string, candidate: string): string | null {
  const resolved = path.resolve(candidate)
  const rootWithSep = distRoot.endsWith(path.sep) ? distRoot : distRoot + path.sep
  if (resolved !== distRoot && !resolved.startsWith(rootWithSep)) return null
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return null
  return resolved
}

function githubPagesPreview(): Plugin {
  return {
    name: 'github-pages-preview',
    configurePreviewServer(server) {
      const distRoot = path.resolve(root, 'dist')
      return () => {
        server.middlewares.use((req, res, next) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            next()
            return
          }

          const rewritten = decodePathname(req.url ?? '/')
          if (rewritten === '/' || rewritten === '') {
            next()
            return
          }
          const rewrittenFile = fileInside(distRoot, path.join(distRoot, rewritten.replace(/^\/+/, '')))
          if (rewrittenFile) {
            next()
            return
          }

          const incoming = req as typeof req & { originalUrl?: string }
          const original = decodePathname(incoming.originalUrl ?? req.url ?? '/')
          const relative = original.replace(/^\/+/, '').replace(/\/+$/, '')
          if (relative && !relative.split('/').includes('..')) {
            const indexFile = fileInside(distRoot, path.join(distRoot, relative, 'index.html'))
            if (indexFile) {
              res.statusCode = 200
              res.setHeader('Content-Type', 'text/html; charset=utf-8')
              res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(indexFile))
              return
            }
          }

          const notFound = path.join(distRoot, '404.html')
          if (!fs.existsSync(notFound)) {
            next()
            return
          }

          res.statusCode = 404
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(notFound))
        })
      }
    },
  }
}

/** The page entries of one pass: the Hungarian pass builds every page, the English pass (`--mode en`) only the pages of src/content/en/oldalak.ts. */
function bemenetek(angol: boolean): Record<string, string> {
  const be: Record<string, string> = {}
  if (angol) {
    // The live build skips an English page the owner has not approved (src/content/beallitasok.ts, ANGOL_ELES).
    for (const oldal of OLDALAK_EN) if (angolElo(oldal.id, ELES)) be[`en-${oldal.id}`] = path.resolve(root, oldal.sablon)
    for (const oldal of STATIKUS_EN) {
      const par = PAROK.find((p) => p.en === oldal.utvonal)
      if (par && angolElo(par.id, ELES)) be[`en-${par.id}`] = path.resolve(root, oldal.sablon)
    }
    return be
  }
  for (const oldal of OLDALAK) {
    if (oldalElo(oldal, ELES)) be[oldal.id] = path.resolve(root, oldal.sablon)
  }
  be.adatkezeles = path.resolve(root, 'adatkezeles/index.html')
  be.impresszum = path.resolve(root, 'impresszum/index.html')
  be.aszf = path.resolve(root, 'aszf/index.html')
  be.vasarloi = path.resolve(root, 'vasarloi-tajekoztato/index.html')
  // The 404 page is a page of the new system too: built from the root template, written to dist/404.html (every asset by absolute URL).
  be['404'] = path.resolve(root, '404.html')
  return be
}

export default defineConfig(({ mode }) => {
  // The English pass: `vite build --mode en` runs after the Hungarian one into the same dist/ (npm run build). It builds the English pages from the English twins of the content modules
  // (scripts/lib/nyelv-csere.mjs) and writes nothing else: no public/ copy, no sitemap, no redirect stubs, no demo files.
  const angol = mode === 'en'
  const csere = angol ? [nyelvCsere(root)] : []
  return {
    base: '/',
    appType: 'mpa',
    plugins: [...csere, react(), oldalak(csere), lapcsere(angol), pricePlaceholders(), kimenet(angol), vilag(csere), vilagUrl(), githubPagesPreview()],
    worker: { plugins: () => [...csere, vilagUrl()] },
    ...(angol ? { publicDir: false as const } : {}),
    define: { __ELES__: JSON.stringify(ELES) },
    resolve: {
      alias: {
        '@': path.resolve(root, './src'),
      },
    },
    build: {
      ...(angol ? { emptyOutDir: false } : {}),
      // Several page entries (home, /megrendeles/, /munkaim/, legal pages, 404) would share the preload polyfill as a chunk of its own, which every page then
      // loads as a second script; every browser that runs the pages' modules preloads without it.
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: bemenetek(angol),
      },
    },
  }
})

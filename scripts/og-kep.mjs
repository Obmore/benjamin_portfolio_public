// Renders the link-preview picture (public/og.png, 1200 x 630), the home-screen icon (public/apple-touch-icon.png, 180 x 180) and the .ico fallback (public/favicon.ico, 16/32/48 px, for browsers without SVG favicons) from the built home page: the opening's own words and the poster's own dust picture
// (the Jelfutás still, src/site/fooldal/poszter-rajz.ts), painted with the default palette's night tokens (src/site/fooldal/jel-tokens.css, Aranypor dark), with the OB stamp (the header's mark: ink square, paper glyph) at the lower right. Run it after a change of the opening's words or of the default palette:
//   npm run build && node scripts/og-kep.mjs            (then look at both files; they are committed, nothing renders them at build time)
//   npm run build && node scripts/og-kep.mjs en         the English preview picture only (public/og-en.png, from dist/en/index.html: the English opening's own words, the same poster and palette)
// The browser is Playwright's Chromium; on the owner's PC (Smart App Control blocks Playwright's own build) run it with CHANNEL=msedge, in a cloud container with CHROMIUM=<binary path>.
// The words are read from dist/index.html, so the picture cannot drift from the page: the kicker, the three lines of the H1 and the bold first sentence of the subline. Nothing else is typed here.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const olvas = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

const NYELV = process.argv[2] === 'en' ? 'en' : 'hu'
const FOOLDAL = NYELV === 'en' ? 'dist/en/index.html' : 'dist/index.html'
const html = olvas(FOOLDAL)
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'")
const kivesz = (re, nev) => {
  const m = html.match(re)
  if (!m) throw new Error(`${FOOLDAL} has no ${nev}: build first (npm run build)`)
  return m
}
const kicker = decode(kivesz(/<p class="kick">([^<]*)<\/p>/, 'kicker')[1])
const sorok = [...kivesz(/<h1 class="h1"[^>]*>(.*?)<\/h1>/s, 'H1')[1].matchAll(/<span class="l">([^<]*)<\/span>/g)].map((m) => decode(m[1]))
const alcim = decode(kivesz(/<p class="sub"[^>]*><b>([^<]*)<\/b>/, 'subline')[1])
const svg = kivesz(/<svg class="pz-svg".*?<\/svg>/s, 'poster')[0]
// The OB glyph is the favicon's path (public/favicon.svg, id="ob"): one drawing for the header, the favicon and this picture.
const obUt = olvas('public/favicon.svg').match(/<path id="ob"[^>]* d="([^"]+)"/)?.[1]
if (!obUt) throw new Error('public/favicon.svg has no path with id="ob"')

// The night tokens of the default palette: the rule of jel-tokens.css that sets them under data-tema="sotet" (first one).
const sotet = olvas('src/site/fooldal/jel-tokens.css').match(/:root\[data-tema="sotet"\][^{]*\{([^}]*)\}/)?.[1]
if (!sotet) throw new Error('no dark token rule in jel-tokens.css')
const token = (nev) => {
  const m = sotet.match(new RegExp(`--${nev}:\\s*([^;]+);`))
  if (!m) throw new Error(`token --${nev} missing`)
  return m[1].trim()
}
const T = Object.fromEntries(['papir', 'lap', 'oldal', 'tinta', 'tinta-halk', 'jel', 'jel-forro', 'jel-tinta'].map((n) => [n, token(n)]))

// The poster's own paint rules (poszter.css, the .pz- paths and groups) so the picture is the page's own.
const poszterCss = olvas('src/site/fooldal/poszter.css')
  .split('\n')
  .filter((l) => /^\.pz-(svg|boke|finom|n1|n2|sz|t|keret|cellak|feny|vonal)\b/.test(l))
  .join('\n')

const betu = (fajl, csalad, kiegesz) =>
  `@font-face{font-family:"${csalad}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', fajl)).toString('base64')}) format("woff2");font-weight:${kiegesz.suly};font-stretch:${kiegesz.nyujtas};font-display:block}`
const fontok = [
  betu('archivo-latin.woff2', 'Archivo', { suly: '100 900', nyujtas: '62% 125%' }),
  betu('martian-mono-500-latin.woff2', 'Martian Mono', { suly: '500', nyujtas: '100%' }),
  betu('martian-mono-500-latin-ext.woff2', 'Martian Mono', { suly: '500', nyujtas: '100%' }),
  betu('archivo-latin-ext.woff2', 'Archivo', { suly: '100 900', nyujtas: '62% 125%' }),
].join('\n')

const lap = `<!doctype html><html lang="${NYELV}"><head><meta charset="utf-8"><style>
${fontok}
:root{--papir:${T.papir};--tinta:${T.tinta};--tinta-halk:${T['tinta-halk']};--jel:${T.jel};--jel-forro:${T['jel-forro']}}
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;background:var(--papir);overflow:hidden}
body{position:relative;font-family:"Archivo",system-ui,sans-serif;color:var(--tinta)}
${poszterCss}
.pz-svg{position:absolute;left:0;top:-58px;width:1200px;height:440px;overflow:visible}
.pz-svg path,.pz-svg rect{vector-effect:non-scaling-stroke}
.pz-svg path,.pz-svg use{fill:none;stroke-linecap:round;stroke-linejoin:round}
.scrim{position:absolute;inset:300px 0 0;background:linear-gradient(to top,color-mix(in srgb,var(--papir) 92%,transparent) 55%,transparent)}
.szoveg{position:absolute;left:72px;bottom:60px;right:72px}
.kicker{font-family:"Martian Mono",ui-monospace,monospace;font-weight:500;font-size:19px;line-height:26px;letter-spacing:.14em;text-transform:uppercase;color:var(--jel);margin-bottom:18px}
h1{max-width:900px;font-stretch:112%;font-weight:800;font-size:76px;line-height:78px;letter-spacing:-.02em}
.alcim{margin-top:22px;font-size:30px;line-height:38px;font-weight:650}
.cim{position:absolute;right:160px;bottom:62px;font-family:"Martian Mono",ui-monospace,monospace;font-weight:500;font-size:20px;letter-spacing:.06em;color:var(--tinta-halk)}
/* the stamp: the header's mark (ink square, paper glyph), 64 px, right of the domain */
.bely{position:absolute;right:72px;bottom:56px;width:64px;height:64px;display:block}
</style></head><body>${svg}<div class="scrim"></div>
<div class="szoveg"><p class="kicker">${kicker}</p><h1><span style="display:block">${sorok[0]}</span> ${sorok.slice(1).join(' ')}</h1><p class="alcim">${alcim}</p></div>
<p class="cim">ottbenjamin.hu</p>
<svg class="bely" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="var(--tinta)"/><path fill="var(--papir)" d="${obUt}"/></svg></body></html>`

// The home-screen icon is the favicon's mark on the same ground (iOS rounds the corners itself, so the square is opaque).
const ikon = `<!doctype html><html><body style="margin:0;background:${T.papir}">${fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8').replace('width="64" height="64"', 'width="180" height="180"')}</body></html>`

const opts = {}
if (process.env.CHANNEL) opts.channel = process.env.CHANNEL
if (process.env.CHROMIUM) Object.assign(opts, { executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
const browser = await chromium.launch(opts)
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(lap)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(root, NYELV === 'en' ? 'public/og-en.png' : 'public/og.png'), type: 'png' })
  // the home-screen icon and the .ico have no words: they are made once, with the Hungarian picture
  if (NYELV === 'hu') {
    const kicsi = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 })
    await kicsi.setContent(ikon)
    await kicsi.screenshot({ path: path.join(root, 'public/apple-touch-icon.png'), type: 'png' })
    // The .ico fallback (Safari up to 18 has no SVG favicons): the same favicon.svg at 16, 32 and 48 px, packed as PNG entries of one ICO file.
    const meretek = [16, 32, 48]
    const kepek = []
    for (const m of meretek) {
      const ikonLap = await browser.newPage({ viewport: { width: m, height: m }, deviceScaleFactor: 1 })
      await ikonLap.setContent(`<!doctype html><html><body style="margin:0">${fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8').replace('width="64" height="64"', `width="${m}" height="${m}"`)}</body></html>`)
      kepek.push(await ikonLap.screenshot({ type: 'png' }))
      await ikonLap.close()
    }
    const fej = Buffer.alloc(6 + 16 * meretek.length)
    fej.writeUInt16LE(1, 2) // type: icon
    fej.writeUInt16LE(meretek.length, 4)
    let eltolas = fej.length
    meretek.forEach((m, i) => {
      const o = 6 + 16 * i
      fej[o] = m
      fej[o + 1] = m
      fej.writeUInt16LE(1, o + 4) // planes
      fej.writeUInt16LE(32, o + 6) // bits per pixel
      fej.writeUInt32LE(kepek[i].length, o + 8)
      fej.writeUInt32LE(eltolas, o + 12)
      eltolas += kepek[i].length
    })
    fs.writeFileSync(path.join(root, 'public/favicon.ico'), Buffer.concat([fej, ...kepek]))
  }
} finally {
  await browser.close()
}
console.log(NYELV === 'en' ? 'public/og-en.png written' : 'public/og.png, public/apple-touch-icon.png and public/favicon.ico written')

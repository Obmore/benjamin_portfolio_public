// Makes the laptop's screen picture (the home page's web object, scripts/modellek/epit.mjs):
//   scripts/modellek/forras/kepek/kep-weboldal.webp   1520 x 1000, goes onto the laptop's screen quad inside public/vilag/asztal.glb
//   public/work/kepernyo-weboldal-keszul.webp         1520 x 1000, the same picture in the line drawing (the phone and no-3D picture, src/site/asztal/Asztal.tsx)
//
//   CHROMIUM=<browser binary> node scripts/modellek/kepernyo.mjs
//
// The picture shows "the page you get": a browser window with the page's source on the left and the made-up bakery's page on the right (a sample, as its own comment says; the words are
// the ones the picture has always carried). Since 2026-12-16 it is drawn here, as HTML in the page's own fonts, shot by Playwright and encoded as WebP in the browser, so it can be made again
// (before, the file had no source). The colours are the dark navy set of the Cianotípia family, not the page's light tokens: it is a display, an object's own surface, the same on a light
// page and on a dark one (DESIGN.md section 1), with the orange and the blue of the page's two parts.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const font = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}`

const css = `
@font-face{font-family:Archivo;src:url(${font('archivo-latin.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(${font('archivo-latin-ext.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02AF,U+1E00-1EFF}
@font-face{font-family:Mono;src:url(${font('martian-mono-500-latin.woff2')}) format('woff2')}
@font-face{font-family:Mono;src:url(${font('martian-mono-500-latin-ext.woff2')}) format('woff2');unicode-range:U+0150-0151,U+0170-0171}
:root{--ho:#07111F;--sav:#0D1A2C;--vonal:#1B2D47;--tinta:#E5EEF8;--halk:#A8B9CF;--komment:#51647F;--narancs:#FF7A45;--kek:#86B8FF;--gomb-tinta:#1B0C06}
*{box-sizing:border-box;margin:0}
body{font-family:Archivo,sans-serif;color:var(--tinta);overflow:hidden;background:var(--ho)}
.mono{font-family:Mono,monospace}
.sor{position:absolute;left:30px;font-family:Mono,monospace;font-size:19px;line-height:33.3px;white-space:pre;color:var(--halk)}
.k{color:var(--komment)}.t{color:var(--narancs)}.a{color:var(--kek)}.i{color:var(--tinta)}
`
const kod = [
  ['k', '&lt;!-- a jeltől a böngészőig --&gt;'],
  ['', '<span class="t">&lt;header</span> <span class="a">class</span>=<span class="i">"hos"</span><span class="t">&gt;</span>'],
  ['', '  <span class="t">&lt;p</span> <span class="a">class</span>=<span class="i">"kicker"</span><span class="t">&gt;</span>'],
  ['', '    Pékség · Szeged'],
  ['', '  <span class="t">&lt;/p&gt;</span>'],
  ['', '  <span class="t">&lt;h1&gt;</span>Friss kenyér,'],
  ['', '    hajnali négytől.<span class="t">&lt;/h1&gt;</span>'],
  ['', '  <span class="t">&lt;a</span> <span class="a">href</span>=<span class="i">"/rendeles/"</span><span class="t">&gt;</span>'],
  ['', '    Rendelés<span class="t">&lt;/a&gt;</span>'],
  ['', '<span class="t">&lt;/header&gt;</span>'],
  ['k', '/* minta, kitalált pékség */'],
]
const sorok = kod.map(([osztaly, szoveg], i) => `<div class="sor ${osztaly}" style="top:${92 + i * 33.3}px">${szoveg}</div>`).join('')
const html = `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div style="width:1520px;height:1000px;position:relative;background:var(--ho)">
  <div style="position:absolute;left:0;top:0;width:1520px;height:56px;background:var(--sav);border-bottom:1px solid var(--vonal)">
    <div style="position:absolute;left:21px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:46px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:71px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:115px;top:11px;width:1383px;height:33px;border-radius:9px;background:var(--ho)"></div>
    <div class="mono" style="position:absolute;left:131px;top:17px;font-size:15.4px;line-height:22px;color:var(--halk)">ev.ottbenjamin.hu · weboldal készül</div>
  </div>
  <div style="position:absolute;left:599px;top:56px;width:1px;height:944px;background:var(--vonal)"></div>
  <div style="position:absolute;left:600px;top:56px;width:920px;height:944px;background:radial-gradient(ellipse 620px 520px at 88% 8%, rgba(255,122,69,.13), rgba(255,122,69,0) 70%)"></div>
  ${sorok}
  <div style="position:absolute;left:30px;top:465px;width:11px;height:21px;background:var(--narancs)"></div>
  <div class="mono" style="position:absolute;left:665px;top:124px;font-size:15px;letter-spacing:.1em;font-weight:700;color:var(--narancs)">PÉKSÉG · SZEGED</div>
  <div style="position:absolute;left:663px;top:168px;font-weight:700;font-stretch:108%;font-size:82px;line-height:78px;letter-spacing:-.012em;white-space:nowrap">Friss kenyér,<br>hajnali négytől.</div>
  <div style="position:absolute;left:664px;top:349px;font-size:24px;line-height:35px;color:var(--halk)">Rendeljen este, reggel hét órakor<br>átveheti.</div>
  <div style="position:absolute;left:664px;top:458px;width:193px;height:66px;border-radius:33px;background:var(--narancs);color:var(--gomb-tinta);font-weight:700;font-size:22px;line-height:66px;text-align:center">Rendelés →</div>
</div>`

const bongeszo = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
const lap = await bongeszo.newPage({ viewport: { width: 1520, height: 1000 }, deviceScaleFactor: 1 })
await lap.setContent(html)
await lap.evaluate(() => document.fonts.ready)
const png = await lap.screenshot()
const webp = await lap.evaluate(async ({ b64 }) => {
  const img = new Image()
  img.src = `data:image/png;base64,${b64}`
  await img.decode()
  const c = document.createElement('canvas')
  c.width = 1520
  c.height = 1000
  c.getContext('2d').drawImage(img, 0, 0)
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9))
  const buf = new Uint8Array(await blob.arrayBuffer())
  let s = ''
  for (const x of buf) s += String.fromCharCode(x)
  return btoa(s)
}, { b64: png.toString('base64') })
await bongeszo.close()

for (const ut of ['scripts/modellek/forras/kepek/kep-weboldal.webp', 'public/work/kepernyo-weboldal-keszul.webp']) {
  fs.writeFileSync(path.join(root, ut), Buffer.from(webp, 'base64'))
  console.log(`${ut}: ${(fs.statSync(path.join(root, ut)).size / 1024).toFixed(1)} KiB`)
}

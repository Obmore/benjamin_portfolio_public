// Makes the laptop's screen pictures, 1520 x 1000 each:
//   pekseg    scripts/modellek/forras/kepek/kep-weboldal.webp   on the laptop's screen quad inside public/vilag/asztal.glb (scripts/modellek/epit.mjs): the Weboldal page's still, and the scene
//                                                               when it flies there
//   meres     public/work/kepernyo-meres.webp                   the home page's laptop, in the line drawing (Asztal.tsx) and over the model's picture in the 3D scene
//   meres-en  public/work/kepernyo-meres-en.webp                the same on the English page
//
//   CHROMIUM=<browser binary> node scripts/modellek/kepernyo.mjs [name ...]      (all of them without a name)
//
// A picture shows "the page you get": a browser window with the page's source on the left and the page on the right. `pekseg`: a made-up bakery's page (a sample, as its own comment says).
// `meres` (2026-12-30, the owner's pick): the page that reads the plotter, so that it shows why the two machines are joined; what changes on it is drawn over it (src/site/asztal/kepernyo.ts).
// Drawn here as HTML in the page's own fonts, shot by Playwright and encoded as WebP in the browser, so they can be made again. The colours are the dark navy set of the Cianotípia family, not the
// page's light tokens: it is a display, an object's own surface, the same on a light page and on a dark one (DESIGN.md section 1), with the orange and the blue of the page's two parts.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { ELO } from '../../src/site/asztal/kepernyo.ts'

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
const nev = (sz) => `<span class="t">${sz}</span>`
const kek = (sz) => `<span class="a">${sz}</span>`
const vil = (sz) => `<span class="i">${sz}</span>`
/** The window: its address, the source on the left (at most 11 rows; the caret stands under the last one), the page on the right. */
const ablak = ({ cim, kod, oldal }) => {
  const sorok = kod.map(([osztaly, szoveg], i) => `<div class="sor ${osztaly}" style="top:${92 + i * 33.3}px">${szoveg}</div>`).join('')
  return `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div style="width:1520px;height:1000px;position:relative;background:var(--ho)">
  <div style="position:absolute;left:0;top:0;width:1520px;height:56px;background:var(--sav);border-bottom:1px solid var(--vonal)">
    <div style="position:absolute;left:21px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:46px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:71px;top:20px;width:14px;height:14px;border-radius:50%;background:var(--komment)"></div>
    <div style="position:absolute;left:115px;top:11px;width:1383px;height:33px;border-radius:9px;background:var(--ho)"></div>
    <div class="mono" style="position:absolute;left:131px;top:17px;font-size:15.4px;line-height:22px;color:var(--halk)">${cim}</div>
  </div>
  <div style="position:absolute;left:599px;top:56px;width:1px;height:944px;background:var(--vonal)"></div>
  ${sorok}
  <div style="position:absolute;left:30px;top:${Math.round(98.7 + kod.length * 33.3)}px;width:11px;height:21px;background:var(--narancs)"></div>
  ${oldal}
</div>`
}

// ---- the bakery's page: the Weboldal page's still
const pekseg = ablak({
  cim: 'ev.ottbenjamin.hu · weboldal készül',
  kod: [
    ['k', '&lt;!-- a jeltől a böngészőig --&gt;'],
    ['', `${nev('&lt;header')} ${kek('class')}=${vil('"hos"')}${nev('&gt;')}`],
    ['', `  ${nev('&lt;p')} ${kek('class')}=${vil('"kicker"')}${nev('&gt;')}`],
    ['', '    Pékség · Szeged'],
    ['', `  ${nev('&lt;/p&gt;')}`],
    ['', `  ${nev('&lt;h1&gt;')}Friss kenyér,`],
    ['', `    hajnali négytől.${nev('&lt;/h1&gt;')}`],
    ['', `  ${nev('&lt;a')} ${kek('href')}=${vil('"/rendeles/"')}${nev('&gt;')}`],
    ['', `    Rendelés${nev('&lt;/a&gt;')}`],
    ['', nev('&lt;/header&gt;')],
    ['k', '/* minta, kitalált pékség */'],
  ],
  oldal: `<div style="position:absolute;left:600px;top:56px;width:920px;height:944px;background:radial-gradient(ellipse 620px 520px at 88% 8%, rgba(255,122,69,.13), rgba(255,122,69,0) 70%)"></div>
  <div class="mono" style="position:absolute;left:665px;top:124px;font-size:15px;letter-spacing:.1em;font-weight:700;color:var(--narancs)">PÉKSÉG · SZEGED</div>
  <div style="position:absolute;left:663px;top:168px;font-weight:700;font-stretch:108%;font-size:82px;line-height:78px;letter-spacing:-.012em;white-space:nowrap">Friss kenyér,<br>hajnali négytől.</div>
  <div style="position:absolute;left:664px;top:349px;font-size:24px;line-height:35px;color:var(--halk)">Rendeljen este, reggel hét órakor<br>átveheti.</div>
  <div style="position:absolute;left:664px;top:458px;width:193px;height:66px;border-radius:33px;background:var(--narancs);color:var(--gomb-tinta);font-weight:700;font-size:22px;line-height:66px;text-align:center">Rendelés →</div>`,
})

// ---- the plotter's reading: the home page. The source is the page's real way: read the answer, check its CRC (the CRC of a whole good message is 0), show the value or keep the last one. The reading
// itself, the line under it and the curve are not on the picture (src/site/asztal/kepernyo.ts, ELO). The rows of the two languages are equally long: epul.ts knows one length for each.
const { gorbe } = ELO
const meres = ({ cim, elso, utolso, nevek }) =>
  ablak({
    cim,
    kod: [
      ['k', `// ${elso}`],
      ['', `${nev('const')} b = ${nev('await')} port.${kek('read')}(${vil('7')})`],
      ['', `${nev('if')} (${kek('crc16')}(b) === ${vil('0')}) {`],
      ['', `  temp = (b[${vil('3')}] &lt;&lt; ${vil('8')} | b[${vil('4')}]) / ${vil('10')}`],
      ['', `  chart.${kek('add')}(temp)`],
      ['', `} ${nev('else')} {`],
      ['', `  chart.${kek('hold')}()`],
      ['', '}'],
      ['k', `// ${utolso}`],
    ],
    oldal: `<div style="position:absolute;left:660px;top:104px;font-weight:600;font-size:50px;line-height:60px;color:var(--halk);white-space:nowrap">${nevek}</div>
  ${[0, 1, 2].map((i) => `<div style="position:absolute;left:${gorbe.x}px;top:${gorbe.y + (i * gorbe.h) / 2}px;width:${gorbe.w}px;height:${i === 2 ? 4 : 2}px;background:var(--${i === 2 ? 'komment' : 'vonal'})"></div>`).join('')}`,
  })

const KEPEK = {
  pekseg: [pekseg, 'scripts/modellek/forras/kepek/kep-weboldal.webp'],
  meres: [meres({ cim: 'ev.ottbenjamin.hu/mernoki/', elso: 'a jeltől a böngészőig', utolso: 'minta: a motor kitalált', nevek: 'A motor hőmérséklete' }), 'public/work/kepernyo-meres.webp'],
  'meres-en': [meres({ cim: 'ev.ottbenjamin.hu/en/engineering/', elso: 'signal to the browser', utolso: 'sample, simulated motor', nevek: 'Motor temperature' }), 'public/work/kepernyo-meres-en.webp'],
}
const kert = process.argv.slice(2)

const bongeszo = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
const lap = await bongeszo.newPage({ viewport: { width: 1520, height: 1000 }, deviceScaleFactor: 1 })
for (const [html, ut] of Object.entries(KEPEK).filter(([k]) => !kert.length || kert.includes(k)).map(([, v]) => v)) {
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
  fs.writeFileSync(path.join(root, ut), Buffer.from(webp, 'base64'))
  console.log(`${ut}: ${(fs.statSync(path.join(root, ut)).size / 1024).toFixed(1)} KiB`)
}
await bongeszo.close()

// Makes the machine's data plate picture (the home page's engineering object, scripts/modellek/gep.mjs):
//   scripts/modellek/forras/kepek/gepcimke.webp   1120 x 720, goes onto the machine's plate quad inside public/vilag/asztal.glb (epit.mjs)
//   public/work/gepcimke.webp                     700 x 450, the same plate in the line drawing (the phone and no-3D picture, src/site/asztal/rajz.ts)
//
//   CHROMIUM=<browser binary> node scripts/modellek/gepcimke.mjs
//
// The plate is drawn as HTML in the page's own fonts. It is a dark display (the colours below are the dark navy set of the Cianotípia family, not the page's light tokens: an object's own surface,
// the same on a light page and on a dark one; DESIGN.md section 1; the QR is dark on a light square, as a reader wants it), shot by Playwright and re-encoded as WebP
// in the browser, so nothing beyond the repository's dev dependencies is needed. The QR code is a real one: the vendored generator of the QR manual demo
// (public/demos/kezikonyv/qrcode-generator.min.js, MIT) encodes the demo's own address, so scanning the machine on the home page opens the QR manual demo.
// The words on the plate are a draft until the owner approves them (the title is the door's own word, "gépkönyv"); the field lines are bars, not invented data.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
// the generator is a UMD file in a "type": "module" package, so it is run as a script with its own `module` (a plain require would treat it as an ES module)
const qrModul = { exports: {} }
vm.runInNewContext(fs.readFileSync(path.join(root, 'public/demos/kezikonyv/qrcode-generator.min.js'), 'utf8'), { module: qrModul, exports: qrModul.exports })
const qrcode = qrModul.exports
const CIM = 'https://ev.ottbenjamin.hu/demos/kezikonyv/'

const font = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}`

const qr = qrcode(0, 'M')
qr.addData(CIM)
qr.make()
const n = qr.getModuleCount()
let modulok = ''
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) modulok += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`
const QR_PX = 560
const qrSvg = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" width="${QR_PX}" height="${QR_PX}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#EEF1EF"/><g fill="#0A1A33">${modulok}</g></svg>`

const css = `
@font-face{font-family:Archivo;src:url(${font('archivo-latin.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(${font('archivo-latin-ext.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02AF,U+1E00-1EFF}
@font-face{font-family:Mono;src:url(${font('martian-mono-500-latin.woff2')}) format('woff2')}
:root{--papir-2:#0D1A2C;--tinta:#E5EEF8;--halk:#A8B9CF;--sraff:#5A7090;--cian:#86B8FF}
*{box-sizing:border-box;margin:0}
body{font-family:Archivo,sans-serif;color:var(--tinta);overflow:hidden;background:var(--papir-2)}
.mono{font-family:Mono,monospace}
.mezo{position:absolute;left:92px;width:640px}
`
const sorok = [0, 1, 2, 3]
  .map(
    (k) => `<div class="mezo" style="top:${284 + k * 122}px">
      <div style="width:${150 + ((k * 53) % 110)}px;height:20px;background:var(--halk);opacity:.85"></div>
      <div style="margin-top:34px;border-bottom:2px solid var(--sraff)"></div>
      <div style="position:absolute;left:0;top:60px;width:${300 + ((k * 97) % 260)}px;height:26px;background:var(--tinta);opacity:.92"></div>
    </div>`,
  )
  .join('')
const html = `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div style="width:1400px;height:900px;position:relative;background:var(--papir-2)">
  <div style="position:absolute;inset:26px;border:4px solid var(--halk)"></div>
  <div style="position:absolute;inset:44px;border:1.5px solid var(--sraff)"></div>
  <div style="position:absolute;left:92px;top:84px;font-weight:700;font-stretch:108%;font-size:92px;letter-spacing:-.01em">Gépkönyv</div>
  <div class="mono" style="position:absolute;right:92px;top:100px;font-size:34px;color:var(--cian)">M-02</div>
  <div class="mezo" style="top:236px;border-top:3px solid var(--tinta)"></div>
  ${sorok}
  <div style="position:absolute;right:92px;top:176px">${qrSvg}</div>
  <div style="position:absolute;right:92px;top:176px;width:${QR_PX}px;height:${QR_PX}px;border:3px solid var(--cian);transform:translate(14px,14px)"></div>
  <div class="mezo" style="bottom:70px;display:flex;align-items:center;gap:18px"><div style="flex:1;border-top:2px solid var(--cian)"></div><div class="mono" style="font-size:26px;color:var(--cian)">01</div></div>
</div>`

const bongeszo = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
const lap = await bongeszo.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })
await lap.setContent(html)
await lap.evaluate(() => document.fonts.ready)
const png = await lap.screenshot()
// the same page encodes the WebP files (the page is shot at 1400 x 900 and scaled down: 1120 x 720 for the model, 700 x 450 for the drawing)
const webp = await lap.evaluate(async ({ b64 }) => {
  const img = new Image()
  img.src = `data:image/png;base64,${b64}`
  await img.decode()
  const kodol = async (w, h, q) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 0, 0, w, h)
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q))
    const buf = new Uint8Array(await blob.arrayBuffer())
    let s = ''
    for (const x of buf) s += String.fromCharCode(x)
    return btoa(s)
  }
  return { nagy: await kodol(1120, 720, 0.92), kicsi: await kodol(700, 450, 0.92) }
}, { b64: png.toString('base64') })
await bongeszo.close()

const nagy = path.join(here, 'forras/kepek/gepcimke.webp')
const kicsi = path.join(root, 'public/work/gepcimke.webp')
fs.writeFileSync(nagy, Buffer.from(webp.nagy, 'base64'))
fs.writeFileSync(kicsi, Buffer.from(webp.kicsi, 'base64'))
console.log(`QR ${n} x ${n} modules for ${CIM}`)
console.log(`${path.relative(root, nagy)}: ${(fs.statSync(nagy).size / 1024).toFixed(1)} KiB`)
console.log(`${path.relative(root, kicsi)}: ${(fs.statSync(kicsi).size / 1024).toFixed(1)} KiB`)

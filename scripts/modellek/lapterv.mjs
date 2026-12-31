// Makes the plotter's sheet picture (the home page's engineering object, scripts/modellek/plotter.mjs):
//   scripts/modellek/forras/kepek/lapterv.webp   1400 x 990, goes onto the sheet quad inside public/vilag/asztal.glb (epit.mjs)
//   public/work/lapterv.webp                     700 x 495, the same sheet in the line drawing (the phone and no-3D picture, src/site/asztal/rajz.ts)
//   public/work/lapterv-en-2x.webp, lapterv-en.webp   the same two with English words, for the English pages (src/site/asztal/nyelvi-kep.ts)
//
//   CHROMIUM=<browser binary> node scripts/modellek/lapterv.mjs [hu|en]      (both without a language)
//
// The sheet is a small software system plan, the engineering part's work in one picture: a machine, its data, a screen, joined by two arrows ("Gép -> Adat -> Felület").
// It is paper on the desk, so it is light on a light page and on a dark one (an object's own surface, DESIGN.md section 1), drawn in the light Cianotípia ink, its edge a frame
// in the ink so that the sheet stands off the page paper (at 1x the edge is above 3:1 against the light paper). On the home page the pen draws the plan (src/site/asztal/epul.ts):
// the picture holds it finished (the still form), the page covers it with the sheet's own blank paper until the pen has passed; the frame, the machine and the title block stay. The words: the text PR of 2026-12-22,
// approved by its merge; "minta" says that the plan is a sample, not a client's.
// SVG in the page's own fonts, shot by Playwright and encoded as WebP in the browser, so nothing beyond the repository's dev dependencies is needed.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { LAP } from './plotter.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const font = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}`

// the light Cianotípia tokens (src/site/fooldal/jel-tokens.css): the sheet (--lap), the ink, the label grey, the hatch grey, the engineering part's blue
const PAPIR = '#F9FBFA', TINTA = '#0A1A33', CIMKE = '#54667C', SRAFF = '#78899E', KEK = '#1D46B8'
const { x0, x1, y, vastag, fej } = LAP.nyil
// the strokes are thick for a picture: on the home page the sheet is about 220 px wide at 1x (a sixth of this picture across) and, lying flat, about 22 picture rows to a screen
// row, so the arrows' horizontal shafts are 40 here to make 2 rows there (the reviews of 2026-12-17: at 9 and at 18 the shaft beaded under 3:1); an arrow's line stops short of its
// head's tip, so that its round cap stays inside the head; the last arrow starts clear of the data drum's edge (x 827), so the strip that hides it leaves the drum whole
const css = `
@font-face{font-family:Archivo;src:url(${font('archivo-latin.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(${font('archivo-latin-ext.woff2')}) format('woff2');font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02AF,U+1E00-1EFF}
@font-face{font-family:Mono;src:url(${font('martian-mono-500-latin.woff2')}) format('woff2')}
*{box-sizing:border-box;margin:0}
body{overflow:hidden;background:${PAPIR}}
`
const SZAVAK = {
  hu: { betu: 76, cim: 'Rendszerterv · minta', lap: 'Lap 1/1', elemek: ['Gép', 'Adat', 'Felület'] },
  // (a little smaller: "Machine" must end before the band the pen draws, epul.ts TERV.x0)
  en: { betu: 70, cim: 'System plan · sample', lap: 'Sheet 1/1', elemek: ['Machine', 'Data', 'Interface'] },
}
const html = (S) => `<!doctype html><meta charset="utf-8"><style>${css}</style>
<svg width="${LAP.w}" height="${LAP.h}" viewBox="0 0 ${LAP.w} ${LAP.h}" style="display:block;background:${PAPIR}" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <rect x="8" y="8" width="${LAP.w - 16}" height="${LAP.h - 16}" stroke="${TINTA}" stroke-width="16"/>
  <g stroke="${TINTA}" stroke-width="4">
    <line x1="365" y1="30" x2="365" y2="54"/><line x1="700" y1="30" x2="700" y2="54"/><line x1="1035" y1="30" x2="1035" y2="54"/>
    <line x1="30" y1="340" x2="54" y2="340"/><line x1="30" y1="650" x2="54" y2="650"/>
  </g>
  <g stroke="${TINTA}" stroke-width="7"><rect x="740" y="756" width="630" height="204"/><line x1="740" y1="838" x2="1370" y2="838"/><line x1="1130" y1="838" x2="1130" y2="960"/></g>
  <text x="766" y="815" font-family="Archivo" font-weight="700" font-size="50" fill="${TINTA}">${S.cim}</text>
  <text x="766" y="918" font-family="Mono" font-size="40" fill="${CIMKE}">${S.lap}</text>
  <text x="1344" y="918" font-family="Mono" font-size="42" fill="${KEK}" text-anchor="end">M-02</text>
  <g stroke="${TINTA}" stroke-width="14">
    <rect x="120" y="250" width="260" height="250" rx="10"/>
    <circle cx="200" cy="420" r="46"/>
    <rect x="270" y="290" width="80" height="60"/>
    <line x1="120" y1="540" x2="380" y2="540"/>
  </g>
  <g stroke="${SRAFF}" stroke-width="8"><line x1="270" y1="400" x2="350" y2="400"/><line x1="270" y1="440" x2="350" y2="440"/></g>
  <g stroke="${TINTA}" stroke-width="14">
    <ellipse cx="700" cy="270" rx="120" ry="38"/>
    <path d="M580 270 V490 A120 38 0 0 0 820 490 V270"/>
    <path d="M580 345 A120 38 0 0 0 820 345 M580 420 A120 38 0 0 0 820 420" stroke-width="9"/>
  </g>
  <g stroke="${TINTA}" stroke-width="14">
    <rect x="1010" y="230" width="290" height="270" rx="10"/>
    <line x1="1010" y1="290" x2="1300" y2="290"/>
  </g>
  <g fill="${TINTA}"><circle cx="1042" cy="260" r="9"/><circle cx="1070" cy="260" r="9"/><circle cx="1098" cy="260" r="9"/></g>
  <g stroke="${KEK}" stroke-width="14"><polyline points="1040,460 1100,410 1160,430 1220,350 1270,370"/></g>
  <g stroke="${SRAFF}" stroke-width="8"><line x1="1040" y1="330" x2="1180" y2="330"/></g>
  <g stroke="${KEK}" stroke-width="${vastag}"><line x1="412" y1="${y}" x2="${560 - 55}" y2="${y}"/><line x1="${x0}" y1="${y}" x2="${x1 - 55}" y2="${y}"/></g>
  <path d="M560 ${y} l-${fej.l} -${fej.f} v${2 * fej.f} z M${x1} ${y} l-${fej.l} -${fej.f} v${2 * fej.f} z" fill="${KEK}"/>
  <g font-family="Archivo" font-weight="600" font-size="${S.betu}" fill="${TINTA}" text-anchor="middle">
    <text x="250" y="640">${S.elemek[0]}</text><text x="700" y="640">${S.elemek[1]}</text><text x="1155" y="640">${S.elemek[2]}</text>
  </g>
</svg>`

const bongeszo = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
const lap = await bongeszo.newPage({ viewport: { width: LAP.w, height: LAP.h }, deviceScaleFactor: 1 })
const FAJLOK = {
  hu: [path.join(here, 'forras/kepek/lapterv.webp'), path.join(root, 'public/work/lapterv.webp')],
  en: [path.join(root, 'public/work/lapterv-en-2x.webp'), path.join(root, 'public/work/lapterv-en.webp')],
}
for (const nyelv of Object.keys(FAJLOK).filter((n) => !process.argv[2] || n === process.argv[2])) {
  await lap.setContent(html(SZAVAK[nyelv]))
  await lap.evaluate(() => document.fonts.ready)
  const png = await lap.screenshot()
  const webp = await lap.evaluate(async ({ b64, w, h }) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const kodol = async (cw, ch, q) => {
      const c = document.createElement('canvas')
      c.width = cw
      c.height = ch
      const g = c.getContext('2d')
      g.imageSmoothingQuality = 'high'
      g.drawImage(img, 0, 0, cw, ch)
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q))
      const buf = new Uint8Array(await blob.arrayBuffer())
      let s = ''
      for (const x of buf) s += String.fromCharCode(x)
      return btoa(s)
    }
    return { nagy: await kodol(w, h, 0.92), kicsi: await kodol(w / 2, Math.round(h / 2), 0.92) }
  }, { b64: png.toString('base64'), w: LAP.w, h: LAP.h })
  const [nagy, kicsi] = FAJLOK[nyelv]
  fs.writeFileSync(nagy, Buffer.from(webp.nagy, 'base64'))
  fs.writeFileSync(kicsi, Buffer.from(webp.kicsi, 'base64'))
  for (const f of [nagy, kicsi]) console.log(`${path.relative(root, f)}: ${(fs.statSync(f).size / 1024).toFixed(1)} KiB`)
}
await bongeszo.close()

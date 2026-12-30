// The link preview pictures (public/og.png, public/og-en.png, 1200 x 630): the home page's own first screen, shot at that size, with the header's links, the Kapcsolat
// button, the language pair and the drawing's controls (nothing can be pressed on a picture) left out (the mark, the sentence, the two doors and the drawing stay). The pictures are committed; nothing renders them at build time.
// Run it after a change of the home page's words or drawing, against a served build:
//   npm run build && npx vite preview --port 4173 &   then   CHROMIUM=<browser binary> node scripts/og-kep.mjs [--alap URL]
// Look at both files before committing them.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const i = process.argv.indexOf('--alap')
const alap = i > 0 ? process.argv[i + 1] : 'http://localhost:4173'

const bongeszo = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
// Reduced motion: the drawing stands still, so the picture does not depend on the moment of the shot.
const lap = await bongeszo.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
for (const [ut, fajl] of [['/', 'og.png'], ['/en/', 'og-en.png']]) {
  const valasz = await lap.goto(alap + ut)
  if (!valasz?.ok()) throw new Error(`${alap}${ut}: HTTP ${valasz?.status()}`)
  await lap.addStyleTag({ content: '.mf-nav, .mf-kapcsolat, .nyelv, .szunet, .ugras { visibility: hidden !important; } .sor-kezelo { display: none !important; }' })
  await lap.evaluate(() => document.fonts.ready)
  await lap.screenshot({ path: path.join(root, 'public', fajl) })
  console.log(`public/${fajl} <- ${alap}${ut}`)
}
await bongeszo.close()

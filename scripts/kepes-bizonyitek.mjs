// Picture proof for a visible change (DESIGN.md, section 7): shoots site paths in the four views a visitor meets (desktop 1440 in world mode and as the fallback, phone 390 with touch and as the
// fallback), optionally the same from a "before" site, and writes a contact sheet (index.html) with "before" left of "after" and each page's console errors under its picture.
// Not part of any check or build; the pictures go to tmp/ (ignored by git).
//   npm run build && npx vite preview &            # the "after" site on http://localhost:4173
//   node scripts/kepes-bizonyitek.mjs --elotte https://preview.ottbenjamin.hu / /en/
//   node scripts/kepes-bizonyitek.mjs --help
// World mode: the world is admitted on a software renderer through `window.__vilagProba = { szoftveres: true }`, as the world specs do, so the light and the frame rate are not a real GPU's; the
// owner's look on a real GPU and a real phone stays the judge of the mood. The script waits until the world reports that its opening is done (`__vilagFooldal.vilag().allapot().fazis`), and
// notes on the sheet when the world was refused and the fallback was shot instead.
// Every page is asked with Global Privacy Control on (the header and the navigator property), so a shot of the live site is not counted as a visit.
// Browser: Playwright's Chromium; in a cloud container CHROMIUM=/opt/pw-browsers/chromium, on the owner's PC (Smart App Control blocks Playwright's build) CHANNEL=msedge.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { ArgHiba, argumentumok, osszeveto, terv } from './lib/kepes-bizonyitek.mjs'

let a
try {
  a = argumentumok(process.argv.slice(2))
} catch (e) {
  if (!(e instanceof ArgHiba)) throw e
  console.error(e.message)
  process.exit(2)
}

const ki = path.resolve(a.ki)
fs.mkdirSync(path.join(ki, 'utana'), { recursive: true })
if (a.elotte) fs.mkdirSync(path.join(ki, 'elotte'), { recursive: true })

const inditas = { headless: true }
if (process.env.CHROMIUM) Object.assign(inditas, { executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
if (process.env.CHANNEL) inditas.channel = process.env.CHANNEL
const bongeszo = await chromium.launch(inditas)

const eredmenyek = []
for (const loves of terv(a)) {
  const { nezet } = loves
  const kontextus = await bongeszo.newContext({
    viewport: { width: nezet.szelesseg, height: nezet.magassag },
    deviceScaleFactor: a.dsf,
    hasTouch: nezet.erintes,
    isMobile: nezet.erintes,
    reducedMotion: nezet.mozgas,
    extraHTTPHeaders: { 'Sec-GPC': '1' },
  })
  await kontextus.addInitScript((vilag) => {
    Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true })
    if (vilag) window.__vilagProba = { szoftveres: true }
  }, nezet.vilag)
  const oldal = await kontextus.newPage()
  const hibak = []
  oldal.on('console', (m) => {
    if (m.type() === 'error') hibak.push(m.text())
  })
  oldal.on('pageerror', (e) => hibak.push(String(e)))
  let megjegyzes = ''
  try {
    await oldal.goto(loves.url, { waitUntil: 'load', timeout: 60_000 })
    await oldal.evaluate(() => document.fonts.ready)
    if (nezet.vilag) {
      const vilagos = await oldal
        .waitForFunction(() => document.documentElement.classList.contains('vilag-fooldal'), null, { timeout: 30_000 })
        .then(() => true)
        .catch(() => false)
      if (!vilagos) megjegyzes = 'no world within 30 s (a page without one, or the world refused): shot as the page shows itself'
      else {
        const nyitva = await oldal
          .waitForFunction(() => {
            const v = window.__vilagFooldal?.vilag?.()
            return !v || v.allapot().fazis === 'nyitva'
          }, null, { timeout: 120_000, polling: 500 })
          .then(() => true)
          .catch(() => false)
        if (!nyitva) megjegyzes = 'the world started but its opening did not finish within 120 s'
      }
    }
    await oldal.waitForTimeout(800)
    await oldal.screenshot({ path: path.join(ki, loves.fajl), fullPage: a.egesz })
  } catch (e) {
    megjegyzes = `no picture: ${String(e).split('\n')[0]}`
  }
  await kontextus.close()
  eredmenyek.push({ ...loves, hibak, megjegyzes })
  console.log(`${loves.fajl}${megjegyzes ? `  (${megjegyzes})` : ''}${hibak.length ? `  ${hibak.length} console error(s)` : ''}`)
}
await bongeszo.close()

fs.writeFileSync(path.join(ki, 'index.html'), osszeveto(eredmenyek))
console.log(`\ncontact sheet: ${path.join(ki, 'index.html')}`)
if (eredmenyek.some((e) => e.megjegyzes.startsWith('no picture'))) process.exitCode = 1

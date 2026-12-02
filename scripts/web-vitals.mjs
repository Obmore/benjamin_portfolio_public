// A lab reading of the three Core Web Vitals targets for the home page in poster mode (docs/poszter.md): mobile LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1.
// It is a lab proxy, not the field's 75th percentile: a phone-sized viewport with touch, the CPU slowed 4x and the network at 1.6 Mbit/s with 150 ms of latency (the usual mobile lab profile),
// the page opened in poster mode through the test opt-in (window.__vilagProba, as e2e/poszter.spec.ts does), a few taps and a scroll for the interaction readings.
// The field numbers come from the analytics later; this one only says whether a change moved the page the wrong way.
//
//   npm run build && npm run preview &        (or any URL that serves the built site)
//   npm run vitals -- http://127.0.0.1:4173/ [--no-throttle] [--dark] [--runs=3]
//
// A browser other than the bundled Chromium: CHROMIUM_PATH=/path/to/chrome (the cloud container uses /opt/pw-browsers/chromium; on Windows set it to msedge's exe or pass CHROMIUM_CHANNEL=msedge).
import { chromium } from '@playwright/test'

const argv = process.argv.slice(2)
const url = argv.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:4173/'
const throttle = !argv.includes('--no-throttle')
const dark = argv.includes('--dark')
const runs = Number(argv.find((a) => a.startsWith('--runs='))?.slice(7) ?? 3)
const CEL = { lcp: 2500, inp: 200, cls: 0.1 }

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {}),
  ...(process.env.CHROMIUM_CHANNEL ? { channel: process.env.CHROMIUM_CHANNEL } : {}),
})

async function egyFutas() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  await page.addInitScript(() => {
    window.__vilagProba = {}
    const v = (window.__vit = { lcp: [], cls: 0, ev: [] })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) v.lcp.push({ t: Math.round(e.startTime), tag: e.element ? e.element.tagName : '' })
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) v.ev.push(e.duration)
    }).observe({ type: 'event', durationThreshold: 16, buffered: true })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: dark ? 'dark' : 'light' })
  if (throttle) {
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
  }
  const vilagKeres = []
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname
    if (p.startsWith('/vilag/')) vilagKeres.push(p)
  })
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(4000)
  for (const b of (await page.$$('button:not([disabled]), a.adl-gomb')).slice(0, 3)) {
    await b.tap({ timeout: 2000 }).catch(() => {})
    await page.waitForTimeout(300)
  }
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(800)
  const v = await page.evaluate(() => ({ ...window.__vit, mode: document.documentElement.className }))
  await ctx.close()
  const lcp = v.lcp.at(-1)
  return { lcp: lcp?.t ?? NaN, lcpEl: lcp?.tag ?? '', inp: Math.max(0, ...v.ev), cls: Math.round(v.cls * 1000) / 1000, vilagKeres: vilagKeres.length, poszter: /poszter-var/.test(v.mode) }
}

const mind = []
for (let i = 0; i < runs; i++) mind.push(await egyFutas())
await browser.close()
const median = (k) => [...mind.map((m) => m[k])].sort((a, b) => a - b)[Math.floor(mind.length / 2)]
const jel = (ok) => (ok ? 'OK' : 'OVER')
console.log(`${url}  (${throttle ? '4x CPU, 1.6 Mbit/s, 150 ms' : 'no throttle'}, ${dark ? 'dark' : 'light'}, ${runs} runs, median)`)
console.log(`poster mode: ${mind.every((m) => m.poszter)}   requests to /vilag/: ${Math.max(...mind.map((m) => m.vilagKeres))}   LCP element: ${mind[0].lcpEl}`)
console.log(`LCP ${median('lcp')} ms  (target ${CEL.lcp})  ${jel(median('lcp') <= CEL.lcp)}`)
console.log(`INP-like (slowest tap event) ${median('inp')} ms  (target ${CEL.inp})  ${jel(median('inp') <= CEL.inp)}`)
console.log(`CLS ${median('cls')}  (target ${CEL.cls})  ${jel(median('cls') <= CEL.cls)}`)
if (!mind.every((m) => m.poszter)) process.exitCode = 2

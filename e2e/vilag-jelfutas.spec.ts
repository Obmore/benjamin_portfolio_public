import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// The opening's picture "Jelfutás" (src/vilag/jelfutas.ts) and the opening that stands on it (owner-approved concept, 2026-12-02): the signal's dust is the world's first picture, the
// H1, the subline and the two buttons stand on it with no panel, and the first scene's ribbon takes over as the visitor scrolls the first stretch of the route.
// Chromium on SwiftShader: world mode is admitted via `window.__vilagProba = { szoftveres: true }`.
test.describe.configure({ timeout: 240_000 })

const html = (page: Page) => page.locator('html')
const osztaly = (nev: string) => new RegExp(`(^|\\s)${nev}(\\s|$)`)
const allapot = (page: Page) =>
  page.evaluate(() => {
    const a = window.__vilagFooldal?.vilag()?.allapot()
    return a ? { fazis: a.fazis, p: a.p, jelfutas: a.jelfutas, jelenetek: a.jelenetek } : null
  })

async function vilagNyit(page: Page, meret = { width: 1440, height: 900 }): Promise<void> {
  await page.setViewportSize(meret)
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(html(page)).toHaveClass(osztaly('vilag-fooldal'), { timeout: 30_000 })
  await expect.poll(async () => (await allapot(page))?.fazis, { timeout: 120_000 }).toBe('nyitva')
}

test('J1: at the top of the page the opening picture is the whole picture and the first scene draws nothing', async ({ page }) => {
  await vilagNyit(page)
  await expect.poll(async () => (await allapot(page))?.jelfutas.suly ?? 0, { timeout: 30_000 }).toBeGreaterThan(0.95)
  const a = await allapot(page)
  expect(a?.p).toBe(0)
  expect(a?.jelenetek.find((j) => j.id === 'reszecskek')?.suly, 'the ribbon has no weight at the top').toBeLessThan(0.01)
})

test('J2: at the Bemutatók stop the ribbon of the real trace has taken over and the opening picture is gone', async ({ page }) => {
  await vilagNyit(page)
  await page.locator('[data-vilag-sav] .vsav-fejezetek button.vsav-fejezet[data-megallo="bemutatok"]').click()
  await expect
    .poll(async () => {
      const a = await allapot(page)
      return a && Math.abs(a.p - MEGALLO_P.bemutatok) < 0.005 ? 'ott' : JSON.stringify(a)
    }, { timeout: 60_000 })
    .toBe('ott')
  const a = await allapot(page)
  expect(a?.jelfutas.suly).toBe(0)
  expect(a?.jelenetek.find((j) => j.id === 'reszecskek')?.suly).toBeGreaterThan(0.99)
})

test('J3: the opening is no panel: the H1, the subline and the buttons stand on the world with no sheet, no border; the actions are pills', async ({ page }) => {
  await vilagNyit(page)
  const stilus = await page.evaluate(() => {
    const be = document.querySelector<HTMLElement>('#nyitas > .in')!
    const cs = getComputedStyle(be)
    const gomb = getComputedStyle(document.querySelector<HTMLElement>('#nyitas .acts-gomb')!)
    const link = getComputedStyle(document.querySelector<HTMLElement>('#nyitas .acts-link')!)
    return {
      hatter: cs.backgroundColor,
      keret: cs.borderTopWidth,
      kick: document.querySelector('#nyitas .kick')?.textContent ?? '',
      gombSarok: gomb.borderTopLeftRadius,
      linkSarok: link.borderTopLeftRadius,
      gombMagas: document.querySelector('#nyitas .acts-gomb')!.getBoundingClientRect().height,
      linkMagas: document.querySelector('#nyitas .acts-link')!.getBoundingClientRect().height,
    }
  })
  expect(stilus.hatter).toBe('rgba(0, 0, 0, 0)')
  expect(stilus.keret).toBe('0px')
  expect(stilus.kick).toContain('Ott Benjámin')
  expect(parseFloat(stilus.gombSarok)).toBeGreaterThan(20)
  expect(parseFloat(stilus.linkSarok)).toBeGreaterThan(20)
  expect(stilus.gombMagas, 'a 44 px touch target at least').toBeGreaterThanOrEqual(44)
  expect(stilus.linkMagas).toBeGreaterThanOrEqual(44)
})

test('J4: the opening text clears the dust band: the picture is above the kicker, and no caption stands under the H1', async ({ page }) => {
  await vilagNyit(page)
  const g = await page.evaluate(() => {
    const kick = document.querySelector('#nyitas .kick')!.getBoundingClientRect()
    const h1 = document.querySelector('#nyitas .h1')!.getBoundingClientRect()
    const cimkek = [...document.querySelectorAll('.vilag-jf-cimke')].map((e) => e.getBoundingClientRect())
    return { kickTop: kick.top, h1Top: h1.top, cimkek: cimkek.map((r) => ({ y: r.top, b: r.bottom })) }
  })
  expect(g.cimkek).toHaveLength(3)
  for (const c of g.cimkek) expect(c.b, 'a caption ends above the kicker (or is parked off screen)').toBeLessThanOrEqual(g.kickTop)
})

test('J5: a mouse resting on the picture lights the dust and the probe names the station under it', async ({ page }) => {
  await vilagNyit(page)
  const g = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }))
  // the raw part of the signal: the left of the band, at its mid height (the stage's mid height is 0.31 of the viewport's)
  await page.mouse.move(g.w * 0.12, g.h * 0.3)
  await page.mouse.move(g.w * 0.13, g.h * 0.31, { steps: 3 })
  const pill = page.locator('.vilag-jf-szonda')
  await expect(pill).toHaveText('JEL · NYERS', { timeout: 30_000 })
  await expect.poll(async () => (await allapot(page))?.jelfutas.szonda ?? 0, { timeout: 30_000 }).toBeGreaterThan(0.5)
  // the page outline at the right
  await page.mouse.move(g.w * 0.8, g.h * 0.31, { steps: 4 })
  await expect(pill).toHaveText('OLDAL · A JEL VÉGE', { timeout: 30_000 })
})

test('J6: a phone: the opening picture draws, the captions stay out of the way and the page does not scroll sideways', async ({ page }) => {
  await vilagNyit(page, { width: 390, height: 844 })
  await expect.poll(async () => (await allapot(page))?.jelfutas.suly ?? 0, { timeout: 30_000 }).toBeGreaterThan(0.95)
  const g = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    cimkek: [...document.querySelectorAll('.vilag-jf-cimke')].map((e) => e.getBoundingClientRect().top),
  }))
  expect(g.scroll).toBeLessThanOrEqual(0)
  for (const y of g.cimkek) expect(y, 'the captions are parked off the screen on a phone').toBeLessThan(0)
})

test('J7: the plain page keeps its first screen: the world\'s kicker and the signal button\'s arrow are not drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await expect(html(page)).toHaveClass(/jel-kesz/)
  await expect(html(page)).not.toHaveClass(osztaly('vilag-var'))
  const g = await page.evaluate(() => ({
    kick: getComputedStyle(document.querySelector('#nyitas .kick')!).display,
    nyil: getComputedStyle(document.querySelector('#nyitas .jp-nyil')!).display,
  }))
  expect(g).toEqual({ kick: 'none', nyil: 'none' })
})

import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { Beallitas, BezarOk, Vilag } from '../src/vilag/tipusok'

// Keyboard focus inside the 3D world dialog while it loads and after loading finishes (src/vilag/index.ts, src/vilag/hud.ts).
//
// The harness of e2e/vilag.spec.ts: the built world module is imported into /aszf/ and made over `#top` with the bar's name link (`.al-marka`) as the opener and the CI hook
// that admits SwiftShader. Where a visitor clicked an entry button, the test focuses the opener and calls `megnyit()` without waiting for it, so the dialog and
// its loading screen are open while the world prepares (the GL context, the shader compile). Focus must move into the dialog immediately so Escape works during
// loading, and land on the route slider once loading completes, unless the visitor moved it to another control meanwhile.
// Test 1 records the state at the moment the dialog opens (`megnyit()` sets `data-nyitva`, shows `.vilag-toltes` and
// focuses the root synchronously before its first `await`, so a `MutationObserver` microtask sees that exact state) and
// then checks on every animation frame while the loader shows that the focus is still inside the dialog. The CPU is
// slowed through CDP so that Escape is usually pressed while the loader still runs; the closing checks run after the
// slowdown is lifted. Test 3 moves the focus to a key at that same moment, as a visitor's Tab during loading would.
test.describe.configure({ timeout: 240_000 })

declare global {
  interface Window {
    __v: Vilag
    __bezarva: BezarOk[]
    __vilagNyitas?: { toltes: boolean; bent: boolean }
    __vilagToltesFokusz?: { minta: number; kint: number }
    __vilagEscToltes?: boolean
  }
}

const OLDAL = '/aszf/'
const NYITO = '.al-marka' // the bar's name link (the subpages wear the world's bar since 2026-12-07)
const nyito = (page: Page) => page.locator(NYITO)
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Térbeli nézet' })

function vilagUrl(): string {
  const fajlok = fs.readdirSync('dist/vilag').filter((f) => /^vilag-[\w-]+\.js$/.test(f))
  expect(fajlok, 'exactly one world file in dist/vilag').toHaveLength(1)
  return `/vilag/${fajlok[0]}`
}

/** Opens the built page and makes (does not open) the world over it, with the CI hook. */
async function keszit(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(OLDAL)
  await page.evaluate(
    async ({ url, nyito }) => {
      const m = (await import(url)) as { keszit: (b: Beallitas) => Vilag }
      window.__bezarva = []
      window.__v = m.keszit({
        proba: { szoftveres: true },
        lap: document.getElementById('top'),
        nyito: document.querySelector<HTMLElement>(nyito),
        bezarva: (ok) => window.__bezarva.push(ok),
      })
    },
    { url: vilagUrl(), nyito: NYITO },
  )
}

/** The visitor's open: the opener has the focus and the world opens; not awaited, so the loader runs while the test goes on. */
async function megnyit(page: Page): Promise<void> {
  await nyito(page).focus()
  await page.evaluate(() => {
    void window.__v.megnyit().catch(() => undefined)
  })
}

test('1. the focus stays inside the world while it loads, and Escape closes it', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CPU throttling needs the Chromium DevTools protocol')
  await page.addInitScript(() => {
    const obs = new MutationObserver((records) => {
      for (const r of records) {
        const root = r.target
        if (root instanceof HTMLElement && root.classList.contains('vilag') && root.hasAttribute('data-nyitva')) {
          const toltes = root.querySelector<HTMLElement>('.vilag-toltes')
          window.__vilagNyitas = {
            toltes: Boolean(toltes && !toltes.hidden),
            bent: root.contains(document.activeElement),
          }
          let minta = 0
          let kint = 0
          window.__vilagToltesFokusz = { minta, kint }
          const mintavez = (): void => {
            if (!root.hasAttribute('data-nyitva') || !toltes || toltes.hidden || toltes.hasAttribute('data-vege')) return
            minta++
            if (!root.contains(document.activeElement)) kint++
            window.__vilagToltesFokusz = { minta, kint }
            requestAnimationFrame(mintavez)
          }
          mintavez()
          obs.disconnect()
          return
        }
      }
    })
    obs.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-nyitva'] })
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && window.__vilagEscToltes === undefined) {
          const toltes = document.querySelector<HTMLElement>('.vilag-toltes')
          window.__vilagEscToltes = Boolean(toltes && !toltes.hidden && !toltes.hasAttribute('data-vege'))
        }
      },
      true,
    )
  })
  await keszit(page)
  const gomb = nyito(page)
  await expect(gomb).toBeVisible()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 })
  await megnyit(page)
  const dlg = dialog(page)
  await expect(dlg).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagNyitas)).toEqual({ toltes: true, bent: true })
  expect(await dlg.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await expect(dlg).toBeHidden({ timeout: 30_000 })
  await expect(gomb).toBeFocused()
  expect(await page.evaluate((s) => document.activeElement === document.querySelector(s), NYITO)).toBe(true)
  await expect(page.locator('#top')).not.toHaveAttribute('inert')
  expect(await page.evaluate(() => document.getElementById('top')!.inert)).toBe(false)
  const fokusz = await page.evaluate(() => window.__vilagToltesFokusz)
  expect(fokusz?.minta).toBeGreaterThanOrEqual(1)
  expect(fokusz?.kint).toBe(0)
  const escToltes = await page.evaluate(() => window.__vilagEscToltes)
  test.info().annotations.push({ type: 'escape-during-loading', description: String(escToltes) })
})

test('2. after loading the focus lands on the route slider unless the visitor moved it', async ({ page }) => {
  await keszit(page)
  await expect(nyito(page)).toBeVisible()
  await megnyit(page)
  const dlg = dialog(page)
  await expect(dlg).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.vilag-toltes')).toBeHidden({ timeout: 60_000 })
  const csuszka = dlg.locator('.vilag-mely input[type="range"]')
  await expect(csuszka).toBeFocused()
  expect(await dlg.evaluate((el) => document.activeElement === el.querySelector('.vilag-mely input[type="range"]'))).toBe(true)
})

test('3. a control the visitor focuses while it loads keeps the focus when loading ends', async ({ page }) => {
  await page.addInitScript(() => {
    const obs = new MutationObserver((records) => {
      for (const r of records) {
        const root = r.target
        if (root instanceof HTMLElement && root.classList.contains('vilag') && root.hasAttribute('data-nyitva')) {
          const gomb = [...root.querySelectorAll<HTMLButtonElement>('.vilag-kulcsok button')].find((b) => !b.hidden)
          if (gomb) {
            gomb.setAttribute('data-proba-fokusz', '')
            gomb.focus()
          }
          obs.disconnect()
          return
        }
      }
    })
    obs.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-nyitva'] })
  })
  await keszit(page)
  await expect(nyito(page)).toBeVisible()
  await megnyit(page)
  const dlg = dialog(page)
  await expect(dlg).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.vilag-toltes')).toBeHidden({ timeout: 60_000 })
  const jelolt = dlg.locator('.vilag-kulcsok button[data-proba-fokusz]')
  const csuszka = dlg.locator('.vilag-mely input[type="range"]')
  await expect(jelolt).toBeFocused()
  await expect(csuszka).not.toBeFocused()
  expect(
    await dlg.evaluate((el) => {
      const cel = el.querySelector('.vilag-kulcsok button[data-proba-fokusz]')
      const cs = el.querySelector('.vilag-mely input[type="range"]')
      return Boolean(cel && document.activeElement === cel && document.activeElement !== cs)
    }),
  ).toBe(true)
})

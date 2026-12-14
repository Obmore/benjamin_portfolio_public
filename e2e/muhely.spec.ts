import { expect, test } from '@playwright/test'
import { ASZTAL } from '../src/content/asztal'
import { RESZEK } from '../src/content/reszek'
import { ATIRANYITASOK } from '../src/content/atiranyitasok'
import { ALL_PATHS } from './pages'

// The new site (concept "B · Műhelyasztal", DESIGN.md): the first screen contract, the three doors, the part pages, the header, real paths without #, the pause control,
// the redirects of the old addresses, and one dark brand with no theme key.

const RESZ_UTAK = { weboldal: '/weboldal/', mernoki: '/mernoki/', egyedi: '/egyedi/' } as const

test.describe('first screen', () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    test(`at ${width}: the sentence and the two main doors are on the first screen, as real text`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      const h1 = page.locator('h1')
      await expect(h1).toHaveText(ASZTAL.h1.join(''))
      await expect(h1).toBeInViewport()
      if (width >= 1100) {
        for (const id of ['weboldal', 'mernoki'] as const) await expect(page.locator(`.ajto-${id} a`)).toBeInViewport()
      }
    })
  }

  test('the page works without script: the doors are plain links to real paths', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    for (const [id, ut] of Object.entries(RESZ_UTAK)) await expect(page.locator(`.ajto-${id} a`)).toHaveAttribute('href', ut)
    await context.close()
  })
})

test.describe('the doors and the part pages', () => {
  for (const [id, ut] of Object.entries(RESZ_UTAK) as [keyof typeof RESZ_UTAK, string][]) {
    test(`the ${id} door opens ${ut}: its header link is current, the way back leads home, the address has no #`, async ({ page }) => {
      await page.goto('/')
      await page.locator(`.ajto-${id} a`).click()
      await expect(page).toHaveURL(ut)
      expect(new URL(page.url()).hash).toBe('')
      await expect(page.locator('h1')).toHaveText(RESZEK[id].h1)
      await expect(page.locator(`.mf-${id}`)).toHaveAttribute('aria-current', 'page')
      await expect(page.locator('.mf-link[aria-current]')).toHaveCount(1)
      await page.getByRole('link', { name: RESZEK.vissza }).click()
      await expect(page).toHaveURL('/')
    })
  }

  test('the contact button leads to /kapcsolat/, which offers the mail address', async ({ page }) => {
    await page.goto('/')
    await page.locator('.mf-kapcsolat').click()
    await expect(page).toHaveURL('/kapcsolat/')
    await expect(page.locator('.mf-kapcsolat')).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.kapcs-email a')).toHaveAttribute('href', /^mailto:/)
  })

  test('no link on any page navigates by a # in the address (DESIGN.md: real paths), apart from the skip link and the terms anchor', async ({ page }) => {
    for (const ut of ALL_PATHS) {
      await page.goto(ut)
      const rossz = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
          .map((a) => a.getAttribute('href') ?? '')
          .filter((h) => h !== '#tartalom' && !h.startsWith('/aszf/#') && !h.startsWith('#')),
      )
      expect(rossz, ut).toEqual([])
    }
  })

  test('every offer button on the part pages is a mail link with a subject', async ({ page }) => {
    for (const ut of Object.values(RESZ_UTAK)) {
      await page.goto(ut)
      const gombok = page.locator('.gomb')
      expect(await gombok.count(), ut).toBeGreaterThan(0)
      for (const href of await gombok.evaluateAll((l) => l.map((a) => a.getAttribute('href') ?? ''))) expect(href, ut).toMatch(/^mailto:[^?]+\?subject=/)
    }
  })
})

test.describe('one brand', () => {
  test('every page is dark and has no theme key; the header has at most three part links and one contact button', async ({ page }) => {
    for (const ut of ALL_PATHS) {
      await page.goto(ut)
      await expect(page.locator('html'), ut).toHaveAttribute('data-tema', 'sotet')
      await expect(page.locator('.tkey, [data-tema-menu]'), ut).toHaveCount(0)
      await expect(page.locator('header .mf-link'), ut).toHaveCount(3)
      await expect(page.locator('header .mf-kapcsolat'), ut).toHaveCount(1)
    }
  })
})

test.describe('motion', () => {
  test('the signal moves only where motion is allowed, and the pause key stops it', async ({ browser }) => {
    const mozgo = await browser.newContext({ reducedMotion: 'no-preference' })
    const page = await mozgo.newPage()
    await page.goto('/')
    const futo = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
    await expect.poll(futo).toBeGreaterThan(0)
    await page.locator('button[data-szunet]').click()
    await expect(page.locator('.muhely')).toHaveAttribute('data-szunet', 'be')
    await expect.poll(futo).toBe(0)
    await page.locator('button[data-szunet]').click()
    await expect.poll(futo).toBeGreaterThan(0)
    await mozgo.close()

    const csendes = await browser.newContext({ reducedMotion: 'reduce' })
    const p2 = await csendes.newPage()
    await p2.goto('/')
    await expect(p2.locator('button[data-szunet]')).toBeHidden()
    expect(await p2.evaluate(() => document.getAnimations().length)).toBe(0)
    await csendes.close()
  })
})

test.describe('redirects of the old addresses', () => {
  for (const a of ATIRANYITASOK) {
    test(`${a.from} goes to ${a.to}`, async ({ page }) => {
      await page.goto(a.from)
      await expect(page).toHaveURL(a.to)
    })
  }
})

test.describe('narrow phones', () => {
  // The longest words of the titles and the package names are wider than a 280 px screen: the grids keep their columns shrinkable (minmax(0, 1fr)) and the words break there.
  for (const width of [280, 360]) {
    test(`at ${width} px no page scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const ut of ALL_PATHS) {
        await page.goto(ut)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${ut} at ${width} px`).toBeLessThanOrEqual(0)
      }
    })
  }
})

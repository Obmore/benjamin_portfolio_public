import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { ALL_PATHS } from './pages'

// The two themes (DESIGN.md section 3; owner picks of 2026-12-16 and 2026-12-17): the light "Cianotípia" set and the dark "D3" set. A visitor who has picked nothing sees the
// theme of their system; the title block's switch picks the other one. What is checked here: the head snippet (src/site/jel-fej.ts) puts the theme on <html> before the first paint
// and keeps the browser chrome in step; only a pick that differs from the system is stored; the pick follows the visitor to the next page and to another tab; a page without script
// stays light; the part pages show the still of their theme and fetch only that one. The 3D scene's recolouring is in e2e/vilag-muhely3d.spec.ts (the world project).

const VILAGOS = { papir: 'rgb(238, 241, 239)', meta: '#EEF1EF' }
const SOTET = { papir: 'rgb(7, 17, 31)', meta: '#07111F' }

async function tarolva(page: Page, ertek: string): Promise<void> {
  await page.addInitScript((e) => {
    try {
      localStorage.setItem('jel-tema', e)
    } catch {
      /* no storage */
    }
  }, ertek)
}

/** The theme on <html> at the moment the body is first parsed (before any paint) and what the page has after the load. */
async function elsoTema(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __elsoTema?: string | null }
    new MutationObserver((_l, o) => {
      if (!document.body) return
      w.__elsoTema = document.documentElement.getAttribute('data-tema')
      o.disconnect()
    }).observe(document, { childList: true, subtree: true })
  })
}

async function allapot(page: Page) {
  return page.evaluate(() => ({
    tema: document.documentElement.getAttribute('data-tema'),
    elso: (window as unknown as { __elsoTema?: string | null }).__elsoTema ?? null,
    papir: getComputedStyle(document.body).backgroundColor,
    sema: getComputedStyle(document.documentElement).colorScheme,
    meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
    metaSema: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
    tar: localStorage.getItem('jel-tema'),
  }))
}

const valto = (page: Page) => page.locator('[data-tema-valto]').filter({ visible: true }).first()

test.describe('the default and the stored choice', () => {
  test('with nothing stored every page follows the system, before the first paint, and nothing is written', async ({ page }) => {
    await elsoTema(page)
    for (const [rendszer, tema, k] of [['light', 'vilagos', VILAGOS], ['dark', 'sotet', SOTET]] as const) {
      await page.emulateMedia({ colorScheme: rendszer })
      for (const ut of ALL_PATHS) {
        await page.goto(ut, { waitUntil: 'domcontentloaded' })
        const a = await allapot(page)
        expect(a, `${ut} (${rendszer})`).toMatchObject({ tema, elso: tema, papir: k.papir, sema: rendszer, meta: k.meta, metaSema: rendszer, tar: null })
      }
    }
  })

  test('a change of the system setting applies at once while nothing is stored, and not over a pick', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/kapcsolat/')
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'sotet')
    await expect(valto(page)).toHaveAttribute('aria-pressed', 'true')
    // a press picks light against the dark system: stored, and the system no longer decides
    await valto(page).click()
    expect(await allapot(page)).toMatchObject({ tema: 'vilagos', tar: 'vilagos' })
    await page.emulateMedia({ colorScheme: 'light' })
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'vilagos')
  })

  test('a stored dark choice is on <html> before the first paint, with the dark chrome, on every page', async ({ page }) => {
    await tarolva(page, 'sotet')
    await elsoTema(page)
    for (const ut of ALL_PATHS) {
      await page.goto(ut, { waitUntil: 'domcontentloaded' })
      const a = await allapot(page)
      expect(a, ut).toMatchObject({ tema: 'sotet', elso: 'sotet', papir: SOTET.papir, sema: 'dark', meta: SOTET.meta, metaSema: 'dark', tar: 'sotet' })
    }
  })

  test('an unknown stored value is ignored: the page is light', async ({ page }) => {
    await tarolva(page, 'toString')
    await page.goto('/')
    expect(await allapot(page)).toMatchObject({ tema: 'vilagos', meta: VILAGOS.meta })
  })

  test('without script there is no theme: the light set, and no switch to press', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    for (const ut of ['/', '/weboldal/', '/aszf/']) {
      await page.goto(ut)
      await expect(page.locator('html'), ut).not.toHaveAttribute('data-tema', /.*/)
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), ut).toBe(VILAGOS.papir)
      await expect(page.locator('[data-tema-valto]').filter({ visible: true }), ut).toHaveCount(0)
    }
    await context.close()
  })
})

test.describe('the switch', () => {
  test('a press flips the theme, stores it, sets the pressed state and the chrome, and sends the theme event; a second press returns', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await page.evaluate(() => {
      const w = window as unknown as { __esemenyek: string[] }
      w.__esemenyek = []
      addEventListener('jel-tema', (e) => w.__esemenyek.push((e as CustomEvent<string>).detail))
    })
    const gomb = valto(page)
    await expect(gomb).toHaveAttribute('aria-pressed', 'false')
    await gomb.click()
    // the change comes a frame after the press: the browser takes the old picture first (the circle, e2e/mozdulat.spec.ts, 11)
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'sotet')
    expect(await allapot(page)).toMatchObject({ tema: 'sotet', papir: SOTET.papir, sema: 'dark', meta: SOTET.meta, metaSema: 'dark', tar: 'sotet' })
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    // back to the system's theme (light here): the pick is removed, so the visitor follows the system again
    await gomb.click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'vilagos')
    expect(await allapot(page)).toMatchObject({ tema: 'vilagos', papir: VILAGOS.papir, sema: 'light', meta: VILAGOS.meta, tar: null })
    await expect(gomb).toHaveAttribute('aria-pressed', 'false')
    expect(await page.evaluate(() => (window as unknown as { __esemenyek: string[] }).__esemenyek)).toEqual(['sotet', 'vilagos'])
  })

  test('the pick follows the visitor to the next page, back through the back/forward cache, and into another tab', async ({ context }) => {
    const a = await context.newPage()
    const b = await context.newPage()
    await a.goto('/')
    await b.goto('/kapcsolat/')
    await valto(a).click()
    // another tab follows at once (the storage event)
    await expect(b.locator('html')).toHaveAttribute('data-tema', 'sotet')
    await expect(valto(b)).toHaveAttribute('aria-pressed', 'true')
    // the next page starts dark, and the switch says so
    await a.locator('.ajto-weboldal a').click({ modifiers: [] })
    await a.waitForURL('**/weboldal/')
    expect(await allapot(a)).toMatchObject({ tema: 'sotet', meta: SOTET.meta })
    await expect(valto(a)).toHaveAttribute('aria-pressed', 'true')
    // back to the light theme here; a return to the home page (maybe from the back/forward cache) is light too
    await valto(a).click()
    await a.goBack()
    await a.waitForURL((u) => u.pathname === '/')
    await expect(a.locator('html')).toHaveAttribute('data-tema', 'vilagos')
  })

  test('the switch is a real button whose name starts with its visible word, on every page, it keeps its width, and the keyboard presses it', async ({ page }) => {
    for (const ut of ALL_PATHS) {
      await page.goto(ut)
      const gomb = valto(page)
      await expect(gomb, ut).toHaveCount(1)
      expect(await gomb.evaluate((e) => e.tagName), ut).toBe('BUTTON')
      const szo = ut.startsWith('/en/') ? 'Theme' : 'Téma'
      await expect(gomb, ut).toHaveAccessibleName(new RegExp(`^${szo}: `))
      await expect(gomb, ut).toContainText(szo)
      const doboz = await gomb.boundingBox()
      expect(doboz!.height, ut).toBeGreaterThanOrEqual(24)
    }
    // the same width in both themes: the two codes share one cell
    await page.goto('/kapcsolat/')
    const szeles = () => valto(page).evaluate((e) => e.getBoundingClientRect().width)
    const elotte = await szeles()
    await valto(page).click()
    expect(await szeles()).toBe(elotte)
    await valto(page).click()
    await page.goto('/aszf/')
    await valto(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'sotet')
    await page.keyboard.press('Space')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'vilagos')
  })
})

test.describe('the part pages\' stills', () => {
  for (const [tema, masik] of [['vilagos', 'sotet'], ['sotet', 'vilagos']] as const) {
    test(`a ${tema} page shows the ${tema} still and fetches only that one; after a switch the other shows at once`, async ({ page }) => {
      if (tema === 'sotet') await tarolva(page, 'sotet')
      const kepek: string[] = []
      page.on('request', (r) => {
        const p = new URL(r.url()).pathname
        if (p.startsWith('/allo/')) kepek.push(p)
      })
      await page.goto('/weboldal/', { waitUntil: 'load' })
      const sajat = page.locator(`img.rh-allo[data-tema-kep="${tema}"]`)
      const idegen = page.locator(`img.rh-allo[data-tema-kep="${masik}"]`)
      await expect(sajat).toBeVisible()
      await expect(idegen).toBeHidden()
      await expect.poll(() => sajat.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
      expect(kepek.length, kepek.join(', ')).toBeGreaterThan(0)
      expect(kepek.every((k) => (tema === 'sotet' ? k.includes('-sotet-') : !k.includes('-sotet-'))), kepek.join(', ')).toBe(true)
      // the switch is at the foot of the page: the other still loads (lazily) when it comes back into view, and shows whole at once, with no second forming
      await valto(page).click()
      await expect(idegen).toBeVisible()
      await expect(sajat).toBeHidden()
      await idegen.scrollIntoViewIfNeeded()
      await expect.poll(() => idegen.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0 && Number(getComputedStyle(i).opacity))).toBe(1)
    })
  }
})

// Found 2026-12-29: the dark set's light ink was printed on white paper as pale grey (the terms too), the legal pages' header was printed though the sheet hides it, and a cable tag's words
// were white on white, because a browser does not print backgrounds.
test.describe('print', () => {
  test.use({ colorScheme: 'dark' })
  for (const ut of ['/aszf/', '/weboldal/']) {
    test(`${ut} prints dark ink on white from the dark theme`, async ({ page }) => {
      await page.goto(ut)
      await expect(page.locator('html')).toHaveAttribute('data-tema', 'sotet')
      await page.emulateMedia({ media: 'print' })
      const vilagos = await page.evaluate(() => {
        const rossz = new Set<string>()
        for (const e of document.querySelectorAll<HTMLElement>('main h1, main h2, main p, main li, main .cimke')) {
          if (!e.offsetParent) continue
          const [r, g, b] = getComputedStyle(e).color.match(/[\d.]+/g)!.map(Number)
          if (r + g + b > 300) rossz.add(`${e.tagName}.${e.className}: ${getComputedStyle(e).color}`)
        }
        return [...rossz]
      })
      expect(vilagos).toEqual([])
      if (ut === '/aszf/') await expect(page.locator('header')).toBeHidden()
      await expect(page.locator('[data-tema-valto]')).toBeHidden()
    })
  }
})

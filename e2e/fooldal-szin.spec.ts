import { expect, test, type Page } from '@playwright/test'
import { hex, KULCS, modValaszt, PALETTAK, palettaValaszt, rootPaletta, rootTema, temaMenuNyit, token, tarolt } from './support/tema'

// The palettes and the theme: the computed tokens equal the token file (every palette, light and dark), the theme follows the system until a choice is made, the "Téma" menu's choices
// are remembered (and a blocked storage does not break the page), and the rendered pairs keep their contrast.
const tok = (tema: 'vilagos' | 'sotet', name: string) => token('aranypor', tema, name)

async function home(page: Page) {
  await page.goto('/')
  await expect(page.locator('#nyitas')).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/jel-vege/)   // the chunk has started and its load sequence has ended (instead of a network-idle wait)
}
const papir = (page: Page) => page.evaluate(() => getComputedStyle(document.querySelector('main section')!).backgroundColor)

test.describe('system preference', () => {
  test.use({ colorScheme: 'dark' })
  test('a dark system gets the dark tokens of the default palette without any choice', async ({ page }) => {
    await home(page)
    expect(await rootTema(page)).toBe('sotet')
    expect(await rootPaletta(page)).toBe('aranypor')
    expect(hex(await papir(page))).toBe(tok('sotet', 'papir'))
    const panel = await temaMenuNyit(page)
    await expect(panel.locator('input[value="rendszer"]')).toBeChecked()
    await expect(panel.locator('input[value="aranypor"]')).toBeChecked()
  })
})

test.describe('light system', () => {
  test.use({ colorScheme: 'light' })

  test('the light tokens are the computed values', async ({ page }) => {
    await home(page)
    expect(await rootTema(page)).toBe('vilagos')
    expect(hex(await papir(page))).toBe(tok('vilagos', 'papir'))
    const ink = await page.locator('.sub').evaluate((el) => getComputedStyle(el).color)
    expect(hex(ink)).toBe(tok('vilagos', 'tinta'))
  })

  test('the menu turns the page dark section by section, remembers the choice, and a reload keeps it; "Rendszer" forgets it', async ({ page }) => {
    await home(page)
    await modValaszt(page, 'sotet')
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
    await expect.poll(async () => hex(await papir(page)), { timeout: 5000 }).toBe(tok('sotet', 'papir'))
    expect(await page.evaluate(() => localStorage.getItem('jel-tema'))).toBe('sotet')
    await page.reload()
    expect(await rootTema(page)).toBe('sotet')
    const panel = await temaMenuNyit(page)
    await expect(panel.locator('input[value="sotet"]')).toBeChecked()
    await modValaszt(page, 'vilagos')
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('vilagos')
    expect(await page.evaluate(() => localStorage.getItem('jel-tema'))).toBe('vilagos')
    await modValaszt(page, 'sotet')
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
    await modValaszt(page, 'rendszer')
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('vilagos') // the system is light
    expect(await page.evaluate(() => localStorage.getItem('jel-tema'))).toBeNull()
    // and the page follows the system again
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
  })

  test('a stored choice beats the system', async ({ page }) => {
    await tarolt(page, 'sotet', null)
    await home(page)
    expect(await rootTema(page)).toBe('sotet')
  })

  test('a blocked storage is not an error: the page works and the menu still switches', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') }, configurable: true })
    })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await home(page)
    await modValaszt(page, 'sotet')
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
    await palettaValaszt(page, 'smaragd')
    expect(await rootPaletta(page)).toBe('smaragd')
    expect(errors).toEqual([])
  })

  test('with a blocked storage the visitor choice still stops following the system', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') }, configurable: true })
    })
    await home(page)
    await modValaszt(page, 'sotet') // light -> dark, by hand
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
    await page.emulateMedia({ colorScheme: 'light' }) // the system changes: the manual choice stays
    await page.waitForTimeout(300)
    expect(await rootTema(page)).toBe('sotet')
  })

  test('with no choice the page follows a change of the system theme during the visit', async ({ page }) => {
    await home(page)
    expect(await rootTema(page)).toBe('vilagos')
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => rootTema(page), { timeout: 5000 }).toBe('sotet')
  })

  test('the key works from the keyboard: Enter and Space open the menu, the arrow keys choose, Escape closes it and gives the focus back', async ({ page }) => {
    await home(page)
    const key = page.locator(KULCS)
    await key.focus()
    await page.keyboard.press('Enter')
    await expect(key).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Tab') // into the panel: the checked palette
    const focused = () => page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.value ?? null)
    expect(await focused()).toBe('aranypor')
    await page.keyboard.press('ArrowDown')
    expect(await focused()).toBe('cianotipia')
    await expect.poll(() => rootPaletta(page)).toBe('cianotipia')
    await page.keyboard.press('Escape')
    await expect(key).toHaveAttribute('aria-expanded', 'false')
    expect(await page.evaluate(() => document.activeElement?.className)).toContain('tkey')
    await page.keyboard.press('Space')
    await expect(key).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space')
    await expect(key).toHaveAttribute('aria-expanded', 'false')
  })

  test('H3: the key is one key in the selector form: 1.5 px outline, the palette swatch before the word, a hover face, 2 px down while pressed, an inset line while the menu is open', async ({ page }) => {
    await home(page)
    const key = page.locator(KULCS)
    const look = () => key.evaluate((el) => {
      const cs = getComputedStyle(el), sw = getComputedStyle(el.querySelector('.tmenu-sw')!)
      return { face: cs.backgroundColor, inset: cs.boxShadow, swatch: [sw.width, sw.height], swatchImage: sw.backgroundImage, transform: cs.transform, before: getComputedStyle(el, '::before').content }
    })
    const rest = await look()
    expect(rest.inset).toBe('none')
    expect(rest.swatch).toEqual(['24px', '12px'])
    expect(rest.swatchImage, 'the swatch is the palette\'s three colours').toMatch(/linear-gradient/)
    expect(['none', 'normal'], 'no state square before the label').toContain(rest.before)
    await key.hover()
    expect((await look()).face, 'a 12 % blue tint on hover').not.toBe(rest.face)
    await page.mouse.move(0, 0)
    await key.click()
    await page.mouse.move(0, 0)
    expect((await look()).inset, 'the open menu: the extra pixel of the 2.5 px outline is an inset line in ink').toMatch(/0px 0px 0px 1px/)
    await key.click()
    await key.hover()
    await page.mouse.down()
    expect((await look()).transform, 'pressed: 2 px down').toBe('matrix(1, 0, 0, 1, 0, 2)')
    await page.mouse.up()
  })
})

test.describe('palettes', () => {
  test.use({ colorScheme: 'light' })

  for (const paletta of PALETTAK) {
    for (const tema of ['vilagos', 'sotet'] as const) {
      test(`${paletta}, ${tema}: the computed tokens of the page and of a section are the token file's`, async ({ page }) => {
        await tarolt(page, tema, paletta)
        await home(page)
        expect(await rootPaletta(page)).toBe(paletta)
        expect(await rootTema(page)).toBe(tema)
        expect(hex(await papir(page))).toBe(token(paletta, tema, 'papir'))
        const t = await page.evaluate(() => {
          const cs = getComputedStyle(document.documentElement)
          return Object.fromEntries(['jel', 'kezel', 'be', 'tinta', 'lap'].map((n) => [n, cs.getPropertyValue(`--${n}`).trim()]))
        })
        for (const n of ['kezel', 'be', 'tinta', 'lap']) expect(hex(t[n]!), `--${n}`).toBe(token(paletta, tema, n))
        // --jel may be restated in a wider gamut (P3, Cianotípia only): the sRGB value is the base rule's
        if (paletta !== 'cianotipia') expect(hex(t.jel!)).toBe(token(paletta, tema, 'jel'))
      })
    }
  }

  test('choosing a palette applies at once, is remembered, survives a reload and moves the browser colour', async ({ page }) => {
    await home(page)
    expect(await rootPaletta(page)).toBe('aranypor')
    await palettaValaszt(page, 'cianotipia')
    expect(await rootPaletta(page)).toBe('cianotipia')
    await expect.poll(async () => hex(await papir(page)), { timeout: 5000 }).toBe(token('cianotipia', 'vilagos', 'papir'))
    expect(await page.evaluate(() => localStorage.getItem('jel-paletta'))).toBe('cianotipia')
    // the colour the page script writes is the computed token (an rgb() value); the head snippet's is the hex of the token file: both name the same colour
    const metas = await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => (m as HTMLMetaElement).content.trim().toLowerCase()))
    expect(metas.map((c) => (c.startsWith('#') ? c : hex(c)))).toEqual([token('cianotipia', 'vilagos', 'papir'), token('cianotipia', 'vilagos', 'papir')])
    await page.reload()
    expect(await rootPaletta(page)).toBe('cianotipia')
    expect(hex(await papir(page))).toBe(token('cianotipia', 'vilagos', 'papir'))
    const panel = await temaMenuNyit(page)
    await expect(panel.locator('input[value="cianotipia"]')).toBeChecked()
    await expect(page.locator(`${KULCS} .tmenu-sw`)).toHaveAttribute('data-paletta', 'cianotipia')
  })

  test('the browser colour is set before the first paint from a stored palette, per colour scheme when only the palette is stored', async ({ page }) => {
    await tarolt(page, null, 'smaragd')
    await page.goto('/megrendeles/')
    const metas = await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"][media]')].map((m) => [m.getAttribute('media'), (m as HTMLMetaElement).content.toLowerCase()]))
    expect(metas).toEqual([['(prefers-color-scheme: light)', token('smaragd', 'vilagos', 'papir')], ['(prefers-color-scheme: dark)', token('smaragd', 'sotet', 'papir')]])
  })

  test('an unknown stored palette is ignored: the default one shows', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('jel-paletta', 'lila'))
    await home(page)
    expect(await rootPaletta(page)).toBe('aranypor')
  })
})

// Chromium snaps a computed 1.5 px border to 1 px (the computed value is the layout's, whatever the device pixel ratio), so the declared widths are read from the style rules.
test('the declared outlines: 1.5 px on the header key, the first screen\'s keys and its screen', async ({ page }) => {
  await home(page)
  const declared = await page.evaluate(() => {
    const out: Record<string, string[]> = {}
    const walk = (rules: CSSRuleList, into: (r: CSSStyleRule) => void) => {
      for (const r of rules) {
        if (r instanceof CSSStyleRule) into(r)
        else if ('cssRules' in r && !(r instanceof CSSMediaRule)) walk((r as CSSGroupingRule).cssRules, into)
      }
    }
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList
      try { rules = sheet.cssRules } catch { continue }
      walk(rules, (r) => {
        for (const sel of r.selectorText.split(',').map((s) => s.trim())) {
          // a shorthand with var() has no longhands in the object model: its first length is the declared width
          const w = r.style.borderTopWidth || /[\d.]+px/.exec(r.style.getPropertyValue('border'))?.[0]
          if (['.tkey', '.key-gomb', '.kij'].includes(sel) && w) (out[sel] ??= []).push(w)
        }
      })
    }
    return out
  })
  expect(declared['.tkey'], 'the header key').toContain('1.5px')
  expect(declared['.key-gomb'], 'the first screen\'s keys').toEqual(['1.5px'])
  expect(declared['.kij'], 'the first screen\'s screen').toEqual(['1.5px'])
})

const lum = (hexColor: string) => {
  const c = (i: number) => {
    const v = parseInt(hexColor.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * c(0) + 0.7152 * c(1) + 0.0722 * c(2)
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

for (const scheme of ['light', 'dark'] as const) {
  test(`rendered pairs keep their contrast (${scheme}): text 4.5, links 4.5, pens 3`, async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: scheme })
    const page = await ctx.newPage()
    await home(page)
    await expect(page.locator('html')).toHaveClass(/jel-vege/) // the chunk has started and its load sequence has ended
    const c = await page.evaluate(() => {
      const col = (sel: string, prop: 'color' | 'backgroundColor' | 'stroke') => getComputedStyle(document.querySelector(sel)!)[prop as 'color']
      return {
        ink: col('.sub', 'color'),
        soft: col('.fadat dt', 'color'),
        link: col('.fdata a', 'color'),
        bg: col('#nyitas', 'backgroundColor'),
        red: col('.pen-r', 'stroke'),
      }
    })
    const bg = hex(c.bg)
    expect(ratio(hex(c.ink), bg)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(hex(c.soft), bg)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(hex(c.link), bg)).toBeGreaterThanOrEqual(4.5)
    if (c.red.startsWith('rgb')) expect(ratio(hex(c.red), bg)).toBeGreaterThanOrEqual(3)
    await ctx.close()
  })
}

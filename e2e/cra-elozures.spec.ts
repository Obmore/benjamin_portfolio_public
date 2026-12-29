import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { CRA_OLDAL } from '../src/content/cra-elozures'
import { AMOUNTS, VAT_LABEL } from '../src/data/pricing'

// /cra-elozures/ (the CRA pre-screening): a Hungarian-only page on the shared layer, in the preview build (the live build leaves it out while its gate is closed: scripts/check-cra-elozures.mjs).
// What the page says is src/content/cra-elozures.ts; these checks hold the structure, the one price, the one contact address, the entry links, the language switch and the layout of the sample table.
const PATH = '/cra-elozures/'
const EMAIL = 'ott.benjamin.ev@ottbenjamin.hu'
const NBSP = '\u00a0'
const huf = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + `${NBSP}Ft`
const WIDTHS = [320, 360, 727, 1024, 1280] as const

async function goto(page: Page, path = PATH): Promise<void> {
  const response = await page.goto(path, { waitUntil: 'networkidle' })
  expect([200, 304], `${path} status`).toContain(response?.status())
  await page.evaluate(() => document.fonts.ready)
}

test.describe('/cra-elozures/', () => {
  test('head and structure: Hungarian, indexable, one H1 and the seven H2 in order, no form, no content picture', async ({ page }) => {
    await goto(page)
    await expect(page.locator('html')).toHaveAttribute('lang', 'hu')
    await expect(page).toHaveTitle(`${CRA_OLDAL.cim} – Ott Benjámin`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://ev.ottbenjamin.hu${PATH}`)
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0)
    await expect(page.locator('h1')).toHaveText(CRA_OLDAL.cim)
    await expect(page.locator('h2')).toHaveText([CRA_OLDAL.kinek.cim, CRA_OLDAL.kap.cim, CRA_OLDAL.nem.cim, CRA_OLDAL.folyamat.cim, CRA_OLDAL.idoAr.cim, CRA_OLDAL.minta.cim, CRA_OLDAL.kapcsolat.cim])
    await expect(page.locator('main').locator('form, input, textarea, select')).toHaveCount(0)
    // no content picture: the one decoration beside the title (the Mérnöki close-up still, one per theme, the other hidden) has an empty alt
    await expect(page.locator('main img:not([alt=""])')).toHaveCount(0)
    await expect(page.locator('main img[alt=""]')).toHaveCount(2)
    await expect(page.locator('main img[alt=""]').filter({ visible: true })).toHaveCount(1)
    await expect(page.locator('header [aria-current="page"]')).toHaveCount(0)
  })

  test('the text: the introduction, the four steps in order, what it is not, the sample marked as invented', async ({ page }) => {
    await goto(page)
    const main = page.locator('main')
    await expect(main).toContainText('2026. szeptember 11. óta él')
    await expect(main).toContainText('2027. december 11-től alkalmazandók')
    await expect(page.locator('#folyamat + ol > li')).toHaveText(CRA_OLDAL.folyamat.lepesek)
    await expect(page.locator('#mit-nem + p')).toHaveText(CRA_OLDAL.nem.szoveg)
    await expect(page.locator('.cra-jelzes')).toHaveText(CRA_OLDAL.minta.jelzes)
    await expect(page.locator('.cra-tabla caption')).toHaveText(CRA_OLDAL.minta.tablaCim)
    await expect(page.locator('.cra-tabla tbody tr')).toHaveCount(CRA_OLDAL.minta.sorok.length)
    await expect(page.locator('.cra-tabla thead th')).toHaveText([CRA_OLDAL.minta.fejlec.terulet, CRA_OLDAL.minta.fejlec.megfigyeles, CRA_OLDAL.minta.fejlec.teendo])
    // the wording rules: nothing it must not claim (the full list is scripts/lib/cra-szabaly.mjs, held on the built page by check:cra)
    const text = (await main.innerText()).replaceAll(NBSP, ' ')
    for (const tilos of [/audit/i, /CRA-kész/i, /CRA-megfelelő/i, /megfelelőségi felmérés/i, /tanúsított/i, /forgalomban lévő/i]) expect(text).not.toMatch(tilos)
    expect(text.match(/tanúsítás|megfelelőségértékelés/g)).toHaveLength(2)
    expect(text).toContain('nem tanúsítás, nem megfelelőségértékelés')
  })

  test('the one price comes from pricing.ts, once, beside its VAT label; no payment terms on the page but the one sentence that there is no advance', async ({ page }) => {
    await goto(page)
    const text = (await page.locator('main').innerText()).replaceAll(NBSP, ' ')
    const amounts = [...text.matchAll(/\d[\d ]*\d? Ft\b/g)].map((m) => m[0])
    expect(amounts).toEqual([huf(AMOUNTS.craPrescreen).replaceAll(NBSP, ' ')])
    await expect(page.locator('.cra-ar')).toHaveText(huf(AMOUNTS.craPrescreen))
    expect(text.split(VAT_LABEL.hu).length - 1).toBe(1)
    expect(text).toContain(CRA_OLDAL.idoAr.eloleg)
    for (const nem of [/előleg/i, /fizetési (határidő|ütem)/i, /átutal/i, /kedvező/i]) expect(text.replace(CRA_OLDAL.idoAr.eloleg, '')).not.toMatch(nem)
  })

  test('contact: the one business address as a plain mail link, no phone link, nothing loaded from another origin', async ({ page }) => {
    const foreign: string[] = []
    page.on('request', (r) => {
      if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) foreign.push(r.url())
    })
    await goto(page)
    const links = page.locator('main a[href^="mailto:"]')
    await expect(links).toHaveCount(1)
    await expect(links).toHaveAttribute('href', `mailto:${EMAIL}`)
    await expect(links).toHaveText(EMAIL)
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
    expect(foreign).toEqual([])
  })

  test('the language switch leads to the English home page (no English twin); no English page links here', async ({ page, request }) => {
    await goto(page)
    const masik = page.locator('[data-nyelv-masik]')
    await expect(masik).toHaveAttribute('href', '/en/')
    await expect(masik).toHaveAttribute('data-nyelv-fooldal', '')
    expect((await request.get('/en/cra-elozures/')).status()).toBe(404)
    for (const url of ['/en/', '/en/website/', '/en/engineering/', '/en/contact/', '/en/imprint/']) {
      await page.goto(url)
      await expect(page.locator('a[href="/cra-elozures/"]'), url).toHaveCount(0)
      await expect(page.locator('[data-csak-hu]'), url).toHaveCount(0)
    }
  })

  test('the entry links: the footer of every Hungarian page and the engineering page lead here; on this page the footer entry is plain text', async ({ page }) => {
    for (const url of ['/', '/weboldal/', '/mernoki/', '/kapcsolat/', '/impresszum/', '/aszf/', '/adatkezeles/']) {
      await page.goto(url)
      await expect(page.locator('footer a[href="/cra-elozures/"]'), url).toHaveCount(1)
    }
    await page.goto('/mernoki/')
    await expect(page.locator('main a[href="/cra-elozures/"]')).toHaveCount(1)
    await goto(page)
    await expect(page.locator('footer a[href="/cra-elozures/"]')).toHaveCount(0)
    await expect(page.locator('footer [aria-current="page"]')).toHaveCount(1)
    await page.goto('/mernoki/')
    await page.locator('footer a[href="/cra-elozures/"]').click()
    await expect(page).toHaveURL(new RegExp(`${PATH}$`))
  })

  test('the sample table is a table on a wide screen and stacked rows with column names on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto(page)
    await expect(page.locator('.cra-tabla thead')).toBeVisible()
    const wide = await page.locator('.cra-tabla tbody tr').first().evaluate((tr) => getComputedStyle(tr).display)
    expect(wide).toBe('table-row')
    await page.setViewportSize({ width: 375, height: 800 })
    await expect(page.locator('.cra-tabla thead')).not.toBeInViewport()
    const stacked = await page.locator('.cra-tabla tbody tr').first().evaluate((tr) => getComputedStyle(tr).display)
    expect(stacked).toBe('block')
    // a stacked row is as wide as the table, not squeezed into the first column's share
    const widths = await page.locator('.cra-tabla').evaluate((t) => ({ table: t.getBoundingClientRect().width, row: t.querySelector('tbody tr')!.getBoundingClientRect().width, cell: t.querySelector('tbody td')!.getBoundingClientRect().width }))
    expect(widths.row).toBeGreaterThanOrEqual(widths.table - 1)
    expect(widths.cell).toBeGreaterThanOrEqual(widths.table - 1)
    const label = await page.locator('.cra-tabla tbody tr').first().locator('td').first().evaluate((td) => getComputedStyle(td, '::before').content)
    expect(label).toBe(`"${CRA_OLDAL.minta.fejlec.megfigyeles}: "`)
    // the roles keep it a table for assistive technology
    await expect(page.locator('.cra-tabla')).toHaveAttribute('role', 'table')
    await expect(page.locator('.cra-tabla tbody th[role="rowheader"]')).toHaveCount(CRA_OLDAL.minta.sorok.length)
  })

  for (const width of WIDTHS) {
    test(`no horizontal scrolling and no axe violations at ${width} px, light and dark`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        await goto(page)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${scheme} overflow`).toBeLessThanOrEqual(0)
        const axe = await new AxeBuilder({ page }).analyze()
        expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${scheme} axe`).toEqual([])
      }
    })
  }
})

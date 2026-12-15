import { expect, test, type Page } from '@playwright/test'
import { PAROK } from '../src/content/en/nyelvek'
import { EN_PATHS } from './pages'
import { betukBetoltve } from './support/betuk'

// The language pair "HU | EN" in the workbench header: where it leads, that nothing is stored for it, that the legal pages carry the #fragment over, that it fits the header,
// and that an English page reads English (the preview build has every English page; the live build is checked by scripts/check-nyelv.mjs).

const MAGYAR_SZO = /[\p{L}]*[áéíóöőúüű][\p{L}]*/giu
/** Words with Hungarian letters that may stand in English text: the same names as ENGEDELYEZETT_SZAVAK in scripts/lib/nyelv-szabaly.mjs, lower-case (the page upper-cases some labels with CSS). */
const ENGEDELYEZETT = new Set(['benjámin', 'sárhida', 'lélek', 'cianotípia', 'gépgyár', 'tér', 'bátrabb'])

/** The words with Hungarian letters in what a visitor reads of the page, elements marked lang="hu" left out. */
async function magyarSzavak(page: Page): Promise<string[]> {
  const szoveg = await page.evaluate(() => {
    const klon = document.body.cloneNode(true) as HTMLElement
    for (const e of klon.querySelectorAll('[lang="hu"], script, style, noscript')) e.remove()
    const attr = [...klon.querySelectorAll('[alt],[aria-label],[title]')].flatMap((e) => ['alt', 'aria-label', 'title'].map((a) => e.getAttribute(a) ?? ''))
    // the text nodes one by one: `textContent` would glue the words of neighbouring elements into one
    const szavak: string[] = []
    const bejaro = document.createTreeWalker(klon, NodeFilter.SHOW_TEXT)
    for (let n = bejaro.nextNode(); n; n = bejaro.nextNode()) szavak.push(n.textContent ?? '')
    return `${szavak.join(' ')}\n${attr.join('\n')}`
  })
  return [...new Set((szoveg.match(MAGYAR_SZO) ?? []).map((s) => s.toLowerCase()).filter((s) => !ENGEDELYEZETT.has(s)))]
}

const csoport = (page: Page) => page.locator('header .nyelv').first()

test.describe('the language pair', () => {
  for (const par of PAROK) {
    test(`${par.hu} and ${par.en} lead to each other`, async ({ page }) => {
      await page.goto(par.hu)
      await expect(page.locator('html')).toHaveAttribute('lang', 'hu')
      await expect(csoport(page).locator('[aria-current="true"]')).toHaveText('HU')
      await csoport(page).getByRole('link', { name: 'EN – English' }).click()
      await expect(page).toHaveURL((u) => u.pathname === par.en)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(csoport(page).locator('[aria-current="true"]')).toHaveText('EN')
      await csoport(page).getByRole('link', { name: 'HU – magyar' }).click()
      await expect(page).toHaveURL((u) => u.pathname === par.hu)
      await expect(page.locator('html')).toHaveAttribute('lang', 'hu')
    })
  }

  test('the current language is plain text, not a link, and the other one is reachable by keyboard', async ({ page }) => {
    await page.goto('/weboldal/')
    const nyelv = csoport(page)
    await expect(nyelv).toHaveAttribute('role', 'group')
    await expect(nyelv.locator('a')).toHaveCount(1)
    await nyelv.getByRole('link', { name: 'EN – English' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL((u) => u.pathname === '/en/website/')
  })

  test('on a legal page a fragment goes with the switch, both ways', async ({ page }) => {
    await page.goto('/impresszum/#top')
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/imprint/' && u.hash === '#top')
    await csoport(page).getByRole('link', { name: 'HU – magyar' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/impresszum/' && u.hash === '#top')
  })

  test('a page without an English counterpart leads to the English home page and leaves the fragment behind', async ({ page }) => {
    await page.goto('/aszf/#elso-resz')
    const link = csoport(page).getByRole('link', { name: 'EN – English' })
    await expect(link).toHaveAttribute('data-nyelv-fooldal', '')
    await link.click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/' && u.hash === '')
  })

  test('the choice is a link and nothing else: no cookie and no storage key', async ({ page, context }) => {
    await page.goto('/mernoki/')
    const kulcsok = () => page.evaluate(() => ({ local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort(), cookie: document.cookie }))
    const elotte = await kulcsok()
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/engineering/')
    const utana = await kulcsok()
    expect(utana).toEqual(elotte)
    expect(utana).toEqual({ local: [], session: [], cookie: '' })
    expect((await context.cookies()).map((c) => c.name)).toEqual([])
  })

  test('the Hungarian-only pages the English footer links are labelled, and tell the browser their language', async ({ page }) => {
    await page.goto('/en/')
    for (const [href, nev] of [['/aszf/', 'Terms (Hungarian)'], ['/adatkezeles/', 'Privacy notice (Hungarian)']] as const) {
      const link = page.locator(`footer a[href="${href}"]`)
      await expect(link).toHaveText(nev)
      await expect(link).toHaveAttribute('hreflang', 'hu')
    }
  })
})

test.describe('the English pages', () => {
  for (const ut of [...EN_PATHS, '/en/imprint/']) {
    test(`${ut} reads English and carries the language head`, async ({ page }) => {
      await page.goto(ut)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      expect(await magyarSzavak(page), 'words with Hungarian letters in the English page (mark a Hungarian element lang="hu")').toEqual([])
      const par = PAROK.find((p) => p.en === ut)!
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://ev.ottbenjamin.hu${ut}`)
      await expect(page.locator('link[rel="alternate"][hreflang="hu"]')).toHaveAttribute('href', `https://ev.ottbenjamin.hu${par.hu}`)
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `https://ev.ottbenjamin.hu${ut}`)
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `https://ev.ottbenjamin.hu${par.hu}`)
    })
  }

  test('the English offer pages show their prices in forints, with the same amounts as the Hungarian pages', async ({ page }) => {
    const ertekek = async (ut: string, re: RegExp) => {
      await page.goto(ut)
      const szoveg = (await page.locator('main').innerText()).replace(/[\u00a0\u202f]/g, ' ')
      return [...szoveg.matchAll(re)].map((m) => Number(m[1].replace(/\D/g, ''))).sort((a, b) => a - b)
    }
    for (const [hu, en] of [['/weboldal/', '/en/website/'], ['/mernoki/', '/en/engineering/']] as const) {
      const huArak = await ertekek(hu, /(\d{1,3}(?: \d{3})*) Ft/g)
      const enArak = await ertekek(en, /\bHUF (\d{1,3}(?:,\d{3})*)(?!\d)/g)
      expect(enArak.length, en).toBeGreaterThan(3)
      expect(enArak, en).toEqual(huArak)
      await page.goto(en)
      expect(await page.locator('main').innerText(), en).not.toMatch(/\bFt\b|€|\bEUR\b/)
    }
  })

  test('the English terms foot says in which language the quote and the terms are; it keeps two paragraphs and the one link', async ({ page }) => {
    await page.goto('/en/website/')
    await expect(page.locator('.feltetelek p')).toHaveCount(2)
    await expect(page.locator('.feltetelek p').nth(1)).toContainText('I write quotes and correspond in English if you prefer; the terms are available in Hungarian only.')
    await expect(page.locator('.feltetelek a')).toHaveCount(1)
  })

  test('the English pages do not scroll sideways at the narrowest phone width', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    for (const ut of [...EN_PATHS, '/en/imprint/']) {
      await page.goto(ut)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${ut} at 320 px`).toBeLessThanOrEqual(320)
    }
  })
})

test.describe('the language pair fits the header at phone and tablet widths', () => {
  for (const [w, h] of [[280, 640], [320, 640], [360, 740], [390, 800], [600, 800], [824, 800], [1099, 800], [1100, 800], [1280, 800]] as const) {
    for (const ut of ['/', '/en/', '/weboldal/', '/en/website/', '/impresszum/']) {
      test(`${ut} at ${w} px: the pair is inside the screen, one row, and each half a 32 px target`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h })
        await page.goto(ut)
        await betukBetoltve(page)
        const adat = await page.evaluate(() => {
          const n = document.querySelector<HTMLElement>('header .nyelv')!.getBoundingClientRect()
          const felek = [...document.querySelectorAll<HTMLElement>('header .nyelv-most, header .nyelv-masik')].map((e) => e.getBoundingClientRect())
          const kapcsolat = document.querySelector<HTMLElement>('header .mf-kapcsolat')!.getBoundingClientRect()
          return { left: n.left, right: n.right, vw: window.innerWidth, sorok: new Set(felek.map((r) => Math.round(r.top))).size, minH: Math.min(...felek.map((r) => r.height)), kapcsolatJobb: kapcsolat.right, sw: document.documentElement.scrollWidth }
        })
        expect(adat.left).toBeGreaterThanOrEqual(0)
        expect(adat.right).toBeLessThanOrEqual(adat.vw)
        expect(adat.sorok).toBe(1)
        expect(adat.minH).toBeGreaterThanOrEqual(32)
        expect(adat.kapcsolatJobb, 'the Kapcsolat button stands left of the pair').toBeLessThanOrEqual(adat.left)
        expect(adat.sw).toBeLessThanOrEqual(adat.vw)
      })
    }
  }
})

test.describe('the language pair focus ring', () => {
  for (const mozgas of ['no-preference', 'reduce'] as const) {
    test(`the keyboard ring is the brand's gold line around the other language (${mozgas})`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: mozgas })
      const page = await ctx.newPage()
      for (const ut of ['/impresszum/', '/en/imprint/', '/', '/weboldal/']) {
        await page.goto(ut)
        const link = page.locator('header .nyelv a.nyelv-masik')
        await link.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true }))
        await expect.poll(() => link.evaluate((e) => e.matches(':focus-visible'))).toBe(true)
        const gyuru = await link.evaluate((e) => {
          const s = getComputedStyle(e)
          const i = document.createElement('i')
          i.style.color = 'var(--jel)'
          document.body.append(i)
          const jel = getComputedStyle(i).color
          i.remove()
          return { stilus: s.outlineStyle, szel: parseFloat(s.outlineWidth), azonos: s.outlineColor === jel }
        })
        // the Rajzlap system's focus ring (DESIGN.md): a 2 px dashed gold line
        expect(gyuru.stilus, ut).toBe('dashed')
        expect(gyuru.szel, ut).toBeGreaterThanOrEqual(2)
        expect(gyuru.azonos, `${ut}: the ring is the gold signal colour`).toBe(true)
      }
      await ctx.close()
    })
  }
})

test.describe('the language switch keeps the section', () => {
  test('the imprint has no section anchor to invent, so the switch adds none', async ({ page }) => {
    for (const ut of ['/impresszum/', '/en/imprint/']) {
      await page.goto(ut)
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', 'https://ev.ottbenjamin.hu/impresszum/')
    }
    await page.goto('/impresszum/')
    await page.evaluate(() => window.scrollTo(0, 400))
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/imprint/' && u.hash === '')
    await csoport(page).getByRole('link', { name: 'HU – magyar' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/impresszum/' && u.hash === '')
  })
})

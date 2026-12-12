import { expect, test, type Page } from '@playwright/test'
import { PAROK } from '../src/content/en/nyelvek'
import { EN_PATHS } from './pages'

// The language pair "HU | EN" on the plain pages (the world's bar has its own spec, vilag-nyelv.spec.ts): where it leads, that the #fragment goes with it, that nothing is stored for it,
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
    await page.goto('/munkaim/')
    const nyelv = csoport(page)
    await expect(nyelv).toHaveAttribute('role', 'group')
    await expect(nyelv.locator('a')).toHaveCount(1)
    await nyelv.getByRole('link', { name: 'EN – English' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL((u) => u.pathname === '/en/works/')
  })

  test('arriving at #kapcsolat shows the section, and the language link does not keep that fragment', async ({ page }) => {
    // The address bar drops #kapcsolat (src/site/keret.ts). The HU|EN link is not given the fragment back, so a later switch follows the bar.
    await page.goto('/megrendeles/#kapcsolat')
    await expect.poll(() => page.evaluate(() => location.hash), { timeout: 15_000 }).toBe('')
    await expect(page.locator('#kapcsolat')).toBeVisible()
    const en = csoport(page).getByRole('link', { name: 'EN – English' })
    await expect(en).not.toHaveAttribute('href', /#/)
    await en.click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/packages/' && u.hash === '')
  })

  test('a fragment other than #kapcsolat goes with the switch', async ({ page }) => {
    await page.goto('/megrendeles/#szolgaltatas-bemutatkozo')
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/packages/' && u.hash === '#szolgaltatas-bemutatkozo')
    await expect(page.locator('#szolgaltatas-bemutatkozo')).toBeVisible()
  })

  test('a page without an English counterpart leads to the English home page and leaves the fragment behind', async ({ page }) => {
    await page.goto('/aszf/#elso-resz')
    const link = csoport(page).getByRole('link', { name: 'EN – English' })
    await expect(link).toHaveAttribute('data-nyelv-fooldal', '')
    await link.click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/' && u.hash === '')
  })

  test('the choice is a link and nothing else: no cookie, and no storage key but the theme keys', async ({ page, context }) => {
    await page.goto('/munkaim/')
    const kulcsok = () => page.evaluate(() => ({ local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort(), cookie: document.cookie }))
    const elotte = await kulcsok()
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/works/')
    const utana = await kulcsok()
    expect(utana).toEqual(elotte)
    expect(utana.cookie).toBe('')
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
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://ottbenjamin.hu${ut}`)
      await expect(page.locator('link[rel="alternate"][hreflang="hu"]')).toHaveAttribute('href', `https://ottbenjamin.hu${par.hu}`)
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `https://ottbenjamin.hu${ut}`)
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `https://ottbenjamin.hu${par.hu}`)
    })
  }

  test('the English packages page shows its prices in forints, with the same amounts as the Hungarian page', async ({ page }) => {
    const ertekek = async (ut: string, re: RegExp) => {
      await page.goto(ut)
      const szoveg = (await page.locator('main').innerText()).replace(/[  ]/g, ' ')
      return [...szoveg.matchAll(re)].map((m) => Number(m[1].replace(/\D/g, ''))).sort((a, b) => a - b)
    }
    const hu = await ertekek('/megrendeles/', /(\d{1,3}(?: \d{3})*) Ft/g)
    const en = await ertekek('/en/packages/', /\bHUF (\d{1,3}(?:,\d{3})*)(?!\d)/g)
    expect(en.length).toBeGreaterThan(5)
    expect(en).toEqual(hu)
    await page.goto('/en/packages/')
    const szoveg = await page.locator('main').innerText()
    expect(szoveg).not.toMatch(/\bFt\b|€|\bEUR\b/)
  })

  test('the English packages foot says in which language the quote and the terms are; it keeps two paragraphs and the one link', async ({ page }) => {
    await page.goto('/en/packages/')
    await expect(page.locator('.cs-lab p')).toHaveCount(2)
    await expect(page.locator('.cs-lab p').nth(1)).toContainText('I write quotes and correspond in English if you prefer; the terms are available in Hungarian only.')
    await expect(page.locator('.cs-lab a')).toHaveCount(1)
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
  for (const [w, h] of [[320, 640], [360, 740], [390, 800], [480, 800], [600, 800], [727, 800], [824, 800], [1280, 800]] as const) {
    for (const ut of ['/', '/en/', '/munkaim/', '/en/works/']) {
      test(`${ut} at ${w} px: the pair is inside the screen and the links keep one row`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h })
        await page.goto(ut)
        const adat = await page.evaluate(() => {
          const n = document.querySelector<HTMLElement>('header .nyelv')!.getBoundingClientRect()
          const links = [...document.querySelectorAll<HTMLElement>('header nav a')].map((a) => a.getBoundingClientRect())
          return { left: n.left, right: n.right, vw: window.innerWidth, h: n.height, tops: new Set(links.map((r) => Math.round(r.top))).size, sw: document.documentElement.scrollWidth }
        })
        expect(adat.left).toBeGreaterThanOrEqual(0)
        expect(adat.right).toBeLessThanOrEqual(adat.vw)
        expect(adat.h).toBeGreaterThanOrEqual(32)
        expect(adat.sw).toBeLessThanOrEqual(adat.vw)
        // the plain header's links stay on one row (the subpage bar lays its links out on its own second row at phone widths, and is not measured here)
        if (ut === '/' || ut === '/en/') expect(adat.tops).toBe(1)
      })
    }
  }
})

/** The operable blue (--kezel) as the three channels a screenshot can be compared with. */
async function kezelSzin(page: Page): Promise<number[]> {
  const szin = await page.evaluate(() => {
    const i = document.createElement('i')
    i.style.color = 'var(--kezel)'
    document.body.append(i)
    const c = getComputedStyle(i).color
    i.remove()
    return c
  })
  return (szin.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
}

/** One pixel of a screenshot, as red, green, blue. */
async function keppont(page: Page, x: number, y: number): Promise<number[]> {
  const kep = (await page.screenshot({ clip: { x, y, width: 1, height: 1 } })).toString('base64')
  return page.evaluate(async (adat) => {
    const img = new Image()
    img.src = `data:image/png;base64,${adat}`
    await img.decode()
    const c = new OffscreenCanvas(1, 1).getContext('2d')!
    c.drawImage(img, 0, 0)
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3)
  }, kep)
}

const kozel = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) <= 12)

test.describe('the language pair focus ring and the one line at 320 px', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const mozgas of ['no-preference', 'reduce'] as const) {
      test(`the keyboard ring is the operable blue around the whole pair (${scheme}, ${mozgas})`, async ({ browser }) => {
        const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 390, height: 800 } })
        const page = await ctx.newPage()
        await page.emulateMedia({ reducedMotion: mozgas, colorScheme: scheme })
        // The subpage pill clips a ring drawn on the half (overflow: hidden). The home header does not. Both must show the group's ring.
        for (const ut of ['/impresszum/', '/en/imprint/', '/']) {
          await page.goto(ut)
          await page.evaluate(() => document.fonts.ready)
          await page.evaluate((s) => document.documentElement.setAttribute('data-tema', s === 'dark' ? 'sotet' : 'vilagos'), scheme)
          const link = page.locator('header .nyelv a.nyelv-masik')
          await link.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true }))
          await expect.poll(() => link.evaluate((e) => e.matches(':focus-visible'))).toBe(true)
          const gyuru = await page.locator('header .nyelv').evaluate((e) => {
            const s = getComputedStyle(e)
            return { stilus: s.outlineStyle, szel: s.outlineWidth, tav: s.outlineOffset }
          })
          expect(gyuru, ut).toEqual({ stilus: 'solid', szel: '3px', tav: '3px' })
          const token = await kezelSzin(page)
          const doboz = (await page.locator('header .nyelv').boundingBox())!
          // The ring sits 3 px outside the pair and is 3 px thick: a pixel about 4 px past the middle of the right edge is the ring, not the page.
          const x = Math.round(doboz.x + doboz.width + 4)
          const y = Math.round(doboz.y + doboz.height / 2)
          const pont = await keppont(page, x, y)
          expect(kozel(pont, token), `${ut} ${scheme}: the pixel above the pair (${pont}) is the operable blue (${token})`).toBe(true)
        }
        await ctx.close()
      })
    }
  }

  test('at 320 px HU and EN stay on one line, and on a subpage the pair stays on the name row', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    for (const ut of ['/', '/en/', '/impresszum/', '/en/imprint/', '/munkaim/', '/en/works/', '/megrendeles/', '/en/packages/']) {
      await page.goto(ut)
      await page.evaluate(() => document.fonts.ready)
      const m = await page.evaluate(() => {
        const felek = [...document.querySelectorAll<HTMLElement>('header .nyelv-most, header .nyelv-masik')].map((e) => e.getBoundingClientRect())
        const n = document.querySelector('header .nyelv')!.getBoundingClientRect()
        const kulcs = document.querySelector('.tkey')!.getBoundingClientRect()
        return {
          sorok: new Set(felek.map((r) => Math.round(r.top))).size,
          magas: n.height,
          ugyanott: Math.abs(n.top - kulcs.top) < 2,
          tul: document.documentElement.scrollWidth - innerWidth,
        }
      })
      expect(m.sorok, `${ut}: HU and EN on one line`).toBe(1)
      expect(m.magas, `${ut}: the pair is one row tall`).toBeLessThanOrEqual(44.5)
      expect(m.tul, `${ut}: no sideways scroll`).toBeLessThanOrEqual(0)
      // The home row cannot hold the links, the 44 px key and the pair together (the links keep their row). A subpage's name row can.
      if (ut !== '/' && ut !== '/en/') expect(m.ugyanott, `${ut}: the pair stays on the name's row`).toBe(true)
    }
  })
})

test.describe('the language switch keeps the section', () => {
  test('an existing section anchor stays with the switch, both ways', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [hu, en, id] of [['/munkaim/', '/en/works/', '#evek'], ['/', '/en/', '#munkak']] as const) {
      await page.goto(`${hu}${id}`)
      await csoport(page).getByRole('link', { name: 'EN – English' }).click()
      await expect(page).toHaveURL((u) => u.pathname === en && u.hash === id)
      await expect(page.locator(id)).toBeVisible()
      await csoport(page).getByRole('link', { name: 'HU – magyar' }).click()
      await expect(page).toHaveURL((u) => u.pathname === hu && u.hash === id)
      await expect(page.locator(id)).toBeVisible()
    }
  })

  test('the imprint has no section anchor to invent, so the switch adds none', async ({ page }) => {
    for (const ut of ['/impresszum/', '/en/imprint/']) {
      await page.goto(ut)
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', 'https://ottbenjamin.hu/impresszum/')
    }
    await page.goto('/impresszum/')
    await page.evaluate(() => window.scrollTo(0, 400))
    await csoport(page).getByRole('link', { name: 'EN – English' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/en/imprint/' && u.hash === '')
    await csoport(page).getByRole('link', { name: 'HU – magyar' }).click()
    await expect(page).toHaveURL((u) => u.pathname === '/impresszum/' && u.hash === '')
  })
})

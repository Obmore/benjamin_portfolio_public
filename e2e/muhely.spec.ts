import { expect, test } from '@playwright/test'
import { ASZTAL } from '../src/content/asztal'
import { VALASZIDO, VALLALKOZO } from '../src/content/alapadatok'
import { VALASZIDO as VALASZIDO_EN } from '../src/content/en/alapadatok'
import { RESZEK as RESZEK_EN } from '../src/content/en/reszek'
import { MARAD } from '../src/content/csomagok'
import { RESZEK } from '../src/content/reszek'
import { TERMEKLEIRAS as TERMEKLEIRAS_EN } from '../src/content/en/szegmensek/termekleiras'
import { TERMEKLEIRAS } from '../src/content/szegmensek/termekleiras'
import { ATIRANYITASOK, KARRIER_HELYE } from '../src/content/atiranyitasok'
import { ALL_PATHS } from './pages'

// The site as a technical drawing sheet ("B · Rajzlap", the owner-approved UI spec of 2026-12-14; DESIGN.md): the first screen contract, the two doors as the parts list,
// the part pages, the header, real paths without #, the motion control in the title block, the redirects of the old addresses, the light theme on a light system with no old theme menu, and the
// drawing language (no glow, no pill radii, codes on desktop only). The working drawing of the home page has its own file, e2e/sor.spec.ts.

const RESZ_UTAK = { weboldal: '/weboldal/', mernoki: '/mernoki/' } as const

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

  test('the home page names partners the contact page has, and both part pages say what the client keeps', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.bizonyitek a')).toHaveAttribute('href', '/kapcsolat/')
    const nevek = RESZEK.kapcsolat.partnerek.map((p) => p.nev as string)
    for (const nev of ASZTAL.bizonyitek.nevek.split(', ')) expect(nevek).toContain(nev.replace(/ \(.*\)$/, ''))
    await expect(page.locator('.bizonyitek')).toContainText(ASZTAL.bizonyitek.nevek)
    for (const ut of ['/weboldal/', '/mernoki/']) {
      await page.goto(ut)
      await expect(page.locator('.marad dt')).toHaveText(MARAD.sorok.map((s) => s.cim))
      await expect(page.locator('.marad a')).toHaveAttribute('href', '/aszf/')
    }
  })

  test('the contact button leads to /kapcsolat/, which offers the mail address', async ({ page }) => {
    await page.goto('/')
    await page.locator('.mf-kapcsolat').click()
    await expect(page).toHaveURL('/kapcsolat/')
    await expect(page.locator('.mf-kapcsolat')).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.kapcs-email a')).toHaveAttribute('href', /^mailto:/)
  })

  test('no link on any page navigates by a # in the address (DESIGN.md: real paths), apart from the skip link, the terms anchor, the home name\'s "Kivel beszél" anchor, the engineering lead\'s way to the custom work and the home note\'s way to the measurement chain', async ({ page }) => {
    for (const ut of ALL_PATHS) {
      await page.goto(ut)
      const rossz = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
          .map((a) => a.getAttribute('href') ?? '')
          .filter((h) => h !== '#tartalom' && !h.startsWith('/aszf/#') && !h.startsWith('#') && !/^\/(?:kapcsolat|en\/contact)\/#benjamin$/.test(h) && !/^\/(?:weboldal|en\/website)\/#egyedi$/.test(h) && !/^\/(?:mernoki|en\/engineering)\/#lanc$/.test(h)),
      )
      expect(rossz, ut).toEqual([])
    }
  })

  test('the home page\'s name leads to who the visitor talks to: "Kivel beszél" and the three steps of "Hogyan dolgozom" on the contact page', async ({ page }) => {
    await page.goto('/')
    const nev = page.locator('.hos-elo a')
    await expect(nev).toHaveText(ASZTAL.kicker.nev)
    await nev.click()
    await expect(page).toHaveURL(/\/kapcsolat\/#benjamin$/)
    const rolam = page.locator('#benjamin')
    await expect(rolam).toBeInViewport()
    await expect(rolam.locator('h2')).toHaveText(RESZEK.kapcsolat.rolamCim)
    await expect(page.locator('.kapcs-hogyan h2')).toHaveText(RESZEK.kapcsolat.lepesekCim)
    await expect(page.locator('.kapcs-hogyan .kapcs-lepesek h3')).toHaveText(RESZEK.kapcsolat.lepesek.map((l) => l.cim))
    // the partners: each name with its line, a link where the owner gave one
    const partnerek = page.locator('.kapcs-partnerek li')
    await expect(partnerek).toHaveCount(RESZEK.kapcsolat.partnerek.length)
    for (const [i, p] of RESZEK.kapcsolat.partnerek.entries()) {
      await expect(partnerek.nth(i).locator('small')).toHaveText(p.sor)
      if ('href' in p) await expect(partnerek.nth(i).locator('a')).toHaveAttribute('href', p.href)
      else await expect(partnerek.nth(i).locator('a')).toHaveCount(0)
      // a hyphenated compound ("AI-fejlesztés") never breaks at its hyphen
      for (const szo of p.sor.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu) ?? []) await expect(partnerek.nth(i).locator('small .nb', { hasText: szo })).toHaveCount(1)
    }
    // a phone reads the page in its order: the message, who, how, then the partners
    await page.setViewportSize({ width: 390, height: 844 })
    const y = (s: string) => page.locator(s).evaluate((e) => e.getBoundingClientRect().top)
    expect(await y('.kapcs-uzenet')).toBeLessThan(await y('.kapcs-rolam'))
    expect(await y('.kapcs-rolam')).toBeLessThan(await y('.kapcs-hogyan'))
    expect(await y('.kapcs-hogyan')).toBeLessThan(await y('.kapcs-partner'))
  })

  test("the English home page's name leads to who the visitor talks to by an anchor that is no Hungarian word (#benjamin, the same in both languages)", async ({ page }) => {
    await page.goto('/en/')
    await expect(page.locator('.hos-elo a')).toHaveAttribute('href', '/en/contact/#benjamin')
    await page.goto('/en/contact/')
    await expect(page.locator('#benjamin h2')).toHaveCount(1)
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

test.describe('the way to the offers and to the address', () => {
  const NYELVEK = { '/weboldal/': RESZEK.weboldal, '/mernoki/': RESZEK.mernoki, '/en/website/': RESZEK_EN.weboldal, '/en/engineering/': RESZEK_EN.mernoki }

  for (const [ut, R] of Object.entries(NYELVEK)) {
    test(`${ut}: on a phone the jump under the lead goes to the offers, with the focus on their heading and no # in the address; on a wide screen there is none`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(ut)
      const ugras = page.locator('.rh-ugras [data-ugras]')
      await expect(ugras).toHaveText(R.ajanlatokCim)
      await expect(ugras).toBeInViewport()
      expect((await ugras.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await ugras.click()
      const cim = page.locator('#ajanlatok-cim')
      await expect(cim).toBeFocused()
      expect(await cim.evaluate((e) => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0)
      expect(await cim.evaluate((e) => e.getBoundingClientRect().top)).toBeLessThan(40)
      expect(new URL(page.url()).hash).toBe('')
      await page.setViewportSize({ width: 1440, height: 900 })
      await expect(ugras).toBeHidden()
    })

    test(`${ut}: the mail address stands as text under every request button, and one click selects the whole of it`, async ({ page }) => {
      await page.goto(ut)
      const cimek = page.locator('.gomb + .aj-email')
      await expect(cimek).toHaveCount(await page.locator('.gomb').count())
      for (const c of await cimek.all()) await expect(c).toHaveText(VALLALKOZO.email)
      await cimek.first().click()
      expect(await page.evaluate(() => getSelection()?.toString())).toBe(VALLALKOZO.email)
    })
  }

  test('without script the jump is a plain in-page link', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    await page.goto('/weboldal/')
    await page.locator('.rh-ugras [data-ugras]').click()
    await expect(page.locator('#ajanlatok-cim')).toBeInViewport()
    await context.close()
  })

  test('the engineering lead leads to the custom web work, in both languages', async ({ page }) => {
    for (const [ut, cel, R] of [['/mernoki/', '/weboldal/#egyedi', RESZEK.mernoki], ['/en/engineering/', '/en/website/#egyedi', RESZEK_EN.mernoki]] as const) {
      await page.goto(ut)
      await page.getByRole('link', { name: R.mas.link, exact: true }).click()
      await expect(page).toHaveURL(cel)
      await expect(page.locator('#egyedi h3')).toBeInViewport()
    }
  })

  test("the web page's lead leads down to the custom work, with no # in the address", async ({ page }) => {
    for (const [ut, R] of [['/weboldal/', RESZEK.weboldal], ['/en/website/', RESZEK_EN.weboldal]] as const) {
      await page.goto(ut)
      await page.locator('.rh-lead').getByRole('link', { name: R.mas.link, exact: true }).click()
      await expect(page.locator('#egyedi')).toBeFocused()
      await expect(page.locator('#egyedi h3')).toBeInViewport()
      expect(new URL(page.url()).hash, ut).toBe('')
    }
  })

  test('the product descriptions link the before-and-after sample and keep the free list, in both languages', async ({ page }) => {
    for (const [ut, T] of [['/weboldal/', TERMEKLEIRAS], ['/en/website/', TERMEKLEIRAS_EN]] as const) {
      await page.goto(ut)
      const linkek = page.locator('#termekleiras .aj-link')
      await expect(linkek).toHaveText([T.demo!.felirat!, T.hos.masodlagos!.felirat])
      await linkek.first().click()
      await expect(page).toHaveURL('/demos/termekoldal-ellenorzo/')
    }
  })

  test('the copy button puts the address on the clipboard and says so; where the browser refuses, the address is selected and the page says what to do', async ({ page }) => {
    // a clipboard of the test's own: this file runs in Firefox and WebKit too, where a test cannot be given the right to read the real one
    await page.addInitScript(() => {
      const w = window as unknown as { __masolt: string[]; __tilt: boolean }
      w.__masolt = []
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { if (w.__tilt) throw new Error('refused'); w.__masolt.push(t) } } })
    })
    for (const [ut, M] of [['/weboldal/', RESZEK.masolas], ['/mernoki/', RESZEK.masolas], ['/kapcsolat/', RESZEK.masolas], ['/en/contact/', RESZEK_EN.masolas]] as const) {
      await page.goto(ut)
      await expect(page.locator('.masolas'), ut).toHaveCount(await page.locator('[data-masolando]').count())
      const gomb = page.locator('.masolas').first()
      const allapot = page.locator('.masolas-allapot').first()
      await expect(gomb).toHaveText(M.gomb)
      await gomb.click()
      await expect(gomb).toHaveText(M.kesz)
      await expect(allapot).toHaveText(M.kesz)
      expect(await page.evaluate(() => (window as unknown as { __masolt: string[] }).__masolt), ut).toEqual([VALLALKOZO.email])
      await page.evaluate(() => void ((window as unknown as { __tilt: boolean }).__tilt = true))
      await gomb.click()
      await expect(allapot).toHaveText(M.hiba)
      await expect(gomb).toHaveText(M.gomb)
      expect(await page.evaluate(() => getSelection()?.toString()), ut).toBe(VALLALKOZO.email)
    }
  })

  test('without script there is no copy button', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    for (const ut of ['/weboldal/', '/kapcsolat/']) {
      await page.goto(ut)
      await expect(page.locator('.masolas').first(), ut).toBeHidden()
    }
    await context.close()
  })

  test("the contact page's letter is an enquiry, not an order", async ({ page }) => {
    for (const [ut, targy] of [['/kapcsolat/', 'Érdeklődés'], ['/en/contact/', 'Enquiry']] as const) {
      await page.goto(ut)
      await expect(page.locator('.kapcs-email a')).toHaveAttribute('href', `mailto:${VALLALKOZO.email}?subject=${encodeURIComponent(targy)}`)
    }
  })

  test('the contact page says when the answer comes, under the address, and shows no LinkedIn link', async ({ page }) => {
    for (const [ut, valasz] of [['/kapcsolat/', VALASZIDO], ['/en/contact/', VALASZIDO_EN]] as const) {
      await page.goto(ut)
      await expect(page.locator('.kapcs-valasz')).toHaveText(String(valasz))
      await expect(page.locator('a[href*="linkedin"]')).toHaveCount(0)
    }
  })
})

test.describe('one brand', () => {
  test('on a light system every page starts in the light theme and has no old theme menu; the header has two part links and one contact button', async ({ page }) => {
    for (const ut of ALL_PATHS) {
      await page.goto(ut)
      await expect(page.locator('html'), ut).toHaveAttribute('data-tema', 'vilagos')
      await expect(page.locator('.tkey, [data-tema-menu]'), ut).toHaveCount(0)
      await expect(page.locator('header .mf-link'), ut).toHaveCount(2)
      await expect(page.locator('header .mf-kapcsolat'), ut).toHaveCount(1)
    }
  })
})

test.describe('motion', () => {
  test('the drawing\'s motor sends its messages only where motion is allowed, and the title block\'s switch stops it', async ({ browser }) => {
    const mozgo = await browser.newContext({ reducedMotion: 'no-preference' })
    const page = await mozgo.newPage()
    await page.goto('/')
    // the message on the wire changes by itself, a new one every few seconds
    const uzenet = page.locator('[data-bajtok]')
    const valtozik = async () => {
      const elso = (await uzenet.textContent())!
      await expect(uzenet).not.toHaveText(elso, { timeout: 8000 })
    }
    await valtozik()
    const gomb = page.locator('footer button[data-szunet]')
    await expect(gomb).toHaveAttribute('aria-pressed', 'false')
    await expect(gomb.locator('.szunet-be')).toBeVisible()
    await gomb.click()
    await expect(page.locator('.muhely')).toHaveAttribute('data-szunet', 'be')
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    await expect(gomb.locator('.szunet-ki')).toBeVisible()
    await expect(gomb.locator('.szunet-be')).toBeHidden()
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0)
    const all = (await uzenet.textContent())!
    await page.waitForTimeout(3500)
    await expect(uzenet).toHaveText(all)
    await page.locator('button[data-szunet]').click()
    // (the drawing rests while it is off the screen: the switch is at the end of the page)
    await page.locator('.sor').scrollIntoViewIfNeeded()
    await valtozik()
    await mozgo.close()

    const csendes = await browser.newContext({ reducedMotion: 'reduce' })
    const p2 = await csendes.newPage()
    await p2.goto('/')
    await expect(p2.locator('button[data-szunet]')).toBeHidden()
    expect(await p2.evaluate(() => document.getAnimations().length)).toBe(0)
    await csendes.close()
  })
})

test.describe('the drawing sheet', () => {
  test('the parts list: two rows in order 1 weboldal, 2 mernoki, each saying its part, with the header\'s numbers', async ({ page }) => {
    await page.goto('/')
    const sorok = page.locator('.tetelek a[data-resz]')
    await expect(sorok).toHaveCount(2)
    expect(await sorok.evaluateAll((l) => l.map((a) => a.getAttribute('data-resz')))).toEqual(['weboldal', 'mernoki'])
    expect(await sorok.locator('.ballon').allTextContents()).toEqual(['1', '2'])
    for (const [id, n] of [['weboldal', '1'], ['mernoki', '2']] as const) await expect(page.locator(`.mf-${id} .mf-szam`)).toHaveText(n)
  })

  test('the drawing has no glow filter and no light blob; no tag or button is a pill', async ({ page }) => {
    for (const ut of ['/', '/weboldal/']) {
      await page.goto(ut)
      await expect(page.locator('.sor-rajz filter, .rh-rajz filter'), ut).toHaveCount(0)
      // the home drawing hatches the faces turned from its light, on each of the three objects and on the plotter's arm and pen (layers of their own); a part page's close-up is a baked still
      // (an image, no drawing)
      await expect(page.locator('.sor-rajz path.r-sraff'), ut).toHaveCount(ut === '/' ? 5 : 0)
      // one still per theme (the light one shows here: the system is light), the other one hidden and not fetched (e2e/tema.spec.ts)
      if (ut !== '/') await expect(page.locator('.rh-rajz img.rh-allo[data-tema-kep="vilagos"]'), ut).toHaveCount(1)
      const kerek = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.cimke, .cimke-a, .gomb, .szunet, .mf-kapcsolat')].filter((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) > 12).map((e) => e.className),
      )
      expect(kerek, ut).toEqual([])
    }
  })

  test('codes show on a desktop and hide on a phone; the page frame only on a desktop, and it is decoration', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('.lapkeret')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('.lapkeret')).toBeVisible()
    await expect(page.locator('.mf-kapcsolat code')).toBeVisible()
    await expect(page.locator('.ajto-weboldal .cimke code')).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.lapkeret')).toBeHidden()
    await expect(page.locator('.mf-kapcsolat code')).toBeHidden()
    await expect(page.locator('.ajto-weboldal .cimke code')).toBeHidden()
    for (const a of await page.locator('.ajto a').all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  })

  test('the title block: the sheet number on the four workbench sheets, none on a legal page; the motion control only on the home page (the background is still)', async ({ page }) => {
    for (const [ut, lap] of [['/', '1 / 4'], ['/weboldal/', '2 / 4'], ['/mernoki/', '3 / 4'], ['/kapcsolat/', '4 / 4']] as const) {
      await page.goto(ut)
      await expect(page.locator('footer .ml-lap p'), ut).toHaveText(lap)
      await expect(page.locator('footer button[data-szunet]'), ut).toHaveCount(ut === '/' ? 1 : 0)
    }
    await page.goto('/impresszum/')
    await expect(page.locator('footer .ml-lap')).toHaveCount(0)
    await expect(page.locator('footer button[data-szunet]')).toHaveCount(0)
  })

  test('a keyboard focus on a tag is a dashed gold ring around the whole tag (the clip-path does not cut it)', async ({ page }) => {
    await page.goto('/weboldal/')
    const gomb = page.locator('.gomb').first()
    await gomb.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true }))
    const gyuru = await gomb.evaluate((e) => {
      const s = getComputedStyle(e)
      return { stilus: s.outlineStyle, eltolas: parseFloat(s.outlineOffset), clip: s.clipPath }
    })
    expect(gyuru).toEqual({ stilus: 'dashed', eltolas: 5, clip: 'none' })
  })
})

test.describe('redirects of the old addresses', () => {
  for (const a of ATIRANYITASOK) {
    test(`${a.from} goes to ${a.to}`, async ({ page }) => {
      // The career site is another site: a stand-in answers there.
      if (a.to.startsWith(`${KARRIER_HELYE}/`)) await page.route(`${KARRIER_HELYE}/**`, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>career</title>' }))
      await page.goto(a.from)
      await expect(page).toHaveURL(a.to)
    })
  }
})

test.describe('narrow phones', () => {
  // The longest words of the titles and the package names are wider than a 280 px screen: the grids keep their columns shrinkable (minmax(0, 1fr)) and the words break there.
  for (const width of [280, 320, 360, 390]) {
    test(`at ${width} px no page scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const ut of ALL_PATHS) {
        await page.goto(ut)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${ut} at ${width} px`).toBeLessThanOrEqual(0)
      }
    })
  }
})

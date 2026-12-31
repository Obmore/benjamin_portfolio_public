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
// drawing language (no glow, no pill radii, codes on desktop only, the 3D mount point over the drawing).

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
  test('the signal moves only where motion is allowed, and the title block\'s switch stops it', async ({ browser }) => {
    const mozgo = await browser.newContext({ reducedMotion: 'no-preference' })
    const page = await mozgo.newPage()
    await page.goto('/')
    const futo = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
    await expect.poll(futo).toBeGreaterThan(0)
    const gomb = page.locator('footer button[data-szunet]')
    await expect(gomb).toHaveAttribute('aria-pressed', 'false')
    await expect(gomb.locator('.szunet-be')).toBeVisible()
    await gomb.click()
    await expect(page.locator('.muhely')).toHaveAttribute('data-szunet', 'be')
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    await expect(gomb.locator('.szunet-ki')).toBeVisible()
    await expect(gomb.locator('.szunet-be')).toBeHidden()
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

test.describe('the drawing sheet', () => {
  test('the parts list: two rows in order 1 weboldal, 2 mernoki, each saying its part, with the drawing\'s balloon numbers', async ({ page }) => {
    await page.goto('/')
    const sorok = page.locator('.tetelek a[data-resz]')
    await expect(sorok).toHaveCount(2)
    expect(await sorok.evaluateAll((l) => l.map((a) => a.getAttribute('data-resz')))).toEqual(['weboldal', 'mernoki'])
    expect(await sorok.locator('.ballon').allTextContents()).toEqual(['1', '2'])
    for (const [id, n] of [['weboldal', '1'], ['mernoki', '2']] as const) {
      await expect(page.locator(`.rajz [data-ballon="${id}"] text`)).toHaveText(n)
    }
  })

  test('the drawing has no glow filter and no light blob; no tag or button is a pill', async ({ page }) => {
    for (const ut of ['/', '/weboldal/']) {
      await page.goto(ut)
      await expect(page.locator('.rajz filter, #r-izzas, #r-puha'), ut).toHaveCount(0)
      // the home drawing hatches the faces turned from its light, on the still part, the plotter's arm and its pen (layers of their own); a part page's close-up is the baked still of the 3D scene
      // (an image, no drawing)
      await expect(page.locator('.rajz path.r-sraff'), ut).toHaveCount(ut === '/' ? 3 : 0)
      // one still per theme (the light one shows here: the system is light), the other one hidden and not fetched (e2e/tema.spec.ts)
      if (ut !== '/') await expect(page.locator('.rh-rajz img.rh-allo[data-tema-kep="vilagos"]'), ut).toHaveCount(1)
      const kerek = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.cimke, .cimke-a, .gomb, .szunet, .mf-kapcsolat')].filter((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) > 12).map((e) => e.className),
      )
      expect(kerek, ut).toEqual([])
    }
  })

  test('the drawing\'s labels are at least 11 px tall on every screen, stay inside the drawing, and the slogan has room between its two lines', async ({ page }) => {
    // reduced motion: the dimension line stands in its end state at once
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [844, 390], [768, 768], [900, 600], [1000, 700], [1280, 720], [1366, 657], [1440, 900], [2560, 1440]] as const) {
      await page.setViewportSize({ width: w, height: h })
      for (const ut of ['/', '/en/']) {
        const hely = `${ut} at ${w} x ${h}`
        await page.goto(ut)
        await page.evaluate(() => document.fonts.ready)
        const mer = () =>
          page.evaluate(() => {
            const svg = document.querySelector<SVGSVGElement>('svg.rajz')!
            const doboz = svg.getBoundingClientRect()
            const meret = (t: SVGGraphicsElement) => parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM()!.a
            const felirat = svg.querySelector<SVGTextElement>('.r-meret-szoveg')!
            const latszik = felirat.getClientRects().length > 0 && felirat.getBoundingClientRect().width > 0
            const [bal, jobb] = ['.r-meret-bal', '.r-meret-jobb'].map((k) => svg.querySelector(k)!.getBoundingClientRect())
            const f = felirat.getBoundingClientRect()
            return {
              aprora: svg.hasAttribute('data-aprora'),
              // a drawing too small for a readable balloon shows none (the parts list has the numbers)
              szamok: [...svg.querySelectorAll<SVGTextElement>('.r-ballon-szam')].filter((t) => getComputedStyle(t).visibility === 'visible').map(meret),
              kint: [...svg.querySelectorAll('.r-ballon-kor')].filter((k) => {
                const b = k.getBoundingClientRect()
                return b.left < doboz.left - 1 || b.right > doboz.right + 1 || b.top < doboz.top - 1 || b.bottom > doboz.bottom + 1
              }).length,
              felirat: latszik ? meret(felirat) : null,
              hezag: latszik ? Math.min(f.left - bal!.right, jobb!.left - f.right) : null,
              vonal: latszik ? Math.min(bal!.width, jobb!.width) : null,
            }
          })
        await expect.poll(async () => Math.min(...(await mer()).szamok), { message: `${hely}: the balloons' numbers` }).toBeGreaterThan(10.9)
        const m = await mer()
        // only a low, narrow one-column window may leave the balloons out
        expect(m.szamok.length, `${hely}: the balloons shown`).toBe(m.aprora ? 0 : 2)
        if (m.aprora) expect(w < 1000 && h < 800, `${hely}: the balloons are missing`).toBe(true)
        expect(m.kint, `${hely}: balloons outside the drawing`).toBe(0)
        if (m.felirat !== null) {
          expect(m.felirat, `${hely}: the slogan`).toBeGreaterThan(10.9)
          expect(m.hezag, `${hely}: the slogan's room`).toBeGreaterThan(3)
          expect(m.vonal, `${hely}: a line is left on both sides`).toBeGreaterThan(20)
        }
      }
    }
  })

  test('no centre line runs over the laptop\'s screen or the plotter\'s sheet', async ({ page }) => {
    await page.goto('/')
    const rajta = await page.evaluate(() => {
      const svg = document.querySelector<SVGSVGElement>('svg.rajz')!
      const kepek = [...svg.querySelectorAll<SVGPolygonElement>('.r-kijelzo')]
      const vonalak = [...svg.querySelectorAll<SVGLineElement>('.r-kozep line')]
      const n = (e: Element, a: string) => Number(e.getAttribute(a))
      const talalat = vonalak.filter((v) =>
        Array.from({ length: 41 }, (_, i) => i / 40).some((t) => {
          const p = svg.createSVGPoint()
          p.x = n(v, 'x1') + (n(v, 'x2') - n(v, 'x1')) * t
          p.y = n(v, 'y1') + (n(v, 'y2') - n(v, 'y1')) * t
          return kepek.some((k) => k.isPointInFill(p))
        }),
      )
      return { kepek: kepek.length, vonalak: vonalak.length, talalat: talalat.length }
    })
    expect(rajta).toEqual({ kepek: 2, vonalak: 2, talalat: 0 })
  })

  test('the 3D mount point sits over the drawing\'s box from 1100 px and is not shown below', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const jelenet = page.locator('.rajz-keret > .jelenet3d[data-jelenet3d][aria-hidden="true"]')
    await expect(jelenet).toHaveCount(1)
    const [d, s] = await Promise.all([jelenet.boundingBox(), page.locator('.rajz-keret > svg.rajz').boundingBox()])
    expect(d && s && Math.abs(d.x - s.x) < 1 && Math.abs(d.y - s.y) < 1 && Math.abs(d.width - s.width) < 1 && Math.abs(d.height - s.height) < 2).toBe(true)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(jelenet).toBeHidden()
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

// 2026-12-30: baseline alignment in the note's two rows of bytes made Firefox lay the home sheet out wrong at these sizes: words cut at their ends, numbers missing from the drawing, and the page wider
// than the window (by 137, 92 and 43 px). This spec runs in Firefox and WebKit too (playwright.compat.config.ts).
test('the home sheet stays inside a wide window in every engine, with the note and the balloons\' numbers on the drawing', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height })
    for (const ut of ['/', '/en/']) {
      await page.goto(ut)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('svg.rajz .r-ballon-szam')).toHaveCount(2)
      const r = await page.evaluate(() => {
        const jegyzet = document.querySelector('.uzenet-lap')!.getBoundingClientRect()
        const szinpad = document.querySelector('.szinpad')!.getBoundingClientRect()
        return { tul: document.documentElement.scrollWidth - document.documentElement.clientWidth, bent: jegyzet.left > szinpad.left && jegyzet.right < szinpad.right && jegyzet.width > 0 }
      })
      expect(r, `${ut} ${width}x${height}`).toEqual({ tul: 0, bent: true })
    }
  }
})

test('the h1 never breaks inside a word, in every engine', async ({ page }) => {
  // Firefox has a Hungarian hyphenation dictionary, the test Chromium has none: the fault ("cé-geknek") shows only there.
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]] as const) {
    await page.setViewportSize({ width, height })
    for (const ut of ['/', '/weboldal/', '/mernoki/', '/en/']) {
      await page.goto(ut)
      await page.evaluate(() => document.fonts.ready)
      const tort = await page.evaluate(() => {
        const szavak: string[] = []
        const jaro = document.createTreeWalker(document.querySelector('h1')!, NodeFilter.SHOW_TEXT)
        while (jaro.nextNode()) {
          const cs = jaro.currentNode as Text
          for (const m of cs.data.matchAll(/[^\s\u00a0]+/g)) {
            const r = document.createRange()
            r.setStart(cs, m.index)
            r.setEnd(cs, m.index + m[0].length)
            if (new Set([...r.getClientRects()].map((d) => Math.round(d.top))).size > 1) szavak.push(m[0])
          }
        }
        return szavak
      })
      expect(tort, `${ut} ${width}x${height}`).toEqual([])
    }
  }
})

test('the two machines\' pictures are in the page\'s language: the part pages\' stills and the sheet on the home page', async ({ page }) => {
  for (const [ut, en] of [['/weboldal/', false], ['/mernoki/', false], ['/en/website/', true], ['/en/engineering/', true], ['/', false], ['/en/', true]] as const) {
    await page.goto(ut)
    const kepek = await page.evaluate(() => [
      ...[...document.querySelectorAll('img.rh-allo')].flatMap((i) => [i.getAttribute('src')!, ...i.getAttribute('srcset')!.split(', ').map((s) => s.split(' ')[0]!)]),
      ...[...document.querySelectorAll('[data-kepe="mernoki"] image')].map((i) => i.getAttribute('href')!),
    ])
    expect(kepek.length, ut).toBeGreaterThan(0)
    for (const k of kepek) {
      expect(/-en(-|\.)/.test(k), `${ut}: ${k}`).toBe(en)
      expect((await page.request.get(k)).headers()['content-type'], k).toBe('image/webp')
    }
  }
})

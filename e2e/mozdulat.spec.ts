import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { ADAT_UT, GOMB, GORBE_TOL, MUTATO_UT } from '../src/site/asztal/jaras-adat'

// The small one-shot motions of the sheets (the owner's pick "Mind a 10" of 2026-12-16; DESIGN.md section 3c; src/site/mozdulat-futtat.ts and src/site/asztal/mozdulat*.css). The rules under test:
// each motion runs once and only where motion is allowed, it changes no word, and under reduced motion the page is exactly what it was. (Item 10, the plotter's dip in the 3D scene, is in
// vilag-elet.spec.ts; number 13, the workbench at work, in epul.spec.ts and there.) What this cannot judge is how the motion looks and feels on a real screen and a real touch: that is the owner's eye.

const mozog = (page: Page) => page.emulateMedia({ reducedMotion: 'no-preference' })
const nyugodt = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })

/** Records, from before the page's own scripts, every state of the amounts while a roll runs: the largest number of drums at once and each distinct text the amounts showed. */
async function dobFigyel(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __dob: { legtobb: number; szovegek: Set<string> } }
    w.__dob = { legtobb: 0, szovegek: new Set() }
    const mer = () => {
      w.__dob.legtobb = Math.max(w.__dob.legtobb, document.querySelectorAll('.porgo-dob').length)
      w.__dob.szovegek.add([...document.querySelectorAll('[data-porog]')].map((e) => e.textContent).join('|'))
    }
    new MutationObserver(mer).observe(document, { childList: true, subtree: true })
  })
}
const dob = (page: Page) => page.evaluate(() => {
  const d = (window as unknown as { __dob: { legtobb: number; szovegek: Set<string> } }).__dob
  return { legtobb: d.legtobb, szovegek: [...d.szovegek] }
})

test.describe('01 the price drum', () => {
  test('an amount rolls once when it comes into view, and its text is the same all the time', async ({ page }) => {
    await dobFigyel(page)
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    const ar = page.locator('[data-porog]').first()
    const eredeti = await ar.evaluate((e) => e.textContent)
    await ar.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    // the drums come and go: they are there at some moment, and gone when the roll is over
    await expect.poll(async () => (await dob(page)).legtobb, { timeout: 10_000 }).toBeGreaterThan(0)
    await expect(page.locator('.porgo-dob')).toHaveCount(0, { timeout: 10_000 })
    // textContent never differed from the page's own text (assistive technology and search read the same amount), and the amount is back as one text node
    const mind = await dob(page)
    expect(new Set(mind.szovegek.filter((s) => s !== '').map((s) => s.split('|')[0]))).toEqual(new Set([eredeti]))
    expect(await ar.evaluate((e) => e.childNodes.length)).toBe(1)
    expect(await ar.evaluate((e) => e.hasAttribute('data-mz'))).toBe(false)
  })

  test('under reduced motion no drum is ever made', async ({ page }) => {
    await dobFigyel(page)
    await nyugodt(page)
    await page.goto('/weboldal/')
    await page.locator('[data-porog]').first().evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(900)
    expect((await dob(page)).legtobb).toBe(0)
  })
})

test.describe('02 the pen lines of the rows below the fold', () => {
  test('a row below the fold waits, is drawn when it comes into view, and then is exactly what it was', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    await expect(page.locator('.aj[data-mz="var"]').first()).toHaveCount(1, { timeout: 10_000 })
    // a stable handle: the row's own id (the attribute locator would move on to the next waiting row)
    const var_ = page.locator(`#${await page.locator('.aj[data-mz="var"]').first().getAttribute('id')}`)
    // a row already on the first screen is left as it is (never marked, so never a flash of nothing at the first paint)
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.aj, .munka, .reszlet-cim')].filter((e) => e.getBoundingClientRect().top < innerHeight && e.dataset.mz).length)).toBe(0)
    await var_.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await expect(var_).toHaveAttribute('data-mz', 'fut')
    await expect(var_).not.toHaveAttribute('data-mz', /.+/, { timeout: 5_000 })
  })

  test('under reduced motion no row waits or is drawn', async ({ page }) => {
    await nyugodt(page)
    await page.goto('/weboldal/')
    await page.waitForTimeout(500)
    expect(await page.locator('.aj[data-mz], .munka[data-mz], .reszlet-cim[data-mz]').count()).toBe(0)
  })

  test('a script that never runs leaves every row whole (no waiting mark is ever set)', async ({ page }) => {
    await page.route(/mozdulat-futtat-[\w-]+\.js/, (r) => r.abort())
    await mozog(page)
    await page.goto('/weboldal/')
    await page.waitForTimeout(500)
    // the still's box is not a row: elet-futtat.ts marks it once the still is whole, which on a slow runner comes before this look (the same on main, at a 30x slower processor)
    expect(await page.locator('[data-mz]:not(.rh-rajz)').count()).toBe(0)
    await expect(page.locator('.aj').first()).toBeVisible()
  })
})

test.describe('03 the sheet is put together (home)', () => {
  test('the dimension line stretches and the sheet number rolls its digit, and the number still reads "1 / 4"', async ({ page }) => {
    await dobFigyel(page)
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('.r-meret-bal').first()).toHaveCount(1)
    expect(await page.locator('.r-meret-bal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('mz-nyujt')
    expect(await page.locator('.r-meret-jobb').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('mz-nyujt')
    await expect.poll(async () => (await dob(page)).legtobb, { timeout: 10_000 }).toBeGreaterThan(0)
    await expect(page.locator('.porgo-dob')).toHaveCount(0, { timeout: 10_000 })
    // the digit is rolled in its own span: the title block's line reads the same ("1 / 4") during and after
    expect(await page.locator('[data-porog]').first().evaluate((e) => e.parentElement!.textContent!.replace(/\s+/g, ' ').trim())).toMatch(/1 \/ 4$/)
  })

  // Chrome draws no frame at all for seconds when a line that keeps its width (vector-effect: non-scaling-stroke) stands at a scale just above 0. Whether a load met that moment was a matter of
  // hundredths of a millisecond, so here the stretch is held there.
  for (const [nev, ujra, kezdet] of [['mz-nyujt', '', 700], ['mz-nyujt-a', 'a', 0], ['mz-nyujt-b', 'b', 0]] as const) {
    test(`the page goes on drawing in the first moment of the dimension line's stretch (${nev})`, async ({ page }) => {
      await mozog(page)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/')
      for (const ms of [0.02, 0.5]) {
        const r = await page.evaluate(
          async ([nev, ujra, ido]) => {
            if (ujra) document.querySelector<SVGElement>('.r-meret')!.dataset.mzUjra = ujra
            const mozgo = document.getAnimations().filter((a) => (a as CSSAnimation).animationName === nev)
            for (const a of mozgo) {
              a.pause()
              a.currentTime = ido
            }
            let kepek = 0
            const kep = () => {
              kepek++
              requestAnimationFrame(kep)
            }
            requestAnimationFrame(kep)
            await new Promise((ok) => setTimeout(ok, 1_500))
            return { mozgo: mozgo.length, kepek }
          },
          [nev, ujra, kezdet + ms] as const,
        )
        expect(r.mozgo, `${ms} ms: both arms are held`).toBe(2)
        // (a frozen page gives 1 to 3 frames in this time, a slow runner well over ten)
        expect(r.kepek, `${ms} ms: frames in 1.5 s`).toBeGreaterThan(10)
      }
    })
  }

  test('under reduced motion the dimension line is whole at once (no animation)', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    for (const k of ['.r-meret-bal', '.r-meret-jobb', '.r-meret-vege']) {
      expect(await page.locator(k).first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
    }
  })
})

test.describe('04 a parts row answers the pointer and the keyboard', () => {
  test('hover and focus draw the row\'s hairline and fill its balloon with the part\'s colour', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const a = page.locator('.ajto-mernoki a')
    const ballon = a.locator('.ballon')
    const allapot = () =>
      a.evaluate((el) => ({
        vonal: getComputedStyle(el, '::after').transform,
        ballon: getComputedStyle(el.querySelector('.ballon')!).backgroundColor,
      }))
    const nyugalom = await allapot()
    expect(nyugalom.vonal).toBe('matrix(0, 0, 0, 1, 0, 0)')
    await a.hover()
    await expect.poll(async () => (await allapot()).vonal, { timeout: 3_000 }).toBe('matrix(1, 0, 0, 1, 0, 0)')
    await expect.poll(async () => (await allapot()).ballon).not.toBe(nyugalom.ballon)
    // the transition belongs to the state it arrives in: the hairline is drawn in 120 ms, and taking the pointer away is at once
    expect(await a.evaluate((el) => getComputedStyle(el, '::after').transitionDuration)).toBe('0.12s')
    await page.mouse.move(2, 2)
    expect(await a.evaluate((el) => getComputedStyle(el, '::after').transitionDuration)).toBe('0s')
    await expect.poll(async () => (await allapot()).vonal, { timeout: 3_000 }).toBe('matrix(0, 0, 0, 1, 0, 0)')
    // the keyboard: the same end state
    await a.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(a).toBeFocused()
    await expect.poll(async () => (await allapot()).vonal, { timeout: 3_000 }).toBe('matrix(1, 0, 0, 1, 0, 0)')
    await expect(ballon).toBeVisible()
  })

  test('under reduced motion the end state shows at once and nothing is animated', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const a = page.locator('.ajto-mernoki a')
    await a.hover()
    expect(await a.evaluate((el) => getComputedStyle(el, '::after').transitionDuration)).toBe('0s')
    expect(await a.evaluate((el) => getComputedStyle(el, '::after').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)')
  })
})

test.describe('05 the frame\'s zone marks', () => {
  async function kozepe(page: Page, o: number, s: number) {
    const r = await page.locator('.lapkeret').evaluate((e) => {
      const b = e.getBoundingClientRect()
      return { x: b.left, y: b.top, w: b.width, h: b.height }
    })
    return { x: r.x + (r.w * (o + 0.5)) / 8, y: r.y + (r.h * (s + 0.5)) / 4, r }
  }
  const jelek = (page: Page) =>
    page.evaluate(() => ({
      oszlop: [...document.querySelectorAll('.lapkeret-f span.mz-jel')].map((e) => e.textContent),
      sor: [...document.querySelectorAll('.lapkeret-b span.mz-jel')].map((e) => e.textContent),
    }))

  test('with a mouse the number and the letter of the zone under the pointer are marked, and only those', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('.lapkeret')).toBeVisible()
    await page.waitForTimeout(300)
    const p = await kozepe(page, 4, 2)
    await page.mouse.move(p.x, p.y)
    await expect.poll(() => jelek(page)).toEqual({ oszlop: ['5'], sor: ['C'] })
    const q = await kozepe(page, 0, 0)
    await page.mouse.move(q.x, q.y)
    await expect.poll(() => jelek(page)).toEqual({ oszlop: ['1'], sor: ['A'] })
    // outside the frame (the 12 px margin of the page) nothing is marked
    await page.mouse.move(3, 3)
    await expect.poll(() => jelek(page)).toEqual({ oszlop: [], sor: [] })
  })

  test('under reduced motion nothing is marked', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.waitForTimeout(300)
    const p = await kozepe(page, 4, 2)
    await page.mouse.move(p.x, p.y)
    await page.waitForTimeout(200)
    expect(await jelek(page)).toEqual({ oszlop: [], sor: [] })
  })

  test('a pen or a finger marks nothing (only a mouse does)', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.waitForTimeout(300)
    const p = await kozepe(page, 4, 2)
    await page.evaluate(({ x, y }) => {
      for (const pointerType of ['touch', 'pen']) window.dispatchEvent(new PointerEvent('pointermove', { pointerType, clientX: x, clientY: y, bubbles: true }))
    }, p)
    await page.waitForTimeout(200)
    expect(await jelek(page)).toEqual({ oszlop: [], sor: [] })
  })

  test('below 1100 px the frame is not shown and nothing is marked', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1000, height: 800 })
    await page.goto('/')
    await page.mouse.move(500, 400)
    await page.waitForTimeout(200)
    expect(await jelek(page)).toEqual({ oszlop: [], sor: [] })
  })
})

test.describe('06 the still is finished (the overlay of a part page)', () => {
  async function elet(page: Page): Promise<void> {
    // a slow runner may reach the script later than the real 1.8 s limit (as in elet.spec.ts)
    await page.addInitScript(() => {
      ;(window as unknown as { __vilagProba: object }).__vilagProba = { alloMs: 60_000 }
    })
  }
  const fedes = (page: Page) => page.locator('.rh-fedes')

  for (const oldal of ['/weboldal/', '/mernoki/']) {
    test(`${oldal}: the overlay is part of the page (the centre line and two numbered balloons), and the drawing starts when the still is whole`, async ({ page }) => {
      await elet(page)
      await mozog(page)
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(oldal)
      await expect(fedes(page).locator('.r-ballon')).toHaveCount(2)
      await expect(fedes(page).locator('.r-ballon-szam')).toHaveText(['1', '2'])
      await expect(fedes(page).locator('.r-kozep line')).toHaveCount(1)
      await expect(page.locator('.rh-rajz')).toHaveAttribute('data-mz', 'fut', { timeout: 20_000 })
      // its parts: the ring is drawn, the leader line is drawn, the dot appears
      expect(await fedes(page).locator('.r-ballon-kor').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('mz-be')
      expect(await fedes(page).locator('.r-mutato-vonal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('mz-kor')
      // the overlay is decoration: hidden from assistive technology, no pointer events
      await expect(fedes(page)).toHaveAttribute('aria-hidden', 'true')
      expect(await fedes(page).evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
    })
  }

  test('under reduced motion the overlay is there at once and nothing is animated', async ({ page }) => {
    await elet(page)
    await nyugodt(page)
    await page.goto('/mernoki/')
    await expect(fedes(page)).toBeVisible()
    expect(await fedes(page).evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1)
    expect(await fedes(page).locator('.r-ballon-kor').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
    expect(await fedes(page).locator('.r-kozep line').evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
  })

  test('a script that never runs costs only the effect: the overlay shows by itself after the longest formation', async ({ page }) => {
    await page.route(/elet-futtat-[\w-]+\.js/, (r) => r.abort())
    await mozog(page)
    await page.goto('/mernoki/')
    await expect.poll(() => fedes(page).evaluate((e) => Number(getComputedStyle(e).opacity)), { timeout: 10_000 }).toBe(1)
  })
})

test.describe('07 the three steps come together (Kapcsolat)', () => {
  const kor = (page: Page) => page.locator('.kapcs-lepesek .reszlet-ballon circle').evaluateAll((l) => l.map((e) => getComputedStyle(e).animationName))

  test('where the sheet fits the screen each step\'s ring and line are drawn in turn, and the steps\' words are there all the time', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/kapcsolat/')
    const szoveg = await page.locator('.kapcs-lepesek').evaluate((e) => e.textContent)
    expect(await kor(page)).toEqual(['mz-kor', 'mz-kor', 'mz-kor'])
    expect(await page.locator('.kapcs-lepesek li').nth(2).evaluate((e) => getComputedStyle(e, '::after').animationName)).toBe('mz-felvon')
    await page.waitForTimeout(1_500)
    // done: every animation of the steps has finished, the words are the same, and the rows' own lines are not replaced
    expect(await page.locator('.kapcs-lepesek').evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0)
    expect(await page.locator('.kapcs-lepesek').evaluate((e) => e.textContent)).toBe(szoveg)
  })

  test('on a phone (the page scrolls) and under reduced motion the steps are drawn as they are', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/kapcsolat/')
    expect(await kor(page)).toEqual(['none', 'none', 'none'])
    await nyugodt(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/kapcsolat/')
    expect(await kor(page)).toEqual(['none', 'none', 'none'])
  })
})

test.describe('08 the link\'s underline', () => {
  test('on a mouse the underline thickens with a short transition; under reduced motion it changes at once', async ({ page }) => {
    await mozog(page)
    await page.goto('/kapcsolat/')
    const hiv = page.locator('a.hiv').first()
    const vastagsag = () => hiv.evaluate((e) => getComputedStyle(e).textDecorationThickness)
    const nyugalom = await vastagsag()
    await hiv.hover()
    expect(await hiv.evaluate((e) => getComputedStyle(e).transitionProperty)).toContain('text-decoration-thickness')
    expect(await hiv.evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0.12s')
    await expect.poll(vastagsag).not.toBe(nyugalom)
    await page.mouse.move(2, 2)
    await nyugodt(page)
    await hiv.hover()
    expect(await hiv.evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s')
  })
})

test.describe('09 the motion control\'s switch', () => {
  const kar = (page: Page) => page.locator('.kapcsolo-karo').evaluate((e) => getComputedStyle(e).transform)

  test('the lever lies closed and turns up about its left contact when the page is paused; the label\'s code fades in after a press', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const gomb = page.locator('button[data-szunet]')
    await expect(gomb).toBeVisible()
    expect(await kar(page)).toBe('none')
    await expect(gomb).not.toHaveAttribute('data-valt', /.*/)
    const fok = async () => {
      const m = /matrix\(([-\d.e]+), ([-\d.e]+)/.exec(await kar(page))
      return m ? Math.round((Math.atan2(Number(m[2]), Number(m[1])) * 180) / Math.PI) : null
    }
    await gomb.click()
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    await expect(gomb).toHaveAttribute('data-valt', '')
    // the press is the stop: the lever is up at once (about 32 degrees) and nothing is left running (the page's pause test counts it)
    expect(await fok()).toBe(-32)
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0)
    // the release: the lever turns back in 200 ms
    await gomb.click()
    await expect(gomb).toHaveAttribute('aria-pressed', 'false')
    expect(await page.locator('.kapcsolo-karo').evaluate((e) => getComputedStyle(e).transitionDuration)).toContain('0.2s')
    await expect.poll(() => kar(page)).toBe('none')
  })

  test('the pause key stops a roll in progress and keeps every motion of the sheet from starting', async ({ page }) => {
    await dobFigyel(page)
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const gomb = page.locator('button[data-szunet]')
    await expect(gomb).toBeVisible()
    await gomb.click()
    await expect(gomb).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.porgo-dob')).toHaveCount(0, { timeout: 2_000 })
    await page.waitForTimeout(1_800)
    // the sheet number was never left in a roll, and it reads as it always does; the dimension line is whole and still
    await expect(page.locator('.porgo-dob')).toHaveCount(0)
    expect(await page.locator('[data-porog]').first().evaluate((e) => e.parentElement!.textContent!.replace(/\s+/g, ' ').trim())).toMatch(/1 \/ 4$/)
    expect(await page.locator('.r-meret-bal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0)
    // a mouse over the frame marks nothing while paused
    const r = await page.locator('.lapkeret').evaluate((e) => {
      const b = e.getBoundingClientRect()
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
    })
    await page.mouse.move(r.x, r.y)
    await page.waitForTimeout(200)
    expect(await page.locator('.mz-jel').count()).toBe(0)
    // and the row's hairline appears with no transition
    await page.locator('.ajto-mernoki a').hover()
    expect(await page.locator('.ajto-mernoki a').evaluate((el) => getComputedStyle(el, '::after').transitionDuration)).toBe('0s')
  })

  test('under reduced motion the lever has no transition (the switch changes at once)', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    // (the pause key is not drawn where there is no motion to pause, so the lever is read in the DOM)
    expect(await page.locator('.kapcsolo-karo').evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s')
  })
})

test.describe('10 the hidden small motions (the owner\'s ask of 2026-12-17)', () => {
  /** A point of the bare paper on the home sheet: under it the sheet itself, no word, no link, no drawing. */
  const ures = (page: Page) =>
    page.evaluate(() => {
      for (let y = 140; y < innerHeight - 40; y += 23) {
        for (let x = 60; x < innerWidth - 60; x += 37) {
          const el = document.elementFromPoint(x, y)
          if (!el || el.closest('a, button, svg, canvas, img, .rajz-keret, .lapkeret, [role]')) continue
          const d = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }
          const r = d.caretRangeFromPoint?.(x, y)
          const k = r?.startContainer instanceof Text && r.startContainer.data.trim() ? r.getBoundingClientRect() : null
          if (k && Math.abs(k.top + k.height / 2 - y) < 30) continue
          if (el.closest('.muhely') && !el.closest('p, h1, h2, h3, li, dt, dd, span, b, td, th')) return { x, y }
        }
      }
      return null
    })
  const pontok = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll<SVGSVGElement>('svg.mz-pont')].map((e) => {
        const b = e.getBoundingClientRect()
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
      }),
    )

  test('a click on the bare paper marks the nearest crossing of the graticule, and the mark goes by itself', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const p = await ures(page)
    expect(p, 'a bare spot on the sheet').not.toBeNull()
    await page.mouse.click(p!.x, p!.y)
    const [jel] = await pontok(page)
    expect(jel).toBeTruthy()
    // the crossing of the graticule: the sheet's ::before draws it from its own box, every background-size pixels
    const racs = await page.evaluate(() => {
      const m = document.querySelector('.muhely')!
      const r = m.getBoundingClientRect()
      const e = getComputedStyle(m, '::before')
      return { x0: r.left + parseFloat(e.left), y0: r.top + parseFloat(e.top), meret: parseFloat(e.backgroundSize) }
    })
    const maradek = (v: number) => Math.min(((v % racs.meret) + racs.meret) % racs.meret, racs.meret - (((v % racs.meret) + racs.meret) % racs.meret))
    expect(maradek(jel.x - racs.x0)).toBeLessThan(1.5)
    expect(maradek(jel.y - racs.y0)).toBeLessThan(1.5)
    expect(Math.hypot(jel.x - p!.x, jel.y - p!.y)).toBeLessThanOrEqual(racs.meret * 0.71 + 1)
    await expect(page.locator('svg.mz-pont')).toHaveCount(0, { timeout: 4_000 })
  })

  test('the mark never makes the page wider or taller, and the pause key takes it away', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 860 })
    await page.goto('/')
    const meret = () => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])
    const elotte = await meret()
    // the right edge and the bottom margin of the sheet: the nearest crossing inside the sheet is marked, the page keeps its size
    for (const [x, y] of [[1432, 430], [700, 852]]) {
      await page.mouse.click(x, y)
      await page.waitForTimeout(60)
      expect(await meret()).toEqual(elotte)
    }
    for (const j of await pontok(page)) {
      expect(j.x).toBeLessThanOrEqual(1440 - 14)
      expect(j.y).toBeLessThanOrEqual(860 - 14)
    }
    const p = await ures(page)
    await page.mouse.click(p!.x, p!.y)
    expect((await pontok(page)).length).toBeGreaterThan(0)
    await page.locator('.szunet').first().click()
    await expect.poll(async () => (await pontok(page)).length).toBe(0)
    expect(await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith('mz-pont')).length)).toBe(0)
  })

  test('a click on a word or a link marks nothing, and under reduced motion nothing is marked anywhere', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const h = await page.locator('h1').evaluate((e) => {
      const b = e.getBoundingClientRect()
      return { x: b.left + 40, y: b.top + b.height / 2 }
    })
    await page.mouse.click(h.x, h.y)
    await page.waitForTimeout(150)
    expect(await pontok(page)).toEqual([])
    await nyugodt(page)
    await page.reload()
    const p = await ures(page)
    await page.mouse.click(p!.x, p!.y)
    await page.waitForTimeout(150)
    expect(await pontok(page)).toEqual([])
  })

  test('the dimension line stretches again when the mouse comes onto it, once a visit', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const meret = page.locator('.r-meret').first()
    await page.waitForTimeout(2_700)
    const b = (await meret.boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await expect.poll(() => meret.getAttribute('data-mz-ujra')).toBe('a')
    expect(await page.locator('.r-meret-bal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('mz-nyujt-a')
    // moving on it is still the same visit; leaving and coming back is a new one
    await page.mouse.move(b.x + b.width / 2 + 20, b.y + b.height / 2)
    expect(await meret.getAttribute('data-mz-ujra')).toBe('a')
    await page.mouse.move(b.x + b.width / 2, b.y - 120)
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await expect.poll(() => meret.getAttribute('data-mz-ujra')).toBe('b')
  })

  test('a keyboard focus on a parts row marks the zone where its object stands', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const a = page.locator('.ajto-mernoki a')
    await a.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(a).toBeFocused()
    const jelek = () => page.evaluate(() => document.querySelectorAll('.lapkeret span.mz-jel').length)
    await expect.poll(jelek).toBe(2)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect.poll(async () => page.evaluate(() => !!document.activeElement?.closest('.ajto a[data-resz]'))).toBe(false)
    await expect.poll(jelek).toBe(0)
  })

  test('on a part page the title block\'s corner marks are drawn once when it comes into view, and go', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    const ml = page.locator('.resz .ml')
    expect(await ml.getAttribute('data-mz')).toBeNull()
    await ml.evaluate((e) => e.scrollIntoView({ block: 'end' }))
    await expect.poll(() => ml.getAttribute('data-mz')).toBe('sarok')
    expect(await ml.evaluate((e) => getComputedStyle(e, '::after').animationName)).not.toBe('none')
    await expect.poll(() => ml.getAttribute('data-mz'), { timeout: 4_000 }).toBeNull()
  })

  test('at the end of a part page neither the corner marks nor the sheet number\'s roll change the page\'s size', async ({ page }) => {
    await mozog(page)
    for (const w of [390, 1000, 1280]) {
      await page.setViewportSize({ width: w, height: 800 })
      await page.goto('/weboldal/')
      await page.waitForTimeout(400)
      const elotte = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])
      await page.evaluate(() => {
        const w = window as unknown as { __mx: number[] }
        w.__mx = [0, 0]
        const k = () => {
          w.__mx = [Math.max(w.__mx[0], document.documentElement.scrollWidth), Math.max(w.__mx[1], document.documentElement.scrollHeight)]
          requestAnimationFrame(k)
        }
        requestAnimationFrame(k)
        scrollTo(0, document.documentElement.scrollHeight)
      })
      await page.waitForTimeout(1_500)
      const mx = await page.evaluate(() => (window as unknown as { __mx: number[] }).__mx)
      expect(mx[0], `width at ${w}`).toBe(elotte[0])
      expect(mx[1] - elotte[1], `height at ${w}`).toBeLessThanOrEqual(2)
    }
  })

  test('after 40 s with no input a construction line is drawn across the sheet once, and leaves nothing behind', async ({ page }) => {
    await page.clock.install()
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.clock.fastForward(30_000)
    expect(await page.locator('.mz-szerk').count()).toBe(0)
    await page.clock.fastForward(14_000)
    await expect(page.locator('.mz-szerk')).toHaveCount(1)
    // on a graticule row, inside the sheet
    const y = await page.evaluate(() => {
      const m = document.querySelector('.muhely')!
      const e = getComputedStyle(m, '::before')
      return { y: parseFloat((document.querySelector('.mz-szerk') as SVGSVGElement).style.top) + 1 - parseFloat(e.top), meret: parseFloat(e.backgroundSize) }
    })
    expect(Math.abs(y.y / y.meret - Math.round(y.y / y.meret))).toBeLessThan(0.02)
    await expect(page.locator('.mz-szerk')).toHaveCount(0, { timeout: 6_000 })
    // once a page
    await page.clock.fastForward(60_000)
    await page.waitForTimeout(200)
    expect(await page.locator('.mz-szerk').count()).toBe(0)
  })

  test('the construction line stays on the home page: the pages one reads get none', async ({ page }) => {
    await page.clock.install()
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const ut of ['/weboldal/', '/mernoki/', '/kapcsolat/', '/en/website/']) {
      // the motions' script is on this page, so its silence means something
      const szkript = page.waitForEvent('requestfinished', (r) => /mozdulat-futtat/.test(r.url()))
      await page.goto(ut)
      await szkript
      await page.waitForTimeout(100)
      await page.clock.fastForward(60_000)
      await page.waitForTimeout(200)
      expect(await page.locator('.mz-szerk').count(), ut).toBe(0)
    }
  })
})

test('no motion of this file moves anything under reduced motion (the repo rule, on the three page types)', async ({ page }) => {
  await nyugodt(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const oldal of ['/', '/weboldal/', '/mernoki/', '/kapcsolat/']) {
    await page.goto(oldal)
    await page.waitForTimeout(600)
    const mozgo = await page.evaluate(() =>
      document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith('mz-') || (a as CSSTransition).transitionProperty).map((a) => (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty),
    )
    expect(mozgo, oldal).toEqual([])
  }
})

test.describe('11 the theme switch opens the new paper in a circle', () => {
  const valto = (page: Page) => page.locator('[data-tema-valto]').filter({ visible: true }).first()
  const tema = (page: Page) => page.evaluate(() => document.documentElement.getAttribute('data-tema'))
  /** Counts the same-document transitions the page starts. */
  const szamol = (page: Page) =>
    page.addInitScript(() => {
      const w = window as unknown as { __vt: number }
      w.__vt = 0
      const d = document as Document & { startViewTransition?: (f: () => void) => unknown }
      const eredeti = d.startViewTransition?.bind(document)
      if (eredeti) d.startViewTransition = (f) => { w.__vt++; return eredeti(f) }
    })
  const atmenetek = (page: Page) => page.evaluate(() => (window as unknown as { __vt: number }).__vt)

  test('a press changes the theme inside a transition, from the switch, and leaves nothing behind; the page keeps its size', async ({ page }) => {
    await mozog(page)
    await szamol(page)
    for (const ut of ['/', '/weboldal/', '/kapcsolat/']) {
      await page.goto(ut)
      const elotte = await tema(page)
      const gomb = valto(page)
      await gomb.scrollIntoViewIfNeeded()
      const b = (await gomb.boundingBox())!
      await gomb.click()
      await page.waitForFunction(() => document.getAnimations().some((a) => (a as CSSAnimation).animationName === 'mz-tema'))
      const kozepe = await page.evaluate(() => ['--tv-x', '--tv-y'].map((n) => parseFloat(document.documentElement.style.getPropertyValue(n))))
      expect(Math.abs(kozepe[0]! - (b.x + b.width / 2)), ut).toBeLessThan(2)
      expect(Math.abs(kozepe[1]! - (b.y + b.height / 2)), ut).toBeLessThan(2)
      expect(await tema(page), ut).not.toBe(elotte)
      await expect(gomb, ut).toHaveAttribute('aria-pressed', String((await tema(page)) === 'sotet'))
      await expect(page.locator('html'), ut).not.toHaveAttribute('data-temavaltas', /.*/)
      expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--tv-r')), ut).toBe('')
      expect(await atmenetek(page), ut).toBe(1)
      await gomb.click()
      await expect.poll(() => tema(page), ut).toBe(elotte)
    }
  })

  test('two quick presses end on the theme the page started with, stored as such', async ({ page }) => {
    await mozog(page)
    await page.goto('/weboldal/')
    const elotte = await tema(page)
    await valto(page).evaluate((g: HTMLElement) => { g.click(); g.click() })
    await expect(page.locator('html')).not.toHaveAttribute('data-temavaltas', /.*/)
    expect(await tema(page)).toBe(elotte)
    await expect(valto(page)).toHaveAttribute('aria-pressed', String(elotte === 'sotet'))
  })

  test('a real press during the circle is not lost: on the switch it turns the theme back, on a row it opens the part', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const kozep = async (hol: ReturnType<Page['locator']>) => {
      const b = (await hol.boundingBox())!
      return [b.x + b.width / 2, b.y + b.height / 2] as const
    }
    // the circle is held half way: a slow runner cannot finish it before the second press
    const all = () =>
      page.waitForFunction(() => {
        const a = document.getAnimations().find((x) => (x as CSSAnimation).animationName === 'mz-tema')
        if (a && a.currentTime !== null) a.pause()
        return !!a
      })
    const elotte = await tema(page)
    const kapcsolo = await kozep(valto(page))
    const sor = await kozep(page.locator('a[data-resz="weboldal"]'))
    await page.mouse.click(...kapcsolo)
    await all()
    expect(await tema(page)).not.toBe(elotte)
    await page.mouse.click(...kapcsolo)
    await expect.poll(() => tema(page)).toBe(elotte)
    // a press on one row let go on the other is no click, during the circle either
    await all()
    await page.mouse.move(...sor)
    await page.mouse.down()
    await page.mouse.move(...(await kozep(page.locator('a[data-resz="mernoki"]'))))
    await page.mouse.up()
    await expect(page.locator('html')).not.toHaveAttribute('data-temavaltas', /.*/)
    await page.waitForTimeout(150)
    expect(new URL(page.url()).pathname).toBe('/')
    // a press that ends the circle and is held for a while still counts
    await page.mouse.click(...kapcsolo)
    await all()
    await page.mouse.click(...sor, { delay: 200 })
    await page.waitForURL('**/weboldal/')
  })

  test('under reduced motion and while the pause key is pressed the change is immediate, with no transition', async ({ page }) => {
    await szamol(page)
    await nyugodt(page)
    await page.goto('/weboldal/')
    const elotte = await tema(page)
    expect(await valto(page).evaluate((g: HTMLElement) => { g.click(); return document.documentElement.getAttribute('data-tema') })).not.toBe(elotte)
    await mozog(page)
    await page.goto('/')
    await page.locator('button[data-szunet]').click()
    const most = await tema(page)
    expect(await valto(page).evaluate((g: HTMLElement) => { g.click(); return document.documentElement.getAttribute('data-tema') })).not.toBe(most)
    expect(await atmenetek(page)).toBe(0)
  })
})

test.describe('12 a work\'s picture is developed from a blueprint', () => {
  const reteg = (page: Page) => page.locator('.munka-kep-lap').first().evaluate((e) => ({ mz: (e as HTMLElement).dataset.mz, reteg: getComputedStyle(e, '::after').content !== 'none' }))

  test('the picture waits in blue, is wiped into colour once when it comes into view, and is then the plain picture', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/weboldal/')
    const kep = page.locator('.munka-kep-lap').first()
    await expect(kep).toHaveAttribute('data-mz', 'var')
    expect(await reteg(page)).toEqual({ mz: 'var', reteg: true })
    const elotte = await kep.locator('img').evaluate((k: HTMLImageElement) => [k.getAttribute('src'), k.alt])
    await kep.scrollIntoViewIfNeeded()
    await kep.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await expect(kep).toHaveAttribute('data-mz', 'fut')
    await expect(kep).toHaveAttribute('data-mz', 'kesz')
    expect(await reteg(page)).toEqual({ mz: 'kesz', reteg: false })
    expect(await kep.locator('img').evaluate((k: HTMLImageElement) => [k.getAttribute('src'), k.alt])).toEqual(elotte)
    // once: leaving and coming back does not start it again
    await page.evaluate(() => scrollTo(0, 0))
    await kep.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(300)
    await expect(kep).toHaveAttribute('data-mz', 'kesz')
  })

  test('under reduced motion there is no layer, and in print neither', async ({ page }) => {
    await nyugodt(page)
    await page.goto('/mernoki/')
    await expect(page.locator('.munka-kep-lap').first()).toHaveAttribute('data-mz', 'kesz')
    expect((await reteg(page)).reteg).toBe(false)
    await mozog(page)
    await page.setViewportSize({ width: 390, height: 500 })
    await page.goto('/mernoki/')
    await expect(page.locator('.munka-kep-lap').first()).toHaveAttribute('data-mz', 'var')
    expect((await reteg(page)).reteg).toBe(true)
    await page.emulateMedia({ media: 'print' })
    expect((await reteg(page)).reteg).toBe(false)
  })

  test('a script that comes after the layer has gone does not turn the picture blue again', async ({ page }) => {
    await mozog(page)
    await page.route(/mozdulat-futtat/, async (r) => { await new Promise((ok) => setTimeout(ok, 4500)); await r.continue() })
    await page.goto('/mernoki/', { waitUntil: 'commit' })
    await expect(page.locator('.munka-kep-lap').first()).toHaveAttribute('data-mz', /.+/, { timeout: 9000 })
    expect(await reteg(page)).toEqual({ mz: 'kesz', reteg: false })
  })

  test('a page whose motion script never comes shows the picture by itself', async ({ page }) => {
    await mozog(page)
    await page.route(/mozdulat-futtat/, (r) => r.abort())
    await page.goto('/mernoki/')
    const atlatszo = () => page.locator('.munka-kep-lap').first().evaluate((e) => getComputedStyle(e, '::after').opacity)
    expect(await atlatszo()).toBe('1')
    await expect.poll(atlatszo, { timeout: 8000 }).toBe('0')
  })
})

// The three of 2026-12-22 (the owner's ask for a livelier page), on the part pages.
test.describe('14 the still at work', () => {
  const jaras = (page: Page) => page.locator('.rh-jaras')

  for (const [ut, jel] of [['/mernoki/', '.rh-adat'], ['/weboldal/', '.rh-mutato']] as const) {
    test(`${ut}: the play runs once after the still has formed, leaves nothing behind, and a resting mouse plays it again`, async ({ page }) => {
      await mozog(page)
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(ut)
      // before the play its marks are not drawn at all
      expect(await jaras(page).evaluate((e) => getComputedStyle(e).display)).toBe('none')
      await expect(jaras(page)).toHaveAttribute('data-mz', 'fut', { timeout: 10_000 })
      expect(await jaras(page).evaluate((e) => getComputedStyle(e).display)).toBe('inline')
      expect(await page.locator(jel).evaluate((e) => e.getAnimations().length)).toBeGreaterThan(0)
      await expect(jaras(page)).not.toHaveAttribute('data-mz', /.*/, { timeout: 10_000 })
      expect(await jaras(page).evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0)
      await page.waitForTimeout(700)
      await expect(jaras(page)).not.toHaveAttribute('data-mz', /.*/)
      await page.locator('.rh-rajz').hover()
      await expect(jaras(page)).toHaveAttribute('data-mz', 'fut', { timeout: 5_000 })
    })
  }

  /** Holds the play at `ms` and reads its marks. */
  const megall = (page: Page, ms: number) =>
    page.locator('.rh-jaras').evaluate((g, ms) => {
      for (const a of g.getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = ms
      }
      return Object.fromEntries([...g.querySelectorAll('[class]')].map((e) => {
        const s = getComputedStyle(e)
        return [e.getAttribute('class')!, { opacity: Number(s.opacity), dash: parseFloat(s.strokeDashoffset), transform: s.transform }]
      }))
    }, ms)

  test('the reading draws the chart, and the pointer presses the button (the play held at its moments)', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/mernoki/')
    await expect(jaras(page)).toHaveAttribute('data-mz', 'fut', { timeout: 10_000 })
    const adattar = await megall(page, 660)
    expect(adattar['rh-adat']!.opacity).toBe(1)
    expect(adattar['rh-gorbe']!.opacity).toBe(0)
    const kozben = await megall(page, 1_340)
    expect(kozben['rh-gorbe']!.opacity).toBe(1)
    expect(kozben['rh-gorbe']!.dash).toBeGreaterThan(0.2)
    expect(kozben['rh-gorbe']!.dash).toBeLessThan(0.8)
    expect((await megall(page, 1_700))['rh-gorbe']!.dash).toBe(0)

    await page.goto('/weboldal/')
    await expect(jaras(page)).toHaveAttribute('data-mz', 'fut', { timeout: 10_000 })
    const nyom = await megall(page, 1_400)
    expect(nyom['rh-mutato']!.opacity).toBe(1)
    expect(nyom['rh-mutato']!.transform).toBe('matrix(1, 0, 0, 1, 254, 214.5)')
    expect(nyom['rh-nyomas']!.opacity).toBeGreaterThan(0.5)
  })

  test('with Save-Data neither the play nor the table\'s waiting starts', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }))
    await mozog(page)
    await page.goto('/mernoki/')
    await expect(page.locator('.rh-rajz')).toHaveAttribute('data-mz', 'fut')
    await page.waitForTimeout(1_200)
    await expect(jaras(page)).not.toHaveAttribute('data-mz', /.*/)
    expect(await page.locator('.aj-tabla[data-mz]').count()).toBe(0)
  })

  test('under reduced motion it never plays, not under a mouse either; switching it on ends a play', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/mernoki/')
    await expect(page.locator('.rh-rajz')).toHaveAttribute('data-mz', 'fut')
    await page.locator('.rh-rajz').hover()
    await page.waitForTimeout(1_200)
    await expect(jaras(page)).not.toHaveAttribute('data-mz', /.*/)
    await mozog(page)
    await page.mouse.move(2, 2)
    await page.locator('.rh-rajz').hover()
    await expect(jaras(page)).toHaveAttribute('data-mz', 'fut', { timeout: 5_000 })
    await nyugodt(page)
    await expect(jaras(page)).not.toHaveAttribute('data-mz', /.*/, { timeout: 1_000 })
  })

  test('its points lie on the pictures: the chart\'s own line and the sample page\'s button (both themes, both languages)', async ({ page }) => {
    await nyugodt(page)
    await page.goto('/mernoki/')
    /** The colour of the picture (2x) at points of the 480 x 440 box. */
    const szinek = (kep: string, pontok: readonly (readonly [number, number])[]) =>
      page.evaluate(async ({ kep, pontok }) => {
        const img = new Image()
        img.src = kep
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 960
        c.height = 880
        const g = c.getContext('2d')!
        g.drawImage(img, 0, 0)
        return pontok.map(([x, y]) => [...g.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data])
      }, { kep, pontok })
    const gorbe = ADAT_UT.slice(GORBE_TOL)
    // the middle of each piece of the chart as well as its points, so that a shifted line cannot pass by its corners alone
    const kozepek = gorbe.slice(1).map((p, i) => [(p[0] + gorbe[i]![0]) / 2, (p[1] + gorbe[i]![1]) / 2] as const)
    for (const tema of ['', '-sotet', '-en', '-en-sotet']) {
      for (const [r, , b] of await szinek(`/allo/mernoki${tema}-2x.webp`, [...gorbe.map(([x, y]) => [x, y] as const), ...kozepek])) {
        expect(b! - r!, `the chart's blue line (${tema || 'light'})`).toBeGreaterThan(60)
      }
      // the button is orange a little inside each end and at its middle's top, where no letter stands
      for (const [r, , b] of await szinek(`/allo/weboldal${tema}-2x.webp`, [[GOMB.x - GOMB.w / 2 + 3, GOMB.y + 0.8], [GOMB.x + GOMB.w / 2 - 3, GOMB.y - 0.8], [GOMB.x, GOMB.y - 4.5]])) {
        expect(r! - b!, `the button's orange (${tema || 'light'})`).toBeGreaterThan(100)
      }
    }
    // the pointer ends on the button
    const [mx, my] = MUTATO_UT[MUTATO_UT.length - 1]!
    expect(Math.abs(mx - GOMB.x)).toBeLessThan(GOMB.w / 2)
    expect(Math.abs(my - GOMB.y)).toBeLessThan(GOMB.h / 2)
  })
})

test.describe('15 the reading line', () => {
  /** The first offer's line: how much of it is drawn (0-1), and where its tip stands in the window. */
  const vonal = (page: Page) =>
    page.locator('.aj').first().evaluate((aj) => {
      const v = aj.querySelector('.aj-olvaso')!
      const m = /matrix\(1, 0, 0, ([-\d.e]+)/.exec(getComputedStyle(v, '::before').transform)
      const r = v.getBoundingClientRect()
      const arany = m ? Number(m[1]) : 1
      return { arany, hegy: r.top + r.height * arany }
    })

  test('it is drawn by the visitor\'s own scroll, its tip at the reading height, and it does not make the page longer', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'scroll-driven animations')
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    const magas = () => page.evaluate(() => document.documentElement.scrollHeight)
    const kezdet = await magas()
    expect((await vonal(page)).arany).toBe(0)
    await page.locator('.aj').first().evaluate((e) => { document.documentElement.style.scrollBehavior = 'auto'; scrollBy(0, e.getBoundingClientRect().top - 300) })
    // a quarter of the window from the bottom: 600 px of 800
    await expect.poll(async () => Math.abs((await vonal(page)).hegy - 600)).toBeLessThan(4)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(async () => (await vonal(page)).arany).toBe(1)
    // the last offer's line is finished too at the end of the page
    await expect.poll(() => page.locator('.aj-olvaso').last().evaluate((v) => getComputedStyle(v, '::before').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)')
    // the node at the tip has come down to the line's end with it
    expect(await page.locator('.aj-olvaso').first().evaluate((v) => Math.abs(v.querySelector('i')!.getBoundingClientRect().top + 7 - v.getBoundingClientRect().bottom))).toBeLessThan(1)
    expect(await magas()).toBe(kezdet)
  })

  test('in forced colours, under reduced motion and on a phone the divider is as it was', async ({ page }) => {
    await nyugodt(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    expect(await page.locator('.aj-olvaso').first().evaluate((e) => getComputedStyle(e).display)).toBe('none')
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' })
    expect(await page.locator('.aj-olvaso').first().evaluate((e) => getComputedStyle(e).display)).toBe('none')
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' })
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.locator('.aj-olvaso').first().evaluate((e) => getComputedStyle(e).display)).toBe('none')
  })
})

test.describe('16 the contents table is filled in', () => {
  test('a table below the fold waits for its numbers, is filled in once, and then is exactly what it was', async ({ page }) => {
    await mozog(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/weboldal/')
    const tabla = page.locator('.aj-tabla').first()
    const szam = tabla.locator('td.aj-tabla-poz').first()
    await expect(tabla).toHaveAttribute('data-mz', 'var', { timeout: 10_000 })
    const szoveg = await tabla.evaluate((e) => e.textContent)
    expect(await szam.evaluate((e) => getComputedStyle(e).opacity)).toBe('0')
    await tabla.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await expect(tabla).toHaveAttribute('data-mz', 'fut')
    // a pen line per row, and a number per row
    const nevek = await tabla.evaluate((e) => e.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName))
    const sorok = await tabla.locator('tbody tr').count()
    expect([nevek.filter((n) => n === 'mz-toll').length, nevek.filter((n) => n === 'mz-be').length]).toEqual([sorok, sorok])
    await expect(tabla).not.toHaveAttribute('data-mz', /.*/, { timeout: 5_000 })
    expect(await szam.evaluate((e) => getComputedStyle(e).opacity)).toBe('1')
    expect(await tabla.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0)
    expect(await tabla.evaluate((e) => e.textContent)).toBe(szoveg)
  })

  test('under reduced motion no table waits, and one that waits when it is switched on, or in print, shows its numbers', async ({ page }) => {
    await nyugodt(page)
    await page.goto('/weboldal/')
    await page.waitForTimeout(500)
    expect(await page.locator('.aj-tabla[data-mz]').count()).toBe(0)
    await mozog(page)
    await page.reload()
    const tabla = page.locator('.aj-tabla').first()
    await expect(tabla).toHaveAttribute('data-mz', 'var', { timeout: 10_000 })
    const latszik = () => tabla.locator('td.aj-tabla-poz').first().evaluate((e) => getComputedStyle(e).opacity)
    await nyugodt(page)
    expect(await latszik()).toBe('1')
    await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' })
    expect(await latszik()).toBe('1')
  })
})

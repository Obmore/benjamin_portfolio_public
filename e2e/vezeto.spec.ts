import { expect, test } from '@playwright/test'

// The leader line (Vezetovonal, src/site/asztal/vezeto.ts; DESIGN.md "Motion"): on the two-column sheet a parts-list row's hover or keyboard focus draws a line from
// its tag to its balloon on the drawing. One aria-hidden layer that takes no pointer and holds nothing focusable; the signal stands while it shows (one motion at a time);
// it goes at once on leave; reduced motion draws it straight at once; no line under 1100 px.

const pontok = (page: import('@playwright/test').Page) => page.locator('.vezeto-vonal').getAttribute('points')

test.describe('the leader line', () => {
  test.use({ viewport: { width: 1440, height: 860 } })

  test('hover draws it from the tag to the balloon; leave removes it at once; the signal stands meanwhile', async ({ page }) => {
    await page.goto('/')
    const reteg = page.locator('svg.vezeto')
    await expect(reteg).toHaveAttribute('aria-hidden', 'true')
    await expect(reteg).toBeHidden()
    const sor = page.locator('a[data-resz="mernoki"]')
    await sor.hover()
    await expect(reteg).toBeVisible()
    expect(await reteg.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
    expect(await reteg.locator('a, button, [tabindex]').count()).toBe(0)
    await expect(page.locator('.muhely')).toHaveAttribute('data-vezeto', 'mernoki')
    expect(await page.locator('.r-jel').evaluate((e) => getComputedStyle(e).animationPlayState)).toBe('paused')
    // settled: a few points, starting 8 px right of the tag and ending on the balloon circle; it goes round the plotter (from below and the right), never over it or its cable
    await expect.poll(async () => (await pontok(page))?.split(' ').length, { timeout: 2000 }).toBeLessThanOrEqual(5)
    const atmegy = await page.evaluate(() => {
      const v = document.querySelector<SVGPolylineElement>('.vezeto-vonal')!
      const r = v.ownerSVGElement!.getBoundingClientRect()
      const p = v.getAttribute('points')!.split(' ').map((q) => q.split(',').map(Number))
      const doboz = (e: Element) => e.getBoundingClientRect()
      const targyak = [...document.querySelectorAll('.rajz :is([data-targy="mernoki"] :is(.r-kontur, .r-kijelzo), .r-kabel, .r-meret)')].map(doboz)
      targyak.push(...[...document.querySelectorAll('footer.ml')].map(doboz))
      for (let i = 1; i < p.length; i++) for (let k = 0; k <= 200; k++) {
        const [x, y] = [0, 1].map((a) => p[i - 1]![a]! + ((p[i]![a]! - p[i - 1]![a]!) * k) / 200)
        if (targyak.some((t) => x! + r.left > t.left && x! + r.left < t.right && y! + r.top > t.top && y! + r.top < t.bottom)) return true
      }
      return false
    })
    expect(atmegy).toBe(false)
    const [tag, kor, sv] = await Promise.all([
      sor.locator('.cimke').boundingBox(),
      page.locator('.rajz [data-ballon="mernoki"] .r-ballon-kor').boundingBox(),
      reteg.boundingBox(),
    ])
    const pts = (await pontok(page))!.split(' ').map((p) => p.split(',').map(Number))
    expect(Math.abs(pts[0][0] + sv!.x - (tag!.x + tag!.width + 8))).toBeLessThan(1.5)
    const cx = kor!.x + kor!.width / 2 - sv!.x
    const cy = kor!.y + kor!.height / 2 - sv!.y
    expect(Math.abs(Math.hypot(pts.at(-1)![0] - cx, pts.at(-1)![1] - cy) - kor!.width / 2)).toBeLessThan(1.5)
    await expect(reteg).toHaveCSS('color', 'rgb(29, 70, 184)')
    await page.mouse.move(5, 5)
    await expect(reteg).toBeHidden()
    await expect(page.locator('.muhely')).not.toHaveAttribute('data-vezeto', /.*/)
  })

  test('it keeps clear of the machine and of the words under the drawing in a narrow window too', async ({ page }) => {
    for (const [width, height] of [[1100, 760], [1200, 800], [1280, 720]] as const) {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await page.locator('a[data-resz="mernoki"]').focus()
      await expect.poll(async () => (await pontok(page))?.split(' ').length, { timeout: 2000 }).toBeLessThanOrEqual(6)
      const baj = await page.evaluate(() => {
        const v = document.querySelector<SVGPolylineElement>('.vezeto-vonal')!
        const r = v.ownerSVGElement!.getBoundingClientRect()
        const p = v.getAttribute('points')!.split(' ').map((q) => q.split(',').map(Number))
        const hol = [...document.querySelectorAll('.rajz :is([data-targy="mernoki"] .r-kontur, .r-meret-szoveg)')].map((e) => e.getBoundingClientRect())
        for (let i = 1; i < p.length; i++) for (let k = 0; k <= 200; k++) {
          const [x, y] = [0, 1].map((a) => p[i - 1]![a]! + ((p[i]![a]! - p[i - 1]![a]!) * k) / 200)
          if (hol.some((t) => x! + r.left > t.left && x! + r.left < t.right && y! + r.top > t.top && y! + r.top < t.bottom)) return `${x} ${y}`
        }
        return ''
      })
      expect(baj, `${width} x ${height}`).toBe('')
    }
  })

  test('the first draw is a noisy trace that settles straight; a fast row change does not queue', async ({ page }) => {
    await page.goto('/')
    await page.locator('a[data-resz="weboldal"]').hover()
    const zajos = await pontok(page)
    expect(zajos!.split(' ').length).toBeGreaterThan(10)
    await page.locator('a[data-resz="mernoki"]').hover()
    await expect(page.locator('.muhely')).toHaveAttribute('data-vezeto', 'mernoki')
    // the new line replaces the old one at once and settles straight: its start, its bends round the plotter and the balloon's edge
    await expect.poll(async () => (await pontok(page))?.split(' ').length, { timeout: 2000 }).toBeLessThanOrEqual(5)
  })

  test('it still ends on the balloon after the window is resized, where the balloon has changed its size too', async ({ page }) => {
    await page.goto('/')
    await page.locator('a[data-resz="mernoki"]').focus()
    for (const [width, height] of [[2560, 1440], [1100, 620], [1366, 657]] as const) {
      await page.setViewportSize({ width, height })
      const elteres = () =>
        page.evaluate(() => {
          const v = document.querySelector<SVGPolylineElement>('.vezeto-vonal')!
          const r = v.ownerSVGElement!.getBoundingClientRect()
          const [x, y] = v.getAttribute('points')!.split(' ').at(-1)!.split(',').map(Number)
          const k = document.querySelector('.rajz [data-ballon="mernoki"] .r-ballon-kor')!.getBoundingClientRect()
          return Math.abs(Math.hypot(x! + r.left - (k.left + k.width / 2), y! + r.top - (k.top + k.height / 2)) - k.width / 2)
        })
      await expect.poll(elteres, `${width} x ${height}`).toBeLessThan(1.5)
    }
  })

  test('keyboard focus draws it too', async ({ page }) => {
    await page.goto('/')
    await page.locator('a[data-resz="weboldal"]').focus()
    await expect(page.locator('svg.vezeto')).toBeVisible()
    await page.locator('a[data-resz="weboldal"]').blur()
    await expect(page.locator('svg.vezeto')).toBeHidden()
  })

  test('reduced motion: straight at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.locator('a[data-resz="weboldal"]').hover()
    expect((await pontok(page))!.split(' ').length).toBe(3)
  })
})

test('no leader line on the one-column sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/')
  await page.locator('a[data-resz="weboldal"]').hover()
  await page.locator('a[data-resz="weboldal"]').focus()
  await expect(page.locator('svg.vezeto')).toBeHidden()
  await expect(page.locator('.muhely')).not.toHaveAttribute('data-vezeto', /.*/)
})

import { expect, test, type Page } from '@playwright/test'
import { CSOMAGOK_OLDAL } from '../src/content/csomagok'
import { JEL } from '../src/content/fooldal'
import { BEMUTATKOZO } from '../src/content/szegmensek/bemutatkozo'
import { GEPKONYV } from '../src/content/szegmensek/gepkonyv'
import { LAPSZABASZAT } from '../src/content/szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from '../src/content/szegmensek/termekleiras'

// The jump links of /megrendeles/ (2026-12-07, the world's look): the markers of the rail still (src/site/aloldal/Vilagkep.tsx CsomagSin). They name the four entry
// packages, "További szolgáltatások" and "Kapcsolat", the words the page already has, in the page's order. The page is about 11 600 px tall on a phone, so a visitor can
// go straight to the part they came for. From 1024 px the rail is drawn across the page and each link reaches down to its marker; below it the rail stands upright.
const SEGMENTS = [TERMEKLEIRAS, GEPKONYV, LAPSZABASZAT, BEMUTATKOZO]
const WANTED: [string, string][] = [
  ...SEGMENTS.map((s): [string, string] => [s.belepo.nev, `#szolgaltatas-${s.id}`]),
  [CSOMAGOK_OLDAL.tovabbiCim, '#egyeb-szolgaltatasok'],
  [JEL.nav.kapcsolat, '#kapcsolat'],
]

async function open(page: Page, width = 1280, path = '/megrendeles/') {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)
}

for (const width of [360, 1280]) {
  test(`the rail's links use the words of the page and lead to the part named, 44 px high, at ${width} px`, async ({ page }) => {
    await open(page, width)
    const links = page.locator('.sin-a')
    // the number over a marker is drawing, not part of the name
    for (const [i, [text]] of WANTED.entries()) await expect(links.nth(i)).toHaveAccessibleName(text)
    await expect(links).toHaveCount(WANTED.length)
    expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(WANTED.map(([, href]) => href))
    for (const [, href] of WANTED) await expect(page.locator(href), href).toHaveCount(1)
    for (const box of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(44)
    // the rail stands under the introduction and before the first package; the drawing itself is hidden from assistive technology
    const [bev, row, first] = await Promise.all([page.locator('.cs-bev').boundingBox(), page.locator('.sin').boundingBox(), page.locator('#szolgaltatas-termekleiras').boundingBox()])
    expect(row!.y, 'under the introduction').toBeGreaterThan(bev!.y + bev!.height)
    expect(row!.y + row!.height, 'before the first panel').toBeLessThan(first!.y)
    await expect(page.locator('.sin-svg')).toHaveAttribute('aria-hidden', 'true')
  })
}

test('on a wide screen each link stands over its own marker, in order, and they do not overlap', async ({ page }) => {
  for (const width of [1024, 1280, 1920]) {
    await open(page, width)
    const m = await page.evaluate(() => {
      const svg = document.querySelector('.sin-svg')!.getBoundingClientRect()
      const vb = (document.querySelector('.sin-svg') as SVGSVGElement).viewBox.baseVal
      const marks = [...document.querySelectorAll('.sin-svg .vk-pont')].map((c) => {
        const cx = Number(c.getAttribute('cx'))
        return svg.left + (cx / vb.width) * svg.width
      })
      const links = [...document.querySelectorAll('.sin-a')].map((a) => a.getBoundingClientRect())
      return { marks, links: links.map((r) => ({ l: r.left, r: r.right, mid: (r.left + r.right) / 2, bottom: r.bottom })), svgBottom: svg.bottom }
    })
    expect(m.marks.length, `markers at ${width}`).toBe(m.links.length)
    m.links.forEach((l, i) => {
      expect(Math.abs(l.mid - m.marks[i]), `link ${i} over its marker at ${width}`).toBeLessThanOrEqual(2)
      if (i) expect(l.l, `link ${i} clear of the one before at ${width}`).toBeGreaterThanOrEqual(m.links[i - 1].r)
      expect(l.bottom, `link ${i} inside the drawing at ${width}`).toBeLessThanOrEqual(m.svgBottom + 1)
    })
  }
})

test('each link takes the visitor to its part, and the panel it names is the page\'s target', async ({ page }) => {
  await open(page)
  for (const [text, href] of WANTED) {
    await page.getByRole('link', { name: text, exact: true }).and(page.locator('.sin-a')).click()
    if (href === '#kapcsolat') {
      // The rail link still targets the section; once it is in view the address bar no longer shows the fragment, so :target is clear.
      await expect(page.locator('.sin-a', { hasText: text })).toHaveAttribute('href', '#kapcsolat')
      await expect.poll(() => page.evaluate(() => location.hash), { timeout: 10_000 }).toBe('')
      await expect(page.locator('#kapcsolat')).toBeInViewport()
    } else {
      await expect(page).toHaveURL(new RegExp(`${href}$`))
      await expect(page.locator(href), href).toBeInViewport()
      expect(await page.evaluate(() => document.querySelector(':target')?.id)).toBe(href.slice(1))
    }
    await page.evaluate(() => window.scrollTo(0, 0))
  }
})

for (const width of [320, 360, 390, 768, 1024, 1280]) {
  test(`the rail stays inside the page at ${width}px`, async ({ page }) => {
    await open(page, width)
    for (const box of await page.locator('.sin-a').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.left, `at ${width}`).toBeGreaterThanOrEqual(0)
      expect(box.right, `at ${width}`).toBeLessThanOrEqual(width)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'no horizontal scroll').toBeLessThanOrEqual(0)
  })
}

test('the rail\'s links and the /munkaim/ pills share the world\'s mono label face', async ({ page }) => {
  const face = (sel: string) => page.locator(sel).first().evaluate((el) => {
    const cs = getComputedStyle(el)
    return { family: cs.fontFamily.split(',')[0].replace(/["']/g, ''), weight: cs.fontWeight, transform: cs.textTransform, spacing: cs.letterSpacing }
  })
  await open(page, 1280, '/megrendeles/')
  const order = await face('.sin-a')
  await open(page, 1280, '/munkaim/')
  const works = await face('.ank-a')
  expect(order.family).toBe('Martian Mono')
  expect(order).toEqual(works)
})

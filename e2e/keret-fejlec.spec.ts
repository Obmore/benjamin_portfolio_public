import { test, expect } from '@playwright/test'

// The home page's plain-view header row (the OB mark, three links, the "Téma" key) at every width that has ever been a boundary: the links never touch or run under the
// key, whatever the platform's font width. Measured on the boxes: from 727 px the last link's text is at least 32 px from the key's outline, from 390 to
// 726 px at least 12 px (the key is its swatch and its word on one line, 7 px of padding each side), below 390 px the key is the swatch alone in a 44 x 44 px key; always at
// least 44 x 44 px, with its accessible name unchanged and the focus ring not reaching a link, in both themes. The other pages carry the world's bar instead (below).
const WIDTHS = [...new Set([...Array.from({ length: 9 }, (_, i) => 320 + i * 10), 359, 360, 726, 727, 768, 800, 824, 1024, 1180, 1279, 1280])].sort((a, b) => a - b)
const PAGES = ['/']
const SUBPAGES = ['/megrendeles/', '/munkaim/', '/impresszum/', '/en/imprint/', '/nincs-ilyen', '/a/b/c/']
// 727 to 899 px the pair "HU | EN" joins a row that was full: the gaps are 8 px and the links carry 10 px of side padding (src/site/keret.css), so the last link's text is 18 px from the key there
const MIN_GAP = (width: number) => (width >= 900 ? 32 : width >= 727 ? 18 : 12)
const MIN_GAP_BOX = (width: number) => (width >= 900 ? 18 : 8)

for (const scheme of ['light', 'dark'] as const) {
  for (const url of PAGES) {
    test(`header row: links clear of the key at every width, and its form (H1), ${url}, ${scheme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 400, height: 800 } })
      const page = await ctx.newPage()
      await page.goto(url)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('.tkey')).toBeEnabled()
      const worst: string[] = []
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 })
        await page.locator('.tkey').focus({ timeout: 5000 })
        const m = await page.evaluate(() => {
          const links = [...document.querySelectorAll<HTMLElement>('.hdr nav a')]
          const last = links[links.length - 1]!
          const key = document.querySelector<HTMLElement>('.tkey')!
          const sw = key.getBoundingClientRect()
          const label = key.querySelector<HTMLElement>('.tk-l')!
          const cs = getComputedStyle(key)
          const own = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth', 'columnGap'].reduce((n, k) => n + (parseFloat(cs[k as 'paddingLeft']) || 0), 0) + key.querySelector('.tmenu-sw')!.getBoundingClientRect().width + label.getBoundingClientRect().width
          const minW = parseFloat(cs.minWidth) || 0
          const lg = document.createRange()
          lg.selectNodeContents(label)
          const labelLines = new Set([...lg.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size
          const r = last.getBoundingClientRect()
          const text = document.createRange()
          text.selectNodeContents(last)
          const t = text.getBoundingClientRect()
          const ring = parseFloat(getComputedStyle(document.querySelector('.tkey')!).outlineWidth) + parseFloat(getComputedStyle(document.querySelector('.tkey')!).outlineOffset) || 0
          const hit = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2)
          const rows = new Set(links.map((l) => Math.round(l.getBoundingClientRect().top)))
          return { keyW: sw.width, keyH: sw.height, own, minW, labelShown: getComputedStyle(label).display !== 'none', labelLines, name: key.getAttribute('aria-label'), gapBox: sw.left - r.right, gapText: sw.left - t.right, ring, covered: hit !== last && !last.contains(hit), rows: rows.size, overflow: document.documentElement.scrollWidth - innerWidth, headerH: document.querySelector('header')!.getBoundingClientRect().height }
        })
        worst.push(`${width}: ${m.gapBox.toFixed(1)}`)
        expect(m.covered, `${url} ${width}: the last link is covered`).toBe(false)
        expect(m.overflow, `${url} ${width}: horizontal overflow`).toBeLessThanOrEqual(0)
        expect(m.gapText, `${url} ${width}: gap between the last link's text and the key's outline (${worst.join(', ')})`).toBeGreaterThanOrEqual(MIN_GAP(width))
        expect(m.gapBox, `${url} ${width}: gap between the last link's box and the key`).toBeGreaterThanOrEqual(MIN_GAP_BOX(width))
        // the form: from 390 px the swatch and the word on one line, the width what the parts ask for (and from 727 px at least 112 px); the swatch alone in 44 x 44 px below
        if (width >= 390) {
          expect(m.labelLines, `${url} ${width}: one line`).toBe(1)
          expect(Math.abs(m.keyW - Math.max(m.minW, m.own)), `${url} ${width}: the swatch, the word and the padding (${m.own.toFixed(1)}, at least ${m.minW})`).toBeLessThanOrEqual(1.5)
          if (width >= 727) expect(m.minW, `${url} ${width}: at least 112 px`).toBeGreaterThanOrEqual(112)
        } else {
          expect(m.labelShown, `${url} ${width}: the swatch alone`).toBe(false)
          expect(Math.abs(m.keyW - 44), `${url} ${width}: 44 px wide`).toBeLessThanOrEqual(1)
        }
        expect(m.name, `${url} ${width}: the accessible name is unchanged`).toMatch(/^(Téma|Theme)$/)
        expect(m.rows, `${url} ${width}: the links stay on one row`).toBe(1)
        // the focus ring of the key (3 px, offset 3 px) must not reach the link either
        expect(m.gapBox - m.ring, `${url} ${width}: the key's focus ring clears the link`).toBeGreaterThan(0)
      }
      // A platform whose font is wider (the Linux renderer's Archivo is a little wider than Edge's): 4 % more letter space on the links. They may wrap, never run under the key.
      await page.evaluate(() => {
        const st = document.createElement('style')
        st.id = 'breder'
        st.textContent = '.hdr nav a { letter-spacing: .04em !important }'
        st.disabled = true
        document.head.append(st)
      })
      const headerHeight = () => page.evaluate(() => document.querySelector('header')!.getBoundingClientRect().height)
      for (const width of [320, 360, 400, 800]) {
        await page.setViewportSize({ width, height: 800 })
        await page.evaluate(() => { (document.getElementById('breder') as HTMLStyleElement).disabled = true })
        const normal = await headerHeight() // this width, without the extra letter space
        await page.evaluate(() => { (document.getElementById('breder') as HTMLStyleElement).disabled = false })
        const stress = await page.evaluate(() => {
          const links = [...document.querySelectorAll<HTMLElement>('.hdr nav a')]
          const sw = document.querySelector<HTMLElement>('.tkey')!.getBoundingClientRect()
          return links.map((l) => { const r = l.getBoundingClientRect(); return r.top < sw.bottom && r.bottom > sw.top && r.right > sw.left && r.left < sw.right })
        })
        expect(stress, `${url} ${width}: a wider font must not put a link under the key`).toEqual([false, false, false])
        expect(await headerHeight(), `${url} ${width}: at most one more row of links (this width's normal header is ${normal} px)`).toBeLessThanOrEqual(normal + 44)
      }
      await ctx.close()
    })
  }
}

// The current mark never changes a link's width on the home page's plain view. On the phone the mark is the 2 px underline in the ::after place, which takes no room: each header link is
// exactly as wide with a current section (aria-current="location") as with none, and as wide with aria-current set by hand as without it.
for (const width of [320, 360]) {
  test(`header links are as wide with aria-current as without it at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const widths = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hdr nav a')].map((a) => [a.textContent!.trim(), a.getBoundingClientRect().width] as const))
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => document.getElementById('munkak')!.scrollIntoView())
    await expect(page.locator('.hdr nav a[aria-current]')).toHaveCount(1)
    const withCurrent = await widths()
    await page.evaluate(() => document.querySelector('.hdr nav a[aria-current]')!.removeAttribute('aria-current'))
    const without = await widths()
    expect(withCurrent.map(([t]) => t)).toEqual(without.map(([t]) => t))
    expect(withCurrent.map(([, w]) => w)).toEqual(without.map(([, w]) => w))
    // The same page, every link current in turn: the widths do not move.
    for (let i = 0; i < without.length; i++) {
      await page.evaluate((n) => document.querySelectorAll('.hdr nav a')[n]!.setAttribute('aria-current', 'page'), i)
      expect((await widths()).map(([, w]) => w), `link ${i} current`).toEqual(without.map(([, w]) => w))
      await page.evaluate((n) => document.querySelectorAll('.hdr nav a')[n]!.removeAttribute('aria-current'), i)
    }
  })
}

// The other pages' header is the world's bar (concept B, 2026-12-07; src/site/aloldal/aloldal.css): the name with its dot, the three links in mono, the "Téma" pill. From 727 px one row, the links
// at least 12 px clear of the pill (and of its focus ring); below 727 px the name and the pill share the first row and the links are spread over a second one. At every width and in both themes:
// no horizontal overflow, the links on one row, the pill whole (its swatch and its word, at least 44 px high), its name unchanged, the name's link at least 44 px high and clear of the pill;
// a wider platform font (4 % more letter space) never puts a link under the pill.
for (const scheme of ['light', 'dark'] as const) {
  for (const url of SUBPAGES) {
    test(`the world's bar: links clear of the "Téma" pill at every width, ${url}, ${scheme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 400, height: 800 } })
      const page = await ctx.newPage()
      await page.goto(url)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('.tkey')).toBeEnabled()
      await expect(page.locator('header.al-sav .al-marka')).toHaveAttribute('href', url.startsWith('/en/') ? '/en/' : '/')
      const measure = () => page.evaluate(() => {
        const links = [...document.querySelectorAll<HTMLElement>('.al-nav a')]
        const key = document.querySelector<HTMLElement>('.tkey')!.getBoundingClientRect()
        const name = document.querySelector<HTMLElement>('.al-marka')!.getBoundingClientRect()
        const label = document.querySelector<HTMLElement>('.tkey .tk-l')!
        const lg = document.createRange()
        lg.selectNodeContents(label)
        const labelLines = new Set([...lg.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size
        const boxes = links.map((l) => l.getBoundingClientRect())
        const under = boxes.map((r) => r.top < key.bottom && r.bottom > key.top && r.right > key.left && r.left < key.right)
        const cs = getComputedStyle(document.querySelector('.tkey')!)
        return {
          rows: new Set(boxes.map((r) => Math.round(r.top))).size,
          sameRow: boxes.every((r) => Math.abs(r.top + r.height / 2 - (key.top + key.height / 2)) < 2),
          gap: key.left - boxes[boxes.length - 1]!.right,
          ring: parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset) || 0,
          under,
          keyW: key.width,
          keyH: key.height,
          labelShown: getComputedStyle(label).display !== 'none',
          labelLines,
          keyName: document.querySelector('.tkey')!.getAttribute('aria-label'),
          nameH: name.height,
          nameClear: name.right <= key.left,
          overflow: document.documentElement.scrollWidth - innerWidth,
        }
      })
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 })
        await page.locator('.tkey').focus({ timeout: 5000 })
        const m = await measure()
        expect(m.overflow, `${url} ${width}: horizontal overflow`).toBeLessThanOrEqual(0)
        expect(m.rows, `${url} ${width}: the links stay on one row`).toBe(1)
        expect(m.under, `${url} ${width}: no link under the pill`).toEqual([false, false, false])
        expect(m.labelShown && m.labelLines === 1, `${url} ${width}: the pill shows its swatch and its word on one line`).toBe(true)
        expect(m.keyH, `${url} ${width}: the pill is 44 px high`).toBeGreaterThanOrEqual(44)
        expect(m.keyW, `${url} ${width}: the pill is at least 44 px wide`).toBeGreaterThanOrEqual(44)
        expect(m.keyName, `${url} ${width}: the accessible name is unchanged`).toMatch(/^(Téma|Theme)$/)
        expect(m.nameH, `${url} ${width}: the name's link is 44 px high`).toBeGreaterThanOrEqual(44)
        expect(m.nameClear, `${url} ${width}: the name stays clear of the pill`).toBe(true)
        if (width >= 727) {
          expect(m.sameRow, `${url} ${width}: one row`).toBe(true)
          expect(m.gap - m.ring, `${url} ${width}: the last link and the pill's focus ring`).toBeGreaterThanOrEqual(12)
        } else {
          expect(m.sameRow, `${url} ${width}: the links on a second row`).toBe(false)
        }
      }
      await page.addStyleTag({ content: '.al-nav a { letter-spacing: .04em !important }' })
      for (const width of [320, 360, 400, 727, 800]) {
        await page.setViewportSize({ width, height: 800 })
        const m = await measure()
        expect(m.under, `${url} ${width}: a wider font must not put a link under the pill`).toEqual([false, false, false])
        expect(m.overflow, `${url} ${width}: a wider font must not overflow`).toBeLessThanOrEqual(0)
      }
      await ctx.close()
    })
  }
}

// The pages with a live world carry its "Mozgás" key on the bar as well (src/site/aloldal/elo.css, only under the head script's "al-vilag-var"): from 727 px to 939 px the bar takes the
// phone's two rows there, because one row needs about 865 px with that key (UI review 2026-12-09: at 740 px the "Kapcsolat" link ran 105 px under the key and the key took its tap). The
// class is put on by hand (the world itself does not start under automation here): at every width no link is under either key, a tap on a link's middle reaches that link, nothing overflows.
for (const url of ['/munkaim/', '/megrendeles/', '/en/works/', '/en/packages/']) {
  test(`the world's bar with its "Mozgás" key: no link under a key at any width, ${url}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } })
    const page = await ctx.newPage()
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => document.documentElement.classList.add('al-vilag-var'))
    await expect(page.locator('.al-sav .alv-mozgas')).toBeVisible()
    const measure = () => page.evaluate(() => {
      scrollTo(0, 0)
      const keys = [document.querySelector<HTMLElement>('.al-sav .alv-mozgas')!, document.querySelector<HTMLElement>('.al-sav .tkey')!].map((k) => k.getBoundingClientRect())
      const links = [...document.querySelectorAll<HTMLElement>('.al-nav a')]
      return {
        under: links.map((l) => {
          const r = l.getBoundingClientRect()
          return keys.some((k) => r.top < k.bottom && r.bottom > k.top && r.right > k.left && r.left < k.right)
        }),
        tap: links.map((l) => {
          const r = l.getBoundingClientRect()
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return !!hit && l.contains(hit)
        }),
        keyH: keys[0]!.height,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    for (const width of [320, 360, 390, 430, 600, 726, 727, 740, 768, 800, 820, 834, 840, 900, 939, 940, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const m = await measure()
      expect(m.overflow, `${url} ${width}: horizontal overflow`).toBeLessThanOrEqual(0)
      expect(m.under, `${url} ${width}: no link under a key`).toEqual([false, false, false])
      expect(m.tap, `${url} ${width}: a tap on a link's middle reaches the link`).toEqual([true, true, true])
      expect(m.keyH, `${url} ${width}: the key is 44 px high`).toBeGreaterThanOrEqual(44)
    }
    // a platform that sets the mono wider (2 % more letter space on the bar) still keeps the links clear of the keys where the bar is one row
    await page.addStyleTag({ content: '.al-sav :is(.al-nav a, .alv-mozgas, .tkey) { letter-spacing: .16em !important }' })
    for (const width of [940, 1024]) {
      await page.setViewportSize({ width, height: 800 })
      const m = await measure()
      expect(m.under, `${url} ${width}: a wider font must not put a link under a key`).toEqual([false, false, false])
    }
    await ctx.close()
  })
}

// The current page on the bar: its link carries the signal dot and the 1 px underline (also under reduced motion); the other links carry neither.
test('the world\'s bar marks the current page with the dot and the underline, under reduced motion too', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  await page.goto('/megrendeles/')
  const marks = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.al-nav a')].map((a) => ({
    current: a.getAttribute('aria-current'),
    dot: getComputedStyle(a, '::before').display,
    line: getComputedStyle(a, '::after').transform,
  })))
  expect(marks.map((m) => m.current)).toEqual([null, 'page', null])
  expect(marks[1]!.dot).toBe('block')
  expect(marks[1]!.line).toBe('matrix(1, 0, 0, 1, 0, 0)')
  expect(marks[0]!.dot).toBe('none')
  expect(marks[0]!.line).not.toBe('matrix(1, 0, 0, 1, 0, 0)')
  await ctx.close()
})

import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { ATIRANYITASOK, KARRIER_HELYE } from '../src/content/atiranyitasok.ts'
import { RESZEK } from '../src/content/reszek.ts'
import { atiranyitasVisszaesesiSzkript, kulsoCel } from '../src/site/atiranyitas.ts'

// The old offer page and its spellings land on the web part page (/weboldal/), the old engineering service addresses on /mernoki/.
const partUrl = (id: 'weboldal' | 'mernoki') => new RegExp(`https?:\\/\\/127\\.0\\.0\\.1:\\d+\\/${id}\\/(?:\\?.*)?(?:#.*)?$`)

function dist(...parts: string[]) {
  return path.join(process.cwd(), 'dist', ...parts)
}

// The career site is another site: a stand-in answers there, so that a test is about the stub only.
async function careerStandIn(where: Page | BrowserContext) {
  await where.route(`${KARRIER_HELYE}/**`, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>career</title>' }))
}

async function waitForPart(page: Page, id: 'weboldal' | 'mernoki' = 'weboldal') {
  await page.waitForURL(partUrl(id))
  await expect(page.locator('h1')).toHaveText(RESZEK[id].h1)
}

test.describe('static GitHub Pages helpers', () => {
  test('dist contains 404.html and one redirect stub per entry of the list', () => {
    const notFound = fs.readFileSync(dist('404.html'), 'utf8')
    expect(notFound).toContain('Ez az oldal nem található.')
    expect(notFound).toContain(atiranyitasVisszaesesiSzkript(ATIRANYITASOK))
    // Hand-written literals, independent of the generator.
    expect(notFound).toContain('"/rendeles/":"/weboldal/"')
    expect(fs.readFileSync(dist('megrendelo/index.html'), 'utf8')).toContain(': "/weboldal/" + location.search + location.hash })(')
    // No target carries a hash any more (the owner's rule, 2026-12-10: no # in the addresses); the visitor's query and hash are carried.
    expect(fs.readFileSync(dist('gepkonyv/index.html'), 'utf8')).toContain(': "/mernoki/" + location.search + location.hash })(')
    expect(notFound).toContain('(i < 0 ? location.hash : t.slice(i))')
    // The CV and the experience lead to the career site, which gets nothing of the visitor's (the owner's decision, 2026-12-21).
    expect(fs.readFileSync(dist('cv/index.html'), 'utf8')).toContain('location.replace("https://ottbenjamin.hu/#kapcsolat")')
    expect(fs.readFileSync(dist('tapasztalat/index.html'), 'utf8')).toContain('location.replace("https://ottbenjamin.hu/#palya")')
    expect(fs.readFileSync(dist('tapasztalat/index.html'), 'utf8')).toContain('<link rel="canonical" href="https://ottbenjamin.hu/" />')
    for (const { from, to, cim, link } of ATIRANYITASOK) {
      const stub = fs.readFileSync(dist(from.slice(1), 'index.html'), 'utf8')
      expect(stub, from).toContain(`<meta http-equiv="refresh" content="0; url=${to}" />`)
      expect(stub, from).toContain(kulsoCel(to) ? to.split('#')[0] : `https://ev.ottbenjamin.hu${to.split('#')[0]}`)
      expect(stub, from).toContain(`<title>${cim}</title>`)
      expect(stub, from).toContain(link)
    }
  })

  for (const { from, to, link } of ATIRANYITASOK) {
    if (kulsoCel(to)) {
      test(`${from} lands on the career site (${to}), the visitor's query and hash left behind`, async ({ page }) => {
        await careerStandIn(page)
        for (const start of [from, from.slice(0, -1), `${from}?ref=card#kapcsolat-email`]) {
          const response = await page.goto(start, { waitUntil: 'networkidle' })
          expect(response?.status(), `${start} is the stub, served with 200`).toBe(200)
          await expect.poll(() => page.url(), `${start} lands on ${to}`).toBe(to)
        }
      })

      test(`${from} without script: the meta refresh takes the visitor to ${to}`, async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false })
        await careerStandIn(context)
        const page = await context.newPage()
        await page.goto(from, { waitUntil: 'domcontentloaded' })
        await expect.poll(() => page.url(), 'meta refresh lands').toBe(to)
        await context.close()
      })

      test(`${from} without script and refresh: the visible link goes to ${to}`, async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false })
        await careerStandIn(context)
        const page = await context.newPage()
        // The refresh is stripped from the stub, so that only the visible link can take the visitor on.
        await page.route((url) => decodeURIComponent(url.pathname) === from, async (route) => {
          const response = await route.fetch()
          await route.fulfill({ response, body: (await response.text()).replace(/<meta http-equiv="refresh"[^>]*>/, '') })
        })
        await page.goto(from, { waitUntil: 'domcontentloaded' })
        expect(decodeURIComponent(new URL(page.url()).pathname)).toBe(from)
        await page.getByRole('link', { name: link }).click()
        await expect.poll(() => page.url()).toBe(to)
        await context.close()
      })
      continue
    }
    const [toPath, toHash = ''] = to.split('#')
    // The target's own hash wins over an old incoming one (it has no target on the new page); a target without a hash keeps the visitor's.
    const expectedHash = toHash ? `#${toHash}` : '#kapcsolat-email'
    const landed = (page: Page) => new URL(page.url()).pathname === toPath
    test(`${from} lands on ${to} with the query kept and the target's hash winning`, async ({ page }) => {
      for (const start of [from, from.slice(0, -1), `${from}?ref=card#kapcsolat-email`]) {
        const response = await page.goto(start, { waitUntil: 'networkidle' })
        expect(response?.status(), `${start} is the stub, served with 200`).toBe(200)
        await expect.poll(() => landed(page), `${start} lands on ${toPath}`).toBe(true)
        expect((await page.request.get(toPath)).status(), `${toPath} is 200`).toBe(200)
        if (start.includes('?')) {
          expect(new URL(page.url()).search).toBe('?ref=card')
          expect(new URL(page.url()).hash).toBe(expectedHash)
        } else if (toHash) expect(new URL(page.url()).hash, `${start} carries the panel's hash`).toBe(expectedHash)
      }
    })

    test(`${from} without script: the meta refresh takes the visitor to ${to}`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      const page = await context.newPage()
      await page.goto(from, { waitUntil: 'domcontentloaded' })
      await expect.poll(() => landed(page), 'meta refresh lands').toBe(true)
      if (toHash) expect(new URL(page.url()).hash).toBe(`#${toHash}`)
      await context.close()
    })

    test(`${from} without script and refresh: the visible link goes to ${to}`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      const page = await context.newPage()
      // The refresh is stripped from the stub, so that only the visible link can take the visitor on.
      await page.route((url) => decodeURIComponent(url.pathname) === from, async (route) => {
        const response = await route.fetch()
        await route.fulfill({ response, body: (await response.text()).replace(/<meta http-equiv="refresh"[^>]*>/, '') })
      })
      await page.goto(from, { waitUntil: 'domcontentloaded' })
      expect(decodeURIComponent(new URL(page.url()).pathname)).toBe(from)
      await page.getByRole('link', { name: link }).click()
      await expect.poll(() => landed(page)).toBe(true)
      if (toHash) expect(new URL(page.url()).hash).toBe(`#${toHash}`)
      await context.close()
    })
  }

  // Spellings no stub covers are served by GitHub Pages as 404.html, whose generated script finds them in the list: another letter case, and the accented
  // spelling written with a combining accent. (A case-insensitive file system, Windows, finds the stub for a case variant itself and answers 200.)
  const caseInsensitiveFs = fs.existsSync(dist('MEGRENDELO'))
  for (const start of ['/Megrendelo/', '/RENDELES', '/MegrendelÉs/', '/megrendelés/']) {
    test(`${start} is served as 404.html and lands on /weboldal/ with the query and the hash kept`, async ({ page }) => {
      test.skip(caseInsensitiveFs && /[A-Z]/.test(start), 'a case-insensitive file system finds the stub itself')
      const initial = await page.goto(`${start}?ref=card#kapcsolat-email`, { waitUntil: 'domcontentloaded' })
      expect(initial?.status(), `${start} is served as 404.html`).toBe(404)
      await waitForPart(page)
      expect(new URL(page.url()).search).toBe('?ref=card')
      expect(new URL(page.url()).hash).toBe('#kapcsolat-email')
    })
  }

  // The same fallback for the four old service addresses: each lands on the part page that offers it, with the query and the hash kept.
  for (const [start, id] of [['/Gepkonyv/', 'mernoki'], ['/TERMEKLEIRAS', 'weboldal'], ['/Lapszabaszat/', 'mernoki'], ['/Bemutatkozo-Oldal/', 'weboldal']] as const) {
    test(`${start} is served as 404.html and lands on /${id}/ with the query and the hash kept`, async ({ page }) => {
      test.skip(caseInsensitiveFs, 'a case-insensitive file system finds the stub itself')
      const initial = await page.goto(`${start}?ref=card#top`, { waitUntil: 'domcontentloaded' })
      expect(initial?.status(), `${start} is served as 404.html`).toBe(404)
      await waitForPart(page, id)
      expect(new URL(page.url()).search).toBe('?ref=card')
      expect(new URL(page.url()).hash).toBe('#top')
    })
  }

  // The same fallback for the addresses that lead to the career site: the script sends the visitor there as it is, nothing of the visitor's is carried.
  for (const [start, hash] of [['/Cv/', '#kapcsolat'], ['/TAPASZTALAT', '#palya']]) {
    test(`${start} is served as 404.html and lands on the career site's ${hash}`, async ({ page }) => {
      test.skip(caseInsensitiveFs, 'a case-insensitive file system finds the stub itself')
      await careerStandIn(page)
      const initial = await page.goto(`${start}?ref=card#kapcsolat-email`, { waitUntil: 'domcontentloaded' })
      expect(initial?.status(), `${start} is served as 404.html`).toBe(404)
      await expect.poll(() => page.url()).toBe(`${KARRIER_HELYE}/${hash}`)
    })
  }

  test('/nincs-ilyen serves the 404 page', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))

    const response = await page.goto('/nincs-ilyen', { waitUntil: 'networkidle' })
    expect(response, '404 response').toBeTruthy()
    expect(response!.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('Ez az oldal nem található.')
    await expect(page.getByText('This page could not be found.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Vissza a főoldalra' })).toHaveAttribute(
      'href',
      '/',
    )
    // The way on is the header (the part pages and the Kapcsolat button); nothing links the old offer page, and there is no form.
    await expect(page.locator('a[href^="/megrendeles"]')).toHaveCount(0)
    await expect(page.locator('header a[href="/kapcsolat/"]')).toHaveCount(1)
    await expect(page.locator('form, textarea, select, input'), 'no form').toHaveCount(0)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')

    const pageOrigin = new URL(page.url()).origin
    const external = requests.filter((url) => {
      return !url.startsWith(pageOrigin) && !url.startsWith('data:')
    })
    expect(external, 'no third-party requests').toEqual([])
  })

  test('404 follows the system like every page: light on a light system, the dark set on a dark one (DESIGN.md 3)', async ({ page }) => {
    const channels = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g)!.slice(0, 3).map(Number))
    for (const colorScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme })
      await page.goto('/nincs-ilyen', { waitUntil: 'domcontentloaded' })
      const [r, g, b] = await channels()
      if (colorScheme === 'light') expect(Math.min(r, g, b), 'a light ground').toBeGreaterThan(200)
      else expect(Math.max(r, g, b), 'a dark ground').toBeLessThan(40)
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(colorScheme)
    }
  })

  test('404 is readable at 360, 390 and 1440', async ({ page }) => {
    const shots = [
      { width: 360, height: 800, name: '404_readable_360x800.png' },
      { width: 390, height: 844, name: '404_merge_390x844.png' },
      { width: 1440, height: 900, name: '404_merge_1440x900.png' },
    ] as const

    for (const shot of shots) {
      await page.setViewportSize({ width: shot.width, height: shot.height })
      const response = await page.goto('/nincs-ilyen', { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(404)
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Vissza a főoldalra' })).toBeVisible()
      const overflow = await page.evaluate(() => {
        const root = document.documentElement
        return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth }
      })
      expect(
        overflow.scrollWidth,
        `horizontal scroll at ${shot.width}`,
      ).toBeLessThanOrEqual(overflow.clientWidth + 1)
      await page.screenshot({
        path: test.info().outputPath(shot.name),
        fullPage: true,
        animations: 'disabled',
      })
    }
  })

  test('old anchors land on their new place, in both languages', async ({ page }) => {
    for (const [regi, uj] of [
      ['/megrendeles/#szolgaltatas-gepkonyv', '/mernoki/#gepkonyv'],
      ['/en/packages/#szolgaltatas-bemutatkozo', '/en/website/#bemutatkozo'],
      ['/munkaim/#munka-rollin', '/mernoki/#munka-rollin'],
      ['/#kapcsolat', '/kapcsolat/'],
      ['/en/#kapcsolat', '/en/contact/'],
      ['/#csomagok', '/weboldal/'],
      ['/en/#arjegyzek', '/en/website/'],
      ['/en/packages/', '/en/website/'],
    ]) {
      await page.goto(regi)
      await expect(page).toHaveURL((url) => url.pathname + url.hash === uj)
    }
  })

  test('screenshot /megrendelo/ landing on /weboldal/', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const response = await page.goto('/megrendelo', { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(200)
    await waitForPart(page)
    await page.screenshot({
      path: test.info().outputPath('megrendelo_redirect_landing_1440.png'),
      fullPage: true,
      animations: 'disabled',
    })
  })
})

import { expect, test, type Page } from '@playwright/test'

// The hidden micro-animations of 2026-12-07 (owner pick "Mind a 12, az A3 nélkül") on the plain pages; the world's own are in e2e/vilag-mikro.spec.ts. A1: a price turns once like the drums of an
// electricity meter when it comes into view, and its text never changes; C1: the amber pill's knob turns while it is pressed; C3: the copy sign's two squares slide together on a copy; C4: a form field
// takes a pen line on focus; on the subpages (src/site/aloldal/mikro-aloldal.css) C1 on the Jel-pirula, D4: /munkaim/'s screens power on like an LCD and D5: the "Új" mark stamps when they come into
// view, D6: 404's fault lamp blinks three times. Under reduced motion none of it runs. Observed on the DOM and on computed styles, never on screenshots.

interface Porges {
  /** The amount's place among the page's amounts. */
  hanyadik: number
  ertek: string
  szoveg: string
  lathato: string
  dobok: number
  csak: boolean
  tartalom: string
}

/** Records every change of an amount's `data-porog` from the start of the page: its text then, and what the drums were. */
async function porgesNaplo(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const naplo: unknown[] = []
    ;(window as unknown as { __porges: unknown[] }).__porges = naplo
    new MutationObserver((valtozasok) => {
      for (const v of valtozasok) {
        const el = v.target as HTMLElement
        const dob = el.querySelector('.porgo-dob')
        naplo.push({
          hanyadik: [...document.querySelectorAll('[data-porog]')].indexOf(el),
          ertek: el.dataset.porog,
          szoveg: el.textContent,
          lathato: el.innerText,
          dobok: el.querySelectorAll('.porgo-dob').length,
          csak: el.childNodes.length === 1 && el.firstChild instanceof Text,
          tartalom: dob ? getComputedStyle(dob, '::before').content : '',
        })
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-porog'] })
  })
}
const naplo = (page: Page, hanyadik?: number) =>
  page.evaluate((h) => (window as unknown as { __porges: Porges[] }).__porges.filter((n) => h === undefined || n.hanyadik === h), hanyadik)

async function lapNyit(page: Page, url: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important }' })
}

for (const [url, sel] of [
  ['/megrendeles/', '.adl-ossz'],
  ['/munkaim/', '.bk-adat [data-porog]'],
  ['/', '.vf-megallok [data-porog]'],
] as const) {
  test(`A1 ${url}: the price turns once when it comes into view, with its text unchanged, and is one text node again after`, async ({ page }) => {
    await porgesNaplo(page)
    await lapNyit(page, url)
    const osszeg = page.locator(sel).filter({ visible: true }).first()
    const eredeti = await osszeg.evaluate((e) => ({ szoveg: e.textContent!, html: e.innerHTML, hanyadik: [...document.querySelectorAll('[data-porog]')].indexOf(e as HTMLElement) }))
    expect(eredeti.szoveg, 'an amount in forints').toMatch(/^\d{1,3}(?: \d{3})* Ft$/)
    await osszeg.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await expect.poll(async () => (await naplo(page, eredeti.hanyadik)).length, { timeout: 5000 }).toBeGreaterThanOrEqual(2)
    await expect(osszeg).toHaveAttribute('data-porog', '')
    const [be, ki] = await naplo(page, eredeti.hanyadik)
    // one drum per digit, the text the same while they turn, and the strip kept from assistive technology by an empty alternative text
    expect(be.ertek).toBe('fut')
    expect(be.dobok).toBe(eredeti.szoveg.replace(/\D/g, '').length)
    expect(be.szoveg).toBe(eredeti.szoveg)
    expect(be.lathato.replace(/\s/g, ' ')).toBe(eredeti.szoveg.replace(/\s/g, ' '))
    expect(be.tartalom, 'the drum is the strip of digits with an empty alternative text').toMatch(/^"0\\a 1\\a .*" \/ ""$/)
    expect(ki.ertek).toBe('')
    expect(ki.csak, 'after the roll the amount is its one text node again').toBe(true)
    expect(await osszeg.evaluate((e) => e.innerHTML)).toBe(eredeti.html)
    // once per page view: out of view and back, it stays still
    await page.evaluate(() => window.scrollTo(0, 0))
    await osszeg.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(800)
    expect((await naplo(page, eredeti.hanyadik)).filter((n) => n.ertek === 'fut').length).toBe(1)
  })
}

test('C1: the stop pill\'s knob turns 45 degrees while it is pressed and back when it is let go; C4: a form field takes a pen line on focus', async ({ page }) => {
  await lapNyit(page, '/')
  const gomb = page.locator('.vf-megallok .vf-cta').filter({ visible: true }).first()
  const nyil = gomb.locator('.vf-cta-nyil')
  await gomb.scrollIntoViewIfNeeded()
  await expect(nyil).toHaveCSS('transition-property', 'rotate')
  await expect(nyil).toHaveCSS('transition-timing-function', 'steps(3)')
  await gomb.hover()
  await page.mouse.down()
  await expect(nyil).toHaveCSS('rotate', '45deg')
  // let go away from the pill, so the press is no click (the pill is a mail link)
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect(nyil).toHaveCSS('rotate', 'none')

  await page.locator('#kapcsolat .urlap summary').click()
  const mezo = page.locator('#kapcsolat .urlap-mezo').first()
  const vonal = () => mezo.evaluate((e) => getComputedStyle(e, '::after').clipPath)
  expect(await mezo.evaluate((e) => getComputedStyle(e, '::after').content)).toBe('""')
  expect(await vonal()).toBe('inset(0px 100% 0px 0px)')
  await mezo.locator('input, textarea').first().focus()
  await expect.poll(vonal).toBe('inset(0px)')
  const hely = await mezo.evaluate((e) => {
    const m = e.getBoundingClientRect()
    const i = e.querySelector('input, textarea')!.getBoundingClientRect()
    const s = getComputedStyle(e, '::after')
    return { alja: m.bottom - i.bottom, magassag: s.height, szin: s.backgroundColor }
  })
  expect(hely.alja, 'the field is the label\'s last part: the line stands on the field\'s bottom edge').toBeLessThanOrEqual(0.5)
  expect(hely.magassag).toBe('3px')
  await page.locator('body').click({ position: { x: 2, y: 2 } })
  await expect.poll(vonal).toBe('inset(0px 100% 0px 0px)')
})

test('C3: on a copy the copy sign\'s front square slides onto the back one, and back when the answer is taken back', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await lapNyit(page, '/megrendeles/')
  const elso = page.locator('.cmz-jel i').last()
  await expect(elso).toHaveCSS('transition-property', 'translate')
  await page.locator('.cmz-gomb').scrollIntoViewIfNeeded()
  await page.locator('.cmz-gomb').click()
  await expect(page.locator('.cmz')).toHaveAttribute('data-st', 'kesz')
  await expect(elso).toHaveCSS('translate', '-4px -4px')
  // the answer holds four seconds
  await expect(page.locator('.cmz')).not.toHaveAttribute('data-st', /./, { timeout: 8000 })
  await expect(elso).toHaveCSS('translate', 'none')
})

test('C1 on the subpages: the Jel-pirula\'s arrow turns 45 degrees in three clicks while the pill is pressed', async ({ page }) => {
  await lapNyit(page, '/megrendeles/')
  const gomb = page.locator('.al .adl-gomb').first()
  expect(await gomb.evaluate((e) => [getComputedStyle(e, '::after').transitionProperty, getComputedStyle(e, '::after').transitionDuration, getComputedStyle(e, '::after').transitionTimingFunction])).toEqual([
    'rotate',
    '0.12s',
    'steps(3)',
  ])
  expect(await gomb.evaluate((e) => getComputedStyle(e, '::after').rotate)).toBe('none')
})

test('D4 and D5 /munkaim/: a screen and the "Új" mark below the fold are armed and play once in view; the parts in view at the start stay as rendered', async ({ page }) => {
  await lapNyit(page, '/munkaim/')
  // the script is a file of its own, appended by the page script: wait until it has armed the last screen, far below the fold
  await expect(page.locator('.al .mb-ter').last()).toHaveAttribute('data-mikro', 'var')
  // where each part stood when the page started (nothing has scrolled): in view, it is already seen and never armed; below the fold, it waits armed
  const reszek = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.al :is(.mb-ter, .bk-kep), .al .bk-uj')].map((e) => ({ fent: e.getBoundingClientRect().top, mikro: e.dataset.mikro ?? null, kep: e.querySelector('img') ? getComputedStyle(e.querySelector('img')!).clipPath : null })),
  )
  const magas = 800
  const latszott = reszek.filter((r) => r.fent < magas - 40)
  const lent = reszek.filter((r) => r.fent > magas + 40)
  expect(latszott.length, 'a demo card\'s screen is in the first view at 1280 x 800').toBeGreaterThan(0)
  expect(lent.length).toBeGreaterThan(2)
  for (const r of latszott) expect(r).toMatchObject({ mikro: null })
  for (const r of latszott) if (r.kep !== null) expect(r.kep).toBe('none')
  for (const r of lent) expect(r.mikro).toBe('var')

  // D5 first: the mark is the nearer part below the fold
  const jel = page.locator('.al .bk-uj').first()
  await expect(jel).toHaveAttribute('data-mikro', 'var')
  await expect(jel).toHaveCSS('opacity', '0')
  await jel.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await expect(jel).toHaveAttribute('data-mikro', 'be')
  expect(await jel.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationTimingFunction])).toEqual(['al-belyeg', 'steps(3)'])
  await expect(jel).toHaveCSS('opacity', '1')
  // the stamp is a look: its words were there all along
  await expect(jel).toHaveText(/\S/)

  // D4 armed: the work's picture is a dark screen (clipped to nothing in the middle); the frame and its head are not
  const ter = page.locator('.al .mb-ter').first()
  expect(await ter.locator('img').evaluate((e) => getComputedStyle(e).clipPath)).toBe('inset(50% 0px)')
  expect(await ter.evaluate((e) => getComputedStyle(e.closest('.mb-kep')!).clipPath)).toBe('none')
  await ter.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await expect(ter).toHaveAttribute('data-mikro', 'be')
  expect(await ter.locator('img').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, getComputedStyle(e).animationFillMode])).toEqual(['al-lcd', '0.24s', 'backwards'])
  // once over, the picture is whole
  await expect.poll(() => ter.locator('img').evaluate((e) => e.getAnimations().length)).toBe(0)
  expect(await ter.locator('img').evaluate((e) => getComputedStyle(e).clipPath)).toBe('none')
})

test('D4 /munkaim/ in print: an armed screen prints whole', async ({ page }) => {
  await lapNyit(page, '/munkaim/')
  const masodik = page.locator('.al .mb-ter').first()
  await expect(masodik).toHaveAttribute('data-mikro', 'var')
  await page.emulateMedia({ media: 'print' })
  expect(await masodik.locator('img').evaluate((e) => getComputedStyle(e).clipPath)).toBe('none')
  await expect(page.locator('.al .bk-uj').first()).toHaveCSS('opacity', '1')
})

test('D6 404: the fault lamp blinks three times once, then stays lit', async ({ page }) => {
  await lapNyit(page, '/404.html')
  const lampa = page.locator('.al .hiba-lampa')
  expect(await lampa.evaluate((e) => {
    const c = getComputedStyle(e)
    return [c.animationName, c.animationDuration, c.animationDelay, c.animationIterationCount, c.animationTimingFunction]
  })).toEqual(['al-hibakod', '1s', '0.4s', '1', 'steps(1)'])
  // the code: off, on, off, on, off, on (three lights), read from the keyframes the browser built
  expect(await lampa.evaluate((e) => {
    const a = e.getAnimations()[0] as CSSAnimation
    // the browser adds the implied end (the lamp's own, lit); the code is the keyframes before it
    return (a.effect as KeyframeEffect).getKeyframes().filter((k) => (k.offset ?? 1) < 1).map((k) => [k.offset, k.opacity ?? null])
  })).toEqual([
    [0, '0.2'],
    [0.16, '1'],
    [0.33, '0.2'],
    [0.5, '1'],
    [0.66, '0.2'],
    [0.83, '1'],
  ])
  await expect.poll(() => lampa.evaluate((e) => e.getAnimations().length), { timeout: 4000 }).toBe(0)
  await expect(lampa).toHaveCSS('opacity', '1')
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing turns: the price stays one text node in view, the knob, the copy sign and the form field have no motion', async ({ page }) => {
    await porgesNaplo(page)
    await lapNyit(page, '/megrendeles/')
    const osszeg = page.locator('.adl-ossz').first()
    await osszeg.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(1200)
    expect(await naplo(page)).toEqual([])
    expect(await osszeg.evaluate((e) => e.childNodes.length === 1 && e.firstChild instanceof Text)).toBe(true)
    await expect(page.locator('.cmz-jel i').last()).not.toHaveCSS('transition-property', 'translate')

    expect(await page.locator('.al .adl-gomb').first().evaluate((e) => getComputedStyle(e, '::after').transitionProperty)).not.toBe('rotate')

    await lapNyit(page, '/')
    await expect(page.locator('.vf-megallok .vf-cta-nyil').first()).not.toHaveCSS('transition-property', 'rotate')
    expect(await page.locator('#kapcsolat .urlap-mezo').first().evaluate((e) => getComputedStyle(e, '::after').content)).toBe('none')

    // the subpages: nothing is armed on /munkaim/ (its screens and mark stay as rendered), and 404's lamp is simply lit
    await lapNyit(page, '/munkaim/')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-mikro]')).toHaveCount(0)
    await page.locator('.al .bk-uj').first().evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(500)
    await expect(page.locator('[data-mikro]')).toHaveCount(0)
    await lapNyit(page, '/404.html')
    await expect(page.locator('.al .hiba-lampa')).toHaveCSS('animation-name', 'none')
  })
})

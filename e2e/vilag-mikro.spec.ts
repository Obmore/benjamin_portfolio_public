import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// The hidden micro-animations of 2026-12-07 (owner pick "Mind a 12, az A3 nélkül") in world mode; the plain pages' are in e2e/mikroanimaciok.spec.ts. A1: the price in a stop's label turns when the
// label arrives and when its accordion row opens; B1: a Bizonyíték marker pings as it arrives; B2: Bizalom's steps light in the label and on the world's markers from one moment; B3: the accordion's
// chevron clicks over and the opened row draws from the top; B4 and B5: the chapter rail's name pulls out of its dot, the bar's lamps power on. One world load, Chromium on SwiftShader, the world
// admitted through the CI hook. Observed on the DOM and on computed styles, never on screenshots.
test.describe.configure({ timeout: 600_000 })

interface Esemeny {
  mi: string
  hol: string
  ertek: string | null
  szoveg: string
}

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
    // every start and end of a roll, and every lighting of Bizalom's steps, from the start of the page
    const naplo: unknown[] = []
    ;(window as unknown as { __mikro: unknown[] }).__mikro = naplo
    new MutationObserver((valtozasok) => {
      for (const v of valtozasok) {
        const el = v.target as HTMLElement
        const hol = el.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') ?? (el.classList.contains('vf-jelolok') ? 'jelolok' : '')
        naplo.push({ mi: v.attributeName, hol, ertek: el.getAttribute(v.attributeName!), szoveg: el.textContent ?? '' })
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-porog', 'data-villan'] })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

const naplo = (page: Page) => page.evaluate(() => (window as unknown as { __mikro: Esemeny[] }).__mikro)

/** Jumps to a stop and waits until the route is at it (the page's smooth scroll is over, as e2e/vilag-bemutatok.spec.ts waits) and its label is shown. The label shows early in the jump, so on a slow
 * runner a step taken at the label alone would act while the page still scrolls. */
async function megallohoz(page: Page, id: 'honlap' | 'bemutatok' | 'bizonyitek' | 'bizalom'): Promise<void> {
  await page.evaluate((id) => window.__vilagFooldal!.ugrik(id), id)
  await expect
    .poll(
      () =>
        page.evaluate(
          ({ id, cel }) => {
            const f = window.__vilagFooldal
            const p = f?.vilag()?.allapot().p ?? null
            return f?.aktualis() === id && p !== null && Math.abs(p - cel) <= 0.01
          },
          { id, cel: MEGALLO_P[id] },
        ),
      { timeout: 90_000 },
    )
    .toBe(true)
  await expect(page.locator(`[data-vilag-megallo="${id}"] .vf-cimke[data-cimke="be"], .vf-cimke[data-cimke="be"][data-vilag-megallo="${id}"]`)).toHaveCount(1, { timeout: 90_000 })
}

/** A Bemutatók row's state read without waiting for its button, so a failure says what the page holds (the world on or off, the row's buttons there or not) instead of hanging on a gone element. */
const sorAllapot = (page: Page, sor: string) =>
  page.evaluate((sor) => {
    const blokk = document.querySelector(`#${sor} > .vf-kartya-szov`)
    return {
      vilag: document.documentElement.classList.contains('vilag-fooldal'),
      gombok: document.querySelectorAll('#vilag-bemutatok .vf-szakasz-gomb').length,
      zarva: blokk ? blokk.hasAttribute('data-zarva') : null,
    }
  }, sor)

test('world: the label\'s price turns on arrival and in an opened row, the markers ping and light, the accordion and the bar move as they should', async ({ page }) => {
  await vilagNyit(page)

  // B5: the dot before the site's name and the lamp of the switched-on Mozgás key power on like an LED; B4: the chapter in view pulls its name out of its dot
  const led = await page.evaluate(() => [getComputedStyle(document.querySelector('.vsav-marka')!, '::before').animationName, getComputedStyle(document.querySelector('.vsav-kulcs[aria-checked="true"]')!, '::before').animationName])
  expect(led).toEqual(['vsav-led', 'vsav-led'])
  const sav = await page.locator('.vsav-fejezet[aria-current="step"]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e, '::after').animationName])
  expect(sav).toEqual(['vsav-nev', 'vsav-pont'])

  // nothing turned while the labels stood hidden in the page before the label layer was built
  expect((await naplo(page)).filter((n) => n.mi === 'data-porog')).toEqual([])

  // A1 in the Eset label: its amount turns when the label arrives, and its text is the same throughout
  await megallohoz(page, 'honlap')
  await expect.poll(async () => (await naplo(page)).filter((n) => n.mi === 'data-porog' && n.hol === 'honlap').map((n) => n.ertek), { timeout: 20_000 }).toEqual(['fut', ''])
  const eset = (await naplo(page)).filter((n) => n.hol === 'honlap')
  expect(eset[0].szoveg).toBe(eset[1].szoveg)
  expect(eset[0].szoveg).toMatch(/^\d{1,3}(?: \d{3})* Ft$/)

  // B3 and A1 in the Bemutatók accordion: the chevron clicks over in two steps, the opened row's parts draw from the top, then its price turns
  await megallohoz(page, 'bemutatok')
  // a row that is shut at first (the Gépadatok row is the open one)
  const SOR = 'vilag-bemutato-lapszabaszat'
  const gomb = page.locator(`#${SOR} .vf-szakasz-gomb`)
  await expect(gomb).toHaveAttribute('aria-expanded', 'false')
  expect(await gomb.evaluate((e) => [getComputedStyle(e, '::before').transitionProperty, getComputedStyle(e, '::before').transitionTimingFunction])).toEqual(['transform', 'steps(2)'])
  const elotte = (await naplo(page)).length
  await gomb.click()
  await expect.poll(() => sorAllapot(page, SOR), { timeout: 10_000 }).toEqual({ vilag: true, gombok: 4, zarva: false })
  const rajz = await gomb.evaluate((e) => [...e.closest('.vf-kartya-szov')!.children].filter((c) => !c.classList.contains('vf-fejlec')).map((c) => getComputedStyle(c).animationName))
  expect(rajz.length).toBeGreaterThan(0)
  for (const n of rajz) expect(n).toBe('vf-sor-rajz')
  await expect
    .poll(async () => (await naplo(page)).slice(elotte).filter((n) => n.mi === 'data-porog' && n.hol === 'bemutatok').map((n) => n.ertek), { timeout: 20_000 })
    .toEqual(['fut', ''])

  // B1: a Bizonyíték marker pings once as it shows
  await megallohoz(page, 'bizonyitek')
  await expect(page.locator('.vf-jelolo:not([data-pontos]):not([hidden])').first()).toBeAttached({ timeout: 90_000 })
  expect(await page.locator('.vf-jelolo:not([data-pontos]) .vf-jelolo-gyuru').first().evaluate((e) => [getComputedStyle(e, '::after').animationName, getComputedStyle(e, '::after').animationIterationCount])).toEqual(['vf-ping', '1'])

  // B2: Bizalom's steps light in the label and on the markers from one moment: `data-villan` comes on the label's steps and on the marker layer together
  await megallohoz(page, 'bizalom')
  await expect.poll(async () => (await naplo(page)).filter((n) => n.mi === 'data-villan' && n.ertek === '').length, { timeout: 90_000 }).toBeGreaterThanOrEqual(2)
  const villan = (await naplo(page)).filter((n) => n.mi === 'data-villan' && n.ertek === '')
  expect(villan.slice(0, 2).map((n) => n.hol).sort()).toEqual(['bizalom', 'jelolok'])
  // and it goes again, so the next arrival lights them again
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('[data-villan]').length), { timeout: 5000 }).toBe(0)
})

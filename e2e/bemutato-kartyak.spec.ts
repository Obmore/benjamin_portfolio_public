import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG } from '../src/content/bemutatok'

// The demo cards on /munkaim/ (Látványpékség v1, brief item 2; src/content/bemutatok.ts, src/site/elemek/BemutatoKartyak.tsx). The time and the "…-tól" price band are the owner's: the preview
// shows their placeholders, the live build (ELES_BUILD) would show no price (this spec runs on the preview build, so the placeholders are what it sees).

const PAGE = '/munkaim/'
const CARDS = '#bemutatok .bk-k'

async function open(page: Page, width = 1280) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(PAGE, { waitUntil: 'networkidle' })
}

test.describe('/munkaim/: the demo cards', () => {
  test('one card for each demo in the order of the content, the new demo marked as new', async ({ page }) => {
    await open(page)
    await expect(page.locator('#bemutatok h2')).toHaveText(KARTYA_SZOVEG.cim)
    await expect(page.locator(CARDS)).toHaveCount(KARTYA_SORREND.length)
    for (const [i, id] of KARTYA_SORREND.entries()) await expect(page.locator(CARDS).nth(i)).toHaveAttribute('id', `bemutato-${id}`)
    await expect(page.locator(`${CARDS} .bk-uj`)).toHaveCount(1)
    await expect(page.locator(`${CARDS}`).first().locator('.bk-uj')).toHaveText(KARTYA_SZOVEG.uj)
    await expect(page.locator(`${CARDS}`).first().locator('h3')).toHaveText(KARTYAK['termekoldal-ellenorzo'].nev!)
  })

  test('every card says what it is for and has the approved call to action as a mail to the contact address, and a link to its demo', async ({ page }) => {
    await open(page)
    for (const [i, id] of KARTYA_SORREND.entries()) {
      const card = page.locator(CARDS).nth(i)
      await expect(card.locator('.bk-mondat')).not.toHaveText('')
      const cta = card.getByRole('link', { name: KARTYA_SZOVEG.gomb })
      await expect(cta).toHaveCount(1)
      const href = (await cta.getAttribute('href')) ?? ''
      expect(href.startsWith('mailto:ott.benjamin.ev@ottbenjamin.hu?subject=')).toBe(true)
      expect(decodeURIComponent(href)).toContain(KARTYA_SZOVEG.targy)
      const proba = card.getByRole('link', { name: new RegExp(`^${KARTYA_SZOVEG.proba}`) })
      await expect(proba).toHaveAttribute('href', `/demos/${id}/`)
    }
  })

  test('the open time and price band show as placeholders on the preview, and the card never shows an invented amount', async ({ page }) => {
    await open(page)
    for (const [i] of KARTYA_SORREND.entries()) {
      const adat = page.locator(CARDS).nth(i).locator('.bk-adat')
      await expect(adat.locator('.kerdes')).toHaveCount(2)
      await expect(adat).not.toContainText(/\d\s?Ft/)
    }
  })

  test('on a phone the cards stack and nothing is wider than the screen; the page has no serious or critical axe findings', async ({ page }) => {
    for (const w of [320, 390, 727, 1024, 1280]) {
      await open(page, w)
      const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(scroll, `${w}px`).toBeLessThanOrEqual(width)
      const top = await page.locator(CARDS).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)))
      if (w < 1024) expect(new Set(top).size, `${w}px: one column`).toBe(1)
      else expect(new Set(top).size, `${w}px: two columns`).toBe(2)
    }
    await open(page, 390)
    const found = (await new AxeBuilder({ page }).include('#bemutatok').analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(found.map((v) => v.id)).toEqual([])
  })
})

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { BELEPOK } from '../src/content/belepok'
import { KARTYAK, KARTYA_SORREND, KARTYA_SZOVEG } from '../src/content/bemutatok'
import { GEPKONYV } from '../src/content/szegmensek/gepkonyv'
import { LAPSZABASZAT } from '../src/content/szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from '../src/content/szegmensek/termekleiras'
import { AMOUNTS } from '../src/data/pricing'

// The demo cards on /munkaim/ (Látványpékség v1, brief item 2; src/content/bemutatok.ts, src/site/elemek/BemutatoKartyak.tsx). The price is the demo's entry package's (belepok.ts, AAM), the time its
// segment page's (all three are stated since 2026-12-02; a package without a time would show a placeholder on the preview and no row live); the Gépadatok demo has no fixed package, so no price.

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

  test('the call to action of a card is the home cards\' pill (the signal pen with its own ink), while a link to a page of this site would keep the blue', async ({ page }) => {
    await open(page)
    const szinek = await page.evaluate(() => {
      const szin = (token: string, tulajdonsag: 'color' | 'backgroundColor'): string => {
        const e = document.createElement('i')
        e.style[tulajdonsag] = `var(--${token})`
        document.body.append(e)
        const v = getComputedStyle(e)[tulajdonsag]
        e.remove()
        return v
      }
      const stilus = (e: Element) => ({ hatter: getComputedStyle(e).backgroundColor, szoveg: getComputedStyle(e).color, keret: getComputedStyle(e).borderTopColor })
      return {
        jel: szin('jel', 'backgroundColor'),
        jelTinta: szin('jel-tinta', 'color'),
        kezel: szin('kezel', 'backgroundColor'),
        kartya: [...document.querySelectorAll('#bemutatok .bk-akciok a.mb-cta')].map(stilus),
        sajatLink: [...document.querySelectorAll('li[id^="munka-"] a.mb-cta-teli')].map(stilus),
      }
    })
    expect(szinek.kartya.length).toBe(KARTYA_SORREND.length)
    for (const k of szinek.kartya) expect(k).toEqual({ hatter: szinek.jel, szoveg: szinek.jelTinta, keret: szinek.jel })
    // a project block's own link to a page of this site (none today, all are other sites) keeps the blue face
    for (const k of szinek.sajatLink) expect(k.hatter).toBe(szinek.kezel)
  })

  test('each card shows its package\'s price (AAM) and stated time; the demo without a package has no price and links to its part of the offer page', async ({ page }) => {
    await open(page)
    const text = async (id: string) => ((await page.locator(`#bemutato-${id} .bk-adat`).innerText()) ?? '').replace(/\s+/g, ' ')
    const ft = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'
    const packages = [
      ['termekoldal-ellenorzo', 'webshop', TERMEKLEIRAS.belepo.ido],
      ['kezikonyv', 'gepkonyv', GEPKONYV.belepo.ido],
      ['lapszabaszat', 'lapszabaszat', LAPSZABASZAT.belepo.ido],
    ] as const
    for (const [id, csomag, ido] of packages) {
      const ar = BELEPOK[csomag].ar
      expect(ar && typeof ar === 'object' && 'osszeg' in ar).toBe(true)
      const t = await text(id)
      if (ar && 'osszeg' in ar) expect(t, id).toContain(`${ft(AMOUNTS[ar.osszeg])}${ar.utotag}`)
      expect(t, `${id}: the amount carries the AAM mark`).toContain('AAM')
      expect(ido, `${id}: the package states its time`).toBeTruthy()
      expect(t, id).toContain(ido!)
      await expect(page.locator(`#bemutato-${id} .kerdes`), `${id}: no open question left`).toHaveCount(0)
    }
    const adat = page.locator('#bemutato-adatgyujto .bk-adat')
    await expect(adat.locator('li')).toHaveCount(1)
    await expect(adat.locator('.kerdes')).toHaveCount(0)
    await expect(adat.getByRole('link', { name: 'Csomagok és árak' })).toHaveAttribute('href', '/megrendeles/#szolgaltatas-adatok')
    await expect(adat).not.toContainText(/\d\s?Ft/)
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
    // in the light and in the dark mode (the theme contract: every palette in both; the contrast of the tokens themselves is scripts/tokens-contrast.test.mjs)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await open(page, 390)
      const found = (await new AxeBuilder({ page }).include('#bemutatok').analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(found.map((v) => v.id), colorScheme).toEqual([])
    }
  })
})

import { expect, test, type Page } from '@playwright/test'
import { ALLOMAS_MUNKAK } from '../src/content/munkak'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// "B Rugó" (owner pick 2026-12-08): the glass on the world's cards and the springs of its transitions. What is tested is what the code decides, in computed styles and in the page's own records, never in
// pixels or in frame times (SwiftShader proves neither): the label is glass (a blur, a 20 px radius, a translucent fill) and goes solid where the visitor asks for contrast; the label that leaves is a
// copy that is inert, hidden from assistive technology, without ids, as tall as the label it copies (it sits in the label's own stop, not in <body>, where the inner rules do not reach it) and gone
// after its exit (and while it lives the markers are not built from its rows: they would double); the label that arrives runs the spring; the theme turns as a circle from the Téma key and leaves nothing behind; the open Téma menu is above the markers' tags. One world load per
// test, Chromium on SwiftShader, the world admitted through the CI hook.
test.describe.configure({ timeout: 600_000 })

const CIMKE = '.vf-cimke[data-cimke="be"]:not([data-szellem])'

/** What the page records about a label copy at the moment it appears, and about the label it copies (`valodi`: its opacity and its running transitions, read as the copy is put in). */
type Szellem = {
  inert: boolean
  rejtett: string | null
  idk: number
  dokk: boolean
  szulo: 'body' | 'megallo' | 'mas'
  magas: number
  osztaly: string
  futo: number
  megallo: string | null
  valodi: { atlatszo: number; atmenet: number } | null
}

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

async function megalloba(page: Page, id: keyof typeof MEGALLO_P): Promise<void> {
  await page.evaluate((i) => window.__vilagFooldal!.ugrik(i), id)
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P[id]),
      { timeout: 60_000 },
    )
    .toBe(true)
}

/** The label's paint, as computed. `alfa` is the fill's alpha (the computed colour is rgba() or color(srgb … / a)). */
const festes = (page: Page) =>
  page.locator(CIMKE).evaluate((e) => {
    const s = getComputedStyle(e)
    const m = /\/\s*([\d.]+)\s*\)|rgba\([^)]*,\s*([\d.]+)\)/.exec(s.backgroundColor)
    return { szuro: s.backdropFilter || '', sugar: s.borderTopLeftRadius, alfa: m ? Number(m[1] ?? m[2]) : 1 }
  })

test('the docked label is glass, and solid where the visitor asks for contrast', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  await expect(page.locator(CIMKE)).toHaveAttribute('data-cimke-dokk', '')
  const uveg = await festes(page)
  expect(uveg.szuro).toContain('blur(26px)')
  expect(uveg.sugar).toBe('20px')
  expect(uveg.szuro, 'the glass shifts the tone of what it blurs (uveg-kontraszt.test.mjs holds the contrast for it)').toMatch(/brightness\((0\.72|1\.06)\)/)
  expect(uveg.alfa, 'a translucent fill').toBeLessThan(0.8)
  expect(uveg.alfa, 'but one the text can stand on').toBeGreaterThan(0.5)
  const tag = await page.evaluate(() => {
    const t = document.querySelector('.vf-jelolo-cimke')
    return t ? getComputedStyle(t).backdropFilter : 'nincs'
  })
  if (tag !== 'nincs') expect(tag).toContain('blur(18px)')

  await page.emulateMedia({ reducedMotion: 'no-preference', contrast: 'more' })
  // A busy runner (the world renders in software, two workers) can hold the page's main thread for seconds: the same generous wait as the other polls of this file, not the 5 s default.
  await expect.poll(async () => (await festes(page)).szuro, { timeout: 30_000 }).toBe('none')
  expect((await festes(page)).alfa, 'the fill is the sheet itself').toBe(1)
})

test('the label that leaves is an inert copy that goes by itself; the one that arrives runs the spring', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  await page.evaluate(() => {
    const w = window as unknown as { __szellemek: Szellem[]; __erkezes: string[][]; __magas: number; __osztaly: string }
    w.__szellemek = []
    w.__erkezes = []
    // the docked label's class and height, read before the swap (the swap's own records come after the label has already changed); the jump may pass through a stop between, whose label leaves too
    const dokkolt = document.querySelector<HTMLElement>('.vf-cimke[data-cimke="be"]:not([data-szellem])')
    w.__magas = dokkolt?.getBoundingClientRect().height ?? 0
    w.__osztaly = dokkolt?.className ?? ''
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n instanceof HTMLElement && n.hasAttribute('data-szellem')) {
            w.__szellemek.push({
              inert: n.inert,
              rejtett: n.getAttribute('aria-hidden'),
              idk: n.querySelectorAll('[id]').length + (n.id ? 1 : 0),
              dokk: n.hasAttribute('data-cimke-dokk'),
              szulo: n.parentElement === document.body ? 'body' : n.closest('[data-vilag-megallo]') ? 'megallo' : 'mas',
              magas: n.getBoundingClientRect().height,
              osztaly: n.className,
              futo: n.getAnimations({ subtree: true }).filter((a) => a.effect instanceof KeyframeEffect && (a.effect.target !== n || a.effect.pseudoElement)).length,
              megallo: n.closest('[data-vilag-megallo]')?.getAttribute('data-vilag-megallo') ?? null,
              // the copy stands right after the label it copies; reading the label's style here starts its transition if it has one
              valodi:
                n.previousElementSibling instanceof HTMLElement
                  ? {
                      atlatszo: Number(getComputedStyle(n.previousElementSibling).opacity),
                      atmenet: n.previousElementSibling.getAnimations().filter((a) => a instanceof CSSTransition).length,
                    }
                  : null,
            })
          }
        }
        if (m.type === 'attributes' && m.attributeName === 'data-cimke' && m.target instanceof HTMLElement && m.target.getAttribute('data-cimke') === 'be' && !m.target.hasAttribute('data-szellem')) {
          w.__erkezes.push(m.target.getAnimations().map((a) => (a as CSSAnimation).animationName))
        }
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-cimke'] })
  })
  await megalloba(page, 'bizonyitek')
  await expect.poll(() => page.evaluate(() => (window as unknown as { __szellemek: unknown[] }).__szellemek.length), { timeout: 30_000 }).toBeGreaterThan(0)
  const adat = await page.evaluate(() => {
    const w = window as unknown as { __szellemek: Szellem[]; __erkezes: string[][]; __magas: number; __osztaly: string }
    return { szellemek: w.__szellemek, erkezes: w.__erkezes, magas: w.__magas, osztaly: w.__osztaly }
  })
  for (const sz of adat.szellemek) {
    expect(sz.inert, 'the copy takes no focus and no click').toBe(true)
    expect(sz.rejtett).toBe('true')
    expect(sz.idk, 'no id twice in the page').toBe(0)
    expect(sz.dokk, 'it is the docked label that left').toBe(true)
    expect(sz.szulo, "in the label's own stop: appended to <body> it sheds the rules written under the stop (the cards, the key, the small caps) and is 44 to 163 px lower").toBe('megallo')
    expect(sz.futo, "nothing of its parts' own arrival replays in the copy (the stamp of the new-badge is a ::after with a 0.45 s delay: the copy left before it, so the badge was missing)").toBe(0)
    if (sz.osztaly === adat.osztaly) expect(Math.abs(sz.magas - adat.magas), 'as tall as the label it copies').toBeLessThanOrEqual(2)
    // 2026-12-09 desktop review: the label itself, back at the top of its stop, kept its own 0.2 s fade and showed there, plain and undocked, while the copy left (on every stop change)
    expect(sz.valodi, 'the copy stands right after the label it copies').not.toBeNull()
    expect(sz.valodi!.atlatszo, 'the label that leaves drops out at once: only its copy is seen leaving').toBe(0)
    expect(sz.valodi!.atmenet, 'no fade of its own').toBe(0)
  }
  expect(adat.szellemek.some((sz) => sz.osztaly === adat.osztaly), 'the copy of the label that was docked at the start was seen and measured').toBe(true)
  expect(adat.erkezes.flat(), 'the arriving label rises on the spring').toContain('vf-uveg-be')
  await expect(page.locator('[data-szellem]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator(CIMKE)).toHaveCount(1)

  // back to the opening, which has no label: the last label leaves the same way (before, it had no copy and faded out at the bottom of the screen, over the opening's picture). From the stop next to it:
  // a long jump straight from Bizonyíték may or may not dock Bemutatók on the way (CI's runner passed it without docking), so which label leaves last would be timing
  await megalloba(page, 'bemutatok')
  await expect(page.locator(`[data-vilag-megallo="bemutatok"] ${CIMKE}`)).toHaveCount(1, { timeout: 30_000 })
  await expect(page.locator('[data-szellem]')).toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => {
    ;(window as unknown as { __szellemek: Szellem[] }).__szellemek = []
  })
  await megalloba(page, 'nyitas')
  await expect.poll(() => page.evaluate(() => (window as unknown as { __szellemek: Szellem[] }).__szellemek.map((sz) => sz.megallo)), { timeout: 30_000 }).toContain('bemutatok')
  for (const sz of await page.evaluate(() => (window as unknown as { __szellemek: Szellem[] }).__szellemek)) {
    expect(sz.valodi?.atlatszo, `the ${sz.megallo} label drops out at once`).toBe(0)
  }
  await expect(page.locator('[data-szellem]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator(CIMKE)).toHaveCount(0)
})

test('the theme turns as a circle from the Téma key and leaves nothing behind', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bemutatok')
  const elotte = await page.evaluate(() => document.documentElement.getAttribute('data-tema'))
  const uj = elotte === 'sotet' ? 'vilagos' : 'sotet'
  await page.evaluate(() => {
    const w = window as unknown as { __kor: { be: boolean; tr: string; tx: string } }
    w.__kor = { be: false, tr: '', tx: '' }
    new MutationObserver(() => {
      const r = document.documentElement
      if (r.hasAttribute('data-tema-atmenet') && !w.__kor.be) {
        const s = getComputedStyle(r)
        w.__kor = { be: true, tr: s.getPropertyValue('--tr'), tx: s.getPropertyValue('--tx') }
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema-atmenet'] })
  })
  await page.locator('.vsav-tema').click()
  await page.locator(`.vsav .tmenu .tmenu-o:has(input[value="${uj}"])`).click()
  await expect(page.locator('html')).toHaveAttribute('data-tema', uj, { timeout: 30_000 })
  await expect(page.locator('html')).not.toHaveAttribute('data-tema-atmenet', /.*/, { timeout: 30_000 })
  const kor = await page.evaluate(() => (window as unknown as { __kor: { be: boolean; tr: string; tx: string } }).__kor)
  expect(kor.be, 'the circle was started (a browser with view transitions)').toBe(true)
  expect(parseFloat(kor.tr), 'its radius reaches the farthest corner').toBeGreaterThan(600)
  expect(parseFloat(kor.tx)).toBeGreaterThan(0)
  const rest = await page.evaluate(() => ({ stil: document.documentElement.getAttribute('style') ?? '', fut: document.documentElement.hasAttribute('data-tema-atmenet') }))
  expect(rest.stil).not.toMatch(/--(tx|ty|tr)/)
  expect(rest.fut).toBe(false)
})

test('the open Téma menu is above the markers\' tags (the click lands in the menu), and only while it is open', async ({ page }) => {
  await vilagNyit(page)
  await megalloba(page, 'bizonyitek')
  const z = (sel: string) => page.evaluate((s) => Number(getComputedStyle(document.querySelector(s)!).zIndex), sel)
  const vaszon = '.vilag[data-hatter]'
  const cimkek = '.vf-jelolok'
  expect(await z('.page'), 'closed: the page and the tags\' layer share a level (the layer comes later and paints over)').toBe(await z(cimkek))
  await page.locator('.vsav-tema').click()
  await expect(page.locator('.vsav .tmenu:not([hidden])')).toBeVisible()
  // A tag of our own, in the tags' layer, in the middle of the menu (where the real tags overlap it depends on the stop and the screen): a menu that is under the layer would lose the hit to it.
  const talalat = await page.evaluate(() => {
    const menu = document.querySelector('.vsav .tmenu:not([hidden])') as HTMLElement
    const mb = menu.getBoundingClientRect()
    const t = document.createElement('span')
    t.className = 'vf-jelolo-cimke'
    t.textContent = 'x'
    t.style.cssText = `position:fixed;left:${mb.left + mb.width / 2 - 12}px;top:${mb.top + mb.height / 2 - 12}px;width:24px;height:24px;pointer-events:auto`
    document.querySelector('.vf-jelolok')!.append(t)
    const hit = document.elementFromPoint(mb.left + mb.width / 2, mb.top + mb.height / 2)
    t.remove()
    return hit !== null && menu.contains(hit)
  })
  expect(talalat, 'a click inside the open menu lands in the menu, not in a tag above it').toBe(true)
  expect(await z('.page'), 'open: the bar (and its menu) is a level above the tags').toBeGreaterThan(await z(cimkek))
  expect(await z(cimkek), 'the tags stay above the canvas: a z-index 0 on their layer would hide them behind it (the canvas comes later)').toBeGreaterThan(await z(vaszon))
  await page.keyboard.press('Escape')
  await expect(page.locator('.vsav .tmenu')).toBeHidden()
  expect(await z('.page'), 'closed again: back to the shared level').toBe(await z(cimkek))
})

test('a label copy that is still leaving does not double the markers when the visitor comes back to its stop (Menetrend and Bizonyíték)', async ({ page }) => {
  // The copy lives 170 ms (600 ms at most), too short to come back to a stop in a software-rendered world whose frames take 200 ms, so a timing test could pass by luck. Here the copy is kept alive by a
  // `remove()` that leaves a copy alone while `__szellemTart` is set: the real path otherwise (the real leaving, the real copy, the real jump back). It holds the same rows as the label it copies.
  await page.addInitScript(() => {
    const w = window as unknown as { __szellemTart: boolean }
    w.__szellemTart = true
    const eredeti = Element.prototype.remove
    Element.prototype.remove = function (this: Element): void {
      if (w.__szellemTart && this.hasAttribute('data-szellem')) return
      eredeti.call(this)
    }
  })
  await vilagNyit(page)
  const MEGALLOK = [
    ['bizalom', '.vf-folyamat li[data-munka]'],
    ['bizonyitek', '.vf-bizonyitekok li[data-munka]'],
  ] as const
  for (const [id, sorok] of MEGALLOK) {
    await megalloba(page, id)
    const sajatSorok = () =>
      page.evaluate(([i, s]) => [...document.querySelectorAll(`[data-vilag-megallo="${i}"] ${s}`)].filter((e) => !e.closest('[data-szellem]')).length, [id, sorok] as const)
    const masolatSorok = () => page.evaluate(([i, s]) => document.querySelectorAll(`[data-vilag-megallo="${i}"] [data-szellem] ${s}`).length, [id, sorok] as const)
    const sorok0 = await sajatSorok()
    expect(sorok0, `${id}: the stop has its rows`).toBeGreaterThan(0)
    // the works station's walk shows every work: a work that no row lists has a marker of its own (owner 2026-12-10), so Bizonyíték has one marker per work of the walk
    const vart = id === 'bizonyitek' ? ALLOMAS_MUNKAK.length : sorok0
    expect(vart).toBeGreaterThanOrEqual(sorok0)
    await expect(page.locator('.vf-jelolo'), `${id}: one marker for each work at first`).toHaveCount(vart, { timeout: 30_000 })
    expect(await masolatSorok(), `${id}: no copy yet`).toBe(0)

    // leave to a stop without markers: the markers go, and a copy of this stop's label stays behind in the stop, with the rows in it
    await megalloba(page, 'bemutatok')
    await expect.poll(masolatSorok, { timeout: 30_000, message: `${id}: the leaving label's copy is in its stop and holds the rows` }).toBeGreaterThanOrEqual(sorok0)
    await expect(page.locator('.vf-jelolo')).toHaveCount(0, { timeout: 30_000 })

    // come back while the copy is still there: the markers are built from the label's rows, not from the copy's
    await megalloba(page, id)
    await expect(page.locator('.vf-jelolo').first(), `${id}: the markers are built again`).toBeAttached({ timeout: 30_000 })
    expect(await masolatSorok(), `${id}: the copy is still there when the markers are built (else this proves nothing)`).toBeGreaterThanOrEqual(sorok0)
    const adat = await page.evaluate(() => ({
      db: document.querySelectorAll('.vf-jelolo').length,
      idk: [...document.querySelectorAll<HTMLElement>('.vf-jelolo')].map((e) => e.dataset.munka ?? ''),
      szamok: [...document.querySelectorAll<HTMLElement>('.vf-jelolo-gyuru[data-szam]')].map((e) => e.dataset.szam),
    }))
    expect(adat.db, `${id}: one marker for each work, not one more for each row of the copy`).toBe(vart)
    expect(new Set(adat.idk).size, `${id}: no marker twice`).toBe(adat.idk.length)
    if (id === 'bizalom') expect(adat.szamok, 'the rings of the steps are numbered 1 to 5').toEqual(['1', '2', '3', '4', '5'])

    // let the held copies go before the next stop
    await page.evaluate(() => {
      ;(window as unknown as { __szellemTart: boolean }).__szellemTart = false
      document.querySelectorAll('[data-szellem]').forEach((e) => e.remove())
      ;(window as unknown as { __szellemTart: boolean }).__szellemTart = true
    })
    await expect(page.locator('[data-szellem]')).toHaveCount(0)
  }
})

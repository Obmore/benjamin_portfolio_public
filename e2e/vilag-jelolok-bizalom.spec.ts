import { expect, test, type Page } from '@playwright/test'
import { MEGALLO_P } from '../src/site/vilag-fooldal/utvonal'

// Concept B "Jelölők a világban" (owner pick 2026-12-07), third step, reworked on 2026-12-09 (owner pick "B · Menetrend kijárattal"): the Menetrend stop (it was Bizalom). The five steps stand on the five nodes of the
// world's line as numbered markers (the step's time and name; a step has no link, so its marker only points), and after the last node the line forks: the way on ("Folytatjuk") and the way out ("Nem folytatja", with the
// approved sentence of the last step under it) are two more markers. Every tag stays lit: the steps and the exit are not drawn in the label, which is the short docked column with only the two lists ("Kinek való", "Kinek nem")
// as an accordion. Pointing at a marker points at its step in the page and lets the world dim the other nodes. One world load, the geometry read at two sizes (1280 x 720 is the tightest), as in e2e/vilag-jelolok.spec.ts.
// Chromium on SwiftShader, the world admitted through the CI hook. Geometry is tested with numbers, never with pixels.
test.describe.configure({ timeout: 600_000 })

type Doboz = { x0: number; y0: number; x1: number; y1: number }

/** The two headings of the Menetrend label (who it is for, who it is not for) and the steps' block, which the docked column leaves in the page but does not draw. */
const GOMB = '[data-vilag-megallo="bizalom"] .vf-szakasz-gomb'
const FOLYAMAT = '[data-vilag-megallo="bizalom"] .vf-folyamat'
/** The ids of the world's parts: the five nodes, the way on and the way out. */
const RESZEK = ['lepes-0', 'lepes-1', 'lepes-2', 'lepes-3', 'lepes-4', 'kijarat-0', 'kijarat-1']

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

/** The nodes' boxes the world hands the page, read until two reads 300 ms apart agree (the camera eases, SwiftShader frames are slow). */
async function reszek(page: Page): Promise<{ i: number; id: string; doboz: Doboz; horgony: { x: number; y: number } | null; fokusz: boolean }[]> {
  let elozo = ''
  let ertek = ''
  await expect
    .poll(
      async () => {
        const r = await page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().targyak.find((t) => t.id === 'bizalom')?.reszek ?? [])
        ertek = JSON.stringify(r)
        const egyezik = ertek === elozo && r.length > 0
        elozo = ertek
        return egyezik
      },
      { timeout: 90_000, intervals: [300] },
    )
    .toBe(true)
  return JSON.parse(ertek)
}

/** Jumps to the Bizalom stop (or, `ugras` false, only checks that the visitor is still there) and waits until the route is at the stop. */
async function bizalomhoz(page: Page, ugras = true): Promise<void> {
  if (ugras) await page.evaluate(() => window.__vilagFooldal!.ugrik('bizalom'))
  await expect
    .poll(
      () =>
        page.evaluate((cel) => {
          const f = window.__vilagFooldal
          const p = f?.vilag()?.allapot().p ?? null
          return f?.aktualis() === 'bizalom' && p !== null && Math.abs(p - cel) <= 0.01
        }, MEGALLO_P.bizalom),
      { timeout: 60_000 },
    )
    .toBe(true)
}

const gyuruKozep = (page: Page, id: string) =>
  page.locator(`.vf-jelolo[data-munka="${id}"] .vf-jelolo-gyuru`).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })

const emelt = (page: Page) => page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().munkak.emel)

/** The first five eased weights (one per node): the pointed one is full, the others fall back; or, none pointed, all full. */
const sulyok = (page: Page, i: number | null) =>
  page.evaluate((k) => {
    const s = window.__vilagFooldal!.vilag()!.allapot().munkak.suly.slice(0, 5)
    return s.length === 5 && s.every((v, n) => (k === null ? v > 0.99 : n === k ? v > 0.99 : v < 0.45))
  }, i)

test('Menetrend markers: the five numbered steps and the exit on the world\'s line at every size, every tag lit and apart, pointing links marker, step and world, the accordion has only the two lists', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  // the layer is not there before the stop
  await expect(page.locator('.vf-jelolok')).toBeHidden()
  await bizalomhoz(page)

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await bizalomhoz(page, false)
    const r = await reszek(page)
    expect(r.map((x) => x.id)).toEqual(RESZEK)
    expect(r.filter((x) => x.fokusz).map((x) => x.i)).toEqual([0])
    const keret = await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().keret)

    // the label: a short column docked at the top left under the control bar, a fluid width, no scroll inside it, the first list open and the second shut; the steps' block is not drawn (a 1 px clipped box)
    const dokk = await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => ({ x: e.getBoundingClientRect().x, y: e.getBoundingClientRect().y, w: e.getBoundingClientRect().width, right: e.getBoundingClientRect().right, bottom: e.getBoundingClientRect().bottom, gorget: e.scrollHeight - e.clientHeight }))
    expect(Math.abs(dokk.x - 16)).toBeLessThanOrEqual(1)
    expect(dokk.y).toBeGreaterThanOrEqual(56)
    expect(dokk.bottom).toBeLessThanOrEqual(h - 15)
    expect(dokk.w / w).toBeGreaterThan(0.18)
    expect(dokk.w / w).toBeLessThan(0.3)
    expect(dokk.gorget, 'no scroll inside the label').toBeLessThanOrEqual(1)
    expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['true', 'false'])
    const folyamat = await page.locator(FOLYAMAT).evaluate((e) => ({ w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, d: getComputedStyle(e).display, li: e.querySelectorAll('li').length }))
    expect(folyamat.d).toBe('block')
    expect(Math.max(folyamat.w, folyamat.h), 'the steps are in the page for the screen reader, not drawn in the column').toBeLessThanOrEqual(1)
    expect(folyamat.li).toBe(7)

    // seven markers (five steps, the exit's two), all in the picture, none a link; the steps left to right in order, each ring on its part's anchor
    await expect(page.locator('.vf-jelolo')).toHaveCount(7)
    expect(await page.locator('.vf-jelolo[hidden]').count()).toBe(0)
    expect(await page.locator('.vf-jelolo[data-pontos]').count(), 'a step has no link: every marker only points').toBe(7)
    const xs: number[] = []
    for (const x of r) {
      const k = await gyuruKozep(page, x.id)
      xs.push(k.x)
      expect(Math.abs(k.x - x.horgony!.x)).toBeLessThan(3)
      expect(Math.abs(k.y - x.horgony!.y)).toBeLessThan(3)
      expect(k.x).toBeGreaterThanOrEqual((keret?.x0 ?? 0) - 1)
      expect(k.x).toBeLessThanOrEqual((keret?.x1 ?? w) + 1)
    }
    expect([...xs].sort((a, b) => a - b), 'the steps, then the way on, then the way out').toEqual(xs.slice(0, 6).sort((a, b) => a - b).concat(xs[6]!).sort((a, b) => a - b))
    expect(xs.slice(0, 6)).toEqual([...xs.slice(0, 6)].sort((a, b) => a - b))

    // the rings: the steps carry their number, the way on an arrow and the way out a square (drawn by the style from the ring's own attributes), a lit ring is the pen's colour
    const ringek = await page.locator('.vf-jelolo').evaluateAll((els) =>
      els.map((e) => {
        const g = e.querySelector('.vf-jelolo-gyuru') as HTMLElement
        const b = getComputedStyle(g, '::before')
        return { vege: e.getAttribute('data-vege'), szam: g.getAttribute('data-szam'), tartalom: b.content, hatter: getComputedStyle(g).backgroundColor, szin: b.color, keret: getComputedStyle(g).borderTopStyle, nyitott: e.hasAttribute('data-nyitott') }
      }),
    )
    expect(ringek.slice(0, 5).map((x) => x.szam)).toEqual(['1', '2', '3', '4', '5'])
    expect(ringek.slice(0, 5).map((x) => x.tartalom)).toEqual(['"1"', '"2"', '"3"', '"4"', '"5"'])
    expect(ringek.slice(5).map((x) => [x.vege, x.szam, x.tartalom, x.keret])).toEqual([
      ['tovabb', null, '"→"', 'solid'],
      ['megall', null, '"■"', 'dashed'],
    ])
    expect(ringek.every((x) => x.nyitott), 'every tag is lit (the steps and the exit are not in the label, so the markers are where they are read)').toBe(true)
    expect(new Set(ringek.map((x) => x.hatter)).size, 'the lit rings are all the pen\'s colour').toBe(1)
    expect(ringek.every((x) => x.szin !== x.hatter)).toBe(true)

    // every tag is lit and whole: in the viewport, clear of the label, of the other tags and of every ring; the steps alternate above and below their line, the way out stands below
    const tagok = await page.locator('.vf-jelolo').evaluateAll((els) =>
      els.map((e) => {
        const c = e.querySelector('.vf-jelolo-cimke') as HTMLElement
        const g = e.querySelector('.vf-jelolo-gyuru') as HTMLElement
        const t = c.getBoundingClientRect()
        const rr = g.getBoundingClientRect()
        return { id: e.getAttribute('data-munka')!, oldal: e.getAttribute('data-oldal')!, opacity: getComputedStyle(c).opacity, x0: t.x, y0: t.y, x1: t.right, y1: t.bottom, g: { x0: rr.x, y0: rr.y, x1: rr.right, y1: rr.bottom } }
      }),
    )
    for (const t of tagok) {
      expect(t.opacity, `${t.id}'s tag is lit`).toBe('1')
      expect(t.x0).toBeGreaterThanOrEqual(0)
      expect(t.x1).toBeLessThanOrEqual(w)
      expect(t.y0).toBeGreaterThanOrEqual(0)
      expect(t.y1).toBeLessThanOrEqual(h)
      expect(t.x1 <= dokk.x || t.x0 >= dokk.right || t.y1 <= dokk.y || t.y0 >= dokk.bottom, `${t.id}'s tag is clear of the label`).toBe(true)
    }
    for (let a = 0; a < tagok.length; a++) {
      for (let b = 0; b < tagok.length; b++) {
        const p = tagok[a]!
        const q = tagok[b]!
        if (a < b) expect(p.x1 <= q.x0 || q.x1 <= p.x0 || p.y1 <= q.y0 || q.y1 <= p.y0, `${p.id}'s tag and ${q.id}'s do not overlap`).toBe(true)
        if (a !== b) expect(p.x1 <= q.g.x0 || q.g.x1 <= p.x0 || p.y1 <= q.g.y0 || q.g.y1 <= p.y0, `${p.id}'s tag is clear of ${q.id}'s ring`).toBe(true)
      }
    }
    expect(tagok.slice(0, 5).map((t) => t.oldal[1]), 'the steps\' tags stand above and below their line in turn').toEqual(['f', 'l', 'f', 'l', 'f'])
    expect(tagok[6]!.oldal[1], 'the way out\'s tag stands below').toBe('l')
    // the way out's tag carries the approved sentence under its name
    expect(await page.locator('.vf-jelolo[data-vege="megall"] .vf-jelolo-jegyzet').textContent()).toContain('8 munkanapon belül írásban jelzi, hogy nem folytatja')
    // the type grows with the screen
    const betu = await page.locator('.vf-jelolok').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(betu).toBeGreaterThanOrEqual(13)
    if (w >= 1920) expect(betu).toBeGreaterThan(14.5)
  }

  // pointing at the fourth node's marker (the page is at 1920 x 1080 and settled): its step lights, the world dims the other nodes (and the exit's parts)
  const kozep = await gyuruKozep(page, 'lepes-3')
  await page.mouse.move(kozep.x, kozep.y)
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('data-emelt', '')
  await expect(page.locator('.vf-lepesek li[data-munka="lepes-3"]')).toHaveAttribute('data-emel', '')
  await expect(page.locator('.vf-jelolo[data-munka="lepes-3"]')).toHaveAttribute('data-emel', '')
  expect(await emelt(page)).toEqual([3])
  await expect.poll(() => sulyok(page, 3), { timeout: 30_000 }).toBe(true)
  // moving away ends it; the world's light comes back
  await page.mouse.move(1500, 150)
  await expect(page.locator('.vf-jelolok')).not.toHaveAttribute('data-emelt', '')
  await expect.poll(() => emelt(page)).toBeNull()
  await expect.poll(() => sulyok(page, null), { timeout: 30_000 }).toBe(true)

  // pointing at the way out's marker lights its row and dims the nodes; the steps' rows are not drawn, so a step is pointed at by the pointer event reaching its row (what a marker or a screen reader's virtual cursor sends)
  const ki = await gyuruKozep(page, 'kijarat-1')
  await page.mouse.move(ki.x, ki.y)
  await expect(page.locator('.vf-kijarat li[data-munka="kijarat-1"]')).toHaveAttribute('data-emel', '')
  await expect.poll(() => emelt(page)).toEqual([6])
  await page.mouse.move(1500, 150)
  await expect.poll(() => emelt(page)).toBeNull()
  await page.locator('.vf-lepesek li[data-munka="lepes-1"]').dispatchEvent('pointerover')
  await expect(page.locator('.vf-jelolo[data-munka="lepes-1"]')).toHaveAttribute('data-emel', '')
  await expect.poll(() => emelt(page)).toEqual([1])
  await expect.poll(() => sulyok(page, 1), { timeout: 30_000 }).toBe(true)
  // the pointer was not over anything of the stop, so it has to enter something else for the pointing to end (the label's heading)
  await page.locator('#h-vilag-bizalom').hover()
  await expect.poll(() => emelt(page)).toBeNull()
  await page.mouse.move(1500, 150)

  // the accordion: one list open at a time; opening the second shuts the first, the seven markers and their tags stay as they were (the steps are not in the accordion)
  await page.locator(GOMB).nth(1).click()
  await expect(page.locator(GOMB).nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator(GOMB).nth(0)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[data-vilag-megallo="bizalom"] .vf-bizalom-listak > div').nth(1).locator('li').first()).toBeVisible()
  await expect(page.locator('[data-vilag-megallo="bizalom"] .vf-bizalom-listak > div').nth(0).locator('li').first()).toBeHidden()
  expect(await page.locator('.vf-jelolo[hidden]').count()).toBe(0)
  expect(await page.locator('.vf-jelolo[data-nyitott]').count()).toBe(7)
  expect(await page.locator('.vf-cimke[data-cimke="be"]:not([data-szellem])').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1)
  // a click on the open list shuts both, a click on the first opens it again
  await page.locator(GOMB).nth(1).click()
  expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['false', 'false'])
  await page.locator(GOMB).nth(0).click()
  expect(await page.locator(GOMB).evaluateAll((els) => els.map((e) => e.getAttribute('aria-expanded')))).toEqual(['true', 'false'])
  await page.mouse.move(1500, 150)

  // the markers are out of the Tab order and hidden from assistive technology; the steps themselves are a plain ordered list and the exit a plain list
  await expect(page.locator('.vf-jelolok')).toHaveAttribute('aria-hidden', 'true')
  const tabindexek = await page.locator('.vf-jelolo').evaluateAll((els) => els.map((e) => e.getAttribute('tabindex')))
  expect(tabindexek).toEqual(['-1', '-1', '-1', '-1', '-1', '-1', '-1'])
  expect(await page.locator('.vf-lepesek > li').count()).toBe(5)
  expect(await page.locator('.vf-kijarat > li').count()).toBe(2)

  // away from the stop the markers are gone (the next stop with markers builds its own)
  await page.evaluate(() => window.__vilagFooldal!.ugrik('bizonyitek'))
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.aktualis() ?? null), { timeout: 60_000 }).toBe('bizonyitek')
  await expect(page.locator('.vf-jelolo[data-munka^="lepes-"], .vf-jelolo[data-munka^="kijarat-"]')).toHaveCount(0)
  await expect.poll(() => emelt(page)).toBeNull()

  // last, as it ends the world: the "Sima nézet" key at a stop lands on that stop's own section of the plain page, not on the works section (the 2026-12-07 review, V-02)
  await page.locator('button[data-vilag-sima]').click()
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect
    .poll(() => page.evaluate(() => Math.round(document.getElementById('vilag-bizonyitek')!.getBoundingClientRect().top)), { message: 'the plain Bizonyíték section is at the top', timeout: 30_000 })
    .toBeLessThanOrEqual(120)
  expect(await page.evaluate(() => document.getElementById('vilag-bizonyitek')!.getBoundingClientRect().top)).toBeGreaterThanOrEqual(-2)
})

test('Menetrend arrival from Kapcsolat at 1920 x 1080: the tags turn to the other side of their stems at most once, and that turn glides; at rest they keep their sides', async ({ page }) => {
  // 2026-12-09, "Menetrend is kicsit flashelnek a kártyák": coming up from Kapcsolat the steps' tags stood right of their stems, and in the last moments before the camera stopped all six turned left at once
  // in one frame (the mirrored layout, chosen afresh in every frame). Now the layout, once mirrored, stays, and the one turn slides in 120 ms. Every drawn frame is read after the page placed the tags.
  await page.setViewportSize({ width: 1920, height: 1080 })
  await vilagNyit(page)
  await page.evaluate(() => window.__vilagFooldal!.ugrik('kapcsolat'))
  // at Kapcsolat, the camera at rest (two reads 300 ms apart agree), the Menetrend tags gone
  let pElozo = -1
  await expect
    .poll(
      async () => {
        const p = await page.evaluate(() => (window.__vilagFooldal?.aktualis() === 'kapcsolat' ? (window.__vilagFooldal.vilag()?.allapot().p ?? -1) : -1))
        const all = p > MEGALLO_P.bizalom + 0.1 && Math.abs(p - pElozo) < 1e-4
        pElozo = p
        return all
      },
      { timeout: 90_000, intervals: [300] },
    )
    .toBe(true)
  await page.evaluate(() => {
    const w = window as unknown as { __kockak: { id: string; o: string; csuszik: boolean }[][]; __fut: boolean }
    w.__kockak = []
    w.__fut = true
    const kocka = (): void => {
      setTimeout(() => {
        w.__kockak.push(
          [...document.querySelectorAll<HTMLElement>('.vf-jelolok:not([hidden]) .vf-jelolo:not([hidden])')]
            .filter((j) => getComputedStyle(j.querySelector('.vf-jelolo-cimke')!).opacity === '1')
            .map((j) => ({
              id: j.dataset.munka ?? '',
              o: j.dataset.oldal ?? '',
              csuszik: j.querySelector('.vf-jelolo-cimke')!.getAnimations().some((a) => a.id === 'vf-oldalvaltas'),
            })),
        )
        if (w.__fut) requestAnimationFrame(kocka)
      }, 0)
    }
    requestAnimationFrame(kocka)
  })
  await bizalomhoz(page)
  await reszek(page)
  await page.waitForTimeout(1500)
  const kockak = await page.evaluate(() => {
    const w = window as unknown as { __kockak: { id: string; o: string; csuszik: boolean }[][]; __fut: boolean }
    w.__fut = false
    return w.__kockak
  })
  const lathato = kockak.filter((k) => k.length > 0)
  expect(lathato.length, 'the tags were seen in several frames').toBeGreaterThan(3)
  for (const id of RESZEK) {
    let elozo: string | null = null
    let fordulat = 0
    for (const k of kockak) {
      const j = k.find((x) => x.id === id)
      if (!j) {
        elozo = null
        continue
      }
      if (elozo !== null && j.o !== elozo) {
        fordulat++
        // a step's tag turning sides is the layout turning; the exit's tags take their own side and are not mirrored
        if (id.startsWith('lepes')) expect(j.csuszik, `${id}: the turn ${elozo} → ${j.o} glides`).toBe(true)
      }
      elozo = j.o
    }
    expect(fordulat, `${id}: turns at most once`).toBeLessThanOrEqual(1)
  }
  // at rest nothing turns any more
  const vege = lathato.slice(-4)
  for (const id of RESZEK) expect(new Set(vege.map((k) => k.find((x) => x.id === id)?.o ?? '-')).size, `${id} keeps its side at rest`).toBe(1)
})

test('Menetrend on the plain page (reduced motion, no world) at three widths: the steps are numbered down a thin line, the exit shows its two ways, the approved sentence is read once, and nothing runs sideways', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const w of [1280, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 })
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveClass(/(^|\s)vilag-fooldal(\s|$)/)
    const sec = page.locator('#vilag-bizalom')
    await sec.scrollIntoViewIfNeeded()
    const r = await sec.evaluate((k) => {
      const lepesek = [...k.querySelectorAll('.vf-lepesek > li')].map((li) => {
        const b = getComputedStyle(li, '::before')
        return { tartalom: b.content, w: parseFloat(b.width), h: parseFloat(b.height), hatter: b.backgroundColor }
      })
      const kijarat = [...k.querySelectorAll('.vf-kijarat > li')].map((li) => ({ stilus: getComputedStyle(li).borderTopStyle, jegyzet: getComputedStyle(li.querySelector('.vf-jegyzet') ?? li).display, szelesseg: li.getBoundingClientRect().width }))
      const mondat = k.querySelector('.vf-jegyzet')!.textContent!
      const sorrend = ['.vf-lepesek', '.vf-kijarat', '.vf-bizalom-listak'].map((q) => k.querySelector(q)!.getBoundingClientRect().top)
      return { lepesek, kijarat, latszik: (k as HTMLElement).innerText.split(mondat).length - 1, sorrend, tulcsordul: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    })
    expect(r.lepesek.map((x) => x.tartalom), `${w}: five steps, each numbered by the list's counter (a counter is not resolved in a computed style)`).toEqual(Array(5).fill('counter(vf-lepes)'))
    expect(r.lepesek.every((x) => x.w === 24 && x.h === 24), `${w}: round 1.5 rem circles`).toBe(true)
    expect(r.lepesek[0]!.hatter, `${w}: the first is filled with the pen`).not.toBe(r.lepesek[1]!.hatter)
    expect(new Set(r.lepesek.slice(1).map((x) => x.hatter)).size).toBe(1)
    expect(r.kijarat.map((x) => x.stilus)).toEqual(['solid', 'dashed'])
    expect(r.kijarat.every((x) => x.szelesseg > 100), `${w}: the exit's two ways are wide enough to read`).toBe(true)
    expect(r.kijarat[1]!.jegyzet).toBe('none')
    expect(r.latszik, `${w}: the approved sentence is read once`).toBe(1)
    expect(r.sorrend, `${w}: the steps, the exit, then the two lists`).toEqual([...r.sorrend].sort((a, b) => a - b))
    expect(r.tulcsordul, `${w}: no sideways scroll`).toBeLessThanOrEqual(0)
  }
})

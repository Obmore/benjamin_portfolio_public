import { expect, test, type Page } from '@playwright/test'
import { munkaSetan } from '../src/site/vilag-fooldal/utvonal'

// Overlaps in the world mode (owner reports 2026-12-08: "the hero headline stays under the top bar and the docked Bemutatók column", "the Munkák markers' tags lie on each other"). Two guards, found by an overlap
// sweep of the whole page (text boxes against text boxes, and against the bar's keys, the docked label and the markers' tags):
//   1. the opening's words (kicker, headline, subline, buttons) fade out as the visitor scrolls on, so they are gone before they reach the control bar and before the next stop's label is pinned in the same corner;
//      while they show, no part of them is under the bar's name or keys or under the label;
//   2. the Bizonyíték markers' tags never lie on each other, on another marker's ring, or under the label: where no side of the ring is free a tag moves out along its stem (--vf-tavolsag).
// One world load; the geometry is read with numbers at the sizes that broke (1280 x 720 and 1920 x 1080), never with pixels. Chromium on SwiftShader, the world admitted through the CI hook.
test.describe.configure({ timeout: 600_000 })

async function vilagNyit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__vilagProba = { szoftveres: true }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/(^|\s)vilag-fooldal(\s|$)/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => window.__vilagFooldal?.vilag()?.allapot().fazis ?? null), { timeout: 120_000 }).toBe('nyitva')
}

interface Dob {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** What of the opening is on screen at the scroll offset the page is at: its words' line boxes and how much of them shows, the bar's keys, the label's box. */
const nyitasEsSav = (page: Page) =>
  page.evaluate(() => {
    const dob = (r: DOMRect): Dob => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom })
    const sorok: Dob[] = []
    const be = document.querySelector<HTMLElement>('#nyitas > .in')!
    const walker = document.createTreeWalker(be, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.nodeValue?.trim()) continue
      const rg = document.createRange()
      rg.selectNodeContents(n)
      for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) sorok.push(dob(r))
    }
    const sav = [...document.querySelectorAll<HTMLElement>('.vsav-marka, .vsav-sima, .vsav-kulcs, .vsav-menu nav a')].map((e) => dob(e.getBoundingClientRect()))
    const label = document.querySelector<HTMLElement>('.vf-cimke[data-cimke="be"]:not([data-szellem])')
    return {
      lathato: parseFloat(getComputedStyle(be).opacity),
      sorok,
      sav,
      savAlja: document.querySelector('.vsav-sor')!.getBoundingClientRect().bottom,
      label: label ? dob(label.getBoundingClientRect()) : null,
      megallo: window.__vilagFooldal!.aktualis(),
    }
  })

const metszi = (a: Dob, b: Dob): boolean => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1

test('opening words: whole at the top, gone before the bar and before the Bemutatók label, never under either; back whole on the way up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect.poll(() => nyitasEsSav(page).then((a) => a.lathato), { message: `whole at the top (${w} x ${h})` }).toBe(1)

    let utolsoLatszo = 0
    let elsoSemmi = Infinity
    for (let y = 0; y <= Math.round(1.1 * h); y += Math.round(0.07 * h)) {
      await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y)
      // the controller follows the scroll on the next frame: wait until the opening's opacity has caught up with the offset (no two reads 120 ms apart differ)
      let elozo = -1
      let a = await nyitasEsSav(page)
      for (let i = 0; i < 60 && a.lathato !== elozo; i++) {
        elozo = a.lathato
        await page.waitForTimeout(120)
        a = await nyitasEsSav(page)
      }
      const latszik = a.lathato > 0.05
      if (latszik) utolsoLatszo = y
      else elsoSemmi = Math.min(elsoSemmi, y)
      if (latszik) {
        for (const s of a.sorok) {
          expect(s.y0, `${w} x ${h}, y ${y}: the words are not in the bar's row (opacity ${a.lathato})`).toBeGreaterThanOrEqual(a.savAlja - 1)
          for (const k of a.sav) expect(metszi(s, k), `${w} x ${h}, y ${y}: the words do not touch the bar's keys (opacity ${a.lathato})`).toBe(false)
          if (a.label) expect(metszi(s, a.label), `${w} x ${h}, y ${y}: the words are not under the label (opacity ${a.lathato})`).toBe(false)
        }
      }
      // a stop other than the opening is current: the words are gone
      if (a.megallo !== 'nyitas') expect(a.lathato, `${w} x ${h}, y ${y}: at the stop ${a.megallo} the opening's words are gone`).toBeLessThanOrEqual(0.05)
    }
    expect(utolsoLatszo, `${w} x ${h}: the words show on the first screen and are gone before the stop changes`).toBeLessThan(elsoSemmi)
    expect(elsoSemmi, `${w} x ${h}: the words are gone well before the end of the first screen`).toBeLessThanOrEqual(h * 0.6)

    // and the Bemutatók label is pinned once the words are gone, without any of them under it
    await expect.poll(() => nyitasEsSav(page).then((a) => a.megallo), { timeout: 60_000 }).toBe('bemutatok')
    const pinned = await nyitasEsSav(page)
    expect(pinned.label, 'the Bemutatók label is pinned').not.toBeNull()
    expect(pinned.lathato).toBeLessThanOrEqual(0.05)

    // the column's closing sentence has even lines (the "Csomagok és árak" link is a 44 px inline box: it used to stretch the line it stood on and leave a gap in the middle of the paragraph);
    // the link has its own row under the last line and keeps its touch height
    const zaro = await page.evaluate(() => {
      const bek = [...document.querySelectorAll<HTMLElement>('.vf-cimke[data-cimke="be"]:not([data-szellem]) .vf-jegyzet')].find((e) => e.querySelector(':scope > .tlnk'))
      if (!bek) return null
      const felsok: number[] = []
      let utolsoAlja = 0
      for (const n of bek.childNodes) {
        if (n.nodeType !== Node.TEXT_NODE || !n.nodeValue?.trim()) continue
        const rg = document.createRange()
        rg.selectNodeContents(n)
        for (const r of rg.getClientRects()) {
          if (r.width < 2) continue
          felsok.push(Math.round(r.top * 10) / 10)
          utolsoAlja = Math.max(utolsoAlja, r.bottom)
        }
      }
      const egyedi = [...new Set(felsok)].sort((a, b) => a - b)
      const l = bek.querySelector(':scope > .tlnk')!.getBoundingClientRect()
      return { lepesek: egyedi.slice(1).map((v, i) => v - egyedi[i]!), utolsoAlja, linkTeteje: l.top, linkMagas: l.height }
    })
    expect(zaro, `${w} x ${h}: the closing sentence is in the label`).not.toBeNull()
    expect(zaro!.lepesek.length, `${w} x ${h}: the sentence has more than one line`).toBeGreaterThanOrEqual(1)
    expect(Math.max(...zaro!.lepesek) - Math.min(...zaro!.lepesek), `${w} x ${h}: the sentence's lines are evenly spaced (${zaro!.lepesek.join(', ')})`).toBeLessThanOrEqual(1.5)
    expect(zaro!.linkTeteje, `${w} x ${h}: the link stands under the last line`).toBeGreaterThanOrEqual(zaro!.utolsoAlja - 1)
    expect(zaro!.linkMagas, `${w} x ${h}: the link keeps its touch height`).toBeGreaterThanOrEqual(40)

    // back to the top: the words are whole again
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect.poll(() => nyitasEsSav(page).then((a) => a.lathato), { message: `back whole at the top (${w} x ${h})`, timeout: 30_000 }).toBe(1)
  }
})

/** The markers on screen: the lit tags with their boxes, every ring, and the overlaps between them (a tag on a tag, a tag on a ring that is not its own, a tag under the label). */
const jeloloAllapot = (page: Page) =>
  page.evaluate(() => {
    const dob = (e: Element) => {
      const r = e.getBoundingClientRect()
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }
    }
    const metsz = (a: ReturnType<typeof dob>, b: ReturnType<typeof dob>) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1
    // a marker shows when neither it nor the layer is hidden (the layer hides as a whole while the camera is away from the stop; a hidden layer keeps its markers' own state)
    const m = [...document.querySelectorAll<HTMLElement>('.vf-jelolo')]
      .filter((e) => !e.hidden && !e.closest('[hidden]'))
      .map((e) => ({
        nev: e.querySelector('.vf-jelolo-nev')?.textContent ?? '',
        lit: parseFloat(getComputedStyle(e.querySelector('.vf-jelolo-cimke')!).opacity) > 0.5,
        tag: dob(e.querySelector('.vf-jelolo-cimke')!),
        gyuru: dob(e.querySelector('.vf-jelolo-gyuru')!),
        oldal: e.dataset.oldal ?? '',
        tav: e.style.getPropertyValue('--vf-tavolsag'),
      }))
    const label = document.querySelector('.vf-cimke[data-cimke="be"]:not([data-szellem])')
    const lr = label ? dob(label) : null
    const utk: string[] = []
    for (let i = 0; i < m.length; i++) {
      for (let j = 0; j < m.length; j++) {
        if (i === j || !m[i]!.lit) continue
        if (j > i && m[j]!.lit && metsz(m[i]!.tag, m[j]!.tag)) utk.push(`tag ${m[i]!.nev} on tag ${m[j]!.nev}`)
        if (metsz(m[i]!.tag, m[j]!.gyuru)) utk.push(`tag ${m[i]!.nev} on ring ${m[j]!.nev}`)
      }
      if (lr && m[i]!.lit && metsz(m[i]!.tag, lr)) utk.push(`tag ${m[i]!.nev} under the label`)
    }
    return { lit: m.filter((x) => x.lit).map((x) => `${x.nev}:${x.oldal}${x.tav ? '+' + x.tav : ''}`), utk, tegla: m.filter((x) => x.lit).map((x) => x.tag) }
  })

test('Bizonyíték markers: where the camera rests on the works walk and at the stop, no tag lies on another tag, on a ring or under the label (1280 x 720)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await vilagNyit(page)
  const top = await page.evaluate(() => Math.round(document.querySelector('[data-vilag-megallo="bizonyitek"]')!.getBoundingClientRect().top + window.scrollY))
  // offsets of the Bizonyíték section's top, in screens, where the tags overlapped (2026-12-08): before it (the camera on its way in) and after it (the camera walking on along the wall). Since 2026-12-09 the
  // markers wait for the camera to come to the stop and go once it has left (utvonal.ts `megerkezett`, e2e/vilag-jelolok-erkezes.spec.ts follows every frame of the way). Since 2026-12-10 every rest of the
  // works walk has its markers (owner: "elsőnél nincs is semmi hozzárendelve"): wherever the camera rests on the walk (at a screen or between two) the markers show and no tag lies on another, on a ring or under the label;
  // anywhere else there is no marker.
  for (const nap of [-0.46, 0.31]) {
    const y = Math.round(top + nap * 720)
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y)
    // the camera rests: three reads 400 ms apart agree
    const p: number[] = []
    await expect
      .poll(
        async () => {
          p.push(await page.evaluate(() => window.__vilagFooldal!.vilag()!.allapot().p))
          const s = p.slice(-3)
          return s.length === 3 && Math.max(...s) - Math.min(...s) < 1e-5
        },
        { message: `the camera rests at ${nap} screens from the stop`, timeout: 120_000, intervals: [400] },
      )
      .toBe(true)
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => window.__vilagFooldal!.aktualis()), `${nap} screens from the stop is still the stop`).toBe('bizonyitek')
    const hol = `${nap} screens from the stop (camera ${p.map((x) => x.toFixed(4)).join(' ')})`
    if (!munkaSetan(p[p.length - 1]!)) {
      expect((await jeloloAllapot(page)).lit, `no marker at ${hol}`).toEqual([])
      await expect(page.locator('body > .vf-jelolok')).toBeHidden()
      continue
    }
    let elozo = ''
    let all = await jeloloAllapot(page)
    await expect
      .poll(
        async () => {
          all = await jeloloAllapot(page)
          const kulcs = JSON.stringify(all.tegla.map((t) => [Math.round(t.x0), Math.round(t.y0)]))
          const stabil = kulcs === elozo && all.lit.length >= 1
          elozo = kulcs
          if (!stabil) await page.waitForTimeout(400)
          return stabil
        },
        { message: `markers placed at the walk's rest ${hol}`, timeout: 120_000, intervals: [100] },
      )
      .toBe(true)
    expect(all.utk, `at the walk's rest ${hol} (lit: ${all.lit.join(', ')})`).toEqual([])
  }
  // at the stop: the open area's two works, no tag on a tag, on a ring or under the label
  await page.evaluate(() => window.__vilagFooldal!.ugrik('bizonyitek'))
  let elozo = ''
  let all = await jeloloAllapot(page)
  await expect
    .poll(
      async () => {
        all = await jeloloAllapot(page)
        const kulcs = JSON.stringify(all.tegla.map((t) => [Math.round(t.x0), Math.round(t.y0)]))
        const stabil = kulcs === elozo && all.lit.length >= 2
        elozo = kulcs
        if (!stabil) await page.waitForTimeout(400)
        return stabil
      },
      { message: 'markers placed at the stop', timeout: 120_000, intervals: [100] },
    )
    .toBe(true)
  expect(all.utk, `at the stop (lit: ${all.lit.join(', ')})`).toEqual([])
})

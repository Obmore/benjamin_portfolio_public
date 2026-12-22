import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { KEP, KEP_MS, TERV, TERV_MS, TERV_URES_MS } from '../src/site/asztal/epul'

// The workbench at work on the line drawing (DESIGN.md section 3c, motion 13, the owner's pick of 2026-12-21; src/site/epul-futtat.ts, the timing: src/site/asztal/epul.ts): the laptop builds its
// page and the plotter draws the plan, once when the drawing comes into view, and one half again on a rest on its row. The rules under test: the drawing is afterwards exactly what it was, and
// nothing moves where motion is not wanted. (The same work in the 3D scene: vilag-elet.spec.ts; the timing alone: scripts/plotter-lap.test.mjs.) What this cannot judge is how it looks.
// This project has no GPU, so the page keeps the line drawing at every width, as on a phone or a machine without WebGL.

type Resz = 'weboldal' | 'mernoki'
interface Ablak {
  __epul?: { all: (resz: Resz, ms: number | null) => void; jatszd: (...r: Resz[]) => void; fut: () => Partial<Record<Resz, number>> }
  /** What the observer below saw: the halves whose covers were laid, in order. */
  __fedett?: string[]
}

/** Records every laying of a half's covers from before the page's own scripts (a play lays them once). */
async function figyel(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as Ablak
    w.__fedett = []
    new MutationObserver((l) => {
      for (const n of l.flatMap((m) => [...m.addedNodes])) if (n instanceof Element && n.hasAttribute('data-epul')) w.__fedett!.push(n.getAttribute('data-epul')!)
    }).observe(document, { childList: true, subtree: true })
  })
}
const fedett = (page: Page) => page.evaluate(() => (window as Ablak).__fedett!)
/** The two objects and their balloons, all that the work touches, as markup (the dimension line has a script of its own). */
const rajzHtml = (page: Page) => page.locator('svg.rajz').evaluate((e) => [...e.querySelectorAll('[data-targy], [data-ballon]')].map((x) => x.outerHTML).join(''))
/** The same now against `eredeti`: '' when they are the same, else the first place where they part (the whole is 25 KiB, too long for a report). */
const elteres = (page: Page, eredeti: string) =>
  page.locator('svg.rajz').evaluate((e, regi) => {
    const uj = [...e.querySelectorAll('[data-targy], [data-ballon]')].map((x) => x.outerHTML).join('')
    if (uj === regi) return ''
    let i = 0
    while (uj[i] === regi[i]) i++
    return `${regi.slice(Math.max(0, i - 60), i + 60)} => ${uj.slice(Math.max(0, i - 60), i + 60)}`
  }, eredeti)
const kesz = (page: Page) => page.waitForFunction(() => !!(window as Ablak).__epul, undefined, { timeout: 15_000 })
const all = (page: Page, resz: Resz, ms: number | null) => page.evaluate(([r, t]) => (window as Ablak).__epul!.all(r, t), [resz, ms] as const)

async function nyit(page: Page, meret: { width: number; height: number }, mozog = true): Promise<void> {
  await figyel(page)
  await page.emulateMedia({ reducedMotion: mozog ? 'no-preference' : 'reduce' })
  await page.setViewportSize(meret)
  await page.goto('/')
}
/** Opens the page and lets the first play pass at once, so that a test can start its own. */
async function nyitKeszen(page: Page, meret: { width: number; height: number }): Promise<void> {
  await nyit(page, meret)
  await kesz(page)
  await all(page, 'weboldal', null)
  await page.evaluate(() => { (window as Ablak).__fedett!.length = 0 })
}

for (const meret of [{ width: 390, height: 844 }, { width: 1366, height: 768 }]) {
  test(`at ${meret.width}: both halves play once when the drawing is in view, and the drawing is then exactly what it was`, async ({ page }) => {
    await nyit(page, meret)
    // the page's own drawing, as the server sent it
    const eredeti = await page.evaluate(async () => {
      const d = new DOMParser().parseFromString(await (await fetch(location.pathname)).text(), 'text/html')
      return [...d.querySelectorAll('svg.rajz :is([data-targy], [data-ballon])')].map((x) => x.outerHTML).join('')
    })
    await page.locator('svg.rajz').scrollIntoViewIfNeeded()
    await expect.poll(() => fedett(page), { timeout: 15_000 }).toEqual(['weboldal', 'mernoki'])
    await expect(page.locator('[data-epul]')).toHaveCount(0, { timeout: 30_000 })
    expect(await elteres(page, eredeti)).toBe('')
    // once: neither time nor a scroll away and back starts it again
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(500)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(1_000)
    expect(await fedett(page)).toEqual(['weboldal', 'mernoki'])
  })
}

test('a drawing below the fold waits until it is in view', async ({ page }) => {
  await nyit(page, { width: 390, height: 300 })
  await kesz(page)
  await page.waitForTimeout(800)
  expect(await fedett(page)).toEqual([])
  await page.locator('svg.rajz').evaluate((e) => e.scrollIntoView({ block: 'center' }))
  // (when it does not play, the report says whether the page scrolled, whether an observer of the test's own sees the drawing, and whether frames come)
  const miert = () => page.evaluate(async () => {
    const e = document.querySelector('svg.rajz')!
    const r = e.getBoundingClientRect()
    const kepkocka = await new Promise<number>((ok) => {
      let db = 0
      const k = () => { db++; requestAnimationFrame(k) }
      requestAnimationFrame(k)
      setTimeout(() => ok(db), 500)
    })
    const lat = await new Promise<string>((ok) => {
      new IntersectionObserver((l) => ok(l.map((x) => `${x.isIntersecting} ${x.intersectionRatio.toFixed(2)} root ${x.rootBounds?.height}`).join()), { threshold: 0.6 }).observe(e)
      setTimeout(() => ok('no answer'), 1_000)
    })
    return JSON.stringify({ gorgetve: scrollY, rajz: [r.top, r.bottom].map(Math.round), ablak: [innerWidth, innerHeight], kepkocka, lat, fut: (window as Ablak).__epul!.fut(), lathato: document.visibilityState, mozog: matchMedia('(prefers-reduced-motion: no-preference)').matches })
  })
  await expect.poll(() => fedett(page), { timeout: 10_000 }).toEqual(['weboldal', 'mernoki']).catch(async (h: Error) => {
    throw new Error(`${h.message}\n${await miert()}`)
  })
})

test('the pictures\' own words and lines lie inside the boxes from which the work uncovers them, and the blank patches are blank', async ({ page }) => {
  await page.goto('/')
  const mert = await page.evaluate(
    async ({ KEP, TERV }) => {
      const pontok = async (resz: string, w: number, h: number) => {
        const i = new Image()
        i.src = document.querySelector(`[data-kepe="${resz}"] image`)!.getAttribute('href')!
        await i.decode()
        const g = new OffscreenCanvas(w, h).getContext('2d')!
        g.drawImage(i, 0, 0, w, h)
        const d = g.getImageData(0, 0, w, h).data
        // a pixel of content: it differs from its left neighbour (the glow on the page's ground changes far slower)
        const elt = (x: number, y: number) => {
          const o = (y * w + x) * 4
          return Math.abs(d[o] - d[o - 4]) + Math.abs(d[o + 1] - d[o - 3]) + Math.abs(d[o + 2] - d[o - 2])
        }
        const kint = (b: { x: number; y: number; w: number; h: number }, dobozok: { x: number; y: number; w: number; h: number }[]) => {
          const ki: string[] = []
          for (let y = b.y; y < b.y + b.h; y++)
            for (let x = b.x + 1; x < b.x + b.w; x++)
              if (elt(x, y) > 30 && !dobozok.some((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y < q.y + q.h)) ki.push(`${x},${y}`)
          return ki.slice(0, 5)
        }
        return { kint, meret: [i.naturalWidth / i.naturalHeight, w / h] }
      }
      const k = await pontok('weboldal', KEP.w, KEP.h)
      const t = await pontok('mernoki', TERV.w, TERV.h)
      const { kod } = KEP
      const sorok = kod.hossz.map((n, i) => ({ x: kod.x, y: Math.floor(kod.y + i * kod.sor), w: n * kod.betu + 2, h: Math.ceil(kod.sor) }))
      return {
        aranyok: [k.meret, t.meret],
        forras: k.kint(KEP.bal, [...sorok, KEP.kurzor]),
        oldal: k.kint(KEP.jobb, [...KEP.elemek]),
        // the sheet right of the machine, from its ticks to its frame: only the band, up to the pen's last place, and the blank paper reaches past it
        lap: t.kint({ x: TERV.x0, y: 62, w: 990, h: 685 }, [{ x: TERV.x0, y: TERV.y0, w: TERV.x1 - TERV.x0, h: TERV.y1 - TERV.y0 }]),
        uresek: [k.kint(KEP.ures, []), t.kint(TERV.ures, [])],
      }
    },
    { KEP: { ...KEP, elemek: [...KEP.elemek], kod: { ...KEP.kod, hossz: [...KEP.kod.hossz] } }, TERV },
  )
  for (const [valodi, vart] of mert.aranyok) expect(valodi).toBeCloseTo(vart, 2)
  expect(mert.forras).toEqual([])
  expect(mert.oldal).toEqual([])
  expect(mert.lap).toEqual([])
  expect(TERV.jobb - TERV.x1).toBeGreaterThanOrEqual(12)
  expect(mert.uresek).toEqual([[], []])
})

test('the last moment of a play is the still drawing: letting it go changes no pixel to speak of', async ({ page }) => {
  // under reduced motion nothing else on the page moves (the dust, the signal); the test holds the halves itself
  await nyit(page, { width: 1366, height: 768 }, false)
  await kesz(page)
  const rajz = page.locator('.rajz-keret')
  const elter = async (a: Buffer, b: Buffer) =>
    page.evaluate(
      async ([x, y]) => {
        const p = await Promise.all(
          [x, y].map(async (s) => {
            const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob())
            const g = new OffscreenCanvas(i.width, i.height).getContext('2d')!
            g.drawImage(i, 0, 0)
            return g.getImageData(0, 0, i.width, i.height).data
          }),
        )
        let db = 0
        for (let i = 0; i < p[0].length; i += 4) if (Math.max(...[0, 1, 2].map((k) => Math.abs(p[0][i + k] - p[1][i + k]))) > 24) db++
        return db
      },
      [a.toString('base64'), b.toString('base64')],
    )
  for (const [resz, vege, ures] of [['weboldal', KEP_MS, 1_000], ['mernoki', TERV_MS, TERV_URES_MS + 600]] as const) {
    await all(page, resz, vege - 1)
    const utolso = await rajz.screenshot()
    await all(page, resz, ures)
    const kozben = await rajz.screenshot()
    await all(page, resz, null)
    const allo = await rajz.screenshot()
    expect(await elter(utolso, allo), `${resz}: the last frame against the still`).toBeLessThan(40)
    // and the middle of the play is a different picture (the comparison sees the motion)
    expect(await elter(kozben, allo), `${resz}: the middle against the still`).toBeGreaterThan(400)
  }
})

test('the pen stands where its line ends: in the middle of the draw the blank paper begins under the pen\'s tip, and the balloon still points at the arm', async ({ page }) => {
  await nyitKeszen(page, { width: 1366, height: 768 })
  for (const ms of [700, 1_600, 2_500]) {
    await all(page, 'mernoki', ms)
    const r = await page.evaluate((sorY) => {
      const g = document.querySelector<SVGGElement>('[data-epul="mernoki"]')!
      const papir = g.querySelector('svg')!
      // the place on the sheet where the ink ends, on the row of the plan's arrows (the pen's rest is at an arrow's end), and the pen's tip (its lowest point)
      const m = g.getScreenCTM()!
      const vege = new DOMPoint(Number(papir.getAttribute('x')), sorY).matrixTransform(m)
      const toll = document.querySelector('[data-mozgo="toll"] > .r-fedo')!.getBoundingClientRect()
      const pont = document.querySelector('[data-ballon="mernoki"] .r-mutato-pont')!.getBoundingClientRect()
      const kar = document.querySelector('[data-mozgo="kar"] > .r-fedo')!.getBoundingClientRect()
      return {
        dx: toll.left + toll.width / 2 - vege.x,
        dy: toll.bottom - vege.y,
        karon: pont.left > kar.left && pont.right < kar.right && pont.top > kar.top && pont.bottom < kar.bottom,
      }
    }, 380)
    expect(Math.abs(r.dx), `${ms} ms: the tip beside the ink's end`).toBeLessThan(4)
    expect(Math.abs(r.dy), `${ms} ms: the tip above or under the row`).toBeLessThan(5)
    expect(r.karon, `${ms} ms: the balloon's point on the arm`).toBe(true)
  }
})

for (const [resz, sor] of [['weboldal', '.ajto-weboldal a'], ['mernoki', '.ajto-mernoki a']] as const) {
  test(`a mouse that rests on the row of ${resz}, or the keyboard's focus on it, plays its half again; a pointer passing over or a touch does not`, async ({ page, browserName }) => {
    await nyitKeszen(page, { width: 1366, height: 768 })
    const a = page.locator(sor)
    await a.evaluate((e) => {
      e.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
      e.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
      e.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))
    })
    await page.waitForTimeout(500)
    expect(await fedett(page)).toEqual([])
    await a.hover()
    await expect.poll(() => fedett(page), { timeout: 10_000 }).toEqual([resz])
    // the mouse stays: it plays to its end, once
    await expect(page.locator('[data-epul]')).toHaveCount(0, { timeout: 30_000 })
    await page.waitForTimeout(400)
    expect(await fedett(page)).toEqual([resz])
    await page.mouse.move(5, 400)
    // the keyboard: from the element before the row (Safari's Tab passes over links unless the reader has asked for them)
    if (browserName === 'webkit') return
    await a.evaluate((e) => {
      const mind = [...document.querySelectorAll<HTMLElement>('a[href], button')].filter((x) => x.offsetParent)
      mind[mind.indexOf(e as HTMLElement) - 1].focus()
    })
    await page.keyboard.press('Tab')
    await expect(a).toBeFocused()
    // (the element before it can be the other row, which then plays its own half)
    await expect.poll(async () => (await fedett(page)).filter((x) => x === resz).length, { timeout: 10_000 }).toBe(2)
  })
}

test('under reduced motion nothing plays, not in view, not on a row', async ({ page }) => {
  await nyit(page, { width: 1366, height: 768 }, false)
  await kesz(page)
  await page.locator('.ajto-mernoki a').hover()
  await page.waitForTimeout(1_000)
  await page.evaluate(() => (window as Ablak).__epul!.jatszd('weboldal', 'mernoki'))
  await page.waitForTimeout(300)
  expect(await fedett(page)).toEqual([])
})

test('with Save-Data nothing plays', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true, effectiveType: '4g', addEventListener() {}, removeEventListener() {} }) })
  })
  await nyit(page, { width: 390, height: 844 })
  await kesz(page)
  await page.locator('svg.rajz').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1_000)
  expect(await fedett(page)).toEqual([])
})

for (const [nev, allj] of [
  ['the pause key', (page: Page) => page.locator('button[data-szunet]').evaluate((b) => (b as HTMLElement).click())],
  ['reduced motion switched on', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
  ['leaving the page', (page: Page) => page.evaluate(() => void dispatchEvent(new PageTransitionEvent('pagehide')))],
] as const) {
  test(`${nev} in the middle of a play gives the finished drawing at once`, async ({ page }) => {
    await nyitKeszen(page, { width: 1366, height: 768 })
    const eredeti = await rajzHtml(page)
    await page.evaluate(() => (window as Ablak).__epul!.jatszd('weboldal', 'mernoki'))
    await expect(page.locator('[data-epul]')).toHaveCount(2, { timeout: 10_000 })
    await allj(page)
    await expect(page.locator('[data-epul]')).toHaveCount(0, { timeout: 1_000 })
    expect(await elteres(page, eredeti)).toBe('')
    expect(await page.evaluate(() => (window as Ablak).__epul!.fut())).toEqual({})
  })
}

for (const meret of [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 1000, height: 700 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
  test(`at ${meret.width}: the arm at the end of its way makes no sideways scroll and covers no text`, async ({ page }) => {
    await nyitKeszen(page, meret)
    await all(page, 'mernoki', 2_650)
    const r = await page.evaluate(() => {
      const kar = document.querySelector('[data-mozgo="kar"] > .r-fedo')!.getBoundingClientRect()
      const rajta: string[] = []
      for (const e of document.querySelectorAll('h1, h1 + p, .ajto a, .szinpad p, header a')) {
        const range = document.createRange()
        range.selectNodeContents(e)
        for (const b of range.getClientRects()) if (b.width && b.left < kar.right && b.right > kar.left && b.top < kar.bottom && b.bottom > kar.top) rajta.push(e.textContent!.trim().slice(0, 40))
      }
      return { gorget: document.documentElement.scrollWidth - document.documentElement.clientWidth, jobb: innerWidth - kar.right, rajta: [...new Set(rajta)] }
    })
    expect(r.gorget).toBe(0)
    expect(r.jobb).toBeGreaterThan(0)
    expect(r.rajta).toEqual([])
  })
}

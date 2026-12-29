import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The way from the desk to a part page and back (src/vilag/index.ts, src/site/asztal/asztal.ts, resz.css, src/site/elet-futtat.ts; DESIGN.md section 4, "The object hand-off").
// 1. A flight ends in the place and the size of the part page's still, so the hand-over moves nothing. The place is computed on the home page (`alloHely`), so it is compared with the real page here.
// 2. What the part page needs is asked for before the click. 3. The objects and their numbers answer the pointer as wholes, on the drawing too, and light their row. 4. The way back: the browser's own step back, and the scene flies home.
// Playwright's headless shell has no back/forward cache, so the return is delivered as the events of one. What none of this proves is how the move feels on a real GPU.

type Resz = 'weboldal' | 'mernoki'
interface Doboz {
  x: number
  y: number
  w: number
  h: number
}
interface VilagAblak {
  __vilag: { repulAll: (r: Resz, fok: number | null) => void; atad: (r: Resz) => { hely: Doboz }; atadVege: () => void; kiemelt: () => string; repules: () => { resz: Resz; fok: number } | null; reszDoboz: (r: Resz) => { x0: number; y0: number; x1: number; y1: number } }
}

test.describe.configure({ timeout: 90_000 })

async function indit(page: Page, meret: { width: number; height: number }, tartas?: number): Promise<void> {
  await page.addInitScript((repulesMs) => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true, keziMero: true, ...(repulesMs ? { repulesMs } : {}) }
  }, tartas)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize(meret)
  await page.goto('/')
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1, { timeout: 45_000 })
}

for (const meret of [
  { width: 1235, height: 680 },
  { width: 1280, height: 640 },
  { width: 2560, height: 1440 },
  { width: 1516, height: 683 },
  { width: 1920, height: 1080 },
]) {
  test(`a flight ends exactly in the still's place and size, ${meret.width}x${meret.height}`, async ({ page }) => {
    await indit(page, meret)
    const erkezik: Record<string, Doboz> = {}
    for (const resz of ['weboldal', 'mernoki'] as const) {
      erkezik[resz] = await page.evaluate((r) => {
        const v = (window as unknown as VilagAblak).__vilag
        v.repulAll(r, 1)
        const { hely } = v.atad(r)
        v.atadVege()
        v.repulAll(r, null)
        const s = document.querySelector('.jelenet3d')!.getBoundingClientRect()
        return { x: hely.x + s.left, y: hely.y + s.top, w: hely.w, h: hely.h }
      }, resz)
    }
    for (const resz of ['weboldal', 'mernoki'] as const) {
      await page.goto(`/${resz}/`)
      const allo = (await page.locator('.rh-rajz').boundingBox())!
      for (const [mi, a, b] of [
        ['left', erkezik[resz].x, allo.x],
        ['top', erkezik[resz].y, allo.y],
        ['width', erkezik[resz].w, allo.width],
        ['height', erkezik[resz].h, allo.height],
      ] as const)
        expect(Math.abs(a - b), `${resz}: ${mi} ${a} / ${b}`).toBeLessThan(1.5)
    }
  })
}

test('the part page, its stylesheet and its still are asked for at the press, before the click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const kert: string[] = []
  page.on('request', (r) => kert.push(new URL(r.url()).pathname))
  await page.locator('a[data-resz="mernoki"]').dispatchEvent('pointerdown', { pointerType: 'touch' })
  await expect.poll(() => kert.includes('/mernoki/') && kert.some((u) => /^\/allo\/mernoki-[12]x\.webp$/.test(u)) && kert.some((u) => u.endsWith('.css'))).toBe(true)
  // once is enough: only what the press asks for is counted (the home page's own idle script, epul-futtat, may load at any moment around it)
  const lape = () => kert.filter((u) => u === '/mernoki/' || u.startsWith('/allo/') || u.endsWith('.css')).length
  const db = lape()
  await page.locator('a[data-resz="mernoki"]').dispatchEvent('pointerdown', { pointerType: 'touch' })
  await page.waitForTimeout(300)
  expect(lape()).toBe(db)
})

for (const resz of ['weboldal', 'mernoki'] as const)
  for (const [mi, valaszto] of [
    ['object', `[data-targy="${resz}"] .r-kijelzo`],
    ['numbered balloon', `[data-ballon="${resz}"] .r-ballon-kor`],
  ] as const)
    test(`a press on the drawing's ${resz} ${mi} opens its page (a phone, no 3D scene)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/')
      const b = (await page.locator(`svg.rajz ${valaszto}`).first().boundingBox())!
      // while the plan and the page are being drawn too (epul-futtat.ts): their groups reach over the other object
      await page.waitForTimeout(1500)
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
      await page.waitForURL(`**/${resz}/`, { timeout: 15_000 })
    })

const vilagit = (page: Page) => page.locator('a[data-alatta]').evaluateAll((l) => l.map((a) => (a as HTMLElement).dataset.resz).join())

test('on the drawing the mouse over an object lights its row at once, and off it nothing is lit', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 })
  await page.goto('/')
  for (const resz of ['weboldal', 'mernoki'] as const) {
    const b = (await page.locator(`svg.rajz [data-targy="${resz}"] .r-kijelzo`).first().boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await expect.poll(() => vilagit(page)).toBe(resz)
  }
  await page.mouse.move(2, 2)
  await expect.poll(() => vilagit(page)).toBe('')
})

test('in the 3D scene the whole plotter answers the mouse, the gaps between its arm and its sheet too, and its row lights with it at once', async ({ page }) => {
  await indit(page, { width: 1516, height: 683 }, 60_000)
  // no sway and no lift under the measurement: the pointer's own events are sent to the canvas
  const m = await page.evaluate(() => {
    const v = (window as unknown as VilagAblak).__vilag
    const vaszon = document.querySelector<HTMLCanvasElement>('.jelenet3d canvas')!
    const s = vaszon.getBoundingClientRect()
    const kuld = (x: number, y: number) => {
      vaszon.dispatchEvent(new PointerEvent('pointermove', { clientX: s.left + x, clientY: s.top + y, pointerType: 'mouse' }))
      return document.querySelector<HTMLElement>('a[data-alatta]')?.dataset.resz ?? ''
    }
    const d = v.reszDoboz('mernoki')
    const l = v.reszDoboz('weboldal')
    // along the middle of the object from its column to the sheet's far side: the gap under the arm is on this line
    const kozep: string[] = []
    for (let i = 1; i < 40; i++) kozep.push(kuld(d.x0 + ((d.x1 - d.x0) * (6 + i * 0.6)) / 40, d.y0 + (d.y1 - d.y0) * 0.45))
    const k = document.querySelector('.jelenet3d-ballonok .r-ballon-mernoki .r-ballon-kor')!.getBoundingClientRect()
    const ballon = kuld(k.left + k.width / 2 - s.left, k.top + k.height / 2 - s.top)
    const laptop = kuld((l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2)
    const ures = kuld(s.width - 4, 4)
    kuld((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2)
    const a = document.querySelector('.ajto-mernoki a')!
    const atmenet = [getComputedStyle(a.querySelector('.ballon')!).transitionDuration, getComputedStyle(a, '::after').transitionDuration]
    vaszon.dispatchEvent(new PointerEvent('pointerleave'))
    return { kozep: [...new Set(kozep)], ballon, laptop, ures, atmenet, ki: document.querySelectorAll('a[data-alatta]').length }
  })
  expect(m).toEqual({ kozep: ['mernoki'], ballon: 'mernoki', laptop: 'weboldal', ures: '', atmenet: ['0s', '0s'], ki: 0 })
})

test('the way back link takes the step back where the visitor came from the home page, and is a plain link elsewhere', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const hely = () => page.evaluate(() => (window as unknown as { navigation?: { currentEntry: { index: number } } }).navigation?.currentEntry.index)
  await page.goto('/')
  test.skip((await hely()) === undefined, 'this browser has no Navigation API: the link is a plain link')
  const elso = (await hely())!
  await page.locator('a[data-resz="weboldal"]').click()
  await page.waitForURL('**/weboldal/')
  expect(await hely()).toBe(elso + 1)
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/')
  expect(await hely()).toBe(elso)
  await page.goto('/mernoki/')
  await page.goto('/weboldal/')
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/')
  expect(await hely()).toBe(elso + 3)
})

test('a window made narrow after the scene has come hands over the drawing\'s object, not an empty box', async ({ page }) => {
  await indit(page, { width: 1300, height: 900 })
  await page.setViewportSize({ width: 900, height: 900 })
  test.skip(!(await page.evaluate(() => 'PageSwapEvent' in window)), 'this browser has no cross-document view transitions')
  await page.evaluate(() => {
    addEventListener('pageswap', () => {
      const b = document.querySelector('.atadas')?.getBoundingClientRect()
      sessionStorage.atadas = JSON.stringify([!!document.querySelector('.atadas > svg'), Math.round(b?.width ?? 0)])
    })
  })
  await page.locator('a[data-resz="weboldal"]').click()
  await page.waitForURL('**/weboldal/', { timeout: 15_000 })
  const [svg, w] = JSON.parse(await page.evaluate(() => sessionStorage.atadas)) as [boolean, number]
  expect(svg).toBe(true)
  expect(w).toBeGreaterThan(100)
})

test('a visitor who came with a query in the address (a campaign) gets the same hand-over, and the way back link the same step back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?utm_source=proba')
  test.skip(!(await page.evaluate(() => 'PageSwapEvent' in window)), 'this browser has no cross-document view transitions')
  await page.locator('a[data-resz="mernoki"]').click()
  await page.waitForURL('**/mernoki/', { timeout: 15_000 })
  await expect(page.locator('html')).toHaveAttribute('data-vonnan', /^(be|ki)$/)
  await page.locator('a.vissza').click()
  await page.waitForURL((u) => u.pathname === '/' && u.search === '?utm_source=proba', { timeout: 15_000 })
})

for (const sorrend of [
  ['pageshow', 'pagereveal'],
  ['pagereveal', 'pageshow'],
])
  test(`after a flight the return from the back/forward cache flies home from the still's place, and leaves nothing behind (${sorrend.join(', ')})`, async ({ page }) => {
  await indit(page, { width: 1516, height: 683 }, 60_000)
  const lepesek = await page.evaluate(async (sorrend) => {
    const v = (window as unknown as VilagAblak).__vilag
    const a = document.querySelector<HTMLAnchorElement>('a[data-resz="weboldal"]')!
    a.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }))
    // the events of a page that is left for the part and comes back from the cache, without a transition
    dispatchEvent(Object.assign(new Event('pageswap'), { viewTransition: null, activation: { entry: { url: a.href } } }))
    let visszajott = null
    for (const e of sorrend) {
      dispatchEvent(e === 'pageshow' ? new PageTransitionEvent('pageshow', { persisted: true }) : Object.assign(new Event('pagereveal'), { viewTransition: null }))
      visszajott ??= v.repules()
    }
    // the pointer still rests on the row while the scene flies home
    a.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    return { visszajott, haza: document.documentElement.dataset.haza ?? null }
  }, sorrend)
  expect(lepesek.visszajott).toEqual({ resz: 'weboldal', fok: 1 })
  await expect.poll(() => page.evaluate(() => (window as unknown as VilagAblak).__vilag.repules()), { timeout: 20_000 }).toBeNull()
  await expect(page.locator('.atadas')).toHaveCount(0)
  await expect(page.locator('.jelenet3d')).not.toHaveClass(/\brepul\b/)
  await expect(page.locator('html[data-haza]')).toHaveCount(0)
  // the row's object is lit, and its leader line ends at the balloon's place of rest
  expect(await page.evaluate(() => (window as unknown as VilagAblak).__vilag.kiemelt())).toBe('weboldal')
  await expect
    .poll(() =>
      page.evaluate(() => {
        const vonal = document.querySelector<SVGPathElement>('.vezeto-vonal')!
        const p = vonal.getPointAtLength(vonal.getTotalLength()).matrixTransform(vonal.getScreenCTM()!)
        const k = document.querySelector('.jelenet3d-ballonok .r-ballon-weboldal .r-ballon-kor')!.getBoundingClientRect()
        return Math.abs(Math.hypot(k.left + k.width / 2 - p.x, k.top + k.height / 2 - p.y) - k.width / 2)
      }),
    )
    .toBeLessThan(4)
  expect(page.url()).toMatch(/\/$/)
})

test('in a browser without view transitions the desk is whole again after every return, not only the first', async ({ page }) => {
  await indit(page, { width: 1516, height: 683 }, 60_000)
  for (let kor = 0; kor < 3; kor++) {
    const m = await page.evaluate(() => {
      const v = (window as unknown as VilagAblak).__vilag
      document.querySelector('a[data-resz="weboldal"]')!.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }))
      const repul = v.repules()?.resz
      dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      return { repul, utana: v.repules(), kiemelt: v.kiemelt(), osztaly: document.querySelector('.jelenet3d')!.classList.contains('repul') }
    })
    expect(m, `round ${kor + 1}`).toEqual({ repul: 'weboldal', utana: null, kiemelt: '', osztaly: false })
  }
})

test('a cancelled flight lights what is under the pointer then, not what was picked', async ({ page }) => {
  await indit(page, { width: 1516, height: 683 }, 60_000)
  await page.evaluate(() => {
    const v = (window as unknown as VilagAblak).__vilag
    const vaszon = document.querySelector<HTMLCanvasElement>('.jelenet3d canvas')!
    const s = vaszon.getBoundingClientRect()
    const d = v.reszDoboz('mernoki')
    const kuld = (x: number, y: number) => vaszon.dispatchEvent(new PointerEvent('pointermove', { clientX: s.left + x, clientY: s.top + y, pointerType: 'mouse' }))
    kuld((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2)
    vaszon.dispatchEvent(new MouseEvent('click', { clientX: s.left + (d.x0 + d.x1) / 2, clientY: s.top + (d.y0 + d.y1) / 2, detail: 1, bubbles: true }))
    kuld(s.width - 4, 4)
  })
  expect(await page.evaluate(() => (window as unknown as VilagAblak).__vilag.repules()?.resz)).toBe('mernoki')
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => (window as unknown as VilagAblak).__vilag.repules()), { timeout: 20_000 }).toBeNull()
  expect(await page.evaluate(() => (window as unknown as VilagAblak).__vilag.kiemelt())).toBe('')
  await expect(page.locator('a[data-alatta]')).toHaveCount(0)
})

test('a double click on a door does not cancel the flight; a later click does', async ({ page }) => {
  await indit(page, { width: 1516, height: 683 }, 60_000)
  const repul = () => page.evaluate(() => (window as unknown as VilagAblak).__vilag.repules()?.resz ?? null)
  await page.locator('a[data-resz="weboldal"]').dblclick()
  expect(await repul()).toBe('weboldal')
  await page.locator('a[data-resz="weboldal"]').dispatchEvent('click', { detail: 1 })
  await expect.poll(repul, { timeout: 20_000 }).toBeNull()
})

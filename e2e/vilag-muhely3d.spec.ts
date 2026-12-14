import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The 3D workbench over the drawing sheet (src/vilag/index.ts, loaded by src/site/asztal/asztal.ts; DESIGN.md section 3a): who gets it, what it replaces, how the parts
// list and the scene light each other, that a click on an object opens its part, and that a still scene stops drawing. Chromium on SwiftShader, admitted through the
// CI hook (window.__vilagProba = { szoftveres: true }). What this cannot prove: the look and the frame time on a real GPU (the owner's machine and phone).

type Resz = 'weboldal' | 'mernoki' | 'egyedi'
interface VilagAblak {
  __vilag?: { kiemelt: () => Resz | ''; keretek: () => number; keretIdo: () => number }
}

test.describe.configure({ timeout: 90_000 })

async function engedve(page: Page): Promise<void> {
  await page.addInitScript(() => {
    ;(window as unknown as { __vilagProba: object }).__vilagProba = { szoftveres: true }
  })
}

function vilagKerelmek(page: Page): string[] {
  const lista: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/vilag/')) lista.push(new URL(r.url()).pathname)
  })
  return lista
}

async function megjelent(page: Page): Promise<void> {
  await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(1, { timeout: 45_000 })
}

test('at 1440 the scene replaces the drawing: canvas and three balloons shown, the drawing objects hidden, the dimension line kept', async ({ page }) => {
  await engedve(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const kerelmek = vilagKerelmek(page)
  await page.goto('/')
  await megjelent(page)
  expect(kerelmek.some((u) => /^\/vilag\/vilag-[\w-]+\.js$/.test(u)), kerelmek.join(', ')).toBe(true)
  expect(kerelmek).toContain('/vilag/asztal.glb')
  await expect(page.locator('.jelenet3d canvas')).toBeVisible()
  await expect(page.locator('.jelenet3d-ballonok .r-ballon')).toHaveCount(3)
  for (const [resz, szam] of [['weboldal', '1'], ['mernoki', '2'], ['egyedi', '3']] as const) {
    await expect(page.locator(`.jelenet3d-ballonok .r-ballon-${resz} text`)).toHaveText(szam)
  }
  await expect(page.locator('.rajz .r-meret')).toBeVisible()
  await expect(page.locator('.rajz [data-ballon="weboldal"]')).toBeHidden()
  // The scene is a picture: the parts list stays the way in for keyboards and screen readers.
  await expect(page.locator('[data-jelenet3d]')).toHaveAttribute('aria-hidden', 'true')
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('a row of the parts list lights its part, and leaving it puts the light out; the same with the keyboard', async ({ page }) => {
  await engedve(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  const kiemelt = () => page.evaluate(() => (window as VilagAblak).__vilag?.kiemelt())
  for (const resz of ['weboldal', 'mernoki', 'egyedi'] as const) {
    await page.locator(`a[data-resz="${resz}"]`).hover()
    await expect.poll(kiemelt).toBe(resz)
  }
  await page.mouse.move(5, 450)
  await expect.poll(kiemelt).toBe('')
  await page.locator('a[data-resz="mernoki"]').focus()
  await expect.poll(kiemelt).toBe('mernoki')
  await page.locator('a[data-resz="mernoki"]').blur()
  await expect.poll(kiemelt).toBe('')
})

test('hovering an object lights it, and a click on it opens its part page', async ({ page }) => {
  await engedve(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  // Start at the balloon's leader dot, which the scene places on the laptop, and look around it (the raycast decides; no pixel is read).
  // A sweep of the whole canvas is too slow on a CI runner: every highlight draws a SwiftShader frame.
  const pontok = await page.locator('.jelenet3d-ballonok .r-ballon-weboldal circle').evaluateAll((k) =>
    k.map((c) => c.getBoundingClientRect()).map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width })),
  )
  const pont = pontok.sort((p, q) => p.w - q.w)[0]
  if (!pont) throw new Error('no balloon dot')
  let talalat: { x: number; y: number } | null = null
  for (const [dx, dy] of [[0, 0], [0, 12], [12, 12], [-12, 12], [0, 28], [20, 28], [-20, 28], [0, 48], [30, 48], [-30, 48]]) {
    const x = pont.x + dx
    const y = pont.y + dy
    await page.mouse.move(x, y)
    if ((await page.evaluate(() => (window as VilagAblak).__vilag?.kiemelt())) === 'weboldal') {
      talalat = { x, y }
      break
    }
  }
  expect(talalat, 'some point of the canvas is over the laptop').not.toBeNull()
  await page.mouse.click(talalat!.x, talalat!.y)
  await expect(page).toHaveURL('/weboldal/')
})

test('under reduced motion the scene is still: it stops drawing once it has nothing new to show', async ({ page }) => {
  await engedve(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  const keretek = () => page.evaluate(() => (window as VilagAblak).__vilag?.keretek() ?? -1)
  await page.waitForTimeout(500)
  const elotte = await keretek()
  await page.waitForTimeout(1500)
  expect(await keretek()).toBe(elotte)
  // A highlight still draws one new frame.
  await page.locator('a[data-resz="egyedi"]').hover()
  await expect.poll(keretek).toBeGreaterThan(elotte)
})

test('with motion allowed the signal moves, and the pause key in the title block stops the drawing', async ({ page }) => {
  await engedve(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  const keretek = () => page.evaluate(() => (window as VilagAblak).__vilag?.keretek() ?? -1)
  const a = await keretek()
  await expect.poll(keretek).toBeGreaterThan(a + 3)
  await page.locator('[data-szunet]').click()
  await page.waitForTimeout(300)
  const b = await keretek()
  await page.waitForTimeout(1500)
  expect(await keretek()).toBe(b)
})

for (const eset of [
  { nev: 'below 1100 px (the drawing flows in one column)', szelesseg: 1000, engedett: true },
  { nev: 'in an automated browser without the CI hook', szelesseg: 1440, engedett: false },
]) {
  test(`${eset.nev}: no world file is fetched and the SVG drawing stays`, async ({ page }) => {
    if (eset.engedett) await engedve(page)
    await page.setViewportSize({ width: eset.szelesseg, height: 900 })
    const kerelmek = vilagKerelmek(page)
    await page.goto('/')
    await page.waitForLoadState('load')
    await page.waitForTimeout(3000)
    expect(kerelmek).toEqual([])
    await expect(page.locator('.rajz-keret.van-3d')).toHaveCount(0)
    await expect(page.locator('.rajz [data-ballon="weboldal"]')).toBeVisible()
  })
}

test('without WebGL2 the drawing stays and nothing is fetched', async ({ page }) => {
  await engedve(page)
  await page.addInitScript(() => {
    const eredeti = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipus: string, ...rest: unknown[]) {
      if (tipus === 'webgl2') return null
      return (eredeti as (...a: unknown[]) => unknown).call(this, tipus, ...rest)
    } as typeof eredeti
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  const kerelmek = vilagKerelmek(page)
  await page.goto('/')
  await page.waitForLoadState('load')
  await page.waitForTimeout(3000)
  expect(kerelmek).toEqual([])
  await expect(page.locator('.rajz [data-ballon="weboldal"]')).toBeVisible()
})

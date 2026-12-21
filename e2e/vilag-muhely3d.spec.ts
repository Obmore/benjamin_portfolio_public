import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// The 3D workbench over the drawing sheet (src/vilag/index.ts, loaded by src/site/asztal/asztal.ts; DESIGN.md section 3a): who gets it, what it replaces, how the parts
// list and the scene light each other, that a click on an object opens its part, and that a still scene stops drawing. Chromium on SwiftShader, admitted through the
// CI hook (window.__vilagProba = { szoftveres: true }). What this cannot prove: the look and the frame time on a real GPU (the owner's machine and phone).

type Resz = 'weboldal' | 'mernoki'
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

test('at 1440 the scene replaces the drawing: canvas and two balloons shown, the drawing objects hidden, the dimension line kept', async ({ page }) => {
  await engedve(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const kerelmek = vilagKerelmek(page)
  await page.goto('/')
  await megjelent(page)
  expect(kerelmek.some((u) => /^\/vilag\/vilag-[\w-]+\.js$/.test(u)), kerelmek.join(', ')).toBe(true)
  expect(kerelmek).toContain('/vilag/asztal.glb')
  await expect(page.locator('.jelenet3d canvas')).toBeVisible()
  await expect(page.locator('.jelenet3d-ballonok .r-ballon')).toHaveCount(2)
  for (const [resz, szam] of [['weboldal', '1'], ['mernoki', '2']] as const) {
    await expect(page.locator(`.jelenet3d-ballonok .r-ballon-${resz} text`)).toHaveText(szam)
  }
  await expect(page.locator('.rajz .r-meret')).toBeVisible()
  await expect(page.locator('.rajz [data-ballon="weboldal"]')).toBeHidden()
  // The scene is a picture: the parts list stays the way in for keyboards and screen readers.
  await expect(page.locator('[data-jelenet3d]')).toHaveAttribute('aria-hidden', 'true')
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

// The owner saw the instrument's balloon "2" under the header's Kapcsolat tag (2026-12-16): on a wide, low window the instrument stands high in the frame and its
// balloon ran over the scene's top edge. Every balloon now stays inside the scene's box, so it is below the header and clear of the tag on every such window.
test('the balloons stay inside the scene: below the header and clear of the Kapcsolat tag on wide, low windows', async ({ page }) => {
  await engedve(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1700, height: 700 })
  await page.goto('/')
  await megjelent(page)
  for (const [width, height] of [[1700, 700], [1536, 730], [1366, 657], [1280, 631], [1920, 955], [1440, 900]] as const) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(400)
    const m = await page.evaluate(() => {
      const r = (e: Element | null) => e!.getBoundingClientRect()
      const doboz = r(document.querySelector('.jelenet3d'))
      const fej = r(document.querySelector('.mf'))
      const cimke = r(document.querySelector('.mf-kapcsolat'))
      return [...document.querySelectorAll('.jelenet3d-ballonok .r-ballon-kor')].map((k) => {
        const b = k.getBoundingClientRect()
        const fed = b.left < cimke.right && cimke.left < b.right && b.top < cimke.bottom && cimke.top < b.bottom
        return { bent: b.top >= doboz.top - 0.5 && b.bottom <= doboz.bottom + 0.5 && b.left >= doboz.left - 0.5 && b.right <= doboz.right + 0.5, fejAlatt: b.top >= fej.bottom, fed }
      })
    })
    expect(m, `${width}×${height}`).toHaveLength(2)
    for (const b of m) expect(b, `${width}×${height}`).toEqual({ bent: true, fejAlatt: true, fed: false })
  }
})

test('a row of the parts list lights its part, and leaving it puts the light out; the same with the keyboard', async ({ page }) => {
  await engedve(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  const kiemelt = () => page.evaluate(() => (window as VilagAblak).__vilag?.kiemelt())
  for (const resz of ['weboldal', 'mernoki'] as const) {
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

test('a shown leader line follows the scene\'s balloon when the window is resized', async ({ page }) => {
  await engedve(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  await page.locator('a[data-resz="mernoki"]').focus()
  await page.setViewportSize({ width: 1366, height: 657 })
  const elteres = () =>
    page.evaluate(() => {
      const v = document.querySelector<SVGPolylineElement>('.vezeto-vonal')!
      const r = v.ownerSVGElement!.getBoundingClientRect()
      const [x, y] = v.getAttribute('points')!.split(' ').at(-1)!.split(',').map(Number)
      const k = document.querySelector('.jelenet3d-ballonok .r-ballon-mernoki .r-ballon-kor')!.getBoundingClientRect()
      return Math.abs(Math.hypot(x! + r.left - (k.left + k.width / 2), y! + r.top - (k.top + k.height / 2)) - k.width / 2)
    })
  await expect.poll(elteres).toBeLessThan(1.5)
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
  await page.locator('a[data-resz="mernoki"]').hover()
  await expect.poll(keretek).toBeGreaterThan(elotte)
})

/** The share of the scene's pixels that are dark (luminance under 60) and bright (over 200), from a picture of its box as the visitor sees it. */
async function fenyek(page: Page): Promise<{ sotet: number; vilagos: number }> {
  const kep = await page.locator('.jelenet3d').screenshot()
  return page.evaluate(async (u) => {
    const i = new Image()
    await new Promise((r) => ((i.onload = r), (i.src = u)))
    const v = document.createElement('canvas')
    v.width = i.width
    v.height = i.height
    const x = v.getContext('2d')!
    x.drawImage(i, 0, 0)
    const d = x.getImageData(0, 0, v.width, v.height).data
    let sotet = 0
    let vilagos = 0
    for (let k = 0; k < d.length; k += 4) {
      const l = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]
      if (l < 60) sotet++
      else if (l > 200) vilagos++
    }
    const n = d.length / 4
    return { sotet: sotet / n, vilagos: vilagos / n }
  }, 'data:image/png;base64,' + kep.toString('base64'))
}

// The theme switch (DESIGN.md 3): the scene reads its pens again on the theme event and draws the new colours at once, even when it is still (reduced motion).
test('the theme switch recolours the scene at once: light paper, then the dark set, then light again', async ({ page }) => {
  await engedve(page)
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await megjelent(page)
  const keretek = () => page.evaluate(() => (window as VilagAblak).__vilag?.keretek() ?? -1)
  await page.waitForTimeout(500)
  const vilagos = await fenyek(page)
  expect(vilagos.vilagos, JSON.stringify(vilagos)).toBeGreaterThan(0.6)
  const valto = page.locator('[data-tema-valto]')
  for (const [tema, nyomva] of [['sotet', 'true'], ['vilagos', 'false']] as const) {
    const elotte = await keretek()
    await valto.click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', tema)
    await expect(valto).toHaveAttribute('aria-pressed', nyomva)
    await expect.poll(keretek).toBeGreaterThan(elotte)
    await page.waitForTimeout(300)
    const f = await fenyek(page)
    if (tema === 'sotet') {
      expect(f.sotet, JSON.stringify(f)).toBeGreaterThan(0.6)
      expect(f.vilagos, JSON.stringify(f)).toBeLessThan(0.05)
    } else {
      expect(f.vilagos, JSON.stringify(f)).toBeGreaterThan(0.6)
      expect(f.sotet, JSON.stringify(f)).toBeLessThan(0.2)
    }
  }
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

import { expect, test, type Page } from '@playwright/test'
import { MUNKA_KEPEK, munkaRGB } from '../src/content/munka-mintak'
import { MINTAK, blokkAtlag, honlapRGBA } from '../src/content/mintak'

// The true samples of the adventure world (src/content/mintak.ts). The picture's block means cannot be recomputed in a plain node run (no WebP decoder there; scripts/mintak.test.mjs pins the file by its
// hash instead), so this spec decodes the picture the way a visitor's browser does and checks the stored table against its pixels. Chromium only: the compat list is manual, and another engine's decoder or
// colour conversion may differ by a unit, which this check would then report as a data fault.
//
// Tolerance: one unit per byte. Playwright's Chromium and PIL's libwebp gave the same 5760 bytes exactly when the table was made, but a later Chromium build may round a YUV-to-RGB step differently.
const TURES = 1

/** A picture's pixels as the browser decodes them: the file opened as an image document (same origin, so the canvas stays readable). */
async function kepPixelek(page: Page, utvonal: string): Promise<{ szelesseg: number; magassag: number; rgba: Buffer }> {
  await page.goto(utvonal)
  const px = await page.evaluate(async () => {
    const img = new Image()
    img.src = location.href
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const cx = c.getContext('2d', { willReadFrequently: true })!
    cx.drawImage(img, 0, 0)
    const d = cx.getImageData(0, 0, c.width, c.height).data
    let s = ''
    for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode(...d.subarray(i, i + 0x8000))
    return { szelesseg: c.width, magassag: c.height, rgba: btoa(s) }
  })
  return { szelesseg: px.szelesseg, magassag: px.magassag, rgba: Buffer.from(px.rgba, 'base64') }
}

test('the stored block means of the client picture are its pixels, measured in linear light', async ({ page }) => {
  const { kep, racs } = MINTAK.honlap
  const px = await kepPixelek(page, kep.utvonal)
  expect([px.szelesseg, px.magassag]).toEqual([kep.szelesseg, kep.magassag])

  const mert = blokkAtlag(px.rgba, px.szelesseg, px.magassag, racs.oszlop)
  expect([mert.oszlop, mert.sor]).toEqual([racs.oszlop, racs.sor])
  const tarolt = honlapRGBA()
  const rossz: string[] = []
  for (let i = 0; i < mert.oszlop * mert.sor; i++) {
    for (let k = 0; k < 3; k++) {
      const d = Math.abs(tarolt[i * 4 + k] - mert.rgb[i * 3 + k])
      if (d > TURES) rossz.push(`block ${Math.floor(i / mert.oszlop)},${i % mert.oszlop} channel ${k}: stored ${tarolt[i * 4 + k]}, measured ${mert.rgb[i * 3 + k]}`)
    }
  }
  expect(rossz, 'the table in src/content/mintak.ts is not this picture: run `node scripts/mintak-epit.mjs`').toEqual([])
})

// The works station's pictures (src/content/munka-mintak.ts): the same measurement, one table per work.
for (const munka of MUNKA_KEPEK) {
  test(`the stored block means of the works station's ${munka.id} picture are its pixels`, async ({ page }) => {
    const px = await kepPixelek(page, munka.utvonal)
    expect([px.szelesseg, px.magassag]).toEqual([munka.szelesseg, munka.magassag])
    const mert = blokkAtlag(px.rgba, px.szelesseg, px.magassag, munka.racs.oszlop)
    expect([mert.oszlop, mert.sor]).toEqual([munka.racs.oszlop, munka.racs.sor])
    const tarolt = munkaRGB(munka)
    const rossz: string[] = []
    for (let i = 0; i < tarolt.length; i++) {
      if (Math.abs(tarolt[i] - mert.rgb[i]) > TURES) rossz.push(`block ${Math.floor(i / 3 / mert.oszlop)},${Math.floor(i / 3) % mert.oszlop} channel ${i % 3}: stored ${tarolt[i]}, measured ${mert.rgb[i]}`)
    }
    expect(rossz, 'the table in src/content/munka-mintak.ts is not this picture: run `node scripts/mintak-epit.mjs`').toEqual([])
  })
}

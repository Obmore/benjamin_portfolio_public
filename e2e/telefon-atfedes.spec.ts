import { expect, test } from '@playwright/test'

// The opening's four pair keys (Website / Order / Manual / Machine data) on a phone: no label runs out of its key. The English "Machine data" was wider than a quarter of the row at 320-430 px and its last
// letters sat outside the key's border (owner's overlap sweep 2026-12-08). Numbers, not pixels: the text's right edge against the key's border (1.5 px) plus 2 px of air. Both languages, the plain page.
const SZELESSEGEK = [320, 340, 360, 390, 430, 600, 768]

for (const oldal of ['/', '/en/']) {
  test(`pair keys: no label leaves its key (${oldal})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const w of SZELESSEGEK) {
      await page.setViewportSize({ width: w, height: 800 })
      await page.goto(oldal)
      const meres = await page.evaluate(() => {
        const sor = document.querySelector<HTMLElement>('.keys')!
        const sorR = sor.getBoundingClientRect()
        return {
          sorKint: sorR.right - sor.parentElement!.getBoundingClientRect().right,
          dokSzeles: document.documentElement.scrollWidth - innerWidth,
          kulcsok: [...sor.querySelectorAll<HTMLElement>('.key-gomb')].map((k) => {
            const szoveg = [...k.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)!
            const rg = document.createRange()
            rg.selectNodeContents(szoveg)
            return { cimke: k.textContent ?? '', kint: rg.getBoundingClientRect().right - (k.getBoundingClientRect().right - parseFloat(getComputedStyle(k).borderRightWidth) - 2) }
          }),
        }
      })
      expect(meres.kulcsok).toHaveLength(4)
      for (const k of meres.kulcsok) expect(k.kint, `${k.cimke} at ${w} px`).toBeLessThanOrEqual(0)
      expect(meres.sorKint, `key row at ${w} px`).toBeLessThanOrEqual(0.5)
      expect(meres.dokSzeles, `page width at ${w} px`).toBeLessThanOrEqual(0)
    }
  })
}

// A text link that wraps onto a second line keeps its underline bar under the last line (the bar sits 8 px above the foot of the link's box: it ran through the second line of the English
// "Digital machine manual for machine manufacturers" and of the other long links on the English works and packages pages). Numbers: the bar's top against the last text line's bottom.
const LINK_OLDALAK = ['/munkaim/', '/en/works/', '/en/packages/']

for (const oldal of LINK_OLDALAK) {
  test(`wrapped text links: the underline stays under the last line (${oldal})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    let tordelt = 0
    for (const w of [320, 360, 390]) {
      await page.setViewportSize({ width: w, height: 800 })
      await page.goto(oldal)
      await page.evaluate(() => document.fonts.ready)
      const linkek = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('a.lnk, button.lnk')]
          .filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display === 'inline-flex')
          .map((e) => {
            const sorok = new Set<number>()
            let utolso = 0
            const bejaro = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
            for (let n = bejaro.nextNode(); n; n = bejaro.nextNode()) {
              if (!n.nodeValue?.trim() || (n.parentElement && n.parentElement.closest('.sr'))) continue
              const rg = document.createRange()
              rg.selectNodeContents(n)
              for (const r of rg.getClientRects()) {
                if (r.width < 2 || r.height < 2) continue
                sorok.add(Math.round(r.top))
                utolso = Math.max(utolso, r.bottom)
              }
            }
            const doboz = e.getBoundingClientRect()
            return { szoveg: (e.textContent ?? '').trim().slice(0, 40), sorok: sorok.size, savTeteje: doboz.bottom - 8 - 2, utolsoSorAlja: utolso }
          })
          .filter((l) => l.sorok >= 2),
      )
      tordelt += linkek.length
      for (const l of linkek) expect(l.savTeteje, `${oldal} at ${w} px: "${l.szoveg}" (${l.sorok} lines) has its underline under the last line`).toBeGreaterThanOrEqual(l.utolsoSorAlja - 0.5)
    }
    // the check has teeth only where a link really wraps: the English pages do (320-390 px), the Hungarian /munkaim/ does at 320
    expect(tordelt, `a wrapped text link was found on ${oldal}`).toBeGreaterThan(0)
  })
}

// The page side of the world chapter games (docs/brief/4-jatekos-reteg.md §2, §4.2 and §4.4, the Honlap and Kapcsolat games): each game's native control in its panel and the sentence it writes.
// The page owns the words, so the sentence never waits for the world; it talks to the world only through the event of src/site/jatek-esemeny.ts, imports
// nothing from src/vilag/ and nothing from src/content/, so its bundle carries no sample data.
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'

function egeszek(s: string | undefined): number[] | null {
  if (!s) return null
  const db = s.trim().split(/\s+/)
  if (db.length === 0 || db[0] === '') return null
  const ki: number[] = []
  for (const r of db) {
    const n = Number(r)
    if (!Number.isInteger(n)) return null
    ki.push(n)
  }
  return ki
}

function honlap(): void {
  const doboz = document.querySelector<HTMLElement>('[data-jatek="honlap"]')
  if (!doboz) return
  const gomb = doboz.querySelector<HTMLButtonElement>('button')
  const kimenet = doboz.querySelector<HTMLOutputElement>('output')
  const keret = doboz.querySelector<HTMLElement>('.vf-kep-keret')
  const reszlet = doboz.querySelector<HTMLDetailsElement>('details')
  if (!gomb || !kimenet || !keret || !reszlet) return
  const x = egeszek(doboz.dataset.x)
  const y = egeszek(doboz.dataset.y)
  const sorrend = egeszek(doboz.dataset.sorrend)
  const sablon = kimenet.dataset.sablon
  if (!x || !y || !sorrend || x.length < 2 || y.length < 2 || sorrend.length === 0 || !sablon) return
  const oszlop = x.length - 1
  const sor = y.length - 1
  const w = x[oszlop]
  const h = y[sor]
  if (w <= 0 || h <= 0) return
  if (matchMedia('(min-width: 700px)').matches) reszlet.open = true
  const mutat = (i: number | null): void => {
    if (i === null) {
      kimenet.textContent = ''
      keret.hidden = true
      return
    }
    const r = Math.floor(i / oszlop)
    const c = i % oszlop
    const x0 = x[c]
    const x1 = x[c + 1]
    const y0 = y[r]
    const y1 = y[r + 1]
    const ertekek: Record<string, number> = { sor: r + 1, oszlop: c + 1, x0, x1: x1 - 1, y0, y1: y1 - 1 }
    kimenet.textContent = sablon.replace(/\{(\w+)\}/g, (_, nev: string) => String(ertekek[nev] ?? ''))
    keret.hidden = false
    keret.style.left = `${(x0 / w) * 100}%`
    keret.style.top = `${(y0 / h) * 100}%`
    keret.style.width = `${((x1 - x0) / w) * 100}%`
    keret.style.height = `${((y1 - y0) / h) * 100}%`
  }
  let k = 0
  gomb.addEventListener('click', () => {
    const i = sorrend[k % sorrend.length]
    k += 1
    if (i < 0 || i >= oszlop * sor) return
    mutat(i)
    document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'honlap', i, forras: 'lap' } }))
  })
  document.addEventListener(JATEK_ESEMENY, (e: Event) => {
    const d = (e as CustomEvent<JatekEsemeny>).detail
    if (!d || d.forras !== 'vilag' || d.jatek !== 'honlap') return
    if (d.i !== null && (typeof d.i !== 'number' || !Number.isInteger(d.i) || d.i < 0 || d.i >= oszlop * sor)) return
    mutat(d.i)
  })
}

/** Wires the Kapcsolat game (docs/brief/4-jatekos-reteg.md 4.4): highlights the real mail link for 2 s when the world replays the address. */
function kapcsolat(): void {
  const link = document.querySelector<HTMLAnchorElement>('#kapcsolat .cmz-linkek a[data-esemeny="email"]')
  if (!link) return
  let ido: number | undefined
  document.addEventListener(JATEK_ESEMENY, (e: Event) => {
    const d = (e as CustomEvent<JatekEsemeny>).detail
    if (!d || d.forras !== 'vilag' || d.jatek !== 'kapcsolat') return
    if (ido !== undefined) window.clearTimeout(ido)
    link.classList.add('vf-kiemelt')
    ido = window.setTimeout(() => {
      link.classList.remove('vf-kiemelt')
      ido = undefined
    }, 2000)
  })
}

for (const indit of [honlap, kapcsolat]) {
  try {
    indit()
  } catch {
    // each panel keeps its static default fact when its wiring fails
  }
}

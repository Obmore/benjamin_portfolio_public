// The page side of the world chapter games (docs/brief/4-jatekos-reteg.md §2, §4.1, §4.3 and §4.4, the Gépadat, Évek and Kapcsolat games): each game's native control in its panel and the sentence it writes.
// The page owns the words, so the sentence never waits for the world; it talks to the world only through the event of src/site/jatek-esemeny.ts, imports
// nothing from src/vilag/, and from src/content/ only the dependency-free formatter, so its bundle carries no sample data (the range carries the values).
import { gepadatAdatOlvas, gepadatOlvasat } from '../../content/gepadat-olvasat.ts'
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'

function gepadat(): void {
  const doboz = document.querySelector<HTMLElement>('[data-jatek="gepadat"]')
  if (!doboz) return
  const csuszka = doboz.querySelector<HTMLInputElement>('input[type="range"]')
  const kimenet = doboz.querySelector<HTMLOutputElement>('output')
  if (!csuszka || !kimenet) return
  const adat = gepadatAdatOlvas(csuszka.dataset.ertekek, csuszka.dataset.kezdet)
  if (!adat) return
  const alap = csuszka.defaultValue
  const ir = (): void => {
    const i = csuszka.valueAsNumber
    const ertek = adat.ertekek[i]
    if (ertek === undefined) return
    const szoveg = gepadatOlvasat(i, ertek, adat.kezdetPerc)
    if (csuszka.getAttribute('aria-valuetext') !== szoveg) csuszka.setAttribute('aria-valuetext', szoveg)
    if (kimenet.textContent !== szoveg) kimenet.textContent = szoveg
  }
  csuszka.addEventListener('input', () => {
    ir()
    document.dispatchEvent(
      new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, {
        detail: { jatek: 'gepadat', i: csuszka.valueAsNumber, forras: 'lap' },
      }),
    )
  })
  document.addEventListener(JATEK_ESEMENY, (e: Event) => {
    const d = (e as CustomEvent<JatekEsemeny>).detail
    if (!d || d.forras !== 'vilag' || d.jatek !== 'gepadat') return
    if (d.i !== null && !Number.isInteger(d.i)) return
    if (d.elonezet === true) {
      // a mouse resting on the ribbon: the output names that minute; the range keeps the pin (a hover is not a choice), and the end of the hover gives the range's own reading back
      const ertek = d.i === null ? undefined : adat.ertekek[d.i]
      if (d.i === null || ertek === undefined) {
        ir()
        return
      }
      const szoveg = gepadatOlvasat(d.i, ertek, adat.kezdetPerc)
      if (kimenet.textContent !== szoveg) kimenet.textContent = szoveg
      return
    }
    csuszka.value = d.i === null ? alap : String(d.i)
    ir()
  })
}

/** The Évek range and the years table rows, docs/brief/4-jatekos-reteg.md 4.3: the range or a row under a mouse highlights a row and tells the world; the world's choice sets the range and its output. */
function evek(): void {
  const doboz = document.querySelector<HTMLElement>('[data-jatek="evek"]')
  const csuszka = doboz?.querySelector<HTMLInputElement>('input[type="range"]')
  const kimenet = doboz?.querySelector<HTMLOutputElement>('output')
  const panel = doboz?.closest('[data-vilag-megallo]')
  if (!doboz || !csuszka || !kimenet || !panel) return
  const sorok = Array.from(panel.querySelectorAll<HTMLTableRowElement>('.vf-evek tbody tr'))
  const nyers: unknown = JSON.parse(csuszka.dataset.szovegek ?? '[]')
  if (!Array.isArray(nyers) || nyers.length !== sorok.length + 1 || !nyers.every((s): s is string => typeof s === 'string')) return
  const szovegek: readonly string[] = nyers
  /** The row under a mouse; it wins over the range while it rests. */
  let mutatott: number | null = null
  const valasztott = (): number | null => (csuszka.valueAsNumber > 0 ? csuszka.valueAsNumber - 1 : null)
  const jelol = (i: number | null): void => {
    sorok.forEach((sor, k) => {
      if (k === i) {
        if (!sor.hasAttribute('data-kiemelt')) sor.setAttribute('data-kiemelt', '')
      } else if (sor.hasAttribute('data-kiemelt')) {
        sor.removeAttribute('data-kiemelt')
      }
    })
  }
  const ir = (): void => {
    const szoveg = szovegek[csuszka.valueAsNumber]
    if (typeof szoveg === 'string') {
      if (csuszka.getAttribute('aria-valuetext') !== szoveg) csuszka.setAttribute('aria-valuetext', szoveg)
      // the visible copy of the value text: a lane chosen in the world shows here while the table stays closed (no disclosure opens, no focus moves)
      if (kimenet.textContent !== szoveg) kimenet.textContent = szoveg
    }
    jelol(mutatott ?? valasztott())
  }
  const kuld = (i: number | null): void => {
    document.dispatchEvent(
      new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, {
        detail: { jatek: 'evek', i, forras: 'lap' },
      }),
    )
  }
  csuszka.addEventListener('input', () => {
    ir()
    kuld(mutatott ?? valasztott())
  })
  sorok.forEach((sor, k) => {
    sor.addEventListener('pointerenter', (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mutatott = k
      ir()
      kuld(k)
    })
    sor.addEventListener('pointerleave', (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || mutatott !== k) return
      mutatott = null
      ir()
      kuld(valasztott())
    })
  })
  document.addEventListener(JATEK_ESEMENY, (e: Event) => {
    const d = (e as CustomEvent<JatekEsemeny>).detail
    if (!d || d.forras !== 'vilag' || d.jatek !== 'evek') return
    if (d.i !== null && (typeof d.i !== 'number' || !Number.isInteger(d.i) || d.i < 0 || d.i >= sorok.length)) return
    csuszka.value = String(d.i === null ? 0 : d.i + 1)
    ir()
  })
}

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

for (const indit of [gepadat, honlap, evek, kapcsolat]) {
  try {
    indit()
  } catch {
    // each panel keeps its static default fact when its wiring fails
  }
}

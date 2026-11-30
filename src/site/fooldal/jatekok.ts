// The page side of the world chapter games (docs/brief/4-jatekos-reteg.md §2, §4.1 and §4.3, the Gépadat and Évek games): each game's native control in its panel and the sentence it writes.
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
    csuszka.value = d.i === null ? alap : String(d.i)
    ir()
  })
}

/** The Évek range and the years table rows, docs/brief/4-jatekos-reteg.md 4.3: the range or a row under a mouse highlights a row and tells the world; the world's choice sets the range. */
function evek(): void {
  const doboz = document.querySelector<HTMLElement>('[data-jatek="evek"]')
  const csuszka = doboz?.querySelector<HTMLInputElement>('input[type="range"]')
  const panel = doboz?.closest('[data-vilag-megallo]')
  if (!doboz || !csuszka || !panel) return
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
    if (typeof szoveg === 'string' && csuszka.getAttribute('aria-valuetext') !== szoveg) {
      csuszka.setAttribute('aria-valuetext', szoveg)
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

for (const indit of [gepadat, evek]) {
  try {
    indit()
  } catch {
    // each panel keeps its static default fact when its wiring fails
  }
}

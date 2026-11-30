// The page side of the world chapter games (docs/brief/4-jatekos-reteg.md §2 and §4.1): each game's native control in its panel and the sentence it writes.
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

try {
  gepadat()
} catch {
  // the panel keeps its static default fact
}

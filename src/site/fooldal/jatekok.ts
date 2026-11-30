// The page side of the world chapter games (docs/brief/4-jatekos-reteg.md §2 and §4.1): each game's native control in its panel and the sentence it writes.
// The page owns the words, so the sentence never waits for the world; it talks to the world only through the event of src/site/jatek-esemeny.ts and imports
// nothing from src/vilag/ or src/content/ (the readouts are built into the page with the control).
import { JATEK_ESEMENY, type JatekEsemeny } from '../jatek-esemeny.ts'

function gepadat(): void {
  const doboz = document.querySelector<HTMLElement>('[data-jatek="gepadat"]')
  if (!doboz) return
  const csuszka = doboz.querySelector<HTMLInputElement>('input[type="range"]')
  const kimenet = doboz.querySelector<HTMLOutputElement>('output')
  if (!csuszka || !kimenet) return
  const nyers: unknown = JSON.parse(csuszka.dataset.olvasatok ?? '[]')
  if (!Array.isArray(nyers) || !nyers.every((s): s is string => typeof s === 'string')) return
  const olvasatok: readonly string[] = nyers
  const alap = csuszka.defaultValue
  const ir = (): void => {
    const szoveg = olvasatok[csuszka.valueAsNumber]
    if (typeof szoveg !== 'string') return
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

// English twin of ../gepadat-olvasat.ts: the decimal point instead of the decimal comma ("7:42 · 52.3 °C"). Dependency-free, like the original.

const NBSP = '\u{a0}'

/** The unit of the spindle temperature as the demo prints it. */
export const GEPADAT_EGYSEG = '°C'

/** The decimal point and the true minus sign of the English page's numbers (the Hungarian demo prints "51,5"). */
export const szam = (x: number): string => x.toFixed(1).replace('-', '\u{2212}')

/** A demo minute counted from midnight, as the demo's own clock prints it ("6:00"): the same 24-hour clock in both languages. */
export const percOra = (perc: number): string => `${Math.floor(perc / 60) % 24}:${String(perc % 60).padStart(2, '0')}`

/** Formats the readout for minute offset `i` and reading `ertek`, starting from `kezdetPerc` ("7:42 · 52.3 °C"). */
export function gepadatOlvasat(i: number, ertek: number, kezdetPerc: number): string {
  return `${percOra(kezdetPerc + i)} \u{b7} ${szam(ertek)}${NBSP}${GEPADAT_EGYSEG}`
}

// Shared formatter and data-attribute helpers for the Gépadat spindle-temperature readouts.
// Dependency-free (imports nothing) so the home page's browser module can format readouts without bundling sample data.

const NBSP = '\u{a0}'

/** The unit of the spindle temperature as the demo prints it. */
export const GEPADAT_EGYSEG = '°C'

/** The decimal comma and the true minus sign of the site's numbers (the demo prints "51,5"). */
export const szam = (x: number): string => x.toFixed(1).replace('.', ',').replace('-', '\u{2212}')

/** A demo minute counted from midnight as the demo's own clock prints it ("6:00"). */
export const percOra = (perc: number): string => `${Math.floor(perc / 60) % 24}:${String(perc % 60).padStart(2, '0')}`

/** Formats the Gépadat readout for minute offset `i` and reading `ertek`, starting from `kezdetPerc` ("7:42 · 52,3 °C"). */
export function gepadatOlvasat(i: number, ertek: number, kezdetPerc: number): string {
  return `${percOra(kezdetPerc + i)} \u{b7} ${szam(ertek)}${NBSP}${GEPADAT_EGYSEG}`
}

/** Builds the range input's `data-ertekek` and `data-kezdet` attributes from the series values and start minute. */
export function gepadatAdatok(ertekek: readonly number[], kezdetPerc: number): { 'data-ertekek': string; 'data-kezdet': string } {
  return {
    'data-ertekek': ertekek.map((v) => String(Number(v.toFixed(1)))).join(' '),
    'data-kezdet': String(kezdetPerc),
  }
}

/** Parses the range input's `data-ertekek` and `data-kezdet` attributes back into numbers, or returns null if invalid. */
export function gepadatAdatOlvas(ertekek: string | undefined, kezdet: string | undefined): { ertekek: number[]; kezdetPerc: number } | null {
  if (ertekek === undefined || kezdet === undefined || !/^\d+$/.test(kezdet)) return null
  const tokenek = ertekek.split(' ')
  if (!tokenek.every((t) => /^-?\d+(?:\.\d)?$/.test(t))) return null
  return { ertekek: tokenek.map(Number), kezdetPerc: Number(kezdet) }
}

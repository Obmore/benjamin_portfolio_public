// The arithmetic of the measurement chain on the engineering page (src/site/asztal/Lanc.tsx draws it at build time, src/site/lanc-futtat.ts runs it in the browser): a temperature becomes a Modbus RTU
// message, the message is checked and read back, and the interface decides about the alarm. Pure functions, no DOM: the page's first picture and the running one come from the same code, and
// scripts/lanc.test.mjs checks it against the protocol's own published check value.
// The motor and its temperature are made up (the page says so); the message format, the CRC-16 and the alarm's two limits are real computations.

/** The alarm starts above the first and ends only below the second (hysteresis), so a value that hovers at the limit does not switch it on and off. */
export const HATAR = 70
export const VISSZA = 68
/** What the slider can set, and the chart's own range. */
export const MIN = 20
export const MAX = 95
/** The number of samples on the chart. */
export const HOSSZ = 60

/** CRC-16/MODBUS: polynomial 0xA001 (reflected 0x8005), start 0xFFFF; the message carries its low byte first. */
export function crc16(bajtok: readonly number[]): number {
  let crc = 0xffff
  for (const b of bajtok) {
    crc ^= b
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1
  }
  return crc
}

/** The slave's answer to "read one register": address 1, function 3, two data bytes, the value in tenths of a degree (high byte first), the CRC. */
export function uzenet(fok: number): number[] {
  const t = Math.round(fok * 10) & 0xffff
  const torzs = [0x01, 0x03, 0x02, t >> 8, t & 0xff]
  const crc = crc16(torzs)
  return [...torzs, crc & 0xff, crc >> 8]
}

/** The master's question before that answer: address 1, function 3, from register 0, one register, the CRC. */
export const KERES: readonly number[] = (() => {
  const torzs = [0x01, 0x03, 0x00, 0x00, 0x00, 0x01]
  const crc = crc16(torzs)
  return [...torzs, crc & 0xff, crc >> 8]
})()

export interface Olvasott {
  /** The value in the two data bytes, as a signed 16-bit number of tenths. */
  nyers: number
  fok: number
  /** The check sum computed from the first five bytes, and the one that came, each as [low, high] like in the message. */
  szamolt: [number, number]
  kapott: [number, number]
  egyezik: boolean
  /** Address, function and length are the ones asked for: a master checks these whatever the check sum says. */
  valasz: boolean
}

export function olvas(b: readonly number[]): Olvasott {
  const crc = crc16(b.slice(0, 5))
  const elojeles = ((b[3]! << 8) | b[4]!) << 16 >> 16
  const szamolt: [number, number] = [crc & 0xff, crc >> 8]
  const kapott: [number, number] = [b[5]!, b[6]!]
  return { nyers: elojeles, fok: elojeles / 10, szamolt, kapott, egyezik: szamolt[0] === kapott[0] && szamolt[1] === kapott[1], valasz: b[0] === 0x01 && b[1] === 0x03 && b[2] === 0x02 }
}

export const hex = (n: number): string => n.toString(16).toUpperCase().padStart(2, '0')
export const hexSor = (b: readonly number[]): string => b.map(hex).join(' ')
/** One bit of one byte, 7 (the highest) to 0. */
export const bit = (bajt: number, n: number): boolean => ((bajt >> n) & 1) === 1

export interface Minta {
  fok: number
  riaszt: boolean
  /** `jo`: read; `eldobva`: not accepted, the last good value stays; `hamis`: accepted without a check, and it is not what the machine sent. */
  sors: 'jo' | 'eldobva' | 'hamis'
  /** How many messages ago the shown value came: 0 is fresh. From `ELAVULT` on, the interface no longer says that all is well. */
  regi: number
}
export interface Allapot {
  minta: Minta[]
  uzenet: number
  eldobva: number
  hamis: number
}

/** After this many dropped messages in a row the shown value is no longer trusted: "no fresh data" stands in the place of the state. An old value beside "all right" would be the dangerous fault. */
export const ELAVULT = 3

/** The interface takes one message: what the check lets through becomes the value, and the alarm follows with its two limits. `valodi` is what the machine sent (the demo knows it, the program does not). */
export function fogad(a: Allapot, bajtok: readonly number[], ellenoriz: boolean, valodi: number): Allapot {
  const o = olvas(bajtok)
  const elozo = a.minta.at(-1)
  const elfogad = o.valasz && (o.egyezik || !ellenoriz)
  const fok = elfogad ? o.fok : (elozo?.fok ?? o.fok)
  const regi = elfogad ? 0 : (elozo?.regi ?? 0) + 1
  const sors = !elfogad ? 'eldobva' : Math.round(valodi * 10) === o.nyers ? 'jo' : 'hamis'
  const riaszt = fok > HATAR || (elozo?.riaszt === true && fok >= VISSZA)
  return {
    minta: [...a.minta, { fok, riaszt, sors, regi } as Minta].slice(-HOSSZ),
    uzenet: a.uzenet + 1,
    eldobva: a.eldobva + (sors === 'eldobva' ? 1 : 0),
    hamis: a.hamis + (sors === 'hamis' ? 1 : 0),
  }
}

/** A motor follows its load slowly: each message comes a step nearer to what is set, with a small ripple. */
export const lepes = (most: number, cel: number, n: number): number => Math.round((most + (cel - most) * 0.22 + Math.sin(n * 1.7) * 0.18 + Math.sin(n * 0.61) * 0.14) * 10) / 10

/** The chart as the page first shows it: the last minute of a motor that ran hot once and cooled down, so the alarm's start and end can be read off without touching anything. */
export function kezdet(): { a: Allapot; fok: number } {
  let a: Allapot = { minta: [], uzenet: 0, eldobva: 0, hamis: 0 }
  let fok = 46
  for (let n = 0; n < HOSSZ; n++) {
    fok = lepes(fok, n < 14 ? 48 : n < 30 ? 76 : 52, n)
    a = fogad(a, uzenet(fok), true, fok)
  }
  return { a: { ...a, uzenet: 0 }, fok }
}

/** The chart's box, in drawing units. */
export const RAJZ = { sz: 600, m: 240 }
const x = (i: number): number => (i / (HOSSZ - 1)) * RAJZ.sz
/** A value's height on the chart; a value outside the range stands at the edge. */
export const y = (fok: number): number => Math.round((1 - (Math.min(MAX + 2, Math.max(MIN - 2, fok)) - MIN + 2) / (MAX - MIN + 4)) * RAJZ.m * 10) / 10

/** The path of the readings, the path of the held value (dropped messages: nothing was measured there), the hatched stretches of the alarm, and the marks of the dropped messages. */
export function gorbe(minta: readonly Minta[]): { vonal: string; tartott: string; riasztas: string; eldobott: string } {
  const tol = HOSSZ - minta.length
  const X = (i: number) => Math.round(x(tol + i) * 10) / 10
  let vonal = ''
  let tartott = ''
  let riasztas = ''
  let eldobott = ''
  let kezd = -1
  minta.forEach((m, i) => {
    if (m.regi > 0 && i > 0) tartott += `M${X(i - 1)} ${y(minta[i - 1]!.fok)}H${X(i)}`
    vonal += i === 0 || m.regi > 0 ? `M${X(i)} ${y(m.fok)}` : m.fok === minta[i - 1]!.fok ? `H${X(i)}` : `L${X(i)} ${y(m.fok)}`
    if (m.sors === 'eldobva') eldobott += `M${X(i)} ${RAJZ.m}v-16`
    if (m.riaszt && kezd < 0) kezd = i
    if (kezd >= 0 && (!m.riaszt || i === minta.length - 1)) {
      riasztas += `M${X(kezd)} 0H${X(i)}V${RAJZ.m}H${X(kezd)}Z`
      kezd = -1
    }
  })
  return { vonal, tartott, riasztas, eldobott }
}

/** The motor's cooling ribs light up like a level gauge: one rib per 6.25 °C from 20 °C, so the eighth is full exactly at the limit. */
export const BORDA = 12
export const bordak = (fok: number): number => Math.max(0, Math.min(BORDA, Math.floor((fok - MIN) / ((HATAR - MIN) / 8))))

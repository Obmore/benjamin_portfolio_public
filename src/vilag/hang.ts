// Optional sound: off until the visitor presses the key (a browser requires that gesture anyway), and no audio file: every note is made in code. A kalimba. While the camera travels it plucks a
// soft note of a pentatonic scale every so often; the note is the TRUE value under the camera (the same depth always gives the same note, and a pentatonic scale never clashes with itself), a faster
// move plucks more often and a little harder, and a world that stands still is silent: the sound is the visitor's reading, not a soundtrack. Nothing runs between two notes (no oscillator is left
// playing), so a still world costs the audio thread nothing.
import { ELSO_SZAKASZ } from './idovonal.ts'
import { korl } from './matek.ts'

/** Major pentatonic, semitones above the root. */
const FOK = [0, 2, 4, 7, 9] as const
/** The root: D3. */
const ALAP_HZ = 146.83
/** The kalimba plays the scale one octave above `hangNota`: its tines are small and a laptop speaker has nothing to say below 200 Hz. */
const OKTAV = 2

/** The note for a value's place between the series' minimum and maximum (0..1): the step on the ten-step scale and its frequency in Hz. Pure and deterministic. */
export function hangNota(vn: number): { lepcso: number; hz: number } {
  const lepcso = Math.min(9, Math.max(0, Math.round(vn * 9)))
  const fok = FOK[lepcso % 5] + 12 * Math.floor(lepcso / 5)
  return { lepcso, hz: ALAP_HZ * 2 ** (fok / 12) }
}

/** The road the camera travels between two notes, in route units (a wheel notch is 0.028): a slow drift plucks about twice a second, a fast flick as often as `KOZ` allows. */
const LEPES = 0.016
/** At least this many seconds between two notes. */
const KOZ = 0.095
/** At most this many notes ring at the same time. */
const MAX_HANG = 7
/** Below this speed (1 = the first scene's own speed) the world counts as still and plucks nothing. */
const NYUGALOM = 0.035
/** The master level: matched in loudness to the sound this one replaced (about -28 LUFS over a scripted scroll), measured offline. */
const SZINT = 0.265

/** How hard a note is plucked for a camera speed (0..1): never below a soft touch, never above full. Pure. */
export function pengetesEro(mozgas: number): number {
  return 0.28 + 0.72 * korl(mozgas / 0.75, 0, 1)
}

/** Decides when a note is due (pure: no audio). The road travelled is counted from the camera's speed; one note is due per `LEPES` of road, never faster than `KOZ`, never above `MAX_HANG` ringing. */
export class Lepteto {
  private ut = 0
  private utolsoUt = 0
  private utolsoHang = -1

  /** dt: seconds since the last call; mozgas: camera speed over the first scene's speed (0..1); t: the audio clock in seconds; szolo: notes still ringing. True when a note is due now. */
  lep(dt: number, mozgas: number, t: number, szolo: number): boolean {
    this.ut += mozgas * ELSO_SZAKASZ * dt
    if (mozgas < NYUGALOM) {
      this.utolsoUt = this.ut // road the camera crawled while settling plucks nothing and is not saved up
      return false
    }
    let db = 0
    while (this.ut - this.utolsoUt >= LEPES && db < 3) {
      this.utolsoUt += LEPES
      db++
    }
    if (!db || t - this.utolsoHang < KOZ || szolo >= MAX_HANG) return false
    this.utolsoHang = t
    return true
  }
}

/** A small seeded random source, so that the tiny variations of a take are the same on every visit. */
function veletlen(mag: number): () => number {
  let a = mag >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A small room for the notes to ring in: decaying stereo noise that darkens as it fades. Made once, a few milliseconds of work. */
function szoba(ctx: AudioContext): AudioBuffer {
  const mp = ctx.sampleRate
  const n = Math.floor(mp * 2.2)
  const buf = ctx.createBuffer(2, n, mp)
  const r = veletlen(77)
  const elo = Math.floor(mp * 0.012)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let y = 0
    for (let i = elo; i < n; i++) {
      const t = (i - elo) / mp
      const x = (r() * 2 - 1) * Math.exp(-t / 0.75)
      y += (0.5 * Math.exp(-t / 0.7) + 0.05) * (x - y)
      d[i] = y
    }
  }
  return buf
}

/** One second of white noise: the thumb's click at the start of every note is a few milliseconds of it. */
function zaj(ctx: AudioContext): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = buf.getChannelData(0)
  const r = veletlen(91)
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1
  return buf
}

interface Lanc {
  ctx: AudioContext
  /** Every note goes to `dry`, and through the room (`send`) as well. */
  dry: GainNode
  send: GainNode
  master: GainNode
  zaj: AudioBuffer
}

export class Hang {
  /** The key is on: the world is allowed to make sound. */
  on = false
  private lanc: Lanc | null = null
  private readonly lepteto = new Lepteto()
  private readonly r = veletlen(1234)
  /** When each ringing note ends (audio clock). */
  private elo: number[] = []
  private utolsoT = 0

  /** Starts (or resumes) the sound. Resolves false where the browser has no Web Audio or refuses. */
  async be(): Promise<boolean> {
    if (!this.lanc) {
      const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return false
      const ctx = new AC()
      const dry = ctx.createGain()
      const send = ctx.createGain()
      send.gain.value = 0.34
      const szobaCsomo = ctx.createConvolver()
      szobaCsomo.buffer = szoba(ctx)
      const master = ctx.createGain()
      master.gain.value = SZINT
      // a gentle safety limiter: the sound must never be able to hurt
      const komp = ctx.createDynamicsCompressor()
      komp.threshold.value = -20
      komp.knee.value = 12
      komp.ratio.value = 6
      komp.attack.value = 0.004
      komp.release.value = 0.25
      dry.connect(master)
      send.connect(szobaCsomo)
      szobaCsomo.connect(master)
      master.connect(komp)
      komp.connect(ctx.destination)
      this.lanc = { ctx, dry, send, master, zaj: zaj(ctx) }
    }
    try {
      await this.lanc.ctx.resume()
    } catch {
      return false
    }
    const { ctx, master } = this.lanc
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(SZINT, ctx.currentTime, 0.02)
    this.utolsoT = ctx.currentTime
    this.on = true
    return true
  }

  /** Fades to silence (notes still ringing are faded out with it) and stops making sound until the key is pressed again. */
  ki(): void {
    this.on = false
    this.elo = []
    if (this.lanc) {
      const { ctx, master } = this.lanc
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    }
  }

  /** The tab is hidden or the world closed: the audio clock stops (no sound, no wake-ups); `folytat` resumes it if the key is still on. */
  szuntet(): void {
    if (this.lanc && this.lanc.ctx.state === 'running') void this.lanc.ctx.suspend()
  }
  folytat(): void {
    if (this.on && this.lanc && this.lanc.ctx.state === 'suspended') void this.lanc.ctx.resume()
  }

  /** vn: the true value's place between the series' minimum and maximum (0..1); mozgas: how fast the visitor is moving (0..1). Call every frame. */
  hang(vn: number, mozgas: number): void {
    if (!this.on || !this.lanc) return
    const t = this.lanc.ctx.currentTime
    const dt = korl(t - this.utolsoT, 0, 0.1)
    this.utolsoT = t
    this.elo = this.elo.filter((veg) => veg > t)
    if (!this.lepteto.lep(dt, mozgas, t, this.elo.length)) return
    const n = hangNota(vn)
    const ero = pengetesEro(mozgas) * (1 + (this.r() - 0.5) * 0.1)
    this.elo.push(this.penget(this.lanc, t, n.hz * OKTAV, ero, (n.lepcso / 9 - 0.5) * 0.7))
  }

  /** One kalimba note: the tine's fundamental, its quick first overtone (the "tink"), a faint octave and the thumb's click, low-passed and panned by pitch (low left, high right). Returns when it has died away. */
  private penget(l: Lanc, t: number, hz: number, ero: number, pan: number): number {
    const { ctx } = l
    const veg = t + 2.6
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 4800
    lp.Q.value = 0.4
    // `csucs` at `t + att`, then dying away with time constant `tau`; the oscillator stops at `megall`
    const szal = (tipus: OscillatorType, f: number, csucs: number, att: number, tau: number, megall: number): void => {
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(csucs, t + att)
      g.gain.setTargetAtTime(0, t + att, tau)
      const o = ctx.createOscillator()
      o.type = tipus
      o.frequency.value = f
      o.connect(g)
      g.connect(lp)
      o.start(t)
      o.stop(megall)
    }
    szal('sine', hz * (1 + (this.r() - 0.5) * 0.004), ero * 0.3, 0.004, 0.34, veg)
    // a cantilever bar's first overtone is 6.27 times the fundamental and dies in a few hundredths of a second
    szal('sine', hz * 6.27, ero * 0.075, 0.002, 0.03, t + 0.4)
    szal('sine', hz * 2, ero * 0.05, 0.003, 0.16, t + 1.2)
    // the thumb: a few milliseconds of band-passed noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2600
    bp.Q.value = 0.9
    const gk = ctx.createGain()
    gk.gain.setValueAtTime(0.0001, t)
    gk.gain.linearRampToValueAtTime(ero * 0.035, t + 0.001)
    gk.gain.setTargetAtTime(0, t + 0.001, 0.005)
    const z = ctx.createBufferSource()
    z.buffer = l.zaj
    z.connect(bp)
    bp.connect(gk)
    gk.connect(lp)
    z.start(t, this.r() * 0.9, 0.05)
    const p = ctx.createStereoPanner()
    p.pan.value = korl(pan, -1, 1)
    lp.connect(p)
    p.connect(l.dry)
    p.connect(l.send)
    return veg
  }

  /** Frees the audio graph. */
  megsemmisit(): void {
    this.on = false
    this.elo = []
    if (this.lanc) {
      void this.lanc.ctx.close()
      this.lanc = null
    }
  }
}

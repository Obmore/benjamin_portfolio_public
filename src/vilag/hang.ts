// Optional sound: off until the visitor presses the key (a browser requires that gesture anyway), and no audio file: everything is made in code. One constant bed, a soft chord (D, A, E, F#
// of the D major pentatonic scale) that breathes. It does not follow the scroll or the data: it sounds the same whether the visitor moves or not. Nothing in it repeats audibly: its voices
// swell and fade at different slow rates, the filter opens and closes slowly, and every so often one of the upper voices glides to a neighbouring note of the scale. The slow motion is done by
// low-frequency oscillators wired to audio parameters (no script runs per frame); one timer, every few seconds, plans the next glides ahead on the audio clock. While the key is off, or the tab
// is hidden, the audio clock is suspended and the timer cleared, so the sound costs the page nothing.
/** The root: D3. */
const ALAP_HZ = 146.83
/** The master level: matched in loudness to the sound this replaced (-28 LUFS over a minute), measured offline. */
const SZINT = 0.0223
/** The fade-in and fade-out times (time constants of the master gain, seconds). */
const BE_TAU = 0.7
const KI_TAU = 0.25
/** The audio clock stops this long after the key goes off (the fade has ended by then). */
const LEALL_MS = 1600
/** The timer's period and how far ahead of the audio clock it plans (seconds). */
const TERV_MS = 4000
const ELORE = 14

/** Hz of a note `s` semitones above the root. */
export function szemitonHz(s: number): number {
  return ALAP_HZ * 2 ** (s / 12)
}

/** One voice of the chord: its note (semitones above D3), the range its level swells between and the swell's rate (Hz), and the waves it is made of (the second, if any, is a quiet triangle for warmth). */
interface SzolamLeiras {
  s: number
  lo: number
  hi: number
  f: number
  tip: readonly OscillatorType[]
}
/** A faint sub for headphones, then the chord from D4 up (a laptop speaker has little below 200 Hz). Voices 3, 4 and 5 are the ones that drift. */
const SZOLAMOK: readonly SzolamLeiras[] = [
  { s: 0, lo: 0.08, hi: 0.15, f: 0.043, tip: ['sine'] },
  { s: 12, lo: 0.5, hi: 0.62, f: 0.061, tip: ['sine', 'triangle'] },
  { s: 19, lo: 0.3, hi: 0.46, f: 0.083, tip: ['sine', 'triangle'] },
  { s: 26, lo: 0.1, hi: 0.3, f: 0.052, tip: ['sine', 'triangle'] },
  { s: 31, lo: 0.06, hi: 0.2, f: 0.071, tip: ['sine'] },
  { s: 28, lo: 0.0, hi: 0.24, f: 0.0217, tip: ['sine', 'triangle'] },
]
/** Index of the first drifting voice in `SZOLAMOK`. */
const ELSO_USZO = 3
/** The notes the drifting voices move among (semitones above D3: E5, F#5, A5, B5). */
export const FELSO = [26, 28, 31, 33] as const

/** The next glide (pure: no audio). `felso`: the notes the drifting voices hold now. Picks one voice and a new note for it (never its own, never a semitone away from another voice), and the seconds until the glide after this one. */
export function kovetkezoValtas(r: () => number, felso: readonly number[]): { i: number; s: number; mulva: number } {
  const i = Math.floor(r() * felso.length)
  const lehet = FELSO.filter((s) => s !== felso[i] && !felso.some((o, j) => j !== i && Math.abs(o - s) === 1))
  const s = lehet[Math.floor(r() * lehet.length)]
  return { i, s, mulva: 13 + r() * 13 }
}

/** A small seeded random source, so that the tiny variations of the bed are the same on every visit. */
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

/** A small room for the chord to sit in: decaying stereo noise that darkens as it fades. Made once, a few milliseconds of work. */
function szoba(ctx: AudioContext): AudioBuffer {
  const mp = ctx.sampleRate
  const n = Math.floor(mp * 2.8)
  const buf = ctx.createBuffer(2, n, mp)
  const r = veletlen(11)
  const elo = Math.floor(mp * 0.012)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let y = 0
    for (let i = elo; i < n; i++) {
      const t = (i - elo) / mp
      const x = (r() * 2 - 1) * Math.exp(-t / 1.0)
      y += (0.5 * Math.exp(-t / 0.7) + 0.05) * (x - y)
      d[i] = y
    }
  }
  return buf
}

interface Lanc {
  ctx: AudioContext
  master: GainNode
  /** The oscillators of each voice (the drifting voices' frequencies are what the timer moves). */
  szolamok: OscillatorNode[][]
}

export class Hang {
  /** The key is on: the world is allowed to make sound. */
  on = false
  private lanc: Lanc | null = null
  private readonly r = veletlen(11 * 977)
  /** The notes the drifting voices hold, and the audio time of the next glide. */
  private felso: number[] = [26, 31, 28]
  private kov = 0
  private terv: ReturnType<typeof setInterval> | null = null
  private leall: ReturnType<typeof setTimeout> | null = null

  /** Builds the whole bed: one graph, made on the first press and kept (the oscillators run only while the audio clock does). */
  private epit(ctx: AudioContext): Lanc {
    const r = this.r
    const t0 = ctx.currentTime
    const forrasok: OscillatorNode[] = []
    const oszc = (tipus: OscillatorType, hz: number, cel: AudioNode, detune: number): OscillatorNode => {
      const o = ctx.createOscillator()
      o.type = tipus
      o.frequency.value = hz
      o.detune.value = detune
      o.connect(cel)
      o.start(t0)
      forrasok.push(o)
      return o
    }
    /** Moves an audio parameter slowly between `lo` and `hi` (a slow sine, `f` Hz, from a random phase). A plain oscillator starts at phase 0, so the phase comes from a periodic wave. */
    const leng = (param: AudioParam, lo: number, hi: number, f: number): void => {
      const mely = ctx.createGain()
      param.value = (lo + hi) / 2
      mely.gain.value = (hi - lo) / 2
      const fazis = r() * 2 * Math.PI
      const o = ctx.createOscillator()
      o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, Math.sin(fazis)]), new Float32Array([0, Math.cos(fazis)]), { disableNormalization: true }))
      o.frequency.value = f
      o.start(t0)
      o.connect(mely)
      mely.connect(param)
    }

    const dry = ctx.createGain()
    const send = ctx.createGain()
    send.gain.value = 0.5
    const szobaCsomo = ctx.createConvolver()
    szobaCsomo.buffer = szoba(ctx)
    const master = ctx.createGain()
    master.gain.value = 0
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

    // the filter that softens the chord opens and closes slowly
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 0.3
    leng(lp.frequency, 1100, 2000, 0.031)
    lp.connect(dry)
    lp.connect(send)

    const szolamok = SZOLAMOK.map((h) => {
      const g = ctx.createGain()
      leng(g.gain, h.lo, h.hi, h.f)
      g.connect(lp)
      return h.tip.map((t, i) => {
        const kis = ctx.createGain()
        kis.gain.value = t === 'sine' ? 1 : 0.28
        kis.connect(g)
        return oszc(t, szemitonHz(h.s), kis, (i ? 1 : -1) * (3 + r() * 3))
      })
    })
    this.kov = t0 + 9 + r() * 6
    return { ctx, master, szolamok }
  }

  /** Plans every glide due before audio time `ig`: the voice's oscillators move to the new note over a few seconds. */
  tervez(ig: number): void {
    const l = this.lanc
    if (!l) return
    while (this.kov < ig) {
      const v = kovetkezoValtas(this.r, this.felso)
      this.felso[v.i] = v.s
      for (const o of l.szolamok[ELSO_USZO + v.i]) o.frequency.setTargetAtTime(szemitonHz(v.s), this.kov, 1.9)
      this.kov += v.mulva
    }
  }

  private indit(): void {
    if (this.terv || !this.lanc) return
    const ctx = this.lanc.ctx
    this.tervez(ctx.currentTime + ELORE)
    this.terv = setInterval(() => this.tervez(ctx.currentTime + ELORE), TERV_MS)
  }
  private megall(): void {
    if (this.terv) clearInterval(this.terv)
    this.terv = null
  }

  /** Starts (or resumes) the sound. Resolves false where the browser has no Web Audio or refuses. */
  async be(): Promise<boolean> {
    if (!this.lanc) {
      const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return false
      const ctx = new AC()
      this.lanc = this.epit(ctx)
    }
    if (this.leall) clearTimeout(this.leall)
    this.leall = null
    try {
      await this.lanc.ctx.resume()
    } catch {
      return false
    }
    const { ctx, master } = this.lanc
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(SZINT, ctx.currentTime, BE_TAU)
    this.indit()
    this.on = true
    return true
  }

  /** Fades to silence and stops the audio clock a moment later, until the key is pressed again. */
  ki(): void {
    this.on = false
    this.megall()
    if (this.leall) clearTimeout(this.leall)
    this.leall = null
    if (this.lanc) {
      const { ctx, master } = this.lanc
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0, ctx.currentTime, KI_TAU)
      this.leall = setTimeout(() => {
        this.leall = null
        if (!this.on && ctx.state === 'running') void ctx.suspend()
      }, LEALL_MS)
    }
  }

  /** The tab is hidden or the world closed: the audio clock stops (no sound, no wake-ups); `folytat` resumes it if the key is still on. */
  szuntet(): void {
    if (!this.on) return // a key that is off already has its own delayed stop
    this.megall()
    if (this.lanc && this.lanc.ctx.state === 'running') void this.lanc.ctx.suspend()
  }
  folytat(): void {
    if (this.on && this.lanc && this.lanc.ctx.state === 'suspended') {
      void this.lanc.ctx.resume()
      this.indit()
    }
  }

  /** Frees the audio graph. */
  megsemmisit(): void {
    this.on = false
    this.megall()
    if (this.leall) clearTimeout(this.leall)
    this.leall = null
    if (this.lanc) {
      void this.lanc.ctx.close()
      this.lanc = null
    }
  }
}

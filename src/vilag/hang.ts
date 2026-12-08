// Optional sound: off until the visitor presses the key (a browser requires that gesture anyway). One constant bed, a soft, dark "room tone": pink noise made in code, high-passed and low-passed twice,
// so almost nothing above 1.5 kHz is left and most of the energy sits between 110 and 700 Hz. Inside it one clean carrier, the site's own story in sound (a noisy signal in, a clean one out: the Jelvonal
// mark): a pure D3 (146.83 Hz) and its octave, sounding just about as loud as the noise around them, and whole-number multiples of one root, so they cannot beat. The sound does not follow the scroll or the
// data: it is the same whether the visitor moves or not. Nothing in it moves: the two tones never change pitch or level, there is no moving filter, no event, no timer and no per-frame script. Why: loudness
// first, then sharpness (2-4 kHz) and roughness or fluctuation (1-200 Hz amplitude modulation) are what make a sound unpleasant, and a steady sound disturbs less than a changing one (see the research note the
// owner was given on 2026-12-08). The slow fades keep the start and the stop soft. While the key is off, or the tab is hidden, the audio clock is suspended, so the sound costs the page nothing.
/** The master level: the room tone with its carrier is matched in loudness (about 1.5 sone, as loud as the plain room tone the owner chose on 2026-12-08), measured by rendering this class offline. */
const SZINT = 0.0518
/** The fade-in and fade-out times (time constants of the master gain, seconds): a slow start and a soft stop. */
const BE_TAU = 2.5
const KI_TAU = 0.6
/** The audio clock stops this long after the key goes off (seven time constants: the fade has ended by then). */
const LEALL_MS = 4200
/** The lengths of the two looping noises, seconds: coprime, so the combined pattern repeats only every 143 s. */
export const ZAJ_MP = [11, 13] as const
/** The cross-fade at each loop seam, seconds. */
const VARR_MP = 0.25
/** The carrier: the root, Hz (D3), and the multiples that sound with their level and start phase (radians, fixed, so the waveform is the same on every visit): 1 is the root, 2 its octave. Whole-number multiples of one root cannot beat. */
export const TON_ALAP_HZ = 146.83
export const TON_RESZEK = [
  [1, 1, 4.36],
  [2, 0.5, 5.01],
] as const
/** The carrier's level in front of the master: about the same power as the noise inside the 100 Hz band around D3 (tone-to-noise ratio about 0 dB, measured on the offline render), so the pitch is noticed but is no drone. */
const TON_SZINT = 0.068
/** The filters that make the noise dark: a high-pass, then a low-pass twice (24 dB per octave), Hz. */
const HP_HZ = 110
const LP_HZ = 700
const LP_Q = 0.55

/** A small seeded random source, so that the bed is the same on every visit. */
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

/** Makes `x` (n + fed samples) loop without a step: its first `fed` samples become an equal-power cross-fade into the `fed` samples that follow sample n - 1, so the sample after the last of the first n is the true continuation. Returns those n samples (x is changed). */
export function hurokba(x: Float32Array<ArrayBuffer>, n: number, fed: number): Float32Array<ArrayBuffer> {
  for (let i = 0; i < fed; i++) {
    const k = ((i + 0.5) / fed) * (Math.PI / 2)
    x[i] = x[i] * Math.sin(k) + x[n + i] * Math.cos(k)
  }
  return x.slice(0, n)
}

/** `n` samples of pink noise (Paul Kellet's filter) that loop without a step (`hurokba` over `fed` more samples). */
export function rozsaszin(n: number, fed: number, mag: number): Float32Array<ArrayBuffer> {
  const r = veletlen(mag)
  const x = new Float32Array(new ArrayBuffer((n + fed) * 4))
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  for (let i = 0; i < x.length; i++) {
    const w = r() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
  }
  return hurokba(x, n, fed)
}

interface Lanc {
  ctx: AudioContext
  master: GainNode
}

export class Hang {
  /** The key is on: the world is allowed to make sound. */
  on = false
  private lanc: Lanc | null = null
  private leall: ReturnType<typeof setTimeout> | null = null

  /** Builds the whole bed: one graph, made on the first press and kept (the sources run only while the audio clock does). */
  private epit(ctx: AudioContext): Lanc {
    const t0 = ctx.currentTime
    const master = ctx.createGain()
    master.gain.value = 0
    // a gentle safety limiter: the sound must never be able to hurt
    const komp = ctx.createDynamicsCompressor()
    komp.threshold.value = -20
    komp.knee.value = 12
    komp.ratio.value = 6
    komp.attack.value = 0.004
    komp.release.value = 0.25
    master.connect(komp)
    komp.connect(ctx.destination)

    // two stereo noises of different lengths (each channel its own noise), mixed: the pattern repeats only every 143 s
    const zaj = ctx.createGain()
    ZAJ_MP.forEach((mp, i) => {
      const n = Math.floor(ctx.sampleRate * mp)
      const buf = ctx.createBuffer(2, n, ctx.sampleRate)
      for (let c = 0; c < 2; c++) buf.copyToChannel(rozsaszin(n, Math.floor(ctx.sampleRate * VARR_MP), (3 + 2 * i) * 31 + c * 7919), c)
      const forras = ctx.createBufferSource()
      forras.buffer = buf
      forras.loop = true
      const g = ctx.createGain()
      g.gain.value = 0.5
      forras.connect(g)
      g.connect(zaj)
      forras.start(t0)
    })
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = HP_HZ
    hp.Q.value = Math.SQRT1_2
    zaj.connect(hp)
    let elozo: AudioNode = hp
    for (let i = 0; i < 2; i++) {
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = LP_HZ
      lp.Q.value = LP_Q
      elozo.connect(lp)
      elozo = lp
    }
    elozo.connect(master)

    // the carrier: whole-number multiples of one root, each from its own fixed phase, summed into one gain (nothing about it ever changes)
    const ton = ctx.createGain()
    ton.gain.value = TON_SZINT
    ton.connect(master)
    for (const [n, szint, fazis] of TON_RESZEK) {
      const osz = ctx.createOscillator()
      osz.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, Math.sin(fazis)]), new Float32Array([0, Math.cos(fazis)]), { disableNormalization: true }))
      osz.frequency.value = TON_ALAP_HZ * n
      const g = ctx.createGain()
      g.gain.value = szint
      osz.connect(g)
      g.connect(ton)
      osz.start(t0)
    }
    return { ctx, master }
  }

  /** Starts (or resumes) the sound. Resolves false where the browser has no Web Audio or refuses. */
  async be(): Promise<boolean> {
    if (!this.lanc) {
      const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return false
      this.lanc = this.epit(new AC())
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
    this.on = true
    return true
  }

  /** Fades to silence and stops the audio clock a moment later, until the key is pressed again. */
  ki(): void {
    this.on = false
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
    if (this.lanc && this.lanc.ctx.state === 'running') void this.lanc.ctx.suspend()
  }
  folytat(): void {
    if (this.on && this.lanc && this.lanc.ctx.state === 'suspended') void this.lanc.ctx.resume()
  }

  /** Frees the audio graph. */
  megsemmisit(): void {
    this.on = false
    if (this.leall) clearTimeout(this.leall)
    this.leall = null
    if (this.lanc) {
      void this.lanc.ctx.close()
      this.lanc = null
    }
  }
}

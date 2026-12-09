// Optional sound: off until the visitor presses the key (a browser requires that gesture anyway). One constant loop of quiet, slow, melancholic music that accompanies the whole page: "Lassú húrok" (slow strings),
// a piece of our own made in code (see docs/THIRD_PARTY.md): soft string-like chords in D minor, a new one every 8 seconds, a faint high line above them, a long dark reverb; 96 seconds, built so that it loops
// without a seam. Why this and not a noise bed: the owner asked for music (2026-12-08), and slow tempo, soft dynamics and the minor mode are the cues the research note he was given lists for music that sounds
// sad yet calm; it is also kept as quiet and as dull as the bed before it (about 1.5 sone, sharpness 0.49 acum, almost nothing above 2 kHz, roughness 0.28 asper). The file is fetched only after the first key press (never before,
// 1.5 MB), and if it cannot be fetched or decoded nothing plays, the key falls back to off (the page is told through `hibaban`) and the next key press asks again. The music does not follow the scroll or the data: it is the same whether the visitor moves or not. Nothing
// about it is scheduled by script: no timer, no per-frame code, no oscillator; the loop runs on the browser's own audio thread. The slow fades keep the start and the stop soft. While the key is off, or the tab
// is hidden, the audio clock is suspended, so the sound costs the page nothing.
/** The master level: the file (normalised to a peak of -3 dBFS) is matched in loudness to 1.5 sone, as loud as the room tone the owner chose earlier (2026-12-08), measured by rendering this class offline (the make-up gain of the safety compressor included). */
const SZINT = 0.0497
/** The fade-in and fade-out times (time constants of the gains, seconds): a slow start and a soft stop. */
const BE_TAU = 2.5
const KI_TAU = 0.6
/** The audio clock stops this long after the key goes off (seven time constants: the fade has ended by then). */
const LEALL_MS = 4200
/** The music: a file under public/vilag/, named by the first 8 hex digits of its SHA-256 (a unit test pins it), so that a replaced file can never be served from an old cache entry. Stereo MP3, 99 s: the loop is 96 s and the last 3 s are its true continuation. */
export const ZENE_FAJL = '/vilag/zene-af9d3f0c.mp3'
/** The overlap at the end of the file, seconds: it is faded into the start, so the loop has no step and does not depend on how a browser trims MP3 padding. */
const ATFEDES_MP = 3

/** Makes `x` (n + fed samples) loop without a step: its first `fed` samples become an equal-power cross-fade into the `fed` samples that follow sample n - 1, so the sample after the last of the first n is the true continuation. Changes `x` in place and returns the first n samples of it (a view). */
export function hurokba(x: Float32Array<ArrayBuffer>, n: number, fed: number): Float32Array<ArrayBuffer> {
  for (let i = 0; i < fed; i++) {
    const k = ((i + 0.5) / fed) * (Math.PI / 2)
    x[i] = x[i] * Math.sin(k) + x[n + i] * Math.cos(k)
  }
  return x.subarray(0, n)
}

interface Lanc {
  ctx: AudioContext
  master: GainNode
}

/** Where the music stands: not asked for yet, on its way, running, or given up (nothing plays, and the next key press asks again). */
type ZeneAllapot = 'nincs' | 'tolt' | 'kesz' | 'hiba'

export class Hang {
  /** The key is on: the world is allowed to make sound. */
  on = false
  private lanc: Lanc | null = null
  private leall: ReturnType<typeof setTimeout> | null = null
  private zene: ZeneAllapot = 'nincs'
  private megszakit: AbortController | null = null

  /** `hibaban`: called once when the music has failed (it could not be fetched or decoded) and the key has fallen back to off, so that whoever shows the key can show it off, instead of "on" over silence. */
  private readonly hibaban: (() => void) | undefined
  constructor(hibaban?: () => void) {
    this.hibaban = hibaban
  }

  /** Builds the graph: a master level and the gentle safety limiter; one graph, made on the first press and kept (the source runs only while the audio clock does). */
  private epit(ctx: AudioContext): Lanc {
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
    return { ctx, master }
  }

  /** Fetches, decodes and starts the music; called after the key press, never before. Any failure (offline, a 404, an undecodable file) leaves the sound silent, and the next key press tries again. */
  private async betolt(lanc: Lanc): Promise<void> {
    const { ctx, master } = lanc
    this.zene = 'tolt'
    const megszakit = new AbortController()
    this.megszakit = megszakit
    try {
      const res = await fetch(ZENE_FAJL, { signal: megszakit.signal })
      if (!res.ok) throw new Error(`zene: ${res.status}`)
      const buf = await ctx.decodeAudioData(await res.arrayBuffer())
      if (this.lanc !== lanc) return // the world was closed meanwhile
      const fed = Math.floor(buf.sampleRate * ATFEDES_MP)
      const n = buf.length - fed
      if (n < fed) throw new Error('zene: the file is shorter than its overlap')
      for (let c = 0; c < buf.numberOfChannels; c++) hurokba(buf.getChannelData(c), n, fed)
      const forras = ctx.createBufferSource()
      forras.buffer = buf
      forras.loop = true
      forras.loopStart = 0
      forras.loopEnd = n / buf.sampleRate
      const g = ctx.createGain()
      g.gain.value = 0
      forras.connect(g)
      g.connect(master)
      forras.start()
      // it comes in slowly, whenever the file has arrived
      g.gain.setTargetAtTime(1, ctx.currentTime, BE_TAU)
      this.zene = 'kesz'
    } catch {
      if (this.lanc === lanc) {
        this.zene = 'hiba'
        // nothing will play: the key must not stay "on" over silence. It fades out and stops the clock as a press of the key would, and the next press asks again.
        this.ki()
        this.hibaban?.()
      }
    }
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
    if (this.zene === 'nincs' || this.zene === 'hiba') void this.betolt(this.lanc)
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
    this.megszakit?.abort()
    this.megszakit = null
    this.zene = 'nincs'
    if (this.leall) clearTimeout(this.leall)
    this.leall = null
    if (this.lanc) {
      void this.lanc.ctx.close()
      this.lanc = null
    }
  }
}

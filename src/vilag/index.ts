// "Az út a Mintatérben": the world engine ONE persistent full-screen WebGL2 canvas over the page, a route of chapters the visitor moves along with one number
// (depth is time), a post stack, a quality ladder and a text twin that is always complete. This file is the bundle's whole public face; the page's entry (src/site/vilag-fooldal/vilag-fooldal.ts) calls it.
//
// Two stages:
//   1. FETCH: the page downloads this file into the HTTP cache (`fetch`, no evaluation). This module has NO top-level side effect: importing it creates nothing, reads nothing, draws nothing.
//   2. START: `keszit()` makes the object (cheap: it builds a detached DOM and nothing else); `elokeszit()` creates the GL context, compiles the programs in parallel, builds the textures and
//      draws one frame, counting each real stage for the loader scene; `megnyit()` shows the world (and runs `elokeszit()` first if the visitor was faster than the preparation).
// Nothing leaves the site's own origin, no renderer string is sent anywhere, and nothing is stored in the browser.
import { honlapRGBA, MINTAK } from '../content/mintak.ts'
import { MUNKA_KEPEK, munkaRGB } from '../content/munka-mintak.ts'
import { KALAND } from '../content/kaland.ts'
import { metszet, targyDoboz, type Doboz } from './cimkek.ts'
import { FELIRAT_RES_HATTER, feliratHelyzet, feliratUtkozes, type Felirat, type Helyzet } from './feliratok.ts'
import { ALAP_HATASOK, ALAP_RETEGEK, GAZDAG_HATASOK, RETEGEK, type HatasKapcsolo, type HatasNev, type RetegNev } from './hatasok.ts'
import { hudEpit } from './hud.ts'
import { ATMENET_KOZEP, ELSO_SZAKASZ, FEJEZETEK, cimLathato, fejezetAt, Halado, jelenetPl, lathatok, type FejezetId } from './idovonal.ts'
import { HOSSZU_NYOMAS, JATEK_ESEMENY, NEM_VILAG, UJRAGEPELES_HOSSZ, burstErosseg, burstErtek, cimKeret, cimMenu, cimTalalat, gepadatPont, honlapCella, honlapCellaKozep, honlapSarkok, kepre, nyomasFajta, ujragepeles, ujragepelesAllas, vilagKattintas, type JatekEsemeny, type JatekId } from './jatek.ts'
import type { Jelenet, Kocka, Mutato, Szinek, Vetites } from './jelenet.ts'
import { VONAL_CSOPORT, bizalomAdat, type BizalomAdat } from './bizalom.ts'
import { CSOPORT_MAX } from './cel.ts'
import { kapcsolatAdat } from './kapcsolat.ts'
import { betuRaszter, cimSorok } from './kapcsolat-raszter.ts'
import { Kepzes, KepzesProgramok } from './kepzes.ts'
import { kapuIndok, rendererNev } from './kapu.ts'
import { kontextus } from './gl.ts'
import { Jelfutas, jelfutasElrendezes, jelfutasKamera, jelfutasZona, szondaSzinpad, type JelfutasKamera } from './jelfutas.ts'
import { Letra, kockaKihagy, type LetraLepes } from './letra.ts'
import { munkaAllomasAdat, munkaTalalat, type MunkaAllomasAdat } from './munkaallomas.ts'
import { TELJES_KERET, korl, sm, type Keretezes, type V3 } from './matek.ts'
import { NEZET_NEV, NEZETEK, hatasos, nezetAt, nezetNev, type NezetId } from './nezet.ts'
import type { Palya } from './palya.ts'
import { Reszecskek } from './reszecskek.ts'
import { Toltoszal, toltesIndex } from './toltoszal.ts'
import { LEPESEK, Lepesek } from './toltes.ts'
import { Utofeldolgozas } from './utofeldolgozas.ts'
import type { Allapot, Beallitas, BezarOk, TargyHely, TargyReszlet, Vilag } from './tipusok.ts'

export type { Allapot, Beallitas, BezarOk, Proba, TargyHely, Vilag } from './tipusok.ts'
export { bemelegitesIndok, kapuProba } from './kapu.ts'

/** The tiers' particle budgets: the full tier with the "sok" effect on has 150,000, without it 60,000 (the density compensation keeps the picture the same), the light tier 30,000. */
const DB = { sok: 150000, teljes: 60000, konnyu: 30000 } as const

/** What a scene left behind in the frame, with its weight and its own progress (the labels, the probe and the post stack read it). */
interface Meszet {
  id: string
  v: Vetites
  gain: number
  pl: number
}

/** A phone-sized viewport starts on the light tier, and so does every touch device (the ladder only ever goes down). */
const TELEFON_SZELESSEG = 727

const lin = (b: number): number => {
  const c = b / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/**
 * The token colours as linear light, read through a 1x1 canvas so that whatever the CSS says (hex, oklch for a wide screen) comes out as the screen's own sRGB bytes. The pens and the ground come from the
 * palette's dark set whatever the theme is (a probe element carrying data-tema="sotet": the scenes always draw a night picture), the paper from the theme the page is in; a paper that is light
 * (relative luminance over a fifth of white) puts the world in ink mode (`suly` 1): the post stack prints the picture on that paper.
 */
function szinekOlvas(gyoker: HTMLElement): Szinek {
  const px = document.createElement('canvas')
  px.width = px.height = 1
  const c2 = px.getContext('2d', { willReadFrequently: true })
  const ej = document.createElement('i')
  ej.dataset.tema = 'sotet'
  ej.style.display = 'none'
  const nap = document.createElement('i')
  nap.style.display = 'none'
  gyoker.append(ej, nap)
  const olvas = (el: HTMLElement, tok: string): [number, number, number] => {
    let rgb: [number, number, number] = [0, 0, 0]
    el.style.color = `var(${tok})`
    if (c2) {
      c2.clearRect(0, 0, 1, 1)
      c2.fillStyle = 'black' // the fallback if the computed colour cannot be parsed (never a design colour: every drawn colour is a token)
      c2.fillStyle = getComputedStyle(el).color
      c2.fillRect(0, 0, 1, 1)
      const d = c2.getImageData(0, 0, 1, 1).data
      rgb = [lin(d[0]), lin(d[1]), lin(d[2])]
    }
    return rgb
  }
  const toll = olvas(ej, '--jel')
  const forro = olvas(ej, '--jel-forro')
  const hatter = olvas(ej, '--papir')
  const tinta = olvas(ej, '--tinta-halk')
  const papir = olvas(nap, '--papir')
  ej.remove()
  nap.remove()
  const suly = 0.2126 * papir[0] + 0.7152 * papir[1] + 0.0722 * papir[2] > 0.2 ? 1 : 0
  return { toll, forro, hatter, tinta, papir, suly }
}

/** The nodes of the Bizalom scene: one per step of the stop's "Hogyan megy" row (src/content/hat-megallo.ts `BIZALOM.lepesek`; scripts/vilag-bizalom.test.mjs keeps the two equal). */
const BIZALOM_LEPESEK = 5

const SZIN_ATMENET_MS = 450
/** The brightness the works station's other screens dim to while the page points at some of them (a marker or a proof row of the Bizonyíték stop). */
const MUNKA_HALVANY = 0.4
/** Background mode in a light theme (hatterFelho, hatterBloom): the frame area at which the cloud keeps its full light and the floor it is turned down to; the frame height at which the bloom does. */
const FELHO_REF = 0.5
const FELHO_MIN = 0.3
const BLOOM_REF = 0.6
const BLOOM_MIN = 0.2
const keverV3 = (a: V3, b: V3, x: number): V3 => [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x, a[2] + (b[2] - a[2]) * x]
const keverSzinek = (a: Szinek, b: Szinek, x: number): Szinek => ({
  toll: keverV3(a.toll, b.toll, x),
  forro: keverV3(a.forro, b.forro, x),
  hatter: keverV3(a.hatter, b.hatter, x),
  tinta: keverV3(a.tinta, b.tinta, x),
  papir: keverV3(a.papir, b.papir, x),
  suly: a.suly + (b.suly - a.suly) * x,
})

const f1 = (v: number | null): string => (v == null ? '-' : v.toFixed(1))

export function keszit(beallitas: Beallitas = {}): Vilag {
  const proba = beallitas.proba
  const diagnosztika = !!beallitas.diagnosztika
  const hatter = !!beallitas.hatter
  const rm = matchMedia('(prefers-reduced-motion: reduce)')
  // Chromium caches `matches` on read; a read between the change and the media-query check swallows the event, and the frame loop reads `rm` every frame.
  const rmValtas = matchMedia('(prefers-reduced-motion: reduce)')
  // A phone-sized viewport starts light; so does every touch device, a tablet too: its main pointer is not a fine, hovering one (the gate of the page is the same media query).
  const erintes = !matchMedia('(hover: hover) and (pointer: fine)').matches
  const telefon = innerWidth < TELEFON_SZELESSEG || erintes

  const hud = hudEpit(diagnosztika, hatter)
  const root = hud.gyoker
  let nyitott = false
  let nyitasSzam = 0
  // the loader scene (toltoszal.ts): drawn on the canvas while the world's own programs compile, as far as the real stages have got
  let toltoszal: Toltoszal | null = null
  let toltesKi = 0
  let toltesTart = false
  let toltesRaf = 0
  let toltesElozo = 0
  let toltesRogzitett: number | null = null
  let tw = 0
  let th = 0
  /** 0..1: the atmosphere coming in after the world opens (the particles, the glow, the labels); 1 for a still world. */
  let giris = 1
  const lepesek = new Lepesek(LEPESEK, () => frissitToltes())
  lepesek.kesz('module')

  let fazis: Allapot['fazis'] = 'uj'
  let hiba: string | null = null
  let megsemmisitve = false
  let elokeszites: Promise<void> | null = null

  // the state of the running world
  let gl: WebGL2RenderingContext | null = null
  let post: Utofeldolgozas | null = null
  const jelenetek = new Map<string, Jelenet>()
  let szinek: Szinek = { toll: [1, 1, 1], forro: [1, 1, 1], hatter: [0, 0, 0], tinta: [1, 1, 1], papir: [0, 0, 0], suly: 0 }
  // A palette or theme change: the colours the scenes ease to (from `szinKezdet`, started at `szinIdo`), null while they stand.
  let szinCel: Szinek | null = null
  let szinKezdet: Szinek = szinek
  let szinIdo = 0
  let renderer = '-'
  let maxPont = 64
  let hdr = true
  let fordit: number | null = null
  let dpr = 1
  let skala = 1
  let db: number = telefon ? DB.konnyu : DB.sok
  // A phone starts on the light tier without the mirror and the effects; the ladder's first step takes them away from the rest.
  const letra = new Letra({ szint: telefon ? 'konnyu' : 'teljes', hatasok: !telefon, ablak: proba?.ablak, gpuMax: proba?.koltsegMax })
  const retegek: Record<RetegNev, boolean> = { ...ALAP_RETEGEK, ...(telefon ? { tukor: false } : {}), ...beallitas.retegek }
  let nezetRogzitett: NezetId | null = null
  let vetitesek: Meszet[] = []
  /** The works station's data (its screens, its walk, the hit test), and the last object boxes handed to the page's labels (a key, so an unchanged frame writes nothing). */
  let munkaD: MunkaAllomasAdat | null = null
  /** The Bizalom line's data (the nodes' boxes for the page's markers): built with the scene. */
  let bizalomD: BizalomAdat | null = null
  let targyakKulcs = ''
  let targyakUtolso: readonly TargyHely[] = []
  /**
   * The page points at works (a marker or a proof row of the Bizonyíték stop under the mouse or in focus): the station's screens it names keep their light, the others dim (`MUNKA_HALVANY`),
   * eased per group so a hover never flashes the wall. `munkaEmel` is the screen indices (null: none pointed at), `munkaSuly` the eased brightness factor per group.
   */
  let munkaEmel: readonly number[] | null = null
  const munkaSuly = new Float32Array(CSOPORT_MAX).fill(1)
  /** The same factors for the Bizalom line, except its own group (the lead-in, the links, the spine, the frame and the floor: bizalom.ts `VONAL_CSOPORT`), which never dims: one step lit, the line stays whole. */
  const bizalomSuly = new Float32Array(CSOPORT_MAX).fill(1)
  /**
   * The camera director (owner decision 2026-12-01: the world frames its object beside the page's label, never under it): the free part of the screen the page asked for (Vilag.keret), in CSS px
   * of the viewport as the page sent it (made fractions of the canvas each frame, so an area sent before the canvas has its size, or across a resize, still lands), or null for the whole canvas;
   * the frame as it is now in fractions of the canvas, eased toward it; and the framing and the aspect the last frame was drawn with.
   */
  let keretPx: Doboz | null = null
  /** The area may run past the canvas edges (Vilag.keret `mod.kilog`), and the next frame takes it at once (`mod.azonnal`). */
  let keretKilog = false
  let keretAzonnal = false
  const keretMost: Doboz = { x0: 0, y0: 0, x1: 1, y1: 1 }
  let keretKi: Keretezes = TELJES_KERET
  let aspKi = 1
  let kepProg: KepzesProgramok | null = null
  let kapcsolatKepzes: Kepzes | null = null
  let kapcsolatDoboz: { x0: number; x1: number; y0: number; y1: number } | null = null
  let kapcsolatTeljes = 1
  /** Where each scene's labels start in the one list the DOM layer holds, and the whole list. */
  const felirOffset = new Map<string, number>()
  let osszesFelirat: Felirat[] = []
  /** The look as the last frame drew it (the labels follow the same one). */
  let nzKi: ReturnType<typeof nezetAt> = NEZETEK.muszer
  let helyzetek: Helyzet[] = []
  const halado = new Halado(0)
  const mutato: Mutato = { x: 0, y: 0, er: 0 }
  let mx = 0
  let my = 0
  let mutatoIdo = -1e9
  // the pointer in CSS pixels over the world (a mouse resting on it), or null: the probe names the sample under it
  let szondaPoz: { x: number; y: number } | null = null
  /** The first scene route; the pinned ring projects its minutes. */
  let elsoPalya: Palya | null = null
  /** The opening's picture (jelfutas.ts), the weight it had in the last frame (0 where the first scene's ribbon has taken over) and how strongly the probe lights it (eased: a mouse on the picture, or a finger moving over it). */
  let jelfutas: Jelfutas | null = null
  let jelfutasSuly = 0
  let jelfutasFeny = 0
  /** Where the opening's kicker stands (px from the top of the world) and when it was last read. */
  let jfKick = Infinity
  /** The review's "Mérés" rows price the ribbon scene at full weight, as they always did; only the opening row lets the opening picture stand in front of it. */
  let meresSzalag = false
  let jfKickKocka = -99
  // In a light theme the picture thins behind the opening's text (the kicker down to the buttons): the box is measured from the DOM every thirty frames and kept relative to the page's scroll between the reads
  let szovegDoboz: { x0: number; y0: number; x1: number; y1: number; gorg: number } | null = null
  let szovegKocka = -99
  /** The pinned Gépadat minute. */
  let szondaRogzitett: number | null = null
  /** The Gépadat minute a resting mouse names, as last told to the page (a preview, never a pin), or null. */
  let gepadatElonezet: number | null = null
  /** The chosen Honlap block index (`sor * oszlop + oszlop`), or null. */
  let honlapBlokk: number | null = null
  /** The current Honlap burst strength (0 when none), its start time in ms, and its centre in NDC. */
  let burst = 0
  let burstT0: number | null = null
  let burstPont = { x: 0, y: 0 }
  /** Start time of the active Kapcsolat replay in seconds (`performance.now() / 1000`), or null. */
  let replayKezdet: number | null = null
  /** A primary button-0 press that started on the drawn address: pointerId, client px, `e.timeStamp`, and `kesz` once its long press was handled. */
  let cimNyomas: { id: number; x: number; y: number; t: number; kesz: boolean } | null = null
  const honlapGeo = () =>
    elsoPalya ? { oszlop: MINTAK.honlap.racs.oszlop, sor: MINTAK.honlap.racs.sor, hp: elsoPalya.hp, picY: elsoPalya.picY } : null
  /** The game state the tests read. */
  let jatek: { id: JatekId | null; i: number | null } = { id: null, i: null }
  /** A press that started on the world. */
  let nyomas: { id: number; tipus: string; x: number; y: number; t: number } | null = null
  /** A tap or click waiting for the next frame hit test, CSS px from the top left of the root. */
  let koppintas: { x: number; y: number } | null = null
  let nyugodt = false
  let kocka = 0
  let t = 0
  let last = 0
  let raf = 0
  let merjFut = false
  const megjegyzesek: string[] = []
  let kapElkapva = false
  let gpuKoltseg: number | null = null
  let W = 0
  let H = 0
  let fejezetId = FEJEZETEK[0].id
  let lap: { el: HTMLElement; volt: boolean } | null = null
  let nyitoElem: Element | null = null
  let ty0: number | null = null

  const jegyzet = (s: string): void => {
    megjegyzesek.push(s)
    if (megjegyzesek.length > 20) megjegyzesek.shift()
  }
  const mozdulatlan = (): boolean => rm.matches || nyugodt

  /** Counts only while the world is still closed (a prepared world must not flash its loader when it opens); shows the loader once it is open. */
  function frissitToltes(): void {
    if (hatter) return
    hud.toltes(lepesek.kesznek, lepesek.osszes, nyitott ? true : undefined)
    if (toltesTart) toltesKerj()
  }

  /** Draws the loader scene once at the displayed progress (the canvas is sized here: the post stack's targets do not exist yet). */
  function toltesRajz(): void {
    if (!gl || !toltoszal) return
    const cw = Math.max(1, root.clientWidth)
    const ch = Math.max(1, root.clientHeight)
    const w = Math.max(2, Math.round(cw * dpr * skala))
    const h = Math.max(2, Math.round(ch * dpr * skala))
    if (w !== tw || h !== th) {
      tw = w
      th = h
      hud.vaszon.width = w
      hud.vaszon.height = h
    }
    toltoszal.rajz(toltesKi, sm(0, 0.5, toltesKi), w, h, w / cw, szinek)
    hud.toltesOlvasat(toltesKi > 0 ? KALAND.gepadat.olvasat(Math.round(toltesIndex(toltesKi, MINTAK.gepadat.ertekek.length))) : '')
  }

  /** Under reduced motion the loader is one frame per real stage; otherwise a loop eases the line toward the stages done (quickly once everything is ready, so the line does not leave the visitor waiting). */
  function toltesKerj(): void {
    if (!toltoszal || !toltesTart) return
    if (rm.matches) {
      toltesKi = lepesek.arany
      toltesRajz()
    } else if (!toltesRaf) toltesRaf = requestAnimationFrame(toltesCiklus)
  }
  function toltesCiklus(now: number): void {
    toltesRaf = 0
    if (!toltesTart || !toltoszal || !nyitott) return
    const dt = toltesElozo ? Math.min(0.1, (now - toltesElozo) / 1000) : 1 / 60
    toltesElozo = now
    const cel = lepesek.arany
    toltesKi += (cel - toltesKi) * (1 - Math.exp(-dt * (lepesek.vege ? 14 : 6)))
    if (Math.abs(cel - toltesKi) < 0.002) toltesKi = cel
    toltesRajz()
    toltesRaf = requestAnimationFrame(toltesCiklus)
  }
  /** Resolves when the line has reached the end of the run (or after a moment: the wait is cosmetic and short, and only a world that really had to load pays it). */
  function toltesVege(): Promise<void> {
    if (!toltesTart || !toltoszal || rm.matches) return Promise.resolve()
    return new Promise((res) => {
      const t0 = performance.now()
      const v = (): void => {
        if (!nyitott || toltesKi >= 0.985 || performance.now() - t0 > 350) res()
        else setTimeout(v, 16)
      }
      v()
    })
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // stage two: context, programs, textures, one frame
  async function epit(): Promise<void> {
    const hely = beallitas.hely ?? document.body
    // Re-appending a connected node moves it and drops the focus held inside it.
    if (!root.isConnected) hely.append(root)
    const vaszon = hud.vaszon
    const mentesiAdat = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches
    const webgl2 = typeof WebGL2RenderingContext !== 'undefined'
    gl = webgl2 && !mentesiAdat ? kontextus(vaszon, !proba?.szoftveres) : null
    renderer = gl ? rendererNev(gl) : '-'
    const indok = kapuIndok({ webgl2, mentesiAdat, kontextus: gl ? 'ok' : 'nincs', renderer, szoftveresEngedett: !!proba?.szoftveres })
    if (indok || !gl) throw new Error(indok ?? 'no-context')
    lepesek.kesz('context')
    const g = gl
    maxPont = (g.getParameter(g.ALIASED_POINT_SIZE_RANGE) as Float32Array)[1] || 64
    hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))
    dpr = Math.min(devicePixelRatio || 1, letra.szint === 'teljes' ? 1.5 : 1)
    skala = letra.skala
    vaszon.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      jegyzet('context lost')
      fazis = 'hiba'
      hiba = 'context-lost'
      bezar('kontextus')
    })
    szinek = szinekOlvas(root)

    const t0 = performance.now()
    const kesz = (nev: string): void => lepesek.kesz(nev)
    // the loader's own tiny program compiles first; the moment it is ready the visitor (if they are waiting) sees the instrument power on while the big programs finish
    void Toltoszal.keszit(g, { ertekek: MINTAK.gepadat.ertekek, kezdetPerc: MINTAK.gepadat.kezdetPerc, oszlop: MINTAK.honlap.racs.oszlop, sor: MINTAK.honlap.racs.sor }, kesz).then(
      (t) => {
        if (megsemmisitve) return t.dispose()
        toltoszal = t
        toltesKerj()
      },
      (e: unknown) => jegyzet(`loader scene: ${e instanceof Error ? e.message : String(e)}`),
    )
    // the effects with a real cost start off on a phone (the page's own overrides still win)
    const kezdet: Partial<Record<HatasNev, Partial<HatasKapcsolo>>> = {}
    for (const n of GAZDAG_HATASOK) kezdet[n] = { ...(telefon ? { be: false } : {}), ...beallitas.hatasok?.[n] }
    for (const n of Object.keys(beallitas.hatasok ?? {}) as HatasNev[]) kezdet[n] ??= beallitas.hatasok?.[n]
    const [p, sz, kp, jf] = await Promise.all([
      Utofeldolgozas.keszit(g, hdr, kesz, jegyzet, kezdet),
      Reszecskek.keszit(
        g,
        {
          ertekek: MINTAK.gepadat.ertekek,
          kezdetPerc: MINTAK.gepadat.kezdetPerc,
          oszlop: MINTAK.honlap.racs.oszlop,
          sor: MINTAK.honlap.racs.sor,
          rgba: honlapRGBA(),
          feliratok: KALAND.gepadat.feliratok,
        },
        kesz,
      ),
      KepzesProgramok.keszit(g, kesz),
      // the opening's picture is a dressing: if its programs do not build, the world opens on the first scene's ribbon as it was
      Jelfutas.keszit(g, MINTAK.gepadat.ertekek).catch((e: unknown) => {
        jegyzet(`opening picture: ${e instanceof Error ? e.message : String(e)}`)
        return null
      }),
    ])
    if (megsemmisitve) {
      kp.dispose()
      jf?.dispose()
      return
    }
    kepProg = kp
    jelfutas = jf
    // the Kapcsolat chapter's address, drawn into a bitmap in the site's own mono face (the one place the world asks the browser to draw text); the formation scenes (the works station,
    // Kapcsolat) then build their targets and lines from true data
    const betutipus = getComputedStyle(root).getPropertyValue('--vilag-mono').trim() || 'monospace'
    const raszter = await betuRaszter(cimSorok(KALAND.kapcsolat.adat), betutipus)
    munkaD = munkaAllomasAdat(MUNKA_KEPEK.map((k) => ({ id: k.id, oszlop: k.racs.oszlop, sor: k.racs.sor, rgb: munkaRGB(k) })))
    const kAdat = kapcsolatAdat(raszter)
    const kJelenet = new Kepzes(g, kAdat, kp)
    kapcsolatKepzes = kJelenet
    kapcsolatDoboz = kAdat.doboz
    kapcsolatTeljes = 1 + kAdat.idotartam
    // Bizalom's line has one node per step of the label's "Hogyan megy" row (scripts/vilag-bizalom.test.mjs keeps the two equal)
    const munkaK = new Kepzes(g, munkaD, kp)
    munkaK.csoportSuly = munkaSuly
    // the home page's line (no node count given) forks after the last step; a subpage's own line (`csomopontok`) does not
    bizalomD = bizalomAdat(beallitas.csomopontok ?? BIZALOM_LEPESEK, beallitas.csomopontok === undefined)
    const bizalomK = new Kepzes(g, bizalomD, kp)
    // the same eased brightness per group serves both marker stops (only one of the two scenes is the current one, and the page clears its pointing when the stop changes); the Bizalom line's own group keeps full light
    bizalomK.csoportSuly = bizalomSuly
    const uj = [munkaK, bizalomK, kJelenet]
    kesz('chapters')
    post = p
    jelenetek.set(sz.id, sz)
    elsoPalya = sz.palya
    for (const j of uj) jelenetek.set(j.id, j)
    // one list of labels for the DOM layer: the first scene's, then each formation scene's in the order of the route
    osszesFelirat = []
    for (const j of jelenetek.values()) {
      felirOffset.set(j.id, osszesFelirat.length)
      osszesFelirat.push(...j.feliratok)
    }
    hud.feliratok.keszit(osszesFelirat)
    helyzetek = osszesFelirat.map(() => ({ o: 0, x: 0, y: 0, s: 1 }))
    frissitDb()
    hud.kulcsokFrissit(p.hatasok, retegek, nezetRogzitett)
    fordit = performance.now() - t0
    if (megsemmisitve) return
    meret()
    // The first frame, drawn and waited for: a driver may defer the real compile to the first draw, and this is where that cost belongs (not in the visitor's first frame).
    rajz()
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4))
    lepesek.kesz('frame')
  }

  function elokeszit(): Promise<void> {
    if (!elokeszites) {
      if (megsemmisitve) return Promise.reject(new Error('destroyed'))
      fazis = 'keszul'
      elokeszites = epit().then(
        () => {
          if (fazis === 'keszul') fazis = nyitott ? 'nyitva' : 'kesz'
        },
        (e: unknown) => {
          fazis = 'hiba'
          hiba = e instanceof Error ? e.message : String(e)
          jegyzet(`prepare: ${hiba}`)
          throw e
        },
      )
    }
    return elokeszites
  }

  /** The particle count of the tier and the "sok" switch. */
  function frissitDb(): void {
    db = letra.szint === 'konnyu' ? DB.konnyu : post?.hatasok.sok.be === false ? DB.teljes : DB.sok
  }

  /** The look at route position `p` and its name: the pinned one (the review build's key), else the route's keyframes; the light tier always takes Mérőműszer. */
  function nezetKi(p: number): { id: NezetId; nezet: ReturnType<typeof nezetAt> } {
    if (letra.szint === 'konnyu') return { id: 'muszer', nezet: NEZETEK.muszer }
    if (nezetRogzitett) return { id: nezetRogzitett, nezet: NEZETEK[nezetRogzitett] }
    return { id: nezetNev(p), nezet: nezetAt(p) }
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // size and drawing
  function meret(): void {
    if (!post || !gl) return
    const asp = Math.max(1, root.clientWidth)
    const w = Math.max(2, Math.round(asp * dpr * skala))
    const h = Math.max(2, Math.round(Math.max(1, root.clientHeight) * dpr * skala))
    if (w === W && h === H) return
    W = w
    H = h
    hud.vaszon.width = w
    hud.vaszon.height = h
    post.meret(w, h)
  }

  function rajz(): void {
    if (!gl || !post) return
    meret()
    if (szinCel) {
      // the palette changed: linear light eased from the old colours to the new ones (a straight blend, a few frames; no scene keeps its own copy of the colours)
      const x = Math.min(1, (performance.now() - szinIdo) / SZIN_ATMENET_MS)
      szinek = x >= 1 ? szinCel : keverSzinek(szinKezdet, szinCel, x * x * (3 - 2 * x))
      if (x >= 1) szinCel = null
    }
    if (toltesRogzitett !== null && toltoszal) {
      // the loader pinned at a progress (a test or the review build asks for a frame of it)
      toltesKi = toltesRogzitett
      vetitesek = []
      toltesRajz()
      return
    }
    // the scenes draw for the free part of the screen (the camera director); their pictures are placed there
    const kr = keretKi
    const asp = (Math.max(1, root.clientWidth) * kr.sx) / (Math.max(1, root.clientHeight) * kr.sy)
    aspKi = asp
    const p = halado.sima
    // the scenes on screen at this place on the route: one, or two while a scene hands over to the next (each with its own camera and its weight)
    const lat = lathatok(p).filter((l) => jelenetek.has(l.jelenet))
    if (lat.length === 0) return
    const nz = hatasos(nezetKi(p).nezet, post.hatasok, retegek)
    nzKi = nz
    const sc = post.scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo)
    gl.viewport(0, 0, sc.w, sc.h)
    // the engine clears once; every scene ADDS its light with its own weight
    const nap = 1 - szinek.suly // in a light theme the scenes draw on black: ink on a black ground is the paper itself
    gl.clearColor(szinek.hatter[0] * nap, szinek.hatter[1] * nap, szinek.hatter[2] * nap, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const ki: Meszet[] = []
    // the opening's picture holds the top of the route alone; the first scene's ribbon comes in as it goes (without the picture the ribbon is the opening, as it was)
    const kam: JelfutasKamera = jelfutas && !meresSzalag ? jelfutasKamera(p) : { suly: 0, szalag: 1, zoom: 1, eltol: 0 }
    jelfutasSuly = jelfutas ? kam.suly * giris : 0
    if (jelfutas && jelfutasSuly > 0.003) {
      const sz = szondaSzinpad((mutato.x - kr.tx) / kr.sx, (mutato.y - kr.ty) / kr.sy, asp)
      jelfutas.rajz({ gl, w: W, h: H, keret: kr, asp, t, kamera: kam, gain: jelfutasSuly, szonda: { x: sz.x, y: sz.y, er: jelfutasFeny }, szinek, db, dbRef: DB.teljes, maxPont, giris: 1 })
    }
    for (const l of lat) {
      const jelenet = jelenetek.get(l.jelenet)
      if (!jelenet) continue
      const suly = l.jelenet === 'reszecskek' ? l.gain * kam.szalag : l.gain
      const poz = jelenet.poz(l.pl, asp, nz.kamera)
      const eye: [number, number, number] = [poz.eye[0] + mutato.x * 0.6 * mutato.er, poz.eye[1] + mutato.y * 0.35 * mutato.er, poz.eye[2]]
      const k = (H * kr.sy) / (2 * Math.tan(poz.fov / 2))
      // the pointer's force acts where the pointer is on the picture: from the canvas' device coordinates to the scene's own (the framed viewport's)
      const keretMutato: Mutato =
        l.jelenet === 'reszecskek' && burst > 0
          ? { x: (burstPont.x - kr.tx) / kr.sx, y: (burstPont.y - kr.ty) / kr.sy, er: burstErosseg(mutato.er, burst) }
          : { x: (mutato.x - kr.tx) / kr.sx, y: (mutato.y - kr.ty) / kr.sy, er: mutato.er }
      const keret: Kocka = { gl, w: W, h: H, k, t, kocka, asp, p: l.pl, gain: suly, mutato: keretMutato, szinek, szint: letra.szint, db, dbRef: DB.teljes, nezet: nz, maxPont, giris, felho: hatterFelho(kr) }
      ki.push({ id: l.jelenet, v: jelenet.rajz(keret, { eye, tgt: poz.tgt, fov: poz.fov, shift: poz.shift, keret: kr }), gain: suly, pl: l.pl })
    }
    vetitesek = ki
    // the post stack takes how far the pictures have formed as the weighted mean, and the light of the scene that weighs most
    let sg = 0
    let forma = 0
    for (const w of ki) {
      sg += w.gain
      forma += w.gain * w.v.forma
    }
    const eloter = ki.reduce((a, b) => (b.gain > a.gain ? b : a))
    post.rajzol(letra.szint, szinek, { bloomKeret: hatterBloom(kr), tiszta: szovegTiszta(), nezet: nz, forma: forma / (sg || 1), mozdulatlan: mozdulatlan(), kocka, feny: eloter.v.feny, kep: eloter.v.kep, giris })
  }

  /**
   * Background mode (a subpage's head picture) in a light theme: the picture is framed into a small box of the canvas, but the particles keep their smallest sizes and the bloom keeps its reach,
   * both in canvas pixels, so the dense part of the cloud printed as one black blot where the night picture has a bright glow (subpage review 2026-12-09). The cloud's light (the strands, the dust,
   * the thread's halo; never the thread itself or the markers) is turned down by how much of the canvas the frame takes (area against FELHO_REF, at least FELHO_MIN), the bloom by its height
   * (against BLOOM_REF, at least BLOOM_MIN). The dark theme and the home page's world are drawn as before (1).
   */
  function hatterFelho(kr: Keretezes): number {
    if (!hatter) return 1
    return 1 - szinek.suly * (1 - korl(Math.sqrt((kr.sx * kr.sy) / FELHO_REF), FELHO_MIN, 1))
  }
  function hatterBloom(kr: Keretezes): number {
    if (!hatter) return 1
    return 1 - szinek.suly * (1 - korl(kr.sy / BLOOM_REF, BLOOM_MIN, 1))
  }

  /** The box of the opening's text in uv (left, bottom, right, top), or null where there is none to clear (a dark theme, the dialog world, the text scrolled away or the page without it). */
  function szovegTiszta(): [number, number, number, number] | null {
    if (!hatter || szinek.suly < 0.01) return null
    if (kocka - szovegKocka >= 30) {
      szovegKocka = kocka
      const r = root.getBoundingClientRect()
      let x0 = Infinity
      let y0 = Infinity
      let x1 = -Infinity
      let y1 = -Infinity
      for (const e of document.querySelectorAll('#nyitas .kick, #nyitas .h1, #nyitas .sub, #nyitas .acts')) {
        const b = e.getBoundingClientRect()
        if (b.width === 0 || b.height === 0) continue
        x0 = Math.min(x0, b.left)
        y0 = Math.min(y0, b.top)
        x1 = Math.max(x1, b.right)
        y1 = Math.max(y1, b.bottom)
      }
      szovegDoboz = x1 > x0 ? { x0: x0 - r.left, y0: y0 - r.top, x1: x1 - r.left, y1: y1 - r.top, gorg: scrollY } : null
    }
    const d = szovegDoboz
    if (!d) return null
    const cw = Math.max(1, root.clientWidth)
    const ch = Math.max(1, root.clientHeight)
    const dy = scrollY - d.gorg
    const fent = d.y0 - dy
    const lent = d.y1 - dy
    if (lent < 0 || fent > ch) return null
    return [d.x0 / cw, 1 - lent / ch, d.x1 / cw, 1 - fent / ch]
  }

  /** Pins the loader scene at a fraction (the review key and the tests), or gives the world back with `null`. */
  function toltesKepAllit(arany: number | null): void {
    toltesRogzitett = arany === null ? null : Math.min(1, Math.max(0, arany))
    if (gl && post) {
      rajz()
      keres()
    }
  }

  /** The opening picture's captions and probe (hud.ts): the three stations' names under the signal, and over a resting mouse the station it is on. Both leave as the visitor scrolls the picture away. */
  function jelfutasRetegFrissit(sw: number, sh: number): void {
    const e = jelfutas && jelfutasSuly > 0.02 ? jelfutasElrendezes(aspKi) : null
    if (!e) {
      hud.jelfutasIr(null)
      return
    }
    const f = keretMost
    const px = (x: number): number => (f.x0 + (x / aspKi) * (f.x1 - f.x0)) * sw
    const py = (y: number): number => (f.y0 + y * (f.y1 - f.y0)) * sh
    const p = halado.sima
    const tetejen = 1 - sm(0, 0.025, p)
    const cy = e.ky + e.kh + 0.045
    const xs = [0.05 * aspKi, e.x0 + (e.x1 - e.x0) * 0.58, e.kx]
    // the captions stand above the opening's kicker whatever the screen's height (read every twenty frames), and only where there is room between the picture and the text
    if (kocka - jfKickKocka >= 20) {
      jfKickKocka = kocka
      const kick = document.querySelector('#nyitas .kick')
      jfKick = kick ? kick.getBoundingClientRect().top - root.getBoundingClientRect().top : Infinity
    }
    const cyPx = Math.min(py(cy), jfKick - 30)
    const cimLathato = sw >= 700 && cyPx > py(e.ky + e.kh) + 12
    let szonda: { x: number; y: number; szoveg: string; o: number } | null = null
    if (szondaPoz && tetejen > 0.5) {
      const x = ((szondaPoz.x / sw - f.x0) / Math.max(f.x1 - f.x0, 1e-3)) * aspKi
      const y = (szondaPoz.y / sh - f.y0) / Math.max(f.y1 - f.y0, 1e-3)
      if (y < cy - 0.02) szonda = { x: szondaPoz.x, y: szondaPoz.y, szoveg: KALAND.fooldal.jelfutas.szonda[jelfutasZona(x, e)], o: jelfutasFeny * tetejen }
    }
    hud.jelfutasIr({ o: jelfutasSuly * tetejen, cimkek: xs.map((x) => ({ x: px(x), y: cimLathato ? cyPx : -100 })), szonda })
  }

  /** Places the labels with the matrices of the frame that was just drawn (never inside `rajz`: the cost measurements draw many frames and must not write the DOM). Every scene on screen places its own labels, weighted by its gain. */
  function feliratFrissit(): void {
    if (vetitesek.length === 0) return
    // a subpage's small head picture (background mode) has no room for the value at every hour: the hours and the two extremes only, with a wider clear space (subpage review 2026-12-09)
    const lb = hatter ? Math.min(nzKi.lb, 1) : nzKi.lb
    const sw = Math.max(1, root.clientWidth)
    const sh = Math.max(1, root.clientHeight)
    const mind: Helyzet[] = osszesFelirat.map(() => ({ o: 0, x: 0, y: 0, s: 1 }))
    // the area the picture is framed into (the camera director): the labels stay inside it, so none prints under the page's own label or the chapter rail
    const teljes = keretMost.x0 === 0 && keretMost.y0 === 0 && keretMost.x1 === 1 && keretMost.y1 === 1
    const ter: Doboz | null = teljes ? null : { x0: keretMost.x0 * sw, y0: keretMost.y0 * sh, x1: keretMost.x1 * sw, y1: keretMost.y1 * sh }
    for (const w of vetitesek) {
      const jelenet = jelenetek.get(w.id)
      const off = felirOffset.get(w.id)
      if (!jelenet || off === undefined) continue
      jelenet.feliratok.forEach((f, i) => {
        const h = feliratHelyzet(f, w.v, lb, sw, sh, nzKi.fr, ter)
        mind[off + i] = { ...h, o: h.o * w.gain * giris }
      })
    }
    helyzetek = feliratUtkozes(osszesFelirat, mind, hatter ? FELIRAT_RES_HATTER : undefined)
    hud.feliratok.ir(helyzetek)
    jelfutasRetegFrissit(sw, sh)
    // the probe belongs to the first scene (the thread of true samples), and only while that scene is the one on screen.
    // A scene leaving the screen hides only the world's own drawing (the ring, the outline, the highlight) and tells the page nothing: the visitor's choices stay, and show again when the scene comes back.
    const kop = koppintas
    koppintas = null
    const elso = vetitesek.find((w) => w.id === 'reszecskek')
    const j = elso ? jelenetek.get(elso.id) : undefined
    if (elso && j) szondaFrissit(elso.v, j, sw, sh, elso.gain, kop)
    else {
      hud.szondaIr(null)
      gepadatMutat(null)
    }
    const geo = elso && elso.v.forma > 0.7 && elso.gain > 0.5 ? honlapGeo() : null
    if (elso && geo && kop) {
      const cella = honlapCella(elso.v.vp, sw, sh, kop.x, kop.y, geo)
      if (cella) {
        honlapValaszt(cella.sor * geo.oszlop + cella.oszlop, true, {
          x: sw > 0 ? (kop.x / sw) * 2 - 1 : 0,
          y: sh > 0 ? 1 - (kop.y / sh) * 2 : 0,
        })
      } else if (honlapBlokk !== null) {
        honlapValaszt(null, true, null)
      }
    }
    // the area the picture is framed into: the part of each chapter's object that is inside it is what the page's label stands beside
    const szabad: Doboz = { x0: keretMost.x0 * sw, y0: keretMost.y0 * sh, x1: keretMost.x1 * sw, y1: keretMost.y1 * sh }
    // the works station: a click on a screen asks the page to scroll to the Bizonyíték stop (the page owns the scroll, and the route follows it); the stop's object is the screen the camera is at (the
    // walk rests at each screen; the one label stays, and its line follows the screen being looked at)
    const mu = vetitesek.find((w) => w.id === 'munkak')
    const targyak: TargyHely[] = []
    const A = munkaD
    if (mu && A && mu.gain > 0.5 && mu.v.forma > 0.6) {
      if (kop) {
        const k = munkaTalalat(A, mu.v.vp, sw, sh, mu.pl, kop.x, kop.y)
        if (k !== null) {
          jatek = { id: 'munkak', i: k }
          document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'munkak', i: k, forras: 'vilag' } }))
        }
      }
      const f = Math.round(A.fokusz(mu.pl))
      const doboz = targyDoboz(A.sarkok(f, mu.pl), mu.v.vp, sw, sh)
      // every screen of the wall with its own box and anchor: the page's markers stand on them (a screen behind the camera or off the canvas has none)
      const reszek: TargyReszlet[] = []
      for (let k = 0; k < A.kepernyok.length; k++) {
        const d = targyDoboz(A.sarkok(k, mu.pl), mu.v.vp, sw, sh)
        if (d) reszek.push({ i: k, id: A.kepernyok[k].id, doboz: d, horgony: kepre(mu.v.vp, A.horgony(k, mu.pl), sw, sh), fokusz: k === f })
      }
      if (doboz) targyak.push({ id: 'bizonyitek', doboz, horgony: kepre(mu.v.vp, A.horgony(f, mu.pl), sw, sh), reszek })
    }
    // the chapters' objects, each the part of it inside the free area (the picture runs on behind the label, its object is framed beside it): the Bemutatók stop's is the whole thread (the line ends at the
    // pinned minute, else at the minute under the camera), Eset (the stop with the id `honlap`) the mosaic (at the chosen block), Bizalom and Kapcsolat the box of their targets
    if (elso && elsoPalya && elso.gain > 0.5) {
      if (elso.v.forma < 0.3) {
        // the line ends at the pinned minute; with none pinned, at the minute under the camera, else at the minute the page's readout names by default (the first): the first of these in the free area
        const sz = jelenetek.get('reszecskek')
        const palya = elsoPalya
        const jeloltek = szondaRogzitett !== null ? [szondaRogzitett] : [sz?.minta(elso.pl, aspKi) ?? null, 0]
        const benn = (h: { x: number; y: number } | null): boolean => !!h && h.x >= szabad.x0 && h.x <= szabad.x1 && h.y >= szabad.y0 && h.y <= szabad.y1
        const h = jeloltek.map((i) => (i !== null ? gepadatPont(palya, i, elso.v.vp, sw, sh) : null)).find(benn) ?? null
        targyak.push({ id: 'bemutatok', doboz: szabad, horgony: h })
      } else if (geo) {
        const d = targyDoboz(honlapSarkok(geo), elso.v.vp, sw, sh)
        const c = d ? metszet(d, szabad) : null
        const h = honlapBlokk !== null ? kepre(elso.v.vp, honlapCellaKozep(Math.floor(honlapBlokk / geo.oszlop), honlapBlokk % geo.oszlop, geo), sw, sh) : null
        if (c && d) targyak.push({ id: 'honlap', doboz: c, horgony: h, teljes: d })
      }
    }
    for (const w of vetitesek) {
      if (w.gain <= 0.5 || w.v.forma <= 0.6 || (w.id !== 'kapcsolat' && w.id !== 'bizalom')) continue
      const j = jelenetek.get(w.id)
      const d = j instanceof Kepzes ? targyDoboz(j.sarkok, w.v.vp, sw, sh) : null
      const c = d ? metszet(d, szabad) : null
      // Bizalom: every node of the line with its own box and anchor, the page's markers (one per step) stand on them; the first node (where the visitor writes the letter) is the focus
      let reszek: TargyReszlet[] | undefined
      if (w.id === 'bizalom' && bizalomD) {
        const B = bizalomD
        reszek = []
        // after the nodes the exit's two parts (the way on, the way out) when the line forks
        for (let k = 0; k < B.reszek; k++) {
          const dk = targyDoboz(B.csomoSarkok(k), w.v.vp, sw, sh)
          const id = k < B.csomopontok ? `lepes-${k}` : `kijarat-${k - B.csomopontok}`
          if (dk) reszek.push({ i: k, id, doboz: dk, horgony: kepre(w.v.vp, B.csomoHorgony(k), sw, sh), fokusz: k === 0 })
        }
      }
      if (c && d) targyak.push({ id: w.id, doboz: c, horgony: null, teljes: d, ...(reszek ? { reszek } : {}) })
    }
    targyakKozol(targyak)
  }

  /** Hands the object boxes to the page's labels when they changed since the last frame (whole px: a sub-pixel drift writes nothing). */
  function targyakKozol(lista: TargyHely[]): void {
    // the anchor too: a chapter's box can stay while its anchor moves (the pinned Gépadat minute, the chosen Honlap block), and the leader line follows the anchor
    const px = (d: { x0: number; y0: number; x1: number; y1: number } | undefined): string => (d ? [d.x0, d.y0, d.x1, d.y1].map(Math.round).join(',') : '-')
    // and the camera's place while an object with parts (a marker stop) is on screen: the page's markers wait for the camera to arrive, and a camera easing in the last sub-pixel steps moves no box
    const p = halado.sima
    const kulcs =
      lista.map((t) => `${t.id}:${px(t.doboz)}:${t.horgony ? `${Math.round(t.horgony.x)},${Math.round(t.horgony.y)}` : '-'}:${px(t.teljes)}:${(t.reszek ?? []).map((r) => `${r.i}${r.fokusz ? '*' : ''}${px(r.doboz)}${r.horgony ? `${Math.round(r.horgony.x)},${Math.round(r.horgony.y)}` : '-'}`).join(';')}`).join('|') +
      (lista.some((t) => t.reszek) ? `@${Math.round(p * 1e4)}` : '')
    if (kulcs === targyakKulcs) return
    targyakKulcs = kulcs
    targyakUtolso = lista
    const cb = beallitas.targyak
    if (!cb) return
    try {
      cb(lista, p)
    } catch {
      /* the page's own error never stops the world */
    }
  }

  /** Takes the screens the page points at (indices of the works station; unknown ones are ignored, none: every screen back to full light). */
  function munkaKijelol(lista: readonly number[]): void {
    // the parts of the current marker stop: the works station's screens, or the Bizalom line's nodes (one group each)
    const n = Math.max(munkaD?.kepernyok.length ?? 0, bizalomD?.reszek ?? 0)
    const jo = lista.filter((i) => Number.isInteger(i) && i >= 0 && i < n)
    munkaEmel = jo.length > 0 ? jo : null
    keres()
  }

  /** Eases the per-group brightness toward the pointed-at screens (time constant 0.12 s, at once for `dt` Infinity); true while it moves. */
  function munkaSulyLep(dt: number): boolean {
    let mozog = false
    const f = dt === Infinity ? 1 : 1 - Math.exp(-dt / 0.12)
    for (let k = 0; k < CSOPORT_MAX; k++) {
      const cel = munkaEmel === null || munkaEmel.includes(k) ? 1 : MUNKA_HALVANY
      const uj = munkaSuly[k] + (cel - munkaSuly[k]) * f
      munkaSuly[k] = Math.abs(cel - uj) < 0.004 ? cel : uj
      if (munkaSuly[k] !== cel) mozog = true
    }
    bizalomSuly.set(munkaSuly)
    bizalomSuly[VONAL_CSOPORT] = 1
    return mozog
  }

  /** Pins or clears minute `i` of the Gépadat run, and notifies the page when the change came from the world. */
  function gepadatRogzit(i: number | null, vilagbol: boolean): void {
    szondaRogzitett = i
    jatek = { id: 'gepadat', i }
    if (vilagbol) {
      document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'gepadat', i, forras: 'vilag' } }))
    }
    keres()
  }

  /** Tells the page the minute a resting mouse names on the ribbon, or that no mouse names one, when that changed: a preview (`elonezet`), never a pin, so the range and `jatek` stay. */
  function gepadatMutat(i: number | null): void {
    if (i === gepadatElonezet) return
    gepadatElonezet = i
    document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'gepadat', i, forras: 'vilag', elonezet: true } }))
  }

  /** Selects or clears block `i` of the Honlap grid, starts a particle burst when the world is not still and the picture is formed on screen, and notifies the page when the choice came from the world. */
  function honlapValaszt(i: number | null, vilagbol: boolean, pont: { x: number; y: number } | null): void {
    honlapBlokk = i
    jatek = { id: 'honlap', i }
    const kepen = vetitesek.some((w) => w.id === 'reszecskek' && w.v.forma > 0.7 && w.gain > 0.5)
    if (i !== null && !mozdulatlan() && kepen) {
      burst = 1
      burstT0 = performance.now()
      if (pont) {
        burstPont = pont
      } else {
        // a choice from the page has no tap point: the burst centres on the block, projected with the canvas size read as `feliratFrissit` reads it
        const sw = Math.max(1, root.clientWidth)
        const sh = Math.max(1, root.clientHeight)
        const elso = vetitesek.find((w) => w.id === 'reszecskek')
        const geo = honlapGeo()
        const k =
          elso && geo && sw > 0 && sh > 0
            ? kepre(elso.v.vp, honlapCellaKozep(Math.floor(i / geo.oszlop), i % geo.oszlop, geo), sw, sh)
            : null
        burstPont = k ? { x: (k.x / sw) * 2 - 1, y: 1 - (k.y / sh) * 2 } : { x: 0, y: 0 }
      }
    } else if (mozdulatlan()) {
      burst = 0
      burstT0 = null
    }
    if (vilagbol) {
      document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'honlap', i, forras: 'vilag' } }))
    }
    keres()
  }

  /** Clears an active Kapcsolat replay and restores the route's own formation clock. */
  function replayVege(): void {
    replayKezdet = null
    if (kapcsolatKepzes) kapcsolatKepzes.oraFelulir = null
  }

  /** Starts a Kapcsolat address replay (when motion is allowed) and, when triggered from the world, notifies the page. */
  function kapcsolatUjra(vilagbol: boolean): void {
    jatek = { id: 'kapcsolat', i: null }
    if (!mozdulatlan() && kapcsolatKepzes) {
      replayKezdet = performance.now() / 1000
      kapcsolatKepzes.oraFelulir = (ora) => ujragepeles(ora, replayKezdet, performance.now() / 1000, kapcsolatTeljes)
    }
    if (vilagbol) {
      document.dispatchEvent(new CustomEvent<JatekEsemeny>(JATEK_ESEMENY, { detail: { jatek: 'kapcsolat', i: null, forras: 'vilag' } }))
    }
    keres()
  }

  /** Whether the viewport client point `(cx, cy)` hits the drawn Kapcsolat address in the last drawn frame (never call inside `rajz()`). */
  function cimAlatt(cx: number, cy: number): boolean {
    if (!kapcsolatDoboz) return false
    const w = vetitesek.find((m) => m.id === 'kapcsolat')
    if (!w || w.gain <= 0.5) return false
    const sw = Math.max(1, root.clientWidth)
    const sh = Math.max(1, root.clientHeight)
    const r = root.getBoundingClientRect()
    return cimTalalat(kapcsolatDoboz, w.v.vp, sw, sh, cx - r.left, cy - r.top)
  }

  /** The drawn Kapcsolat address box in viewport CSS px for the last drawn frame, or null when off screen. */
  function cimEkran(): { x0: number; y0: number; x1: number; y1: number } | null {
    if (!kapcsolatDoboz) return null
    const w = vetitesek.find((m) => m.id === 'kapcsolat')
    if (!w || w.gain <= 0.5) return null
    const sw = Math.max(1, root.clientWidth)
    const sh = Math.max(1, root.clientHeight)
    const k = cimKeret(kapcsolatDoboz, w.v.vp, sw, sh)
    if (!k) return null
    const r = root.getBoundingClientRect()
    return { x0: k.x0 + r.left, y0: k.y0 + r.top, x1: k.x1 + r.left, y1: k.y1 + r.top }
  }

  /** The probe: the sample nearest to a resting mouse, or the pinned minute, while the thread is what the scene shows (it yields as the picture forms, like the labels). */
  function szondaFrissit(v: Vetites, jelenet: Jelenet, sw: number, sh: number, gain: number, kop: { x: number; y: number } | null): void {
    const o = (1 - sm(0.3, 0.7, v.forma)) * giris * gain
    if (kop && o > 0.02 && jelenet.szonda) {
      const t = jelenet.szonda(v, sw, sh, kop.x, kop.y)
      if (t) gepadatRogzit(t.i, true)
      else if (szondaRogzitett !== null) gepadatRogzit(null, true)
    }
    const m = szondaPoz && o > 0.02 && jelenet.szonda ? jelenet.szonda(v, sw, sh, szondaPoz.x, szondaPoz.y) : null
    gepadatMutat(m ? m.i : null)
    let c: { x: number; y: number; i: number } | null = m
    if (!c && szondaRogzitett !== null && o > 0.02 && elsoPalya) {
      const i = szondaRogzitett
      const p = gepadatPont(elsoPalya, i, v.vp, sw, sh)
      if (p && p.x >= 0 && p.x <= sw && p.y >= 0 && p.y <= sh) c = { x: p.x, y: p.y, i }
    }
    if (c) {
      hud.szondaIr({ x: c.x, y: c.y, o, szoveg: KALAND.gepadat.olvasat(c.i) })
      return
    }
    const geo = honlapBlokk !== null && v.forma > 0.7 && gain > 0.5 ? honlapGeo() : null
    if (geo && honlapBlokk !== null) {
      const p = kepre(v.vp, honlapCellaKozep(Math.floor(honlapBlokk / geo.oszlop), honlapBlokk % geo.oszlop, geo), sw, sh)
      if (p && p.x >= 0 && p.x <= sw && p.y >= 0 && p.y <= sh) {
        hud.szondaIr({ x: p.x, y: p.y, o: giris * gain, szoveg: '' })
        return
      }
    }
    hud.szondaIr(null)
  }

  /** The synchronous cost of one frame at the current state (a draw plus a one-pixel readback): independent of the display's refresh rate and of any requestAnimationFrame throttle. */
  function koltseg(n = 8): number {
    if (!gl) return 0
    const px = new Uint8Array(4)
    const ts: number[] = []
    for (let i = 0; i < n; i++) {
      const a = performance.now()
      rajz()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      if (i >= 2) ts.push(performance.now() - a)
    }
    ts.sort((a, b) => a - b)
    return ts[ts.length >> 1]
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // the frame loop
  const keres = (): void => {
    if (!raf && nyitott && fazis === 'nyitva' && !toltesTart) raf = requestAnimationFrame(ciklus)
  }

  function fejlec(): void {
    if (!diagnosztika) return
    const l = letra
    hud.diag.textContent = `GPU: ${renderer} · fordítás ${fordit === null ? '-' : fordit.toFixed(0)} ms · képkocka: medián ${f1(l.utolso?.median ?? null)} ms, átlag ${f1(l.utolso?.ort ?? null)} ms, p95 ${f1(l.utolso?.p95 ?? null)} ms (${l.ablak}. ablak)${gpuKoltseg == null ? '' : ` · GPU-költség ${gpuKoltseg.toFixed(1)} ms${kapElkapva ? ' (a képkockaszám korlátozott, nem a GPU)' : ''}`} · ${W}×${H} px, skála ${skala.toFixed(2)} · ${l.szint}${hdr ? '' : ' · LDR'}${l.rogzitve ? ' · rögzítve' : ''} · nézet: ${NEZET_NEV[nezetKi(halado.sima).id]}${nezetRogzitett ? ' (rögzítve)' : ''} · hatás ${post ? GAZDAG_HATASOK.filter((n) => post!.hatasok[n].be).length : 0}/${GAZDAG_HATASOK.length} · réteg ${RETEGEK.filter((n) => retegek[n]).length}/${RETEGEK.length}${megjegyzesek.length ? ' · ' + megjegyzesek[megjegyzesek.length - 1] : ''}`
  }

  function letraLepes(r: LetraLepes): void {
    kapElkapva = letra.kap
    if (r.tipus === 'hatasKi') {
      // the first rung: the mirror and the costly effects go (and with them the 150,000 particles), the world is what the V2 ladder was measured on
      if (post) for (const n of GAZDAG_HATASOK) post.hatasok[n].be = false
      retegek.tukor = false
      frissitDb()
      if (post) hud.kulcsokFrissit(post.hatasok, retegek, nezetRogzitett)
      jegyzet(`mirror and effects off at ${r.ort.toFixed(1)} ms, GPU ${r.gpu.toFixed(1)} ms`)
    } else if (r.tipus === 'skala') {
      skala = r.skala
      meret()
      jegyzet(`scale ${skala.toFixed(2)} at ${r.ort.toFixed(1)} ms, GPU ${r.gpu.toFixed(1)} ms`)
    } else if (r.tipus === 'konnyu') {
      frissitDb()
      dpr = Math.min(dpr, 1)
      skala = r.skala
      meret()
      jegyzet(`light tier at ${r.ort.toFixed(1)} ms, GPU ${r.gpu.toFixed(1)} ms`)
    } else if (r.tipus === 'kap') {
      jegyzet(`interval ${r.ort.toFixed(1)} ms but GPU ${r.gpu.toFixed(1)} ms: frame rate capped, no step`)
    } else if (r.tipus === 'iker') {
      jegyzet(`DOM twin at GPU ${r.gpu.toFixed(1)} ms`)
      fazis = 'hiba'
      hiba = `ladder: GPU cost ${r.gpu.toFixed(1)} ms`
      fejlec()
      bezar('letra')
    }
  }

  /** The line under the camera for a chapter and the sample the scene names (the first scene's index of a minute; chapter 3's year cell; chapter 4's sheet). */
  function olvasat(id: FejezetId, i: number | null): string {
    switch (id) {
      case 'gepadat':
        return i !== null ? KALAND.gepadat.olvasat(i) : KALAND.honlap.olvasat
      case 'honlap':
        return KALAND.honlap.olvasat
      case 'munkak':
        // the screen in front of the camera, by its own id (the station's order is the pictures' order, MUNKA_KEPEK)
        return i !== null ? (KALAND.munkak.tetelek.find((t) => t.id === munkaD?.kepernyok[i]?.id)?.cim ?? '') : KALAND.munkak.cim
      case 'bizalom':
        return KALAND.bizalom.mondat
      case 'kapcsolat':
        return KALAND.kapcsolat.valaszido
    }
  }

  /** Eases the frame toward the free area the page asked for (time constant 0.2 s, the last half pixel or so at once; `dt` Infinity: at once) and sets the framing; true while it moves. */
  function keretLep(dt: number): boolean {
    const cel = keretCel()
    const a = dt === Infinity ? 1 : 1 - Math.exp(-dt / 0.2)
    let mozog = false
    for (const n of ['x0', 'y0', 'x1', 'y1'] as const) {
      const d = cel[n] - keretMost[n]
      if (Math.abs(d) < 4e-4) keretMost[n] = cel[n]
      else {
        keretMost[n] += d * a
        mozog = true
      }
    }
    keretKi = { sx: keretMost.x1 - keretMost.x0, sy: keretMost.y1 - keretMost.y0, tx: keretMost.x0 + keretMost.x1 - 1, ty: 1 - (keretMost.y0 + keretMost.y1) }
    return mozog
  }

  /**
   * The frame the page's free area asks for, in fractions of the canvas as it is now; the whole canvas when there is none, before the canvas has a size, or when the area is under a tenth of it.
   * Cut to the canvas, unless the page let it run past the edges (`keretKilog`): then kept as it is, within two canvases of the screen, even wholly off the screen (a window of the page that has
   * scrolled away keeps its picture with it, instead of the picture jumping to the whole canvas).
   */
  function keretCel(): Doboz {
    const sw = root.clientWidth
    const sh = root.clientHeight
    const d = keretPx
    const teljes = { x0: 0, y0: 0, x1: 1, y1: 1 }
    if (!d || sw < 1 || sh < 1) return teljes
    const f = keretKilog
      ? { x0: korl(d.x0 / sw, -2, 3), y0: korl(d.y0 / sh, -2, 3), x1: korl(d.x1 / sw, -2, 3), y1: korl(d.y1 / sh, -2, 3) }
      : { x0: korl(d.x0 / sw, 0, 1), y0: korl(d.y0 / sh, 0, 1), x1: korl(d.x1 / sw, 0, 1), y1: korl(d.y1 / sh, 0, 1) }
    return f.x1 - f.x0 >= 0.1 && f.y1 - f.y0 >= 0.1 ? f : teljes
  }

  /** The page's free area (CSS px of the viewport), or null for the whole canvas; `mod` as Vilag.keret says. */
  function keretAllit(d: Doboz | null, mod?: { azonnal?: boolean; kilog?: boolean }): void {
    const uj = d ? { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 } : null
    const regi = keretPx
    const kilog = mod?.kilog === true
    if (kilog === keretKilog && (uj === regi || (uj && regi && uj.x0 === regi.x0 && uj.y0 === regi.y0 && uj.x1 === regi.x1 && uj.y1 === regi.y1))) return
    keretPx = uj
    keretKilog = kilog
    if (mod?.azonnal === true) keretAzonnal = true
    keres()
  }

  function ciklus(now: number): void {
    raf = 0
    if (!nyitott || fazis !== 'nyitva' || merjFut || !gl) return
    // a touch device draws at most ~60 frames a second (a 120 Hz phone would double the heat for the same picture): an early frame is skipped, the clock below stays on the drawn one
    if (kockaKihagy(now, last, erintes)) {
      raf = requestAnimationFrame(ciklus)
      return
    }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60
    last = now
    const still = mozdulatlan()
    giris = still ? 1 : Math.min(1, giris + dt / 0.9)
    const mozog = halado.lep(dt, still) || giris < 1
    // the camera director's frame eases toward the area the page keeps free, at once while the world is still
    const keretMozog = keretLep(still || keretAzonnal ? Infinity : dt)
    keretAzonnal = false
    const munkaMozog = munkaSulyLep(still ? Infinity : dt)
    if (burstT0 !== null) {
      burst = still ? 0 : burstErtek((now - burstT0) / 1000)
      if (burst === 0) burstT0 = null
    }
    // on performance.now(), the clock replayKezdet was taken on: the frame's timestamp can lag the event that started the replay, and a negative elapsed time would end it at once
    if (replayKezdet !== null && (still || ujragepelesAllas(replayKezdet, performance.now() / 1000) === 0)) replayVege()
    if (!still) t += dt
    // the pointer: eased, a force for 1.2 s after the last move (a response to input, never idle motion); none at all while the world is still
    const aktiv = !still && now - mutatoIdo < 1200
    mutato.x += (mx - mutato.x) * Math.min(1, dt * 8)
    mutato.y += (my - mutato.y) * Math.min(1, dt * 8)
    mutato.er += ((aktiv ? 1 : 0) - mutato.er) * Math.min(1, dt * 6)
    if (still) mutato.er = 0
    // the opening picture's probe: a resting mouse on the picture lights the dust under it, a finger moving over it does too, a still world has none
    jelfutasFeny = still ? 0 : jelfutasFeny + ((szondaPoz ? 1 : mutato.er * 0.7) - jelfutasFeny) * Math.min(1, dt * 6)
    rajz()
    feliratFrissit()
    hud.cimIr(FEJEZETEK.map((f) => cimLathato(f.id, halado.sima) * giris))
    kocka++

    // the readout: the true sample under the camera, in the scene of the chapter the visitor is in (for the viewport the scenes were drawn for)
    const asp = aspKi
    const fej = fejezetAt(halado.sima)
    if (fej.id !== fejezetId) {
      fejezetId = fej.id
      hud.fejezetJelol(fejezetId)
    }
    const jelenet = jelenetek.get(fej.jelenet)
    if (jelenet) {
      const pl = jelenetPl(fej.jelenet, halado.sima)
      hud.olvasatIr(olvasat(fej.id, jelenet.minta(pl, asp)))
    }

    // the ladder: frame intervals decide, the synchronous GPU cost arbitrates (letra.ts). Not while the world is still: frames are rare then and say nothing about the load.
    if (!still && (!proba || proba.leptek)) {
      const r = letra.kocka(dt * 1000, () => {
        gpuKoltseg = proba?.koltseg ?? koltseg()
        return gpuKoltseg
      })
      if (r) {
        letraLepes(r)
        fejlec()
        if (!nyitott) return
      }
    } else if (still) letra.nullaz()
    if (!still || mozog || keretMozog || munkaMozog || szinCel !== null || mutato.er > 0.01 || jelfutasFeny > 0.01 || burst > 0 || replayKezdet !== null) keres()
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // input (wired when the world opens, removed when it closes)
  const allit = (p: number, azonnal = false): void => {
    if (azonnal) halado.ugrik(p)
    else halado.allit(p)
    hud.csuszka.value = String(Math.round(halado.cel * 1000))
    keres()
  }
  const setMutato = (x: number, y: number): void => {
    const r = root.getBoundingClientRect()
    mx = ((x - r.left) / r.width) * 2 - 1
    my = 1 - ((y - r.top) / r.height) * 2
    mutatoIdo = performance.now()
    keres()
  }
  const ikerben = (e: Event): boolean => e.target instanceof Node && hud.iker.contains(e.target)
  const onWheel = (e: WheelEvent): void => {
    if (ikerben(e)) return // the twin panel scrolls like any panel while it holds the focus
    e.preventDefault()
    allit(halado.cel + (e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * 0.0007 * ELSO_SZAKASZ) // the first scene keeps the pace it had as the whole route
  }
  const onTouchStart = (e: TouchEvent): void => {
    if (!ikerben(e)) ty0 = e.touches[0].clientY
  }
  const onTouchMove = (e: TouchEvent): void => {
    if (ty0 === null) return
    const y = e.touches[0].clientY
    allit(halado.cel - ((y - ty0) / (innerHeight * 1.1)) * ELSO_SZAKASZ)
    ty0 = y
    setMutato(e.touches[0].clientX, y)
  }
  const onTouchEnd = (): void => {
    ty0 = null
    mutatoIdo = -1e9
  }
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault()
      bezar('esc')
      return
    }
    const cel = e.target instanceof Element ? e.target : null
    if (cel === hud.csuszka || cel?.closest('button, a, input, textarea, select')) return
    const lep: Record<string, number> = { ArrowDown: 0.03 * ELSO_SZAKASZ, ArrowUp: -0.03 * ELSO_SZAKASZ, PageDown: 0.12 * ELSO_SZAKASZ, PageUp: -0.12 * ELSO_SZAKASZ, ' ': 0.12 * ELSO_SZAKASZ }
    if (e.key in lep) {
      e.preventDefault()
      allit(halado.cel + lep[e.key])
    } else if (e.key === 'Home') allit(0)
    else if (e.key === 'End') allit(1)
  }
  const onPointer = (e: PointerEvent): void => {
    // a mouse resting over the picture of the world (not over a control, not a finger) is what the probe follows
    const r = root.getBoundingClientRect()
    const cel = e.target instanceof Element ? e.target : null
    szondaPoz = e.pointerType === 'mouse' && !cel?.closest('button, a, input, textarea, select, .vilag-iker') ? { x: e.clientX - r.left, y: e.clientY - r.top } : null
    setMutato(e.clientX, e.clientY)
  }
  const onPointerLeave = (): void => {
    szondaPoz = null
    hud.szondaIr(null)
  }
  /** Whether the event target belongs to the world (outside page controls and panel boxes). */
  const vilagCel = (e: Event): boolean => !(e.target instanceof Element && e.target.closest(NEM_VILAG))
  /** Whether a press may become a game gesture now: only on the open world, and never while the Mérés key draws its fixed configurations (a tap queued while loading or measuring would be replayed later by the first frame). */
  const jatszhato = (): boolean => fazis === 'nyitva' && !merjFut
  /** Moves the camera pointer and updates the mouse probe position in background mode. */
  const onHatterPointer = (e: PointerEvent): void => {
    const r = root.getBoundingClientRect()
    szondaPoz = e.pointerType === 'mouse' && vilagCel(e) ? { x: e.clientX - r.left, y: e.clientY - r.top } : null
    setMutato(e.clientX, e.clientY)
  }
  /** Records the start of a primary pointer press on the world in background mode. */
  const onHatterLe = (e: PointerEvent): void => {
    const ok = jatszhato()
    nyomas = ok && e.isPrimary && vilagCel(e) ? { id: e.pointerId, tipus: e.pointerType, x: e.clientX, y: e.clientY, t: e.timeStamp } : null
    cimNyomas =
      ok && e.isPrimary && e.button === 0 && vilagCel(e) && cimAlatt(e.clientX, e.clientY)
        ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, kesz: false }
        : null
  }
  /** Turns a completed world click or tap into a pending hit test for the next frame. */
  const onHatterFel = (e: PointerEvent): void => {
    const c = cimNyomas
    cimNyomas = null
    const n = nyomas
    nyomas = null
    if (!jatszhato()) return
    if (c && e.pointerId === c.id && !c.kesz && nyomasFajta(e.clientX - c.x, e.clientY - c.y, e.timeStamp - c.t) === 'hosszu') {
      kapcsolatUjra(true)
    }
    if (!n || e.pointerId !== n.id) return
    if (vilagKattintas(n.tipus, e.clientX - n.x, e.clientY - n.y, e.timeStamp - n.t, e.button)) {
      const r = root.getBoundingClientRect()
      koppintas = { x: e.clientX - r.left, y: e.clientY - r.top }
      keres()
    }
  }
  /** Clears an active press when the browser cancels the pointer gesture. */
  const onHatterMegszakit = (): void => {
    nyomas = null
    cimNyomas = null
  }
  /** The mouse left the window (a `pointerout` with no element to go to): it no longer rests on the world, so a lane highlight or a hover reading does not stay. */
  const onHatterKi = (e: PointerEvent): void => {
    if (e.relatedTarget === null) onElhagy()
  }
  /** The window lost the pointer or the focus: forget the resting mouse and let the next frame drop what it showed. */
  const onElhagy = (): void => {
    if (szondaPoz === null) return
    szondaPoz = null
    keres()
  }
  /** Removes every listener background mode adds when it opens: a close and a failed open both call it, so a world that never opened leaves nothing on the window or the document. */
  const hatterLeszed = (): void => {
    window.removeEventListener('pointermove', onHatterPointer)
    window.removeEventListener('pointerdown', onHatterLe)
    window.removeEventListener('pointerup', onHatterFel)
    window.removeEventListener('pointercancel', onHatterMegszakit)
    window.removeEventListener('contextmenu', onHatterMenu)
    window.removeEventListener('blur', onElhagy)
    document.removeEventListener('pointerout', onHatterKi)
    document.removeEventListener(JATEK_ESEMENY, onJatek)
  }
  /** Suppresses the browser context menu on a long press that started on the drawn Kapcsolat address and triggers the replay when due. */
  const onHatterMenu = (e: MouseEvent): void => {
    if (vilagCel(e) && cimNyomas && cimMenu(cimNyomas, e.clientX, e.clientY)) {
      e.preventDefault()
      if (!cimNyomas.kesz && e.timeStamp - cimNyomas.t >= HOSSZU_NYOMAS) {
        cimNyomas.kesz = true
        kapcsolatUjra(true)
      }
    }
  }
  /** Applies a game choice sent by the page: a Kapcsolat replay, a Honlap block, or a Gépadat minute. The world keeps a choice whether or not its scene is on screen and draws it while it is. */
  const onJatek = (e: Event): void => {
    const d = (e as CustomEvent<JatekEsemeny>).detail
    if (!d || d.forras !== 'lap') return
    if (d.jatek === 'munkak') {
      munkaKijelol(d.kijeloltek ?? (typeof d.i === 'number' ? [d.i] : []))
      return
    }
    if (d.jatek === 'kapcsolat') {
      if (vetitesek.some((w) => w.id === 'kapcsolat' && w.gain > 0.5)) kapcsolatUjra(false)
      return
    }
    if (d.jatek === 'honlap') {
      if (d.i === null) {
        honlapValaszt(null, false, null)
        return
      }
      if (typeof d.i === 'number' && Number.isInteger(d.i) && d.i >= 0 && d.i < MINTAK.honlap.racs.oszlop * MINTAK.honlap.racs.sor) {
        honlapValaszt(d.i, false, null)
      }
      return
    }
    if (d.jatek !== 'gepadat') return
    if (d.i === null) {
      gepadatRogzit(null, false)
      return
    }
    if (typeof d.i === 'number' && Number.isInteger(d.i) && d.i >= 0 && d.i < MINTAK.gepadat.ertekek.length) {
      gepadatRogzit(d.i, false)
    }
  }
  const onLathatosag = (): void => {
    if (!document.hidden) {
      last = 0
      letra.nullaz()
      keres()
    }
  }
  const onMotion = (e: MediaQueryListEvent): void => {
    if (hatter && e.matches) {
      bezar('mozgas')
      return
    }
    last = 0
    keres()
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { meret(); keres() }) : null

  const nyugodtAllit = (be: boolean): void => {
    nyugodt = be
    hud.nyugodt.setAttribute('aria-pressed', String(be))
    if (be) {
      halado.ugrik(halado.cel)
      mutato.er = 0
    }
    last = 0
    keres()
  }

  hud.csuszka.addEventListener('input', () => allit(hud.csuszka.valueAsNumber / 1000))
  for (const f of FEJEZETEK) hud.utGombok.get(f.id)?.addEventListener('click', () => allit(f.nyugalom))
  hud.nyugodt.addEventListener('click', () => nyugodtAllit(!nyugodt))
  hud.kilep.addEventListener('click', () => bezar('kulcs'))
  hud.hibaKilep.addEventListener('click', () => bezar('kulcs'))
  hud.merj.addEventListener('click', () => void merj())
  hud.letra.addEventListener('click', () => {
    letra.rogzitve = !letra.rogzitve
    hud.letra.setAttribute('aria-pressed', String(letra.rogzitve))
    hud.letra.textContent = letra.rogzitve ? 'Minőség: rögzítve' : 'Minőség: auto'
    fejlec()
  })
  // the review build's keys: the look, the costly effects, the layers (one function applies a change from a key and from the API alike)
  const kulcsokKi = (): void => {
    if (post) hud.kulcsokFrissit(post.hatasok, retegek, nezetRogzitett)
    fejlec()
    keres()
  }
  const hatasAllit = (nev: HatasNev, be: boolean, ero?: number): void => {
    if (!post) return
    post.hatasok[nev].be = be
    if (ero !== undefined) post.hatasok[nev].ero = ero
    if (nev === 'sok') frissitDb()
    kulcsokKi()
  }
  const retegAllit = (nev: RetegNev, be: boolean): void => {
    retegek[nev] = be
    kulcsokKi()
  }
  const nezetAllit = (id: NezetId | null): void => {
    nezetRogzitett = id
    kulcsokKi()
  }
  for (const [k, g] of hud.kulcsok.hatas) g.addEventListener('click', () => post && hatasAllit(k, !post.hatasok[k].be))
  for (const [k, g] of hud.kulcsok.reteg) g.addEventListener('click', () => retegAllit(k, !retegek[k]))
  for (const [k, g] of hud.kulcsok.nezet) g.addEventListener('click', () => nezetAllit(k === 'auto' ? null : k))
  for (const [k, g] of hud.kulcsok.tolt) {
    g.addEventListener('click', () => {
      toltesKepAllit(k === 'ki' ? null : Number(k))
      for (const [k2, g2] of hud.kulcsok.tolt) g2.setAttribute('aria-pressed', String(k2 === k))
    })
  }
  if (!hatter) {
    root.addEventListener('wheel', onWheel, { passive: false })
    root.addEventListener('touchstart', onTouchStart, { passive: true })
    root.addEventListener('touchmove', onTouchMove, { passive: true })
    root.addEventListener('touchend', onTouchEnd, { passive: true })
    root.addEventListener('keydown', onKey)
    root.addEventListener('pointermove', onPointer)
    root.addEventListener('pointerleave', onPointerLeave)
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // the "Mérés" key: the synchronous cost of one frame in nineteen fixed configurations. Every effect and layer is measured ALONE against the bare base (all effects and layers off, the stage look
  // pinned so that the base is the same in every row), then the look as it stands on the route at three places of the first scene (written in its own progress: 0.1 is the wide opening, 0.35 the flight
  // (the comets), 0.9 the picture close up) and once at render scale 0.7, then the three formation scenes where each chapter reads best, one hand-over where two scenes are drawn at once, and the three game rows at the end.
  async function merj(n = 30): Promise<string[]> {
    if (merjFut || !gl || !post || !nyitott) return []
    merjFut = true
    hud.merj.disabled = true
    hud.merj.textContent = 'Mérés fut…'
    const g = gl
    const hatasok = post.hatasok
    const mentve = {
      skala,
      cel: halado.cel,
      sima: halado.sima,
      seb: halado.seb,
      t,
      be: GAZDAG_HATASOK.map((k) => hatasok[k].be),
      ret: { ...retegek },
      rogzitett: nezetRogzitett,
      burst,
      burstPont,
      oraFelulir: kapcsolatKepzes?.oraFelulir ?? null,
    }
    const px = new Uint8Array(4)
    const sor: string[] = []
    type Sor = { cim: string; hatas?: HatasNev; reteg?: RetegNev; igy?: boolean; s: number; p: number; jatek?: 'honlap' | 'kapcsolat'; nyitas?: true }
    const E = ELSO_SZAKASZ
    const kulcs = (id: FejezetId): number => FEJEZETEK.find((f) => f.id === id)?.nyugalom ?? 0
    const cfg: Sor[] = [
      { cim: 'alap', s: 1, p: 0.1 * E },
      { cim: 'alap', s: 1, p: 0.9 * E },
      { cim: '+ mélységélesség', hatas: 'melyseg', s: 1, p: 0.1 * E },
      { cim: '+ fénycsóva', hatas: 'fenycsova', s: 1, p: 0.1 * E },
      { cim: '+ por', hatas: 'por', s: 1, p: 0.1 * E },
      { cim: '+ több részecske', hatas: 'sok', s: 1, p: 0.1 * E },
      { cim: '+ rács', reteg: 'racs', s: 1, p: 0.1 * E },
      { cim: '+ tükör', reteg: 'tukor', s: 1, p: 0.1 * E },
      { cim: 'nézet így', igy: true, s: 1, p: 0.1 * E },
      { cim: 'nézet így', igy: true, s: 1, p: 0.35 * E },
      { cim: 'nézet így', igy: true, s: 1, p: 0.9 * E },
      { cim: 'nézet így', igy: true, s: 0.7, p: 0.9 * E },
      // the formation scenes at the place where each chapter reads best, and the hand-over where two scenes are drawn at once
      ...FEJEZETEK.slice(2).map((f): Sor => ({ cim: 'nézet így', igy: true, s: 1, p: f.nyugalom })),
      { cim: 'nézet így, két jelenet', igy: true, s: 1, p: ATMENET_KOZEP[1] },
      // the games, each pinned at its chapter's key
      { cim: 'Honlap szórás', igy: true, s: 1, p: kulcs('honlap'), jatek: 'honlap' },
      { cim: 'Kapcsolat újragépelés', igy: true, s: 1, p: kulcs('kapcsolat'), jatek: 'kapcsolat' },
      // the opening picture (jelfutas.ts) as the visitor's first frame, with the look and the effects as they are set
      { cim: 'nyitókép', igy: true, s: 1, p: 0, nyitas: true },
    ]
    try {
      for (const r of cfg) {
        for (const [i, k] of GAZDAG_HATASOK.entries()) hatasok[k].be = r.igy ? mentve.be[i] : k === r.hatas
        for (const k of RETEGEK) retegek[k] = r.igy ? mentve.ret[k] : k === r.reteg
        nezetRogzitett = r.igy ? mentve.rogzitett : 'szinpad'
        skala = r.s
        frissitDb()
        halado.ugrik(r.p)
        meresSzalag = !r.nyitas
        burst = r.jatek === 'honlap' ? 1 : 0
        if (r.jatek === 'honlap') burstPont = { x: 0, y: 0 }
        if (kapcsolatKepzes) kapcsolatKepzes.oraFelulir = r.jatek === 'kapcsolat' ? (ora) => ujragepeles(ora, 0, UJRAGEPELES_HOSSZ / 2, kapcsolatTeljes) : null
        meret()
        const ts: number[] = []
        for (let i = 0; i < n; i++) {
          t += 1 / 60
          const a = performance.now()
          rajz()
          g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px)
          const d = performance.now() - a
          if (i >= 6) ts.push(d)
          if (i % 6 === 5) {
            await new Promise((res) => setTimeout(res, 0))
            if (megsemmisitve || gl !== g) return sor // the world was torn down (or lost its context) while measuring: stop, the rows so far stand
          }
        }
        ts.sort((a, b) => a - b)
        sor.push(`${r.cim}${r.igy ? ` (${NEZET_NEV[nezetKi(r.p).id]})` : ''} · skála ${r.s} · mélység ${+r.p.toFixed(3)} · ${db / 1000}k: medián ${ts[ts.length >> 1].toFixed(1)} ms (min ${ts[0].toFixed(1)}) · ${W}×${H}`)
        hud.merjKi.textContent = sor.join('\n')
        hud.merjKi.hidden = false
      }
    } finally {
      meresSzalag = false
      skala = mentve.skala
      halado.cel = mentve.cel
      halado.sima = mentve.sima
      halado.seb = mentve.seb
      t = mentve.t
      for (const [i, k] of GAZDAG_HATASOK.entries()) hatasok[k].be = mentve.be[i]
      Object.assign(retegek, mentve.ret)
      nezetRogzitett = mentve.rogzitett
      burst = mentve.burst
      burstPont = mentve.burstPont
      if (kapcsolatKepzes) kapcsolatKepzes.oraFelulir = mentve.oraFelulir
      frissitDb()
      meret()
      merjFut = false
      last = 0
      letra.nullaz()
      hud.merj.disabled = false
      hud.merj.textContent = 'Mérés'
      if (post) hud.kulcsokFrissit(post.hatasok, retegek, nezetRogzitett)
      fejlec()
      keres()
    }
    return sor
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // open and close
  async function megnyit(): Promise<void> {
    if (megsemmisitve) throw new Error('destroyed')
    if (nyitott) return
    nyitott = true
    const sajat = ++nyitasSzam
    if (hatter) {
      const hely = beallitas.hely ?? document.body
      if (!root.isConnected) hely.append(root)
      document.addEventListener('visibilitychange', onLathatosag)
      rmValtas.addEventListener('change', onMotion)
      window.addEventListener('pointermove', onHatterPointer, { passive: true })
      window.addEventListener('pointerdown', onHatterLe, { passive: true })
      window.addEventListener('pointerup', onHatterFel, { passive: true })
      window.addEventListener('pointercancel', onHatterMegszakit, { passive: true })
      window.addEventListener('contextmenu', onHatterMenu)
      window.addEventListener('blur', onElhagy)
      document.addEventListener('pointerout', onHatterKi, { passive: true })
      document.addEventListener(JATEK_ESEMENY, onJatek)
      ro?.observe(root)
      try {
        if (fazis === 'hiba') throw new Error(hiba ?? 'the world failed')
        await elokeszit()
      } catch (e) {
        if (sajat === nyitasSzam) {
          nyitott = false
          document.removeEventListener('visibilitychange', onLathatosag)
          rmValtas.removeEventListener('change', onMotion)
          hatterLeszed()
          ro?.unobserve(root)
        }
        throw e
      }
      if (!nyitott || sajat !== nyitasSzam) return
      hud.nyitva(true)
      fazis = 'nyitva'
      giris = mozdulatlan() ? 1 : 0
      last = 0
      fejezetId = fejezetAt(halado.sima).id
      keres()
      return
    }
    nyitoElem = beallitas.nyito ?? document.activeElement
    const hely = beallitas.hely ?? document.body
    if (!root.isConnected) hely.append(root)
    document.documentElement.classList.add('vilag-nyitva')
    hud.nyitva(true)
    const l = beallitas.lap
    if (l && !l.contains(root)) {
      lap = { el: l, volt: l.inert }
      l.inert = true
    }
    document.addEventListener('visibilitychange', onLathatosag)
    rmValtas.addEventListener('change', onMotion)
    ro?.observe(root)
    try {
      // A world that failed for good (preparing was refused or broke, the context was lost, the ladder gave up) still answers the click: with the one-sentence message and the exit key, never with nothing.
      if (fazis === 'hiba') throw new Error(hiba ?? 'the world failed')
      const keszVolt = lepesek.vege && fazis !== 'uj'
      if (!keszVolt) {
        toltesTart = true
        toltesElozo = 0
        toltesKi = 0
        frissitToltes()
        // Hold the focus inside the dialog while it prepares (so Escape works during loading); hand it to the slider at the end unless the visitor moved it.
        if (!root.contains(document.activeElement)) root.focus({ preventScroll: true })
      }
      await elokeszit()
      await toltesVege()
    } catch (e) {
      toltesTart = false
      hud.toltes(lepesek.kesznek, lepesek.osszes, false)
      // closed while preparing: keep the box shut and the focus where bezar() put it
      if (nyitott) {
        hud.hiba(KALAND.vezerlok.hiba)
        hud.hibaKilep.focus()
      }
      throw e
    }
    if (!nyitott || sajat !== nyitasSzam) return // closed while preparing, or opened again (the newer call finishes)
    fazis = 'nyitva'
    toltesTart = false
    if (toltesRaf) cancelAnimationFrame(toltesRaf)
    toltesRaf = 0
    giris = mozdulatlan() ? 1 : 0 // the atmosphere comes in over the first moments (the visitor is never kept waiting: the slider answers at once)
    hud.toltes(lepesek.kesznek, lepesek.osszes, false)
    last = 0
    fejezetId = fejezetAt(halado.sima).id
    hud.fejezetJelol(fejezetId)
    hud.csuszka.value = String(Math.round(halado.cel * 1000))
    keres()
    fejlec()
    if (document.activeElement === root || !root.contains(document.activeElement)) hud.elsoFokusz.focus({ preventScroll: true })
  }

  function bezar(ok: BezarOk = 'api'): void {
    if (!nyitott) return
    nyitott = false
    // Leave 'keszul' as it is: the preparation goes on unseen and its own handler sets 'kesz' (or 'hiba').
    if (fazis === 'nyitva') fazis = elokeszites && lepesek.vege ? 'kesz' : 'uj'
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    if (!hatter) hud.toltes(lepesek.kesznek, lepesek.osszes, false, true)
    toltesTart = false
    if (toltesRaf) cancelAnimationFrame(toltesRaf)
    toltesRaf = 0
    if (!hatter) hud.hiba(null)
    hud.nyitva(false)
    if (!hatter) document.documentElement.classList.remove('vilag-nyitva')
    document.removeEventListener('visibilitychange', onLathatosag)
    rmValtas.removeEventListener('change', onMotion)
    if (hatter) hatterLeszed()
    nyomas = null
    koppintas = null
    szondaPoz = null
    gepadatMutat(null)
    szondaRogzitett = null
    honlapBlokk = null
    burst = 0
    burstT0 = null
    cimNyomas = null
    replayVege()
    jatek = { id: null, i: null }
    ro?.disconnect()
    if (!hatter) {
      if (lap) {
        lap.el.inert = lap.volt
        lap = null
      }
      const fok = nyitoElem
      nyitoElem = null
      if (fok instanceof HTMLElement && fok.isConnected) fok.focus({ preventScroll: true })
    }
    beallitas.bezarva?.(ok)
  }

  function megsemmisit(): void {
    if (megsemmisitve) return
    bezar('api')
    megsemmisitve = true
    for (const j of jelenetek.values()) j.dispose()
    jelenetek.clear()
    jelfutas?.dispose()
    jelfutas = null
    kepProg?.dispose()
    kepProg = null
    toltoszal?.dispose()
    toltoszal = null
    post?.megsemmisit()
    post = null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    gl = null
    root.remove()
    fazis = 'hiba'
    hiba = hiba ?? 'destroyed'
  }

  /** The tokens changed: the scenes ease to them, or with `azonnal` (a view transition that turns the theme as a circle, tema-atmenet.ts, shows the new picture as it grows) stand in them at once. */
  function szinFrissit(azonnal = false): void {
    if (megsemmisitve || !gl) return // before the context exists the first read (at preparing) already sees the current tokens
    const uj = szinekOlvas(root)
    if (rm.matches || azonnal) {
      szinek = uj
      szinCel = null
    } else {
      szinKezdet = szinek
      szinCel = uj
      szinIdo = performance.now()
    }
    keres() // a still world draws on demand: the new colours (and in a light theme the ink) need one frame
  }

  return {
    elokeszit,
    megnyit,
    bezar,
    megsemmisit,
    allit,
    szinFrissit,
    nyugodt: nyugodtAllit,
    merj,
    toltesKep: toltesKepAllit,
    hatas: hatasAllit,
    reteg: retegAllit,
    nezet: nezetAllit,
    keret: keretAllit,
    allapot(): Allapot {
      return {
        fazis,
        hiba,
        lepesek: { kesz: lepesek.kesznek, osszes: lepesek.osszes, nevek: lepesek.lista },
        renderer,
        szint: letra.szint,
        skala,
        p: halado.sima,
        fejezet: fejezetAt(halado.sima).id,
        kepkockak: kocka,
        fordit,
        median: letra.utolso?.median ?? null,
        ort: letra.utolso?.ort ?? null,
        p95: letra.utolso?.p95 ?? null,
        gpu: gpuKoltseg,
        kap: letra.kap,
        rogzitve: letra.rogzitve,
        ablak: letra.ablak,
        megjegyzesek: [...megjegyzesek],
        nyugodt,
        nyitott,
        hatasok: post ? { ...post.hatasok } : { ...ALAP_HATASOK },
        retegek: { ...retegek },
        nezet: nezetKi(halado.sima).id,
        nezetRogzitett,
        jelenetek: vetitesek.map((w) => ({ id: w.id, suly: w.gain })),
        jelfutas: { suly: jelfutasSuly, szonda: jelfutasFeny },
        szinek: { toll: [...szinek.toll], hatter: [...szinek.hatter], papir: [...szinek.papir], suly: szinek.suly },
        db,
        vaszon: { w: W, h: H },
        jatek: { id: jatek.id, i: jatek.i, burst, replay: ujragepelesAllas(replayKezdet, performance.now() / 1000), cim: cimEkran() },
        munkak: { emel: munkaEmel ? [...munkaEmel] : null, suly: Array.from(munkaSuly.subarray(0, Math.max(munkaD?.kepernyok.length ?? 0, bizalomD?.reszek ?? 0))) },
        targyak: targyakUtolso.map((t) => ({ id: t.id, doboz: { ...t.doboz }, horgony: t.horgony ? { ...t.horgony } : null, ...(t.teljes ? { teljes: { ...t.teljes } } : {}), ...(t.reszek ? { reszek: t.reszek.map((r) => ({ ...r, doboz: { ...r.doboz }, horgony: r.horgony ? { ...r.horgony } : null })) } : {}) })),
        keret:
          keretMost.x0 === 0 && keretMost.y0 === 0 && keretMost.x1 === 1 && keretMost.y1 === 1
            ? null
            : { x0: keretMost.x0 * Math.max(1, root.clientWidth), y0: keretMost.y0 * Math.max(1, root.clientHeight), x1: keretMost.x1 * Math.max(1, root.clientWidth), y1: keretMost.y1 * Math.max(1, root.clientHeight) },
      }
    },
  }
}

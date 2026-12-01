# Stage 4 "Játékos réteg": implementation brief for the chapter mini-games

Status: 4a built (pure logic and tests in `src/vilag/jatek.ts`, `src/site/jatek-esemeny.ts`, `scripts/vilag-jatek.test.mjs`; nothing imports them yet); 4b not built. Written 2026-11-30 against `main` 6e34732. Every file:line below is a pointer into that commit: re-check it before you edit, because stages 1 to 3 change the same files.

Audience: the Gemini coders (Cursor CLI) who build stage 4, and the Claude reviewer who checks it. Review level: 4a is C (not visible), 4b is B (visible change) plus A for the budget and the CI rows.

## Magyar összefoglaló

A 4. szakasz négy kis játékot ad a világnak, fejezetenként egyet. Mindegyik ugyanarra a mintára épül: a világban egy mutatós vagy érintéses mozdulat, a fejezet HTML-paneljén egy valódi vezérlő (csúszka vagy gomb), és mindkettő ugyanazt a valódi, forrással megnevezett tényt adja vissza szövegként.

| Fejezet | A játék | A visszaadott tény | Forrás |
| --- | --- | --- | --- |
| Gépadat | A szalagra mutatva vagy koppintva egy gyűrű ül a legközelebbi percre | Az adott perc ideje és orsóhőmérséklete („7:42 · 52,3 °C”) | `MINTAK.gepadat` (480 percnyi mérés) |
| Honlap | Kattintásra vagy koppintásra a minták szétszóródnak, majd visszaállnak | Melyik blokk ez, és az eredeti kép melyik képpontjainak átlaga | `MINTAK.honlap` + `blokkAtlag` szabálya |
| Évek | Egy sávra mutatva a sáv kiemelkedik, a táblázat sora is | Az időszak évei és területe (a táblázat saját sora) | `IDOVONAL` |
| Kapcsolat | Hosszú nyomásra vagy a Másolás gombra a cím újra „begépeli” magát | A cím és a válaszidő (a lap saját szövegei) | `VALLALKOZO.email`, `VALASZIDO` |

A Pályázat fejezet nem kap játékot: élesre csak a D9 és a szövegek jóváhagyása után kerülhet, és a „levelet írok” link marad az egyetlen teendője.

Billentyűzettel és képernyőolvasóval a panel vezérlője adja ugyanazt a tényt. 3D nélkül (tartalékoldal, csökkentett mozgás) a vezérlők ugyanúgy működnek, csak a világ nem rajzol. A GPU-ra nem kerül új rajzolás, program vagy textúra, csak meglévő uniformok kapnak új értéket, ezért a mért költség (Intel iGPU kb. 6,4 ms) nem nőhet érdemben. A méretkeretből a világ legfeljebb 6 KB, az oldal legfeljebb 3 KB gzip-et kap.

**Párhuzamosítás:** a 4a rész (tiszta függvények és node-tesztek, csak új fájlokban) már most, az 1–2. szakasszal párhuzamosan írható, mert nem nyúl azok fájljaihoz. A 4b rész (bekötés a motorba és a panelekbe) csak az 1–3. szakasz beolvadása után indulhat.

Minden új szöveg javaslat (Ú): az előnézeten látszhat, élesre csak Benjámin jóváhagyásával kerül.

## 1. The rules every game follows

1. **A game always returns a true fact.** The fact is a function of data that already lives in this repository and is already tested (section 3). No number is typed in a sentence; no randomness (use `hash01` from `src/vilag/cel.ts` where a choice is needed).
2. **One gesture in the world, one native control in the page.** The world gesture is for pointer and touch. The panel control (a `<input type="range">` or a `<button>`) is the keyboard and screen-reader way to the same fact. The plan rules out single-letter shortcuts and scroll-jacking, so there are none.
3. **The page owns the words, the world owns the picture.** A small page module writes every visible sentence, so the fact is there without WebGL. The world only draws (a ring, a burst, a highlight, a replay) and reports what the pointer hit.
4. **They talk through one DOM event, never through a shared chunk** (section 2.2).
5. **The content never waits for the game.** Nothing is hidden behind a gesture: the panel text shows a default fact before any input (the chapter's readout as today).
6. **Motion only under `prefers-reduced-motion: no-preference`.** A still world (reduced motion in the engine, or the calm/pause key) gets the end state at once: a ring jumps, a highlight switches, a burst and a replay do not run. The visitor who asked for reduced motion gets the flat page (plan, "Tartalék") and the controls still return the fact as text.
7. **No new GPU work.** No new draw call, program, texture or render target. A game changes existing uniforms or the CPU side only (section 5).
8. **Every colour is a token** (`check:site`). A highlight uses `--jel` / `--jel-forro` / `--tinta-halk`, never a literal, never a colour read from the data into CSS.

## 2. Architecture

### 2.1 Where the code goes

| Part | File | Phase | Notes |
| --- | --- | --- | --- |
| Event contract | `src/site/jatek-esemeny.ts` (new) | 4a | Only the event name and two types, no imports. The one file both sides import: the world, the page module and `masolo.ts`. |
| Pure game logic | `src/vilag/jatek.ts` (new) | 4a | No DOM, no GL. Imported by the world and the node tests. The page module imports nothing from `src/vilag/`; what it needs lives in `src/content/` (see below). |
| Node tests | `scripts/vilag-jatek.test.mjs` (new) | 4a | Written first; see each game's "Tests first". |
| World wiring | `src/vilag/index.ts`, `src/vilag/kepzes.ts`, `src/vilag/evek.ts`, `src/vilag/kapcsolat.ts`, `src/vilag/hud.ts`, `src/vilag/tipusok.ts` | 4b | Small hooks only (section 4). |
| Page module | `src/site/fooldal/jatekok.ts` (new; the name may follow what stage 3 calls the panels) | 4b | Owns the controls and the sentences. Loaded by the home entry, also without the world. |
| Strings | `src/content/kaland.ts`, new key `KALAND.jatek` | 4b | All Ú, and each one added to stage 3's list of Ú strings a panel renders (`PANEL_UJ_SZOVEGEK` or whatever name stage 3 ships), so the production checklist sees them. Not in 4a: stages 1 to 3 edit this file. |
| Styles | the world's `src/vilag/vilag.css` for the ring; the home page sheet for the panel states | 4b | Do **not** add to "Other CSS" (22.93 of 24 KB used). |
| e2e | `e2e/vilag-jatek.spec.ts` (new) | 4b | |

### 2.2 The event contract

```ts
// src/site/jatek-esemeny.ts (no imports; src/vilag/jatek.ts re-exports it)
export type JatekId = 'gepadat' | 'honlap' | 'evek' | 'kapcsolat'
export interface JatekEsemeny { jatek: JatekId; i: number | null; forras: 'lap' | 'vilag'; elonezet?: true }
export const JATEK_ESEMENY = 'vilag:jatek'
```

- Page to world: the control changed. `document.dispatchEvent(new CustomEvent(JATEK_ESEMENY, { detail: { jatek, i, forras: 'lap' } }))`. If the world is running it keeps the value whether or not that chapter's scene is on screen, draws its part while the scene is on screen, and shows it again when the scene comes back (a value that arrives before the world has built its scenes is dropped).
- World to page: a gesture hit something. Same event with `forras: 'vilag'`. The page sets the control's value and writes the sentence.
- A scene leaving the screen hides only the world's own drawing (the ring, the outline, the highlight): the world sends nothing and keeps the last value per game, from either side. Only an explicit `i: null` (a page control back to its default, or a world tap off the target while its scene is on screen) clears it.
- `elonezet: true` marks a preview, not a choice; only the world sends one, for Gépadat (§4.1): a mouse resting on the ribbon names minute `i`, and `i: null` ends the preview. The page shows the previewed fact in its output and keeps its control's value; at the end of the preview it shows the control's own fact again.
- Each side ignores its own `forras` (no echo loop). `i: null` means "nothing selected" (the default fact).
- The world exposes the current game state for the tests: add `jatek: { id: JatekId | null; i: number | null; burst: number; replay: number }` to `Allapot` (`src/vilag/tipusok.ts`, read by `e2e/vilag.spec.ts` through `window.__v.allapot()`), plus the screen boxes the e2e taps need (`cim`, the drawn address; `savok`, the Évek lanes' channels).

**What the page module may import.** Nothing from `src/vilag/`: the world bundle is lazy and built on its own, and the home entry must not pull it in (the +3 KB home JS limit, `check:static`). The page's facts come from `src/content/` directly: `KALAND.gepadat.olvasat` and the run length (`MINTAK.gepadat`), `blokkRacs` (`src/content/mintak.ts`) for a block's pixels, `IDOVONAL` and `evSzoveg` for the rows, `honlapRGBA()` for the button's order. The button's order function (`honlapSorrend`, about 20 lines) moves to `src/content/mintak.ts` in 4b, next to `blokkRacs`, if the page needs it; the minute step is the native range's own behaviour. The hit tests (`honlapCella`, `savAt`, `cimTalalat`, `gepadatPont`) are world-only.

### 2.3 Input in the world after stage 1

Today the world is a modal layer and listens on its own root (`src/vilag/index.ts:713-720`). After stage 1 the page scrolls natively and the canvas sits behind the content. Rules for 4b:

- Listen on `window` for `pointermove`, `pointerdown`, `pointerup`, `pointercancel` (all `passive: true`) while the world runs; remove them when it stops (where stage 1 removes its own listeners).
- A pointer event is world input only when its target is not inside a panel or a control: `!target.closest('a, button, input, select, textarea, label, details, .megallo')` (stage 3's panels are `<section class="megallo" data-megallo="<id>">`, `docs/vilag-panelek.md`).
- **Tap** = `pointerType` is `touch` or `pen`, the pointer moved at most 8 CSS px and was down at most 300 ms. A drag is a scroll: never call `preventDefault` on touch, never set `touch-action: none`.
- **Long press** = down at least 450 ms, moved at most 8 px. The canvas sits behind the content, so it may never see the event: listen for `contextmenu` on `window` with the same non-interactive target test as the pointer events, and call `preventDefault` only when the press started as a world hit (for Kapcsolat: `cimTalalat` was true at `pointerdown`). Everywhere else the browser's own menu and text selection stay.
- **Click** = mouse `pointerup` within 8 px of its `pointerdown`.
- The probe positions are CSS pixels relative to the canvas' bounding box, as `szondaPoz` is today (`src/vilag/index.ts:632`).
- Hit tests run once per drawn frame, in `feliratFrissit()` (`src/vilag/index.ts:420`), with the matrices of the frame just drawn, never inside `rajz()` (the Mérés loop calls `rajz()` many times and must not write the DOM).

## 3. Data sources (all already in the repository and tested)

| Fact | Source | Already tested by |
| --- | --- | --- |
| 480 one-minute spindle temperatures of the demo's morning shift, from 6:00 | `MINTAK.gepadat` in `src/content/mintak.ts` (generated from the demo's own source) | `scripts/mintak.test.mjs` |
| The minute's clock and value as text | `KALAND.gepadat.olvasat(i)` in `src/content/kaland.ts` | `scripts/vilag.test.mjs` |
| The client picture's 40 × 48 block means and the block edge rule | `MINTAK.honlap`, `blokkAtlag()` in `src/content/mintak.ts` (780 × 928 px file, pinned by SHA-256) | `scripts/mintak.test.mjs`, `e2e/mintak.spec.ts` |
| The periods (year span and area, 6 rows) | `IDOVONAL`, `evSzoveg()` in `src/content/tapasztalat.ts`; the lanes in `evekAdat().savok` | `scripts/vilag-fejezetek.test.mjs` |
| The address and the response time | `VALLALKOZO.email`, `VALASZIDO` in `src/content/alapadatok.ts` (J strings) | existing page tests |

Nothing new is measured, typed or fetched.

## 4. The four games

### 4.1 Gépadat: "what was the temperature at this minute?"

**What the visitor does.** Points at the ribbon (mouse), or taps it (touch). A ring sits on the nearest minute, the panel says "7:42 · 52,3 °C". In the panel, a range control "Mérés ideje" (Ú) runs over the 480 minutes; moving it moves the ring along the ribbon.

**What exists.** The mouse probe is built: `szondaMinta()` (`src/vilag/feliratok.ts:215`), `Jelenet.szonda` (`src/vilag/reszecskek.ts:134`), `szondaFrissit()` (`src/vilag/index.ts:445`), `hud.szondaIr()` (`src/vilag/hud.ts:423`). It only follows a resting mouse.

**What 4a adds (pure, `src/vilag/jatek.ts`).**
- `gepadatLepes(i: number, delta: number, n: number): number`: clamp and step for the control (arrow = 1 minute, Page Up/Down = 10, Home/End = first/last). The native range does this itself; the function exists so that the page and the tests agree on `n = MINTAK.gepadat.ertekek.length`.
- `gepadatPont(P: Palya, i: number, vp, sw, sh): { x: number; y: number } | null`: the screen point of minute `i` (the same projection `szondaMinta` uses; a node test holds the two together, so `feliratok.ts` stays untouched in 4a; behind the camera: `null`).

**What 4b wires.**
- A pinned probe: `szondaRogzitett: number | null` in `index.ts`. A tap on the ribbon (the sample `szondaMinta` returns for the tap point) or a page event pins it; a tap elsewhere clears it; leaving the first scene only hides the ring, which comes back with the scene (§2.2). `szondaFrissit()` shows the pinned sample when no mouse rests on the picture (a resting mouse wins while it rests).
- The page names the minute under a resting mouse too: when that minute changes the world sends a preview (`elonezet: true`, §2.2), and `i: null` when the mouse leaves the ribbon, the scene or the window (or the window loses the focus); the output shows that minute and then the range's own reading again. A hover is never a pin: the range value and `allapot().jatek` change only on a tap or click.
- The ring uses `gepadatPont()` for a pinned index. If the minute is off screen (the camera is elsewhere on the ribbon), no ring; the panel still says the fact. Do **not** move the camera to the minute: the scroll owns the camera.
- Page: `<label>` + `<input type="range" min="0" step="1">` with `max` = `MINTAK.gepadat.ertekek.length - 1` (479 today, set from the data, not typed) with `aria-valuetext` = `KALAND.gepadat.olvasat(i)`, and a visible `<output aria-live="off">` with the same text (the range already announces its value text; a live output would say it twice). Default value: the readout under the camera today, i.e. no pin, the output shows the chapter's current readout.

**Reduced motion / still world.** The ring jumps; nothing eases. Same as today's probe.

**Tests first.**
- node: `gepadatPont` round trip: for 20 indices spread over the run, `szondaMinta(P, n, v, sw, sh, x, y)` at the projected point returns the same index (use the camera at the chapter's route key, like `scripts/vilag.test.mjs:820-841`); behind the camera returns `null`; `gepadatLepes` clamps at 0 and 479.
- e2e: set the range to 102 with the keyboard (Home, then ArrowRight × 102): the output text equals `KALAND.gepadat.olvasat(102)` and `allapot().jatek` is `{ id: 'gepadat', i: 102 }`; a touch tap on a projected sample pins that index; with the world off (no WebGL launch flag), the range still writes the text.

### 4.2 Honlap: "scatter the samples, see what each one is"

**What the visitor does.** Clicks or taps the picture: the samples near that point burst outward and settle back in about 1.2 s; a ring marks the block that was hit, and the panel says which block it is and which pixels of the original screenshot it averages. In the panel, the real picture (the same `/work/…webp` the first screen shows) gets a token-coloured outline on that block. A button "Mutass egy mintát" (Ú) does the same for the next block of a fixed sequence, for keyboard and screen-reader users.

**Proposed sentence (Ú).** "{sor}. sor, {oszlop}. oszlop: az eredeti kép {x0}–{x1−1}. és {y0}–{y1−1}. képpontja közötti terület átlagszíne." The numbers come from the block edge rule, never typed.

**What exists.** The pointer already pushes particles apart in the view plane while it moves (`src/vilag/arnyekolok.ts:151-158`, uniform `u_d`, strength `mutato.er`, eased in `src/vilag/index.ts:537-542`). On the formed picture the push is damped to a quarter (`1.0 - 0.75 * m`).

**What 4a adds.**
- `honlapCella(vp, sw, sh, px, py, geo): { sor: number; oszlop: number } | null`: unproject the pointer ray onto the picture plane `z = ZP`, then `oszlop = floor((x / PICW + 0.5) * geo.oszlop)`, `sor = floor((0.5 - (y - geo.picY) / geo.hp) * geo.sor)`; outside the picture: `null`. `geo` = `{ oszlop, sor, hp, picY }` from `palya()` (`src/vilag/palya.ts:111-112`). Import `PICW`, `ZP` from `palya.ts`; do not copy numbers.
- `blokkKepponton(sor, oszlop, szelesseg, magassag, oszlopDb): { x0, x1, y0, y1 }`: the pixel rectangle of a block, the same edge rule as `blokkAtlag()` (`src/content/mintak.ts:193`: pitch = width / columns, edges at `floor(index * pitch)`, the last row and column reach the edge). Prefer extracting the edge rule from `blokkAtlag` into one exported helper that both use, so it cannot drift.
- `honlapSorrend(rgba, oszlop, sor)` and `honlapSorozat(k, sorrend): { sor; oszlop } | null`: the button's k-th block from a fixed order (every cell whose block mean differs from the grid's most common block mean, the screenshot's own background, shuffled once by `hash01(cell, 7)`), so every press lands on content and two presses in a row never repeat; computed from `honlapRGBA()`, no literal colour.

**What 4b wires.**
- The burst: a click or tap on the formed picture sets `mutato` to the hit point and an impulse `burst = 1`; each frame `burst` decays with `exp(-dt * 3)`; the uniform strength becomes `u_d.z = max(mutato.er, 4 * burst)`. The factor 4 cancels the picture's 0.75 damping so the burst is visible there. No shader change. Clamp so the uniform never exceeds 4.
- The ring: reuse the probe ring element (`hud.szondaIr`), placed at the hit block's centre (project the block centre with the frame's `vp`).
- Only while the picture has formed (`v.forma > 0.7` for the first scene) and its scene weighs more than 0.5.
- Page: the panel's copy of the picture gets an absolutely positioned outline element (`aria-hidden="true"`, border colour `--jel`), sized from `blokkKepponton()` as percentages of the image box, so it scales with the image. The sentence goes into `<output aria-live="polite">` (one announcement per press). The button is a real `<button type="button">`.

**Reduced motion / still world.** No burst: the ring and the outline appear at once. The button and the sentence work the same.

**Tests first.**
- node: for every cell centre of the 40 × 48 grid, project it with a camera at the chapter's route key, `honlapCella` returns that cell; points outside the picture return `null`; `blokkKepponton` rectangles tile the 780 × 928 picture with no gap and no overlap, and the last row is 12 px high (as the `mintak.ts` comment says); `honlapSorozat` is deterministic (same k, same cell) and never returns a cell with the most common block mean.
- e2e: press the button twice, the output names two different blocks and the outline's box matches `blokkKepponton()` within 1 px; a click on the picture sets `allapot().jatek.burst` above 0.9, and it falls below 0.05 within 2 s; under `reducedMotion: 'reduce'` the burst stays 0 and a still-frame pixel comparison is unchanged apart from the ring (reuse the still-world test's tolerance: ignore the 8 worst pixels).

### 4.3 Évek: "which row is this lane?"

**What the visitor does.** Points at a lane (mouse) or taps it (touch): the other lanes dim, this one stays bright, and the same row of the panel's table is highlighted. Hovering a table row does the reverse. A range control "Időszak" (Ú, 0 = none, 1..6 = the rows) is the keyboard way; its value text is the row itself ("2023–2025 · Szoftverfejlesztés: webes felületek és szerveroldal").

**What exists.** Each lane is its own group: `csoport: Math.min(i, CSOPORT_MAX - 1)` (`src/vilag/evek.ts:64`); 6 lanes fit the 8 groups. `csoportok()` returns per-group offset and alpha (`src/vilag/evek.ts:102-103`, all alpha 1 today); the formation scene copies them into the `u_grp` uniform every frame (`src/vilag/kepzes.ts`, in `rajz`), and the hairlines read the same uniform, so a dimmed group dims its particles and its lines together.

Inspiration only (not copied): the free AnimatedWebs template "Semantic Bloom" (particles cling to the word nearest them, https://animatedwebs.com/templates/threeui-semantic-bloom). Our version links a lane to a real table row instead.

**What 4a adds.**
- `savAt(savok, vp, sw, sh, px, py, tav = 28): number | null`: the index of the lane whose high channel (the segment `[xA, EV.mag, z] → [xB, EV.mag, z]`) or rising edge is within `tav` CSS px of the pointer on screen; the nearest wins; none: `null`.
- `kiemelesAlfa(n: number, kiemelt: number | null, ero: number): Float32Array`: the alpha per group (kept lane 1, others `1 - 0.65 * ero`), in the `CSOPORT_MAX × 4` layout with the offsets left at 0.

**What 4b wires.**
- `evekAdat()` gets a mutable highlight: `kiemel(i: number | null)`; `csoportok(pl)` writes `kiemelesAlfa(lanes, kiemelt, ero)` into its array, `ero` easing toward 1 or 0 over 0.25 s (instant when the world is still). The array is already shared and copied each frame, so no other change in `kepzes.ts`.
- The lane's name label (`tip: 'terulet'`) stays readable: do not dim the DOM labels below 0.5 opacity.
- Page: the table row gets `data-kiemelt` (a CSS state: a `--jel` rule on its left edge and `--tinta` text, no background fill so the text contrast is unchanged). No `tabindex` on rows, no change to the table's text or structure (the rows are J). The range sits under the table with its `<label>`.

**Reduced motion / still world.** The dim switches at once.

**Tests first.**
- node: with the chapter's overview camera (route key 0.56, aspect 1.6 and 0.6), the projected midpoint of each lane's high segment returns that lane from `savAt`; a point between two lanes returns the nearer; far away returns `null`; `kiemelesAlfa(6, 2, 1)` has alpha 1 at group 2 and 0.35 elsewhere, `kiemelesAlfa(6, null, 1)` is all 1.
- e2e: range to 4: row 4 has `data-kiemelt`, `allapot().jatek` is `{ id: 'evek', i: 3 }`; hovering row 2 sets `i: 1`; the table's text content is byte-identical before and after (the J rows are untouched); axe passes on the panel.

### 4.4 Kapcsolat: "the address types itself again"

**What the visitor does.** The pointer already pushes the address' particles. A long press on the drawn address (mouse or touch, 450 ms) makes the address type itself again from the left (about 0.7 s) and highlights the panel's real "Levelet írok" link for 2 s. Pressing the page's own copy button (the contact end, `src/site/elemek/masolo.ts`) plays the same replay. The panel line is the response time, already a J string (`KALAND.kapcsolat.valaszido`).

**Why this one and not a click:** the address must stay a real link and a real copy button in the DOM; the canvas is decoration (`aria-hidden`). The plan's "long press means show me more" (from the Immersive Garden row of the plan) fits: it shows where the real action is, it does not act on its own.

**What exists.** The scene types the address from the left on its formation clock (`kes` per target, `src/vilag/kapcsolat.ts`); `Kepzes.rajz()` reads the clock as `A.ora(pl)` (`src/vilag/kepzes.ts`, start of `rajz`). The copy station has its own 4 s answer state (`masolo.ts`, `HOLD_MS = 4000`).

**What 4a adds.**
- `ujragepeles(ora: number, kezdet: number | null, most: number, hossz = 0.7, teljes: number): number`: the clock to draw during a replay: from 0 back up to `teljes` (= `1 + idotartam`) over `hossz` seconds after `kezdet`, never above the route's own clock `ora`; `kezdet === null` returns `ora` unchanged.
- `cimTalalat(doboz, vp, sw, sh, px, py, res = 6): boolean`: whether a screen point is over the drawn text block (the screen box of `kapcsolatAdat().doboz`, a few px of slack).
- `nyomasFajta(dx, dy, ms)`: tap, long press or neither (section 2.3's thresholds as constants).

**What 4b wires.**
- `Kepzes` gets `oraFelulir: ((ora: number) => number) | null`; `rajz()` uses `this.oraFelulir ? this.oraFelulir(A.ora(pl)) : A.ora(pl)`. The engine sets it for the `kapcsolat` scene only, for the length of a replay.
- `masolo.ts` dispatches `JATEK_ESEMENY` with `{ jatek: 'kapcsolat', i: null, forras: 'lap' }` after a successful copy. It imports `JATEK_ESEMENY` from `src/site/jatek-esemeny.ts` (never from `src/vilag/`), so the name cannot drift.
- The link highlight is a class on the page's link (outline in `--jel`, 2 s), not a focus move: never move the keyboard focus on a gesture.

**Reduced motion / still world.** No replay; the link highlight appears and goes without a transition.

**Tests first.**
- node: `ujragepeles` returns `ora` when no replay runs, starts at 0 at `kezdet`, reaches `teljes` at `kezdet + hossz`, and never exceeds the route clock; `cimTalalat` is true at the text block's centre and false 50 px outside it.
- e2e: a touch long press (`pointerdown`, 500 ms, `pointerup` at the same point, emulated touch) on the projected centre of the address sets `replay` above 0, and the `contextmenu` event fired there has `defaultPrevented === true`; the same press on panel text is not prevented.
- e2e: clicking the copy button sets `allapot().jatek.replay` above 0 within one frame and it returns to 0 within 1.5 s; the clipboard and the page's answer state behave exactly as before (the existing copy tests stay green unchanged); under reduced motion `replay` stays 0.

### 4.5 Pályázat: no game

The chapter is gated by D9 and by the approval of its strings. Its one action stays the "Levelet írok a pályázatról" link. Do not add anything here in stage 4.

## 5. Performance and budget

| Game | GPU work added | CPU per frame | DOM writes |
| --- | --- | --- | --- |
| Gépadat | none (DOM ring) | `szondaMinta`: 480 projections while a pointer rests or a pin is set (as today) | only when the index changes |
| Honlap | none (existing `u_d` uniform, higher value during a burst) | one ray-plane intersection | ring and outline only on change |
| Évek | none (existing `u_grp` uniform) | 6 lanes × 2 segments distance test | `data-kiemelt` only on change |
| Kapcsolat | none (the formation clock is a uniform value already) | one function call | the link class twice per replay |

**Acceptance (A level).**
- Add three rows to the Mérés key (`merj()`, `src/vilag/index.ts:726` onward): "Honlap szórás" (burst pinned at 1, picture formed), "Évek kiemelés" (lane 2 highlighted, route key 0.56), "Kapcsolat újragépelés" (replay pinned at its middle). On Benjámin's Intel iGPU, in a normal Edge or Chrome tab (not the Claude app, which caps frames at about 31 ms), each row may exceed the same chapter's row without the game by at most 0.3 ms, and no row may exceed the worst row measured so far (9.6 ms).
- The quality ladder's decisions do not change: run the ladder's node tests unchanged.
- World bundle: at most +6 KB gzip (now 49.44 of 250 KB). Home page all JS: at most +3 KB gzip (now 46.40 of 160 KB). Main CSS: at most +1 KB (now 9.46 of 12.5 KB). Other CSS: +0 (22.93 of 24 KB). Numbers from `node scripts/check-budgets.mjs` on 6e34732; re-read them on the branch.
- No new dependency, no new head tag, no shared chunk (`npm run check` covers `check:static` and `check:size`).

## 6. Order of work

**4a, built 2026-11-30.** As planned: One small PR, risk C, invisible: `src/vilag/jatek.ts` and `scripts/vilag-jatek.test.mjs` only, plus the extraction of the block edge rule in `src/content/mintak.ts` (one exported helper, `blokkAtlag` calls it, its own tests unchanged). Nothing imports `jatek.ts` yet. Write the tests first, then the functions. `npm ci && npm run check` must pass. It touches no file the stage 1 and 2 branches touch except `mintak.ts`, which they do not edit (check before starting).

**4b, after stages 1 to 3 have merged.** One PR, risk B plus A for the budget table:
1. e2e spec skeleton with the four games' expectations (failing).
2. The event contract and `Allapot.jatek`.
3. Gépadat (smallest: the probe exists), then Évek, then Honlap, then Kapcsolat.
4. The Mérés rows, the budget table in the PR description, a review build for Benjámin's real-GPU look.
5. Strings under `KALAND.jatek`, each marked Ú, listed in the PR description for his approval.

Two coders at most at the same time (plan rule): one on the world hooks, one on the page module and its styles; they meet only at the event contract.

## 7. Open points for the owner

- The new labels and sentences (all Ú): "Mérés ideje", "Időszak", "Mutass egy mintát", the Honlap block sentence. They may show on the preview; production needs his approval.
- Whether the Honlap panel may show the real picture a second time (it is already on the first screen; the outline needs a copy in the panel, or the outline goes on the first-screen picture instead).

## Sources

- Plan: "Kaland: a világ mint főoldal" (owner's Claude Doc, rows "Mit lehet csinálni" and stage 4).
- Code: this repository at 6e34732, files as cited.
- WCAG 2.2 Pause, Stop, Hide: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html (the calm/pause key makes the world still; the games then show end states only).
- Inspiration only: AnimatedWebs free template "Semantic Bloom", https://animatedwebs.com/templates/threeui-semantic-bloom (metadata viewed; no code or prompt fetched).

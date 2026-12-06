# Stage 3 brief: information panels and rhythm on the world home page

> **Historical (note of 2026-12-03).** This brief was written for a twelve-stop route. Since 2026-12-03 the route has six stops (Nyitás, Bemutatók, Eset, Bizonyíték, Bizalom, Kapcsolat); the stops are listed in `src/content/panelek.ts` and drawn by `src/site/fooldal/*Megallo.tsx`, and since the plain-page change they are shown as ordinary sections where the world does not run (`src/site/fooldal/megallok.css`), so §1.3 holds. The tables in §4 describe stops that no longer exist (Gépadat, Évek, Pályázat, Partnerek); §7 (the rhythm) still applies.

Status: **ready to implement after stage 1 merges** (stage 1 = the world is the home page and native scroll drives the camera;
stage 2 = the unified control bar). Written 2026-11-30 against `main` 6e34732. Risk level of this document: C (docs only).
Risk level of the implementation: A (visible text, numbers, CI) and B (layout).

This is an engineering brief for the coder. It holds no owner decision that is not already in the code, and no personal data.

## 1. Goal and what "done" looks like

While the visitor scrolls, every stop of the route shows one small **real-HTML panel** next to (desktop) or under
(phone) the scene: what this chapter is, one or two sentences, one link. Between panels the world gets the screen.
The text twin (`.vilag-iker`, built by `ikerEpit()` in `src/vilag/hud.ts`) disappears: the panels **are** the
accessible copy, in the home page's own HTML, in reading order.

Done when:

1. Scrolling from top to bottom, at every moment either exactly one panel is in the reading zone or none (a gap),
   and the panel in the zone is the chapter the camera is at.
2. No panel text sits on the canvas without its own solid background; every text/background pair passes WCAG 1.4.3.
3. With no WebGL2, reduced motion, no JavaScript or the "Sima nézet" switch, the same panels are the plain page:
   all visible, in order, nothing hidden behind an animation.
4. A screen reader reads each fact once (no twin, no duplicate), and every fact a hung label in the scene shows is also
   in a panel.
5. Every string in a panel is imported from `src/content/` (never retyped); every number is computed from data.

## 2. Inputs the coder must read first

- `src/content/kaland.ts`: every world string, marked **J** (approved live wording, imported) or **Ú** (proposal, not
  approved by the owner). Read its header comment.
- `src/content/fooldal.ts` (`JEL`), `src/content/munkaim.ts` (`EVEK`), `src/content/tapasztalat.ts` (`IDOVONAL`),
  `src/content/mintak.ts` (the true samples), `src/content/alapadatok.ts`.
- `src/vilag/idovonal.ts`: `FEJEZETEK` (ids `gepadat`, `honlap`, `evek`, `palyazat`, `kapcsolat`; rest points
  0, 0.39, 0.56, 0.76, 1), `fejezetAt(p)`, `cimLathato(id, p)`.
- `src/vilag/hud.ts`: `ikerEpit()` (what the twin says today, line 82 onward), the hung labels and the chapter
  captions (`aria-hidden`).
- **The merged stage-1 code.** Stage 1 was written in parallel with this brief, so its names are not known here.
  Step 0 below maps them.

## 3. Step 0: map the stage-1 hooks (no code yet)

Before writing anything, write down in the PR description, from the merged stage-1 code:

| Needed | What to find | Fallback if stage 1 has none |
| --- | --- | --- |
| The stop elements | the elements in `main#tartalom` that stage 1 ties to route positions | create `<section class="megallo" data-megallo="<id>">` per stop |
| Scroll → route | how stage 1 turns scroll into the route number `p` | read it, do not write a second mapping |
| Plain-view state | the class or attribute that says "no 3D" (gate failed, reduced motion, "Sima nézet") | ask the stage-1 thread; do not invent a second flag |
| Twin | whether stage 1 still builds `.vilag-iker` | if gone, skip §6 step 2 |
| Control bar height | the stage-2 bar's block size token or custom property | `4.5rem` (today's HUD inset) |

If stage 1 already renders the current home texts at the stops, **move them into panels**; do not render them twice.

## 4. The stops and their panels

One panel per stop, in this order (the route's order). "Source" is the exact export to import. A panel never holds
more than: a heading, at most two sentences, one compact fact block, one link group.

| # | Stop (`data-megallo`) | Heading | Sentences | Fact block | Link(s) | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | `nyitas` | the H1, `JEL.h1.sorok` (stays the page's only H1) | `JEL.alcim.elso`, `JEL.alcim.tovabb` | the type plate `JEL.munkak.tipustabla` as a `<dl>` | `JEL.akciok.weboldal`, `JEL.akciok.szoftver` | J |
| 1 | `gepadat` | `KALAND.gepadat.cim` | `KALAND.gepadat.mondat` | `KALAND.gepadat.ikerOsszegzes` (it ends with the simulated-data notice, so the notice is not rendered separately); the hourly list in a `<details>` titled `KALAND.gepadat.ikerCim` | `KALAND.gepadat.link` | heading, link, the notice inside the summary J; sentence, summary, list Ú |
| 2 | `honlap` | `KALAND.honlap.cim` | `KALAND.honlap.mondat` | `KALAND.honlap.minta`, `KALAND.honlap.meretek` | `KALAND.honlap.link` | heading, sentence, link J; facts Ú |
| 3 | `evek` | `KALAND.evek.cim` | `KALAND.evek.mondat` | a real `<table>`: caption `EVEK.tablazat.felirat`, heads `.ev` / `.terulet`, rows `KALAND.evek.sorok`; then `KALAND.evek.zaro` | `JEL.munkak.mind` ("Minden munka", `/munkaim/`) | heading, table, closing J; sentence Ú |
| 4 | `palyazat` | `KALAND.palyazat.cim` | `KALAND.palyazat.vallalas` | the four sheets `KALAND.palyazat.lapok` as an ordered list under `KALAND.palyazat.ikerCim`; `KALAND.palyazat.hatar` | `KALAND.palyazat.level` | all Ú, see §4.2 |
| 5 | `partnerek` | `JEL.partnerek.cim` | `JEL.partnerek.ajanlat` | the names `JEL.partnerek.nevek` | `JEL.partnerek.link` | J |
| 6 | `kapcsolat` | the existing contact end's own H2 (`JEL.kapcsolat.cim`, the same string as `KALAND.kapcsolat.mondat`) | `KALAND.kapcsolat.valaszido` | the address `KALAND.kapcsolat.adat` as a real `mailto:` link | `KALAND.kapcsolat.felirat`, `KALAND.kapcsolat.beszelgetes` | J |

Notes per stop:

- **0 `nyitas`.** The first screen must never be empty: the H1 and the subline are in the static HTML and visible
  before any script runs (the plan's rule). The "scroll on" cue is a **glyph only** (`aria-hidden`, no words): there is
  no approved wording for it, and a glyph needs none. Do not add text for it.
- **1 `gepadat`.** The live readout under the camera (`KALAND.gepadat.olvasat(i)`) may also appear in the panel, but
  as `aria-hidden` (it changes every frame and would chatter). The accessible fact is the static summary
  `ikerOsszegzes`, which states the true range and the simulated-data notice. The `<details>` holds the same lines the
  twin lists today (the hung labels' strings), so every label in the scene stays in the HTML. The simulated notice
  must be visible without opening anything: it comes from `ikerOsszegzes`, whose last sentence is
  `JEL.nyito.gepadat.szimulalt`. Do not render `KALAND.gepadat.szimulalt` on its own as well (it would say it twice).
- **Dimensions, one place.** The picture's two dimension labels (`KALAND.gepadat.feliratok.szeles` and `.magas`) are
  the same facts as `KALAND.honlap.meretek`, which contains both strings. The Honlap panel's `meretek` sentence wins;
  the Gépadat `<details>` list leaves the two dimension lines out.
- **2 `honlap`.** The picture's alt text `KALAND.honlap.alt` belongs to an image; the scene is not an image the HTML
  owns, so put the alt sentence in the panel only if there is no `<img>` for it on the page (avoid saying it twice).
- **3 `evek`.** Six rows today, so the table fits a panel on desktop. On phones the table goes into a `<details>`
  that is open by default on wide screens and closed under the phone breakpoint (§7). The years come from
  `evSzoveg(i)`; never type a year.
- **5 `partnerek`.** No scene of its own (the plan's proposal for the open question, accepted for the prototype):
  it sits on the stretch between the `palyazat` rest (0.76) and the hand-over into `kapcsolat` (0.84). No engine
  change.
- **6 `kapcsolat`.** Reuse the existing contact end (`src/site/fooldal/Kapcsolat.tsx`, `src/site/elemek/Cimmezo.tsx`)
  instead of building a second one: it already has the copy key, its status sentence and its tests. The panel is its
  wrapper. The contact line must stay reachable at every stop (the plan's rule): the control bar's "Kapcsolat" item
  does that, so no extra link per panel.

### 4.1 What is not a stop

`Munkák` (the controller and works) and `Rétegek` stay where stage 1 put them. The plan's proposal (the world's
chapters take their role on the world page; the plain view keeps them) is stage 1's to implement. Stage 3 does not
move them, but they must pass the same contrast rule if they are shown over the canvas.

### 4.2 Unapproved wording (Ú) and placeholders

- The preview may show Ú strings (project rule). The live site does not change before stage 7, and stage 7 needs the
  owner's approval of every Ú string that a panel shows.
- Add one exported list in `src/content/kaland.ts`, for example `PANEL_UJ_SZOVEGEK`, naming every Ú string a panel
  renders, and a script test that fails if a panel renders an Ú string missing from it. Stage 7 then has its checklist.
- `palyazat` is also held by the owner's open check (the `PALYAZAT_VALLALAS` comment). Keep the swap to the narrow
  sentence a one-constant change: the panel reads `KALAND.palyazat.vallalas` and `KALAND.palyazat.lapok`, nothing else.
- **No new sentences.** If a panel seems to need words that are not in `src/content/`, use `kerdes('…')` and render
  it with the existing `Kerdes` component. Careful: the Deploy workflow builds with `ELES_BUILD=1`, and the placeholder
  gate stops that build on any `[KÉRDÉS: …]`, which would stop the preview deploy after merge. So a placeholder slot
  must render `null` when `useEpites().eles` is true. The table above needs **no** placeholder; keep it that way.
- No number is typed into a sentence: counts, ranges, years and clock times come from the data functions that
  already exist (`mintak.ts`, `tapasztalat.ts`).

## 5. Markup

Build-time React, in the home page components (no React in the browser). Suggested shape, one per stop:

```html
<section class="megallo" data-megallo="gepadat" aria-labelledby="megallo-gepadat-cim">
  <div class="panel">
    <h2 id="megallo-gepadat-cim">Gépadat</h2>
    <p>…</p>
    <p>…the range sentence, ending with the simulated-data notice…</p>
    <details><summary>…ikerCim…</summary><ul>…</ul></details>
    <p><a href="…">…</a></p>
  </div>
</section>
```

Rules:

- Heading levels: one H1 (stop 0), H2 per stop, H3 inside a panel. Landmarks: the panels live in `main#tartalom`.
- The canvas stays `aria-hidden="true"`; the hung labels and chapter captions stay `aria-hidden` (they repeat panel
  facts). The world's own region name (`KALAND.vezerlok.nev`) goes with the twin if nothing else needs it.
- Links are real `<a href>` (search engines follow only those). No `onclick` navigation.
- No new head tag, no shared chunk (`check:static`). Styles in the home page's existing stylesheet or one new
  stylesheet imported by the home entry.

## 6. Merging the text twin into the page

1. Build the panels (§4, §5) with the facts the twin carries today, one by one: compare `ikerEpit()` line by line with
   the panels and tick each item off in the PR description.
2. Delete `ikerEpit()`, its call and its `iker` field in `src/vilag/hud.ts`, the `.vilag-iker` rules in
   `src/vilag/vilag.css` (lines 98 to 102 today), and the `.vilag-iker` exception in the pointer probe in
   `src/vilag/index.ts` (line 632 today: replace it with the panel selector so pointing at a panel does not move the
   probe).
3. Rewrite the e2e checks that read `.vilag-iker` (`e2e/vilag.spec.ts`, around lines 236, 868 and 1171 today) to read
   the panels instead. Do not delete their assertions: the facts they check must now be found in the panels.
4. The world bundle shrinks (the twin's DOM code goes); the home HTML grows by the panels. Record both numbers
   (`npm run check:size`) in the PR.

## 7. Layout, rhythm, contrast, mobile

### Rhythm

> **Superseded on 2026-12-01** (owner decision "A munkák a világban": the world itself is the interface, not a backdrop under cards). The panels are now the stops'
> labels: the current stop's label is pinned in a room of its own (a column at the left from 900 px, a band at the bottom below that and for Kapcsolat), the world's camera
> director draws the scene into the rest of the screen, and the label stands level with the chapter's object with a thin leader line to it
> (`src/vilag/cimkek.ts`, `src/site/vilag-fooldal/cimkek-lap.ts`, `Vilag.keret`). The gap without a panel is gone; the rule now is that a label never covers its object.
> `e2e/vilag-fooldal.spec.ts` checks it at every stop. The bullets below are the stage 3 history.

- Each stop is one `section.megallo` whose block size gives the camera its stretch of the route (stage 1 owns the
  scroll-to-route mapping; take the stop boundaries from it, never hard-code `vh` offsets twice).
- Inside its stop the panel is `position: sticky`, so it holds still while the camera moves through that chapter, then
  scrolls away. After it, a gap of at least about half a screen where no panel is in view: that is where the world has
  the screen.
- The reading zone: panel top at `calc(var(<bar height>) + 1rem)` on wide screens.

### Contrast (WCAG 1.4.3)

Contrast is measured against what is really behind the text, and the canvas changes every frame, so **every panel has
an opaque background**: `background: var(--lap)`, a 1px `var(--oldal)` border. No transparency, no `backdrop-filter`,
no gradient behind text. Computed from `src/site/fooldal/jel-tokens.css` today:

| Pair (on `--lap`) | Light | Dark | Needed |
| --- | --- | --- | --- |
| `--tinta` (text) | 17.69 | 13.11 | 4.5 |
| `--tinta-halk` (notes) | 7.48 | 7.81 | 4.5 |
| `--kezel` (links) | 8.60 | 7.23 | 4.5 |

These pairs are already asserted by `scripts/tokens-contrast.test.mjs`; use only these tokens in panels and the
existing test covers them. The focus ring must stay visible against `--lap` and must not be clipped by the panel
(known trap: give the panel no `overflow: hidden`).

### Motion

- Panels are **visible by default**. An entrance (opacity and a short translate) is allowed only inside
  `@media (prefers-reduced-motion: no-preference)` **and** `@supports (animation-timeline: view())`, using CSS
  scroll-driven animation; no JavaScript animation of panels. Without support, they are simply there.
- Nothing in a panel moves on its own for more than five seconds (WCAG 2.2.2); the live readout updates only on
  scroll.

### Load-time layout jump (carried over from stage 1)

The stage 1 review found that on load the plain page shows first and then jumps to the world layout. Its proper fix
did not fit the home page's CSS budget in stage 1, so it belongs to this stage.

- Aim: switching from the plain page to the world changes **no layout**, only paint. The panels' position, size and
  rhythm are the same in both modes; the world only fades the canvas in behind them (opacity, under the motion rule).
  Then the static HTML already has the final layout and nothing moves when the script decides.
- If a mode really must differ (for example the gaps between stops exist only with the world), decide it before first
  paint from what CSS alone knows (`prefers-reduced-motion`, `@supports`), never from a class the script adds later.
- Find the stage-1 rule that causes the jump (step 0) and replace it; do not add a second copy of the layout.
- Budget: record the home stylesheet's size before and after (`npm run check:size`). The panel styles replace the
  rules that cause the jump; if the budget is still exceeded, report the numbers in the PR and ask, do not raise the
  limit on your own.

### Wide screens (from 64rem)

- Panel in a column at the inline start, `max-inline-size: 26rem`, text measure at most about 60 characters.
- The scene keeps the rest of the screen. If a chapter's subject sits under the panel at its rest point, the fix is a
  camera offset in that chapter's look (`kamera` in `src/vilag/nezet.ts`), not moving the panel. Log any such chapter
  as an art-round item; do not tune looks in this stage.

### Phones (under 48rem)

- The panel spans the width with a 1rem gutter and sticks to the bottom:
  `inset-block-end: max(1rem, env(safe-area-inset-bottom))`. Use `svh`, never `vh` (the iOS address bar resizes `vh`).
- A panel may take at most about 45 % of the small viewport height. No inner scroll area. Long facts (the hourly list,
  the years table) go into `<details>`, closed on phones.
- Touch targets at least 44 by 44 CSS px (the site's own size), nothing depends on hover.
- At 360 px wide: no horizontal page scroll, the mail address wraps or fits (it already fits in the contact end).

### Touch devices: the flow layout (2026-12-06)

A phone or tablet (main pointer not a fine, hovering one) gets `vf-folyam` on `<html>` (head script and `main.ts`, the same rule) and a different layout from the sticky panel above, because a pinned
box with a scroll of its own took the swipes of a real phone (#36, reverted in #37). In the flow layout each stop after the opening is a window onto the world (the section's top padding,
`--vf-ablak`, 57svh from the top of the screen) with its card in the page's own flow under it: no label layer, no `fixed`/`sticky`, no `max-height`, no `overflow`, the Bemutatók cards one under the
other. The stop's anchor is the section's top under the bar (`horgonyok(..., felulrol)`), and the camera frames the stop's object into the window (`folyamKeret()` in `vilag-fooldal.ts`). Proof is by
finger: `e2e/vilag-folyam.spec.ts` swipes with CDP touch events that begin on a card. Not measured: a real phone's GPU, battery, thermals, iOS Safari.

## 8. Acceptance tests: write these first

New spec `e2e/vilag-panelek.spec.ts` (Playwright + axe, the repo's own config; in the cloud set
`launchOptions.executablePath: '/opt/pw-browsers/chromium'` in an untracked local config, never in the repo's config).
Each test runs in light and dark, at 360 and 1280 wide unless stated.

1. **Order and count.** `main#tartalom` holds exactly seven `section.megallo` in the order of §4, each with one H2
   (stop 0: the H1), and the page has exactly one H1.
2. **One fact, one place.** No element `.vilag-iker` exists. For every string the twin carried (import the content,
   do not copy it), the page's accessible text contains it exactly once.
3. **Labels covered.** Every hung-label string the scene can show (`KALAND.gepadat.feliratok`, the Évek readouts'
   facts) is present in the panel HTML (as a substring: the two dimension labels are found inside
   `KALAND.honlap.meretek`). The simulated-data notice occurs exactly once.
4. **Panel ↔ camera.** For each stop, scroll its panel into the reading zone, wait two frames, and read the world's
   current chapter (stage 1's hook): it equals the stop's id. For `partnerek` the chapter is `palyazat` or `kapcsolat`.
5. **Gaps exist.** Between two adjacent stops there is a scroll position where no panel intersects the reading zone
   (wide screens only).
6. **Opaque backgrounds.** Each `.panel` has a computed background with alpha 1 and no `backdrop-filter`.
7. **Contrast with axe.** `AxeBuilder` with `color-contrast` on each panel while the world draws, both themes. The
   canvas is under the panel, so axe sees the panel's own background.
8. **Plain page.** With `reducedMotion: 'reduce'`, with JavaScript off, and after pressing "Sima nézet": all seven
   panels are visible (`toBeVisible`, opacity 1), no canvas is drawn, the text content equals the world mode's.
9. **Keyboard.** Tab from the top reaches every panel link in DOM order; each focused link is inside the viewport and
   its focus ring is not clipped (bounding box of the outline inside the panel's box plus the ring width).
10. **Phone.** At 360×740: the sticky panel's height is at most 45 % of the viewport, `document.scrollingElement`
    has no horizontal overflow, every `<details>` is closed, and each panel link is at least 44×44.
11. **No typed numbers.** A script test (`scripts/vilag-panelek.test.mjs`) renders the home page and checks that every
    number in the panels appears in the output of the content functions (range, years, counts), and that every Ú
    string rendered is in `PANEL_UJ_SZOVEGEK`.
12. **No layout jump.** Load the home page with the world allowed, collect `layout-shift` entries with a
    `PerformanceObserver` (ignore those with `hadRecentInput`) until the world draws its first frame plus one second:
    the sum is at most 0.1 (the "good" Cumulative Layout Shift threshold), and no panel's bounding box moves between
    the first paint and the world's first frame.
13. **Live build.** With `ELES_BUILD=1`, `npm run build` passes (no placeholder reaches the page).

Existing tests that must stay green: `fooldal*.spec.ts`, `vilag*.spec.ts` (after the §6 rewrite),
`kontraszt-*.spec.ts`, `keret-*.spec.ts`, `scripts/tokens-contrast.test.mjs`, `check:motion`, `check:static`,
`check:site`.

## 9. Files to touch

| File | Change |
| --- | --- |
| `src/site/pages/Fooldal.tsx` | the stop sections in route order (with stage 1's structure) |
| `src/site/fooldal/Megallo.tsx` (new) | one panel component: heading, sentences, fact block, links |
| `src/site/fooldal/Nyitas.tsx`, `Partnerek.tsx`, `Kapcsolat.tsx` | wrapped as panels, not rewritten |
| `src/site/fooldal/megallo.css` (new, imported by the home entry) | panel, sticky, rhythm, phone rules; tokens only |
| `src/content/kaland.ts` | `PANEL_UJ_SZOVEGEK`; nothing else changes wording |
| `src/vilag/hud.ts`, `src/vilag/vilag.css`, `src/vilag/index.ts` | twin removed (§6) |
| `e2e/vilag-panelek.spec.ts` (new), `e2e/vilag.spec.ts` | §8, §6 step 3 |
| `scripts/vilag-panelek.test.mjs` (new) | §8 test 11 |

Do not touch the stage-2 control bar files except to read its height token. Do not touch `src/data/pricing.ts`,
`jel-tokens.css` or any look in `nezet.ts`.

## 10. Risks

| Risk | What to do |
| --- | --- |
| Stage 1's scroll mapping and the stop sections disagree, so the panel shows one chapter while the camera is at another | test 4; take boundaries from one source only |
| Sticky panels and iOS Safari's resizing viewport jitter | `svh` units, no `vh`; check in WebKit (compat project) before merge |
| The panel covers the scene's subject on some widths | log per chapter for the art round, fix by camera offset later, not by shrinking text |
| Removing the twin drops a fact | §6 step 1 tick list plus tests 2 and 3 |
| A `[KÉRDÉS: …]` slot stops the `ELES_BUILD=1` deploy of the preview | none planned; any slot renders `null` when `eles` (test 12) |
| Ú strings reach the live site | the live site does not change before stage 7; `PANEL_UJ_SZOVEGEK` is stage 7's checklist |
| Load-time jump from plain to world layout (found in the stage 1 review) | §7 "Load-time layout jump", test 12; the fix must fit the home CSS budget |
| Hung labels drawn over the canvas (not panels) fail contrast on bright frames | out of scope here; note it for stage 6 (hardening) |
| Home HTML grows and the home page's budget in `check:size` tightens | report the numbers; the twin's removal pays part of it |
| WebKit compat flake in `mozgas.spec.ts` | known; one re-run clears it |

## 11. Working order for the coder

1. Step 0 (§3), written into the PR description.
2. Tests 1 to 13 (§8), red.
3. Panels and markup (§4, §5), then layout (§7), until tests 1 to 10 and 12 pass at 1280 and 360.
4. Twin removal (§6), tests 2 and 3 green.
5. `npm ci && npm run check`, then the e2e suite in the Linux container; then light/dark screenshots at 360, 768, 1024
   and 1280 for the review.
6. One PR, one push when local checks are green.

---

## Magyar összefoglaló

**Cél.** Görgetés közben minden megállónál egy kis, valódi HTML-panel jelenik meg a jelenet mellett (asztali gépen)
vagy alatta (telefonon): mi ez a fejezet, egy-két mondat, egy link. A panelek között a világ kapja a képernyőt.
A képernyőolvasós szövegmásolat (`.vilag-iker`) megszűnik, mert a panelek maguk a hozzáférhető tartalom, a főoldal
saját HTML-jében, jó sorrendben.

**Kész, ha:** minden pillanatban legfeljebb egy panel van az olvasási sávban, és az épp az a fejezet, ahol a kamera
jár; egyik szöveg sincs a vásznon saját telt háttér nélkül; 3D nélkül (nincs WebGL2, csökkentett mozgás, nincs
JavaScript, „Sima nézet”) ugyanezek a panelek adják a sima oldalt; a képernyőolvasó minden tényt egyszer olvas fel;
minden szöveg a `src/content/`-ből jön, minden szám adatból számolódik.

**0. lépés.** Az 1. szakasz párhuzamosan készült, ezért a kódolónak előbb ki kell írnia a PR-leírásba, milyen néven
vannak benne a megállók, a görgetés → útvonal leképezés, a sima nézet jelzője, a szöveg-iker és a vezérlősáv
magassága. Nem írunk második leképezést vagy második jelzőt.

**A megállók** (a §4 táblázata): Nyitás (a H1, az alcím, a típustábla, a két gomb), Gépadat (cím, mondat, a mért
tartomány mondata a végén a „szimulált adat” jelzéssel, egyszer, az óránkénti mérések lenyitható listában, link),
Honlap (cím, mondat, a minták és a méretek, link), Évek (cím, mondat, valódi táblázat, záró mondat, „Minden munka”), Pályázat
(a vállalás mondata, a négy lap, a határ mondata, levél), Partnerek (sima panel saját jelenet nélkül, a Pályázat és a
Kapcsolat között), Kapcsolat (a meglévő kapcsolati vég panelként). A Munkák és a Rétegek ott maradnak, ahová
az 1. szakasz tette.

**Jóvá nem hagyott szöveg.** Az előnézeten látszhatnak az Ú-szövegek, élesre csak a te jóváhagyásoddal mennek (7.
szakasz). Ehhez egy lista (`PANEL_UJ_SZOVEGEK`) és egy teszt készül, ami minden panelen megjelenő Ú-szöveget számon
tart. Új mondatot a kódoló nem írhat. A táblázat egyetlen helyőrzőt sem igényel; a „görgess” jel csak ikon, szöveg
nélkül. Fontos csapda: a Deploy `ELES_BUILD=1`-gyel épít, és a helyőrző-kapu ott leállítja a buildet, ezért ha mégis
kell helyőrző, az éles buildben `null`-t kell adnia, különben az előnézet frissítése is elakad.

**Az iker beolvasztása.** A mai `ikerEpit()` minden tételét egyenként átvezetjük a panelekbe (pipálós lista a
PR-ben), utána töröljük a függvényt, a CSS-t és a mutató-kivételt, és a `.vilag-iker`-t olvasó e2e-próbákat a
panelekre írjuk át, az állításaik megtartásával.

**Elrendezés.** Minden megálló egy szakasz, benne a panel ragadós (sticky), így a fejezet alatt áll, aztán
továbbgördül; utána legalább fél képernyőnyi rés jön, ahol a világ látszik. Kontraszt: minden panel teljesen fedő
háttért kap (`--lap`, `--oldal` keret), átlátszóság és homályosító szűrő nélkül; a token-párok mért értékei
(17,69 / 13,11 a szövegre, 7,48 / 7,81 a halk szövegre, 8,60 / 7,23 a linkre, világos / sötét) bőven 4,5 fölött
vannak, és ezeket a meglévő teszt már ellenőrzi. Mozgás: a panelek alapból láthatók; belépő animáció csak
`prefers-reduced-motion: no-preference` mellett és csak ott, ahol a böngésző ismeri a görgetéshez kötött CSS-animációt.
Széles képernyőn a panel a bal oldali, legfeljebb 26rem széles oszlopban van. Telefonon teljes szélességű, alul
tapad, legfeljebb a képernyő 45 %-a, `svh` egységekkel (az iPhone címsora miatt), belső görgetés nélkül; a hosszú
részek (óránkénti lista, évek táblázata) lenyithatók és alapból zárva vannak; minden érintési cél legalább 44×44 px.

**Betöltéskori ugrás.** Az 1. szakasz review-ja szerint betöltéskor előbb a sima oldal látszik, aztán átugrik a
világ elrendezésére. A rendes javítás nem fért bele a főoldal CSS-keretébe, ezért ide került. A cél: a sima és a világ
mód elrendezése azonos legyen, a világ csak a vásznat úsztatja be a panelek mögé, így semmi sem mozdul el, amikor a
szkript dönt. Ha egy módnak mégis el kell térnie, azt csak CSS-ből (csökkentett mozgás, `@supports`) dönthetjük el
az első kirajzolás előtt. A keretet a kódoló előtte és utána is méri; ha túllépi, megkérdez, nem emeli meg magától.
Ezt a 12. teszt ellenőrzi (a halmozott elrendezés-eltolódás legfeljebb 0,1).

**Elfogadási tesztek** (előre megírva, §8): sorrend és darabszám, minden tény pontosan egyszer, a jelenet
feliratainak tényei a panelekben, panel ↔ kamera egyezés, rések a panelek között, fedő háttér, axe-kontraszt mindkét
témában, sima oldal csökkentett mozgással / JavaScript nélkül / „Sima nézet” után, billentyűzet és nem levágott
fókuszkeret, telefonos méretek, nincs begépelt szám és nincs listázatlan Ú-szöveg, nincs betöltéskori ugrás,
végül zöld éles build.

**Érintett fájlok és kockázatok:** a §9 és a §10 táblázata. A legfőbb kockázat az, hogy az 1. szakasz
görgetés-leképezése és a megállók határai elcsúsznak egymáshoz képest;
ezért egyetlen forrásból vesszük a határokat, és a 4. teszt ezt ellenőrzi.

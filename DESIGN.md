# DESIGN.md

How the site should look and move, and how a coding agent proves that it does. Read it before any visible change.
`README.md` lists the code rules that `npm run check` enforces; this file covers what no check can see.

**Status.** On 2026-12-16 the owner chose the **light palette "Cianotípia"** (blueprint ink on cool paper) in place of the night palette, and a theme switch with one dark set; on 2026-12-17 he picked the dark set **"D3"** (night-blue paper, the same orange and blue); section 3 has both. The owner approved this direction on 2026-12-14 ("Műhelyasztal", one brand) and the UI direction
**"B · Rajzlap"** the same day (the page is a technical drawing sheet; section 3a). On 2026-12-15 he approved the
Rajzlap design-system plan; its first part (PR A) is in the code: one palette in two sets, light and dark (section 3), one type, line, spacing and
time scale enforced by `npm run check:skala` (section 3b), the leader line with the Jelvonal motion (section 3c), a home
sheet that fits the screen and a whole-site responsive sweep (section 3d). The 3D scene of section 4 is in the code
(`src/vilag/index.ts`, model `public/vilag/asztal.glb`): from 1100 px, on a hardware WebGL2 and a 4g-class line, it
replaces the drawing's objects in `.jelenet3d`, with the SVG drawing as its fallback. The camera flight, the quality tiers
and the part pages' baked stills (the plan's PR B) are in it too (section 4).

## 1. The idea in one sentence

A workbench in the 3D world with objects a stranger recognises at once: a **laptop** (Weboldal, for small
businesses) and an **arm pen plotter** that draws a small software system plan, machine to data to screen, on a sheet (Mérnöki megoldások,
for technical companies; the owner's pick "Karos tollplotter" of 2026-12-17, after the handheld oscilloscope with the test board, which "looked cheap",
and a machine with a QR data plate, which "did not convince" either, were turned down: a concrete object that says engineering work done in software,
not a gadget that says electronics). A cable
carries a signal from one to the other: that is the brand's line, "A jeltől a böngészőig." (The site had a third part,
"Egyedi rendszer" with a charging pillar; the owner took it out on 2026-12-15 because the Rollin job was software work.
Rollin stays as one work item on the engineering page, and `/egyedi/` redirects to `/mernoki/`.)

## 2. First screen contract

- One sentence of real HTML text is readable at once, before the world loads, on every device.
- Two equal doors by the visitor's situation ("Weboldalt szeretnék", "Műszaki feladatom van"), as the two rows of
  the drawing's parts list. A visitor who reads only the first screen can name which
  door is theirs.
- The header holds at most: the OB mark, two part links (sentence case, a small mono number before each), one
  Kapcsolat tag (orange, code K-00), HU · EN. No side rail, no theme picker, no motion picker (the theme switch is in the title block, section 3).
- A small theme switch on every page, beside the motion control in the title block's left cell (the owner's pick of 2026-12-17): a real toggle
  button (`aria-pressed`: dark) with a changeover switch, its lever on the upper contact (light) or turned onto the lower one (dark), "Téma" and the
  theme's code (VILÁGOS / SÖTÉT, both in one cell so the button keeps its width); hidden without script.
- A permanent, small motion control (WCAG 2.2.2) wherever something moves: the title block's left cell, a real toggle
  button (`aria-pressed`) with a schematic switch (closed "BE", open "SZÜNET"); on a page with nothing moving there is no
  control. A way out of any opened part ("Vissza a főoldalra", Esc, the browser's back button).
- Real paths (`/weboldal/`, `/mernoki/`, `/kapcsolat/`), never a `#` in the address bar for navigation. A link may point
  into a section of a real page: the skip link, the terms' chapters (`/aszf/#…`), the home name's `/kapcsolat/#benjamin` (`/en/contact/#benjamin`: the same id in both languages) and
  the engineering lead's `/weboldal/#egyedi` (the custom work is offered there), and the home note's `/mernoki/#lanc` (the measurement chain, section 3f). The web page's own lead links down to the same sheet. That jump and the part pages' jump to their offers, under the lead below 1000 px
  (the works come first, so the offers are screens away), are plain in-page links that the page script answers itself: it scrolls at once, puts the focus on the
  target and leaves no `#` in the address.

## 3. Brand: "Cianotípia", light and dark

One brand, **two sets of the same 15 tokens** in `src/site/fooldal/jel-tokens.css`: the light set is the `:root` rule (`color-scheme: light`), the default and what a page without script
shows; the dark set "D3" is the `:root[data-tema="sotet"]` rule (`color-scheme: dark`), for screens only: a page is always printed in the light set. The owner picked the light set on 2026-12-16 from four candidates (it replaced the night palette
"Éjszakai műhely" of 2026-12-15; he did not like the dark ground with gold and cyan objects) and decided a **theme switch: this light set as the default plus one dark set**; on 2026-12-17
he picked the dark set "D3" from three candidates ("Cianotípia" at night: night-blue paper, the same orange and blue roles, only the lightness turns). The meaning of each colour is the
same in both sets. The role names `--jel` and `--cian` are the old names (gold, cyan); the roles did not change, the colours did: `--jel` is orange, `--cian` blue.

**How the theme is applied** (`src/site/jel-fej.ts`, the head snippet on every page): before the first paint it puts `data-tema` ("vilagos" or "sotet") on `<html>` from the visitor's
stored pick (`jel-tema` in localStorage, written only by a press of the switch), else the system's light or dark setting (the owner's word of 2026-12-17; light where the
system has none); it sets the browser chrome (the `theme-color` meta: the theme's paper; the
`color-scheme` meta) and owns the switch on every page: a click on `[data-tema-valto]` flips the theme, stores it and sets the button's `aria-pressed` (pressed: dark); another tab's
change and a return from the back/forward cache apply the stored pick again. Each change sends the `jel-tema` window event: the 3D scene takes the new pens in place
(`tollakFrissit`, no new model and no new arrival) and switches its particle blend with the paper; the drawing's 2D life reads its pens again. Following the system is
`TEMA_RENDSZER` in `src/site/tema-kulcs.ts` (on): a pick equal to the system's theme is not stored (a press back removes the key), and a change of the system's setting applies
while nothing is stored. A page without script shows the light set whatever the system (no theme attribute, no switch). The privacy notice names the stored key.
**Pictures and the themes.** A screen in the scene is the object's own surface on either theme (the laptop's display a dark navy display, the plotter's sheet white paper); the favicon set
and the OG image are the light brand (a crawler and a tab have no theme). The part pages' baked stills are filled with the paper, so each exists once per theme
(`public/allo/<part>-{1x,2x}.webp` and `<part>-sotet-{1x,2x}.webp`, one `scripts/allokep.mjs` run makes both and checks that their overlay is the same); the page carries one `<img>`
per theme marked `data-tema-kep`, shows the one of its theme and leaves the other `display: none` and lazy, so it is not fetched until the theme turns.

| Token | Light | Dark (D3) | Job |
| --- | --- | --- | --- |
| `--papir` paper | `#EEF1EF` | `#07111F` | page background |
| `--papir-2` paper 2 | `#E3E8E7` | `#0D1A2C` | second background (bands, the demo strip) |
| `--lap` sheet | `#F9FBFA` | `#16253B` | panels, the selection, pressed states (lighter than the paper on light, a step up on dark) |
| `--oldal` page edge | `#C2CDD0` | `#22354F` | hairlines, borders (decoration, 1.43:1 / 1.52:1) |
| `--tinta` ink | `#0A1A33` | `#E5EEF8` | body text, outlines |
| `--tinta-halk` soft ink | `#425268` | `#A8B9CF` | secondary text, table heads |
| `--rajz-cimke` drawing label | `#54667C` | `#7F93AE` | zone numbers, codes (never on the sheet) |
| `--rajz-sraff` hatching | `#78899E` | `#5A7090` | 45° hatching, centre lines (a graphic) |
| `--jel` orange (gold) | `#B93C0F` | `#FF7A45` | the web part, the Kapcsolat tag, the focus ring |
| `--jel-forro` orange, hot | `#E8601C` | `#FFB55E` | the signal's highlight on the web side |
| `--jel-tinta` | `#FFFFFF` | `#1B0C06` | text on an orange tag |
| `--cian` blue (cyan) | `#1D46B8` | `#86B8FF` | the engineering part |
| `--cian-forro` blue, hot | `#4A6FE0` | `#CFE3FF` | the signal dot's highlight |
| `--cian-tinta` | `#FFFFFF` | `#06142A` | text on a blue tag |
| `--be` on | `#0B7466` | `#4ED2B4` | "on / ok", always beside a word |

Contrast on paper / paper 2 / sheet, light: ink 15.28 / 14.04 / 16.72, soft ink 7.00 / 6.43 / 7.66, orange 4.97 / 4.56 / 5.44,
blue 7.05 / 6.47 / 7.71, drawing label 5.17 / 4.75 / 5.66, hatching 3.15 on paper (a graphic); tag text 5.65 on orange, 8.01 on blue.
Dark: ink 16.2 / 14.9 / 13.2, soft ink 9.5 / 8.8 / 7.7, orange 7.3 / 6.8 / 6.0, blue 9.3 / 8.6 / 7.6, drawing label 6.0 / 5.6 / 4.9, hatching 3.75 on paper; tag text 7.4 on orange,
9.0 on blue. `scripts/tokens-contrast.test.mjs` computes every pair from the file, for both sets. Two values are a hair off the owner's pick so that the floors hold: `--jel` (picked `#C23F11`, small orange text on paper 2
was 4.23) and `--oldal` (picked `#CFD8DA`, the hairline was 1.27, floor 1.4). On a light page the sheet can only be lighter than the paper, so its step is 1.09 and the floor 1.05.

- Orange means the web part, blue the engineering part. **Colour is meaning**: one accent rules a page
  (`--resz` on a part page), the Kapcsolat tag in the header does not count.
- Body text is always ink or soft ink; orange and blue only on short labels, lines and marks.
- A tag (a button) takes its part's colour. The focus ring is always orange.
- Type: Archivo (headings at `font-stretch: 108%`, weight 700; labels in sentence case) and Martian Mono 500 for codes,
  numbers, prices and readings. Captions, table heads, section names and price notes are words, so sans and sentence case
  (the facelift of 2026-12-16 took the last mono uppercase labels out: the section headings, the title block's captions,
  the contents list's head). No third typeface. No eyebrow over a heading: the line over the home sentence is
  "**Ott Benjámin**, villamosmérnök" in sans (the name links to the contact page's "Kivel beszél"); the part pages have no
  code eyebrow over their h1.
- The OB stamp stays as it is; the "Jelvonal" (a noisy signal enters, a clean one leaves and ends in a node) is the mark.
- Colours live only in the token file; `check:site` limits hex colours elsewhere to `scripts/color-allowlist.json`.

## 3a. The drawing sheet ("B · Rajzlap", approved 2026-12-14)

The page is a technical drawing. The approved spec and its pictures live outside the repository (the concept page of
2026-12-14); this is what the code keeps:

- **Frame** (from 1100 px): a 1 px page-edge line 12 px inside the window, zone numbers 1–8 above it, letters A–D beside it;
  decoration only (`aria-hidden`, no pointer events), gone on a phone.
- **The drawing** (`rajz.ts`, data in `rajz-adat.ts`): since PR C it is **taken from the 3D model**, not drawn by hand. The same laptop
  and plotter as `public/vilag/asztal.glb`, seen from the scene's own camera direction, hidden lines removed
  (section 4b). Lines from the line scale (section 3b) and `vector-effect: non-scaling-stroke`, so a scaled drawing keeps its
  pens: outlines 1.4 px (`r-kontur`), edges 1 px (`r-el`), details and hatching 0.7 px (`r-hajszal`, `r-sraff`); the faces turned
  from the fixed drawing light are hatched at 45°, a faint grid on the desk, dash-dot centre lines `18 4 2 4`, the orange and blue
  halves of the cable 2 px with a filled plug at each end, numbered balloons with leader lines (the same numbers as the parts list; on the 3D scene a balloon stays inside
  the scene's box, turning round its anchor where it would cross the top, so it never runs under the header), the dimension line "A jeltől a
  böngészőig." under the desk (its ends stand at the laptop's left and the plotter's right edge; over the 3D scene `asztal.ts` sets them to the scene's own two edges). On a phone the drawing is as wide as the
  column and its outlines and edges are one pen finer. The laptop screen is the page's own picture on the model's screen quad (an affine map), the
  plotter's sheet its picture (`public/work/lapterv.webp`) on the sheet quad. The plotter's arm and, on it, the pen are layers of their own
  over the sheet, filled with the paper, so that they can move (section 3c, 13; section 4b). No glow.
- **Parts list = doors**: a 1.4 px ink rule, a head row (Tétel, Megnevezés; sans, sentence case), rows of 54 px balloon |
  title and line | the part's small tag with its code (W-01, M-02). Each row carries
  `data-resz`; its hover or keyboard focus draws the leader line to its balloon (section 3c).
- **Cable-marker tag** (`.cimke`): 40 px high (`cimke-s` 34, `cimke-l` 48; 44 px on a touch screen), a pointed end with
  a punched hole (a mask, a real hole on any background), an optional mono code behind a 1 px divider, no radius.
  **It never wraps**: where it does not fit, the code goes first, then the size steps down (the request tag is S under
  300 px); a label that still does not fit is a copy question for the owner, not a CSS task (the one stopgap: an English
  request label over ~28 characters wraps under 360 px until it is shortened). The clip-path would cut an outline, so
  the focus ring (2 px dashed orange, 5 px offset) is on the link around it. Hover moves it 3 px (`--ido-gyors`);
  pressed lays a 12 % dark layer on the fill. With a label, no arrow.
- **Secondary link** (`.hiv`): one pattern on every page: the text in ink, underlined 1 px in the part's colour (2 px on
  hover), no arrow and no leader stroke before or after it. The only exception is "← Vissza a főoldalra".
- **Offer = specification row**: 330 px | the rest under a 1.4 px ink rule: position code and audience (sans), name,
  price between two hairlines (`mono-ar`, Martian Mono 30 px), the VAT note "AAM (áfamentes)" in sans, the request tag with the mail address under it as text (the tag only opens a mail program; one click selects the whole address) and a small copy button under it ("Cím másolása", a `.hiv` text button whose label says "Kimásolva" for four seconds; not shown without script), the secondary link; the lead and
  the contents table (Poz. | Tartalmazza, the last row "Nem tartalmazza: …" in soft ink) on the right. A section heading is
  a detail mark: a balloon letter and the section's name as a `cim-2` heading ("B · Csomagok és árak").
  One price format on every row (2026-12-16): the amount large, its unit or note small after it ("egyszeri díj",
  "/ 20 termék") and a lead word small before it ("havi"); "Egyedi ajánlat" is a word, so sans `cim-3`, not mono.
  The right column's lines stay under about 68 characters. A part page shows its works first ("A · Munkák", right under
  the opening), then the offers ("B · Csomagok és árak"): the proof before the price. On the engineering page the working measurement
  chain stands before the works (section 3f), so there the works are B and the offers C.
- **An offer with a demo shows it** (`DemoKep`, 2026-12-29, a draft for the owner): the demo's own screen (`public/work/demo-*`) in a third
  column of 340 px from 1200 px, where it stays in view while the row is read; at the head of the text from 900 px; under the request on a phone.
  The picture is a second way to the demo for the eye and the mouse only (`aria-hidden`, no Tab stop); the text link is the one link of the keyboard and the
  screen reader. Under it always the line that the data is made up. A new picture when the demo's screen changes.
- **The promise stands between the price and the request** ("Ha az első rész nem válik be, nem fizet."), in ink at body size (2026-12-29, a draft for the owner; before it was small and soft under the links).
- **A client's page is shown on both screens** (2026-12-29, a draft for the owner): the phone's view of the same page lies over the corner of the work's picture (`.munka-telefon`).
- **The still's parts list**: one line under the part page's drawing says what its balloons 1 and 2 mark. No number on a drawing without its line.
- **Contact sheet** (`/kapcsolat/`): fits the screen like the home sheet (the owner's ask of 2026-12-16): on a screen whose
  shorter side is at least 600 px, header to title block without a scrollbar (`e2e/reszponziv.spec.ts`); a phone scrolls.
  The mail address stands with the title, on the title's line where both fit, else on its own line under it, and never
  breaks after the @ on a screen wider than 420 px (the review of 2026-12-16 found it on two lines in a column). The copy button stands beside the address. Under it one small line says when the answer comes (`VALASZIDO`);
  on a low screen and on an upright tablet the line and the copy button stand over it, at the right end of the back link's row, so the sheet still fits.
  Four blocks in the page's order, four columns from 1000 px (equal; under 720 px of height the steps' is wider) like the columns of a parts list (two from 600 px, one on a
  phone): the first message, "Kivel beszél", "Hogyan dolgozom" (three steps with balloons), "Akikkel dolgoztam" (each name
  over one soft line on the work, a `.hiv` link where the owner gave one; a hyphenated compound never breaks at its hyphen).
  Each block is a heading and one body on two rows of a subgrid: the headings stand on their bodies, and the bodies of a row
  start on one line however the headings wrap (balanced, no lone word). Under 880 px of
  height it takes the home page's tight header and one step smaller body text; the section stands in the middle of the height.
  Keep room to spare (about 50 px at the tightest size): the CI runner wraps the same text a line taller than a cloud session.
- **Footer = title block**: the first cell is never empty (the motion control where something moves, else "Kelt" with
  the build's year and month, and after it the theme switch on every page; from 600 to 1099 px in the band the two stand one under the other), then Készítette, Jelmondat, Dokumentumok (the legal links), Lap n / 4. Captions in sans
  600, soft ink; from 1100 px the motto's cell takes the row's spare room (no empty bordered gap). From 600 to 1099 px (the
  home page and the contact sheet) a band: the first cell, then two tidy rows, Készítette | Jelmondat over
  Dokumentumok | Lap, the first cell's caption on the first row's line.
- **Phone**: the drawing about 300 px wide at the right, rows full width with 44 px targets, codes hidden, the motion
  control under the list (the title block's first cell).
- All new wording of the sheet (Tétel / Megnevezés, the codes, the title block's captions incl. "Kelt" and
  "Dokumentumok", "Lap 1 / 4") was a draft until the text PR of 2026-12-22 (approved by its merge).
- Under the name in "Készítette" stands the registration number (Evtv. 16. § (4)).

## 3b. The system's scales (enforced)

Everything visible is built from four scales in `src/site/rendszer.css`; `npm run check:skala` fails on any font size or
line width outside them (in the site's stylesheets and in SVG markup written in TS/TSX), and its unit test keeps the
scale itself exact.

- **Type: 11 styles**, each a `--<style>-meret` / `--<style>-sor` pair: `cim-1` 48/50 (the h1 everywhere; 30/32 under
  1100 px; on a low two-column home sheet, 600-879 px high, it steps between the two with the height: 30 px at 600,
  36 at 631, 42 at 657, 48 from 682; the longer English sentence, 1100-1300 px wide and under 720 px high: 30 px up to 658, 48 from 716), `cim-2` 25/29, `cim-3` 19/24, `torzs-l` 17/25, `torzs` 15/21, `torzs-xs` 14/20, `torzs-s` 13/18,
  `mono-ar` 30/34 (prices), `mono-ballon` 13/13, `mono-meret` 12/14, `mono-kod` 11/14. Nothing under 11 px; body text
  never under 13 px. A font size is a token or `inherit`, nothing else. The home drawing's own labels (the balloons'
  numbers, the slogan) shrink with the SVG, so `asztal.ts` enlarges them where they would fall under 11 px on the screen
  (`--rajz-nagy`, `--rajz-felirat`, muhely.css), and hides them where that would take more than three times their size (a low,
  narrow window; the parts list has the numbers).
- **Lines: the ISO 128 √2 series** `--vonal-hajszal` 0.7, `--vonal-vekony` 1, `--vonal-kozep` 1.4, `--vonal-vastag` 2,
  and `--vonal-fokusz` 2 px (dashed). The ring was 1.5 px in the design system, but Chromium snaps an outline to whole
  device pixels, so a 1x screen drew 1 px.
- **Spacing: 4 px steps**, `--ter-1` … `--ter-8`, `--ter-12`, `--ter-18`.
- **Time**: `--ido-gyors` 120 ms (hover), `--ido-alap` 200 ms, `--ido-rajzol` 600 ms (a first draw), `--ido-kamera`
  700 ms, `--ido-atad` 440 ms (the object hand-off, section 4); curves `--lagy` for the UI, `--kamera-lagy` for slow large moves (the flight has a curve of its own, section 4). The small one-shot motions (section 3c) add
  `--ido-lepes` 40 ms (one step of a sequence), `--ido-dob` 300 ms (one drum) and `--ido-vonal` 400 ms (a pen line).
- **The sheet's unit** `--k` (1 px): type and spacing are `calc(N * var(--k))`, so the home sheet grows as one piece on
  a big screen (section 3d). Lines never scale.

## 3c. Motion

- **The workbench is alive** (owner's pick "A + C" of 2026-12-15, after "too little animation" against the old world):
  the 3D scene's particles sparkle, a signal packet with a tail of sparks runs along the cable, each object wakes
  (brighter; its points stand still) when the packet passes, a few dust specks rise, and the camera sways a few degrees with the
  mouse (`src/vilag/index.ts`). The drawing (phone, tablet, no WebGL) gets the same life from a small 2D canvas over the
  SVG (`src/site/elet-futtat.ts`): the packet, a hairline ring where it reaches an object, dust. The signal's dot stands
  while a leader line shows; the rest goes on. Still where the visitor wants it still: reduced motion, SZÜNET, a hidden
  tab, Save-Data, tier 2 and up (tier 1 keeps the sparkle and the packet and drops the dust and the sway); a still is
  exactly the form it was before this life was added. Banned still: blur, glow, light under text, particles drawn onto a
  screen picture (the dust drifts in the air in front of the scene and may cross a screen as it crosses any object).
- Elsewhere a line is drawn once and stays ("plotter"); nothing pulses or loops apart from the signal and this life.
- **The leader line** (`src/site/asztal/vezeto.ts`, the Vezetovonal): on the two-column sheet (from 1100 px), a parts
  row's hover or keyboard focus draws a line from 8 px right of its tag (outside the focus ring), 40 px straight, then to
  the edge of its balloon on the drawing, or on the 3D scene once it shows; the part's colour, `--vonal-vekony`, a
  2.6 px dot at the start. The plotter's balloon stands behind the machine as seen from the list, so its line goes on under the plotter and comes up to the balloon from the right (`celja`
  in `asztal.ts`, 2026-12-30): no line runs over a machine, the cable or the dimension line's words; where the balloon stands over the machine (a narrow 3D scene) it arrives level from the right. One `aria-hidden` SVG layer over the stage, no pointer events, nothing
  focusable. A fast row change does not queue: the old line goes at once.
- **The Jelvonal move**, the brand's one own motion: the leader is drawn out as a noisy trace for 120 ms (the OB mark's
  break), then settles straight: the first draw in `--ido-rajzol`, later ones in `--ido-alap`. Under reduced motion or
  SZÜNET it is straight at once.
- **The ten small motions** (owner's pick "Mind a 10" of 2026-12-16; `src/site/mozdulat-futtat.ts`,
  `src/site/asztal/mozdulat.css` for what the pages share, `mozdulat-fooldal.css` and `mozdulat-resz.css` for the home
  page and the part and contact pages; the plotter's dip is in the 3D scene). Each runs once, 100-600 ms, and starts from
  the end state, so a script that never runs costs only the effect: 01 an amount rolls once like a meter drum when it
  comes into view (the old world's idea of 2026-12-07; the text is the same all the time); 02 the top rule of an offer or
  a work row, and the ring of a section's balloon, are drawn when they first come into view (rows below the fold only);
  03 on the home sheet the dimension line stretches from its caption (from 1 %, never from `scaleX(0)`: a line with
  `non-scaling-stroke` at a scale just above 0 stops Chrome's drawing for seconds) and the sheet number's digit rolls; 04 a parts row's
  hairline is drawn and its balloon fills with the part's colour on hover or focus; 05 from 1100 px, with a mouse, the
  frame's zone number and letter under the pointer turn orange; 06 on a part page the still's centre line and its two
  numbered balloons are drawn once the still has formed (the overlay is part of the page, `allo-adat.ts`, made by
  `scripts/allokep.mjs` with the still); 07 on Kapcsolat the three steps' rings and lines come together; 08 a mouse hover
  thickens the secondary link's underline 1 to 2 px in 120 ms (a native underline cannot be drawn from one side); 09 the
  title block's switch lever turns on the release (and the theme switch's lever turns over in 200 ms on a change); 10 the plotter: a hover on it
  or its row dips the pen once onto the paper (200 ms; its draw of the sheet's last arrow gave way to 13 on 2026-12-21). On slow frames a pen
  motion moves on at most a third per frame, so it is seen, slower, instead of starting and ending between two frames.
- **The plotter refined, and the hidden small motions** (the owner's ask of 2026-12-17, "a 'kijelölt' eszköz jobban kiemelkedik", "a teljes kar
  mozduljon a tollal együtt", "rejts el apró animációkat, háttérben is"; his pick "Mind (1-12)"). The plotter: the whole arm slides through the saddle with
  the pen as on a real plotter (`g_szan` is the arm with the pen carriage; an end stop on its left end); a lit object is picked up while it is lit and
  set down when the light goes (1.4 cm in 220 ms, back in 180 ms, four corner marks drawn on the desk round its footprint in the part's colour; under
  reduced motion no lift, the marks at once); when the other object is picked, the object that leaves goes as one (its particles, outline, footprint
  and screen in one window of the flight, not each particle at its own delay). Hidden, each once and small: after 25 s with no input (counted from the
  last pen motion too) the plotter homes once a visit (the arm runs to its left end, the pen taps, the arm comes back: 1.7 s; it never starts while lit
  or in a flight, and a light or a flight that comes during it sends the arm straight back in 300 ms, the pen lifted); a click on the bare paper (not on a word, a link, a control, the drawing or the scene) marks the nearest crossing of the graticule with a
  cross and a ring in the focus colour (drawn in 200 ms, gone after 1.2 s); a click on the cable sends one more packet along it (1.4 s; the objects
  wake as it passes); the home sheet's dimension line stretches again when the mouse comes onto it (once a visit); the sheet number's digit rolls on
  every page that has the sheet's motions (home, the parts, Kapcsolat; the legal pages have none of them); on the home page only, after 40 s with no input, once a page and from 1100 px, a faint dash-dot construction line is drawn across the sheet on a graticule row
  and fades (600 + 1600 + 600 ms; the other pages lost it on 2026-12-22, the owner's yes: it crossed the text while someone read); a keyboard focus on a parts row marks the frame's zone of its object (05 for the keyboard); on a part page the
  title block's four corner marks are drawn once when it first comes wholly into view (only if it starts below the fold); a text selection takes the
  part's colour (orange, blue on the engineering part). The same rules as the ten; the scene's state for tests is `__vilag.emeles`, `kalibral`,
  `kabelPont` and `elet().kulon` (`e2e/vilag-elet.spec.ts`), the page's in `e2e/mozdulat.spec.ts` (10).
- **The switch's circle and the blueprint** (owner's pick of 2026-12-21, from the moving sample "EV-oldal: animációs javaslatok"; numbers 11
  and 12 in the files). 11: a press of the theme switch opens the new theme's paper in a circle from the switch (700 ms, `--ido-kamera`, a
  same-document view transition; `mozdulat-futtat.ts` 8, `mozdulat.css`); on a legal page, in a browser without view transitions, under reduced
  motion and SZÜNET the change is immediate, as before; a click on the page during the circle ends it and goes on to what was clicked. 12: a work's picture stands as a blue print of itself (a layer in `--cian`,
  `mix-blend-mode: color`; the picture is never changed) from the first paint and is developed into colour once, when more than half of it is in
  view, from left to right behind a thin line (`--ido-elohiv`, 1.5 s: longer than the rule for the ten, approved at that pace on the
  sample; `mozdulat-futtat.ts` 9, `mozdulat-resz.css`). Without the script the layer fades by itself at 3.6 s; with Save-Data it stands
  until the script takes it off (CSS cannot ask for it), with no wipe; in forced colours there is none.
- **The workbench at work** (owner's pick of 2026-12-21, the sample's "Laptop és plotter"; number 13 in the files). Once, when the scene has arrived or
  most of the drawing is in view, both objects do their work at the same time, in about 3 s: the laptop types its page's source, sketches the page as a
  wireframe in `--jel-forro` and turns it into the finished page; the plotter's arm carries the pen over the sheet and the plan appears under it (the
  frame, the machine and the title block are printed on the sheet beforehand), then the pen lifts and goes back to its rest. The 3D scene and the
  line drawing (phone, tablet, no WebGL) play the same, from one timing file (`src/site/asztal/epul.ts`: pure functions from the time to a state;
  the players are `src/vilag/index.ts` and `src/site/epul-futtat.ts`, which loads after the page and only where the scene is not coming, or did not
  come: a failed or stalled download). A scene lost later (T3) leaves the drawing as a still.
  **Nothing is drawn anew**: the two pictures are the finished ones, covered with their own blank ground and uncovered in order, so the end is the
  still picture itself; a script that never runs, a pause or a page left half way costs only the effect. In the scene the cover is part of the picture's
  own material, so it fades in a flight as one layer. One half plays again when a mouse rests on its row for 150 ms or the keyboard's focus comes to it
  (not on a touch, not in a loop); the play over the finished picture first takes it off in 0.1-0.2 s. A flight out (a pick) does not cut the
  chosen half: it runs the rest in 220 ms, or starts with the flight, so the part page is handed a finished object; the other half runs on. A page left
  without a flight (Enter on a row) finishes both at once, before the browser takes its picture of the old page (`pageswap`). Under
  reduced motion, SZÜNET, Save-Data and from T2 both are finished at once and the pen rests lifted at the last arrow's end (the model's own pose).
  Like 11 and 12 it is longer than the rule for the ten. If a picture changes (`kepernyo.mjs`, `lapterv.mjs`), its boxes in `epul.ts` change with it:
  `e2e/epul.spec.ts` compares them with the pictures. For tests and pictures `__vilag.all(part, ms)` and `__epul.all(part, ms)` hold a half at a time.
- **The part pages come alive** (the owner's ask of 2026-12-22, a few more motions "so that the page is a little livelier"; numbers 14 to 16 in the files; the home page got none, its scene already
  moves). 14, the still at work: once the still and its overlay stand (06) and it is in view, a small play of 2.2 s runs over it once. On the engineering page a reading (an orange dot, the home page's
  signal) leaves the machine on the plan, waits in the data store and draws the screen's chart: machine, data, screen, as the page's sentence says it. On the web page a pointer comes to the sample
  page's button and presses it. A mouse resting on the still for 150 ms plays it again. The marks lie over the picture (`Jaras` in `Reszek.tsx`, points in `jaras-adat.ts`, measured on the
  pictures: a re-bake asks for a new measure, and `e2e/mozdulat.spec.ts` compares them with the pictures) and are not drawn while nothing plays. 15, the reading line: from 900 px an offer's
  divider is drawn down in the part's colour as the offer is scrolled past the reading height (a quarter of the window from the bottom, at most 240 px), a node at its tip, so a visitor sees where
  one offer ends and how much of it is left. CSS scroll-driven animation only: it moves with the visitor's own scroll, on the compositor; a browser without it, and forced colours, keep the hairline; Save-Data does not switch it off (nothing is fetched and nothing runs by itself). 16, the contents
  table is filled in: when a package's table comes into view a pen line in the part's colour passes along each row's hairline, row after row (80 ms apart, 600 ms each), and the
  row's number appears; the words are there all the time.
- The rules of all of these: only inside `prefers-reduced-motion: no-preference` (and no Save-Data), and not while SZÜNET is pressed
  (a roll in progress ends at once); a line that is "drawn" is the page's own border under a cover in the page's colour
  that wipes away, so the border is never replaced (a high-contrast mode and no script keep it); only transform, opacity,
  stroke-dashoffset and a narrow clip-path move; a transition is declared on the state it arrives in, never on the
  resting state, so nothing is left running after the pause press (`e2e/hardening-a11y.spec.ts` counts); no word is
  added or changed; no loop, no sound, no light that follows the pointer.
- Reduced motion or SZÜNET: everything is immediate, the 3D a still.

## 3d. Responsive

- **The home sheet always fits the screen** (the owner's ask of 2026-12-14): on every screen whose shorter side is at
  least 600 px the whole sheet, header to title block, shows on the first load without a scrollbar, the 3D cell as well
  as the drawing. The page is a grid one screen tall (`100svh`); the drawing's cell gives way first, the text last;
  two columns from 1000 px; a dense step under 880 px of height (tighter gaps, and the h1 steps down with the height on
  the two-column sheet, section 3b); from 1440 × 880 the sheet grows with `--k` up to
  1.5 times the reference sheet (1440 × 860).
- Text never goes under its style: where the sheet does not fit even so (a phone, a 200 % zoom, a low window) the page
  scrolls in the flowing layout. Nothing is clipped: no `overflow: hidden` on the sheet (WCAG 1.4.4, 1.4.10).
- Every page, in 12 views (320 × 640, 360, 390, a landscape phone 844 × 390, 200 % zoom as 720 × 450 at scale 2, 768,
  1024, 1280, 1366 × 657, 1440, 1920, 2560): no sideways scroll, every control at least 24 × 24 px (a link inside a
  sentence is exempt), primary tags 44 px tall on a touch screen, text at least 11 px, tags on one line inside the
  screen; a landscape phone's header at most 56 px. `e2e/reszponziv.spec.ts` checks all of it, and the home fit on 15
  screens: no scrollbar, and nothing of the stage runs into the title block or under the drawing (a fixed-height grid
  does not grow the page when its content is too tall, so the scroll height alone does not show it).

## 3e. The background and the legal pages' contents list

- **A still graticule** behind every page of the site (not the demos): hairlines of `--oldal` at 50 % every 96 px (39 px
  under 768 px), drawn by CSS alone (`.muhely::before` in `muhely.css`), behind the page and under its text as on drawing
  paper; from 1100 px it starts at the sheet's frame. Drawn by no script and nothing in it moves by itself (a click on the bare paper may mark one
  of its crossings and the idle home page draws one construction line along a row, both gone after: 3c), not printed (`e2e/hatter.spec.ts`).
- **Why no beam** (the owner's pick, 2026-12-16, "Mind a 9, sugár ki"): the "B · Szkóp" beam of 2026-12-15 (a phosphor
  trace sweeping each page's own signal every 4.2 s) was the loudest form of the signal motif he had turned down that day,
  a second moving thing beside the home page's 3D life, and its cut-out round the text left dark boxes and broken signal
  fragments in the grid. Do not bring a beam, a signal trace or a scope panel back (the 404 lost its "CH1 · NINCS JEL"
  panel with it).
- **The motion switch** ("Mozgás BE/SZÜNET", the title block's pause control) is only where something keeps moving: the
  home page. A part page's still forms in under 2.5 s and stops (WCAG 2.2.2 needs no control for that); every other page
  shows "Kelt" in the first cell.
- **The contents list** of `/aszf/` and `/adatkezeles/` (and the CRA page): `src/site/tartalomjegyzek.ts` builds it at build
  time from the article's own `<h2 id>` headings (a heading without an id fails the build). From 1000 px it stands beside the
  text, sticky, the chapter being read marked with an orange line (`jogi.ts`); below that it is a folded `<details>`. The
  privacy article's headings carry ids, so its fingerprint (`docs/privacy-content.sha256`) changed with the owner's review.

## 3f. The measurement chain (/mernoki/) and the site's data sheet (/weboldal/)

New on 2026-12-29, a draft for the owner. The idea: do not say that the author understands the way from the machine to the screen, let the visitor work it.

- **The chain** (`Lanc.tsx`, `lanc.css`, `lanc-futtat.ts`, arithmetic in `lanc-mag.ts`, words in `src/content/lanc.ts`): one sheet with the three stations of the plotter's plan, joined by the
  cable. 1 Gép: a motor whose cooling ribs are the gauge, a slider. 2 Adat: the real seven bytes of a Modbus RTU answer as an eight-track punched tape, each hole a button; under it the fields,
  the raw register value with its scaling, the check sum computed and received, and the verdict. 3 Felület: the value, the trend with the limit, the alarm (hatched), three counters. Three switches:
  measuring, noise on the wire, check sum.
- **Everything it shows is computed, nothing is acted out**: the frame, the CRC-16 and the alarm with its two limits run in the browser by the same functions that draw the static picture at build
  time; `scripts/lanc.test.mjs` holds them to the published check value. The motor is made up, and the first paragraph says so. A new detail has to be true in the same way.
- **An old value never says that all is well** (the review of 2026-12-29): after a dropped message the display says how old its value is ("Utolsó jó érték, 1 üzenet óta"), after three in a row
  "Nincs friss adat" stands in the place of the state (`ELAVULT`), and the held stretch of the chart is dotted, not drawn as a measurement. The first changed hole is a new message, so a reading that was
  taken stays taken. Address, function and length are checked with the check sum off, too, as a master does. Noise switched on starts the measuring. "Every error of up to three bits" is counted through in the test.
- **Below 1000 px the reading stays in view** (`.lanc-ragado`): one line at the top of the screen while the chain is on it, because the display stands screens below the slider; the switches stand after the tape there.
- The hero of it is the tape and the verdict, not a waveform: no oscilloscope (the owner's ban of 2026-12-16 and 17). The chart is a trend of readings with a limit.
- One accent as everywhere: wrong is never another colour, but solid ink (a dropped message, the alarm) or a ring round the hole, and always a word.
- Motion: a message every 1.2 s, only in view, in a visible tab and where motion is allowed; the "Mérés" switch stops it (WCAG 2.2.2). Under reduced motion it stands until the visitor starts it, and
  no dot runs on the cable. A click on a hole stops the measuring, so the visitor can look at what it did.
- Keyboard: the tape is one Tab stop, the arrows walk on it; only a change of the alarm and the verdict on a changed hole are read out. Without script: the whole picture, no controls.
- **The note on the home drawing's cable** (`Uzenet` in `Asztal.tsx`, a draft for the owner): the first screen shows the knowledge too, and leads to the chain. A draughtsman's label over the empty paper between
  the two objects, its thin leader on the cable: the question the laptop sends (`01 03 00 00 00 01 84 0A`), the machine's answer; the temperature in it is large, the bytes small. **"Küldjön egy hibás üzenetet"** is the chain in one press: a random bit of the reading or the check sum turns, its byte is marked, the check sum
  finds it, the kept value steps back; after four seconds the next good answer comes, also where nothing moves (the press asked for it). When the signal that already runs on the cable
  is back at the laptop, the next answer is written (`uzenet-ert`, sent by `elet-futtat.ts` or the 3D scene), and nothing changes by itself under reduced motion or SZÜNET. The caption says that it
  is simulated. The two rows of bytes are named: "kérdés" and "válasz" (2026-12-30).
  It is placed in the drawing's own units (`--e`) and only its caption (the number on the laptop is simulated there too) and its link, over the drawing's upper right corner, where the drawing is under 520 x 390 px; on a phone it stands under the parts list: the two doors keep the first screen.
- **The drawing tells the same as the note** (the owner's pick of 2026-12-30). The laptop on the home page shows the plotter's measurement in three large pieces and no more: what it is ("A rajzgép
  motorja", the chain's made-up motor), the note's own value, and the last 36 readings as one thin curve (a trend of readings, no waveform); beside them four rows of source as texture. No small
  word on it: a line that cannot be read on the drawing is left out. The picture under it is `kepernyo.mjs` `meres`, without words, one for both languages; what changes is
  `src/site/asztal/kepernyo.ts`, written over it as SVG on the drawing and on a canvas over the model's own picture in the scene. The signal goes both ways: the question out, the answer back, and the
  note and the laptop change when it is back. A damaged message is on the drawing too: while it stands (`data-hiba` on the page, four seconds) a crossed-out ring in ink stands in the middle of the
  cable, no packet runs, and the laptop says "Az utolsó jó érték" over the value in the quiet ink. The one new motion: the ring comes from the plotter to the middle in 0.7 s, and only on the visitor's
  press; under reduced motion and SZÜNET it stands there at once.
- **The data sheet** under "Ez a honlap" (`adatlap-futtat.ts`): what the visitor's own browser measured on this very page (first text, files and their size, cookies, files requested from another address, the analytics named: asked for, not loaded, since a blocker may stop it), from its
  Performance entries. Nothing is sent. A value that cannot be measured is left out, never shown as a guess (files from the cache without a size: only their count); without script the sheet is not there.

## 4. The world and its fallback

- The world is the home page, not a background. Text and doors frame it; they never cover it with old page UI.
- The life of the scene is section 3c's; no mini-games on the main path, no scroll-jacking (the scroll is the browser's own).
  The dust is sharp specks in the label colour, no blur.
- Click a door: the camera travels to its object (about 1 s, eased), the other objects fade, the part opens beside it
  (a bottom sheet on a phone). Guided, not free roaming.
- **The 3D look ("professional models in light particles", chosen 2026-12-15).** One downloaded CC BY model (the laptop;
  credit in the imprint and `public/third-party-notices.txt`) plus our own arm pen plotter (a CAD assembly of 45 bodies made with 3D Builds, its export in
  `scripts/modellek/forras/rajzgep.json.gz`, read by `scripts/modellek/cad-be.mjs`: a base with a rail and the Y motor, a saddle with wheels and the X motor, the arm with its belt, the pen
  carriage with its servo and clamp, and the pen; the sheet and the desk place still come from `plotter.mjs`; four meshes, `g_test` the base and the saddle (still), `g_szan` the arm with the pen carriage (it slides
  through the saddle as the pen moves), `g_toll` the pen, `g_lap` the sheet), put together by
  `scripts/modellek/epit.mjs` into `public/vilag/asztal.glb`. `epit.mjs -` takes the laptop from the committed glb, so the build runs
  without the download; the sheet's picture is made by `scripts/modellek/lapterv.mjs` (the words on it are drafts). Each body is filled with the page paper colour (it hides
  what is behind it), its surface is drawn as particles (seeded, so every visit shows the same picture) in the
  part's colour (orange web, blue engineering), plus thin edge lines; the blend follows the paper (on a dark paper they add their light, on a light paper they are plain ink with the
  brightness as their strength). Screens are real pictures with our own
  content, never particles; the laptop's screen is a dark navy display and the plotter's sheet is white paper in the light ink (an object's own surface, the same on any theme), made by `scripts/modellek/kepernyo.mjs` and `lapterv.mjs`. The ground is a shader grid that fades out in the shader (no CSS mask). One signal cable
  runs through the objects; its particles carry the signal.
- **The engineering object is drawn like a pen drawing (2026-12-15, "the multimeter looks cheap"; the plotter since 2026-12-17)**: light from the
  right front above (`SZORAS_FENY`); the faces turned from it keep all their particles (the hatching), the lit faces 14 %, so
  the outline carries the form instead of an even grain; fewer crease edges (55°), tighter particles, few
  sparkles. (An even grain on the old instrument and a flat plate for the test board both read as noise.) Under the plotter a footprint
  outline and a hatched cast shadow (falls left and back) show that it stands on the desk; the laptop has a shorter shadow
  and no footprint line (its own outline is that). Since 2026-12-30 the laptop is drawn the same way (its lit faces keep 20 %), and both have their silhouette as lines: until then the laptop's base had no outline, only an even grain.
- **The cable is a cable (2026-12-30, the owner: "A kábelek furák szerintem picit" and "ezt kellene hosszan finomítani").** One shape for the scene and the drawing (`src/vilag/kabel.ts`): it leaves the
  laptop's side with a plug, comes down onto the desk, lies there in a loose bend and goes into the plotter's USB socket. Its body is a line 2.6 px wide; its particles show only at the arrival and where the packet passes.
  An end rises with the machine that is picked up. The note's leader ends on its middle, in both pictures. It is a refinement of the scene the owner chose: the two machines, the layout and the words stay. It turns from orange to blue half way and the signal packet wakes the plotter at its end.
- **A calm grain (the owner's note of 2026-12-22: the laptop's and the plotter's motions "crackle", the phone's drawing is good).** Three rules for anything that moves in the scene.
  (1) No particle moves by itself on a surface: a wake and a light change brightness, not places. (2) No particle is drawn under 2.8 device pixels (`PONT_MIN`): a smaller one goes wide and
  fainter with the same ink, else it blinks as it crosses the pixels. (3) A part that travels does it as a line drawing: while the plotter's arm is on its way its grain fades to 20 %
  (`SZEMCSE_MOZGO`, 180 ms) and its outline carries it; the arm and the pen have their silhouette as lines for this (`sziluett`). The scene shows only after its first frame has been drawn unseen
  (`bemelegit`), so the arrival does not start with a stopped page, and it never draws more than about 100 frames a second (`KERET_MIN`): at 240 the page stopped for a quarter of a second under
  the mouse. The stop comes when a small transition runs beside the scene, so while the scene is on the stage (`.van-3d`) the home page's hover and focus answers (04, 05, 08 of 3c) show their end state
  at once; where the drawing shows instead they keep their 120 ms. A new hover effect on the home page follows the same rule.
- **The layout of the stage (owner's pick "A · Átlós, gép elöl", 2026-12-16).** The two objects stand on a diagonal, the engineering object (the plotter since 2026-12-17) in front and to the right at 1.3 times the
  laptop's size (`ASZTAL` in `scripts/modellek/epit.mjs`: laptop at (-0.30, 0, -0.14), plotter at (0.10, 0, 0.34)); it is the bigger of the two and whole on the stage. **The fit** (`meret()` in
  `src/vilag/index.ts`) frames the union of the resting pose and the four extremes of the mouse sway, with a 1.2 margin (`ALAP_RAHAGYAS`), so no object is cut by the stage's edge wherever
  the mouse goes (the sway used to push the machine of 2026-12-16 off the stage). Measured at 1235x680, 1516x683 and 1920x1080: at least 45 px of room at the extremes (about 70 px at rest at 1516);
  `e2e/vilag-elter.spec.ts` keeps 30 px (`__vilag.reszDoboz`). (The machine's band of light of 2026-12-16 left with the machine: the plotter's own motion is its pen.)
- Highlight: the chosen object gets brighter and thicker edges (its particles stand still: the jitter of 2026-12-15 was taken out on 2026-12-22, below), the others fade; with motion allowed it is
  also picked up off the desk while it is lit, its corner marks on the desk (3c);
  the arrival is 700 ms (the particles run out of the cable). Reduced motion and the pause control show the finished still state.
- Banned inside the scene: blurred blobs, glow on text or UI, a tinted floor light, particles over screens.
- **The flight** (`src/vilag/index.ts` `repul`, `src/site/asztal/asztal.ts`; redrawn 2026-12-22 on the owner's wish): a plain click on a door row (or on the object) flies the camera in 560 ms
  (`REPULES_MS`, one curve, time-based, not frame-based) **to the view of the part page's still**: the object ends in the place, the size and the exploded view that the still has on the coming page, so
  the way to the part is one motion and not a flight, a stop and then a second move. On the way it comes apart (from 0.22 of the flight, `src/vilag/szethuzas.ts`, the one source of the exploded view for
  the flight and for the baked still), it gives back its highlight, the desk's grid narrows to the still's own patch, the balloons and the row's leader line go and **the other object's particles run back onto the cable**
  (its body, outline and screen go with them), which then goes too. The page opens by a `setTimeout` of the same 560 ms, independent of frames. Only a plain click flies (no modifier, not Enter, not a
  middle click: those are a plain link), only with motion allowed, no SZÜNET and tier below T2; Esc or a later click cancels; the second click of a double click (`e.detail` 2 or more) does not, so a visitor who double-clicks a door still arrives. The still's place is computed on the home page (`alloHely`) and compared
  with the real page by `e2e/vilag-atvezetes.spec.ts`: **a change of the part page's head has to change `ALLO` too.** In a window lower than about 630 px the stage
  does not reach over that place: the flight ends at the stage's nearest edge (30 px off at 1280x600, more in a lower one) and the transition carries the object the rest.
- **The object hand-off** (owner's wish 2026-12-16: the topic's object must not vanish when it is picked): where the browser has cross-document view transitions (Chrome and Edge 126, Safari 18.2; Firefox
  leaves without the effect) and motion is allowed, `asztal.ts` lays the picked object alone, as a picture in the still's own frame, over its place on the stage at the moment of leaving (`pageswap`;
  `.atadas`, named `obj`; from the 3D scene a canvas, from the drawing its own lines), only for a part's address. The part page's still (`.rh-rajz`) carries the same name while `html[data-vonnan="be"]`.
  After a flight the two lie on each other and nothing moves, the picture only changes (120 ms whole, then 200 ms); after Enter, on tier 2, and from the drawing (a phone, a weak GPU) the object travels from
  its place to the still's in 440 ms (`--ido-atad`). Both pictures have the same proportions, so nothing is stretched. The sheet does not turn: the two pages change in place in 200 ms, the frame and the
  graticule stand still, and the part's sentence comes in from the right (`mondat`). The flag is set before the first frame by the shared head snippet (`src/site/jel-fej.ts`, `pagereveal`: a transition runs
  and the visitor came from the page's parent, the home page) and is "ki" once the transition has ended. The still shows at once, **nothing forms from particles** and the overlay's drawing-in (06)
  starts when the transition has ended (`elet-futtat.ts`).
- **The way back** goes the same way (the browser's back button, and the "Vissza a főoldalra" link where the home page is the entry before: it takes the browser's own step back). The back/forward cache gives
  the desk back as it was left: after a flight the scene stands under the still and flies home from there (`haza`), else the still travels back to the object's place. Where the cache gave nothing back, the
  home page opens as a new page with the page turn.
- **Asked for in advance** (`elokeszit`): a press, a mouse that rests on a row for 150 ms, or the keyboard's focus asks for the part page, its stylesheet and its still, so the page is there when the
  flight ends. Once per part, not with Save-Data. 
- **What answers the pointer** (2026-12-22, from the usability review): the laptop, the plotter and their numbered balloons open their part, in the 3D scene and on the drawing (a phone too). Each answers
  on its whole outline, the gaps between the plotter's arm and its sheet too (`talalat` in `src/vilag/index.ts`; the drawing: `asztal.ts`). While the mouse is over an object its row lights
  (`data-alatta`): the end state at once, no transition and no leader line, so nothing new moves.
- Every other way in keeps the old effect: **the still forms out of particles** (`src/site/elet-futtat.ts`: a cloud comes in along a signal line from the left and settles into the still's own pixels
  in about 1.7 s, then the picture shows; the page's text is there from the first paint; resz.css keeps the still hidden for 2.4 s at
  most, so a script that never runs costs only the effect): a direct address, a reload, a browser without the transition. With reduced motion or Save-Data the still is simply there. With SZÜNET on the home page there is no flight and
  the object does not travel: the pages only change.
  A page that is not a part takes the page turn only.
- **The part pages' close-up is a baked still** of the scene with an exploded view (`scripts/allokep.mjs` ->
  `public/allo/<part>-{1x,2x}.webp`): the object's existing layers pulled out (the laptop's screen layer, the scope's screen), a dash-dot centre line that runs behind the pulled-out layer (masked by its outline, so it never crosses the screen's picture), two numbered balloons (decoration; the alt text describes).
  Re-bake after a model change: `npm run build`, `npx vite preview --port 4173 &`, `CHROMIUM=... node scripts/allokep.mjs`.
- **The words on the two machines are in the page's language** (the owner's ask of 2026-12-31): the laptop's sample page and the plotter's sheet are Hungarian in the model; an English page has its own
  sheet in the line drawing, its own stills (`<part>-en…`) and, in the 3D scene, two pictures laid over the model's. The file names live in `src/site/asztal/nyelvi-kep.ts`; both languages' words
  stand side by side in `scripts/modellek/kepernyo.mjs` and `lapterv.mjs`, on the same layout, so the plays' measured points hold for both.
- Originality comes from the real work. The laptop's screen shows the page you get with its source beside it: on the home page the plotter's measurement (2026-12-30, section 3f, the note on
  the cable), on the Weboldal page a website being built, whose sample texts (an invented bakery) are drafts. The bakery is the model's own picture, so a flight to the Weboldal page turns the
  measurement back into it on the way, and lands on the still.
- **4b. The line drawing from the model** (`scripts/modellek/rajz-epit.mjs` -> `src/site/asztal/rajz-adat.ts`, committed;
  nothing runs it at build time). It reads `asztal.glb`, rasterises every triangle into a depth buffer (orthographic, the scene's
  camera direction), walks the feature edges (open boundary, silhouette, creases over 40°) and keeps only the visible runs, then hatches (45° lines, kept where the visible face turns from the light
  (0.8, 2, 0.5)), chains and thins the runs (Ramer-Douglas-Peucker) and writes path data with one decimal. A crease chain
  whose extent is under 14 drawing units gets the finest pen. The plotter's model has more edges than a phone can show, so its lines are thinned
  (`ritkit`): the outer edge always stays, a line closer than 5.5 units to a parallel one already drawn is left out, so are loops under 16 units, the screws and the belt (`rajzig`). The plotter's arm (with the pen carriage) and its pen are rasterised apart, as two layers
  over the still rest: each has its silhouette (the paper under it), its own lines and hatching, and a cut-out of what stands before it (the saddle, the
  clamp) that stays in place while the layer moves. The cut-out holds for the arm's whole way (`UT_U`, the ends of the draw in `epul.ts`);
  `tollEmel` is the pen's lift. Budget: 70 KiB of path data (the script fails above it); now about
  28 KiB. **After any model change**: rebuild the glb, run `node scripts/modellek/rajz-epit.mjs`,
  commit both; `scripts/rajz-epit.test.mjs` fails when the drawing is out of step with the glb. Try a new look with
  `--svg /tmp/preview.svg`.
- **Quality tiers** (memory only, no storage key): T0 full; T1 pixel ratio 1 and half the particles; T2 a still, no signal, no
  flight; T3 the scene is gone and the SVG stays. The meter reads the gaps between the scene's own drawn frames in 90-frame windows (the first 30 skipped); a
  window is bad when its median exceeds max(1.6 x the fastest quartile, clamped to 8-34 ms, 40 ms); two bad windows in a
  row step down one tier, only at rest, never up. A software rasteriser is T2 at once; a lost WebGL context is T3.
- **The fallback is not the old page.** It is the same line drawing as SVG, built from the same geometry, with the same
  words and the same work (section 3c, 13), no WebGL. It shows for weak GPUs and software renderers, Save-Data and slow networks (below 4g),
  a stalled world download (20 s), screens below 1100 px, no script, screen readers and search engines. Under reduced
  motion the 3D scene stays, as a still (no signal, no fade).

## 5. Banned (each of these was tried here or is a known AI look)

- The old page's UI inside the world: cards in a grid, glass panels with labels, numbered stops, a side rail.
- A perspective neon grid floor; synthwave sunsets; free-floating "tech" particle fields (particles belong on an object's
  surface or on the cable, never as a background).
- A split screen with two static halves (tried and reverted: it turned the world into a backdrop).
- A palette picker; more than one accent per page; coloured body text. (The light/dark theme switch the owner decided on 2026-12-16 is a two-set choice, not a palette picker.)
- Gradient text, glow on body text, emoji as icons, stock illustrations.
- The eleven AI markers removed with the Rajzlap direction (2026-12-14): a glow filter on outlines and soft light blobs
  in the drawing; 999 px pill radii; mono uppercase tracked eyebrows (kicker, nav, door labels, "MIT TARTALMAZ");
  coloured nav dots; accent bars above doors and cards; "→" after every title; a dot-grid mat; three equal door
  columns; identical rounded offer cards.
- Copy invented by the agent shipped as final: all wording is a draft until the owner approves it
  (`[KÉRDÉS: …]` fails the production build).

**Lesson (2026-12-14).** A split opening and a homepage redesign were built by an agent, passed every check and got
a "no findings" review, and were reverted. The owner's verdict: "semmi design érzék nem volt benne" (there was no
design sense in it). Green checks say the code works, not that the page is good. That is why section 7 asks for an
approved concept first, pictures after every step, and the owner's eye.

## 6. References: what to take, what not

| Reference | Take | Do not take |
| --- | --- | --- |
| Bruno Simon | a world you understand by playing; objects as navigation | the car, the free driving |
| Active Theory, Lusion | camera moves as storytelling; restraint in colour | their scenes, their effects one to one |
| ULTRAGRID (desk where objects are pages) | proof that "object = page" reads at once | the isometric look, the layout |
| NN/g on scroll-jacking and 5-second tests | the scroll is the visitor's; test with strangers | |

References are for the principle only; nothing is copied. A free external element may inspire a detail, rewritten to
our tokens; no template and no video background goes in.

## 7. Workflow for any visible change

1. **Concept before code.** A picture or a clickable prototype next to the references, approved by the owner. Code is
   written only for an approved concept; the approved concept is part of the task's definition of done.
2. **See what you build.** After each visible step, take screenshots where the visitor sees them:
   `node scripts/kepes-bizonyitek.mjs` (desktop 1440 in world mode and as fallback, phone 390 with touch, before and
   after). Look at them yourself before you call the step done; send the owner the short image feedback.
3. **Independent visual review.** A different agent (not the author) compares the before/after pictures against the
   approved concept and this file and returns only a defect list. A model judge agrees with people far less often than
   people agree with each other, so its "no findings" is not an approval.
4. **The owner's eye decides** taste: the concept, "too much or not", the world's mood on a real GPU and a real phone.

## 8. Visual review rubric (any one below its bar sends the work back)

1. Legibility and contrast: body text ≥ 4.5:1, large text and graphics ≥ 3:1; nothing overlaps or is cut at 320, 390,
   1024 and 1440 px or at 200% zoom.
2. Matches the approved concept and the references (side by side with the concept picture).
3. No old UI in the world (section 5).
4. Motion: one moving thing at a time; under reduced motion only the reduced form; the pause control works.
5. The fallback works and carries the same words.
6. First visitor, 5 seconds: shown the first screen for 5 seconds, 5–8 people who do not know the site each name what is
   offered and to whom, and all of them name the same door for their own situation.

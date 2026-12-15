# DESIGN.md

How the site should look and move, and how a coding agent proves that it does. Read it before any visible change.
`README.md` lists the code rules that `npm run check` enforces; this file covers what no check can see.

**Status.** The owner approved this direction on 2026-12-14 ("Műhelyasztal", one brand). The first rebuild step is in
the code: the workbench home page as an inline SVG drawing with its sentence and three doors, the part pages
(/weboldal/, /mernoki/, /egyedi/, /kapcsolat/), one dark brand, the new header; the old pages and the old 3D world are
gone. On 2026-12-14 (16:53Z) the owner approved the UI direction **"B · Rajzlap"** (the page is a technical drawing sheet; section 3a),
and it is in the code: the drawing redrawn in one projection, the parts list as the doors, the cable-marker tags, the title block, the
offers as specification rows. The 3D scene of section 4 is in the code too (`src/vilag/index.ts`, model `public/vilag/asztal.glb`
from `scripts/blender/`): from 1100 px, on a hardware WebGL2 and a 4g-class line, it replaces the drawing's objects in
`.jelenet3d`, with the SVG drawing as its fallback. Not yet built from section 4: the camera travel and exploded view on a door
click, and the automatic quality step down (frames are drawn on demand, so a still scene costs nothing). `jel-tokens.css` still carries the three old palettes (only the dark Aranypor tokens,
the cyan pair and the drawing pens are used); reducing it to one palette is open.

## 1. The idea in one sentence

A night workbench in the 3D world with three objects a stranger recognises at once: a **laptop** (Weboldal, for small
businesses), a **measuring instrument** (Mérnöki megoldások, for technical companies) and a **charging pillar** (Egyedi
rendszer, device and software in one, like Rollin's stations). A cable carries a signal from one to the other: that is
the brand's line, "A jeltől a böngészőig."

## 2. First screen contract

- One sentence of real HTML text is readable at once, before the world loads, on every device.
- Two equal doors by the visitor's situation ("Weboldalt szeretnék", "Műszaki feladatom van"), as the first two rows of
  the drawing's parts list; the hybrid is a smaller third row. A visitor who reads only the first screen can name which
  door is theirs.
- The header holds at most: the OB mark, three part links (sentence case, a small mono number before each), one
  Kapcsolat tag (gold, code K-00), HU · EN. No side rail, no theme picker, no motion picker.
- A permanent, small motion control (WCAG 2.2.2) wherever something moves: the title block's left cell, a real toggle
  button (`aria-pressed`) with a schematic switch (closed "BE", open "SZÜNET"); on a page with nothing moving there is no
  control. A way out of any opened part ("Vissza az asztalhoz", Esc, the browser's back button).
- Real paths (`/weboldal/`, `/mernoki/`, `/egyedi/`, `/kapcsolat/`), never a `#` in the address bar for navigation.

## 3. Brand: "Éjszakai műhely"

One dark brand. No light theme on screen (a light view exists only for printing the legal pages).

| Token | Hex | Job |
| --- | --- | --- |
| paper | `#0C0A08` | page background |
| paper 2 | `#15110C` | second background |
| sheet | `#1E1810` | panels, sheets |
| page edge | `#3E301E` | hairlines, borders |
| ink | `#F4ECDD` | body text |
| soft ink | `#BBAF99` | secondary text |
| gold | `#F2B84B` | the web part, buttons, focus ring |
| gold, hot | `#FFD98A` | the signal's glow on the web side |
| cyan | `#6FD3E8` | the engineering part |
| cyan, hot | `#BDEFF8` | the signal dot's highlight |
| drawing label (`--rajz-cimke`) | `#8A7D66` | zone numbers, table heads, codes (4.90:1 on paper, 4.66:1 on paper 2; never on the sheet) |
| hatching (`--rajz-sraff`) | `#6D5F48` | the 45° hatching of side faces, centre lines (3.18:1 on paper, a graphic) |
| cyan tag text (`--cian-tinta`) | `#04161B` | the text on a cyan tag (10.71:1 on cyan) |

Measured contrast on paper / sheet: ink 16.84 / 14.99, gold 11.04 / 9.83, cyan 11.44 / 10.19, soft ink 9.13 / 8.13.

- Gold means the web part, cyan the engineering part, ink the hybrid (approved with the Rajzlap card, 2026-12-14; the
  old gold-to-cyan gradient is gone). One accent rules a page.
- Body text is always ink or soft ink; gold and cyan only on short labels, lines and marks.
- A tag (a button) takes its part's colour: gold for the web part and the Kapcsolat tag, cyan for the engineering part,
  ink for the hybrid. The focus ring is always gold.
- Type: Archivo (headings at `font-stretch: 108–112%`, weight 700; labels in sentence case) and Martian Mono 500 for
  codes, numbers, readings, table heads and the title block's captions. No third typeface. No uppercase eyebrow over a
  heading: the line over the home sentence is "**Ott Benjámin**, villamosmérnök" in sans.
- The OB stamp stays as it is; the "Jelvonal" (a noisy signal enters, a clean one leaves and ends in a node) is the mark.
- Colours live only in the token file (`src/site/fooldal/jel-tokens.css`); `check:site` limits hex colours elsewhere to
  `scripts/color-allowlist.json`. The rebuild replaces the three palettes there with this one.

## 3a. The drawing sheet ("B · Rajzlap", approved 2026-12-14)

The page is a technical drawing. The approved spec and its pictures live outside the repository (the concept page of
2026-12-14); this is what the code keeps:

- **Frame** (from 1100 px): a 1 px page-edge line 12 px inside the window, zone numbers 1–8 above it, letters A–D beside it;
  decoration only (`aria-hidden`, no pointer events), gone on a phone.
- **The drawing** (`rajz.ts`): one oblique projection for every object (sx = ox + x + z·0.5, sy = oy − y − z·0.3): the
  pillar behind, the laptop front-left, the instrument front-right with a test board and a probe cable. Ink outlines
  1.25 px, details 0.7–0.9 px, side faces hatched at 45°, centre lines dash-dot `18 4 2 4`, numbered balloons with leader
  lines (the same numbers as the parts list), the dimension line "A jeltől a böngészőig." under the desk. No glow.
- **Parts list = doors**: a 1.5 px ink rule, a head row (Tétel, Megnevezés), rows of 54 px balloon | title and line | the
  part's tag with its code (W-01, M-02, E-03). The hybrid row is smaller. Each row carries `data-resz`.
- **Cable-marker tag** (`.cimke`): 40 px high (34 small), a pointed end with a punched hole, an optional mono code behind a
  1 px divider, no radius. The clip-path would cut an outline, so the focus ring (1.5 px dashed gold, 5 px offset) is on
  the link around it. Hover moves it 3 px; pressed darkens it.
- **Secondary link**: a 12 px gold leader line, then the text underlined in gold.
- **Offer = specification row**: 330 px | the rest under a 1.5 px ink rule: position code and audience (sans), name,
  price between two hairlines (Martian Mono 26 px), "AAM (áfamentes)", the request tag, the secondary link; the lead and
  the contents table (Poz. | Tartalmazza, the last row "Nem tartalmazza: …" in soft ink) on the right. A section heading is
  a detail mark: the balloon "A" and "Részlet A · Csomagok és árak".
- **Footer = title block**: Készítette, Jelmondat, Lapok (the legal links), Lap n / 5; the motion control is its left cell.
- **Phone**: the drawing about 300 px wide at the right, rows full width with 44 px targets, codes hidden, the motion
  control under the list (the title block's first cell).
- All new wording of the sheet (Tétel / Megnevezés, the codes, the title block's captions, "Lap 1 / 5", "Részlet A") is a
  draft until the owner approves the copy.

## 4. The world and its fallback

- The world is the home page, not a background. Text and doors frame it; they never cover it with old page UI.
- One moving thing at a time: the signal on the cable, or the camera's path. No dust, no mini-games on the main path,
  no scroll-jacking (the scroll is the browser's own).
- Click a door: the camera travels to its object (about 1 s, eased), the other objects fade, the part opens beside it
  (a bottom sheet on a phone). Guided, not free roaming.
- **The 3D look ("professional models in light particles", chosen 2026-12-15).** Three downloaded CC BY models (laptop,
  oscilloscope, charger; credit in the imprint and `public/third-party-notices.txt`) plus the board, built by
  `scripts/modellek/epit.mjs` into `public/vilag/asztal.glb`. Each body is filled with the page paper colour (it hides
  what is behind it), its surface is drawn as additive particles (seeded, so every visit shows the same picture) in the
  part's colour (gold web, cyan engineering, ink custom), plus thin edge lines. Screens are real pictures with our own
  content, never particles. The ground is a shader grid that fades out in the shader (no CSS mask). One signal cable
  runs through the objects; its particles carry the signal.
- Highlight: the chosen object gets brighter and thicker edges, the others fade; the arrival is 700 ms (the particles run
  out of the cable). Reduced motion and the pause control show the finished still state.
- Banned inside the scene: blurred blobs, glow on text or UI, a tinted floor light, particles over screens.
- A door click takes the camera to its object with an exploded view and leader labels (planned, not built yet).
- Originality comes from the real work. The laptop's screen shows a website being built (code and the page); its sample
  texts (an invented bakery) are drafts. The charger is shown at tabletop scale (0.42 m) so the three objects share
  one desk; the real unit is about 1.3 m.
- Quality tiers (full, reduced, fallback) with an automatic step down when frame times stay bad.
- **The fallback is not the old page.** It is the same line drawing as SVG, built from the same geometry, with the same
  words, no motion and no WebGL. It shows for weak GPUs and software renderers, Save-Data and slow networks (below 4g),
  a stalled world download (20 s), screens below 1100 px, no script, screen readers and search engines. Under reduced
  motion the 3D scene stays, as a still (no signal, no fade).

## 5. Banned (each of these was tried here or is a known AI look)

- The old page's UI inside the world: cards in a grid, glass panels with labels, numbered stops, a side rail.
- A perspective neon grid floor; synthwave sunsets; free-floating "tech" particle fields (particles belong on an object's
  surface or on the cable, never as a background).
- A split screen with two static halves (tried and reverted: it turned the world into a backdrop).
- A theme or palette picker; more than one accent per page; coloured body text.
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

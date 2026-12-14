# DESIGN.md

How the site should look and move, and how a coding agent proves that it does. Read it before any visible change.
`README.md` lists the code rules that `npm run check` enforces; this file covers what no check can see.

**Status.** The owner approved this direction on 2026-12-14 ("Műhelyasztal", one brand). The first rebuild step is in
the code: the workbench home page as an inline SVG drawing with its sentence and three doors, the part pages
(/weboldal/, /mernoki/, /egyedi/, /kapcsolat/), one dark brand, the new header; the old pages and the old 3D world are
gone. The 3D scene of section 4 is the next step, with this page as its fallback. `jel-tokens.css` still carries the
three old palettes (only the dark Aranypor tokens and the cyan pair are used); reducing it to one palette is open.

## 1. The idea in one sentence

A night workbench in the 3D world with three objects a stranger recognises at once: a **laptop** (Weboldal, for small
businesses), a **measuring instrument** (Mérnöki megoldások, for technical companies) and a **charging pillar** (Egyedi
rendszer, device and software in one, like Rollin's stations). A cable carries a signal from one to the other: that is
the brand's line, "A jeltől a böngészőig."

## 2. First screen contract

- One sentence of real HTML text is readable at once, before the world loads, on every device.
- Two equal doors by the visitor's situation ("Weboldalt szeretnék", "Műszaki feladatom van"); the hybrid is a smaller
  third door between them. A visitor who reads only the first screen can name which door is theirs.
- The header holds at most: the OB mark, three part links, one highlighted Kapcsolat button, HU | EN. No side rail, no
  theme picker, no motion picker.
- A permanent, small "Mozgás: szünet" control (WCAG 2.2.2) and a way out of any opened part ("Vissza az asztalhoz",
  Esc, the browser's back button).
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
| cyan, hot | `#BDEFF8` | the signal's glow on the engineering side |

Measured contrast on paper / sheet: ink 16.84 / 14.99, gold 11.04 / 9.83, cyan 11.44 / 10.19, soft ink 9.13 / 8.13.

- Gold means the web part, cyan the engineering part, a gold-to-cyan gradient the hybrid. One accent rules a page.
- Body text is always ink or soft ink; gold and cyan only on short labels, lines and marks.
- Buttons and the focus ring are always gold.
- Type: Archivo (headings at `font-stretch: 112%`, weight 700; labels at 68% uppercase) and Martian Mono 500 for
  readings and small labels. No third typeface.
- The OB stamp stays as it is; the "Jelvonal" (a noisy signal enters, a clean one leaves and ends in a node) is the mark.
- Colours live only in the token file (`src/site/fooldal/jel-tokens.css`); `check:site` limits hex colours elsewhere to
  `scripts/color-allowlist.json`. The rebuild replaces the three palettes there with this one.

## 4. The world and its fallback

- The world is the home page, not a background. Text and doors frame it; they never cover it with old page UI.
- One moving thing at a time: the signal on the cable, or the camera's path. No particle clouds, no dust, no
  mini-games on the main path, no scroll-jacking (the scroll is the browser's own).
- Click a door: the camera travels to its object (about 1 s, eased), the other objects fade, the part opens beside it
  (a bottom sheet on a phone). Guided, not free roaming.
- Lines are drawn as ribbons (the engine's `gl.LINES` are 1 px). The desk stands on a dotted cutting mat.
- Originality comes from the real work: the laptop's screen shows a real site we made, the pillar a real station.
- Quality tiers (full, reduced, fallback) with an automatic step down when frame times stay bad.
- **The fallback is not the old page.** It is the same line drawing as SVG, built from the same geometry, with the same
  words, no motion and no WebGL. It shows for reduced motion, weak GPUs and software renderers, Save-Data and slow
  networks, a stalled world download, no script, screen readers and search engines.

## 5. Banned (each of these was tried here or is a known AI look)

- The old page's UI inside the world: cards in a grid, glass panels with labels, numbered stops, a side rail.
- A perspective neon grid floor; synthwave sunsets; generic "tech" particle fields.
- A split screen with two static halves (tried and reverted: it turned the world into a backdrop).
- A theme or palette picker; more than one accent per page; coloured body text.
- Gradient text, glow on body text, emoji as icons, stock illustrations.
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

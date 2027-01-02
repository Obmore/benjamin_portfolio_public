# Ott Benjámin – ev.ottbenjamin.hu

Website of Ott Benjámin e.v. (sole proprietor, Hungary): custom websites and technical software, with fixed-price entry
packages. Hungarian and English: the English pages live under `/en/` (home, works, packages, imprint); the terms, the privacy notice and the demos stay Hungarian and say so on the English pages. Live at <https://ev.ottbenjamin.hu> (GitHub Pages); the apex <https://ottbenjamin.hu> is the separate career site. **A merge to `main` publishes the live site** (see CI).

## Stack

- Vite + TypeScript; static HTML on GitHub Pages (`public/CNAME`).
- React **at build time only**: the pages are rendered to static HTML (`src/site/render.tsx`); the browser gets small
  scripts, never React.
- Playwright end-to-end tests with Axe, oxlint, Node's test runner for the build scripts.
- Node version: `.nvmrc`.

## Develop

```bash
npm ci
npm run dev        # http://localhost:5173/, the dev server renders the pages on request
npm run dev -- --mode en   # the same for the English pages (/en/, /en/works/, …), rendered from the English twins
npm run build      # preview build: open questions stay visible, marked [KÉRDÉS: …]; both languages (see below)
npm run preview
```

## Two languages

The site is Hungarian and English, built in **two passes into one `dist/`**: `vite build` (Hungarian, as always), then `vite build --mode en` (only the English pages, under `/en/`). The English pass reads an **English twin** of every content module that has one: `src/content/en/<x>.ts` stands in for `src/content/<x>.ts` (the plugin is `scripts/lib/nyelv-csere.mjs`; imports made from inside `src/content/en/` are never swapped: `../x` is the Hungarian module, `./x` the twin). A twin is typed `Iker<typeof HU.X>` (`src/content/iker.ts`), so the compiler lists whatever is missing or of another shape, and no Hungarian file changes when English is added. `NYELV` (`src/content/nyelv.ts`) is the language of the build; components ask for a page by id with `utvonal(id)` (`src/site/utvonal.ts`), never by path. A twin must not import Hungarian *values* (types only): a Hungarian string that reaches an English script is found by `check:nyelv`.

The switch is the pair `HU | EN` in the header (`NyelvValto`): plain links, no script, no cookie, no storage, no automatic redirect; on the legal pages the `#fragment` goes with the click. Pages have `hreflang` links (hu, en, x-default) and sitemap alternates; `og-en.png` is the English link preview.

**English goes live page by page**, only after the owner has approved the English text: `ANGOL_ELES` in `src/content/beallitasok.ts`. A preview build has every English page; the live build (`ELES_BUILD=1`) builds, links and lists in the sitemap only the approved ones, and a link to a page that is not approved leads to the Hungarian page, labelled so. Prices stay in forints (`HUF 149,000`, `VAT exempt (AAM)`), no euro.

## Pages

| Address | Source | Entry script |
| --- | --- | --- |
| `/` (the workbench drawing sheet: the sentence, the parts list as the two doors, the drawing) | `index.html`, `src/site/asztal/Asztal.tsx`, `rajz.ts`, `src/content/asztal.ts` | `src/site/asztal/asztal.ts` |
| `/weboldal/`, `/mernoki/`, `/kapcsolat/` (the two parts and the contact page) | their `index.html`, `src/site/asztal/Reszek.tsx`, `src/content/reszek.ts` (offers from `belepok.ts`, `szegmensek/`, `csomagok.ts`) | `src/site/asztal/resz-<id>.ts` |
| `/en/`, `/en/website/`, `/en/engineering/`, `/en/contact/` | the same templates under `en/`, the English twins in `src/content/en/` | the same scripts, built by the English pass |
| `/impresszum/`, `/en/imprint/`, `/aszf/`, `/adatkezeles/`, `/vasarloi-tajekoztato/`, `404.html` | hand-written HTML | `src/site/asztal/jogi.ts` |
| `/cra-elozures/` (Hungarian only, gated in `oldalak.ts`) | `cra-elozures/index.html`, `pages/CraElozures.tsx`, `src/content/cra-elozures.ts` | `src/site/cra-elozures.ts` |
| `/demos/*` | standalone demos under `public/demos/` with invented company names, noindex except the ones in `KERESHETO_DEMOK` (`oldalak.ts`; today the order page `/demos/open-dental/`) | their own |

The page registry is `src/content/oldalak.ts`; the e2e page lists (`e2e/pages.ts`) are derived from it. Removed or renamed
URLs are one list, `src/content/atiranyitasok.ts`: the build writes a static redirect stub for each. An entry may lead to the career site (the apex): an absolute `to` on `KARRIER_HELYE`, written as it is, nothing of the visitor's carried there.

Scripts a page needs on top of its entry are standalone files (`src/site/*-futtat.ts`: the analytics, the anchor re-alignment),
bundled with `?worker&url` and appended only where needed: **no shared chunk and no new head tag** (`check:static`
enforces the script list of every page, `scripts/lib/modul-szkriptek.mjs`).

## Source layout

```
src/
├── content/   every text and decision point, with its source in a comment (pages, packages, works, legal facts, redirects)
├── data/pricing.ts   the only source of prices
├── site/      render entry, page components, client scripts, stylesheets
│   ├── asztal/     the workbench: header and footer (Asztal.tsx), the drawing (rajz.ts), the part pages (Reszek.tsx),
│   │               the shared sheet (muhely.css) and the page sheets (asztal.css, resz.css, jogi.css)
│   ├── fooldal/    jel-tokens.css (the only colour literals) and the language switch
│   └── pages/      the CRA pre-screening page
e2e/           Playwright specs (chromium; the hardening and 3D world specs in their own `vilag` project) and their helpers
scripts/       build checks, their tests (`*.test.mjs`), the font generator and the picture proof
docs/          see "Other" below
```

## Rules the checks enforce

- **Prices have one source**, `src/data/pricing.ts`. Static pages use `{{huf:…}}` and `{{vat}}` placeholders; never type an
  amount into HTML or content (`e2e/customer-site.spec.ts`, `check:megrendeles`).
- **Colours are tokens.** Only `src/site/fooldal/jel-tokens.css` holds colour literals: one palette of 15 tokens in two
  sets, the light `:root` rule and the dark `:root[data-tema="sotet"]` rule (`DESIGN.md` 3; `scripts/tokens-contrast.test.mjs`
  keeps both exact and computes their contrast pairs); every
  other stylesheet uses `var(--…)`. `check:site` also limits hex colours in all other sources to the palette in
  `scripts/color-allowlist.json`.
- **Only real, sourced values** appear in a drawing or a number: each is a demo's own data or computation, with the file
  named at the value.
- **Open questions** are written `kerdes('…')` in `src/content/` and show as `[KÉRDÉS: …]` in a preview build. The
  production build (`ELES_BUILD=1`, set by `deploy.yml`) fails if any built page still contains one
  (`scripts/lib/helyorzo-kapu.mjs`). A decision that the owner made about a value is recorded in the comment above that value; decisions that only remove a feature (see Other) are recorded here.
- **Type and lines come from the scales** in `src/site/rendszer.css` (`DESIGN.md` 3b): a font size is a
  `var(--<style>-meret)` token or `inherit`, a line width (border, outline, stroke, underline) a `var(--vonal-*)` token;
  SVG markup in TS/TSX writes no number either (`check:skala`, `scripts/lib/skala-szabaly.mjs`).
- **Motion** only inside `@media (prefers-reduced-motion: no-preference)`; the reduced form is opacity, colour or line
  drawing of at most 300 ms (`check:motion`, `scripts/lib/motion-rules.mjs`).
- **Page turns** use cross-document View Transitions, CSS only (`src/site/lapcsere.css`). The opt-in
  (`@view-transition`) is injected inline into every built `<head>` by `vite.config.ts` (`src/site/lapcsere-fej.ts`):
  in an external stylesheet it can arrive late and Chromium then logs an `InvalidStateError`.
- **Privacy:** the privacy notice has one source, `adatkezeles/index.html`; its reviewed article is fingerprinted in
  `docs/privacy-content.sha256` and compared with the built page by `check:privacy`. One exception: the data of orders placed on an online marketplace is
  described in `vasarloi-tajekoztato/index.html` (the notice links there; its size limit has no room for it), which the fingerprint does not cover.

## Verification

```bash
npm ci
npx playwright install chromium
npm run check      # lint (oxlint + tsc of the e2e specs), script tests, the scale check, build, and the build checks below
npm run test:e2e   # builds, serves with vite preview, runs Playwright (chromium)
```

| Check | What it guards |
| --- | --- |
| `check:skala` | the type and line scales above (runs before the build) |
| `check:size` | gzip budgets for JS and CSS, raw-size budgets for fonts and preloads, per language (`scripts/check-budgets.mjs hu`, `… en`) |
| `check:hardening` | the first load and estimated slow-network times (warnings only); once a 3D world file exists again: not in the first load, at most one per language, the connection rule in the code (`scripts/check-hardening.mjs`; `docs/hardening-kezi-lista.md`) |
| `check:motion` | the motion rules above |
| `check:megrendeles` | the offer pages (`/weboldal/`, `/mernoki/`, `/kapcsolat/`): each price in its places with its AAM label, the terms' foot, mail links with a subject, no hand-typed amounts, no link to an old offer address |
| `check:nyelv` | the two languages: each page of a pair is built and says its language right (`lang`, canonical, hreflang, og), the switch leads to the other page, the same body in both, the same amounts, no Hungarian word or string in the English pages and scripts, no link to a page that is not built, the live gate (`scripts/check-nyelv.mjs`, rules in `scripts/lib/nyelv-szabaly.mjs`) |
| `check:static` | redirect stubs, the legal pages, each page's script list |
| `check:privacy` | privacy notice source equals the built page |
| `check:site` | sitemap, one contact address, page-turn opt-in, colours, third-party notices |

Picture proof for a visible change (not a check; `DESIGN.md`, section 7): `node scripts/kepes-bizonyitek.mjs [--elotte URL] PATH...`
shoots the paths at 1440 px in world mode and as the fallback and at 390 px with touch and as the fallback, and writes a
contact sheet to `tmp/bizonyitek/index.html` (`--help` lists the options).

`e2e/support/mail-guard.ts` patches every browser context so that no spec can open the operating system's mail client
through a `mailto:` link.

`playwright.compat.config.ts` runs a fixed list of specs (`testMatch`, extended by hand) in Firefox and WebKit, inside the
official Playwright container whose image tag must match `@playwright/test` in `package-lock.json` (a guard step and
`scripts/e2e-matrix.test.mjs` check it). Locally it needs `npx playwright install firefox webkit`.

## CI

- `.github/workflows/verify.yml` (pull requests to `main`, manual): `verify` (`npm run check`), `e2e (chromium 1/2)` and
  `(2/2)`, `e2e (vilag 1/1)`, `compatibility (firefox)`, `compatibility (webkit)`. Details and the reasons for the split are in the file.
- `.github/workflows/deploy.yml` (push to `main`, manual): production build with `ELES_BUILD=1`, deployed to GitHub Pages at ev.ottbenjamin.hu. This is the live site, so a pull request is merged only on the owner's say-so (`CLAUDE.md`).
- Preview: Cloudflare Pages builds every branch of this repository except `main` with `ELES_BUILD=1` (`noindex`) and comments the link on the pull request. Like the live build, it leaves out unapproved pages and fails on an open `[KÉRDÉS: …]`.
- `.github/workflows/claude-review.yml`: an automatic review of non-draft pull requests when they are opened, reopened or marked ready, and of any pull request that gets the `claude-review` label; needs the secret
  `CLAUDE_CODE_OAUTH_TOKEN`.

## Other

- **Fonts:** Archivo (variable) and Martian Mono 500, subsetted WOFF2 in `public/fonts/`, committed. Rebuild only after a
  font package update (needs Python 3 with fonttools and Brotli):
  `python -m pip install -r scripts/requirements-fonts.txt && npm run build:fonts`.
- **Analytics:** cookieless Umami Cloud (EU), configured in `ANALITIKA` in `src/content/beallitasok.ts` (`null` switches it
  off; the privacy notice must then be reverted too). `src/site/meres.ts` loads it only on `ev.ottbenjamin.hu`
  (the canonical host; the apex is the separate career site), and not when the visitor sends Do Not Track or Global Privacy Control. Any probe of the live site
  must set `globalPrivacyControl`, or it counts as a visitor. It reports page views, clicks on `data-esemeny` elements, and on the long pages (`/weboldal/`, `/mernoki/`, `/cra-elozures/`)
  how far the visitor got: one event per `data-szakasz` section, by its name (`weboldal/munkak`). How to read the drop-off from them: `docs/latogatottsag-olvasasa.md` (Hungarian).
  A renamed section starts a new count, and what is measured has to match the privacy notice.
- **One brand, light "Cianotípia" palette** (the owner's pick of 2026-12-16, `DESIGN.md` section 3, plus one dark set "D3" and a theme switch in the title block, picked 2026-12-17): no palette picker on screen; `src/site/jel-fej.ts` puts `data-tema` ("vilagos" or "sotet") on `<html>` before the first paint, from the visitor's stored pick or else the system's setting (the demos keep their own theme handling). The 3D scene takes its blend from the paper's lightness, so the dark set needs no scene change. The legal pages have a light print view.
- **Home page:** a technical drawing sheet ("B · Rajzlap", `DESIGN.md` 3a): the drawing (inline SVG, `rajz.ts`, generated from the 3D model by `scripts/modellek/rajz-epit.mjs` into `rajz-adat.ts`: hidden lines removed, `DESIGN.md` 4b; `scripts/rajz-epit.test.mjs` keeps it in step with the glb) beside one sentence of real text and the parts list (the two doors, each row with `data-resz`); the signal dot along the blue cable moves only under `prefers-reduced-motion: no-preference`, and the title block (the footer) then shows the motion control, a toggle button (`aria-pressed`). From 1100 px a row's hover or focus draws the leader line to its balloon (`src/site/asztal/vezeto.ts`; its API `vezetoReteg(...).rajzol(sor, pont)` takes a balloon's screen point, so the 3D scene can use it). The sheet fits the screen on every screen whose shorter side is at least 600 px (`e2e/reszponziv.spec.ts`). The 3D scene (`src/vilag/index.ts`, three.js, model `public/vilag/asztal.glb` made by `scripts/modellek/epit.mjs`) mounts in `.jelenet3d` over the drawing's box from 1100 px, on a hardware WebGL2 and a 4g-class line, after the page's load and idle time; it is one self-contained file under `dist/vilag/` (`vilag()` in `vite.config.ts`). Anything else keeps the drawing. Automated browsers keep the drawing unless a test sets `window.__vilagProba` (`{ szoftveres: true }` admits SwiftShader); `e2e/vilag-muhely3d.spec.ts` covers the gate, the highlight and the still scene; `e2e/vilag-repules.spec.ts` the camera flight and the quality tiers (`DESIGN.md` 4). The part pages show baked stills of the scene (`scripts/allokep.mjs` -> `public/allo/`), and every page has a still graticule background drawn by CSS alone (`.muhely::before`, `e2e/hatter.spec.ts`, `DESIGN.md` 3e).
- **Link preview and icons:** `public/og.png` and `og-en.png` (1200 x 630) are the home page's own first screen, without the header's links: after a change of the home page's words or drawing serve a build (`npx vite preview --port 4173`) and run `CHROMIUM=<browser binary> node scripts/og-kep.mjs`, look at both pictures and commit them. `public/apple-touch-icon.png`, `public/favicon.ico` (16, 32 and 48 px; the fallback for browsers without SVG favicons, such as Safari up to 18, which requests it by itself, so the head has no tag for it) and `public/favicon.svg` use the palette's navy and orange (since 2026-12-16; the icons are rendered from the SVG at 16, 32, 48 and 180 px). The favicon is edited by hand: the two colours, the OB glyph (the path with `id="ob"`), and the signal line that ends in a node under it.
- **Third-party material and licences:** `docs/THIRD_PARTY.md`, served as `public/third-party-notices.txt`.
- **Owner decisions:** no CV, no phone number, no portrait yet, no capacity statement; Hungarian and English (decided 2026-12-08), English text approved page by page.
- **Docs:** `docs/teendo-2027-01-01-mkik.md` (the registry authority stays NAV: the change to MKIK did not enter into force),
  `docs/hardening-kezi-lista.md` (what a machine cannot check: real phone,
  real GPU, screen reader; written in Hungarian), `docs/latogatottsag-olvasasa.md` (where the visitors leave: how to read it in Umami; Hungarian), `docs/THIRD_PARTY.md`, `docs/privacy-content.sha256`. The planning
  documents of the adventure world, and its early prototypes (`proto/kaland-m0*`, removed after the world went live), are not
  part of this repository; the prototypes stay in the git history.

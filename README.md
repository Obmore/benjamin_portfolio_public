# Ott Benjámin – ottbenjamin.hu

Website of Ott Benjámin e.v. (sole proprietor, Hungary): custom websites and technical software, with fixed-price entry
packages. Hungarian and English: the English pages live under `/en/` (home, works, packages, imprint); the terms, the privacy notice and the demos stay Hungarian and say so on the English pages. Live at <https://ottbenjamin.hu> (GitHub Pages).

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

The switch is the pair `HU | EN` in every bar (`NyelvValto`): plain links, no script, no cookie, no storage, no automatic redirect; the `#fragment` goes with the click. Pages have `hreflang` links (hu, en, x-default) and sitemap alternates; `og-en.png` is the English link preview.

**English goes live page by page**, only after the owner has approved the English text: `ANGOL_ELES` in `src/content/beallitasok.ts`. A preview build has every English page; the live build (`ELES_BUILD=1`) builds, links and lists in the sitemap only the approved ones, and a link to a page that is not approved leads to the Hungarian page, labelled so. Prices stay in forints (`HUF 149,000`, `VAT exempt (AAM)`), no euro.

## Pages

| Address | Source | Entry script |
| --- | --- | --- |
| `/` | `index.html`, `src/site/pages/Fooldal.tsx`, `src/site/fooldal/` | `src/site/main.ts` (and the lazy chunk `fooldal/jel.ts`) |
| `/megrendeles/` ("Csomagok és árak") | `megrendeles/index.html`, `pages/Csomagok.tsx`, `src/content/csomagok.ts` | `src/site/megrendeles.ts` |
| `/munkaim/` ("Munkák és évek", with the Rollin scene) | `munkaim/index.html`, `pages/Munkaim.tsx`, `src/content/munkak.ts`, `tapasztalat.ts` | `src/site/munkaim.ts` |
| `/en/`, `/en/works/`, `/en/packages/` | the same templates under `en/`, the English twins in `src/content/en/` | the same scripts, built by the English pass |
| `/impresszum/`, `/en/imprint/`, `/aszf/`, `/adatkezeles/`, `404.html` | hand-written HTML | `src/site/keret.ts` |
| `/demos/*` | standalone, noindex demos under `public/demos/` with invented company names | their own |

The page registry is `src/content/oldalak.ts`; the e2e page lists (`e2e/pages.ts`) are derived from it. Removed or renamed
URLs are one list, `src/content/atiranyitasok.ts`: the build writes a static redirect stub for each.

Scripts a page needs on top of its entry are standalone files (`src/site/**/*-futtat.ts`, `src/rollin/rollin-futtat.ts`),
bundled with `?worker&url` and appended only where needed: **no shared chunk and no new head tag** (`check:static`
enforces the script list of every page, `scripts/lib/modul-szkriptek.mjs`).

## Source layout

```
src/
├── content/   every text and decision point, with its source in a comment (pages, packages, works, legal facts, redirects)
├── data/pricing.ts   the only source of prices
├── site/      render entry, page components, client scripts, stylesheets
│   ├── fooldal/    the home page: build-time markup, drawings, the lazy behaviour chunk
│   ├── retegek/    the "Rétegek" stacks (first screen, a section, the 404)
│   ├── elemek/     shared components: the record panel (Adatlap), the contact end (Cimmezo)
│   ├── vilag-fooldal/   the home page's side of the 3D world: loader and gate, label layer, markers, accordion column
│   ├── vilag-sav/  the world's control bar
│   ├── pages/      page components
│   └── keret.css   the shared layer: base, grid, header with the "Téma" key, footer
├── vilag/     the 3D world engine (raw WebGL2), built as one lazy file of its own, `vilag/vilag-<hash>.js`
└── rollin/    the Zdog dock scene on /munkaim/
e2e/           Playwright specs (chromium; the world specs in their own `vilag` project) and their helpers
scripts/       build checks, their tests (`*.test.mjs`) and the generators (fonts, samples, link preview)
docs/          see "Other" below
```

## Rules the checks enforce

- **Prices have one source**, `src/data/pricing.ts`. Static pages use `{{huf:…}}` and `{{vat}}` placeholders; never type an
  amount into HTML or content (`e2e/customer-site.spec.ts`, `check:megrendeles`).
- **Colours are tokens.** Only `src/site/fooldal/jel-tokens.css` (the three palettes, each light and dark) holds colour literals; every
  other stylesheet uses `var(--…)`. `check:site` also limits hex colours in all other sources to the palette in
  `scripts/color-allowlist.json`.
- **Only real, sourced values** appear in a drawing or a number: each is a demo's own data or computation, with the file
  named at the value (`src/content/retegek.ts`, `sorozatok.ts`, `scripts/retegek-adatok.test.mjs`). The adventure world's samples
  (`src/content/mintak.ts`: the demo's 480-minute CNC-1 run and the client picture's block means) are generated by
  `scripts/mintak-epit.mjs` and recomputed by `scripts/mintak.test.mjs` and `e2e/mintak.spec.ts`.
- **Open questions** are written `kerdes('…')` in `src/content/` and show as `[KÉRDÉS: …]` in a preview build. The
  production build (`ELES_BUILD=1`, set by `deploy.yml`) fails if any built page still contains one
  (`scripts/lib/helyorzo-kapu.mjs`). A decision that the owner made about a value is recorded in the comment above that value; decisions that only remove a feature (see Other) are recorded here.
- **Motion** only inside `@media (prefers-reduced-motion: no-preference)`; the reduced form is opacity, colour or line
  drawing of at most 300 ms (`check:motion`, `scripts/lib/motion-rules.mjs`).
- **Page turns** use cross-document View Transitions, CSS only (`src/site/lapcsere.css`). The opt-in
  (`@view-transition`) is injected inline into every built `<head>` by `vite.config.ts` (`src/site/lapcsere-fej.ts`):
  in an external stylesheet it can arrive late and Chromium then logs an `InvalidStateError`.
- **Privacy:** the privacy notice has one source, `adatkezeles/index.html`; its reviewed article is fingerprinted in
  `docs/privacy-content.sha256` and compared with the built page by `check:privacy`.

## Verification

```bash
npm ci
npx playwright install chromium
npm run check      # lint (oxlint + tsc of the e2e specs), script tests, build, and the seven build checks below
npm run test:e2e   # builds, serves with vite preview, runs Playwright (chromium)
```

| Check | What it guards |
| --- | --- |
| `check:size` | gzip budgets for JS and CSS, raw-size budgets for fonts and preloads, per language (`scripts/check-budgets.mjs hu`, `… en`) |
| `check:hardening` | the first load, the world's download and estimated slow-network times (warnings only), and the facts that must hold: the world is not in the first load, one world file per language, the connection rule is in the code (`scripts/check-hardening.mjs`; `docs/hardening-kezi-lista.md`) |
| `check:motion` | the motion rules above |
| `check:megrendeles` | the order page: money formatting, no hand-typed amounts, shared-layer markup |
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
  `(2/2)`, `compatibility (firefox)`, `compatibility (webkit)`. Details and the reasons for the split are in the file.
- `.github/workflows/deploy.yml` (push to `main`, manual): production build with `ELES_BUILD=1`, deployed to GitHub Pages.
- `.github/workflows/claude-review.yml`: an automatic review of non-draft pull requests when they are opened, reopened or marked ready, and of any pull request that gets the `claude-review` label; needs the secret
  `CLAUDE_CODE_OAUTH_TOKEN`.

## Other

- **Fonts:** Archivo (variable) and Martian Mono 500, subsetted WOFF2 in `public/fonts/`, committed. Rebuild only after a
  font package update (needs Python 3 with fonttools and Brotli):
  `python -m pip install -r scripts/requirements-fonts.txt && npm run build:fonts`.
- **Analytics:** cookieless Umami Cloud (EU), configured in `ANALITIKA` in `src/content/beallitasok.ts` (`null` switches it
  off; the privacy notice must then be reverted too). `src/site/meres.ts` loads it only on `ottbenjamin.hu` and
  `www.ottbenjamin.hu`, and not when the visitor sends Do Not Track or Global Privacy Control. Any probe of the live site
  must set `globalPrivacyControl`, or it counts as a visitor.
- **Theme:** three palettes (Aranypor, the default; Cianotípia; Smaragd), each light and dark. The "Téma" key opens a menu with the palette and light / dark / system; until a choice is made the page follows the system theme in the default palette. The choices are remembered in `localStorage` (`jel-paletta`, `jel-tema`; "Rendszer" removes the stored theme). The head snippet (`src/site/jel-fej.ts`) puts `data-paletta` and `data-tema` on `<html>` before the first paint; the colours are only in `src/site/fooldal/jel-tokens.css` (Aranypor is its base rule, the other palettes are the same tokens under `html[data-paletta]`).
- **Home page modes:** the same six sections everywhere. Where the visitor's device can run it (motion allowed, a fine hovering pointer, WebGL2 and a real GPU) the opening and the stops are the 3D world (`src/vilag/`, `src/site/vilag-fooldal/`, panel layout in `src/site/fooldal/vilag-elrendezes.css`); everywhere else (phones, tablets, reduced motion, "Sima nézet", Save-Data, a refused or stalled world, no script) the opening shows its poster (`docs/poszter.md`) and the stops are ordinary sections of the page (`src/site/fooldal/megallok.css`, the plain part). The stops' markup is one set (`VilagMegallok.tsx`); parts that only make sense beside the world's picture are `data-vilag-csak`.
- **Link preview and icons:** `public/og.png` (1200 x 630), `public/apple-touch-icon.png`, `public/favicon.ico` (16, 32 and 48 px; the fallback for browsers without SVG favicons, such as Safari up to 18, which requests it by itself, so the head has no tag for it) and `public/favicon.svg` use the default palette's night tokens. After a change of the opening's words or of the default palette run `npm run build && CHROMIUM=<browser binary> node scripts/og-kep.mjs` (it reads the words and the poster picture from `dist/index.html`) and commit the pictures and the .ico (the script renders the .ico from `public/favicon.svg`). The favicon is edited by hand: the two colours, the OB glyph (the path with `id="ob"`, which the OG picture's stamp reads), and the signal line that ends in a node under it.
- **Third-party material and licences:** `docs/THIRD_PARTY.md`, served as `public/third-party-notices.txt`.
- **Owner decisions:** no CV, no phone number, no portrait yet, no capacity statement; Hungarian and English (decided 2026-12-08), English text approved page by page.
- **Docs:** `docs/teendo-2027-01-01-mkik.md` (the registry authority changes from NAV to MKIK on 2027-01-01),
  `docs/poszter.md` (the poster mode's contract), `docs/hardening-kezi-lista.md` (what a machine cannot check: real phone,
  real GPU, screen reader; written in Hungarian), `docs/THIRD_PARTY.md`, `docs/privacy-content.sha256`. The planning
  documents of the adventure world, and its early prototypes (`proto/kaland-m0*`, removed after the world went live), are not
  part of this repository; the prototypes stay in the git history.

# CLAUDE.md

Website of Ott Benjámin e.v. (ottbenjamin.hu). Read README.md first: its "Rules the checks enforce" section lists the code rules, and `npm run check` enforces them. Do not work around a check.
Before any visible change read `DESIGN.md` (look, motion, banned patterns, picture proof with `node scripts/kepes-bizonyitek.mjs`). `AGENTS.md` points other agents (Cursor) to the same files.

## Commands
- Install: `npm ci` (Node version in `.nvmrc`).
- Full gate, the same as the `verify` job: `npm run check`.
- One e2e file: `npx playwright test e2e/<name>.spec.ts --project=chromium`. The 3D world specs run under `--project=vilag`. CI runs them in five groups of files (`scripts/e2e-world-groups.mjs`); a new `vilag-*` or `hardening-*` spec has to be added to a group there, or `npm run check` fails.
- Cross-browser specs: `npx playwright test -c playwright.compat.config.ts --project=webkit` (or `firefox`). Run them only before merge.
- Cloud sessions: Chromium is at `/opt/pw-browsers/chromium`; pass it as `executablePath` and do not edit the Playwright config files.

## Two languages
- The site is Hungarian and English (`/en/…`), built in two passes: `vite build`, then `vite build --mode en`. English content is a twin file, `src/content/en/<x>.ts` for `src/content/<x>.ts`, typed `Iker<typeof HU.X>`; the Hungarian files do not change for English. Link to a page by id with `utvonal(id)`, never by path. README, "Two languages", has the rest. English dev server: `npm run dev -- --mode en`.
- English text goes live only when the owner has approved that page: `ANGOL_ELES` in `src/content/beallitasok.ts` (default `false`; the live build skips the page). Never flip it yourself and never invent English wording as final: draft it for the owner's approval. Prices stay in forints.
- `npm run check:nyelv` must pass (no Hungarian word in English pages or scripts, same amounts in both, no dead link). An English twin must not import Hungarian values, only types.
- A spec that needs "the world file" asks `vilagFajl()` (`e2e/vilag-fajl.ts`): each pass writes its own copy under `dist/vilag/`.

## Traps
- `compat (webkit)` can fail on `e2e/mozgas.spec.ts` with no related change. Re-run it once before looking for a cause.
- A production build (`ELES_BUILD=1`) fails on any remaining `[KÉRDÉS: …]`. Never invent an owner decision (phone, photo, capacity, partner links, copy): ask.
- When you test the live site, set `globalPrivacyControl`, otherwise analytics counts you as a visitor.
- This repository is public. Never add personal data (phone, CV, Gmail), client data, internal plans or grant research.

# CLAUDE.md

Website of Ott Benjámin e.v. (ev.ottbenjamin.hu; the apex ottbenjamin.hu is a separate career site). Read README.md first: its "Rules the checks enforce" section lists the code rules, and `npm run check` enforces them. Do not work around a check.
Before any visible change read `DESIGN.md` (look, motion, banned patterns, picture proof with `node scripts/kepes-bizonyitek.mjs`). `AGENTS.md` points other agents (Cursor) to the same files.

## Commands
- Install: `npm ci` (Node version in `.nvmrc`).
- Full gate, the same as the `verify` job: `npm run check`.
- One e2e file: `npx playwright test e2e/<name>.spec.ts --project=chromium`. The hardening specs (and the 3D world specs, when they come back) run under `--project=vilag`. CI runs them in groups of files (`scripts/e2e-world-groups.mjs`, one group today); a new `vilag-*` or `hardening-*` spec has to be added to a group there, or `npm run check` fails.
- Cross-browser specs: `npx playwright test -c playwright.compat.config.ts --project=webkit` (or `firefox`). Run them only before merge.
- Cloud sessions: Chromium is at `/opt/pw-browsers/chromium`; pass it as `executablePath` and do not edit the Playwright config files.

## Merging is going live
- `deploy.yml` publishes every push to `main` to the live site (ev.ottbenjamin.hu). Merge a pull request only when the owner says so for that pull request: a green check or a review is not enough. This covers dependency updates too. Never push to `main`.
- Show a change on its pull request's preview (Cloudflare Pages, the link is in a PR comment), not on the live site.

## Two languages
- The site is Hungarian and English (`/en/…`), built in two passes: `vite build`, then `vite build --mode en`. English content is a twin file, `src/content/en/<x>.ts` for `src/content/<x>.ts`, typed `Iker<typeof HU.X>`; the Hungarian files do not change for English. Link to a page by id with `utvonal(id)`, never by path. README, "Two languages", has the rest. English dev server: `npm run dev -- --mode en`.
- English text goes live only when the owner has approved that page: `ANGOL_ELES` in `src/content/beallitasok.ts` (default `false`; the live build skips the page). Never flip it yourself and never invent English wording as final: draft it for the owner's approval. Prices stay in forints.
- `npm run check:nyelv` must pass (no Hungarian word in English pages or scripts, same amounts in both, no dead link). An English twin must not import Hungarian values, only types.

## Traps
- `compat (webkit)` can fail on `e2e/mozgas.spec.ts` with no related change. Re-run it once before looking for a cause.
- A production build (`ELES_BUILD=1`) fails on any remaining `[KÉRDÉS: …]`. Never invent an owner decision (phone, photo, capacity, partner links, copy): ask.
- When you test the live site, set `globalPrivacyControl`, otherwise analytics counts you as a visitor.
- This repository is public. Never add personal data (phone, CV, Gmail), client data, internal plans or grant research.

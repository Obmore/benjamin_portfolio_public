# CLAUDE.md

Website of Ott Benjámin e.v. (ottbenjamin.hu). Read README.md first: its "Rules the checks enforce" section lists the code rules, and `npm run check` enforces them. Do not work around a check.

## Commands
- Install: `npm ci` (Node version in `.nvmrc`).
- Full gate, the same as the `verify` job: `npm run check`.
- One e2e file: `npx playwright test e2e/<name>.spec.ts --project=chromium`. The 3D world specs run under `--project=vilag`. CI runs them in five groups of files (`scripts/e2e-world-groups.mjs`); a new `vilag-*` or `hardening-*` spec has to be added to a group there, or `npm run check` fails.
- Cross-browser specs: `npx playwright test -c playwright.compat.config.ts --project=webkit` (or `firefox`). Run them only before merge.
- Cloud sessions: Chromium is at `/opt/pw-browsers/chromium`; pass it as `executablePath` and do not edit the Playwright config files.

## Traps
- `compat (webkit)` can fail on `e2e/mozgas.spec.ts` with no related change. Re-run it once before looking for a cause.
- A production build (`ELES_BUILD=1`) fails on any remaining `[KÉRDÉS: …]`. Never invent an owner decision (phone, photo, capacity, partner links, copy): ask.
- When you test the live site, set `globalPrivacyControl`, otherwise analytics counts you as a visitor.
- This repository is public. Never add personal data (phone, CV, Gmail), client data, internal plans or grant research.

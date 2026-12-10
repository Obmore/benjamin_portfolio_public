// How the world specs (the `vilag` Playwright project: e2e/vilag-*.spec.ts and e2e/hardening-*.spec.ts) are divided over the jobs
// `e2e (vilag i/N)` of .github/workflows/verify.yml. The job runs
//
//   npm run test:e2e -- --workers=2 --project=vilag $(node scripts/e2e-world-groups.mjs ${{ matrix.group }})
//
// and this script prints the Playwright file filters of that group. Why files by hand and not `--shard=i/N`: --shard cuts the test list into
// slices of equal TEST COUNT, and the world tests run from 0.2 s to 8 min, so one slice always holds the long ones (see the note at the job
// in verify.yml for the runs). Here the groups are made by measured time instead.
//
// How the groups were made (2026-12-07, per-file test time summed from the job logs of three public runs: 74, 85 and 69 min in all):
//   - each group holds about 12-17 min of test time, which two workers run in about half that;
//   - the heavy tests are kept apart: two long world tests running side by side slow each other (the chapter games took 10.1 and 13.3 min
//     of test time in a shard with the marker specs and 5.8 min in one with quick specs only), so the Bizalom marker spec, the Bizonyíték
//     marker spec and the chapter games are in three different groups, each with medium or quick specs beside it; the Bemutatók and Eset
//     specs (one long test each) share a group with Panelek;
//   - the chapter games (vilag-jatek) are one serial group that no split shortens, so that group gets only quick companions, and none of the
//     files that sort before it (Playwright starts files in name order: with the quick a11y, halozat, atmenet, hatter and hud specs ahead of it
//     the serial group started 2 min late, and that group's job took 11.9 min against about 9 for the serial group alone).
// First run of the groups (before the five quick files moved from group 2 to 5; test time / job time, min): 1: 12.7 / 7.3, 2: 17.8 / 11.9,
// 3: 10.9 / 6.2, 4: 17.2 / 9.5, 5: 7.4 / 4.6. Re-measure from the `e2e (vilag i/N)` job logs when a job nears 15 min, and move whole files.
//
// A new world spec has to be listed here: scripts/e2e-matrix.test.mjs (part of `npm run check`) fails for a world spec that is in no
// group, naming it. Until it is listed (and only then) it runs in the LAST group, so a test is never silently skipped.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const WORLD_GROUPS = {
  1: ['e2e/vilag-fooldal.spec.ts', 'e2e/vilag-jelolok-erkezes.spec.ts'],
  2: [
    'e2e/vilag-jatek.spec.ts',
    'e2e/vilag-jelfutas.spec.ts',
    'e2e/vilag-poszter.spec.ts',
    'e2e/vilag-toltes-fokusz.spec.ts',
    'e2e/vilag-telefon.spec.ts',
    // two 11-minute tests on the CI runner (a per-frame log of a whole wheel route at two sizes): in group 5 they took it past its 25-minute limit
    'e2e/vilag-jelolok-nyugalom.spec.ts',
  ],
  3: ['e2e/vilag-jelolok-bizalom.spec.ts', 'e2e/vilag-atfedes.spec.ts', 'e2e/vilag-sav.spec.ts', 'e2e/vilag-kapcsolat.spec.ts', 'e2e/vilag-apro.spec.ts', 'e2e/vilag-mikro.spec.ts', 'e2e/vilag-nyelv.spec.ts'],
  4: ['e2e/vilag-jelolok.spec.ts', 'e2e/vilag.spec.ts', 'e2e/vilag-folyam.spec.ts', 'e2e/vilag-aloldal.spec.ts'],
  5: [
    'e2e/vilag-bemutatok.spec.ts',
    'e2e/vilag-eset.spec.ts',
    'e2e/vilag-panelek.spec.ts',
    'e2e/hardening-a11y.spec.ts',
    'e2e/hardening-halozat.spec.ts',
    'e2e/vilag-atmenet.spec.ts',
    'e2e/vilag-hatter.spec.ts',
    'e2e/vilag-hud.spec.ts',
    'e2e/vilag-uveg.spec.ts',
  ],
}

// The world spec files of e2e/, as `e2e/<name>` (the same rule as WORLD_SPECS in playwright.config.ts; scripts/e2e-matrix.test.mjs keeps the two equal).
export function worldSpecFiles(e2eDir) {
  return fs
    .readdirSync(e2eDir, { recursive: true })
    .map((entry) => String(entry).replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.spec.ts') && /^(?:vilag|hardening-)/.test(name))
    .map((name) => `e2e/${name}`)
    .sort()
}

// A Playwright file filter is a case-insensitive regular expression tested against the file path: escape the dots and anchor the end, so that
// `e2e/vilag.spec.ts` can never also pick `e2e/vilag-hud.spec.ts` or a longer name.
export const fileFilter = (file) => `${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`

// The filters of one group: its own files, and for the last group also every world spec that no group lists.
export function groupFilters(group, groups, specs) {
  const ids = Object.keys(groups).map(Number)
  if (!ids.includes(Number(group))) throw new Error(`unknown world group "${group}"; the groups are ${ids.join(', ')}`)
  const listed = new Set(Object.values(groups).flat())
  const own = groups[group]
  const unlisted = Number(group) === Math.max(...ids) ? specs.filter((file) => !listed.has(file)) : []
  return [...own, ...unlisted].map(fileFilter)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const e2eDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e')
    console.log(groupFilters(process.argv[2], WORLD_GROUPS, worldSpecFiles(e2eDir)).join(' '))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}

# JS bundle budget

Measured on `main` at `d35cc42`, from one `npm run build` (`vite build`, then `vite build --mode en`). Sizes are gzip level 9, the same function as `scripts/check-budgets.mjs` (`zlib.gzipSync` level 9). The 160 KB row is **Main all JS**: every `.js` file that one language's built HTML names, followed through quoted `.js` paths inside those files (static imports, dynamic `import()`, and the URL strings of appended scripts). Each file counts once. Files under `dist/vilag/` are excluded and measured on the world row.

A file that is only fetched later still counts, as long as some page of that language names it. Splitting a chunk, or waiting for a click, leaves the 160 KB total where it is. The total moves when a file is no longer named, or when two pages name one file instead of two.

The check warns and does not fail (owner, 2026-11-30). This note does not change product code. The cuts below are for Benjámin to accept or leave.

## Totals

| Row | Hungarian | English | Budget |
| --- | ---: | ---: | ---: |
| Main entry JS | 3.41 KB (3,489 B) | 3.41 KB (3,487 B) | 75.10 KB |
| Main all JS | **164.67 KB (168,618 B)** | **82.36 KB (84,337 B)** | 160.00 KB (163,840 B) |
| Packages page JS (`/megrendeles/`, `/en/packages/`) | 15.76 KB (16,142 B) | 15.72 KB (16,093 B) | 15.00 KB |
| World JS `vilag/vilag-*.js` (outside all JS) | 69.40 KB (71,061 B) | 69.91 KB (71,589 B) | 250.00 KB |

Hungarian Main all JS is **4.67 KB (4,778 B)** over the warning line. English is 77.64 KB under it. The same run also warns on CSS (Hungarian main CSS 16.43 KB vs 12.50 KB, other CSS 67.46 KB vs 24.00 KB). CSS is recorded at the end and is not part of the cuts below.

## What the 164.67 KB is

Hungarian pages name 25 files. They fall into two groups that add up to the byte:

| Group | Gzip | Files |
| --- | ---: | ---: |
| Site scripts under `assets/` | 82.13 KB (84,101 B) | 17 |
| The five demos under `demos/` | 82.54 KB (84,517 B) | 8 |
| **Main all JS** | **164.67 KB (168,618 B)** | **25** |

English is the site group plus 236 bytes of translated strings (84,337 − 84,101). The English pass builds no demo pages, so no demo script enters its sum. The warning exists on the Hungarian row because `scripts/lib/nyelv-nezet.mjs` walks every Hungarian HTML file, and the demos are Hungarian HTML. The comment in `scripts/check-budgets.mjs` describes this row as the files under `assets/` of a Hungarian-only build. The demos live outside `assets/` and are still included.

The home page does not download the union. Its entry names both the plain path and the world path, and the hardening check adds those names into one "home page scripts" figure of 63.89 KB (65,419 B). One visit names one path:

| Visit | Page JS it names | Gzip |
| --- | --- | ---: |
| Plain home (reduced motion, weak touch, Save-Data, 2G, "Sima nézet", no world) | entry, `jel`, `tema-tar`, contact copy, analytics, Rétegek, micro-motion | 36.32 KB (37,192 B) |
| World home, before the engine | entry, world controller, contact copy, games, analytics, micro-motion | 35.99 KB (36,854 B) |
| World home, engine included | the row above plus `vilag/vilag-*.js` | 105.39 KB (107,915 B) |

The engine is the world row, already outside the 160 KB total. The first screen's text is in the HTML (home HTML gzip 86.18 KB). The entry in the head is 3.41 KB.

## Site scripts (Hungarian)

| File | Gzip | What it is | When a visit loads it |
| --- | ---: | --- | --- |
| `vilag-fooldal-futtat-Bu7kvyjo.js` | 26.66 KB (27,299 B) | Home world controller, its layers, and five stylesheets inlined into the file | Appended only when the world gate passes |
| `jel-BeUDv8Gl.js` | 22.00 KB (22,530 B) | Plain home behaviour: clock, opening, sections, drawings | Dynamic import on the plain path. The page's text and drawings are already in the HTML |
| `rollin-futtat-DWtrQ7yn.js` | 10.44 KB (10,693 B) | Zdog dock scene on `/munkaim/` | Appended when that block is within 600 px. The still picture stays if the script never arrives |
| `retegek-futtat-CIphPX_D.js` | 4.51 KB (4,622 B) | Rétegek stacks. The sheet is a separate CSS file (`?url`), already the lazy-sheet pattern | Appended only on a page that has a stack |
| `fooldal-CnV7XLnh.js` | 3.41 KB (3,489 B) | Home entry: old-anchor redirects, the gate, and the loaders for the rows below | The one module script in the home `<head>` |
| `vilag-aloldal-futtat-CZYfg72A.js` | 3.03 KB (3,104 B) | Subpage world controller (`/megrendeles/`, `/munkaim/`) | Appended only when that page's head chose the world layout |
| `masolo-futtat-DPk44-HI.js` | 2.60 KB (2,666 B) | Contact end: copy the address | Appended where `[data-cimmezo]` is present |
| `keret-B-Ymd9PT.js` | 1.76 KB (1,802 B) | Theme key for pages that append `keret.ts`. Most of this file is a second copy of `tema-tar.ts`, because a shared module would become a chunk with a script tag on every page that uses it | With the page entry |
| `mikro-futtat-BbgHrgv5.js` | 1.63 KB (1,665 B) | Price drums and the small scripted motions | Appended where those marks exist |
| `tema-tar-DhAfPzGY.js` | 1.38 KB (1,413 B) | Theme menu shared by the legal pages, and preloaded with `jel` | Legal pages list it in the head. The plain home loads it with `jel` |
| `horgony-futtat-DPPJ3jXb.js` | 1.04 KB (1,065 B) | Re-aligns a hashed heading after the web font swaps | Named by `keret.ts`; fetched only when the URL has a hash. The packages row still counts it |
| `jatekok-BeH6bfyg.js` | 0.91 KB (928 B) | World-chapter games, page side | World home only |
| `meres-futtat-Cpcm0xUs.js` | 0.79 KB (807 B) | Cookieless analytics. The script itself checks the host and Do Not Track / Global Privacy Control | Appended on a non-local host, or where a measured control exists |
| `munkaim-ClbKFtv9.js` | 0.75 KB (767 B) | `/munkaim/` entry | That page's head |
| `jogi-COk6GwB6.js` | 0.58 KB (594 B) | Legal pages and 404 | Those heads, beside `tema-tar` |
| `csomagok-EGK6CEOL.js` | 0.40 KB (411 B) | `/megrendeles/` entry | That page's head |
| `craElozures-BOyDpowy.js` | 0.24 KB (246 B) | `/cra-elozures/` entry | That page's head |

English copies of the same roles are the whole 82.36 KB. The files that differ are the ones with English strings: `jel` prints as 22.34 KB, the world controller as 26.97 KB, Rollin as 10.34 KB. The rest match to the check's hundredth of a kilobyte, or are a shared hash (`horgony`, `jatekok`, `masolo`, `mikro`, `retegek`).

### Inside the three large site files

Shares below are the module's pre-minify rendered length divided by the chunk's, multiplied by that chunk's gzip level 9. They describe the file. They are not a second gzip of each module. The analysis build's controller was 94,983 bytes against the shipped 95,367, and its `jel` chunk was 59,346 bytes against the shipped 59,700.

**World controller, 26.66 KB.** Inlined CSS (`vilag-fooldal.css`, `sav.css`, `uveg.css`, `mikro-vilag.css`, `tema-menu.css`) is about **6.69 KB**. The marker layer is about 4.04 KB, the controller module 3.10 KB, the label layer 2.41 KB, the route 1.77 KB, the home copy in `content/fooldal.ts` 1.62 KB, the bar 1.07 KB, an inlined copy of `tema-tar.ts` 1.07 KB. `src/vilag/cimkek.ts` and `src/vilag/idovonal.ts` contribute about 1.02 KB and 0.71 KB; the world build imports both, so a world visit downloads that slice twice. Smaller modules make up the remaining about 2.3 KB.

**`jel`, 22.00 KB.** `core.ts` about 5.85 KB, `nyito.ts` 4.67 KB, `page.ts` 4.07 KB, `parts.ts` 2.09 KB, `jelalak.ts` 1.22 KB, `art.ts` 0.86 KB. Content modules (`fooldal.ts`, `sorozatok.ts`, `munkak.ts`, `alapadatok.ts`) are about 2.58 KB together. The theme menu glue is about 0.47 KB.

**Rollin, 10.44 KB.** Zdog's own modules are about **7.68 KB**. The scene, mount, and the small content module are about 2.74 KB.

## Demo scripts (Hungarian only)

These eight files are the other half of the row. Each demo is `noindex` and loads its own scripts from its own folder. A visit to `/` does not request them.

| File | Gzip | Role |
| --- | ---: | --- |
| `lapszabaszat/jszip.min.js` | 27.78 KB (28,444 B) | JSZip 3.10.1, used once: `makeWorkbook` in `app.js` deflates a handful of XML parts into an `.xlsx` |
| `kezikonyv/app.js` | 14.40 KB (14,742 B) | Digital manual demo |
| `tudaslap/app.js` | 9.93 KB (10,169 B) | Knowledge-sheet demo |
| `kezikonyv/qrcode-generator.min.js` | 7.37 KB (7,542 B) | qrcode-generator 2.0.4. Byte-identical to the Tudáslap copy (21,216 bytes, same SHA-256) |
| `tudaslap/qrcode-generator.min.js` | 7.37 KB (7,542 B) | The same file again |
| `adatgyujto/app.js` | 6.49 KB (6,648 B) | Machine-data demo |
| `lapszabaszat/app.js` | 5.48 KB (5,612 B) | Cutting-list demo, apart from JSZip |
| `termekoldal-ellenorzo/app.js` | 3.73 KB (3,818 B) | Product-page checker |

Both QR demos already show the address as text when `window.qrcode` is missing. `scripts/jel-geometria.test.mjs` reads the kézikönyv copy by path to pin the home page's QR geometry.

## Packages page, 15.76 KB

`/megrendeles/` is a separate row, 782 bytes over 15.00 KB. `/en/packages/` is 16,093 bytes, 733 bytes over. The Hungarian files, each once:

| File | Gzip |
| --- | ---: |
| `retegek-futtat` | 4.51 KB (4,622 B) |
| `vilag-aloldal-futtat` | 3.03 KB (3,104 B) |
| `masolo-futtat` | 2.60 KB (2,666 B) |
| `keret` | 1.76 KB (1,802 B) |
| `mikro-futtat` | 1.63 KB (1,665 B) |
| `horgony-futtat` | 1.04 KB (1,065 B) |
| `meres-futtat` | 0.79 KB (807 B) |
| `csomagok` entry | 0.40 KB (411 B) |

`horgony` is fetched only for a hashed URL, and the row counts it because `keret.ts` names the file. Analytics is the smallest whole behaviour on the list (807 bytes). Removing it would clear the 782 bytes and would stop measurement on that page. Nothing smaller is a whole file.

## Recommendations

Ranked by how many KB they take off today's Hungarian Main all JS. Any one of the three clears the 4.67 KB warning. They stack only until the demos leave the sum: after the first, the other two still shrink the demo pages and no longer move the 160 KB row.

Each one keeps the plain page, the no-JS first screen with its real text, reduced motion, and silence. None adds a `<head>` tag type. None creates a shared chunk (`preload-helper` or `rolldown-runtime` as its own file, or a module chunk with a script tag on more than one page entry). The pages' module-script lists stay as `scripts/lib/modul-szkriptek.mjs` has them. Demos are outside that list; they already use classic `script` tags.

1. **Count the five demos outside Main all JS. About 82.54 KB (84,517 B) off the row, nothing off the wire.** The row would be the 17 `assets/` files, 82.13 KB, which is what the check's comment describes. English is already that shape. The demos stay on the site. This is a decision about the warning, not a download.

2. **Replace JSZip with a small writer in the cutting-list demo. About 26 KB.** The library is 27.78 KB (28,444 B) and is named by a `script` tag, so it counts in full even if the download waited for the button. A store-method writer that still builds the same `.xlsx` (method 0, which Excel opens) gzip-isolates around 0.5 KB in a tight sketch; allow up to about 2 KB with glue. Net about **26 KB** off the row and off the cutting-list page. The existing `app.js` tag stays; the JSZip tag goes away, so no new tag type appears. The demo should be opened in Excel once before this ships. Dropping the download entirely would save the full 27.78 KB and would remove the thing the demo's description offers.

3. **Keep one qrcode-generator file. 7.37 KB (7,542 B).** Point the Tudáslap page at the kézikönyv copy and delete the duplicate minified file. Leave `public/demos/kezikonyv/qrcode-generator.min.js` where the geometry test reads it, and leave each demo's license file where its footer links. Both pages keep a `script defer` tag, the same type they have now. The two files are byte-identical, so the QR does not change. After this alone the Hungarian total is 161,076 bytes (157.30 KB), 2.70 KB under the line.

## Accounted, and left in place

The 10 Dec 2026 plan (*Terv: letisztultabb, nyugodtabb ottbenjamin.hu*) gives no JS size and names no chunk to cut. It keeps every animation and asks to quiet them, and it keeps real text on the first screen before the motion. Those are the chunks below. Quieting an animation does not shrink the file. The plan's figures and these measurements do not disagree, because the plan has no bundle figure to compare.

| Piece | Gzip | Why it stays |
| --- | ---: | --- |
| `jel` | 22.00 KB | Already a separate chunk, and only on the plain path. The HTML is the page without it. Removing it takes out the line and the instruments. The plan keeps that animation. |
| World controller | 26.66 KB | Already appended only after the gate. Folding it into `vilag/vilag-*.js` would move 26.66 KB onto the world row (69.40 KB of a 250 KB budget) and would save about 1.7 KB of wire, the slice of `cimkek.ts` and `idovonal.ts` that both files carry. The controller would then wait for the larger file, so the fallback timing changes. A world visitor still downloads it. |
| Inlined controller CSS | about 6.69 KB of the 26.66 | Moving those five sheets to `?url`, the way Rétegek already loads its sheet, would take about 6.7 KB off Main all JS and add those sheets to Other CSS, which is already over (67.46 KB vs 24 KB). The visit still downloads them with the controller, as a second request. |
| Rollin | 10.44 KB, about 7.68 KB of it Zdog | Already requested near the block. The still remains if it is absent. The plan keeps the scene. |
| World engine | 69.40 KB | Already one file, no `<head>` tag, outside Main all JS, under its own 250 KB budget. |

A new `import()` across page entries is the path that creates the forbidden helper chunks. The home entry already inlines `__vite__mapDeps` for `jel` and `tema-tar`; that helper is inside the 3.41 KB entry, not a file of its own.

## CSS, same run, not proposed here

| Row | Hungarian | English | Budget |
| --- | ---: | ---: | ---: |
| Main CSS (home sheet) | 16.43 KB (16,821 B) | 16.43 KB (16,821 B) | 12.50 KB |
| Other CSS | 67.46 KB (69,075 B) | 37.71 KB (38,616 B) | 24.00 KB |

Of the Hungarian other-CSS total, the five demo stylesheets are 20.20 KB (20,685 B). The English row has no demo sheets and is still over 24 KB. The packages page stylesheet is 12.13 KB (12,416 B) against a 7.50 KB page-sheet budget and a 10 KB packages-CSS budget, on both languages.

## Open points

1. Should Main all JS keep counting `/demos/`? If it should not, the warning is already cleared by the definition (82.13 KB) and no script has to change.
2. If the demos stay in the sum: one QR file (7.37 KB, same behaviour) is enough to clear 4.67 KB. Replacing JSZip (about 26 KB) is the large real cut, and it needs an `.xlsx` opened in Excel.
3. The packages JS row is 782 bytes over (English 733 bytes). No file on that list can go without losing the stacks, the subpage world, the copy key, the theme key, the price motion, hash re-alignment, or analytics.
4. `jel`, the world controller, and Rollin stay unless the plan's "keep every animation" is set aside. The KB they cost is in the table above.
5. CSS warnings are a separate decision. Nothing here moves them, except the controller's inlined CSS, which would make Other CSS heavier.

# A poszter: a nyitókép álló változata (Látványpékség v1, teljesítmény és hozzáférhetőség)

A főoldal nyitóképe a „Jelfutás”: arany porból álló jel, amely nyersként indul (01 JEL), a bemutató gép 480 valódi mintájának tiszta vonalává válik (02 ADAT), és egy weboldal körvonalában ér véget (03 OLDAL). Asztali gépen ezt a 3D-világ rajzolja. Máshol ugyanezt a képet **poszter** adja: álló, tokenekből festett SVG a HTML-ben.

## Kinek mi jár

| Látogató | Mit kap | Honnan tudjuk |
| --- | --- | --- |
| Asztali gép: mozgás engedélyezve, **finom, lebegő fő mutató** (`(hover: hover) and (pointer: fine)`), a WebGL-kapu átengedi | a 3D-világ (`vilag-var`) | `index.html` fejszkript és `src/site/main.ts` |
| Telefon, tablet (a fő mutató nem finom és lebegő), vagy `prefers-reduced-motion: reduce` | poszter (`poszter-var`), a világ fájljait nem kéri le | ugyanaz a fejszkript, első festés előtt |
| Asztali gép, de a kapu nem engedi át (nincs WebGL2, szoftveres renderelő, adatmentés, 2G, „Sima nézet”) | a sima oldal poszter nélkül, mint eddig | fejszkript |
| Automata böngésző (WebDriver) | a sima oldal; a poszterhez a teszt `window.__vilagProba = {}`-t állít be, mint a világhoz | fejszkript |

A poszter csak a nyitókép „képét” pótolja. A szöveg (H1, ajánlat, gomb) mindenhol ugyanaz a statikus HTML.

## Felépítése

- `src/vilag/jelfutas-alak.ts`: a weboldal-körvonal alakjai, a jelenet és a poszter közös forrása.
- `src/site/fooldal/poszter-rajz.ts`: tiszta függvény, build-időben fut. A jelenet saját porképletét (egész számú hash, a nyers szórás, ami a vonal mentén elvékonyodik) viszi át CPU-ra, részmintával. A tiszta vonal a gép **mind a 480 valódi mintája** (`MINTAK.gepadat.ertekek`), a jelenet magasságleképezésével. A körítő zaj kinézet, nem mérés. Nincs véletlen: minden build ugyanazt adja.
- `src/site/fooldal/Poszter.tsx`: a `#nyitas` első gyereke, `aria-hidden`, nincs benne szín.
- `src/site/fooldal/poszter.css`: minden szín token (`--jel`, `--jel-forro`, `--tinta`, `--tinta-halk`), ezért a téma és a paletta váltásakor a poszter magától átfest. Nincs mozgás. A pontok nulla hosszú, kerek végű vonalak `non-scaling-stroke`-kal, így bármilyen szélességen por maradnak.
- A sima oldal rácsát a poszter nem érinti: külön sávként a nyitás fölött áll, és a 1024 px alatti (egymás alatti) elrendezésben a nyitógombok közvetlenül az ajánlat után jönnek, hogy az első képernyőn legyenek.

## Miért beágyazott SVG, nem kép

- Egy beágyazott SVG vektoralakzata **nem LCP-jelölt** (csak kép, videó-poszter, háttérkép és szöveg az). Egy teljes szélességű `<img>` poszter maga lenne az LCP-elem, és a mérés az ő letöltésére várna.
- Nincs új kérés, nincs új head-tag, nincs dekódolás.
- A tokenekből fest: a három paletta (Aranypor, Cianotípia, Smaragd) világos és sötét változata külön kép nélkül jár.
- Ára: a főoldal HTML-je gzipben kb. +6,5 KB (a „Home page HTML” sor 77,89 → 84,40 KB), a teljes első betöltés 214,49 → 221,39 KB. Ez a 217 KB-os jelzőérték fölött van (figyelmeztetés, nem hiba). Cserébe a telefon és a reduced-motion látogató nem tölti le a 71 KB gzip világ-JS-t és nem indít WebGL-t.

## Célok és mérés

Cél (75. percentilis, mobil): LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

- `npm run vitals -- http://127.0.0.1:4173/` (előtte `npm run build && npm run preview`): laborbecslés telefon-nézettel, 4x lassított CPU-val, 1,6 Mbit/s-os, 150 ms-os hálózattal; kiírja az LCP-elemet, a világ felé menő kérések számát, a CLS-t és a leglassabb koppintás-esemény idejét. Nem helyettesíti a terepi p75-öt: azt a süti nélküli mérés (Cloudflare Web Analytics) adja majd.
- `e2e/poszter.spec.ts`: poszter-mód telefonon és reduced-motion alatt, a világ nincs lekérve, az első képernyőn ott a poszter, a H1, az ajánlat és a gomb, az LCP nem kép/canvas/SVG, CLS ≤ 0,1, a poszter a tokenekből fest, axe (világos és sötét).
- `e2e/vilag-poszter.spec.ts`: ahol a világ fut, a poszter nincs; a „Hang” kulcs kikapcsolt és nem jön létre `AudioContext` a gomb előtt; nincs görgetés-eltérítés (a `wheel`/`touchmove` nem megszakítható, nincs scroll-snap, a görgetés natív).
- `scripts/poszter.test.mjs`: a generátor determinisztikus, a vonal minden valódi mintát a jelenet magasságán hordoz, minden pont a dobozban marad, a jelölés kicsi és szín nélküli.

## Nyitott

- A poszter feliratait (01 · JEL, 02 · ADAT, 03 · OLDAL; ugyanazok a szövegek, mint a világ nyitóképén) Benjámin 2026-12-02-án jóváhagyta. A főoldal többi új szövegére ez nem vonatkozik.
- A három paletta és a téma-váltó egy másik szál munkája (téma-szerződés, 2026-12-02). A poszter megfelel neki: csak a `--jel`, `--jel-forro`, `--tinta`, `--tinta-halk` tokent használja, nincs benne színliterál, nem tárol tokenértéket (ezért a `jel-tema` eseményre sem kell feliratkoznia: a böngésző festi át), nincs `z-index`, és a tesztje a nyitás saját token-hatóköréből olvas (ott az éjszakai „shim" is látszik). A végleges képeket az igazi paletták színeivel akkor érdemes újra megnézni, amikor a témák PR-ja felkerül.
- Valódi telefonon a laborbecslés nem pótolja a Chrome UX/terepi mérést.

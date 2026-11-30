# 6. szakasz: keményítés – automatikus ellenőrzések és kézi lista

Ez a lap a „világ mint főoldal” terv 6. szakaszának előkészítése. Az automatikus részek már a repóban vannak, a kézi lépések Benjáminra várnak, mert géppel nem helyettesíthetők (valódi telefon, valódi GPU, képernyőolvasó).

## Mit ellenőriz már a gép

| Mit | Hol | Mikor fut |
| --- | --- | --- |
| Fájlonkénti méretkeretek (belépő JS, CSS, betűk, világ JS 250 KB gzip, világ egyéb fájljai 2 MB) | `scripts/check-budgets.mjs` (`npm run check:size`) | minden `npm run check` |
| A főoldal teljes első betöltése, a világ letöltése nyitás után, becsült idők lassú hálózaton, a világ nincs az első betöltésben, a kapcsolati szabály (saveData, effectiveType) benne maradt a kódban | `node scripts/check-hardening.mjs` (`--report-only`, `--json`) | kézzel, a build után; a 6. szakasz PR-jában kerüljön be az `npm run check`-be |
| A segédfüggvények tesztjei | `scripts/hardening.test.mjs` | minden `npm run check` (a `test:scripts` mintája felveszi) |
| Lassú hálózat (Slow 3G CDP-vel, 2G, slow-2g, adatmentés), a világ nem tölt le magától | `e2e/hardening-halozat.spec.ts` | főkonfig, Chromium |
| WCAG 2.2 AA axe minden oldalon, 360 és 1280 px, világos és sötét; 320 px és 200 % betűméret vízszintes görgetés nélkül; csökkentett mozgásnál nem fut végtelen animáció; billentyűzet | `e2e/hardening-a11y.spec.ts` | főkonfig, Chromium |
| Ugyanezek Firefoxon, Safarin (WebKit), Pixel 7-en, iPhone 14-en | `playwright.hardening.config.ts` | csak kézzel (Actions-keret miatt nincs CI-ben) |
| Minőségi létra (lépcsők, lefelé menő irány) | `e2e/vilag.spec.ts` (a `leptek`-es tesztek) | főkonfig; már megvan, nem másoltuk |

A „világ-főoldal” tesztek (`world home page` blokkok) addig kihagyottak, amíg a főoldalon nincs `data-vilag-fooldal` jelölő. Bekapcsolás: `VILAG_FOOLDAL=1 npx playwright test hardening`, vagy amikor az 1. szakasz beérkezik, az `e2e/support/vilag-fooldal.ts` egyetlen fájlban igazítandó a valódi jelölőhöz, indító gombhoz és a „Sima nézet/oldal” felirathoz. Ha a valódi jelölés eltér, ott kell javítani, a specekben nem.

## A 6. szakasz elején (Claude, felhőben)

1. A világ-főoldal beérkezése után: `npm ci && npm run build && node scripts/check-hardening.mjs`. A mért „első betöltés” értékéből a `HARDENING_LIMITS.firstLoadGzip` (és ha kell, `slow3gFirstLoadSeconds`) kitöltendő: mért érték + kb. 8 % tartalék. Ez tulajdonosi keret, a felemelése Benjámin döntése.
2. `npm run check`, majd `VILAG_FOOLDAL=1 npx playwright test hardening` (felhőben `executablePath: /opt/pw-browsers/chromium`).
3. Kézi futás Firefoxon és WebKiten: `VILAG_FOOLDAL=1 npx playwright test -c playwright.hardening.config.ts`. A felhő nem tud WebKitet futtatni, ez Benjámin gépén vagy egyszeri `workflow_dispatch` futtatásban megy.
4. A világ-letöltés időtúllépése (az 1. szakaszból elhalasztva): ha a letöltés elakad, ma nincs időkorlát, és a sima oldal nem indul el magától. A 6. teszt (`hardening-halozat.spec.ts`) ezt az elvárást rögzíti (45 s, ideiglenes érték); `VILAG_TIMEOUT_FALLBACK=1`-gyel kapcsolható be, a javítás után a kapcsolót ki kell venni.
5. A 2G-ben elhalasztott világ-letöltés (1. szakaszból): eldöntendő és a PR-ban rögzítendő, hogy 2G-n van-e indító gomb a világhoz, vagy a sima oldal a 2G élmény. A 4. teszt mindkét esetben értelmesen fut (indító nélkül kihagyja magát, és ezt jelzi).

## Kézi lépések Benjáminnak (nem helyettesíthetők géppel)

**Valódi telefon (Android és/vagy iPhone), éles előnézet: preview.ottbenjamin.hu**

1. Nyisd meg a főoldalt mobiladaton, majd Wi-Fi-n. Három dolgot nézz: mennyi idő a szöveg megjelenéséig, nem ugrál-e az elrendezés, a világ magától indul-e (2G/3G-n nem szabad).
2. Kapcsold be az adatmentő módot (Android Chrome: Beállítások › Lite mód / adatkímélő). A világ nem tölthet le magától.
3. Fordítsd el a telefont álló és fekvő helyzetbe a világban, görgess, érintsd meg a panelek elemeit és a mini-játékokat. A gombok elég nagyok-e ujjal, a sima oldalra váltó vezérlő elérhető-e.
4. Nézd az akkumulátort és a melegedést 2–3 percnyi görgetés után. Ha a telefon érezhetően melegszik vagy akadozik, jegyezd fel a típusát (a minőségi létra lépéseihez).
5. Állítsd át a telefonon a „Mozgáscsökkentés” kapcsolót (iOS: Kisegítő lehetőségek › Mozgás › Mozgáscsökkentés; Android: Animációk eltávolítása). A világ helyett a sima oldalnak kell megjelennie.
6. Szakadozó hálózat: repülőgép-módba kapcsolás a betöltés közben, majd vissza. Az oldal nem maradhat üres vagy félig működő állapotban.

**Képernyőolvasó**

7. iPhone: VoiceOver (oldalsó gomb háromszori megnyomása, ha be van állítva). Android: TalkBack. Asztali gépen: NVDA (Windows, ingyenes) Firefoxszal vagy Chrome-mal.
8. Végigmenni a főoldalon csak a képernyőolvasóval: a vászon (canvas) nem lehet „kép nevű, de üres” elem; az információk szövegként felolvashatók-e; a sima oldalra váltó vezérlő megtalálható-e; a panelek megnyitása és bezárása (Esc) után a fókusz a megfelelő helyre kerül-e.
9. Ellenőrizd, hogy a világ mini-játékai nem „csapdák”: Tab-bal ki lehet-e lépni, és a tartalom a játék nélkül is elérhető-e.

**Valódi GPU**

10. Az `Mérés` és `Minőség` billentyűk (diagnosztikai nézet, az előnézeti buildben) a saját gépeden és a telefonon: a GPU-költség sora nem mehet 9,6 ms fölé (a korábban elfogadott legrosszabb érték). Az eredményt írd be a PR-ba a gép típusával.

**Keresők és megosztás**

11. Nézd meg a főoldalt kikapcsolt JavaScripttel (böngésző fejlesztői eszközei › JavaScript letiltása): a teljes szöveg olvasható marad-e (a keresők ezt látják).
12. Tedd az oldal címét egy üzenetbe vagy közösségi megosztásba: a kártyakép és a leírás helyes-e.

## Mit jelents vissza

Egy rövid lista tételenként: „rendben” vagy a talált hiba (eszköz, böngésző, mit láttál). A hibákat a 6. szakasz PR-ja javítja. Nem kell mindent egyszerre végigcsinálni: a 1–6. lépés (telefon) a legfontosabb, a 7–9. (képernyőolvasó) a második.

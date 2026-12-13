# Mozgásáttnézés

Felmérés, 2026-12-12. Egyetlen forrás: a publikus repó `main` ága, commit `d35cc42` („Munkák markers…”, a terv is ezt a commitot nevezi). Termékkódot ez a dokumentum nem változtat. A buildet és a böngészőt nem futtattam: a számok a forrásból vannak, nem új mérésből. Ahol a terv 2026-12-10-i PDF-je és ez a felmérés eltér, azt a végén jelzem. A terv nyer, ha a kettő mást mondana a teendőről: egyik animáció sem törlendő, az oldal nem lehet statikus (a 2026-12-08-i elutasítás: „annyira statikus”), és minden mozgás kap egy feladatot.

A három kérdés minden sornál: **(a)** segít annak, aki weboldalt keres? **(b)** elveszít-e információt, ha kikapcsoljuk? **(c)** öt másodperc alatt érthető-e? A nyugodt alap kisebb amplitúdó vagy lassabb óra, a látogató görgetésére vagy mutatójára jön a többi. Nem álló kép.

A szöveg, amit nem találok ki: a címsor „Egyedi weboldal és műszaki szoftver.”, az alcím első mondata „A jeltől a böngészőig.”, a két ajtó „Weboldalt szeretnék” és „Műszaki szoftver kell” (`src/content/fooldal.ts`, 103–112). A nyitókép feliratai „01 · JEL”, „02 · ADAT”, „03 · OLDAL” (`src/content/kaland.ts`, 56–58).

## Rangsor

### Súlyos

**1. A világ nyitva tartva soha nem áll meg, és a nyitókép a jelet mondja, nem az ajánlatot.**

Bizonyíték. Asztali gépen és az átengedett érintőeszközön az első kép a Jelfutás: aranypor, a gép 480 mintájának vonala, egy weboldal körvonala (`src/vilag/jelfutas.ts`, 1–8). A feliratok és a szonda `aria-hidden` (`src/vilag/hud.ts`, 328–331). A H1 és az alcím statikus HTML, a kép mögöttük van. A képkocka-hurok viszont addig kéri a következőt, amíg a világ nyitva van és nincs csökkentett mozgás vagy lenyomott Mozgás: `mozdulatlan` csak ez a kettő (`src/vilag/index.ts`, 276 és 1109), és amíg nem mozdulatlan, az óra `t` minden képkockán nő (1070). A szemcse ugyanettől a zászlótól függ (`src/vilag/utofeldolgozas.ts`, 172). A mutató parallaxisa 1,2 s-ig él az utolsó mozdulat után (`src/vilag/index.ts`, 1072–1074). A nagyítás a görgetés első szakaszán 1-ről 2,4-re nő (`src/vilag/jelfutas.ts`, 70–75, `JELFUTAS_ZOOM`). Teljes szinten 150 000 részecske, tükörrel és effektekkel; könnyű szinten 30 000 (`src/vilag/index.ts`, 41).

(a) Nem. A weboldalt kereső a porból és a „JEL / ADAT / OLDAL” szavakból nem tudja, mit rendel. (b) Nem a szöveg: a címsor, az alcím és a két ajtó a HTML-ben van. A kép nélkül a márka-történet (nyers jelből oldal) eltűnik, az ajánlat nem. (c) Nem. Öt másodperc alatt a mozgó por és a három állomásfelirat az, ami mozog; a magyarázó mondat („A jeltől a böngészőig.”) ott van, de a mozgás nem azt ismétli.

Nyugodt alap, nem álló kép. Pihenő kameránál és 1,2 s-e mozdulatlan mutatónál az óra negyed sebességgel menjen tovább (a por lassan áramlik, a szalag nem áll), a szemcse ilyenkor 0. Görgetésre vagy mutatómozdulatra a mostani sebesség. A 2,4-szeres nagyítás csak azután induljon, hogy a látogató elhagyta a nyitó szakaszt (`p` a `JELFUTAS_VEGE` 0,095 felé), ne az első pixeleken. A feliratok és a rajz maradnak. Új mondatot nem írok: az alcím már a terv iránya; hogy az első képernyőn olvasható-e a por fölött, azt nem mértem újra (nyitott pont).

A Mozgás gomb a WCAG 2.2.2 szerinti megállító (`src/vilag/index.ts`, 1293–1306; az aloldalon `src/site/vilag-aloldal/vilag-aloldal.ts`, 257–263). A kritérium ezzel teljesül, ha a gomb megvan. A gond az alapértelmezés: a mozgás magától és a szöveggel párhuzamosan fut, amíg valaki meg nem találja a gombot a többi kezelő között.

**2. A sima főoldal négy jelpéldát maga lapoz, majd a Gépadat órája nem áll meg.**

Bizonyíték. A világ útján ez nem fut (`src/site/main.ts`, 212–223: `eloKer` csak a sima oldalon, mozgás engedélyezve). Ott a betöltés végén (`src/site/fooldal/nyito.ts`, 243) 2,6 s múlva, majd 3,8 s-enként a négy pár (Honlap, Rendelés, Gépkönyv, Gépadat, 8. sor) a saját érkezésén megy végig, és az utolsón áll meg (456–477). Egy érkezés a jóváhagyott órával legfeljebb kb. 1,2 s (`nyito.css`, 7: 60+120+180+480+240 ms; a söprés külön 900 ms, 200 ms késleltetéssel, `nyito.ts`, 518). A kör tehát a betöltés után még kb. 11 s-ig cseréli a képet. Utána `run` igaz (36), és a Gépadat sáv 800 ms-enként lép a valódi mintán (11, 309–319), amíg a futásgomb le nem állítja. A gomb a többi páron rejtve van (429–431). Az első érintés, billentyű vagy görgő leállítja a körözést (486–487), de aki csak olvas, annak nincs külön megállója. A csökkentett mozgás az egész órát kihagyja (`red()`).

Ez a WCAG 2.2.2 rése a sima oldalon: a körözés magától indul, öt másodpercnél tovább tart, más tartalom mellett fut, és a megállítása görgetés vagy billentyű, nem egy gomb, ami közben a lapot használhatóan hagyja ([Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). A Gépadat órájának a futásgomb már megálló, de csak miután a kör odaért.

(a) Részben. A Honlap pár egy élő weboldal; a másik három műszaki példa, és magától jön. (b) Nem: a párok szövege a gombokon és a képernyőn gombnyomásra is megvan. (c) Nem. Öt másodpercen belül lefut a söprés, és kb. 3,7 s-nél (1,1 s betöltés + 2,6 s) már a második példa jön.

Nyugodt alap. Egy söprés (a meglévő 900 ms), utána a Honlap pár áll. A másik három csak a saját gombjára. A Gépadat órája csak akkor indul, ha azt a párt választották, 1600 ms-es lépéssel a 800 helyett, és a futásgomb marad. A vonal rajza és a forró fej (400 ms várakozás, 300 ms hűlés, `src/site/fooldal/core.ts`, 119–120) megmarad: a lap él, de nem lapoz magától.

**3. Olvasás közben a sima oldal és az aloldal tovább mozog, és a sima oldalnak nincs Mozgás gombja.**

Bizonyíték. A jel-motor a rendszer beállítását olvassa, kapcsolót nem (`src/site/fooldal/core.ts`, 3). Keskeny sima oldalon egy rögzített olvasófej lélegzik görgetésre, `box-shadow` glóriával (`src/site/fooldal/elo.css`, 8–57), a szakaszok 26 px-ről és 0 átlátszóságról jönnek be (72–81). Az aloldali talaj a világ alatt végtelen: por 41 s és 27 s, −32 px / −72 px, bokeh 19 s, 1,05-szoros méret (`src/site/vilag-aloldal/vilag-aloldal.css`, 18–27). A Mozgás ezt szünetelteti (24), a sima főoldalt nem.

(a) Nem. (b) Nem: a szöveg a mozgás nélkül is a helyén van; a 26 px-es belépő elrejti egy pillanatra, ami különben olvasható lenne. (c) Az olvasófej és a sodródó por öt másodperc alatt nem mond semmit az ajánlatról.

Nyugodt alap. Belépő: 12 px, ugyanaz a view-timeline, ne 0 átlátszóság a teljes blokkra, csak 0,72-ről 1-re, hogy a szöveg azonnal olvasható legyen. Olvasófej: marad a sávon, a lélegzés 1-ről 1,08-ra, ne 1,3-ra, és a glória ne legyen a lélegző elemen (a `box-shadow` festést kér, lásd alább). Talaj: 64 s és 48 s, fele elmozdulás (−16 px / −36 px), bokeh 1,02, és `animation-play-state: paused`, ha a fej már nincs a képen. A Mozgás gomb a sima főoldalon is állítsa le ezt a kettőt és az 1–2. pont óráit; a rendszer `reduce` értéke marad a szigorúbb.

### Közepes

**4. A munkák jelölői a kamera megnyugvásáig rejtve vannak, pedig a nevet ők viszik.**

Bizonyíték. A jelölő a szomszéd megálló felé vezető út 15 %-án belül jön, 20 %-on túl megy (`src/site/vilag-fooldal/utvonal.ts`, 131, `ERKEZES`). Addig is rejtve marad, amíg a világ három képkockán és legalább 90 ms-ig nem ad mozgatott dobozt, és a görgetés célja 250 ms-ig áll (`NYUGALOM`, 140; `src/site/vilag-fooldal/jelolok-lap.ts`, 301–321 és 530–534). A kamera rugója 0,35 s (`src/vilag/idovonal.ts`, 168–194). A komment szerint a kamera egy gyors görgetést vagy ugrást akár egy másodpercig követ (`utvonal.ts`, 169), és a munkák falán a kép áll, miközben a kamera a pihenő utolsó részén még kb. 0,9 s-ig easel 1920×1037-en, GPU-n mérve (`jelolok-lap.ts`, 619–621). A #103 üzenete „~0,1 s a kép megállása után”; a forrásban a 250 ms-es `cel` és a rugó megvan. Újra nem mértem. Mérés közben `offsetWidth` / `offsetHeight` (`jelolok-lap.ts`, 284–288).

(a) Közvetve: a jelölő a munka neve, nem az ajánlat. (b) Igen, amíg rejtve van: a név a jelölőn van, a címke oszlopában nem mind. (c) Nem, ha a név másodpercig késik.

Nyugodt alap. A név a 20 %-os sávban 0,45 átlátszósággal azonnal legyen ott, ping nélkül. A ping (ma 300 ms, méret 1-ről 2,4-re, `src/site/vilag-fooldal/mikro-vilag.css`, 39–48) csak a megnyugváskor, 1-ről 1,5-re, 400 ms. A gyűrű a képernyővel együtt mozoghat, ahogy a kis kilengésnél már mozog (24 px, `KOVET`, `jelolok-lap.ts`, 65 és 349–355).

**5. A sima képkocka drága, és a költségmérés maga is megállítja a szálat.**

Bizonyíték. A teljes szint utófeldolgozása egy fényes menet, szintenként két elmosás, másolat, opcionális nyaláb, majd kompozit: nagyjából tíz teljes képernyős `drawArrays` a jelenet rajzai fölött (`src/vilag/utofeldolgozas.ts`, 145–191). A jelenet a részecskéket kevés hívásba gyűjti, majd a tükröt újra rajzolja (`src/vilag/reszecskek.ts`, 216–239). A létra ablakának határa 20,5 ms átlag és 14 ms GPU (`src/vilag/letra.ts`, 16–17). Ha lassú az ablak, nyolc rajz és egy `readPixels` méri a költséget, és a visszaolvasás megvárja a GPU-t (`src/vilag/index.ts`, 927–939). A felbontás plafonja teljes szinten 1,5, könnyűn 1 (351), érintőn a képkocka legalább 9 ms (a 120 Hz-et felezi, `letra.ts`, 142). Ez a terv kérésénél (legfeljebb 2) szigorúbb. Telefonon a könnyű szint indul, tükör és effekt nélkül.

A források: a kompozitor csak a `transform` és az `opacity` változását viszi a főszál nélkül ([web.dev, Animations and performance](https://web.dev/articles/animations-and-performance); [MDN, Animation performance and frame rate](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate): 60 Hz-en kb. 16,7 ms egy képkocka). A WebGL-nél a kevesebb, nagyobb rajzhívás a jobb ([MDN, WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)). A `readPixels` szinkron várakozás: hosszú feladat a képkocka közben ([web.dev, Optimize long tasks](https://web.dev/articles/optimize-long-tasks); a 16 ms-es keret: [web.dev, Speed rendering](https://web.dev/articles/speed-rendering)).

(a) Nem. (b) Nem a minták: azok a DOM-ban is megvannak. (c) A simaság öt másodperc alatt nem derül ki ebből a felmérésből; SwiftShaderen a terv szerint nem látszott, valódi GPU-n nem mértem újra.

Nyugodt alap. Pihenőn (1. pont) ne fusson a bloom-lánc és a szemcse, csak a jelenet, minden második képkockán, ha az óra negyed sebességen megy. Görgetésre a mostani lánc. A `readPixels` maradjon ritka, ne egy lassú ablak közben a látogató görgetésében; a létra ma is csak ablakzáráskor hívja, ezt nem kell sűríteni. A részecskeszámot nem vágom le: a létra már lejjebb lép, ha a GPU 14 ms fölött van.

**6. A képkocka és a görgetés elrendezést olvas, miközben a világ rajzol.**

Bizonyíték. Minden világ-képkockán `keretCel` olvassa a gyökér `clientWidth` / `clientHeight` értékét (`src/vilag/index.ts`, 1024–1025), a keret 0,2 s-es időállandóval easel (1001–1004). A címke réteg `requestAnimationFrame`-ben `getBoundingClientRect`-et olvas, majd `translate`-et és `clip-path`-ot ír (`src/site/vilag-fooldal/cimkek-lap.ts`, 101–122). A sima oldal görgetés-driverje ugyanezt a mintát használja a gerincen, a buszon és a kábelen (`src/site/fooldal/page.ts`, 187–197; `src/site/fooldal/core.ts`, 319–328). Egy szándékos, egyszeri újrarendezés indítja újra az SVG-animációt (`src/site/fooldal/parts.ts`, 36–38).

A kényszerített elrendezés és a thrash: olvasás stílusírás után, körben, ugyanabban a képkockában ([web.dev, Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)). A `requestAnimationFrame` a jó óra ([MDN, CSS and JavaScript animation performance](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/CSS_JavaScript_animation_performance)), de nem menti fel a layout-olvasást.

(a) Nem. (b) Nem. (c) Nem a tartalomról szól; a késés és a szaggatás tünete.

Nyugodt alap. A vászon méretét csak `ResizeObserver`-ből olvasni, a képkocka a tárolt számot használja. A címke emelése ne írjon `clip-path`-ot minden képkockán, csak ha a takarás változott (a kód az `uj !== emeles` ágat már így őrzi a translate-re; a `clip-path` a 120–122. soron minden híváskor megíródhat). A jelölő mérése maradhat a megnyugvás egy képkockáján.

**7. A lapváltás rugója és a címke érkezése nagyobb, mint a mondanivaló.**

Bizonyíték. Ahol a `linear()` ismert, a régi lap 200 ms alatt 18 px-et csúszik, az új 140 ms késleltetéssel 520 ms-ig 28 px-ről jön, a rugó 3 %-ot túllő (`src/site/lapcsere.css`, 20–27, `--rugo`). A világ vászna közben 1,08-szorosra nő és elhalványul (18–19). A dokkolt címke 20 px-ről és 96,5 %-os méretről 0,56 s rugón jön, a toll 0,3 s, a blokkok 40 ms-enként (`src/site/vilag-fooldal/uveg.css`, 132–166). Csökkentett mozgásra a `@view-transition` ki van kapcsolva (`src/site/lapcsere-fej.ts`, 6), a címkeanimációk `no-preference` alatt vannak.

(a) Nem. (b) Nem: a céloldal szövege a 28 px nélkül is ugyanaz. (c) A rugó öt másodperc alatt lezajlik, de közben a címsor mozog.

Nyugodt alap. Maradjon a rugó (ez az „élő”), 16 px, 400 ms, a túllövés 1 %. A világ búcsúja opacity, méret 1,03, 280 ms. A címke 10 px, 0,4 s, a toll marad 0,24 s, tizenkét lépés: az a tollvonás a márka, a rugó nem.

### Apró

**8. A rövid, egyszeri mikro-animációk festést kérnek, pedig rövidek.**

A `check:motion` a mozgó `@keyframes`-et és a `transform` / `translate` / `scale` átmenetet `prefers-reduced-motion: no-preference` alá zárja, a `reduce` ágon 300 ms a plafon, az elrendezést (szélesség, `top`, `filter`, `box-shadow`) nem animálhatja (`scripts/lib/motion-rules.mjs`, 3–15, `REDUCE_MAX_MS`). A `clip-path`, a `background-position` és a `background-color` nincs a tiltott listán, pedig ezek festést kérnek, nem kompozitor-csak tulajdonságok ([web.dev, Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)). A JS-óra, a WebGL és a végtelen, de gombbal megállítható futás a checkernek láthatatlan.

Ilyen a jel sáv LCD-je (240 ms, `clip-path`, `src/site/fooldal/jel.css`, 97–99), a „Görgess” fej (1,4 s × 3, `background-position`, `src/site/fooldal/vilag-elrendezes.css`, 382–395: 4,2 s, a kód szándékosan a WCAG öt másodperce alatt), a fejezet-sín névkihúzása (`clip-path`, 200 ms, `mikro-vilag.css`, 159–166), az évek hőszíne (`background-color`, 700 ms, `src/site/munkaim.css`, 141–145). Egyenként apró. Nyugodt alap: maradnak, a „Görgess” fej egy futás 1,4 s, ne három. A `will-change: transform` több világ-feliraton egyszerre van (`src/vilag/vilag.css`, 15–31); a web.dev ugyanott kéri, hogy ne legyen minden rétegen. Csak a ténylegesen mozgó szonda és a jelölőgyűrű kapja.

**9. A villanások a küszöb alatt vannak, de sűrűbbek, mint a mondanivaló.**

A sáv LED-je 200 ms alatt ki-be-ki-halvány-be (`mikro-vilag.css`, 182–205). A 404 lámpa 1 s alatt háromszor villan, 0,4 s késleltetéssel (`src/site/aloldal/mikro-aloldal.css`, 91–108). A WCAG 2.3.1 (A) háromnál több villanást tilt egy másodpercben, vagy a terület legyen a küszöb alatt ([Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)). A pont kb. 0,55 rem, a 404 lámpa kicsi: a terület miatt ez nem bukás, a 404 pontosan három villanás, nem több. (a) Nem. (b) Nem: a lámpa utána is ég, a sáv pontja a Mozgás állapota színekkel is. (c) A villogás zavar, nem magyaráz.

Nyugodt alap. LED: egy felgyulladás 200 ms-ben, ne öt lépés. 404: két villanás 1,4 s alatt, utána égve marad.

**10. A többi interakciós mozgás maradhat, kisebb kilengéssel ott, ahol magától indul.**

Ezek gombra, fókuszra vagy görgetésre jönnek, `no-preference` alatt, `reduce` alatt elmaradnak vagy opacity / vonalhúzás legfeljebb 300 ms. A 2.3.3 (AAA) ezt a rendszer beállításával teljesíti ([Understanding 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html); technika C39). Egyik sem az első öt másodperc ajánlata.

| Mi | Hol | Meddig, amplitúdó | (a) (b) (c) | Nyugodt alap |
| --- | --- | --- | --- | --- |
| Ár-dob 0–9, jobbról, 40 ms-enként | `elemek/mikro.css` 29; `porgo.ts`; `mikro-futtat.ts` 17–18 (címke után 520 ms, sor után 360 ms) | 300 ms / számjegy | nem; nem (az összeg a szöveg); nem magyaráz | együtt 240 ms, ne lépcső; az összeg végig olvasható marad |
| Pirula nyíl 45°, három kattanás | `mikro.css` 42; `mikro-aloldal.css` 9 | 120 ms, nyomva | nem; nem; igen (gomb) | marad |
| Másolás két négyzet −4 px | `mikro.css` 53 | 160 ms | nem; nem; igen | marad |
| Mező tolla | `mikro.css` 77 | 160 ms, 8 lépés, fókusz | nem; nem; igen | marad |
| Harmonika nyíl, sor felülről | `mikro-vilag.css` 103–108 | 120 ms, majd 240 ms, 40 ms lépcső | nem; nem; igen | marad |
| „Új” pecsét 1,7-ről | `mikro-vilag.css` 137; `mikro-aloldal.css` 76 | 180 ms, 3 lépés | nem; a szó megvan; igen | 1,25-ről, 180 ms |
| Menetrend lépései | `mikro-vilag.css` 54–59; `mikro-futtat.ts` 21, 1300 ms | 260 ms fény, 300 ms kis ping, 80 ms-enként | nem; nem (a lista szövege megvan); nem | egy fény 200 ms, ping nélkül |
| Fejezet-sín pont 1,9-ről, név kihúzása | `mikro-vilag.css` 149–155 | 150 ms és 200 ms | nem; a név a gombon van; igen | pont 1,3-ről |
| Kapcsolat-lemez érkezése, gomb 2 px, „Az elejére” nyíl 3 px | `mikro-vilag.css` 212–250 | 160 ms lépcső; 80 ms; 120 ms | nem; nem; igen | marad |
| Rétegek lapok | `retegek/retegek.css` 48, 94–95, 124–127 | vonal 320 ms + 600 ms késés; nyitó 340 ms; szakasz 420 ms + 90 ms | részben (a három lap a magyarázat); a szöveg megvan lapozás nélkül is; a nyitóban igen, ha a látogató nyitja | marad, a 600 ms késleltetés 200 ms |
| Rollin a kulcsra | `rollin/scene.ts` 12; `mount.ts` 9 | a szakaszok összege 1200 ms-re skálázva (450+350+850+850+350) | igen, a munka lépéseit mutatja; a fénykép megvan; igen, mert a látogató nyomta | marad |
| Évek csatornái | `munkaim.css` 140–145; `munkaim.ts` | 300 ms, 80 ms-enként, a futó fej 700 ms-ig forró | igen, a időszak; a vonal script nélkül is rajzolva; igen | marad, a hőszín 400 ms |
| Munka-rajz és demo LCD | `munkaim.css` 59–61; `mikro-aloldal.css` 16–40 | 240 ms `clip-path`; a hajtás alatti kép 30 %-ánál | igen a munkánál; a kép megvan; igen | marad |
| Demo-kártya tolla | `mikro-aloldal.css` 110–137 | 240 ms, hover vagy fókusz | nem; nem; igen | marad |
| Téma-kör a gombból | `uveg.css` 240–242; `tema-atmenet.ts` 10 | 0,9 s; `reduce` vagy VT nélkül azonnal. A világ színei külön 450 ms (`index.ts`, 102) | nem; nem; igen | 0,6 s |
| Link aláhúzás, gomb 2 px, szín 120–200 ms | `keret.css` 37, 100–101, 130–136, 168 | 160 ms `scaleX`; `reduce`: nincs vonal, a téma 200 ms opacity-szerű szín | nem; nem; igen | marad |
| Világ betöltő vonal | `index.ts` 321–330 | amíg a program készül, legfeljebb 350 ms vár a vége; `reduce`: nincs | igen (tölt); nem egy szám, a várakozás igen; igen | marad |
| Aloldal: az álló fej átadja a vászonnak | `vilag-aloldal.css` 14–16 | opacity 0,6 s, a sínek 0,4 s | nem; nem; igen | 0,35 s és 0,25 s |

A világ belső jelenetei (szalag, munkafal, Bizalom vonal, Kapcsolat-cím részecskéi) a kamera rugóján és az 1. pont óráján mennek. Formálódásuk a jelenet saját órája (`src/vilag/kepzes.ts`, a célok késleltetése). (a) A Kapcsolat címe a részecskékből is olvasható, de a szöveg és a link a DOM-ban van (`src/content/kaland.ts`, 73–76). (b) Nem, ha a DOM-cím megmarad. (c) A formálódás görgetésre jön, nem az első öt másodperc. Nyugodt alap: az 1. pont pihenő órája; görgetésre a mostani formálódás.

## Leltár: mi mozog magától az első képernyőn

| Ki látja | Mi indul magától | Meddig |
| --- | --- | --- |
| Világ (mozgás engedve, a kapu átengedi; érintőn könnyű szint, `docs/poszter.md`) | Jelfutás + óra + szemcse + mutató, ha az egér a képen van | amíg a Mozgás vagy a `reduce` le nem állítja |
| Sima oldal, mozgás engedve (a világ nem indult, vagy feladta) | söprés, majd a négy pár, majd a Gépadat órája; keskenyen az olvasófej | a kör kb. 11 s, az óra a gombig; a fej görgetésre |
| `reduce`, vagy a poszter (`poszter.css`: nincs animáció) | nincs óra; a poszter álló por, ugyanaz a három állomás | — |

A poszter feliratai ugyanazok a „01 · JEL” szavak. Álló képként is a jelet mondja. Ez nem mozgáshiba, de az öt másodperces teszt itt is elbukik, ha a szem a posztert olvassa a címsor előtt. A poszter maradjon kép; a nyugodt világ (1. pont) ne cserélje le egy üres lapra.

## Amit a checker nem lát, és a források szerint ettől lesz darabos vagy késő

| Tünet | Forrás | Hol a kódban |
| --- | --- | --- |
| Nem sima: elrendezés vagy festés a képkockán, nem csak `transform` / `opacity` | [web.dev, animations](https://web.dev/articles/animations-and-performance), [kompozitor](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count), [MDN frame rate](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate) | `clip-path` és `background-position` a 8. pontban; `box-shadow` a lélegző fejen (`elo.css`, 32–35); `clientWidth` minden világ-képkockán (6. pont) |
| Thrash: olvasás és írás váltakozva | [web.dev, layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing) | `cimkek-lap.ts` 101–122; `page.ts` 187–197; `core.ts` 319–328; egyszeri `parts.ts` 38 |
| Hosszú feladat, kihagyott képkocka | [web.dev, long tasks](https://web.dev/articles/optimize-long-tasks), [speed rendering](https://web.dev/articles/speed-rendering) | `readPixels` hurok `index.ts` 927–939; bloom-lánc `utofeldolgozas.ts` 145–191. A Rollin építése 4 ms-os szeletekben adja vissza a szálat (`rollin/mount.ts`, 14–16): ez a jó minta |
| Sok WebGL-hívás és túlrajzolás | [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) | a részecskék kötegelve vannak; a tükör és a tíz utómenet sokszorozza a kitöltést (5. pont) |
| Későn jön | a tartalom a szkriptre vagy egy időzítőre vár | jelölők a megnyugvásig (4. pont); a világ fájlja nincs az első betöltésben (a `check:hardening` őrzi, nem mértem újra); a fejléc gombjai a világ sávján a szkript után épülnek |
| Kilóg, összeugrik | a terv a 100vh-t, a betűcserét és a keskeny magyar szót nevezi; ezt a felmérés nem mérte újra | a mozgás közül a rögzített olvasófej `58vh` / `58dvh` (`elo.css`, 13–28) és a lapváltás 28 px-e (7. pont) érinti a képernyő szélét. A 28 px a komment szerint 320 px-en belül marad (`lapcsere.css`, 3–4) |
| Villanás | [WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) | 9. pont, küszöb alatt |
| Magától, öt másodpercen túl | [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | világ és talaj: van Mozgás. Sima körözés: nincs külön gomb (2. pont) |
| Interakció indítja, és nincs ki kapcsoló | [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), AAA | a `reduce` kielégíti; a sima oldal Mozgás gombja hiányzik (3. pont), a világé megvan |

`prefers-reduced-motion`: [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion). A világ `reduce` alatt nem nyílik (`src/site/vilag-fooldal/vilag-fooldal.ts`, 422–424); a sima oldal a vonalat legfeljebb 300 ms opacity vagy vonalhúzás alatt húzza meg (`motion-rules.mjs`).

## Eltérés a tervtől

A terv és a kód ugyanaz a commit (`d35cc42`). A terv 4. fejezete a hibaokokat általános tudásként adja, friss forrásoldal nélkül. Ez a felmérés a fenti web.dev, MDN és WCAG 2.2 oldalakat használja; ahol a terv számot mond (jelölő 0,9–1,2 s a #103 előtt, CLS, kontraszt), azt nem mértem újra, és nem írom fel bizonyítékként. A terv 3. lépése (előtte/utána kép) nincs ebben a dokumentumban. A navigáció (két ajtó, egy fő gomb, a `#kapcsolat` törlése) a terv 1–2. fejezete, nem mozgás: itt csak annyiban van, hogy a Mozgás gomb a sok kezelő egyike, ezért az alapértelmezésnek kell csendesebbnek lennie, nem a gombnak kell egyedül megmentenie az első öt másodpercet.

## Nyitott pontok

1. Az alcím „A jeltől a böngészőig.” maradjon-e a jel egyetlen magyarázata, vagy kell mellé egy külön mondat a nyitókép alá? Új mondatot nem írtam. Az angol iker csak jóváhagyás után mehet élesre.
2. A pihenő óra negyed sebessége és a 12 px-es belépő eléggé „élő”-e a 2026-12-08-i elutasítás után? Kép kell hozzá, a terv 3. lépése; ezt a felmérés nem gyártotta.
3. A jelölők késése a #103 után valódi GPU-n mennyi? A forrás 250 ms görgetés-csendet és 0,35 s-es rugót mutat; a 0,9 s-es mondat a kommentben egy korábbi GPU-mérés. Nem mértem újra.
4. A sima főoldal kapjon-e ugyanolyan Mozgás gombot, mint a világ, vagy elég, ha a körözés megszűnik és a rendszer `reduce` marad a kapcsoló?
5. A poszter álló „JEL / ADAT / OLDAL” feliratai az öt másodperces tesztben ugyanazt a félreértést adják-e, mint a mozgó kép? A poszter szándékosan nem mozog (`poszter.css`, 1–4).

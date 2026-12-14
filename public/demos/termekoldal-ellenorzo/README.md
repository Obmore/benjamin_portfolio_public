# Termékoldal-ellenőrző – semleges bemutató

[Megnyitás](https://ev.ottbenjamin.hu/demos/termekoldal-ellenorzo/) (az oldal `noindex`)

Egy kitalált webshop („Minta Műszaki Webshop”) három kitalált termékének oldala az ellenőrzőlista előtt és után: mi hiányzik, és hogyan néz ki ugyanez forrásmegjelöléssel. Fejlesztő: Ott Benjámin.

- Három termék: LED reflektor 30 W, akkumulátoros ütvefúró, kerti locsolószivattyú. Mindegyiken más a hiányok köre.
- Négy tétel az ellenőrzőlistán: a gyártó neve és elérhetősége, az EU-ban felelős gazdasági szereplő elérhetősége, energiacímke vagy termékadatlap (ahol a terméktípusnál releváns), a leírás több egy sornál.
- Kapcsoló: termék és nézet (Előtte / Mindkettő / Utána). Az „Utána” oldalon minden javított adat mellett ott a forrása.
- Az összegző számok (ellenőrzött tétel, hiányzott, hiányzik a javítás után) a tételekből számolódnak, egyiket sem gépeltük be. A „leírás több egy sornál” tétel valódi szabály: legalább két mondat.
- Az ütvefúrónál az energiacímke „nem releváns” (kitalált minta), ezért a tétel kimarad az összegzésből.
- A nézet a címben is megjelenik (`?termek=utvefuro&nezet=utana`), így megosztható.

**Ellenőrzőlista, nem jogi minősítés.** A lista nem mondja meg, hogy egy bolt megfelel-e a jogszabályoknak. A termékek, a cég és az adatok kitalált mintaadatok (az e-mail-címek `.example` végűek), a bolt nem létezik. Éles használatnál a bolt saját termékei, a gyártók valódi adatai és forrásai kerülnek a helyükre; a termékoldal tartalma és a jogszabályi megfelelés a boltot illeti.

## Fájlok

Az oldal önálló HTML, CSS és JavaScript, keretrendszer, build és külső hálózati kérés nélkül. A termékek és a tételek az `app.js` elején vannak (`TERMEKEK`, `TETELEK`). A `public` könyvtárból a portfólió meglévő Vite buildje változatlanul másolja a GitHub Pages kimenetébe. A relatív eszközhivatkozások miatt alkönyvtárban is működik.

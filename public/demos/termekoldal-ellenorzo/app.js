/* Termékoldal-ellenőrző – semleges bemutató („Minta Műszaki Webshop”).
   Kitalált bolt, kitalált termékek, kitalált adatok. Ellenőrzőlista, nem jogi minősítés.
   Hálózati kérés nélkül fut; minden szám a tételekből számolódik, egyiket sem gépeltük be. */
(function () {
  'use strict'

  /* Az ellenőrzőlista tételei, a sorrendjük a sorszámuk. A `mezo`: a termékoldal adatblokkjának sora. */
  var TETELEK = [
    { id: 'gyarto', lista: 'A gyártó neve és elérhetősége', mezo: 'Gyártó' },
    { id: 'felelos', lista: 'Az EU-ban felelős gazdasági szereplő elérhetősége', mezo: 'EU-ban felelős gazdasági szereplő' },
    { id: 'cimke', lista: 'Energiacímke vagy termékadatlap, ahol a terméktípusnál releváns', mezo: 'Energiacímke / termékadatlap' },
    { id: 'leiras', lista: 'A leírás több egy sornál', mezo: '' }
  ]

  /* A kitalált termékek. Egy mező üres (null), ha az oldalon nincs ott; a `forras` megmondja, honnan van a javított adat.
     `cimkeRelevans`: az energiacímke / termékadatlap ennél a terméktípusnál szerepel-e az ellenőrzőlistán (ez is kitalált minta). */
  var TERMEKEK = [
    {
      id: 'led', rovid: 'LED reflektor', nev: 'LED reflektor 30 W', ceg: 'Minta Fény Kft.', cim: 'minta-muszaki.example / led-reflektor-30w', ikon: 'lampa', cimkeRelevans: true,
      elotte: { leiras: 'Erős LED reflektor kültérre.', gyarto: null, felelos: null, cimke: null },
      utana: {
        leiras: 'Kültéri LED reflektor, 30 W teljesítménnyel és IP65 védettséggel. Falra vagy oszlopra szerelhető.',
        gyarto: 'Minta Fény Kft., Példa utca 1.', felelos: 'a gyártó · info@minta-feny.example', cimke: 'termékadatlap letölthető (PDF)'
      },
      forras: { leiras: 'gyártói adatlap', gyarto: 'gyártói adatlap', felelos: 'gyártó honlapja', cimke: 'gyártó' }
    },
    {
      id: 'utvefuro', rovid: 'Ütvefúró', nev: 'Akkumulátoros ütvefúró', ceg: 'Minta Szerszám Kft.', cim: 'minta-muszaki.example / akkus-utvefuro', ikon: 'furo', cimkeRelevans: false,
      elotte: { leiras: 'Kétsebességes akkus ütvefúró betonhoz, téglához és fához. Mélységütközővel és pótfogantyúval.', gyarto: null, felelos: null, cimke: null },
      utana: {
        leiras: 'Kétsebességes akkus ütvefúró betonhoz, téglához és fához. Mélységütközővel és pótfogantyúval.',
        gyarto: 'Minta Szerszám Kft., Példa utca 2.', felelos: 'a gyártó · info@minta-szerszam.example', cimke: null
      },
      forras: { gyarto: 'gyártói adatlap', felelos: 'gyártó honlapja' }
    },
    {
      id: 'szivattyu', rovid: 'Szivattyú', nev: 'Kerti locsolószivattyú', ceg: 'Minta Kert Kft.', cim: 'minta-muszaki.example / kerti-locsolo-szivattyu', ikon: 'szivattyu', cimkeRelevans: true,
      elotte: { leiras: 'Kerti szivattyú locsoláshoz.', gyarto: 'Minta Kert Kft., Példa utca 3.', felelos: null, cimke: null },
      utana: {
        leiras: 'Kerti szivattyú locsoláshoz és esővíz átemeléséhez. Kerti tömlőre csatlakoztatható.',
        gyarto: 'Minta Kert Kft., Példa utca 3.', felelos: 'a gyártó · info@minta-kert.example', cimke: 'termékadatlap letölthető (PDF)'
      },
      forras: { leiras: 'gyártói adatlap', felelos: 'gyártó honlapja', cimke: 'gyártó' }
    }
  ]

  var NEZETEK = [
    { id: 'elotte', felirat: 'Előtte' },
    { id: 'mindketto', felirat: 'Mindkettő' },
    { id: 'utana', felirat: 'Utána' }
  ]

  var SZOVEG = { hiany: 'hiányzik', megvan: 'megvan', 'nem-relevans': 'nem releváns ennél a terméknél' }

  /* Az egyszerű ikonok: kitalált termékekhez, egyvonalas rajz. */
  var IKONOK = {
    lampa: 'M8 12h32a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4zM14 32l-4 10M24 32v12M34 32l4 10',
    furo: 'M6 16h20l6 4h8v10h-8l-6 4H6zM14 34l-2 10h8l2-10M40 25h4',
    szivattyu: 'M10 40V22a10 10 0 0 1 20 0v18M6 40h28M30 26h10v8H30M14 22h12'
  }

  var NS = 'http://www.w3.org/2000/svg'

  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  function ikon(nev) {
    var s = document.createElementNS(NS, 'svg')
    s.setAttribute('viewBox', '0 0 48 48')
    s.setAttribute('width', '64')
    s.setAttribute('height', '64')
    s.setAttribute('fill', 'none')
    s.setAttribute('stroke', 'currentColor')
    s.setAttribute('stroke-width', '2.5')
    s.setAttribute('stroke-linecap', 'round')
    s.setAttribute('stroke-linejoin', 'round')
    s.setAttribute('aria-hidden', 'true')
    var p = document.createElementNS(NS, 'path')
    p.setAttribute('d', IKONOK[nev])
    s.appendChild(p)
    return s
  }

  /* A leírás „több egy sornál”, ha legalább két mondatból áll. */
  function mondatok(szoveg) {
    return String(szoveg || '').split(/[.!?]\s+/).filter(function (r) { return r.trim() !== '' }).length
  }

  /* Egy tétel állapota egy oldalon (`oldal`: 'elotte' vagy 'utana'): hiányzik, megvan vagy nem releváns. */
  function allapot(termek, oldal, tetel) {
    if (tetel.id === 'cimke' && !termek.cimkeRelevans) return 'nem-relevans'
    var ertek = termek[oldal][tetel.id]
    if (tetel.id === 'leiras') return mondatok(ertek) >= 2 ? 'megvan' : 'hiany'
    return ertek ? 'megvan' : 'hiany'
  }

  function ellenoriz(termek, oldal) {
    return TETELEK.map(function (t, i) { return { tetel: t, sorszam: i + 1, allapot: allapot(termek, oldal, t) } })
  }

  function szamol(lista, mit) {
    return lista.filter(function (s) { return s.allapot === mit }).length
  }

  function chip(forras) {
    return el('span', 'src', 'Forrás: ' + forras)
  }

  /* A termékoldal egyik változata: az „oldal” maga (kitalált bolt), nem az ellenőrzőlista. */
  function oldalRajz(termek, oldal, lista, cel) {
    cel.textContent = ''
    var a = termek[oldal]
    var valtozott = function (id) { return oldal === 'utana' && a[id] !== termek.elotte[id] && termek.forras[id] }
    var keret = el('div', 'shop-chrome')
    keret.setAttribute('aria-hidden', 'true')
    keret.appendChild(el('i')); keret.appendChild(el('i')); keret.appendChild(el('i'))
    keret.appendChild(el('span', null, termek.cim))
    cel.appendChild(keret)

    var fej = el('div', 'pg')
    var kep = el('div', 'pg-img'); kep.appendChild(ikon(termek.ikon))
    var info = el('div', 'pg-info')
    info.appendChild(el('h3', null, termek.nev))
    var leiras = el('p', 'desc')
    var lSor = lista[3]
    if (lSor.allapot === 'hiany') leiras.appendChild(marker(lSor.sorszam, 'bad'))
    leiras.appendChild(document.createTextNode(a.leiras))
    if (valtozott('leiras')) leiras.appendChild(chip(termek.forras.leiras))
    info.appendChild(leiras)
    fej.appendChild(kep); fej.appendChild(info)
    cel.appendChild(fej)

    var dl = el('dl', 'spec')
    lista.slice(0, 3).forEach(function (s) {
      var sor = el('div', 'row')
      sor.appendChild(el('dt', null, s.tetel.mezo))
      var dd = el('dd')
      if (s.allapot === 'hiany') {
        var g = el('span', 'gap'); g.appendChild(marker(s.sorszam, 'bad')); g.appendChild(document.createTextNode(SZOVEG.hiany)); dd.appendChild(g)
      } else if (s.allapot === 'nem-relevans') {
        dd.appendChild(el('span', 'na', 'nem releváns ennél a terméktípusnál'))
      } else {
        dd.appendChild(document.createTextNode(a[s.tetel.id]))
        if (valtozott(s.tetel.id)) dd.appendChild(chip(termek.forras[s.tetel.id]))
      }
      sor.appendChild(dd)
      dl.appendChild(sor)
    })
    cel.appendChild(dl)
  }

  function marker(sorszam, fajta) {
    var m = el('span', 'n ' + fajta, fajta === 'ok' ? '✓' : fajta === 'na' ? '–' : String(sorszam))
    m.setAttribute('aria-hidden', 'true')
    return m
  }

  function listaRajz(lista, cel) {
    cel.textContent = ''
    lista.forEach(function (s) {
      var li = el('li')
      li.appendChild(marker(s.sorszam, s.allapot === 'hiany' ? 'bad' : s.allapot === 'megvan' ? 'ok' : 'na'))
      var szoveg = el('span')
      szoveg.appendChild(document.createTextNode(s.tetel.lista + ': '))
      szoveg.appendChild(el('b', s.allapot === 'hiany' ? 'bad' : s.allapot === 'megvan' ? 'good' : 'na', SZOVEG[s.allapot]))
      li.appendChild(szoveg)
      cel.appendChild(li)
    })
  }

  var allapotAdat = { termek: TERMEKEK[0].id, nezet: 'mindketto' }

  /* A kapcsolósor egyszer épül (a fókusz így a gombon marad); a kijelölést a `kijelol` frissíti. */
  function segEpit(cel, tetelek, valt) {
    tetelek.forEach(function (t) {
      var b = el('button', null, t.felirat || t.rovid)
      b.type = 'button'
      b.setAttribute('data-id', t.id)
      b.addEventListener('click', function () { valt(t.id) })
      cel.appendChild(b)
    })
  }

  function kijelol(cel, valasztott) {
    Array.prototype.forEach.call(cel.children, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-id') === valasztott ? 'true' : 'false')
    })
  }

  function rajzol(bejelent) {
    var termek = TERMEKEK.filter(function (t) { return t.id === allapotAdat.termek })[0]
    var elotte = ellenoriz(termek, 'elotte')
    var utana = ellenoriz(termek, 'utana')
    var ossz = elotte.filter(function (s) { return s.allapot !== 'nem-relevans' }).length
    var hianyzott = szamol(elotte, 'hiany')
    var marad = szamol(utana, 'hiany')
    document.getElementById('s-ossz').textContent = String(ossz)
    document.getElementById('s-hiany').textContent = String(hianyzott)
    document.getElementById('s-marad').textContent = String(marad)
    oldalRajz(termek, 'elotte', elotte, document.getElementById('shop-elotte'))
    oldalRajz(termek, 'utana', utana, document.getElementById('shop-utana'))
    listaRajz(elotte, document.getElementById('cl-elotte'))
    listaRajz(utana, document.getElementById('cl-utana'))
    var panes = document.getElementById('panes')
    panes.setAttribute('data-nezet', allapotAdat.nezet)
    document.getElementById('pane-elotte').hidden = allapotAdat.nezet === 'utana'
    document.getElementById('pane-utana').hidden = allapotAdat.nezet === 'elotte'
    kijelol(document.getElementById('termekek'), allapotAdat.termek)
    kijelol(document.getElementById('nezetek'), allapotAdat.nezet)
    if (bejelent) {
      document.getElementById('allapot').textContent = termek.nev + ': ' + ossz + ' ellenőrzött tétel, ' + hianyzott + ' hiányzott, a javítás után ' + marad + ' hiányzik.'
    }
  }

  /* Megoszthatóság: ?termek=utvefuro&nezet=utana. A böngésző előzményei nem telnek meg: replaceState. */
  function olvas() {
    var p = new URLSearchParams(window.location.search)
    var t = p.get('termek')
    var n = p.get('nezet')
    if (TERMEKEK.some(function (x) { return x.id === t })) allapotAdat.termek = t
    if (NEZETEK.some(function (x) { return x.id === n })) allapotAdat.nezet = n
  }

  function mentes() {
    try {
      window.history.replaceState(null, '', '?termek=' + allapotAdat.termek + '&nezet=' + allapotAdat.nezet)
    } catch { /* a cím marad, a nézet így is működik */ }
  }

  olvas()
  segEpit(document.getElementById('termekek'), TERMEKEK, function (id) { allapotAdat.termek = id; rajzol(true); mentes() })
  segEpit(document.getElementById('nezetek'), NEZETEK, function (id) { allapotAdat.nezet = id; rajzol(true); mentes() })
  rajzol(false)
  document.getElementById('app').hidden = false
  document.documentElement.classList.add('ready')
})()

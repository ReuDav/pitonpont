/* PitonPont – Érettségi és ágazati: készültségmérő, címkézett típusfeladatok,
   részpontos értékelés, időzített próbaérettségi (dolgozat mód, tutor nélkül). */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo, E = window.PitonErtekelo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var data = window.KIHIVAS_DATA || { tasks: [] };
  var tetelek = [];
  var tetelMap = {};
  data.tasks.forEach(function (t) {
    var tetel = T.bankTetel(t);
    if (!tetel) { return; }
    tetel.task = t;
    tetelek.push(tetel);
    tetelMap[tetel.id] = tetel;
  });

  function ment() { N.ment(state); UI.frissitsSavat(state); }

  var lapok = [
    { id: 'keszultseg', nev: 'Készültségmérő' },
    { id: 'bank', nev: 'Típusfeladatok' },
    { id: 'vizsga', nev: 'Próbaérettségi' }
  ];
  var aktivLap = UI.parameter('tipus') ? 'bank' : (UI.parameter('lap') || 'keszultseg');
  var lapDoboz = el('div', 'lapok');
  lapDoboz.setAttribute('role', 'tablist');
  var tartalom = el('div');
  var fejSav = UI.tanuloSav(state);
  app.appendChild(fejSav);
  app.appendChild(lapDoboz);
  app.appendChild(tartalom);

  function lapRajzol() {
    lapDoboz.textContent = '';
    lapok.forEach(function (l) {
      var b = el('button', '', l.nev);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(l.id === aktivLap));
      b.addEventListener('click', function () {
        aktivLap = l.id;
        if (window.history && window.history.replaceState) { window.history.replaceState(null, '', 'erettsegi.html?lap=' + l.id); }
        lapRajzol();
        tartalom.textContent = '';
        if (l.id === 'keszultseg') { keszultsegRajzol(tartalom); }
        else if (l.id === 'bank') { bankRajzol(tartalom); }
        else { vizsgaRajzol(tartalom); }
      });
      lapDoboz.appendChild(b);
    });
  }

  /* ---------- Készültségmérő ---------- */
  function savos(c, ertek, szoveg) {
    var sor = el('div', 'allapot-pont');
    var bal = el('div', 'ap-szoveg');
    bal.appendChild(el('strong', '', c.nev));
    bal.appendChild(el('div', 'apro', szoveg || (c.kesz + ' / ' + c.osszes + ' feladat · ' + c.pontKesz + ' / ' + c.pontOssz + ' pont')));
    sor.appendChild(bal);
    var jobb = el('div', 'ap-jobb');
    jobb.appendChild(UI.cimke(c.szazalek + '%', c.szazalek >= 70 ? 'cimke-jo' : (c.szazalek > 0 ? 'cimke-kiemelt' : '')));
    sor.appendChild(jobb);
    var sav = el('div', 'ap-sav');
    sav.appendChild(UI.pontSav(c.szazalek, 100));
    sor.appendChild(sav);
    return sor;
  }

  function keszultsegRajzol(szulo) {
    var k = N.keszultseg(state, tetelek);
    var ossz = k.osszesen;
    var kartya = el('section', 'kartya');
    kartya.appendChild(el('h2', '', '🎯 Készültségmérő'));
    kartya.appendChild(el('p', '', 'A készültség a feladatbank eredményeiből számolódik: minden feladat annyi pontot ér, amennyi a vizsgán (2–10 pont). A csillag a 70%-os mastery-kaput jelzi, amely felett egy témakör késznek számít. Előrehaladás: ' + ossz.kesz + ' / ' + ossz.osszes + ' feladat, ' + ossz.pontKesz + ' / ' + ossz.pontOssz + ' pont.'));
    var nagy = el('div', 'eredmeny-sor');
    nagy.appendChild(el('div', 'ar-szam', ossz.szazalek + '%'));
    nagy.appendChild(UI.pontSav(ossz.szazalek, 100));
    kartya.appendChild(nagy);
    if (ossz.kesz === 0) {
      kartya.appendChild(el('p', 'figyelem', 'Még nincs megoldott feladatod a bankból. Kezdd a „Típusfeladatok” fülön egy könnyű feladattal, vagy csináld végig a leckék kihívásait – azok után ez a mérő is nőni fog.'));
    }
    kartya.appendChild(el('h3', '', 'Témakörök'));
    k.temak.forEach(function (c) { kartya.appendChild(savos(c)); });
    kartya.appendChild(el('h3', '', 'Típusfeladatok (gyengeség felül)'));
    var tipusok = k.tipusok.filter(function (c) { return c.osszes > 0; });
    tipusok.forEach(function (c) {
      var s = savos(c);
      var b = UI.btn('Gyakorlás', 'btn btn-small btn-ghost');
      b.addEventListener('click', function () { aktivLap = 'bank'; lapRajzol(); tartalom.textContent = ''; bankRajzol(tartalom, c.nev); });
      s.querySelector('.ap-jobb').appendChild(b);
      kartya.appendChild(s);
    });
    szulo.appendChild(kartya);

    var tipp = el('section', 'kartya kartya-szurke');
    tipp.appendChild(el('h2', '', 'Hogyan működik a pontozás?'));
    tipp.appendChild(el('ul', 'lista-tiszta'));
    ['Minden feladat több tesztből áll: látható és rejtett tesztekből.', 'A részpontszám a teljesített tesztek aránya: pl. 3-ból 2 teszt = a feladat pontjának 66%-a.', 'A látható bukó tesztnél mindig látod a várt és a kapott értéket; a rejtett teszteknél csak a tényt, hogy nem ment át mindegyik.', 'A próbaérettségi 4 feladatból áll, 45 perc alatt, ugyanezzel a pontozással – dolgozat módban a tutor nem használható.'].forEach(function (s) { tipp.appendChild(el('li', '', s)); });
    szulo.appendChild(tipp);
  }

  /* ---------- Típusfeladatok bank ---------- */
  var szuro = { tipus: '', tema: '', lathato: 12 };

  function bankRajzol(szulo, tipus) {
    if (tipus) { szuro.tipus = tipus; szuro.lathato = 12; }
    if (!szuro.tipus && UI.parameter('tipus')) { szuro.tipus = UI.parameter('tipus'); }
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📚 Típusfeladatok címkékkel'));
    k.appendChild(el('p', '', 'A feladatbank ' + tetelek.length + ' feladata mind címkét kapott: témakör, típusfeladat (összegzés, megszámlálás, kiválogatás, maximum kiválasztás, eldöntés, keresés, szótár, fájl, osztály…), nehézség és pontérték. Válassz típust, és gyakorolj célzottan!'));
    if (szuro.tipus) {
      k.appendChild(el('p', '', 'Típus: „' + szuro.tipus + '” – ' + (T.tetelekLeiras[szuro.tipus] || '')));
      if (szuro.tipus === 'Feltétel') { /* ugyanaz */ }
    }
    var cimek = el('div', 'cimke-sor');
    cimek.style.margin = '10px 0';
    var osszTipus = el('button', 'filter-chip', 'Mind (' + tetelek.length + ')');
    osszTipus.type = 'button';
    osszTipus.setAttribute('aria-pressed', String(!szuro.tipus));
    osszTipus.addEventListener('click', function () { szuro.tipus = ''; szuro.lathato = 12; ujra(); });
    cimek.appendChild(osszTipus);
    Object.keys(T.tetelekLeiras).forEach(function (tp) {
      var db = tetelek.filter(function (t) { return t.tipus === tp; }).length;
      if (!db) { return; }
      var b = el('button', 'filter-chip', tp + ' (' + db + ')');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(szuro.tipus === tp));
      b.addEventListener('click', function () { szuro.tipus = tp; szuro.lathato = 12; ujra(); });
      cimek.appendChild(b);
    });
    k.appendChild(cimek);
    var temakSor = el('div', 'cimke-sor');
    var mind = el('button', 'filter-chip', 'Minden témakör');
    mind.type = 'button'; mind.setAttribute('aria-pressed', String(!szuro.tema));
    mind.addEventListener('click', function () { szuro.tema = ''; szuro.lathato = 12; ujra(); });
    temakSor.appendChild(mind);
    T.temaSorrend.forEach(function (tm) {
      var b = el('button', 'filter-chip', tm);
      b.type = 'button'; b.setAttribute('aria-pressed', String(szuro.tema === tm));
      b.addEventListener('click', function () { szuro.tema = tm; szuro.lathato = 12; ujra(); });
      temakSor.appendChild(b);
    });
    k.appendChild(temakSor);
    var listaDoboz = el('div');
    k.appendChild(listaDoboz);
    szulo.appendChild(k);
    ujra();

    function szurt() {
      return tetelek.filter(function (t) {
        if (szuro.tipus && t.tipus !== szuro.tipus) { return false; }
        if (szuro.tema && t.tema !== szuro.tema) { return false; }
        return true;
      }).sort(function (a, b) { return a.pont - b.pont || String(a.task.title).localeCompare(String(b.task.title), 'hu'); });
    }
    function ujra() {
      Array.prototype.forEach.call(cimek.children, function (c) { c.setAttribute('aria-pressed', String((c === osszTipus && !szuro.tipus) || c.textContent.indexOf(szuro.tipus + ' (') === 0 && !!szuro.tipus)); });
      Array.prototype.forEach.call(temakSor.children, function (c) { c.setAttribute('aria-pressed', String((c === mind && !szuro.tema) || (!!szuro.tema && c.textContent === szuro.tema))); });
      listaDoboz.textContent = '';
      var t = szurt();
      if (!t.length) { listaDoboz.appendChild(el('p', 'apro', 'Ebben a szűrésben nincs feladat.')); return; }
      t.slice(0, szuro.lathato).forEach(function (tetel) { listaDoboz.appendChild(feladatKartya(tetel)); });
      if (t.length > szuro.lathato) {
        var tobb = UI.btn('További feladatok (' + (t.length - szuro.lathato) + ')', 'btn btn-small btn-ghost');
        tobb.addEventListener('click', function () { szuro.lathato += 12; ujra(); });
        listaDoboz.appendChild(tobb);
      }
    }
  }

  function bemenetMezo(kezdo, cimkeSzoveg) {
    var d = el('div');
    var c = el('label', 'apro', cimkeSzoveg || 'Bemenet (a minta be van írva, átírhatod)');
    c.style.display = 'block';
    var ta = el('textarea');
    ta.rows = 2;
    ta.value = kezdo || '';
    ta.setAttribute('aria-label', cimkeSzoveg || 'Bemenet');
    ta.style.cssText = 'width:100%;padding:9px 12px;margin:4px 0 8px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
    d.appendChild(c);
    d.appendChild(ta);
    d._mezo = ta;
    return d;
  }

  /* Egy feladat kártyája: összecsukva leírás, kinyitva szerkesztő Futtatás/Ellenőrzés gombokkal. */
  function feladatKartya(tetel) {
    var task = tetel.task;
    var k = el('article', 'kartya');
    k.style.marginTop = '12px';
    var fej = el('div', 'cimke-sor');
    fej.appendChild(UI.cimke(tetel.tema));
    fej.appendChild(UI.cimke(tetel.tipus, 'cimke-kiemelt'));
    fej.appendChild(UI.cimke(tetel.pont + ' pont'));
    fej.appendChild(UI.cimke('Nehézség ' + tetel.nehezseg + '/3'));
    if (state.feladatok[tetel.id] && state.feladatok[tetel.id].megoldva) { fej.appendChild(UI.cimke('✓ Megoldva', 'cimke-jo')); }
    k.appendChild(fej);
    var cim = el('h3', '', task.title);
    cim.style.margin = '8px 0';
    k.appendChild(cim);
    var reszletDoboz = el('div');
    reszletDoboz.hidden = true;
    var nyito = UI.btn('Feladat megnyitása ▾', 'btn btn-small btn-primary');
    nyito.addEventListener('click', function () {
      if (reszletDoboz.hidden) {
        if (!reszletDoboz._kesz) { reszletDoboz.appendChild(munkater(tetel)); reszletDoboz._kesz = true; }
        reszletDoboz.hidden = false;
        nyito.textContent = 'Feladat bezárása ▴';
      } else {
        reszletDoboz.hidden = true;
        nyito.textContent = 'Feladat megnyitása ▾';
      }
    });
    k.appendChild(nyito);
    k.appendChild(reszletDoboz);
    return k;
  }

  /* ---------- Egy feladat munkatere (bank és próbaérettségi) ---------- */
  function feladatLeiras(task) {
    var d = el('div');
    if (task.statement) { var s = el('div'); s.innerHTML = task.statement; d.appendChild(s); }
    if (task.inputSpec) { var i = el('p', 'apro'); i.innerHTML = '<strong>Bemenet:</strong> ' + task.inputSpec; d.appendChild(i); }
    if (task.outputSpec) { var o = el('p', 'apro'); o.innerHTML = '<strong>Kimenet:</strong> ' + task.outputSpec; d.appendChild(o); }
    return d;
  }

  function munkater(tetel, opciok) {
    opciok = opciok || {};
    var task = tetel.task;
    var doboz = el('div');
    doboz.appendChild(feladatLeiras(task));
    if (task.sample) {
      var m = el('div', 'racs racs-2');
      var m1 = el('div', 'viz-panel');
      m1.appendChild(el('h3', '', 'Minta bemenet'));
      m1.appendChild(el('div', 'viz-ertek', task.sample.input ? String(task.sample.input) : '(nincs bemenet)'));
      m.appendChild(m1);
      var m2 = el('div', 'viz-panel');
      m2.appendChild(el('h3', '', 'Minta kimenet'));
      m2.appendChild(el('div', 'viz-ertek', String(task.sample.output || '')));
      m.appendChild(m2);
      doboz.appendChild(m);
    }
    var szerkHely = el('div');
    var editor = window.PitonSzerkeszto.letrehoz(szerkHely, { kod: task.starter || opciok.kezdoKod || '', cim: 'feladat.py', onFuttat: function () { futtat(); } });
    doboz.appendChild(szerkHely);
    var bemenetD = bemenetMezo(task.sample ? task.sample.input : '', 'Bemenet a Futtatáshoz (a minta be van írva)');
    doboz.appendChild(bemenetD);

    var sor = el('div', 'gomb-sor');
    var futtGomb = UI.btn('▶ Futtatás', 'btn btn-ghost');
    var ellGomb = UI.btn(opciok.beadasSzoveg || '✓ Ellenőrzés', 'btn btn-primary');
    sor.appendChild(futtGomb);
    sor.appendChild(ellGomb);
    var kimenet = el('div');
    var eredmeny = el('div');
    eredmeny.setAttribute('aria-live', 'polite');
    doboz.appendChild(sor);
    doboz.appendChild(kimenet);
    doboz.appendChild(eredmeny);

    function futtat() {
      futtGomb.disabled = true;
      kimenet.textContent = '';
      kimenet.appendChild(el('p', 'apro', 'Fut…'));
      window.PitonFut.run(editor.ertek(), bemenetD._mezo.value, { idokorlat: 3 }).then(function (r) {
        futtGomb.disabled = false;
        kimenet.textContent = '';
        if (r.error) {
          editor.hibasSor(r.error.line || 0);
          kimenet.appendChild(UI.hibaDoboz(r.error, { kod: editor.ertek(), valtozok: r.error.valtozok || [] }));
        } else {
          editor.hibasSor(0);
          kimenet.appendChild(el('p', 'apro', 'Kimenet:'));
          kimenet.appendChild(el('pre', 'kod-blokk', r.output === '' ? '(a program nem írt ki semmit)' : r.output));
        }
      }).catch(function (hiba) {
        futtGomb.disabled = false;
        kimenet.textContent = '';
        kimenet.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
      });
    }

    function ellenoriz() {
      ellGomb.disabled = true;
      futtGomb.disabled = true;
      eredmeny.textContent = '';
      eredmeny.appendChild(el('p', 'apro', 'Tesztek futtatása… (első alkalommal a Python betöltése 2–5 másodperc lehet)'));
      var kod = editor.ertek();
      window.PitonFut.tests(kod, tetel.tesztek, { idokorlat: 2, osszIdo: 6 }).then(function (eredmenyek) {
        var ertek = E.ertekel(tetel.tesztek, eredmenyek, { maxPont: tetel.pont });
        var hibak = [];
        var elsoHiba = null;
        eredmenyek.forEach(function (r) { if (r.hiba) { hibak.push(r.hiba.type); if (!elsoHiba) { elsoHiba = r.hiba; } } });
        var feladatId = opciok.vizsga ? ('vizsga:' + tetel.id) : tetel.id;
        var marVolt = !!(state.feladatok[feladatId] && state.feladatok[feladatId].megoldva);
        var xpErtek = opciok.vizsga ? 0 : E.xp({ nehezseg: tetel.nehezseg, ujra: marVolt });
        var r = N.kiserletRogzit(state, {
          feladatId: feladatId, siker: ertek.sikeres, reszpont: ertek.reszpont, hibak: hibak,
          tippek: 0, tutorKorok: 0, xp: xpErtek, forras: opciok.vizsga ? 'vizsga' : 'bank',
          tagek: { tema: tetel.tema, tipus: tetel.tipus }
        });
        ment();
        eredmeny.textContent = '';
        eredmeny.appendChild(UI.tesztekDoboz(ertek));
        if (elsoHiba) {
          editor.hibasSor(elsoHiba.line || 0);
          eredmeny.appendChild(UI.hibaDoboz(elsoHiba, { kod: kod, valtozok: elsoHiba.valtozok || [] }));
        }
        var pontSor = el('div', 'eredmeny-sor');
        pontSor.appendChild(el('strong', '', 'Pont: ' + ertek.pont + ' / ' + ertek.maxPont + ' (' + ertek.szazalek + '%)'));
        pontSor.appendChild(UI.pontSav(ertek.szazalek, 100));
        eredmeny.appendChild(pontSor);
        if (!opciok.vizsga && ertek.sikeres) {
          var jut = r.xp > 0 ? ('+' + r.xp + ' XP') : 'Ismétlés – XP nem jár érte.';
          var s = el('p', 'siker', '🎉 Megoldva! ' + jut + ' A feladat bekerült a készültségmérőbe.');
          if (r.ujJelvenyek && r.ujJelvenyek.length) { s.appendChild(document.createTextNode(' Új jelvény: ' + r.ujJelvenyek.map(function (j) { return (T.jelvenyek[j] && T.jelvenyek[j].nev) || j; }).join(', '))); }
          eredmeny.appendChild(s);
        }
        ellGomb.disabled = false;
        futtGomb.disabled = false;
        if (opciok.vizsga && opciok.onBeadas) {
          opciok.onBeadas(tetel, ertek, kod);
        }
      }).catch(function (hiba) {
        ellGomb.disabled = false;
        futtGomb.disabled = false;
        eredmeny.textContent = '';
        eredmeny.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
      });
    }
    futtGomb.addEventListener('click', futtat);
    ellGomb.addEventListener('click', ellenoriz);
    doboz._bead = ellenoriz;
    doboz._kod = function () { return editor.ertek(); };
    doboz._lezer = function () { ellGomb.disabled = true; futtGomb.disabled = true; };
    return doboz;
  }

  /* ---------- Próbaérettségi ---------- */
  var vizsgaAllapot = null;
  var oraId = null;

  function jegy(szazalek) {
    if (szazalek >= 90) { return '5 (jeles)'; }
    if (szazalek >= 75) { return '4 (jó)'; }
    if (szazalek >= 60) { return '3 (közepes)'; }
    if (szazalek >= 40) { return '2 (elégséges)'; }
    return '1 (elégtelen)';
  }

  function vizsgaTetelValogatas() {
    var seed = 0;
    var ma = N.mai();
    for (var i = 0; i < ma.length; i++) { seed = (seed * 31 + ma.charCodeAt(i)) >>> 0; }
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var agazati = tetelek.filter(function (t) { return t.forras === 'bank' && t.nehezseg === 3; });
    var tobbi = tetelek.filter(function (t) { return t.nehezseg <= 2; });
    function kever(lista) {
      var a = lista.slice();
      for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)); var t = a[j]; a[j] = a[k]; a[k] = t; }
      return a;
    }
    var valasztott = [];
    var hasznaltTipus = {};
    kever(agazati).forEach(function (t) {
      if (valasztott.length < 2 && !hasznaltTipus[t.tipus]) { valasztott.push(t); hasznaltTipus[t.tipus] = 1; }
    });
    kever(tobbi).forEach(function (t) {
      if (valasztott.length < T.vizsga.feladatszam && !hasznaltTipus[t.tipus]) { valasztott.push(t); hasznaltTipus[t.tipus] = 1; }
    });
    kever(tobbi).forEach(function (t) {
      if (valasztott.length < T.vizsga.feladatszam) { valasztott.push(t); }
    });
    return valasztott.slice(0, T.vizsga.feladatszam);
  }

  function vizsgaRajzol(szulo) {
    if (oraId) { clearInterval(oraId); oraId = null; }
    if (vizsgaAllapot && vizsgaAllapot.kesz) { vizsgaOsszegzes(szulo); return; }
    if (vizsgaAllapot) { vizsgaFutas(szulo); return; }
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '⏱️ Próbaérettségi stopperrel'));
    k.appendChild(el('p', '', T.vizsga.leiras));
    k.appendChild(el('ul', 'lista-tiszta'));
    ['A feladatsor ' + T.vizsga.feladatszam + ' feladatból áll, a feladatok a feladatbankból, típusonként változatosan válogatva jönnek.', 'Idő: ' + T.vizsga.idoPerc + ' perc. Az idő lejártával a feladatsor automatikusan lezárul.', 'Feladatonként lehet Futtatás (kipróbálás) és Beadás (értékelés). A beadott feladat pontja a tesztek aránya szerint részpontos.', 'Dolgozat mód: a tutor nem használható, és a leckék tipp-létra sem érhető el. Ez a valódi vizsgahelyzetet gyakorolja.', 'A próbaérettségi eredménye bekerül a haladásodba, és a „Vizsgaéles” jelvényt is megkaphatod.'].forEach(function (s) { k.appendChild(el('li', '', s)); });
    var gomb = UI.btn('Próbaérettségi indítása (' + T.vizsga.feladatszam + ' feladat, ' + T.vizsga.idoPerc + ' perc)', 'btn btn-primary btn-nagy');
    gomb.style.marginTop = '12px';
    gomb.addEventListener('click', function () {
      var t = vizsgaTetelValogatas();
      vizsgaAllapot = { tetelek: t, kezdo: Date.now(), hatarido: Date.now() + T.vizsga.idoPerc * 60000, eredmenyek: {}, munka: {}, kesz: false };
      szulo.textContent = '';
      vizsgaFutas(szulo);
    });
    k.appendChild(gomb);
    szulo.appendChild(k);
  }

  function vizsgaFutas(szulo) {
    var v = vizsgaAllapot;
    var k = el('section', 'kartya');
    var fej = el('div', 'eredmeny-sor');
    fej.appendChild(el('h2', '', '⏱️ Próbaérettségi'));
    fej.lastChild.style.margin = '0';
    fej.lastChild.style.flex = '1 1 auto';
    var ora = el('strong', '', '45:00');
    ora.style.fontFamily = 'var(--mono)';
    ora.style.fontSize = '1.3rem';
    ora.setAttribute('role', 'timer');
    ora.setAttribute('aria-label', 'Hátralévő idő');
    fej.appendChild(ora);
    var leadGomb = UI.btn('Feladatsor leadása', 'btn btn-primary');
    fej.appendChild(leadGomb);
    k.appendChild(fej);
    k.appendChild(el('p', 'figyelem', 'Dolgozat mód: a tutor nem használható, a tipp-létra nem elérhető. Az órát ne töltsd újra, mert a feladatsor újraindul!'));
    szulo.textContent = '';
    szulo.appendChild(k);

    v.tetelek.forEach(function (tetel, idx) {
      var fk = el('article', 'kartya');
      fk.style.marginTop = '14px';
      var cimek = el('div', 'cimke-sor');
      cimek.appendChild(UI.cimke((idx + 1) + '. feladat', 'cimke-kiemelt'));
      cimek.appendChild(UI.cimke(tetel.tema));
      cimek.appendChild(UI.cimke(tetel.tipus));
      cimek.appendChild(UI.cimke(tetel.pont + ' pont'));
      fk.appendChild(cimek);
      var cim = el('h3', '', tetel.task.title);
      cim.style.margin = '8px 0';
      fk.appendChild(cim);
      var allapotJel = UI.cimke('Nincs beadva');
      fk.appendChild(allapotJel);
      var mk = munkater(tetel, {
        vizsga: true, beadasSzoveg: '📤 Beadás',
        onBeadas: function (t2, ertek) {
          v.eredmenyek[t2.id] = { pont: ertek.pont, maxPont: ertek.maxPont, szazalek: ertek.szazalek, atment: ertek.atment, osszes: ertek.osszes, tema: t2.tema, tipus: t2.tipus, cim: t2.task.title };
          allapotJel.textContent = 'Beadva: ' + ertek.pont + ' / ' + ertek.maxPont + ' pont';
          allapotJel.className = 'cimke ' + (ertek.sikeres ? 'cimke-jo' : 'cimke-kiemelt');
          try { mk._lezer(); } catch (e) { /* és */ }
        }
      });
      fk.appendChild(mk);
      v.munka[tetel.id] = mk;
      k.appendChild(fk);
    });

    function frissitOra() {
      var marad = Math.max(0, v.hatarido - Date.now());
      var mp = Math.floor(marad / 1000);
      ora.textContent = E.idoFormaz(mp);
      if (mp <= 300) { ora.style.color = 'var(--bad)'; }
      if (marad <= 0) { clearInterval(oraId); oraId = null; vizsgaLead(szulo); }
    }
    frissitOra();
    oraId = setInterval(frissitOra, 1000);
    leadGomb.addEventListener('click', function () { vizsgaLead(szulo); });
  }

  function vizsgaLead(szulo) {
    var v = vizsgaAllapot;
    if (!v || v.kesz) { return; }
    if (oraId) { clearInterval(oraId); oraId = null; }
    Object.keys(v.munka).forEach(function (id) { try { v.munka[id]._lezer(); } catch (e) { /* és */ } });
    v.kesz = true;
    v.befejezes = Date.now();
    v.elteltMp = Math.round((v.befejezes - v.kezdo) / 1000);
    szulo.textContent = '';
    vizsgaOsszegzes(szulo);
  }

  function vizsgaOsszegzes(szulo) {
    var v = vizsgaAllapot;
    var elert = 0, max = 0;
    v.tetelek.forEach(function (t) { max += t.pont; if (v.eredmenyek[t.id]) { elert += v.eredmenyek[t.id].pont; } });
    var szaz = max ? Math.round(elert / max * 100) : 0;
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📋 Próbaérettségi eredménye'));
    var nagy = el('div', 'eredmeny-sor');
    nagy.appendChild(el('div', 'ar-szam', elert + ' / ' + max + ' pont'));
    nagy.appendChild(UI.pontSav(szaz, 100));
    nagy.appendChild(el('strong', '', szaz + '% · Jegy: ' + jegy(szaz)));
    k.appendChild(nagy);
    k.appendChild(el('p', 'apro', 'Felhasznált idő: ' + E.idoFormaz(v.elteltMp) + ' a ' + T.vizsga.idoPerc + ' percből. A részpontszám feladatonként a teljesített tesztek aránya.'));
    var tabla = el('table', 'tanulas-tabla');
    var thead = el('thead');
    var hr = el('tr');
    ['Feladat', 'Típus', 'Pont', 'Teszt'].forEach(function (s) { hr.appendChild(el('th', '', s)); });
    thead.appendChild(hr);
    tabla.appendChild(thead);
    var tbody = el('tbody');
    v.tetelek.forEach(function (t) {
      var r = v.eredmenyek[t.id];
      var tr = el('tr');
      tr.appendChild(el('td', '', t.task.title));
      tr.appendChild(el('td', '', t.tipus));
      tr.appendChild(el('td', '', r ? (r.pont + ' / ' + r.maxPont) : '0 / ' + t.pont + ' (nem beadva)'));
      tr.appendChild(el('td', '', r ? (r.atment + ' / ' + r.osszes) : '–'));
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    var tw = el('div', 'tabla-wrap');
    tw.appendChild(tabla);
    k.appendChild(tw);
    k.appendChild(el('p', '', 'A feladatsor eredménye bekerült a haladásodba. A készültségmérő a Készültség fülön mutatja, melyik témakörben erősödtél.'));
    var sor = el('div', 'gomb-sor');
    var uj = UI.btn('Új próbaérettségi', 'btn btn-primary');
    uj.addEventListener('click', function () { vizsgaAllapot = null; szulo.textContent = ''; vizsgaRajzol(szulo); });
    sor.appendChild(uj);
    var kesz = UI.btn('Készültségmérő megtekintése', 'btn btn-ghost');
    kesz.addEventListener('click', function () { aktivLap = 'keszultseg'; lapRajzol(); tartalom.textContent = ''; keszultsegRajzol(tartalom); });
    sor.appendChild(kesz);
    k.appendChild(sor);
    szulo.appendChild(k);
  }

  lapRajzol();
  tartalom.textContent = '';
  if (aktivLap === 'keszultseg') { keszultsegRajzol(tartalom); }
  else if (aktivLap === 'bank') { bankRajzol(tartalom); }
  else { vizsgaRajzol(tartalom); }
}());

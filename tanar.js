/* PitonPont – tanári dashboard: osztály, tanulói eredmények importja, feladatkiadás,
   elakadás-követés típushibák szerint, osztályliga, dolgozat mód, CSV-export.
   Minden adat a tanár saját böngészőjében marad (nincs backend). */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var el = UI.el;
  var app = document.getElementById('app');
  var KULCS = 'pitonpont-tanar-v1';
  var state = N.betolt();
  var tanar = betolt();

  function betolt() {
    try {
      var nyers = JSON.parse(localStorage.getItem(KULCS) || 'null');
      if (nyers && typeof nyers === 'object') { return nyers; }
    } catch (e) { /* és */ }
    return { osztalyok: [], aktiv: '', feladatok: [], beallitas: { tutorMod: state.beallitasok.tutorMod || 'teljes' } };
  }
  function ment() { try { localStorage.setItem(KULCS, JSON.stringify(tanar)); } catch (e) { /* és */ } }
  function aktivOsztaly() {
    for (var i = 0; i < tanar.osztalyok.length; i++) { if (tanar.osztalyok[i].id === tanar.aktiv) { return tanar.osztalyok[i]; } }
    return tanar.osztalyok[0] || null;
  }

  app.appendChild(UI.tanuloSav(state));

  var doboz = el('div');
  app.appendChild(doboz);

  function kodGeneral(nev) {
    var alap = String(nev || 'OSZT').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'OSZ';
    var szam = String(Math.floor(100 + Math.random() * 900));
    return alap + szam;
  }

  function diakBeallit(nyers, osztaly) {
    var s = N.importal(JSON.stringify(nyers));
    if (!s) { return null; }
    var leckeDb = Object.keys(s.leckek || {}).filter(function (k) { return s.leckek[k].kesz; }).length;
    var megoldott = N.megoldottDb(s);
    var legjobbHiba = Object.keys(s.hibaprofil || {}).sort(function (a, b) { return s.hibaprofil[b] - s.hibaprofil[a]; })[0] || '';
    return {
      nev: s.nev || 'Névtelen tanuló',
      xp: Number(s.xp) || 0,
      szint: N.szintAllapot(s.xp).nev,
      leckek: leckeDb,
      megoldott: megoldott,
      probalkozasok: (s.kiserletek || []).length,
      legjobbHiba: legjobbHiba,
      hibaprofil: s.hibaprofil || {},
      srs: Object.keys(s.srs || {}).length,
      streak: (s.streak && s.streak.aktualis) || 0,
      osztalyKod: (s.beallitasok && s.beallitasok.osztalyKod) || '',
      forras: 'import'
    };
  }

  function mintaDiakok() {
    var nevek = ['Anna', 'Bence', 'Csilla', 'Dávid', 'Emma', 'Ferenc'];
    var hibak = ['IdokorlatError', 'IndentationError', 'NameError', 'KeyError', 'TypeError', 'IndexError'];
    return nevek.map(function (nev, i) {
      var xp = [120, 245, 80, 310, 160, 55][i];
      var hp = {};
      hp[hibak[i]] = 2 + i;
      if (i % 2 === 0) { hp[hibak[(i + 1) % hibak.length]] = 1; }
      return {
        nev: nev + ' (minta)', xp: xp, szint: N.szintAllapot(xp).nev,
        leckek: [2, 4, 1, 5, 3, 1][i], megoldott: [3, 7, 1, 9, 4, 1][i],
        probalkozasok: [9, 14, 5, 18, 8, 4][i], legjobbHiba: hibak[i], hibaprofil: hp,
        srs: [3, 6, 1, 8, 4, 1][i], streak: [3, 6, 1, 9, 4, 1][i], osztalyKod: '', forras: 'minta'
      };
    });
  }

  /* ---------- Osztályok ---------- */
  function osztalyokRajzol(szulo) {
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🏫 Osztályok'));
    k.appendChild(el('p', 'apro', 'Hozz létre egy osztályt, add meg a kódját a tanulóknak, ők a Tanulási központban a „Profil és adatok” résznél beírhatják. A tanulók a saját haladásukat a „Haladás exportálása” gombbal .json fájlba mentik, te itt importálod – így nem kell szerver és nem kerül személyes adat sehova.'));
    var sor = el('div', 'gomb-sor');
    var nevIn = el('input');
    nevIn.type = 'text';
    nevIn.placeholder = 'Osztály neve (pl. 9.A informatika)';
    nevIn.setAttribute('aria-label', 'Osztály neve');
    nevIn.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);flex:1 1 220px;';
    var letrehoz = UI.btn('Osztály létrehozása', 'btn btn-primary');
    letrehoz.addEventListener('click', function () {
      var nev = nevIn.value.trim() || 'Névtelen osztály';
      var o = { id: 'o' + Date.now(), nev: nev, kod: kodGeneral(nev), diakok: [], letrehozva: N.mai() };
      tanar.osztalyok.push(o);
      tanar.aktiv = o.id;
      ment();
      UI.toast('Osztály létrehozva. Kód: ' + o.kod);
      rajzol();
    });
    sor.appendChild(nevIn); sor.appendChild(letrehoz);
    k.appendChild(sor);
    var valaszto = el('div', 'cimke-sor');
    valaszto.style.marginTop = '10px';
    tanar.osztalyok.forEach(function (o) {
      var b = el('button', 'filter-chip', o.nev + ' (' + o.diakok.length + ' diák) · ' + o.kod);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(aktivOsztaly() && aktivOsztaly().id === o.id));
      b.addEventListener('click', function () { tanar.aktiv = o.id; ment(); rajzol(); });
      valaszto.appendChild(b);
    });
    k.appendChild(valaszto);
    szulo.appendChild(k);
  }

  /* ---------- Import ---------- */
  function importRajzol(szulo) {
    var o = aktivOsztaly();
    var k = el('section', 'kartya kartya-szurke');
    k.appendChild(el('h2', '', '📥 Tanulói eredmények importálása'));
    if (!o) { k.appendChild(el('p', 'figyelem', 'Előbb hozz létre egy osztályt!')); szulo.appendChild(k); return; }
    k.appendChild(el('p', '', 'Válaszd ki a tanulók által exportált .json fájlokat (többet is egyszerre). Az import a becenévhez kötött adatokat olvassa: XP, kész leckék, megoldott feladatok, típushibák. Ha egy tanuló osztálykódja nem egyezik, a kérdezést követően mégis hozzáadható.'));
    var sor = el('div', 'gomb-sor');
    var fajl = el('input');
    fajl.type = 'file';
    fajl.accept = '.json,application/json';
    fajl.multiple = true;
    fajl.setAttribute('aria-label', 'Tanulói exportfájlok');
    fajl.style.cssText = 'min-height:44px;';
    var minta = UI.btn('Minta osztály betöltése (6 kitalált diák)', 'btn btn-ghost');
    minta.addEventListener('click', function () {
      mintaDiakok().forEach(function (d) {
        o.diakok = o.diakok.filter(function (x) { return x.nev !== d.nev; });
        o.diakok.push(d);
      });
      ment();
      UI.toast('Mintaadatok betöltve – ezek kitalált diákok, nem valódi eredmények.');
      rajzol();
    });
    fajl.addEventListener('change', function () {
      var fajlok = Array.prototype.slice.call(fajl.files || []);
      if (!fajlok.length) { return; }
      var db = 0, kihagyott = 0;
      var i = 0;
      function kovetkezo() {
        if (i >= fajlok.length) {
          ment();
          UI.toast(db + ' tanuló importálva' + (kihagyott ? ', ' + kihagyott + ' kihagyva' : '') + '.');
          rajzol();
          return;
        }
        var f = fajlok[i++];
        var olvaso = new FileReader();
        olvaso.onload = function () {
          var nyers = null;
          try { nyers = JSON.parse(String(olvaso.result || '')); } catch (e) { nyers = null; }
          var d = nyers ? diakBeallit(nyers, o) : null;
          if (!d) { kihagyott += 1; kovetkezo(); return; }
          if (d.osztalyKod && d.osztalyKod.toUpperCase() !== o.kod && !window.confirm(d.nev + ' osztálykódja (' + d.osztalyKod + ') nem egyezik ezzel: ' + o.kod + '. Mégis hozzáadod?')) {
            kihagyott += 1; kovetkezo(); return;
          }
          o.diakok = o.diakok.filter(function (x) { return x.nev !== d.nev; });
          o.diakok.push(d);
          db += 1;
          kovetkezo();
        };
        olvaso.readAsText(f);
      }
      kovetkezo();
    });
    sor.appendChild(fajl); sor.appendChild(minta);
    k.appendChild(sor);
    szulo.appendChild(k);
  }

  /* ---------- Dashboard ---------- */
  function liga(diakok) {
    return diakok.slice().sort(function (a, b) { return b.xp - a.xp || a.nev.localeCompare(b.nev, 'hu'); });
  }

  function dashboardRajzol(szulo) {
    var o = aktivOsztaly();
    if (!o) { return; }
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📊 ' + o.nev + ' – áttekintés'));
    k.appendChild(el('p', '', 'Osztálykód: ' + o.kod + ' · ' + o.diakok.length + ' tanuló · létrehozva: ' + UI.datum(o.letrehozva)));
    if (!o.diakok.length) {
      k.appendChild(el('p', 'figyelem', 'Még nincs tanuló az osztályban. Importálj exportfájlokat, vagy tölts be mintaadatokat a fenti szekcióban.'));
      szulo.appendChild(k);
      return;
    }
    var diakok = liga(o.diakok);
    var atlagXp = Math.round(diakok.reduce(function (s, d) { return s + d.xp; }, 0) / diakok.length);
    var osszFeladat = diakok.reduce(function (s, d) { return s + d.megoldott; }, 0);
    var racs = el('div', 'racs racs-3');
    [['Átlag XP', atlagXp], ['Összes megoldott feladat', osszFeladat], ['Osztálylétszám', diakok.length]].forEach(function (p) {
      var mk = el('div', 'kartya kartya-szurke');
      mk.appendChild(el('div', 'ar-szam', String(p[1])));
      mk.appendChild(el('div', 'apro', p[0]));
      racs.appendChild(mk);
    });
    k.appendChild(racs);
    szulo.appendChild(k);

    /* Osztályliga */
    var ligaK = el('section', 'kartya');
    ligaK.appendChild(el('h2', '', '🏆 Osztályliga (XP szerint)'));
    ligaK.appendChild(el('p', 'apro', 'A liga csak pozitív: nincs kiesés és nincs büntetés a lista végén. Mindenki a saját korábbi eredményéhez képest fejlődik.'));
    var tw = el('div', 'tabla-wrap');
    var t = el('table', 'tanulas-tabla');
    var th = el('thead');
    var tr = el('tr');
    ['#', 'Tanuló', 'Szint', 'XP', 'Kész lecke', 'Megoldott feladat', 'Próbálkozás', 'Leggyakoribb hibája'].forEach(function (s) { tr.appendChild(el('th', '', s)); });
    th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    diakok.forEach(function (d, i) {
      var r = el('tr');
      r.appendChild(el('td', '', (i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : '') + (i + 1) + '.'));
      r.appendChild(el('td', '', d.nev));
      r.appendChild(el('td', '', d.szint));
      r.appendChild(el('td', '', String(d.xp)));
      r.appendChild(el('td', '', String(d.leckek)));
      r.appendChild(el('td', '', String(d.megoldott)));
      r.appendChild(el('td', '', String(d.probalkozasok)));
      r.appendChild(el('td', '', d.legjobbHiba || '–'));
      tb.appendChild(r);
    });
    t.appendChild(tb);
    tw.appendChild(t);
    ligaK.appendChild(tw);
    szulo.appendChild(ligaK);

    /* Elakadás-követés */
    var elakad = el('section', 'kartya');
    elakad.appendChild(el('h2', '', '🧭 Elakadás-követés'));
    var ossz = {};
    o.diakok.forEach(function (d) {
      Object.keys(d.hibaprofil || {}).forEach(function (h) { ossz[h] = (ossz[h] || 0) + d.hibaprofil[h]; });
    });
    var rendezett = Object.keys(ossz).sort(function (a, b) { return ossz[b] - ossz[a]; });
    if (!rendezett.length) {
      elakad.appendChild(el('p', 'apro', 'Még nincs hibarekord a diákoknál.'));
    } else {
      elakad.appendChild(el('p', '', 'A típushibák a legutóbbi próbálkozásokból származnak. A tanár itt látja, kinél mi ismétlődik – nem csak pontszámot, hanem tévképzetet is.'));
      rendezett.forEach(function (h) {
        var erintett = o.diakok.filter(function (d) { return (d.hibaprofil || {})[h]; }).map(function (d) { return d.nev; });
        var sor = el('div', 'allapot-pont');
        sor.appendChild(el('strong', '', h));
        sor.appendChild(el('span', 'apro', ossz[h] + ' találat · ' + erintett.length + ' diák: ' + erintett.slice(0, 5).join(', ') + (erintett.length > 5 ? '…' : '')));
        var tp = { SyntaxError: 'Feltétel', IndentationError: 'Ciklus', NameError: 'Beolvasás', TypeError: 'Beolvasás', ValueError: 'Beolvasás', ZeroDivisionError: 'Számolás', IndexError: 'Lista', KeyError: 'Szótár', IdokorlatError: 'Ciklus' }[h];
        if (tp) {
          var link = UI.link('Gyakorlás: ' + tp + ' →', 'erettsegi.html?tipus=' + encodeURIComponent(tp), 'btn btn-small btn-ghost');
          link.style.marginLeft = 'auto';
          sor.appendChild(link);
        }
        elakad.appendChild(sor);
      });
      elakad.appendChild(el('p', 'figyelem', 'Javaslat a következő órára: a legfelső típushibához tartozó típusfeladatokat gyakoroljuk (a fenti linkek a megfelelő szűréssel nyitják az Érettségi oldalt).'));
    }
    szulo.appendChild(elakad);

    /* CSV export */
    var csvK = el('section', 'kartya kartya-szurke');
    csvK.appendChild(el('h2', '', '⬇ Exportálás'));
    csvK.appendChild(el('p', 'apro', 'Tanulónkénti eredmények CSV-ben (pontosvesszővel elválasztva, UTF-8 BOM-mal – magyar Excelben is jól nyílik).'));
    var csvGomb = UI.btn('Tanulói eredmények letöltése (.csv)', 'btn btn-primary');
    csvGomb.addEventListener('click', function () {
      var fej = ['Név', 'Szint', 'XP', 'Kész lecke', 'Megoldott feladat', 'Próbálkozások', 'Leggyakoribb hiba', 'Sorozat (nap)', 'Hibabank kártyák'];
      var sorok = [fej.join(';')];
      diakok.forEach(function (d) {
        sorok.push([d.nev, d.szint, d.xp, d.leckek, d.megoldott, d.probalkozasok, d.legjobbHiba, d.streak, d.srs].map(function (x) { return '"' + String(x === undefined || x === null ? '' : x).replace(/"/g, '""') + '"'; }).join(';'));
      });
      var blob = new Blob(['\ufeff' + sorok.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pitonpont-' + o.nev.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
    });
    csvK.appendChild(csvGomb);
    szulo.appendChild(csvK);
  }

  /* ---------- Feladatkiadás ---------- */
  function kiadasRajzol(szulo) {
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📌 Feladatkiadás'));
    k.appendChild(el('p', 'apro', 'Válassz leckét vagy mintaprojektet, és add meg a határidőt. A kiadás a tanár gépén tárolódik; a „Kiadás szövegének másolása” gombbal a tanulóknak is átadhatod (pl. osztálycsoportban).'));
    var sor = el('div', 'gomb-sor');
    var valaszto = el('select');
    valaszto.setAttribute('aria-label', 'Kiadandó lecke vagy projekt');
    valaszto.style.cssText = 'min-height:44px;padding:8px 10px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;background:var(--surface);color:var(--ink);';
    (window.PITON_LECKÉK || []).forEach(function (l) {
      var o = el('option', '', 'Lecke: ' + l.cim);
      o.value = 'lecke:' + l.id;
      valaszto.appendChild(o);
    });
    T.projektek.forEach(function (p) {
      var o = el('option', '', 'Projekt: ' + p.cim);
      o.value = 'projekt:' + p.id;
      valaszto.appendChild(o);
    });
    var datumIn = el('input');
    datumIn.type = 'date';
    datumIn.setAttribute('aria-label', 'Határidő');
    datumIn.style.cssText = 'min-height:44px;padding:8px 10px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;background:var(--surface);color:var(--ink);';
    var kiad = UI.btn('Kiadás hozzáadása', 'btn btn-primary');
    kiad.addEventListener('click', function () {
      var szoveg = valaszto.options[valaszto.selectedIndex].text;
      tanar.feladatok.push({ id: 'kiadas' + Date.now(), mit: valaszto.value, szoveg: szoveg, hatarido: datumIn.value || '', datum: N.mai() });
      ment();
      rajzol();
    });
    sor.appendChild(valaszto); sor.appendChild(datumIn); sor.appendChild(kiad);
    k.appendChild(sor);
    if (tanar.feladatok.length) {
      var lista = el('ul', 'lista-tiszta');
      tanar.feladatok.slice().reverse().forEach(function (f) {
        var li = el('li');
        li.appendChild(el('strong', '', f.szoveg));
        li.appendChild(el('span', 'apro', ' · kiadva: ' + UI.datum(f.datum) + (f.hatarido ? ' · határidő: ' + UI.datum(f.hatarido) : '')));
        var torol = UI.btn('Törlés', 'btn btn-small btn-veszely');
        torol.style.marginLeft = '8px';
        torol.addEventListener('click', function () { tanar.feladatok = tanar.feladatok.filter(function (x) { return x.id !== f.id; }); ment(); rajzol(); });
        li.appendChild(torol);
        lista.appendChild(li);
      });
      k.appendChild(lista);
      var masol = UI.btn('Kiadás szövegének másolása', 'btn btn-ghost');
      masol.addEventListener('click', function () {
        var szoveg = 'PitonPont házi feladat:\n' + tanar.feladatok.map(function (f) { return '– ' + f.szoveg + (f.hatarido ? ' (határidő: ' + f.hatarido + ')' : ''); }).join('\n') + '\nNyisd meg: https://pithon.hu/tanul.html';
        if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(szoveg).then(function () { UI.toast('Kiadás szövege a vágólapra másolva'); }, function () { window.prompt('Másold ki:', szoveg); }); }
        else { window.prompt('Másold ki:', szoveg); }
      });
      k.appendChild(masol);
    }
    szulo.appendChild(k);
  }

  /* ---------- Dolgozat mód ---------- */
  function modRajzol(szulo) {
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🔒 Dolgozat mód és tutor-beállítás'));
    k.appendChild(el('p', '', 'A beállítás ezen a gépen érvényes a saját tanulói profilodra (és a tanulók saját profiljukban ugyanígy állíthatják). Dolgozat módban a tutor nem válaszol, a leckék tipp-létraja nem jelenik meg – így a tanuló önállóan dolgozik.'));
    var sor = el('div', 'gomb-sor');
    [['teljes', 'Teljes tutor'], ['hint', 'Csak tipp-létra'], ['kikapcsolva', 'Dolgozat mód (tutor ki)']].forEach(function (m) {
      var b = UI.btn(m[1], 'btn btn-small ' + ((state.beallitasok.tutorMod || 'teljes') === m[0] ? 'btn-primary' : 'btn-ghost'));
      b.addEventListener('click', function () {
        state.beallitasok.tutorMod = m[0];
        N.ment(state);
        tanar.beallitas.tutorMod = m[0];
        ment();
        UI.frissitsSavat(state);
        UI.toast('Beállítva: ' + m[1]);
        rajzol();
      });
      sor.appendChild(b);
    });
    k.appendChild(sor);
    var kv = N.tutorKvota(state);
    k.appendChild(el('p', 'apro', 'Jelenlegi beállítás: ' + (state.beallitasok.tutorMod || 'teljes') + ' · mai tutor-keret: ' + kv.hasznalt + '/' + kv.limit + '.'));
    szulo.appendChild(k);
  }

  function rajzol() {
    doboz.textContent = '';
    osztalyokRajzol(doboz);
    importRajzol(doboz);
    dashboardRajzol(doboz);
    kiadasRajzol(doboz);
    modRajzol(doboz);
  }
  rajzol();
}());

/* PitonPont – gyakorlás: hibabank (SRS), mikroleckék, célzott gyakorlás. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var utolso = N.mai();

  function ment() { N.ment(state); UI.frissitsSavat(state); }
  app.appendChild(UI.tanuloSav(state));

  var lapok = [{ id: 'ma', nev: 'Mai ismétlés' }, { id: 'mikro', nev: 'Mikroleckék' }, { id: 'celzott', nev: 'Célzott gyakorlás' }];
  var aktiv = (UI.parameter('lap') || 'ma');
  if (window.location.hash === '#celzott') { aktiv = 'celzott'; }
  var lapDoboz = el('div', 'lapok');
  lapDoboz.setAttribute('role', 'tablist');
  var tartalom = el('div');
  app.appendChild(lapDoboz);
  app.appendChild(tartalom);

  function lapRajzol() {
    lapDoboz.textContent = '';
    lapok.forEach(function (l) {
      var b = el('button', '', l.nev);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(l.id === aktiv));
      b.addEventListener('click', function () { aktiv = l.id; lapRajzol(); rajzol(); });
      lapDoboz.appendChild(b);
    });
  }

  function rajzol() {
    tartalom.textContent = '';
    if (aktiv === 'ma') { maiIsmetles(tartalom); }
    else if (aktiv === 'mikro') { mikroleckek(tartalom); }
    else { celzott(tartalom); }
  }

  var ismeteltMa = 0;

  function maiIsmetles(szulo) {
    N.napiBelepes(state, utolso);
    ment();
    var esedekes = N.srsEsedekes(state, utolso);
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🃏 Hibabank – mai ismétlés'));
    k.appendChild(el('p', '', 'A kártyák a saját hibáidból és a leckék fogalmaiból készülnek. Az ismétlés időközei: 1, 3, 7, 21, 45, 90 nap. Ha egy kártya nem megy, csak hamarabb kerül elő újra – nincs pontlevonás és nincs szívvesztés.'));
    if (!esedekes.length) {
      k.appendChild(el('p', 'siker', 'Mára nincs esedékes kártya. Összesen ' + Object.keys(state.srs).length + ' kártya van a hibabankban.'));
      if (ismeteltMa) { k.appendChild(el('p', '', 'Ebben a körben ' + ismeteltMa + ' kártyát ismételtél át.')); }
      var sor = el('div', 'gomb-sor');
      sor.appendChild(UI.link('Leckék és új kártyák', 'leckek.html', 'btn btn-primary'));
      sor.appendChild(UI.link('Mikroleckék', 'ismetles.html?lap=mikro', 'btn btn-ghost'));
      k.appendChild(sor);
      szulo.appendChild(k);
      return;
    }
    var kartya = esedekes[0];
    var allapotSor = el('div', 'eredmeny-sor');
    allapotSor.appendChild(UI.cimke('Esedékes: ' + esedekes.length + ' kártya'));
    if (kartya.tema) { allapotSor.appendChild(UI.cimke(kartya.tema)); }
    if (kartya.forras) { allapotSor.appendChild(UI.cimke('Forrás: ' + kartya.forras)); }
    k.appendChild(allapotSor);
    var srsDoboz = el('div', 'srs-kartya');
    srsDoboz.appendChild(el('p', 'srs-kerdes', kartya.kerdes));
    var valasz = el('p', 'srs-valasz', kartya.valasz);
    valasz.hidden = true;
    srsDoboz.appendChild(valasz);
    var megGomb = UI.btn('Mutasd a választ', 'btn btn-primary btn-nagy');
    var ertekeles = el('div', 'gomb-sor');
    ertekeles.hidden = true;
    [['ujra', 'Újra (holnap)', 'btn-veszely'], ['nehez', 'Nehéz', 'btn-ghost'], ['jo', 'Jó', 'btn-primary'], ['konnyu', 'Könnyű', 'btn-ghost']].forEach(function (f) {
      var b = UI.btn(f[1], 'btn btn-small ' + f[2]);
      b.addEventListener('click', function () {
        var uj = N.srsErtekel(state, kartya.id, f[0], utolso);
        ismeteltMa += 1;
        ment();
        if (uj) { UI.toast('Következő ismétlés: ' + UI.datum(uj.kovetkezo) + ' (' + uj.intervallum + ' nap)'); }
        rajzol();
      });
      ertekeles.appendChild(b);
    });
    megGomb.addEventListener('click', function () {
      valasz.hidden = false;
      megGomb.hidden = true;
      ertekeles.hidden = false;
    });
    srsDoboz.appendChild(megGomb);
    srsDoboz.appendChild(ertekeles);
    k.appendChild(srsDoboz);
    k.appendChild(el('p', 'apro', 'A kártya sorszáma: ' + kartya.id + ' · ismétlések eddig: ' + (kartya.ismetles || 0) + ' · korábbi nehézségek: ' + (kartya.nehezseg || 0)));
    szulo.appendChild(k);
  }

  function mikroleckek(szulo) {
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📱 Mikroleckék – napi 5 perc, telefonon is'));
    k.appendChild(el('p', '', 'Rövid, egykérdéses kártyák. Tippeld meg a választ, aztán nyomd meg a gombot.'));
    var racs = el('div', 'racs racs-2');
    T.mikro.forEach(function (m) {
      var mk = el('div', 'kartya kartya-szurke');
      mk.appendChild(el('h3', '', m.cim));
      mk.appendChild(el('pre', 'kod-blokk', m.kerdes));
      var v = el('p', '', m.valasz);
      v.hidden = true;
      var b = UI.btn('Mutasd a választ', 'btn btn-small btn-ghost');
      b.addEventListener('click', function () { v.hidden = !v.hidden; b.textContent = v.hidden ? 'Mutasd a választ' : 'Elrejtés'; });
      mk.appendChild(b);
      mk.appendChild(v);
      racs.appendChild(mk);
    });
    k.appendChild(racs);
    szulo.appendChild(k);
  }

  var HIBA_TIPUS = {
    SyntaxError: 'Feltétel', IndentationError: 'Ciklus', TabError: 'Ciklus', NameError: 'Beolvasás',
    TypeError: 'Beolvasás', ValueError: 'Beolvasás', ZeroDivisionError: 'Számolás',
    IndexError: 'Lista', KeyError: 'Szótár', IdokorlatError: 'Ciklus', TimeoutError: 'Ciklus',
    AttributeError: 'Lista', FileNotFoundError: 'Fájl', EOFError: 'Beolvasás'
  };

  function celzott(szulo) {
    var data = window.KIHIVAS_DATA || { tasks: [] };
    var tetelek = data.tasks.map(function (t) { return T.bankTetel(t); }).filter(Boolean);
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🎯 Célzott gyakorlás a gyenge pontokra'));
    k.appendChild(el('p', '', 'A típushiba-profilodból és a készültségmérőből javaslunk feladatokat. A cél nem a büntetés, hanem hogy a leggyakrabban előforduló hibádat egy-két célzott feladattal megerősítsd.'));
    var hibak = Object.keys(state.hibaprofil || {}).sort(function (a, b) { return state.hibaprofil[b] - state.hibaprofil[a]; });
    if (!hibak.length) {
      k.appendChild(el('p', 'apro', 'Még nincs hibarekordod. Ha az Ellenőrzés hibát talál, ide kerül, és innen célzott feladatokat ajánlunk.'));
    } else {
      k.appendChild(el('h3', '', 'A leggyakoribb típushibáid'));
      var ul = el('ul', 'lista-tiszta');
      hibak.forEach(function (h) {
        var tp = HIBA_TIPUS[h] || 'Összetett';
        var db = tetelek.filter(function (t) { return t.tipus === tp; }).length;
        var li = el('li');
        li.appendChild(el('strong', '', h + ' × ' + state.hibaprofil[h]));
        li.appendChild(el('span', '', ' → javaslat: ' + tp + ' típusfeladatok (' + db + ' feladat) '));
        li.appendChild(UI.link('Gyakorlás →', 'erettsegi.html?tipus=' + encodeURIComponent(tp), 'btn btn-small btn-primary'));
        ul.appendChild(li);
      });
      k.appendChild(ul);
    }
    var kesz = N.keszultseg(state, tetelek);
    var gyengek = kesz.tipusok.filter(function (c) { return c.osszes > 0 && c.szazalek < 70; }).slice(0, 6);
    k.appendChild(el('h3', '', 'A leggyengébb típusfeladataid (70% készültség alatt)'));
    if (!gyengek.length) {
      k.appendChild(el('p', 'siker', 'Minden típusfeladatból legalább 70%-on állsz, ahol van feladat. Szép munka! Válassz egy témakört a készültségmérőn, vagy próbálj egy próbaérettségit.'));
    } else {
      var u2 = el('ul', 'lista-tiszta');
      gyengek.forEach(function (c) {
        var li = el('li');
        li.appendChild(el('strong', '', c.nev));
        li.appendChild(el('span', 'apro', ' – ' + c.kesz + '/' + c.osszes + ' feladat, ' + c.szazalek + '% '));
        li.appendChild(UI.link('Gyakorlás →', 'erettsegi.html?tipus=' + encodeURIComponent(c.nev), 'btn btn-small btn-ghost'));
        u2.appendChild(li);
      });
      k.appendChild(u2);
    }
    szulo.appendChild(k);
  }

  lapRajzol();
  rajzol();
}());

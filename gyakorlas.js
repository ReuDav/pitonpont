/* PitonPont – differenciáló gyakorlás oldal: szintjelzés, célzott feladat
   tévhitre, három szintű tipp-létra megoldás nélkül. Bejelentkezve a szerver
   is számol javaslatot; kijelentkezve a helyi szabály ugyanaz. */
(function () {
  'use strict';
  var UI = window.PitonUI, N = window.PitonTanulo, E = window.PitonErtekelo, G = window.PitonGyakorlas;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var KULCS = 'pitonpont-gyakorlas-v1';
  var tarolt = betolt();
  var aktualis = null;
  var tippekHasznalva = 0;
  var probalkozasok = 0;
  var foglalt = false;

  function betolt() {
    try {
      var t = JSON.parse(localStorage.getItem(KULCS) || 'null');
      if (t && typeof t === 'object') {
        return { topic: t.topic || 'Ciklus', history: Array.isArray(t.history) ? t.history.slice(-200) : [] };
      }
    } catch (e) { /* és */ }
    return { topic: 'Ciklus', history: [] };
  }
  function mentTarolt() {
    try { localStorage.setItem(KULCS, JSON.stringify(tarolt)); } catch (e) { /* és */ }
  }

  var bejelentkezve = false;
  if (!window.PitonApi) { window.PitonApi = null; }

  app.appendChild(UI.tanuloSav(state));

  var fej = el('section', 'kartya');
  fej.appendChild(el('h2', '', '🎯 Differenciáló gyakorlás'));
  fej.appendChild(el('p', '', 'A rendszer az előző eredményeid alapján ad könnyebb vagy nehezebb feladatot ugyanabból a témából. Minden feladathoz tartozik egy tévhit-címke (milyen tipikus hibát mér), és három szintű tipp-létra segít – kész megoldást nem ad.'));
  fej.appendChild(el('p', 'apro', 'A szinted: Alap → Közép → Haladó. Hibás válasz után ugyanarra a tévhitre kapsz egy másik feladatot.'));
  var temaSor = el('div', 'cimke-sor');
  G.temak().forEach(function (t) {
    var b = UI.btn(t, 'filter-chip');
    b.setAttribute('aria-pressed', String(t === tarolt.topic));
    b.addEventListener('click', function () {
      tarolt.topic = t;
      mentTarolt();
      ujFeladat(null, 'start');
      rajzolTemak();
    });
    temaSor.appendChild(b);
  });
  fej.appendChild(temaSor);
  app.appendChild(fej);

  function rajzolTemak() {
    Array.prototype.forEach.call(temaSor.children, function (b) {
      b.setAttribute('aria-pressed', String(b.textContent === tarolt.topic));
    });
  }

  var jelenlegiDoboz = el('div');
  app.appendChild(jelenlegiDoboz);

  function helyiJavaslat(kihagyId) {
    return G.ajanl(tarolt.history, tarolt.topic, kihagyId);
  }

  function szerverJavaslat(kihagyId) {
    if (!bejelentkezve || !window.PitonApi) { return Promise.resolve(null); }
    return window.PitonApi.get('/student/practice/next?topic=' + encodeURIComponent(tarolt.topic))
      .then(function (d) {
        var r = d && d.recommendation;
        if (!r) { return null; }
        var task = G.ajanl([{ topic: tarolt.topic, level: r.level, misconception: r.target_misconception, correct: false, hints_used: 0 }], tarolt.topic, kihagyId).task;
        r.task = task;
        return r;
      })
      .catch(function () { return null; });
  }

  function ujFeladat(kihagyId, irany) {
    tippekHasznalva = 0;
    probalkozasok = 0;
    jelenlegiDoboz.textContent = '';
    jelenlegiDoboz.appendChild(el('p', 'apro', 'Feladat betöltése…'));
    var helyi = helyiJavaslat(kihagyId);
    szerverJavaslat(kihagyId).then(function (r) {
      aktualis = r || helyi;
      if (!aktualis.task) { aktualis = helyi; }
      rajzolFeladat(r ? 'szerver' : 'helyi');
    });
  }

  function hibaDoboz(szoveg) {
    jelenlegiDoboz.textContent = '';
    var k = el('section', 'kartya');
    k.appendChild(el('p', 'hibajelzes', szoveg));
    var b = UI.btn('Újrapróba', 'btn btn-primary');
    b.addEventListener('click', function () { ujFeladat(null, 'start'); });
    k.appendChild(b);
    jelenlegiDoboz.appendChild(k);
  }

  function rajzolFeladat(forras) {
    var r = aktualis, f = r.task;
    jelenlegiDoboz.textContent = '';
    if (!f) { hibaDoboz('Nincs elérhető feladat ehhez a témához.'); return; }

    var k = el('section', 'kartya');
    var cimek = el('div', 'cimke-sor');
    cimek.appendChild(UI.cimke('Szint: ' + r.level_name + ' (' + r.level + '/3)', 'cimke-kiemelt'));
    cimek.appendChild(UI.cimke(r.topic));
    cimek.appendChild(UI.cimke(f.tevhitNev || f.tevhit, 'cimke-figyelem'));
    k.appendChild(cimek);
    k.appendChild(el('h2', '', f.cim));
    k.appendChild(el('div', 'figyelem', '💡 ' + r.reason));
    k.appendChild(el('p', '', f.utasitas));
    k.appendChild(el('p', 'apro', 'Tévhit, amit mér: ' + (f.tevhitNev || f.tevhit) + ' · forrás: ' + (forras === 'szerver' ? 'szerver javaslata' : 'helyi szabály')));

    var szerkHely = el('div');
    var kimenetDoboz = el('div');
    var eredmenyDoboz = el('div');
    eredmenyDoboz.setAttribute('aria-live', 'polite');
    var szerk = window.PitonSzerkeszto.letrehoz(szerkHely, { kod: f.starter, cim: 'feladat.py', onFuttat: function () { futtat(); } });

    var gombSor = el('div', 'gomb-sor');
    var futtGomb = UI.btn('▶ Futtatás', 'btn btn-ghost btn-nagy');
    var ellGomb = UI.btn('✓ Ellenőrzés', 'btn btn-primary btn-nagy');
    gombSor.appendChild(futtGomb);
    gombSor.appendChild(ellGomb);
    k.appendChild(szerkHely);
    k.appendChild(gombSor);
    k.appendChild(kimenetDoboz);
    k.appendChild(eredmenyDoboz);

    /* Tipp-létra: 3 szint, megoldás nélkül. */
    var tippK = el('div', 'kartya kartya-szurke');
    tippK.style.marginTop = '16px';
    tippK.appendChild(el('h3', '', '💡 Tipp-létra (3 szint, megoldás nélkül)'));
    var tippLista = el('ul', 'lista-tiszta');
    var tippGomb = UI.btn('Tipp kérése', 'btn btn-small btn-ghost');
    tippK.appendChild(tippLista);
    tippK.appendChild(tippGomb);
    k.appendChild(tippK);

    var tippNevek = ['1. Irány', '2. Részlet', '3. Megoldás-részlet'];
    function tippRajzol() {
      tippLista.textContent = '';
      for (var i = 0; i < tippekHasznalva && i < f.tippek.length; i++) {
        tippLista.appendChild(el('li', '', tippNevek[i] + ': ' + f.tippek[i]));
      }
      if (tippekHasznalva >= f.tippek.length) {
        tippGomb.hidden = true;
      } else {
        tippGomb.hidden = false;
        tippGomb.textContent = tippNevek[tippekHasznalva] + ' kérése';
      }
    }
    tippGomb.addEventListener('click', function () {
      if (tippekHasznalva < f.tippek.length) {
        tippekHasznalva += 1;
        tippRajzol();
      }
    });
    tippRajzol();

    function futtat() {
      futtGomb.disabled = true;
      kimenetDoboz.textContent = '';
      kimenetDoboz.appendChild(el('p', 'apro', 'Fut…'));
      window.PitonFut.run(szerk.ertek(), '', { idokorlat: 3 }).then(function (res) {
        futtGomb.disabled = false;
        kimenetDoboz.textContent = '';
        if (res.error) {
          szerk.hibasSor(res.error.line || 0);
          kimenetDoboz.appendChild(UI.hibaDoboz(res.error, { kod: szerk.ertek(), valtozok: res.error.valtozok || [] }));
        } else {
          szerk.hibasSor(0);
          kimenetDoboz.appendChild(el('p', 'apro', 'Kimenet:'));
          kimenetDoboz.appendChild(el('pre', 'kod-blokk', res.output === '' ? '(a program nem írt ki semmit)' : res.output));
        }
      }).catch(function () {
        futtGomb.disabled = false;
        kimenetDoboz.textContent = '';
        kimenetDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el. Próbáld újra kicsit később.'));
      });
    }

    function ertekel() {
      if (foglalt) { return; }
      foglalt = true;
      ellGomb.disabled = true;
      futtGomb.disabled = true;
      eredmenyDoboz.textContent = '';
      eredmenyDoboz.appendChild(el('p', 'apro', 'Ellenőrzés…'));
      var tesztek = f.tesztek.map(function (t, i) { return { id: 't' + i, tipus: 'stdout', lathato: t.lathato !== false, nev: 'Kimenet teszt', vart: t.vart, bemenet: '' }; });
      var eredmenyekP = window.PitonFut.tests(szerk.ertek(), tesztek, { idokorlat: 2, osszIdo: 6 }).then(function (eredmenyek) {
        var ertek = E.ertekel(tesztek, eredmenyek);
        probalkozasok += 1;
        var hibak = [];
        eredmenyek.forEach(function (x) { if (x.hiba) { hibak.push(x.hiba.type); } });
        var bejegyzes = {
          topic: f.tema, level: f.szint, misconception: f.tevhit, task_id: f.id,
          correct: ertek.sikeres, hints_used: tippekHasznalva
        };
        tarolt.history.push(bejegyzes);
        if (tarolt.history.length > 200) { tarolt.history = tarolt.history.slice(-200); }
        mentTarolt();
        if (f.szint === 1 && tippekHasznalva === 0) {
          // gyakorlás XP (nem büntető): csak helyes megoldásért, ismétlésért nem
          if (ertek.sikeres) {
            var id = 'gyakorlas:' + f.id;
            if (!state.feladatok || !state.feladatok[id] || !state.feladatok[id].megoldva) {
              N.kiserletRogzit(state, {
                feladatId: id, siker: true, reszpont: 1, hibak: [], tippek: 0, tutorKorok: 0,
                xp: E.xp({ nehezseg: f.szint, tippek: 0, tutorKorok: 0, ujra: false }),
                fogalom: f.tema, forras: 'gyakorlas', tagek: { tema: f.tema, tipus: f.tevhit }
              });
              N.ment(state);
              UI.frissitsSavat(state);
            }
          }
        }
        var szerver = Promise.resolve(null);
        if (bejelentkezve && window.PitonApi) {
          szerver = window.PitonApi.post('/student/practice/attempt', bejegyzes).then(function (d) { return d && d.recommendation; }).catch(function () { return null; });
        }
        return szerver.then(function (rec) {
          foglalt = false;
          ellGomb.disabled = false;
          futtGomb.disabled = false;
          eredmenyDoboz.textContent = '';
          eredmenyDoboz.appendChild(UI.tesztekDoboz(ertek));
          if (!ertek.sikeres && ertek.elsoBukas && ertek.elsoBukas.hiba) {
            eredmenyDoboz.appendChild(UI.hibaDoboz(ertek.elsoBukas.hiba, { kod: szerk.ertek() }));
          }
          var tovabb = el('div', 'kartya kartya-szurke');
          tovabb.style.marginTop = '12px';
          if (ertek.sikeres) {
            tovabb.appendChild(el('p', 'siker', '🎉 Ügyes! ' + (f.szint < 3 ? 'Jöhet egy nehezebb feladat ugyanebből a témából.' : 'Haladó szinten is megy – próbálj másik témát is!')));
            var kb = UI.btn('Következő feladat (nehezebb) →', 'btn btn-primary');
            kb.addEventListener('click', function () { ujFeladat(f.id, 'up'); });
            tovabb.appendChild(kb);
          } else {
            tovabb.appendChild(el('p', 'figyelem', 'Nem baj, a hibázás is tanulás. ' + (tippekHasznalva < 3 ? 'Kérj tippet a tipp-létra következő fokából, vagy kérj célzott gyakorlófeladatot ugyanerre a tévhitre.' : 'Nézzünk egy könnyebb feladatot ugyanebből a témából, vagy próbáld újra ezt.')));
            var cb = UI.btn('Célzott gyakorlófeladat ugyanerre a tévhitre →', 'btn btn-primary');
            cb.addEventListener('click', function () { ujFeladat(f.id, 'targeted'); });
            tovabb.appendChild(cb);
            var ujra = UI.btn('Újrapróbálom ugyanezt', 'btn btn-ghost');
            ujra.addEventListener('click', function () { tippekHasznalva = 0; tippRajzol(); });
            tovabb.appendChild(ujra);
          }
          eredmenyDoboz.appendChild(tovabb);
        });
      }).catch(function () {
        foglalt = false;
        ellGomb.disabled = false;
        futtGomb.disabled = false;
        eredmenyDoboz.textContent = '';
        eredmenyDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el. Próbáld újra kicsit később.'));
      });
    }
    futtGomb.addEventListener('click', futtat);
    ellGomb.addEventListener('click', ertekel);
    jelenlegiDoboz.appendChild(k);
  }

  if (window.PitonApi) {
    window.PitonApi.me().then(function (d) {
      bejelentkezve = !!(d && d.user && d.user.role === 'student' && !d.user.must_change_password);
    }).catch(function () { bejelentkezve = false; });
  }

  ujFeladat(null, 'start');
}());

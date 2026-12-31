/* PitonPont – megoldás-galéria (oldd meg, aztán hasonlítsd össze) és közösségi kérdések. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var LECKÉK = window.PITON_LECKÉK || [];

  if (!Array.isArray(state.galeria)) { state.galeria = []; }
  if (!Array.isArray(state.kerdesek)) { state.kerdesek = []; }
  mento();

  function mento() { N.ment(state); }
  app.appendChild(UI.tanuloSav(state));

  function leckeLeir(id) {
    for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].kihivas && 'lecke:' + LECKÉK[i].id === id) { return LECKÉK[i].kihivas.utasitas.split('\n')[0]; } }
    return id;
  }

  /* Mintamegoldások (szerkesztőségi példák) – világosan jelölve, hogy nem valódi tanulók. */
  function mintaGaleria() {
    return [
      { id: 'minta:osszeg-1', feladatId: 'lecke:ciklus-osszegzes', feladatCim: 'Vásárlás összege', nev: 'Szerkesztőségi minta', kod: 'n = int(input())\nosszeg = 0\nfor _ in range(n):\n    osszeg += int(input())\nprint(osszeg)', datum: '2026-01-01', szavazatok: { ertheto: 4, otletes: 0, gyors: 1 }, jelentesek: 0, sajatSzavazat: {}, minta: true },
      { id: 'minta:osszeg-2', feladatId: 'lecke:ciklus-osszegzes', feladatCim: 'Vásárlás összege', nev: 'Szerkesztőségi minta', kod: 'n = int(input())\nprint(sum(int(input()) for _ in range(n)))', datum: '2026-01-01', szavazatok: { ertheto: 2, otletes: 4, gyors: 4 }, jelentesek: 0, sajatSzavazat: {}, minta: true },
      { id: 'minta:lista-1', feladatId: 'lecke:lista', feladatCim: 'Kiválogatás', nev: 'Szerkesztőségi minta', kod: 'n = int(input())\nparosak = []\nfor _ in range(n):\n    szam = int(input())\n    if szam % 2 == 0:\n        parosak.append(str(szam))\nif parosak:\n    print(" ".join(parosak))', datum: '2026-01-01', szavazatok: { ertheto: 5, otletes: 1, gyors: 0 }, jelentesek: 0, sajatSzavazat: {}, minta: true }
    ];
  }
  var galeriaLista = mintaGaleria().concat(state.galeria);

  /* ---------- Lapok ---------- */
  var lapok = [{ id: 'galeria', nev: 'Megoldás-galéria' }, { id: 'qa', nev: 'Kérdések és értékelés (Q&A)' }];
  var aktiv = UI.parameter('lap') || 'galeria';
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

  var szuroFeladat = '';

  function rajzol() {
    tartalom.textContent = '';
    if (aktiv === 'galeria') { galeriaRajzol(); } else { qaRajzol(); }
  }

  /* ---------- Galéria ---------- */
  function megoldottLeckek() {
    var out = [];
    LECKÉK.forEach(function (l) {
      if (state.feladatok['lecke:' + l.id] && state.feladatok['lecke:' + l.id].megoldva) { out.push(l); }
    });
    return out;
  }

  function galeriaRajzol() {
    /* Beküldés */
    var beK = el('section', 'kartya kartya-szurke');
    beK.appendChild(el('h2', '', '📤 Megoldás beküldése'));
    var megoldott = megoldottLeckek();
    if (!megoldott.length) {
      beK.appendChild(el('p', 'figyelem', 'A galériába csak sikeresen ellenőrzött feladat megoldása kerülhet be – ez a „oldd meg, aztán hasonlítsd össze” elv. Előbb csináld végig valamelyik lecke kihívását!'));
      beK.appendChild(UI.link('Leckék megnyitása →', 'leckek.html', 'btn btn-small btn-primary'));
    } else {
      beK.appendChild(el('p', '', 'Válaszd ki a megoldott feladatot, illeszd be a kódodat, és oszd meg. A galériában mások is látják, és szavazhatnak róla: érthető, ötletes vagy gyors.'));
      var sor = el('div', 'gomb-sor');
      var valaszto = el('select');
      valaszto.setAttribute('aria-label', 'Megoldott feladat');
      valaszto.style.cssText = 'min-height:44px;padding:8px 10px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;background:var(--surface);color:var(--ink);max-width:100%;';
      megoldott.forEach(function (l) {
        var o = el('option', '', l.cim + ' – ' + l.kihivas.utasitas.split('\n')[0].slice(0, 50));
        o.value = l.id;
        valaszto.appendChild(o);
      });
      sor.appendChild(valaszto);
      beK.appendChild(sor);
      var kodTa = el('textarea');
      kodTa.rows = 5;
      kodTa.placeholder = 'Ide illeszd be a megoldásod kódját…';
      kodTa.setAttribute('aria-label', 'Megoldás kódja');
      kodTa.style.cssText = 'width:100%;margin:10px 0;padding:10px 12px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
      beK.appendChild(kodTa);
      var kuld = UI.btn('Megosztás a galériában', 'btn btn-primary');
      kuld.addEventListener('click', function () {
        var kod = kodTa.value.trim();
        if (!kod) { UI.toast('Előbb illeszd be a kódot!'); return; }
        var l = LECKÉK.filter(function (x) { return x.id === valaszto.value; })[0];
        if (!l) { return; }
        var bejegyzes = {
          id: 'g' + Date.now(), feladatId: 'lecke:' + l.id, feladatCim: l.kihivas.utasitas.split('\n')[0].slice(0, 60),
          nev: state.nev || 'Névtelen tanuló', kod: kod.length > 3000 ? kod.slice(0, 3000) : kod, datum: N.mai(),
          szavazatok: { ertheto: 0, otletes: 0, gyors: 0 }, jelentesek: 0, sajatSzavazat: {}, sajat: true
        };
        state.galeria.push(bejegyzes);
        galeriaLista.push(bejegyzes);
        N.jelvenyEllenorzes(state);
        mento();
        UI.frissitsSavat(state);
        UI.toast('Megosztva! Köszönjük, hogy segítesz másoknak.');
        rajzol();
      });
      beK.appendChild(kuld);
    }
    tartalom.appendChild(beK);

    /* Szűrő */
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🖼️ Megoldások – oldd meg, aztán hasonlítsd össze'));
    k.appendChild(el('p', 'apro', 'A szerkesztőségi minta megoldások kitalált példák; a tanulói megoldásokat a saját gépeden látod (a galéria helyi). Egy megoldásra kategóriánként egyszer szavazhatsz.'));
    var feladatok = [];
    galeriaLista.forEach(function (g) { if (feladatok.indexOf(g.feladatId) === -1) { feladatok.push(g.feladatId); } });
    var cimek = el('div', 'cimke-sor');
    cimek.style.marginBottom = '10px';
    var ossz = el('button', 'filter-chip', 'Mind (' + galeriaLista.length + ')');
    ossz.type = 'button'; ossz.setAttribute('aria-pressed', String(!szuroFeladat));
    ossz.addEventListener('click', function () { szuroFeladat = ''; rajzol(); });
    cimek.appendChild(ossz);
    feladatok.forEach(function (fid) {
      var db = galeriaLista.filter(function (g) { return g.feladatId === fid; }).length;
      var b = el('button', 'filter-chip', (galeriaLista.filter(function (g) { return g.feladatId === fid; })[0] || {}).feladatCim + ' (' + db + ')');
      b.type = 'button'; b.setAttribute('aria-pressed', String(szuroFeladat === fid));
      b.addEventListener('click', function () { szuroFeladat = fid; rajzol(); });
      cimek.appendChild(b);
    });
    k.appendChild(cimek);

    var lista = galeriaLista.filter(function (g) { return !szuroFeladat || g.feladatId === szuroFeladat; });
    if (!lista.length) { k.appendChild(el('p', 'apro', 'Itt még nincs megoldás.')); }
    lista.forEach(function (g) {
      var gk = el('article', 'kartya kartya-szurke');
      gk.style.marginTop = '12px';
      var fej = el('div', 'cimke-sor');
      fej.appendChild(UI.cimke(g.feladatCim, 'cimke-kiemelt'));
      if (g.minta) { fej.appendChild(UI.cimke('Szerkesztőségi minta')); }
      gk.appendChild(fej);
      gk.appendChild(el('p', 'apro', 'Beküldte: ' + g.nev + ' · ' + UI.datum(g.datum)));
      gk.appendChild(el('pre', 'kod-blokk', g.kod));
      var szavazatSor = el('div', 'gomb-sor');
      [['ertheto', '👍 Érthető'], ['otletes', '💡 Ötletes'], ['gyors', '⚡ Gyors']].forEach(function (sz) {
        var gomb = UI.btn(sz[0] === 'ertheto' ? sz[1] : sz[1], 'btn btn-small ' + (g.sajatSzavazat && g.sajatSzavazat[sz[0]] ? 'btn-primary' : 'btn-ghost'), sz[1] + ' (' + ((g.szavazatok && g.szavazatok[sz[0]]) || 0) + ')');
        gomb.addEventListener('click', function () {
          g.sajatSzavazat = g.sajatSzavazat || {};
          var label = sz[1];
          if (g.sajatSzavazat[sz[0]]) {
            g.sajatSzavazat[sz[0]] = false;
            g.szavazatok[sz[0]] = Math.max(0, (g.szavazatok[sz[0]] || 0) - 1);
          } else {
            g.sajatSzavazat[sz[0]] = true;
            g.szavazatok[sz[0]] = (g.szavazatok[sz[0]] || 0) + 1;
          }
          mento();
          UI.toast('Szavazat: ' + label);
          rajzol();
        });
        szavazatSor.appendChild(gomb);
      });
      var jel = UI.btn('🚩 Jelentés', 'btn btn-small btn-veszely');
      jel.addEventListener('click', function () {
        if (jel.dataset.kuldve) { UI.toast('Ezt már jelentetted – a tanár átnézi.'); return; }
        g.jelentesek = (g.jelentesek || 0) + 1;
        jel.dataset.kuldve = '1';
        jel.textContent = '🚩 Jelentve';
        mento();
        UI.toast('Jelentés rögzítve a tanárnak.');
      });
      szavazatSor.appendChild(jel);
      gk.appendChild(szavazatSor);
      k.appendChild(gk);
    });
    tartalom.appendChild(k);
  }

  /* ---------- Q&A ---------- */
  function mintaKerdesek() {
    return [
      { id: 'q:minta1', cim: 'Miért lesz az összeg 0, ha a ciklusmag nincs behúzva?', szoveg: 'Ha az összeg += x sort nem húzom be, mindig 0-t ír ki a program. Miért?', nev: 'Szerkesztőségi minta', datum: '2026-01-01', valaszok: [{ nev: 'Szerkesztőségi minta', szoveg: 'A behúzás nélküli sor már nem tartozik a ciklushoz, ezért csak egyszer fut le: a ciklus előtt, amikor az összeg még 0. Húzd be 4 szóközzel!', hasznos: 3, nemHasznos: 0 }], jelentesek: 0, minta: true },
      { id: 'q:minta2', cim: 'Hogyan lehet egyszerre több sort beolvasni?', szoveg: 'Mindig annyi input() kell, ahány sor a bemenet?', nev: 'Szerkesztőségi minta', datum: '2026-01-01', valaszok: [{ nev: 'Szerkesztőségi minta', szoveg: 'Igen: egy input() egy sort olvas be. Ha N sort kell, a ciklusban hívd meg N-szer: for _ in range(n): szam = int(input()).', hasznos: 2, nemHasznos: 0 }], jelentesek: 0, minta: true }
    ];
  }
  var kerdesekLista = mintaKerdesek().concat(state.kerdesek);

  function qaRajzol() {
    var uj = el('section', 'kartya kartya-szurke');
    uj.appendChild(el('h2', '', '❓ Új kérdés'));
    uj.appendChild(el('p', 'apro', 'Kérdezz bátran, bármilyen „buta” kérdés hasznos másoknak is. A válaszokat a közösség értékeli (segített / nem segített).'));
    var cimIn = el('input');
    cimIn.type = 'text';
    cimIn.placeholder = 'A kérdés rövid címe';
    cimIn.setAttribute('aria-label', 'A kérdés címe');
    cimIn.style.cssText = 'width:100%;min-height:44px;padding:9px 12px;margin:6px 0;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);';
    var szovegIn = el('textarea');
    szovegIn.rows = 3;
    szovegIn.placeholder = 'Írd le részletesen, hol akadtál el (mit vártál, mit kaptál)…';
    szovegIn.setAttribute('aria-label', 'A kérdés szövege');
    szovegIn.style.cssText = 'width:100%;padding:9px 12px;margin:6px 0;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
    var kuld = UI.btn('Kérdés feltevése', 'btn btn-primary');
    kuld.addEventListener('click', function () {
      var cim = cimIn.value.trim(), szoveg = szovegIn.value.trim();
      if (!cim || !szoveg) { UI.toast('Írj címet és szöveget is!'); return; }
      var k = { id: 'q' + Date.now(), cim: cim.slice(0, 120), szoveg: szoveg.slice(0, 1500), nev: state.nev || 'Névtelen tanuló', datum: N.mai(), valaszok: [], jelentesek: 0, sajat: true };
      state.kerdesek.push(k);
      kerdesekLista.push(k);
      mento();
      UI.toast('Kérdés fel téve!');
      rajzol();
    });
    uj.appendChild(cimIn); uj.appendChild(szovegIn); uj.appendChild(kuld);
    tartalom.appendChild(uj);

    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '💬 Kérdések és válaszok'));
    k.appendChild(el('p', 'apro', 'A szerkesztőségi minta kérdések kitalált példák; a saját kérdéseid a böngésződben maradnak.'));
    kerdesekLista.slice().reverse().forEach(function (q) {
      var qk = el('article', 'kartya kartya-szurke');
      qk.style.marginTop = '12px';
      var cimek = el('div', 'cimke-sor');
      if (q.minta) { cimek.appendChild(UI.cimke('Szerkesztőségi minta')); }
      if (q.sajat) { cimek.appendChild(UI.cimke('A te kérdésed', 'cimke-jo')); }
      qk.appendChild(cimek);
      var h = el('h3', '', q.cim);
      h.style.margin = '8px 0 4px';
      qk.appendChild(h);
      qk.appendChild(el('p', 'apro', q.nev + ' · ' + UI.datum(q.datum)));
      qk.appendChild(el('p', '', q.szoveg));
      (q.valaszok || []).forEach(function (v) {
        var vk = el('div', 'viz-panel');
        vk.style.marginTop = '8px';
        vk.appendChild(el('strong', '', v.nev));
        vk.appendChild(el('div', '', v.szoveg));
        var ertek = el('div', 'gomb-sor');
        ertek.style.marginTop = '6px';
        var hasz = UI.btn('👍 Segített (' + (v.hasznos || 0) + ')', 'btn btn-small btn-ghost');
        hasz.addEventListener('click', function () { v.hasznos = (v.hasznos || 0) + 1; v.sajatHasznos = true; mento(); rajzol(); });
        var nem = UI.btn('👎 Nem segített (' + (v.nemHasznos || 0) + ')', 'btn btn-small btn-ghost');
        nem.addEventListener('click', function () { v.nemHasznos = (v.nemHasznos || 0) + 1; v.sajatNem = true; mento(); rajzol(); });
        ertek.appendChild(hasz); ertek.appendChild(nem);
        vk.appendChild(ertek);
        qk.appendChild(vk);
      });
      var valaszSor = el('div', 'gomb-sor');
      var vIn = el('input');
      vIn.type = 'text';
      vIn.placeholder = 'Írd meg a válaszod…';
      vIn.setAttribute('aria-label', 'Válasz');
      vIn.style.cssText = 'flex:1 1 220px;min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);';
      var valaszGomb = UI.btn('Válasz', 'btn btn-small btn-primary');
      valaszGomb.addEventListener('click', function () {
        var sz = vIn.value.trim();
        if (!sz) { return; }
        q.valaszok = q.valaszok || [];
        q.valaszok.push({ nev: state.nev || 'Névtelen tanuló', szoveg: sz.slice(0, 1200), hasznos: 0, nemHasznos: 0, sajat: true });
        if (q.sajat !== undefined && !q.minta) { var er = state.kerdesek.filter(function (x) { return x.id === q.id; })[0]; if (er) { er.valaszok = q.valaszok; } }
        mento();
        UI.toast('Válasz elküldve!');
        rajzol();
      });
      valaszSor.appendChild(vIn); valaszSor.appendChild(valaszGomb);
      qk.appendChild(valaszSor);
      k.appendChild(qk);
    });
    tartalom.appendChild(k);
  }

  lapRajzol();
  rajzol();
}());

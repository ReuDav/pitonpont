/* PitonPont – lecke-játszó: a tízlépéses koreográfia.
   kampó → intuíció (kódvizualizáló) → kidolgozott példa (hibás kóddal) →
   Parsons → kiegészítős → üres szerkesztős kihívás (Futtatás/Ellenőrzés, tipp-létra) →
   szókratészi tutor → érettségi kapcsolat → mini-projekt → SRS-ütemezés. */
(function () {
  'use strict';

  var UI = window.PitonUI;
  var T = window.PITON_TANANYAG;
  var N = window.PitonTanulo;
  var E = window.PitonErtekelo;
  var el = UI.el;
  var esc = UI.esc;

  var LECKÉK = window.PITON_LECKÉK || [];
  var state = N.betolt();
  var app = document.getElementById('app');

  var LEPESEK = [
    { id: 'kampo', cim: 'Kampó' },
    { id: 'intuicio', cim: 'Kép a működésről' },
    { id: 'pelda', cim: 'Kidolgozott példa' },
    { id: 'parsons', cim: 'Parsons' },
    { id: 'kieg', cim: 'Kiegészítős' },
    { id: 'kihivas', cim: 'Kihívás' },
    { id: 'tutor', cim: 'Tutor' },
    { id: 'vizsga', cim: 'Érettségi kapcsolat' },
    { id: 'projekt', cim: 'Mini-projekt' },
    { id: 'srs', cim: 'Ismétlés' }
  ];

  /* R4: lecke-cél és „Most már tudod” – a lecke tartalmából, leckénként. */
  var LECKE_CEL = {
    'elso-program': { cel: 'kiírni szöveget és számot a képernyőre, és megérteni, mit csinál a print().', tudom: 'kiírsz szöveget és számot a képernyőre, és tudod, mit csinál a print().' },
    'valtozok': { cel: 'értéket tenni változóba, beolvasni a felhasználótól az input()-tal, és számmá alakítani az int()-tel.', tudom: 'értéket teszel változóba, beolvasol a felhasználótól, és számot csinálsz belőle az int()-tel.' },
    'feltetel': { cel: 'if, elif és else ágakkal feltételhez kötni, melyik kód fusson le.', tudom: 'if, elif és else ágakkal feltételhez kötöd, melyik kód fusson le.' },
    'ciklus-osszegzes': { cel: 'for és while ciklussal bejárni a számokat, és összegzéssel eredményt számolni.', tudom: 'for és while ciklussal bejársz értékeket, és összeget számolsz velük.' },
    'lista': { cel: 'több értéket listában tárolni, indexelni, appenddel bővíteni, és kiválogatni a feltételnek megfelelő elemeket.', tudom: 'listában tárolsz értékeket, indexelsz, appenddel bővítesz, és kiválogatsz belőle.' },
    'fuggveny': { cel: 'saját függvényt írni def-fel, paraméterrel és return értékkel.', tudom: 'saját függvényt írsz def-fel, paraméterrel és return értékkel.' },
    'szotar': { cel: 'kulcs–érték párokat szótárban tárolni, és kulccsal vagy get()-tel biztonságosan kiolvasni őket.', tudom: 'szótárban kulcs–érték párokat tárolsz, és get()-tel biztonságosan olvasol ki értéket.' },
    'fajlbeolvasas': { cel: 'szövegfájlt megnyitni, soronként beolvasni, és az adatokat feldolgozni.', tudom: 'fájlt nyitsz meg, soronként beolvasol, és feldolgozod az adatokat.' }
  };

  /* R4: egyszeri pulzálás (a styles.css .piton-pulz szabálya; csökkentett mozgásnál azonnali). */
  function pulz(elem) {
    if (!elem || !elem.classList) { return; }
    elem.classList.remove('piton-pulz');
    void elem.offsetWidth;
    elem.classList.add('piton-pulz');
  }

  /* R4: kód másolása a vágólapra, régi böngészőkre tartalékkal. */
  function regiMasolas(szoveg, kesz, gomb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = szoveg;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var sikerult = document.execCommand('copy');
      ta.remove();
      if (sikerult) { kesz(); } else { UI.toast('A másolás nem sikerült. Jelöld ki a kódot, és másold ki kézzel.'); }
    } catch (e) {
      UI.toast('A másolás nem sikerült. Jelöld ki a kódot, és másold ki kézzel.');
    }
  }

  function kodMasol(szoveg, gomb) {
    function kesz() {
      gomb.classList.add('is-copied');
      gomb.textContent = 'Másolva ✓';
      pulz(gomb);
      setTimeout(function () { gomb.classList.remove('is-copied'); gomb.textContent = 'Kód másolása'; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(szoveg).then(kesz, function () { regiMasolas(szoveg, kesz, gomb); });
    } else {
      regiMasolas(szoveg, kesz, gomb);
    }
  }

  /* R4: a kód megnyitása a Fordítóban (a fordító a saját mentett kódját olvassa be). */
  function forditoMegnyit(kod, bemenet) {
    try {
      window.localStorage.setItem('pitonpont-fordito-v1', kod);
      if (bemenet) { window.localStorage.setItem('pitonpont-fordito-v1-stdin', bemenet); }
    } catch (e) { /* privát mód: a fordító az alapértelmezett kóddal nyílik */ }
    window.location.href = 'fordito.html';
  }

  /* R4: kódrészlet fejléce (fájlnév + Kód másolása + Megnyitás a szerkesztőben). */
  function kodFejlec(szoveg, opciok) {
    opciok = opciok || {};
    var fejlec = el('div', 'kod-fejlec');
    var fajl = el('span', 'kod-fajl');
    var pont = el('span', 'kod-pont');
    pont.setAttribute('aria-hidden', 'true');
    fajl.appendChild(pont);
    fajl.appendChild(document.createTextNode(opciok.fajl || 'pelda.py'));
    fejlec.appendChild(fajl);
    var gombok = el('span', 'kod-gombok');
    var masol = UI.btn('Kód másolása', 'btn btn-small btn-ghost');
    masol.type = 'button';
    masol.addEventListener('click', function () { kodMasol(szoveg, masol); });
    gombok.appendChild(masol);
    if (opciok.megnyitas) {
      var nyit = UI.btn('Megnyitás a szerkesztőben', 'btn btn-small btn-ghost');
      nyit.type = 'button';
      nyit.addEventListener('click', function () { forditoMegnyit(szoveg, opciok.bemenet || ''); });
      gombok.appendChild(nyit);
    }
    fejlec.appendChild(gombok);
    return fejlec;
  }

  function kodBlokk(kod, opciok) {
    var doboz = el('div', 'kod-doboz');
    doboz.appendChild(kodFejlec(kod, opciok));
    doboz.appendChild(el('pre', 'kod-blokk', kod));
    return doboz;
  }

  /* R4: egységes tipp-doboz. */
  function tippDoboz(szoveg, cim) {
    var d = el('div', 'tipp-doboz');
    d.appendChild(el('span', 'td-ikon', '💡'));
    if (cim) { d.appendChild(el('strong', 'td-cim', cim + ' ')); }
    d.appendChild(document.createTextNode(szoveg));
    return d;
  }

  function leckeSorrend() {
    var out = [];
    T.modulok.forEach(function (m) { m.leckek.forEach(function (id) { out.push(id); }); });
    return out;
  }

  var leckeId = UI.parameter('l') || 'elso-program';
  var lecke = null;
  for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].id === leckeId) { lecke = LECKÉK[i]; break; } }

  if (!lecke) {
    var hiba = el('div', 'kartya');
    hiba.appendChild(el('h2', '', 'Nincs ilyen lecke'));
    hiba.appendChild(el('p', '', 'Válassz a tanulási úton elérhető leckék közül!'));
    var lista = el('div', 'gomb-sor');
    LECKÉK.forEach(function (l) { lista.appendChild(UI.link(l.cim, 'leckek.html?l=' + encodeURIComponent(l.id), 'btn btn-small btn-ghost')); });
    hiba.appendChild(lista);
    app.appendChild(hiba);
    return;
  }

  var lAllapot = state.leckek[lecke.id] || (state.leckek[lecke.id] = { kesz: false, lepes: 0, datum: N.mai() });
  var lepesIndex = 0;
  var fejDoboz = el('div');
  var savDoboz = UI.tanuloSav(state);
  var munkatér = el('div', 'lecke-racs');
  var navDoboz = el('nav', 'lecke-lepesek');
  navDoboz.setAttribute('aria-label', 'A lecke lépései');
  var kartyaDoboz = el('div');
  var mukoS = {};

  function ment() { N.ment(state); UI.frissitsSavat(); }

  function kovetkezoLecke() {
    var sor = leckeSorrend();
    var idx = sor.indexOf(lecke.id);
    return idx >= 0 && idx < sor.length - 1 ? sor[idx + 1] : '';
  }

  function fejRajzol() {
    fejDoboz.textContent = '';
    fejDoboz.appendChild(savDoboz);
    var k = el('div', 'kartya');
    k.style.marginTop = '16px';
    var cimek = el('div', 'cimke-sor');
    cimek.appendChild(UI.cimke(lecke.perc + ' perc'));
    cimek.appendChild(UI.cimke(lecke.tagek.szint));
    cimek.appendChild(UI.cimke(lecke.tagek.tema));
    (lecke.tagek.tipus || []).forEach(function (tp) { cimek.appendChild(UI.cimke(tp, 'cimke-kiemelt')); });
    if (lAllapot.kesz) { cimek.appendChild(UI.cimke('✓ Kész', 'cimke-jo')); }
    k.appendChild(cimek);
    var h = el('h2', '', lecke.cim);
    h.style.margin = '10px 0 6px';
    k.appendChild(h);
    var cel = LECKE_CEL[lecke.id];
    if (cel) {
      var celDoboz = el('div', 'lecke-cel');
      var celIkon = el('span', 'lc-ikon', '🎯');
      celIkon.setAttribute('aria-hidden', 'true');
      celDoboz.appendChild(celIkon);
      var celP = el('p');
      celP.appendChild(el('strong', '', 'Ebben a leckében megtanulod: '));
      celP.appendChild(document.createTextNode(cel.cel));
      celDoboz.appendChild(celP);
      k.appendChild(celDoboz);
    }
    var allapot = el('div', 'allapot-pont');
    allapot.appendChild(UI.pontSav(Math.min(LEPESEK.length, lAllapot.lepes || 0) + (lAllapot.kesz ? 0 : 0), LEPESEK.length));
    allapot.appendChild(el('span', 'apro', Math.min(LEPESEK.length, lAllapot.lepes || 0) + ' / ' + LEPESEK.length + ' lépés'));
    var kapcsok = el('span', 'gomb-sor');
    kapcsok.appendChild(UI.link('← Tanulási központ', 'tanul.html', 'btn btn-small btn-ghost'));
    kapcsok.appendChild(UI.link('Leckék', 'leckek.html', 'btn btn-small btn-ghost'));
    allapot.appendChild(kapcsok);
    k.appendChild(allapot);
    fejDoboz.appendChild(k);
  }

  function navRajzol() {
    navDoboz.textContent = '';
    navDoboz.appendChild(el('h2', '', 'A lecke lépései'));
    navDoboz.appendChild(el('p', 'lepes-aktualis', (lepesIndex + 1) + ' / ' + LEPESEK.length + ' lépés · ' + LEPESEK[lepesIndex].cim));
    var ol = el('ol', 'lepes-stepper');
    var aktualisGomb = null;
    LEPESEK.forEach(function (lp, index) {
      var li = el('li');
      var b = el('button');
      b.type = 'button';
      var kesz = index < lepesIndex;
      var aktualis = index === lepesIndex;
      b.className = kesz ? 'ls-kesz' : aktualis ? 'ls-aktualis' : 'ls-kovetkezo';
      if (aktualis) { b.setAttribute('aria-current', 'step'); aktualisGomb = b; }
      b.setAttribute('aria-label', (index + 1) + '. lépés: ' + lp.cim + (kesz ? ' – kész' : aktualis ? ' – aktuális' : ' – következő'));
      var jel = el('span', 'ls-jel', kesz ? '✓' : String(index + 1));
      jel.setAttribute('aria-hidden', 'true');
      b.appendChild(jel);
      b.appendChild(el('span', 'ls-szoveg', lp.cim));
      b.addEventListener('click', function () { lepesValt(index); });
      li.appendChild(b);
      ol.appendChild(li);
    });
    navDoboz.appendChild(ol);
    if (aktualisGomb && aktualisGomb.scrollIntoView) {
      try { aktualisGomb.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* régebbi böngésző */ }
    }
  }

  function lepesValt(index, nePotolj) {
    lepesIndex = Math.max(0, Math.min(LEPESEK.length - 1, index));
    if (!nePotolj) { lAllapot.lepes = Math.max(lAllapot.lepes || 0, lepesIndex + 1); ment(); }
    navRajzol();
    fejRajzol();
    renderLepes();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  }

  function lepesFej(szam, cim, alcim) {
    var h = el('h2');
    h.appendChild(el('span', 'lepes-szam', String(szam)));
    h.appendChild(document.createTextNode(cim));
    if (alcim) { h.appendChild(el('span', 'apro', ' · ' + alcim)); }
    return h;
  }

  function lepesVezerlok(kovetkezoCimke) {
    var sor = el('div', 'lepes-vezerlok');
    var vissza = UI.btn('← Előző', 'btn btn-small btn-ghost');
    vissza.disabled = lepesIndex === 0;
    vissza.addEventListener('click', function () { lepesValt(lepesIndex - 1); });
    sor.appendChild(vissza);
    if (lepesIndex < LEPESEK.length - 1) {
      var kov = UI.btn(kovetkezoCimke || 'Következő lépés →', 'btn btn-small btn-primary');
      kov.addEventListener('click', function () { lepesValt(lepesIndex + 1); });
      sor.appendChild(kov);
    } else {
      var tanul = UI.link('Vissza a tanulási központhoz', 'tanul.html', (lAllapot.kesz && kovetkezoLecke()) ? 'btn btn-small btn-ghost' : 'btn btn-small btn-primary');
      sor.appendChild(tanul);
    }
    return sor;
  }

  /* Egyszerű feleletválasztó magyarázattal. */
  function mcq(kerdes, valaszok, jo, magyarazat) {
    var doboz = el('div');
    doboz.appendChild(el('p', '', kerdes));
    var lista = el('div', 'valasz-lista');
    var gombok = [];
    var feedback = el('div');
    valaszok.forEach(function (v, idx) {
      var b = el('button', 'valasz-gomb', v);
      b.type = 'button';
      b.addEventListener('click', function () {
        gombok.forEach(function (g, gi) {
          g.disabled = true;
          if (gi === jo) { g.classList.add('is-helyes'); }
          if (gi === idx && idx !== jo) { g.classList.add('is-hibas'); }
        });
        feedback.textContent = '';
        feedback.appendChild(el('p', idx === jo ? 'siker' : 'figyelem', (idx === jo ? '✓ Így van! ' : 'Nem talált. A helyes válasz: „' + valaszok[jo] + '”. ') + (magyarazat || '')));
      });
      gombok.push(b);
      lista.appendChild(b);
    });
    doboz.appendChild(lista);
    doboz.appendChild(feedback);
    return doboz;
  }

  /* ---------- 1. Kampó ---------- */
  function kampoRender(kartya) {
    var k = lecke.kampo;
    kartya.appendChild(lepesFej(1, 'Kampó', 'találd ki előre'));
    kartya.appendChild(el('p', '', 'Futtatás előtt tippeld meg, mit fog kiírni a program. A tippelés segít megjegyezni: a tévedés is tanulás, nem hiba.'));
    kartya.appendChild(kodBlokk(k.kod, { fajl: 'tipp.py', megnyitas: true }));
    var m = mcq(k.kerdes, k.valaszok, k.jo, k.magyarazat);
    kartya.appendChild(m);
    kartya.appendChild(lepesVezerlok('Kép a működésről →'));
  }

  /* ---------- 2. Intuíció + kódvizualizáló ---------- */
  function intuicioRender(kartya) {
    var k = lecke.intuicio;
    kartya.appendChild(lepesFej(2, 'Kép a működésről', 'interaktív kódvizualizáló'));
    var szoveg = el('p');
    szoveg.textContent = k.szoveg;
    kartya.appendChild(szoveg);

    var viz = k.viz;
    var index = 0;
    var doboz = el('div', 'viz-doboz');
    var kodDoboz = el('div', 'viz-kod');
    var also = el('div', 'viz-also');
    var magyarazat = el('p', 'viz-magyarazat');
    var szamlalo = el('span', 'apro');
    var elozo = UI.btn('← Előző lépés', 'btn btn-small btn-ghost');
    var kov = UI.btn('Következő lépés →', 'btn btn-small btn-primary');
    var vezerlo = el('div', 'viz-vezerlo');
    vezerlo.appendChild(elozo); vezerlo.appendChild(kov); vezerlo.appendChild(szamlalo);

    function rajzol() {
      var ak = viz.lepesek[index];
      var sorok = viz.kod.split('\n');
      kodDoboz.textContent = '';
      sorok.forEach(function (s, si) {
        var span = el('span', 'viz-sor' + (ak.sor === si + 1 ? ' aktiv' : ''), s === '' ? ' ' : s);
        kodDoboz.appendChild(span);
        kodDoboz.appendChild(document.createTextNode('\n'));
      });
      also.textContent = '';
      var vp = el('div', 'viz-panel');
      vp.appendChild(el('h3', '', 'Változók'));
      var vErtek = el('div', 'viz-ertek');
      var kulcsok = Object.keys(ak.valtozok || {});
      vErtek.textContent = kulcsok.length ? kulcsok.map(function (ck) { return ck + ' = ' + ak.valtozok[ck]; }).join('\n') : '(nincs még változó)';
      vp.appendChild(vErtek);
      also.appendChild(vp);
      var kp = el('div', 'viz-panel');
      kp.appendChild(el('h3', '', 'Kimenet eddig'));
      kp.appendChild(el('div', 'viz-ertek', ak.kimenet ? ak.kimenet : '(még semmi)'));
      also.appendChild(kp);
      magyarazat.textContent = ak.magyarazat;
      szamlalo.textContent = (index + 1) + ' / ' + viz.lepesek.length + ' lépés';
      elozo.disabled = index === 0;
      kov.disabled = index === viz.lepesek.length - 1;
    }
    elozo.addEventListener('click', function () { if (index > 0) { index -= 1; rajzol(); } });
    kov.addEventListener('click', function () { if (index < viz.lepesek.length - 1) { index += 1; rajzol(); } });
    var kodResz = el('div', 'kod-doboz');
    kodResz.appendChild(kodFejlec(viz.kod, { fajl: 'kod.py', megnyitas: true }));
    kodResz.appendChild(kodDoboz);
    doboz.appendChild(kodResz);
    doboz.appendChild(also);
    doboz.appendChild(magyarazat);
    doboz.appendChild(vezerlo);
    kartya.appendChild(doboz);
    rajzol();
    kartya.appendChild(lepesVezerlok('Kidolgozott példa →'));
  }

  /* ---------- 3. Kidolgozott példa + szándékosan hibás kód ---------- */
  function peldaRender(kartya) {
    var k = lecke.pelda;
    kartya.appendChild(lepesFej(3, 'Kidolgozott példa', k.cim));
    kartya.appendChild(el('p', '', 'Olvasd el a kódot, tippeld meg a kérdést, majd futtasd le a böngésződben.'));

    var bemenetDoboz = el('div');
    var bemenet = null;
    if (k.bemenet !== undefined) {
      var cimke = el('label', 'apro', 'Bemenet (soronként egy érték) – a minta be van írva, átírhatod:');
      cimke.style.display = 'block';
      bemenet = el('textarea');
      bemenet.rows = 2;
      bemenet.value = k.bemenet;
      bemenet.setAttribute('aria-label', 'Bemenet a példaprogramhoz');
      bemenet.style.cssText = 'width:100%;padding:9px 12px;margin:6px 0 4px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
      bemenetDoboz.appendChild(cimke);
      bemenetDoboz.appendChild(bemenet);
    }
    var szerkesztoHely = el('div');
    var kimenetDoboz = el('div');
    var futGomb = UI.btn('▶ Futtatás', 'btn btn-primary btn-nagy');
    var szerk = window.PitonSzerkeszto.letrehoz(szerkesztoHely, { kod: k.kod, cim: 'pelda.py', onFuttat: futtat });

    function futtat() {
      futGomb.disabled = true;
      futGomb.textContent = 'Fut…';
      kimenetDoboz.textContent = '';
      kimenetDoboz.appendChild(el('p', 'apro', 'A Python betöltése és a futtatás…'));
      var be = bemenet ? bemenet.value : '';
      window.PitonFut.run(szerk.ertek(), be, { idokorlat: 3 }).then(function (r) {
        futGomb.disabled = false;
        futGomb.textContent = '▶ Futtatás';
        kimenetDoboz.textContent = '';
        if (r.error) {
          szerk.hibasSor(r.error.line || 0);
          kimenetDoboz.appendChild(UI.hibaDoboz(r.error, { kod: szerk.ertek(), valtozok: r.error.valtozok || [] }));
        } else {
          szerk.hibasSor(0);
          kimenetDoboz.appendChild(el('p', 'apro', 'Kimenet:'));
          kimenetDoboz.appendChild(el('pre', 'kod-blokk', r.output === '' ? '(a program nem írt ki semmit)' : r.output));
        }
      }).catch(function (hiba) {
        futGomb.disabled = false;
        futGomb.textContent = '▶ Futtatás';
        kimenetDoboz.textContent = '';
        kimenetDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba') + ' Próbáld újra kicsit később.'));
      });
    }
    futGomb.addEventListener('click', futtat);

    kartya.appendChild(szerkesztoHely);
    kartya.appendChild(bemenetDoboz);
    var sor = el('div', 'gomb-sor');
    sor.appendChild(futGomb);
    sor.appendChild(el('span', 'apro', 'Várt kimenet alul – a Futtatás nem értékel, csak megmutatja, mit csinál a kód.'));
    kartya.appendChild(sor);
    kartya.appendChild(kimenetDoboz);

    var vart = el('details');
    vart.style.marginTop = '10px';
    vart.appendChild(el('summary', '', 'Várt kimenet megtekintése'));
    vart.appendChild(el('pre', 'kod-blokk', k.kimenet));
    kartya.appendChild(vart);

    kartya.appendChild(mcq(k.kerdes, k.valaszok, k.jo, k.magyarazat));

    if (k.hibas) {
      var hk = el('div', 'kartya kartya-szurke');
      hk.style.marginTop = '18px';
      hk.appendChild(el('h3', '', '🔎 ' + k.hibas.cim));
      hk.appendChild(el('p', 'apro', 'Ez a kód szándékosan hibás. Futtasd le, olvasd el a magyar hibaüzenetet (mi történt, miért, mit próbálj), és utána nézd meg a javítást!'));
      var hHely = el('div');
      var hKimenet = el('div');
      var hSzerk = window.PitonSzerkeszto.letrehoz(hHely, { kod: k.hibas.kod, cim: 'hibas.py', onFuttat: hFuttat });
      var hGomb = UI.btn('▶ Futtatás – mutasd a hibát', 'btn btn-small btn-primary');
      hGomb.addEventListener('click', hFuttat);
      var magyarazatDoboz = el('div', 'figyelem');
      magyarazatDoboz.hidden = true;
      magyarazatDoboz.textContent = 'Javítás: ' + k.hibas.magyarazat;
      function hFuttat() {
        hGomb.disabled = true;
        hKimenet.textContent = '';
        hKimenet.appendChild(el('p', 'apro', 'Fut…'));
        window.PitonFut.run(hSzerk.ertek(), k.hibas.bemenet || '', { idokorlat: 3 }).then(function (r) {
          hGomb.disabled = false;
          hKimenet.textContent = '';
          if (r.error) {
            hSzerk.hibasSor(r.error.line || 0);
            hKimenet.appendChild(UI.hibaDoboz(r.error, { kod: hSzerk.ertek(), valtozok: r.error.valtozok || [] }));
          } else {
            hKimenet.appendChild(el('p', 'figyelem', 'Ez a kód lefutott. Most éppen nem volt benne hiba – alakítsd át, hogy lásd a hibát, vagy olvasd el a javítást.'));
          }
          magyarazatDoboz.hidden = false;
        }).catch(function () {
          hGomb.disabled = false;
          hKimenet.textContent = '';
          hKimenet.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el. Próbáld újra kicsit később.'));
        });
      }
      hk.appendChild(hHely);
      hk.appendChild(hGomb);
      hk.appendChild(hKimenet);
      hk.appendChild(magyarazatDoboz);
      kartya.appendChild(hk);
    }
    kartya.appendChild(lepesVezerlok('Parsons-feladat →'));
  }

  /* ---------- 4. Parsons-feladat ---------- */
  function seededShuffle(lista, seed) {
    var out = lista.slice();
    var s = Number(seed) || 1;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function parsonsRender(kartya) {
    var k = lecke.parsons;
    kartya.appendChild(lepesFej(4, 'Parsons-feladat', 'rakd sorba a kódblokkokat'));
    kartya.appendChild(el('p', '', k.utasitas));
    kartya.appendChild(el('p', 'apro', 'A blokkokat a ▲ ▼ gombokkal mozgathatod (mobilon is kényelmes). Először gondold végig a sorrendet, aztán ellenőrizz!'));
    var n = k.blokkok.length;
    var seed = 0;
    for (var ci = 0; ci < lecke.id.length; ci++) { seed = (seed * 31 + lecke.id.charCodeAt(ci)) >>> 0; }
    var sorrend = seededShuffle(k.blokkok.map(function (_, idx) { return idx; }), seed + 7);
    var valtozatlan = sorrend.every(function (v, idx) { return v === idx; });
    if (valtozatlan && n > 1) { var els = sorrend[0]; sorrend[0] = sorrend[1]; sorrend[1] = els; }

    var lista = el('div', 'parsons-lista');
    var feedback = el('div');
    var ellenoriz = UI.btn('✓ Ellenőrzés', 'btn btn-primary');

    function rajzol() {
      lista.textContent = '';
      sorrend.forEach(function (blokkIdx, pos) {
        var b = el('div', 'parsons-blokk');
        b.appendChild(el('span', 'pb-szam', String(pos + 1)));
        b.appendChild(el('span', 'pb-kod', k.blokkok[blokkIdx]));
        var gombok = el('span', 'pb-gombok');
        var fel = el('button', '', '▲'); fel.type = 'button';
        fel.setAttribute('aria-label', 'Blokk feljebb: ' + k.blokkok[blokkIdx].trim());
        fel.disabled = pos === 0;
        fel.addEventListener('click', function () { mozgat(pos, -1); });
        var le = el('button', '', '▼'); le.type = 'button';
        le.setAttribute('aria-label', 'Blokk lejjebb: ' + k.blokkok[blokkIdx].trim());
        le.disabled = pos === sorrend.length - 1;
        le.addEventListener('click', function () { mozgat(pos, 1); });
        gombok.appendChild(fel); gombok.appendChild(le);
        b.appendChild(gombok);
        lista.appendChild(b);
      });
    }
    function mozgat(pos, irany) {
      var uj = pos + irany;
      if (uj < 0 || uj >= sorrend.length) { return; }
      var t = sorrend[pos]; sorrend[pos] = sorrend[uj]; sorrend[uj] = t;
      feedback.textContent = '';
      rajzol();
    }
    ellenoriz.addEventListener('click', function () {
      var jo = sorrend.every(function (v, idx) { return v === idx; });
      feedback.textContent = '';
      if (jo) {
        var szoveg = '✓ Tökéletes sorrend! ' + (k.tipp || '');
        if (!lAllapot.parsonsKesz) {
          lAllapot.parsonsKesz = true;
          var xp = N.xpHozzaad(state, 5);
          szoveg += ' (+5 XP)';
          ment();
        }
        feedback.appendChild(el('p', 'siker', szoveg));
      } else {
        feedback.appendChild(tippDoboz('Még nem jó a sorrend. Kérdés: melyik sor kell feltétlenül elsőnek, ami nélkül a többi nem tud működni? Használd a tippet: ' + k.tipp, 'Tipp:'));
      }
    });
    rajzol();
    kartya.appendChild(lista);
    kartya.appendChild(ellenoriz);
    kartya.appendChild(feedback);
    kartya.appendChild(lepesVezerlok('Kiegészítős feladat →'));
  }

  /* ---------- 5. Kiegészítős mikro-lépés ---------- */
  function kiegRender(kartya) {
    var k = lecke.kieg;
    kartya.appendChild(lepesFej(5, 'Kiegészítős feladat', 'egy hiányzó rész'));
    kartya.appendChild(el('p', '', k.utasitas));
    var kodDoboz = el('pre', 'kod-blokk');
    var feedback = el('div');
    var valasztott = -1;
    var probalt = 0;
    var gombok = [];
    var reszek = el('div', 'kieg-reszek');

    function kodMost() {
      var resz = valasztott >= 0 ? k.reszek[valasztott] : '___';
      return k.kod.replace('___', resz);
    }
    function rajzol() {
      kodDoboz.textContent = kodMost();
      gombok.forEach(function (g, i) { g.setAttribute('aria-pressed', valasztott === i ? 'true' : 'false'); g.classList.toggle('btn-primary', valasztott === i); });
    }
    k.reszek.forEach(function (r, idx) {
      var b = UI.btn(r, 'btn btn-small btn-ghost');
      b.setAttribute('aria-pressed', 'false');
      b.style.fontFamily = 'var(--mono)';
      b.addEventListener('click', function () { valasztott = idx; feedback.textContent = ''; rajzol(); });
      gombok.push(b);
      reszek.appendChild(b);
    });
    var ellenoriz = UI.btn('✓ Ellenőrzés', 'btn btn-primary');
    ellenoriz.addEventListener('click', function () {
      if (valasztott < 0) { feedback.textContent = ''; feedback.appendChild(el('p', 'figyelem', 'Előbb válassz egy lehetőséget!')); return; }
      ellenoriz.disabled = true;
      feedback.textContent = '';
      feedback.appendChild(el('p', 'apro', 'Ellenőrzés…'));
      var tesztek = (k.tesztek || []).map(function (t) { return Object.assign({ lathato: true }, t); });
      window.PitonFut.tests(kodMost(), tesztek, { idokorlat: 2, osszIdo: 5 }).then(function (eredmenyek) {
        ellenoriz.disabled = false;
        probalt += 1;
        var ertek = E.ertekel(tesztek, eredmenyek);
        feedback.textContent = '';
        feedback.appendChild(UI.tesztekDoboz(ertek));
        if (ertek.sikeres) {
          var s = 'Ügyes! Ez a rész a helyén van.';
          if (!lAllapot.kiegKesz) {
            lAllapot.kiegKesz = true;
            N.xpHozzaad(state, 5);
            s += ' (+5 XP)';
            ment();
          }
          feedback.appendChild(el('p', 'siker', s));
        } else if (ertek.elsoBukas && ertek.elsoBukas.hiba) {
          feedback.appendChild(UI.hibaDoboz(ertek.elsoBukas.hiba, { kod: kodMost() }));
        }
      }).catch(function () {
        ellenoriz.disabled = false;
        feedback.textContent = '';
        feedback.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el. Próbáld újra kicsit később.'));
      });
    });
    kartya.appendChild(el('p', 'apro', 'Egészítsd ki a kódot az egyik lehetőséggel:'));
    kartya.appendChild(reszek);
    kartya.appendChild(kodDoboz);
    kartya.appendChild(ellenoriz);
    kartya.appendChild(feedback);
    rajzol();
    kartya.appendChild(lepesVezerlok('Kihívás →'));
  }

  /* ---------- 6. Kihívás: Futtatás / Ellenőrzés, tipp-létra ---------- */
  function kihivasRender(kartya) {
    var k = lecke.kihivas;
    kartya.appendChild(lepesFej(6, 'Kihívás', 'üres szerkesztő'));

    var ut = el('div');
    String(k.utasitas).split('\n').forEach(function (sor) { ut.appendChild(el('p', '', sor)); });
    if (lecke.tagek && lecke.tagek.tipus) {
      var cimek = el('div', 'cimke-sor');
      (lecke.tagek.tipus || []).forEach(function (tp) { cimek.appendChild(UI.cimke(tp, 'cimke-kiemelt')); });
      cimek.appendChild(UI.cimke('Nehézség: ' + k.nehezseg + '/3'));
      ut.appendChild(cimek);
    }
    /* R5: három feliratozott zóna – Feladat / A kódod / Kimenet. */
    var zonaDoboz = el('div', 'zona-racs');
    zonaDoboz.setAttribute('data-zona', 'feladat');

    /* Mobil fülek: Feladat / Kód / Kimenet. */
    var fulek = el('div', 'zona-fulek');
    fulek.setAttribute('role', 'tablist');
    fulek.setAttribute('aria-label', 'A kódírás részei');
    [['feladat', 'Feladat'], ['kod', 'Kód'], ['kimenet', 'Kimenet']].forEach(function (f) {
      var fb = el('button', 'zona-ful', f[1]);
      fb.type = 'button';
      fb.setAttribute('role', 'tab');
      fb.setAttribute('data-ful', f[0]);
      fb.addEventListener('click', function () { zonaValt(f[0]); });
      fulek.appendChild(fb);
    });
    kartya.appendChild(fulek);

    function zonaValt(nev) {
      zonaDoboz.setAttribute('data-zona', nev);
      Array.prototype.forEach.call(fulek.children, function (b) {
        var aktiv = b.getAttribute('data-ful') === nev;
        b.setAttribute('aria-selected', aktiv ? 'true' : 'false');
        b.classList.toggle('is-aktiv', aktiv);
      });
    }

    /* 1. zóna: Feladat – összecsukható. */
    var feladatZona = el('section', 'zona zona-feladat');
    feladatZona.setAttribute('aria-label', 'Feladat');
    var fzFej = el('div', 'zona-fej');
    fzFej.appendChild(el('h3', 'zona-cim', 'Feladat'));
    var csukGomb = UI.btn('Összecsukás', 'btn btn-small btn-ghost zona-csuk');
    csukGomb.type = 'button';
    csukGomb.setAttribute('aria-expanded', 'true');
    csukGomb.setAttribute('aria-controls', 'lecke-feladat-torzs');
    fzFej.appendChild(csukGomb);
    feladatZona.appendChild(fzFej);
    var fzTorzs = el('div', 'zona-torzs');
    fzTorzs.id = 'lecke-feladat-torzs';

    var ut = el('div');
    ut.appendChild(el('h4', 'zona-feladat-cim', lecke.cim + ' – kihívás'));
    String(k.utasitas).split('\n').forEach(function (sor) { ut.appendChild(el('p', '', sor)); });
    if (lecke.tagek && lecke.tagek.tipus) {
      var cimek = el('div', 'cimke-sor');
      (lecke.tagek.tipus || []).forEach(function (tp) { cimek.appendChild(UI.cimke(tp, 'cimke-kiemelt')); });
      cimek.appendChild(UI.cimke('Nehézség: ' + k.nehezseg + '/3'));
      ut.appendChild(cimek);
    }
    fzTorzs.appendChild(ut);

    var minta = el('div', 'racs racs-2');
    var m1 = el('div', 'viz-panel');
    m1.appendChild(el('h3', '', 'Minta bemenet'));
    m1.appendChild(el('div', 'viz-ertek', k.minta.bemenet ? k.minta.bemenet : '(nincs bemenet)'));
    minta.appendChild(m1);
    var m2 = el('div', 'viz-panel');
    m2.appendChild(el('h3', '', 'Minta kimenet'));
    m2.appendChild(el('div', 'viz-ertek', k.minta.kimenet));
    minta.appendChild(m2);
    fzTorzs.appendChild(minta);
    fzTorzs.appendChild(el('p', 'apro', 'A tesztek a teljes kimenetet hasonlítják össze; a sorvégi szóközök és a záró üres sorok nem számítanak. A „Futtatás” csak kipróbál, az „Ellenőrzés” értékel: látható és rejtett tesztekkel, részpontszámmal.'));
    feladatZona.appendChild(fzTorzs);
    csukGomb.addEventListener('click', function () {
      var csukva = feladatZona.classList.toggle('is-csukva');
      fzTorzs.hidden = csukva;
      csukGomb.textContent = csukva ? 'Kinyitás' : 'Összecsukás';
      csukGomb.setAttribute('aria-expanded', csukva ? 'false' : 'true');
    });
    zonaDoboz.appendChild(feladatZona);

    /* 2. zóna: A kódod – a legnagyobb terület. */
    var kodZona = el('section', 'zona zona-kod');
    kodZona.setAttribute('aria-label', 'A kódod');
    var kzFej = el('div', 'zona-fej');
    kzFej.appendChild(el('h3', 'zona-cim', 'A kódod'));
    kodZona.appendChild(kzFej);

    var szerkesztoHely = el('div');
    var editor = window.PitonSzerkeszto.letrehoz(szerkesztoHely, {
      kod: lAllapot.kod || k.starter, cim: 'megoldas.py', mentve: true, alapkod: k.starter, magassag: 260,
      onFuttat: function () { futtat(); },
      onValtozas: function (szoveg) { lAllapot.kod = szoveg; mentIdozit(); },
      onAlaphelyzet: function () { lAllapot.kod = k.starter; ment(); editor.mentve(); }
    });
    var mentIdozit = (function () { var t = null; return function () { clearTimeout(t); t = setTimeout(function () { ment(); editor.mentve(); }, 500); }; }());
    kodZona.appendChild(szerkesztoHely);

    var bemenetDoboz = el('div', 'zona-bemenet');
    var bemenetCimke = el('label', 'apro', 'Bemenet a Futtatáshoz (a minta be van írva):');
    bemenetCimke.style.display = 'block';
    var bemenet = el('textarea');
    bemenet.rows = 2;
    bemenet.value = k.minta.bemenet || '';
    bemenet.setAttribute('aria-label', 'Bemenet a futtatáshoz');
    bemenet.style.cssText = 'width:100%;padding:9px 12px;margin:4px 0 8px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
    bemenetDoboz.appendChild(bemenetCimke);
    bemenetDoboz.appendChild(bemenet);
    kodZona.appendChild(bemenetDoboz);
    zonaDoboz.appendChild(kodZona);

    /* 3. zóna: Kimenet. */
    var kimenetZona = el('section', 'zona zona-kimenet');
    kimenetZona.setAttribute('aria-label', 'Kimenet');
    var kzKimenetFej = el('div', 'zona-fej');
    kzKimenetFej.appendChild(el('h3', 'zona-cim', 'Kimenet'));
    var allapotChip = el('span', 'kimenet-chip');
    allapotChip.hidden = true;
    kzKimenetFej.appendChild(allapotChip);
    kimenetZona.appendChild(kzKimenetFej);
    var kimenetDoboz = el('div', 'kimenet-torzs');
    var eredmenyDoboz = el('div');
    eredmenyDoboz.setAttribute('aria-live', 'polite');
    var uresAllapot = el('div', 'kimenet-ures');
    var uresIkon = el('span', 'ku-ikon', '▷');
    uresIkon.setAttribute('aria-hidden', 'true');
    uresAllapot.appendChild(uresIkon);
    uresAllapot.appendChild(el('p', '', 'Még nincs kimenet. Írd meg a kódot, majd nyomd meg a Futtatást vagy az Ellenőrzést – az eredmény itt jelenik meg.'));
    kimenetDoboz.appendChild(uresAllapot);
    kimenetZona.appendChild(kimenetDoboz);
    kimenetZona.appendChild(eredmenyDoboz);
    zonaDoboz.appendChild(kimenetZona);
    kartya.appendChild(zonaDoboz);

    /* Állandó (ragadós) Futtatás / Ellenőrzés sáv. */
    var gombSor = el('div', 'gomb-sor lepes-akcio-sav');
    var futtGomb = UI.btn('▶ Futtatás', 'btn btn-ghost btn-nagy akcio-futt');
    futtGomb.type = 'button';
    futtGomb.id = 'lecke-futtat';
    var ellenorizGomb = UI.btn('✓ Ellenőrzés', 'btn btn-primary btn-nagy akcio-ellenoriz');
    ellenorizGomb.type = 'button';
    ellenorizGomb.id = 'lecke-ellenoriz';
    /* R8: ring → pipa/kereszt állapotjel a gombon (ugyanaz az elem morphol). */
    function gombJel(gomb) {
      var jel = document.createElement('span');
      jel.className = 'gomb-jel';
      jel.setAttribute('aria-hidden', 'true');
      jel.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><circle class="gj-gyuru" cx="12" cy="12" r="9"/><path class="gj-pipa" d="M7.5 12.6l3 3 6.2-7.2"/><path class="gj-x" d="M8 8l8 8M16 8l-8 8"/></svg>';
      gomb.appendChild(jel);
    }
    gombJel(futtGomb);
    gombJel(ellenorizGomb);
    gombSor.appendChild(futtGomb);
    gombSor.appendChild(ellenorizGomb);
    gombSor.appendChild(el('span', 'apro akcio-mell', 'Futtatás: kipróbál · Ellenőrzés: értékel'));
    kartya.appendChild(gombSor);
    zonaValt('feladat');

    /* Gomb-állapot: azonnali letiltás, a pörgő jelzés csak 300 ms után jelenik meg. */
    var lassuIdozit = {};
    var eredmenyIdozit = {};
    function gombAllapot(gomb, aktiv, eredmeny) {
      gomb.disabled = aktiv;
      gomb.classList.toggle('is-fut', aktiv);
      clearTimeout(eredmenyIdozit[gomb.id]);
      if (aktiv) {
        gomb.classList.remove('is-kesz', 'is-hiba');
        clearTimeout(lassuIdozit[gomb.id]);
        lassuIdozit[gomb.id] = setTimeout(function () {
          if (gomb.classList.contains('is-fut')) { gomb.classList.add('is-lassu'); }
        }, 300);
      } else {
        clearTimeout(lassuIdozit[gomb.id]);
        gomb.classList.remove('is-lassu');
        if (eredmeny === 'kesz' || eredmeny === 'hiba') {
          gomb.classList.remove('is-kesz', 'is-hiba');
          void gomb.offsetWidth;
          gomb.classList.add(eredmeny === 'kesz' ? 'is-kesz' : 'is-hiba');
          eredmenyIdozit[gomb.id] = setTimeout(function () { gomb.classList.remove('is-kesz', 'is-hiba'); }, 1100);
        }
      }
    }

    function kimenetKi(szoveg) {
      kimenetDoboz.hidden = false;
      kimenetDoboz.textContent = '';
      if (szoveg === '' || szoveg === null || szoveg === undefined) {
        var u = el('div', 'kimenet-ures');
        var ik = el('span', 'ku-ikon', '▷');
        ik.setAttribute('aria-hidden', 'true');
        u.appendChild(ik);
        u.appendChild(el('p', '', 'A program lefutott, de nem írt ki semmit.'));
        kimenetDoboz.appendChild(u);
        return;
      }
      kimenetDoboz.appendChild(el('p', 'kimenet-felirat', 'Kimenet'));
      kimenetDoboz.appendChild(el('pre', 'kod-blokk', szoveg));
    }

    var leckeFeladatId = 'lecke:' + lecke.id;
    var feladatAllapot = state.feladatok[leckeFeladatId] || null;
    mukoS.tippek = feladatAllapot ? (feladatAllapot.tippek || 0) : 0;
    mukoS.tutorKorok = 0;
    mukoS.probalkozasok = feladatAllapot ? (feladatAllapot.probalkozasok || 0) : 0;
    mukoS.megoldasLattam = !!lAllapot.megoldasLattam;
    mukoS.hiba = null;

    /* Tipp-létra */
    var tippPanel = el('div', 'tipp-doboz tipp-letra');
    tippPanel.appendChild(el('h3', '', '💡 Tipp-létra'));
    tippPanel.appendChild(el('p', 'apro', 'Először irány (ingyenes), aztán részlet (8 XP), végül megoldás-részlet (20 XP). A tippek ára a feladat XP-jéből vonódik le – a tudásod nem csökken.'));
    var tippLista = el('ul', 'lista-tiszta');
    var tippGomb = UI.btn('Tipp kérése', 'btn btn-small btn-ghost');
    var megoldasGomb = UI.btn('Megoldás megtekintése', 'btn btn-small btn-ghost');
    var megoldasDoboz = el('div');
    var tippSor = el('div', 'gomb-sor');
    tippSor.appendChild(tippGomb);
    tippSor.appendChild(megoldasGomb);
    tippPanel.appendChild(tippLista);
    tippPanel.appendChild(tippSor);
    tippPanel.appendChild(megoldasDoboz);
    kartya.appendChild(tippPanel);

    function tippRajzol() {
      tippLista.textContent = '';
      for (var i = 0; i < mukoS.tippek && i < k.tippek.length; i++) {
        tippLista.appendChild(el('li', '', (i + 1) + '. ' + E.TIPP_NEV[i] + ': ' + k.tippek[i]));
      }
      var letra = E.tippLetra(k.tippek, mukoS.tippek);
      if (letra.kovetkezo) {
        tippGomb.hidden = false;
        tippGomb.disabled = false;
        tippGomb.textContent = '💡 ' + letra.kovetkezo.nev + ' kérése (' + (letra.kovetkezo.koltseg ? letra.kovetkezo.koltseg + ' XP' : 'ingyenes') + ')';
      } else {
        tippGomb.hidden = true;
      }
      var megNyithato = mukoS.probalkozasok >= 2 || mukoS.tippek >= k.tippek.length;
      megoldasGomb.disabled = !megNyithato || mukoS.megoldasLattam;
      megoldasGomb.title = megNyithato ? '' : 'Két sikertelen ellenőrzés vagy mindhárom tipp után nyitható meg.';
      if (!megNyithato) { megoldasGomb.textContent = 'Megoldás (2 próba után)'; }
    }
    tippGomb.addEventListener('click', function () {
      var letra = E.tippLetra(k.tippek, mukoS.tippek);
      if (!letra.kovetkezo) { return; }
      mukoS.tippek += 1;
      tippRajzol();
      tippLista.lastChild.scrollIntoView({ block: 'nearest' });
    });
    megoldasGomb.addEventListener('click', function () {
      if (megoldasGomb.disabled) { return; }
      mukoS.megoldasLattam = true;
      lAllapot.megoldasLattam = true;
      ment();
      megoldasDoboz.textContent = '';
      megoldasDoboz.appendChild(el('p', 'figyelem', 'Ez a minta-megoldás. Ha megnézted, a feladatért már nem jár XP – de a késznek számít, és a következőt újra magadtól oldhatod meg.'));
      megoldasDoboz.appendChild(kodBlokk(k.megoldas, { fajl: 'megoldas.py', megnyitas: true }));
      tippRajzol();
    });

    function tesztekListaja() {
      var lathato = (k.lathato || []).map(function (t) { return Object.assign({}, t, { lathato: true }); });
      var rejtett = (k.rejtett || []).map(function (t) { return Object.assign({}, t, { lathato: false }); });
      return lathato.concat(rejtett);
    }

    function futtat() {
      if (futtGomb.disabled) { return; }
      gombAllapot(futtGomb, true);
      kimenetDoboz.hidden = false;
      kimenetDoboz.textContent = '';
      kimenetDoboz.appendChild(el('p', 'apro', 'Fut… (első alkalommal a Python betöltése 2–5 másodperc lehet)'));
      allapotChip.hidden = true;
      window.PitonFut.run(editor.ertek(), bemenet.value, { idokorlat: 3 }).then(function (r) {
        gombAllapot(futtGomb, false, r.error ? 'hiba' : 'kesz');
        if (r.error) {
          mukoS.hiba = r.error;
          kimenetDoboz.textContent = '';
          kimenetDoboz.appendChild(UI.hibaDoboz(r.error, { kod: editor.ertek(), valtozok: r.error.valtozok || [] }));
          editor.hibasSor(r.error.line || 0);
          zonaValt('kod');
        } else {
          mukoS.hiba = null;
          editor.hibasSor(0);
          kimenetKi(r.output);
          zonaValt('kimenet');
        }
      }).catch(function (hiba) {
        gombAllapot(futtGomb, false, 'hiba');
        kimenetDoboz.textContent = '';
        kimenetDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
        zonaValt('kimenet');
      });
    }

    function ellenoriz() {
      if (ellenorizGomb.disabled) { return; }
      gombAllapot(ellenorizGomb, true);
      gombAllapot(futtGomb, true);
      kimenetDoboz.hidden = true;
      allapotChip.hidden = true;
      eredmenyDoboz.textContent = '';
      eredmenyDoboz.appendChild(el('p', 'apro', 'Tesztek futtatása… (első alkalommal a Python betöltése 2–5 másodperc lehet)'));
      var tesztek = tesztekListaja();
      var kod = editor.ertek();
      lAllapot.kod = kod;
      window.PitonFut.tests(kod, tesztek, { idokorlat: 2, osszIdo: 6 }).then(function (eredmenyek) {
        var ertek = E.ertekel(tesztek, eredmenyek);
        gombAllapot(ellenorizGomb, false, ertek.sikeres ? 'kesz' : 'hiba');
        gombAllapot(futtGomb, false);
        var hibak = [];
        var elsoHiba = null;
        eredmenyek.forEach(function (r) { if (r.hiba) { hibak.push(r.hiba.type); if (!elsoHiba) { elsoHiba = r.hiba; } } });
        mukoS.probalkozasok += 1;
        var marVolt = !!(state.feladatok[leckeFeladatId] && state.feladatok[leckeFeladatId].megoldva);
        var xpErtek = E.xp({ nehezseg: k.nehezseg, tippek: mukoS.tippek, tutorKorok: mukoS.tutorKorok, ujra: marVolt || mukoS.megoldasLattam });
        var r = N.kiserletRogzit(state, {
          feladatId: leckeFeladatId, siker: ertek.sikeres, reszpont: ertek.reszpont, hibak: hibak,
          tippek: mukoS.tippek, tutorKorok: 0, xp: xpErtek, fogalom: lecke.fogalom, forras: 'lecke',
          tagek: { tema: lecke.tagek.tema, tipus: lecke.tagek.tipus.join(', ') }
        });
        mukoS.tutorKorok = 0;
        if (ertek.sikeres) {
          if (mukoS.hiba) { mukoS.hiba = null; }
          editor.hibasSor(0);
          (lecke.srs || []).forEach(function (kartya2) { N.srsHozzaad(state, { id: kartya2.id, kerdes: kartya2.kerdes, valasz: kartya2.valasz, forras: lecke.cim, tema: lecke.tagek.tema }, N.mai()); });
          var leckeEredmeny = N.leckeKesz(state, lecke.id, 15);
          if (leckeEredmeny.uj) { r.xp += leckeEredmeny.xp; r.ujJelvenyek = r.ujJelvenyek.concat(leckeEredmeny.ujJelvenyek || []); }
          lAllapot.kesz = true;
          lAllapot.megoldasLattam = mukoS.megoldasLattam;
        }
        ment();
        tippRajzol();
        eredmenyDoboz.textContent = '';
        eredmenyDoboz.appendChild(UI.tesztekDoboz(ertek));
        allapotChip.hidden = false;
        allapotChip.className = 'kimenet-chip ' + (ertek.sikeres ? 'is-jo' : 'is-hibas');
        allapotChip.textContent = (ertek.sikeres ? '✓ ' : '✗ ') + ertek.atment + ' / ' + ertek.osszes + ' teszt';
        if (!ertek.sikeres) {
          eredmenyDoboz.appendChild(el('p', 'apro', 'A zöld teszt teljesült. A pirosnál a várt és a kapott kimenetet látod – a rejtett teszt részleteit nem mutatjuk meg.'));
        }
        zonaValt('kimenet');
        if (elsoHiba) {
          mukoS.hiba = elsoHiba;
          editor.hibasSor(elsoHiba.line || 0);
          eredmenyDoboz.appendChild(UI.hibaDoboz(elsoHiba, { kod: kod, valtozok: elsoHiba.valtozok || [] }));
        }
        if (ertek.sikeres) {
          var jutalom = r.xp > 0 ? ('+' + r.xp + ' XP') : (marVolt ? 'Ismétlés: a gyakorlás számít, XP nem jár érte.' : 'A megoldás megtekintése miatt XP nem jár – a feladat akkor is kész.');
          var sikerDoboz = el('div', 'siker');
          sikerDoboz.appendChild(el('strong', '', '🎉 Kész! ' + jutalom));
          sikerDoboz.appendChild(el('p', '', 'A lecke teljesítve, a hibabank-kártyák bekerültek az ismétlésbe. Tovább a tutorhoz, az érettségi kapcsolathoz és a mini-projekthez!'));
          if (r.ujJelvenyek && r.ujJelvenyek.length) {
            sikerDoboz.appendChild(el('p', 'apro', 'Új jelvény: ' + r.ujJelvenyek.map(function (j) { return (T.jelvenyek[j] && T.jelvenyek[j].nev) || j; }).join(', ')));
          }
          if (LECKE_CEL[lecke.id]) {
            sikerDoboz.appendChild(el('p', 'siker-tudom', 'Most már tudod: ' + LECKE_CEL[lecke.id].tudom));
          }
          eredmenyDoboz.appendChild(sikerDoboz);
          pulz(sikerDoboz);
          fejRajzol();
          navRajzol();
        } else if (ertek.elsoBukas && ertek.elsoBukas.lathato) {
          var tipp = el('p', 'figyelem', 'Az első bukó teszt részletei feljebb láthatók (várt és kapott érték). Ha elakadtál, kérj tippet a tipp-létraval, vagy kérdezd a tutort a következő lépésben.');
          eredmenyDoboz.appendChild(tipp);
        }
      }).catch(function (hiba) {
        gombAllapot(ellenorizGomb, false, 'hiba');
        gombAllapot(futtGomb, false);
        eredmenyDoboz.textContent = '';
        eredmenyDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba') + ' Próbáld újra kicsit később.'));
      });
    }
    futtGomb.addEventListener('click', futtat);
    ellenorizGomb.addEventListener('click', ellenoriz);
    tippRajzol();

    if (lAllapot.kesz) {
      eredmenyDoboz.appendChild(el('p', 'siker', 'Ezt a kihívást már megoldottad. Nyugodtan próbáld újra, vagy lépj tovább!'));
    }
    kartya.appendChild(lepesVezerlok('Tutor →'));
  }

  /* ---------- 7. Szókratészi tutor ---------- */
  function hibaprofilTop() {
    return Object.keys(state.hibaprofil || {}).sort(function (a, b) { return state.hibaprofil[b] - state.hibaprofil[a]; }).slice(0, 3);
  }

  function tutorRender(kartya) {
    var k = lecke.kihivas;
    kartya.appendChild(lepesFej(7, 'Szókratészi tutor', 'kérdésekkel vezet, nem ad kész megoldást'));
    kartya.appendChild(el('p', '', 'A tutor látja a feladatot, a kódodat és a legutóbbi hibádat. Nem ad kész megoldást: rákérdez, mi történt, miért, és egy konkrét következő lépést javasol. Minden kör 5 XP-be kerül (a feladat XP-jéből), és naponta legfeljebb 12 kört használhatsz – így nem lehet vele csalni.'));

    var szabaly = el('div', 'figyelem');
    szabaly.appendChild(el('strong', '', 'A tutor szabályai: '));
    szabaly.appendChild(document.createTextNode('nincs kész megoldás, egy kérdés körönként, magyar nyelv, hibáztatás nélkül. Ha a tanuló kész megoldást kér, a tutor udvariasan elutasítja, és a tipp-létra következő fokát ajánlja. A beszélgetés helyben zajlik; ha az oldal üzemeltetője beállított LLM-végpontot, akkor csak a feladat, a kód és a hibaüzenet megy el szerveroldalra.'));
    kartya.appendChild(szabaly);

    var mod = state.beallitasok.tutorMod || 'teljes';
    if (mod === 'kikapcsolva' || mod === 'hint') {
      kartya.appendChild(el('p', 'figyelem', 'A tutor jelenleg „' + (PitonTutor.MODOK[mod] && PitonTutor.MODOK[mod].nev || mod) + '” módban van. ' + (PitonTutor.MODOK[mod] && PitonTutor.MODOK[mod].leiras || '')));
    }

    if (!state.nev) {
      var nevDoboz = el('div', 'kartya kartya-szurke');
      nevDoboz.appendChild(el('p', '', 'A tutor használatához adj meg egy becenevet (nem kell valódi név, és nem kerül el sehonnan – csak a saját böngésződben tároljuk).'));
      var nevSor = el('div', 'gomb-sor');
      var nevInput = el('input');
      nevInput.type = 'text';
      nevInput.maxLength = 40;
      nevInput.placeholder = 'Becenév (pl. Pityu)';
      nevInput.setAttribute('aria-label', 'Becenév');
      nevInput.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);';
      var nevGomb = UI.btn('Mentés', 'btn btn-primary');
      nevGomb.addEventListener('click', function () {
        var nev = N.profil(state, nevInput.value);
        if (!nev) { UI.toast('Írj be egy becenevet!'); return; }
        ment();
        lepesValt(lepesIndex, true);
      });
      nevSor.appendChild(nevInput);
      nevSor.appendChild(nevGomb);
      nevDoboz.appendChild(nevSor);
      kartya.appendChild(nevDoboz);
    }

    var doboz = el('div', 'tutor-doboz');
    var uzenetek = el('div', 'tutor-uzenetek');
    uzenetek.setAttribute('aria-live', 'polite');
    doboz.appendChild(uzenetek);

    var kvotaSor = el('p', 'apro');
    doboz.appendChild(kvotaSor);

    var bemenetSor = el('div', 'tutor-bemenet');
    var bemenet = el('input');
    bemenet.type = 'text';
    bemenet.maxLength = 400;
    bemenet.placeholder = 'Írd le, hol akadtál el (pl. „nem tudom, miért nem annyi az összeg”)';
    bemenet.setAttribute('aria-label', 'Kérdés a tutornak');
    var elakadGomb = UI.btn('Elakadtam', 'btn btn-ghost');
    var kuldGomb = UI.btn('Kérdés küldése', 'btn btn-primary');
    bemenetSor.appendChild(bemenet);
    bemenetSor.appendChild(kuldGomb);
    bemenetSor.appendChild(elakadGomb);
    doboz.appendChild(bemenetSor);
    kartya.appendChild(doboz);

    function kvotaFrissit() {
      var kv = N.tutorKvota(state);
      kvotaSor.textContent = 'Mai keret: ' + kv.hasznalt + ' / ' + kv.limit + ' kör · ebben a feladatban eddig ' + mukoS.tutorKorok + ' kör (' + (mukoS.tutorKorok * PitonTutor.LIMITEK.xpKoltseg) + ' XP levonás a jutalomból)';
    }

    function uzenetHozzaad(szoveg, ki, forras) {
      var div = el('div', 'tutor-uzenet' + (ki === 'tanulo' ? ' tutor-uzenet--tanulo' : ''), szoveg);
      if (forras) { div.appendChild(el('span', 'tu-forras', forras === 'llm' ? 'távoli nyelvi modell (ellenőrzött válasz)' : 'helyi szabálymotor')); }
      uzenetek.appendChild(div);
      uzenetek.scrollTop = uzenetek.scrollHeight;
      return div;
    }

    function kerdez(szoveg) {
      if (!state.nev) { UI.toast('Előbb adj meg egy becenevet!'); return; }
      var kv = N.tutorKvota(state);
      if ((state.beallitasok.tutorMod || 'teljes') === 'kikapcsolva') {
        uzenetHozzaad('A tutor most ki van kapcsolva (dolgozat vagy tanári beállítás miatt). A Futtatás és az Ellenőrzés továbbra is a rendelkezésedre áll.', 'tutor');
        return;
      }
      if (kv.maradt <= 0) {
        uzenetHozzaad('A mai tutor-kereted elfogyott. Holnap újra elérhető; addig a tipp-létra és a Futtatás segít. A korlát nem büntetés: azt védi, hogy a tutort tanulásra használd, ne megoldásra.', 'tutor');
        return;
      }
      uzenetHozzaad(szoveg, 'tanulo');
      kuldGomb.disabled = true;
      elakadGomb.disabled = true;
      bemenet.value = '';
      var varakozo = uzenetHozzaad('Gondolkodom…', 'tutor');
      var kodMost = lAllapot.kod || k.starter;
      PitonTutor.kerdez({
        leckeCim: lecke.cim, feladat: k.utasitas, minta: 'Bemenet: ' + (k.minta.bemenet || '(nincs)') + ' → Kimenet: ' + k.minta.kimenet,
        kod: kodMost, hiba: mukoS.hiba, tippSzint: mukoS.tippek, tippek: k.tippek, elozoHibak: hibaprofilTop(),
        uzenet: szoveg, mod: state.beallitasok.tutorMod || 'teljes', maradt: kv.maradt,
        kor: mukoS.tutorKorok, elsoKor: mukoS.tutorKorok === 0, megoldas: k.megoldas, elvart: true,
        backendUrl: window.PITON_TUTOR_API || '', fetchFn: window.fetch ? window.fetch.bind(window) : undefined
      }).then(function (r) {
        kuldGomb.disabled = false;
        elakadGomb.disabled = false;
        if (varakozo && varakozo.parentNode) { varakozo.remove(); }
        if (!r.ok) {
          uzenetHozzaad(r.valasz, 'tutor');
          return;
        }
        N.tutorHasznal(state, undefined, r.tokenek || 0);
        mukoS.tutorKorok += 1;
        ment();
        uzenetHozzaad(r.valasz, 'tutor', r.forras);
        kvotaFrissit();
        if (r.megjegyzes) { uzenetHozzaad(r.megjegyzes, 'tutor'); }
      }).catch(function () {
        kuldGomb.disabled = false;
        elakadGomb.disabled = false;
        if (varakozo && varakozo.parentNode) { varakozo.remove(); }
        uzenetHozzaad('A tutor most nem érhető el. Próbáld újra kicsit később, vagy használd a tipp-létraval.', 'tutor');
      });
    }

    kuldGomb.addEventListener('click', function () { kerdez(bemenet.value.trim() || 'Elakadtam.'); });
    elakadGomb.addEventListener('click', function () { kerdez('Elakadtam, nem tudom, hogyan folytassam.'); });
    bemenet.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); kerdez(bemenet.value.trim() || 'Elakadtam.'); } });
    kvotaFrissit();
    uzenetHozzaad('Szia! Nézzük meg együtt a kódodat. Előbb futtasd le a Futtatás gombbal, és írd le, mit látsz – vagy kérdezz bátran. Nem a megoldást adom meg, hanem a következő lépést keressük meg közösen.', 'tutor', 'helyi');
    kartya.appendChild(lepesVezerlok('Érettségi kapcsolat →'));
  }

  /* ---------- 8. Érettségi kapcsolat ---------- */
  function vizsgaRender(kartya) {
    var v = lecke.vizsga;
    kartya.appendChild(lepesFej(8, 'Érettségi kapcsolat', v.tipus));
    var cimek = el('div', 'cimke-sor');
    cimek.appendChild(UI.cimke(v.tipus, 'cimke-kiemelt'));
    cimek.appendChild(UI.cimke(v.ev));
    cimek.appendChild(UI.cimke(v.pont + ' pont'));
    kartya.appendChild(cimek);
    kartya.appendChild(el('p', '', v.leiras));
    kartya.appendChild(el('p', 'apro', 'Ez a lecke a(z) „' + v.tipus + '” típusfeladatot készíti elő. Az Érettségi oldalon témánként látod a készültségedet, és ugyanezt a típust külön is gyakorolhatod, próbaérettségivel és részpontozással.'));
    var sor = el('div', 'gomb-sor');
    sor.appendChild(UI.link('„' + v.tipus + '” feladatok gyakorlása', 'erettsegi.html?tipus=' + encodeURIComponent(v.tipus), 'btn btn-small btn-primary'));
    sor.appendChild(UI.link('Készültségem és próbaérettségi', 'erettsegi.html', 'btn btn-small btn-ghost'));
    kartya.appendChild(sor);
    kartya.appendChild(lepesVezerlok('Mini-projekt →'));
  }

  /* ---------- 9. Mini-projekt ---------- */
  function projektRender(kartya) {
    var p = lecke.projekt;
    var azon = 'projekt:' + lecke.id;
    var mentett = (state.projektek || []).filter(function (x) { return x.id === azon; })[0] || null;
    kartya.appendChild(lepesFej(9, 'Mini-projekt', p.cim));
    kartya.appendChild(el('p', '', p.leiras));
    var szerkesztoHely = el('div');
    var szerk = window.PitonSzerkeszto.letrehoz(szerkesztoHely, { kod: mentett ? mentett.kod : p.starter, cim: 'projekt.py', onFuttat: futtat });
    kartya.appendChild(szerkesztoHely);
    var kimenet = el('div');
    var sor = el('div', 'gomb-sor');
    var futGomb = UI.btn('▶ Futtatás', 'btn btn-ghost');
    var mentGomb = UI.btn('💾 Mentés a portfólióba', 'btn btn-primary');
    sor.appendChild(futGomb); sor.appendChild(mentGomb);
    sor.appendChild(UI.link('Projektek és portfólió', 'projektek.html', 'btn btn-small btn-ghost'));
    kartya.appendChild(sor);
    kartya.appendChild(kimenet);
    function futtat() {
      futGomb.disabled = true;
      kimenet.textContent = '';
      kimenet.appendChild(el('p', 'apro', 'Fut…'));
      window.PitonFut.run(szerk.ertek(), '', { idokorlat: 3 }).then(function (r) {
        futGomb.disabled = false;
        kimenet.textContent = '';
        if (r.error) { szerk.hibasSor(r.error.line || 0); kimenet.appendChild(UI.hibaDoboz(r.error, { kod: szerk.ertek(), valtozok: r.error.valtozok || [] })); }
        else { szerk.hibasSor(0); kimenet.appendChild(el('pre', 'kod-blokk', r.output || '(a program nem írt ki semmit)')); }
      }).catch(function () { futGomb.disabled = false; kimenet.textContent = ''; kimenet.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el.')); });
    }
    mentGomb.addEventListener('click', function () {
      var kod = szerk.ertek();
      var uj = { id: azon, cim: lecke.cim + ' – ' + p.cim, leiras: p.leiras, kod: kod, datum: N.mai(), lecke: lecke.id, forras: 'lecke' };
      state.projektek = (state.projektek || []).filter(function (x) { return x.id !== azon; });
      state.projektek.push(uj);
      var elso = !mentett;
      var ujJelveny = [];
      var xp = 0;
      if (elso) { xp = N.xpHozzaad(state, 5).hozzaadva; ujJelveny = N.jelvenyEllenorzes(state); }
      ment();
      UI.toast(elso ? 'Elmentve a portfólióba (+5 XP)' : 'A portfólió frissítve');
      lAllapot.projektKesz = true;
      ment();
    });
    kartya.appendChild(lepesVezerlok('Ismétlés →'));
  }

  /* ---------- 10. SRS-ütemezés ---------- */
  function srsRender(kartya) {
    kartya.appendChild(lepesFej(10, 'Ismétlés', 'időközönkénti ismétlés'));
    kartya.appendChild(el('p', '', 'A lecke legfontosabb fogalmai ismétlőkártyaként kerülnek a hibabankba. Az ismétlés időközei: 1, 3, 7, 21, 45, 90 nap – akkor jönnek elő újra, amikor a legkönnyebb elfelejteni őket. Ha egy kártya nem megy, csak korábban kerül elő újra; ez nem büntetés.'));
    var lista = el('ul', 'lista-tiszta');
    (lecke.srs || []).forEach(function (kartya2) {
      var li = el('li');
      li.appendChild(el('strong', '', kartya2.kerdes));
      li.appendChild(el('div', '', kartya2.valasz));
      var allapotSzoveg = state.srs[kartya2.id] ? ('Következő ismétlés: ' + UI.datum(state.srs[kartya2.id].kovetkezo)) : 'A kihívás sikeres ellenőrzése után kerül be a hibabankba.';
      li.appendChild(el('div', 'apro', allapotSzoveg));
      lista.appendChild(li);
    });
    kartya.appendChild(lista);
    if (lAllapot.kesz) {
      kartya.appendChild(el('p', 'siker', '✓ Ez a lecke kész. A kártyák az ismétlésben várnak – a Gyakorlás oldalon napi öt perc elég.'));
    } else {
      kartya.appendChild(el('p', 'figyelem', 'A lecke akkor számít késznek, ha a kihívás ellenőrzése minden látható és rejtett tesztet teljesít. Térj vissza a 6. lépéshez!'));
    }
    var kov = kovetkezoLecke();
    var kovLecke = null;
    if (kov) {
      for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].id === kov) { kovLecke = LECKÉK[i]; } }
    }
    var sor = el('div', 'gomb-sor');
    sor.appendChild(UI.link('Gyakorlás és hibabank', 'ismetles.html', (lAllapot.kesz && kovLecke) ? 'btn btn-small btn-ghost' : 'btn btn-small btn-primary'));
    if (kovLecke && !lAllapot.kesz) { sor.appendChild(UI.link('Következő lecke: ' + kovLecke.cim + ' →', 'leckek.html?l=' + encodeURIComponent(kov), 'btn btn-small btn-ghost')); }
    kartya.appendChild(sor);
    if (lAllapot.kesz) {
      var cel = LECKE_CEL[lecke.id];
      var mmt = el('div', 'most-mar-tudod');
      var mmtSzoveg = el('div', 'mmt-szoveg');
      var mmtCim = el('p', 'mmt-cim');
      var mmtIkon = el('span', 'mmt-ikon', '✓');
      mmtIkon.setAttribute('aria-hidden', 'true');
      mmtCim.appendChild(mmtIkon);
      mmtCim.appendChild(el('strong', '', 'Most már tudod: ' + (cel ? cel.tudom : lecke.cim + ' anyagát.')));
      mmtSzoveg.appendChild(mmtCim);
      mmtSzoveg.appendChild(el('p', 'apro', 'A lecke teljesítéséért +15 XP járt. A kártyák az ismétlésben várnak.'));
      mmt.appendChild(mmtSzoveg);
      if (kovLecke) { mmt.appendChild(UI.link('Következő lecke →', 'leckek.html?l=' + encodeURIComponent(kov), 'btn btn-primary')); }
      kartya.appendChild(mmt);
      pulz(mmt);
    }
    kartya.appendChild(lepesVezerlok());
  }

  function renderLepes() {
    kartyaDoboz.textContent = '';
    var kartya = el('section', 'lepes-kartya');
    kartya.setAttribute('aria-label', LEPESEK[lepesIndex].cim);
    var fn = [kampoRender, intuicioRender, peldaRender, parsonsRender, kiegRender, kihivasRender, tutorRender, vizsgaRender, projektRender, srsRender][lepesIndex];
    fn(kartya);
    kartyaDoboz.appendChild(kartya);
  }

  app.textContent = '';
  app.appendChild(fejDoboz);
  munkatér.appendChild(navDoboz);
  munkatér.appendChild(kartyaDoboz);
  app.appendChild(munkatér);

  var kezdo = Math.max(0, Math.min(LEPESEK.length - 1, (lAllapot.lepes || 1) - 1));
  if (UI.parameter('lepes')) { kezdo = Math.max(0, Math.min(LEPESEK.length - 1, Number(UI.parameter('lepes')) - 1)); }
  lepesIndex = kezdo;
  navRajzol();
  fejRajzol();
  renderLepes();
}());

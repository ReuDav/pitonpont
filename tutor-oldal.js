/* PitonPont – önálló tutor oldal: szókratészi tutor szabad kódellátással + AI-műveltség modul. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo, PT = window.PitonTutor, PH = window.PitonHiba;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var LECKÉK = window.PITON_LECKÉK || [];

  function ment() { N.ment(state); UI.frissitsSavat(state); }
  app.appendChild(UI.tanuloSav(state));

  if (!state.nev) {
    var nevK = el('div', 'kartya kartya-szurke');
    nevK.appendChild(el('p', '', 'A naplózáshoz és a napi keret követéséhez adj meg egy becenevet (nem kell valódi név, csak a böngésződben marad).'));
    var ns = el('div', 'gomb-sor');
    var ni = el('input');
    ni.type = 'text'; ni.maxLength = 40; ni.placeholder = 'Becenév';
    ni.setAttribute('aria-label', 'Becenév');
    ni.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);';
    var nb = UI.btn('Mentés', 'btn btn-primary');
    nb.addEventListener('click', function () {
      if (!N.profil(state, ni.value)) { UI.toast('Írj be egy becenevet!'); return; }
      ment();
      nevK.remove();
    });
    ns.appendChild(ni); ns.appendChild(nb);
    nevK.appendChild(ns);
    app.appendChild(nevK);
  }

  var racs = el('div', 'racs racs-2');
  app.appendChild(racs);

  /* ---------- Bal: AI-műveltség ---------- */
  var muveltseg = el('section', 'kartya');
  muveltseg.appendChild(el('h2', '', '🧠 AI-műveltség modul'));
  muveltseg.appendChild(el('p', 'apro', 'Négy rövid lecke arról, hogyan használd az AI-t tanulásra – és mit ne higgy el neki vakon.'));
  T.aiMuveltseg.forEach(function (m) {
    var mk = el('div', 'kartya kartya-szurke');
    mk.style.marginTop = '12px';
    mk.appendChild(el('h3', '', m.cim));
    mk.appendChild(el('p', '', m.szoveg));
    mk.appendChild(el('p', '', m.kerdes));
    var lista = el('div', 'valasz-lista');
    var gombok = [];
    var fb = el('div');
    m.valaszok.forEach(function (v, i) {
      var b = el('button', 'valasz-gomb', v);
      b.type = 'button';
      b.addEventListener('click', function () {
        gombok.forEach(function (g, gi) { g.disabled = true; if (gi === m.jo) { g.classList.add('is-helyes'); } if (gi === i && i !== m.jo) { g.classList.add('is-hibas'); } });
        fb.textContent = '';
        fb.appendChild(el('p', i === m.jo ? 'siker' : 'figyelem', (i === m.jo ? '✓ Helyes! ' : 'A helyes válasz: „' + m.valaszok[m.jo] + '”. ') + m.magyarazat));
      });
      gombok.push(b);
      lista.appendChild(b);
    });
    mk.appendChild(lista);
    mk.appendChild(fb);
    muveltseg.appendChild(mk);
  });
  racs.appendChild(muveltseg);

  /* ---------- Jobb: tutor ---------- */
  var tutorK = el('section', 'kartya');
  tutorK.appendChild(el('h2', '', '💬 Szókratészi tutor'));
  tutorK.appendChild(el('p', '', 'Írd be a kódodat, válassz feladatot és hibaüzenetet (ha van), majd kérdezz. A tutor a feladatot, a kódot, a hibát és a típushiba-profilodat látja – de kész megoldást nem ad. Minden kör a napi keretből megy (max. 12 kör/nap).'));

  var kodTa = el('textarea');
  kodTa.rows = 7;
  kodTa.value = 'szamok = [4, 7, 2]\nosszeg = 0\nfor x in szamok:\n    osszeg = x\nprint(osszeg)';
  kodTa.setAttribute('aria-label', 'A kódod');
  kodTa.style.cssText = 'width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
  tutorK.appendChild(el('label', 'apro', 'A kódod (a feladat, amit megoldanál)')).style.display = 'block';
  tutorK.appendChild(kodTa);

  var feladatValaszto = el('select');
  feladatValaszto.setAttribute('aria-label', 'Feladat');
  feladatValaszto.style.cssText = 'width:100%;min-height:44px;padding:8px 10px;margin:8px 0;border:1px solid var(--border-strong);border-radius:10px;font:inherit;background:var(--surface);color:var(--ink);';
  var alapOpcio = el('option', '', 'Szabad kérdés (nincs konkrét feladat)');
  alapOpcio.value = '';
  feladatValaszto.appendChild(alapOpcio);
  LECKÉK.forEach(function (l) {
    var o = el('option', '', l.cim + ' – ' + l.kihivas.utasitas.split('\n')[0].slice(0, 60));
    o.value = l.id;
    feladatValaszto.appendChild(o);
  });
  tutorK.appendChild(feladatValaszto);

  var HIBA_MINTAK = [
    ['', 'Nincs hibaüzenet'],
    ['SyntaxError', 'SyntaxError – hiányzó kettőspont vagy zárójel'],
    ['IndentationError', 'IndentationError – hibás behúzás'],
    ['NameError', 'NameError – nem létező név'],
    ['TypeError', 'TypeError – nem megfelelő típus'],
    ['ValueError', 'ValueError – nem alakítható számmá'],
    ['ZeroDivisionError', 'ZeroDivisionError – nullával osztás'],
    ['IndexError', 'IndexError – nem létező index'],
    ['KeyError', 'KeyError – nem létező kulcs'],
    ['IdokorlatError', 'IdokorlatError – végtelen ciklus / időkorlát']
  ];
  var HIBA_UZENETEK = {
    SyntaxError: "expected ':'", IndentationError: 'expected an indented block',
    NameError: "name 'osszeg' is not defined", TypeError: "unsupported operand type(s) for +: 'int' and 'str'",
    ValueError: "invalid literal for int() with base 10: 'abc'", ZeroDivisionError: 'division by zero',
    IndexError: 'list index out of range', KeyError: "'szilva'", IdokorlatError: 'időkorlát'
  };
  var hibaValaszto = el('select');
  hibaValaszto.setAttribute('aria-label', 'Hibaüzenet típusa');
  hibaValaszto.style.cssText = 'width:100%;min-height:44px;padding:8px 10px;margin:0 0 8px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;background:var(--surface);color:var(--ink);';
  HIBA_MINTAK.forEach(function (h) {
    var o = el('option', '', h[1]);
    o.value = h[0];
    hibaValaszto.appendChild(o);
  });
  tutorK.appendChild(hibaValaszto);

  var kvotaSor = el('p', 'apro');
  tutorK.appendChild(kvotaSor);

  var doboz = el('div', 'tutor-doboz');
  var uzenetek = el('div', 'tutor-uzenetek');
  uzenetek.setAttribute('aria-live', 'polite');
  doboz.appendChild(uzenetek);
  var beSor = el('div', 'tutor-bemenet');
  var bemenet = el('input');
  bemenet.type = 'text';
  bemenet.maxLength = 400;
  bemenet.placeholder = 'Kérdésed (pl. „miért 4 az összeg?”)';
  bemenet.setAttribute('aria-label', 'Kérdés a tutornak');
  var kuldGomb = UI.btn('Kérdés küldése', 'btn btn-primary');
  var elakadGomb = UI.btn('Elakadtam', 'btn btn-ghost');
  beSor.appendChild(bemenet); beSor.appendChild(kuldGomb); beSor.appendChild(elakadGomb);
  doboz.appendChild(beSor);
  tutorK.appendChild(doboz);
  racs.appendChild(tutorK);

  function kvotaFrissit() {
    var kv = N.tutorKvota(state);
    kvotaSor.textContent = 'Mai keret: ' + kv.hasznalt + ' / ' + kv.limit + ' kör · összes becsült token: ' + (state.tutor.osszesToken || 0) + ' · mód: ' + ((PT.MODOK[state.beallitasok.tutorMod || 'teljes'] || PT.MODOK.teljes).nev) + ' · profil: ' + (state.nev || 'nincs becenév');
  }
  function uzenet(szoveg, ki, forras) {
    var d = el('div', 'tutor-uzenet' + (ki === 'tanulo' ? ' tutor-uzenet--tanulo' : ''), szoveg);
    if (forras) { d.appendChild(el('span', 'tu-forras', forras === 'llm' ? 'távoli nyelvi modell (ellenőrzött válasz)' : 'helyi szabálymotor')); }
    uzenetek.appendChild(d);
    return d;
  }

  function kerdez(szoveg) {
    if (!state.nev) { UI.toast('Előbb adj meg egy becenevet a lap tetején!'); return; }
    var kv = N.tutorKvota(state);
    if (kv.maradt <= 0) { uzenet('A mai tutor-kereted elfogyott. Holnap újra elérhető – addig a tipp-létra, a Futtatás és a hibabank segít. A korlát nem büntetés: azt védi, hogy a tutort tanulásra használd, ne megoldásra.', 'tutor'); return; }
    var lecke = null;
    for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].id === feladatValaszto.value) { lecke = LECKÉK[i]; } }
    var hibaTipus = hibaValaszto.value;
    var hiba = null;
    if (hibaTipus) {
      var sorok = kodTa.value.split('\n');
      hiba = PH.magyaraz({ type: hibaTipus, message: HIBA_UZENETEK[hibaTipus] || hibaTipus, line: Math.min(3, sorok.length), text: sorok[2] || sorok[0] || '' }, { kod: kodTa.value });
    }
    uzenet(szoveg, 'tanulo');
    kuldGomb.disabled = true;
    var varakozo = uzenet('Gondolkodom…', 'tutor');
    var hibak = Object.keys(state.hibaprofil || {}).sort(function (a, b) { return state.hibaprofil[b] - state.hibaprofil[a]; }).slice(0, 3);
    PT.kerdez({
      leckeCim: lecke ? lecke.cim : '', feladat: lecke ? lecke.kihivas.utasitas : 'Szabad gyakorló kérdés – a tanuló saját kódján dolgozik.',
      minta: lecke ? ('Bemenet: ' + (lecke.kihivas.minta.bemenet || '(nincs)') + ' → Kimenet: ' + lecke.kihivas.minta.kimenet) : '',
      kod: kodTa.value, hiba: hiba, tippSzint: 0, tippek: lecke ? lecke.kihivas.tippek : [],
      elozoHibak: hibak, uzenet: szoveg, mod: state.beallitasok.tutorMod || 'teljes', maradt: kv.maradt,
      kor: kv.hasznalt, megoldas: lecke ? lecke.kihivas.megoldas : '',
      backendUrl: window.PITON_TUTOR_API || '', fetchFn: window.fetch ? window.fetch.bind(window) : undefined
    }).then(function (r) {
      kuldGomb.disabled = false;
      if (varakozo && varakozo.parentNode) { varakozo.remove(); }
      if (!r.ok) { uzenet(r.valasz, 'tutor'); return; }
      N.tutorHasznal(state, undefined, r.tokenek || 0);
      ment();
      uzenet(r.valasz, 'tutor', r.forras);
      kvotaFrissit();
      if (r.megjegyzes) { uzenet(r.megjegyzes, 'tutor'); }
    }).catch(function () {
      kuldGomb.disabled = false;
      if (varakozo && varakozo.parentNode) { varakozo.remove(); }
      uzenet('A tutor most nem érhető el. Próbáld újra kicsit később.', 'tutor');
    });
    bemenet.value = '';
  }

  kuldGomb.addEventListener('click', function () { kerdez(bemenet.value.trim() || 'Elakadtam.'); });
  elakadGomb.addEventListener('click', function () { kerdez('Elakadtam, nem tudom, hogyan folytassam.'); });
  bemenet.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); kerdez(bemenet.value.trim() || 'Elakadtam.'); } });
  kvotaFrissit();
  uzenet('Szia! Nézzük meg együtt a kódodat. Olvasd el a feladatot, futtasd le a kódot (a leckékben a Futtatás gombbal), és írd le, mit látsz – vagy kérdezz bátran. Nem a megoldást adom meg, hanem a következő lépést keressük meg közösen.', 'tutor', 'helyi');

  /* Jogi / etikai megjegyzés */
  var jogi = el('section', 'kartya kartya-szurke');
  jogi.appendChild(el('h2', '', '🔐 Adatvédelem és korlátok'));
  jogi.appendChild(el('p', '', 'A tutor bemenete legfeljebb 6000 karakter kontextus (feladat, kód, hiba), a válasz legfeljebb 400 token. Minden hívás naplózódik a költségméréshez (dátum, becsült token); a napló a böngésződben marad. Ha az üzemeltető szerveroldali LLM-végpontot állít be (PITON_AI_KEY környezeti változó), csak a feladat, a kód és a hibaüzenet megy el; a tanuló neve és személyes adata nem. Kiskorúak védelme: nincs regisztráció, nincs e-mail, nincs hirdetés, és a tutor soha nem ad kész megoldást.'));
  app.appendChild(jogi);
  if ((UI.parameter('mod') || '') === 'hint') { app.appendChild(el('p', 'figyelem', 'Tipp módban a tutor csak a tipp-létra következő fokát ajánlja – a Tanárnak oldalon állítható.')); }
}());

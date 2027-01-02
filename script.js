/* PitonPont – apró interakciók: mobil menü, fejezetváltó, kvíz, példatár, másolás */
(function () {
  'use strict';

  /* ---------- Mobil menü: a közös nav.js kezeli (minden oldalon) ---------- */

  /* ---------- Kezdőlap: folytatás, fejezet-kártyák, számgördülés (R3) ---------- */
  var TANULO_KULCS = 'pitonpont-tanulo-v1';

  function tanuloBetolt() {
    try {
      var nyers = localStorage.getItem(TANULO_KULCS);
      return nyers ? JSON.parse(nyers) : null;
    } catch (e) { return null; }
  }

  /* A leckék sorrendje (hosszú ékezetes azonosító nem lehet, ezért külön lista).
     A kezdőlap nem tölti be a lecketartalmat, ezért itt a PITON_LECKÉK sorrendje áll. */
  var LECKE_SORREND = ['elso-program', 'valtozok', 'feltetel', 'ciklus-osszegzes', 'lista', 'fuggveny', 'szotar', 'fajlbeolvasas'];

  function leckeIdk() {
    var lista = window.PITON_LECKÉK || [];
    if (lista.length) { return lista.map(function (l) { return l.id; }); }
    return LECKE_SORREND;
  }

  function leckeKesz(adat, id) {
    return !!(adat && adat.leckek && adat.leckek[id] && adat.leckek[id].kesz);
  }

  function heroCtaFrissit(adat) {
    var gomb = document.querySelector('[data-hero-cta]');
    if (!gomb) { return; }
    var idk = leckeIdk();
    if (!idk.length) { return; }
    var keszDb = idk.filter(function (id) { return leckeKesz(adat, id); }).length;
    if (!keszDb) {
      gomb.setAttribute('href', 'leckek.html?l=' + encodeURIComponent(idk[0]));
      gomb.firstChild.textContent = 'Kezdd el az első leckét ';
      return;
    }
    var kov = idk.filter(function (id) { return !leckeKesz(adat, id); })[0];
    if (kov) {
      gomb.setAttribute('href', 'leckek.html?l=' + encodeURIComponent(kov));
      gomb.firstChild.textContent = 'Folytasd, ahol abbahagyottad ';
    } else {
      gomb.setAttribute('href', 'leckek.html');
      gomb.firstChild.textContent = 'Ismételd át a leckéket ';
    }
  }

  function fejezetKartyakFrissit(adat) {
    var kartyak = Array.prototype.slice.call(document.querySelectorAll('.fejezet-kartya'));
    if (!kartyak.length) { return; }
    var legelsoNyitott = null;
    kartyak.forEach(function (kartya) {
      var leckek = (kartya.getAttribute('data-leckek') || '').split(' ').filter(Boolean);
      if (!leckek.length) { return; }
      var kesz = leckek.filter(function (id) { return leckeKesz(adat, id); }).length;
      var sav = kartya.querySelector('[data-fk-sav]');
      if (sav) { sav.style.width = Math.round((kesz / leckek.length) * 100) + '%'; }
      var kov = leckek.filter(function (id) { return !leckeKesz(adat, id); })[0] || leckek[0];
      kartya.setAttribute('href', 'leckek.html?l=' + encodeURIComponent(kov));
      var akcio = kartya.querySelector('[data-fk-akcio]');
      if (akcio) {
        var szoveg = kesz === 0 ? 'Kezdd el' : (kesz === leckek.length ? 'Ismétlés' : 'Folytasd');
        akcio.innerHTML = szoveg + ' <span aria-hidden="true">→</span>';
      }
      var sr = kartya.querySelector('[data-fk-haladas]');
      if (sr) { sr.textContent = kesz + ' / ' + leckek.length + ' lecke kész'; }
      if (kesz > 0 && kesz < leckek.length && !legelsoNyitott) { legelsoNyitott = kartya; }
    });
    if (!legelsoNyitott) {
      legelsoNyitott = kartyak.filter(function (k) { return k.getAttribute('data-leckek'); })[0] || null;
    }
    kartyak.forEach(function (k) { k.classList.toggle('is-kovetkezo', k === legelsoNyitott); });
  }

  function kezdolapFrissit() {
    var adat = tanuloBetolt();
    heroCtaFrissit(adat);
    fejezetKartyakFrissit(adat);
  }

  if (document.querySelector('[data-hero-cta]') || document.querySelector('.fejezet-kartya')) {
    kezdolapFrissit();
    window.addEventListener('piton:tanulo-mentve', kezdolapFrissit);
    window.addEventListener('storage', function (event) { if (event.key === TANULO_KULCS) { kezdolapFrissit(); } });
    window.addEventListener('focus', kezdolapFrissit);
  }

  /* Számgördülés a hero számaira (csak mozgás engedett módban, JS nélkül a végérték marad). */
  (function () {
    var szamok = Array.prototype.slice.call(document.querySelectorAll('.hero-stats [data-szam]'));
    if (!szamok.length) { return; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    if (!('IntersectionObserver' in window) || !window.requestAnimationFrame) { return; }

    function gorul(dt) {
      var veg = Number(dt.getAttribute('data-szam')) || 0;
      var start = null;
      var idotartam = 900;
      function lepes(ido) {
        if (start === null) { start = ido; }
        var t = Math.min(1, (ido - start) / idotartam);
        var lassitott = 1 - Math.pow(1 - t, 3);
        dt.textContent = String(Math.round(veg * lassitott));
        if (t < 1) { window.requestAnimationFrame(lepes); } else { dt.textContent = String(veg); }
      }
      window.requestAnimationFrame(lepes);
    }

    var megfigyelo = new IntersectionObserver(function (bejegyzesek) {
      bejegyzesek.forEach(function (b) {
        if (!b.isIntersecting) { return; }
        megfigyelo.unobserve(b.target);
        gorul(b.target);
      });
    }, { threshold: 0.4 });
    szamok.forEach(function (dt) { megfigyelo.observe(dt); });
  })();

  /* Fejezettartalom: a #fejezet-N hivatkozás kinyitja az adott blokkot. */
  (function () {
    var reszletek = Array.prototype.slice.call(document.querySelectorAll('details.fejezet-reszlet'));
    if (!reszletek.length) { return; }
    function hashNyit() {
      var m = /^#(fejezet-\d+)$/.exec(location.hash || '');
      if (!m) { return; }
      var cel = document.getElementById(m[1]);
      if (cel && cel.tagName === 'DETAILS') { cel.open = true; }
    }
    hashNyit();
    window.addEventListener('hashchange', hashNyit);
    document.querySelectorAll('.fejezet-kartya.nincs-lecke').forEach(function (kartya) {
      kartya.addEventListener('click', function () {
        var cel = document.querySelector(kartya.getAttribute('href'));
        if (cel && cel.tagName === 'DETAILS') { cel.open = true; }
      });
    });
  })();

  /* ---------- Közös segédek ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  function makeChip(label, topic, count) {
    var btn = el('button', 'filter-chip');
    btn.type = 'button';
    btn.setAttribute('data-topic', topic);
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = label + ' (' + count + ')';
    return btn;
  }

  function chipFromEvent(event) {
    if (!event.target || !event.target.closest) { return null; }
    return event.target.closest('.filter-chip');
  }

  /* ---------- Kvíz (R6: egy kérdés, választás, ellenőrzés, magyarázat, kör-összegzés) ---------- */
  var KVIZ_KOR = 10;
  var LETTERS = ['A', 'B', 'C', 'D', 'E'];
  var quizData = window.KVIZ_DATA;
  var quizFilters = document.getElementById('quiz-filters');
  var quizList = document.getElementById('quiz-list');
  var quizProgress = document.getElementById('quiz-progress');
  var quiz = null;

  function lettersOf(indices) {
    return indices.slice().sort(function (a, b) { return a - b; })
      .map(function (i) { return LETTERS[i] || '?'; })
      .join(', ');
  }

  function kvizTemaKerdesei(tema) {
    return quizData.questions.filter(function (q) { return q.topic === tema; });
  }

  /* Egy kör = 10 kérdés. Vegyes körnél minden témakörből egy kérdés; témakörnél a 16 kérdésből
     tízes blokkokban, körről körre csúszva. */
  function kvizKorKerdesei() {
    var items = [];
    var topics = quizData.topics || [];
    if (quiz.topic === 'all') {
      for (var k = 0; k < KVIZ_KOR; k++) {
        var tp = topics[k % topics.length];
        var tlist = kvizTemaKerdesei(tp);
        if (tlist.length) { items.push(tlist[quiz.kor % tlist.length]); }
      }
      return items;
    }
    var list = kvizTemaKerdesei(quiz.topic);
    for (var i = 0; i < KVIZ_KOR && list.length; i++) {
      items.push(list[(quiz.kor * KVIZ_KOR + i) % list.length]);
    }
    return items;
  }

  function kvizChipek() {
    if (!quizFilters) { return; }
    Array.prototype.forEach.call(quizFilters.children, function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-topic') === quiz.topic ? 'true' : 'false');
    });
  }

  function kvizIndit(ujKor) {
    if (ujKor) { quiz.kor += 1; }
    kvizChipek();
    quiz.items = kvizKorKerdesei();
    quiz.index = 0;
    quiz.selected = [];
    quiz.checked = false;
    quiz.results = [];
    quiz.startedAt = Date.now();
    quiz.endedAt = 0;
    kvizRajzol();
  }

  function kvizFolyamat(aktualis, osszes, temaNev) {
    if (!quizProgress) { return; }
    quizProgress.textContent = '';
    quizProgress.appendChild(el('strong', 'kv-haladas-szoveg', aktualis + ' / ' + osszes + ' kérdés'));
    var sav = el('span', 'kv-sav');
    sav.setAttribute('aria-hidden', 'true');
    var toltelek = el('i');
    toltelek.style.width = Math.round(Math.max(0, Math.min(1, aktualis / osszes)) * 100) + '%';
    sav.appendChild(toltelek);
    quizProgress.appendChild(sav);
    quizProgress.appendChild(el('span', 'kv-tema-nev', temaNev));
  }

  function kvizLathato(card) {
    var r = card.getBoundingClientRect();
    if (r.top < 80 || r.top > window.innerHeight - 160) {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      card.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function kvizIdo(ms) {
    var mp = Math.max(0, Math.round(ms / 1000));
    var perc = Math.floor(mp / 60);
    var marad = mp % 60;
    if (!perc) { return marad + ' másodperc'; }
    return perc + ' perc ' + marad + ' másodperc';
  }

  function initQuiz() {
    if (!quizData || !quizData.questions || !quizData.questions.length || !quizFilters || !quizList) { return; }
    quiz = { topic: 'all', kor: 0, items: [], index: 0, selected: [], checked: false, results: [], startedAt: 0, endedAt: 0 };

    var topics = quizData.topics || [];
    quizFilters.appendChild(makeChip('Mind', 'all', quizData.questions.length));
    topics.forEach(function (topic) {
      var count = kvizTemaKerdesei(topic).length;
      if (count) { quizFilters.appendChild(makeChip(topic, topic, count)); }
    });

    quizFilters.addEventListener('click', function (event) {
      var btn = chipFromEvent(event);
      if (!btn) { return; }
      quiz.topic = btn.getAttribute('data-topic');
      quiz.kor = 0;
      kvizIndit(false);
    });

    quizList.addEventListener('click', onQuizClick);
    kvizIndit(false);
  }

  function kvizRajzol() {
    if (!quiz) { return; }
    var osszes = quiz.items.length;
    if (quiz.index >= osszes) { kvizOsszegzes(); return; }
    var q = quiz.items[quiz.index];
    kvizFolyamat(quiz.index + 1, osszes, q.topic);

    var card = el('article', 'quiz-card kv-kartya');

    var meta = el('div', 'quiz-meta');
    meta.appendChild(el('span', 'quiz-kind', q.type === 'multi' ? 'Több helyes válasz' : 'Egy helyes válasz'));
    var temaCimke = el('span', 'quiz-kind kv-tema-cimke', q.topic);
    meta.appendChild(temaCimke);
    card.appendChild(meta);

    card.appendChild(el('h3', 'quiz-q', q.q));

    if (q.code) {
      var pre = el('pre', 'code code-small');
      pre.appendChild(el('code', '', q.code));
      card.appendChild(pre);
    }

    if (q.type === 'multi') {
      card.appendChild(el('p', 'quiz-hint', 'Jelöld meg az összes helyes választ, majd nyomd meg az Ellenőrzést.'));
    }

    var group = el('div', 'options options-stack kv-opciok');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Válaszlehetőségek');
    q.options.forEach(function (text, idx) {
      var btn = el('button', 'option');
      btn.type = 'button';
      btn.setAttribute('data-index', String(idx));
      btn.setAttribute('aria-pressed', 'false');
      var letter = el('span', 'option-letter', LETTERS[idx]);
      letter.setAttribute('aria-hidden', 'true');
      btn.appendChild(letter);
      btn.appendChild(el('span', 'option-text', text));
      btn.appendChild(el('span', 'option-jel'));
      group.appendChild(btn);
    });
    card.appendChild(group);

    var feedback = el('p', 'feedback');
    feedback.hidden = true;
    feedback.setAttribute('aria-live', 'polite');
    card.appendChild(feedback);

    var lablec = el('div', 'kv-lablec');
    lablec.appendChild(el('span', 'kv-szabaly', q.type === 'multi' ? '1 kérdés = több helyes válasz' : '1 kérdés = 1 helyes válasz'));
    var check = el('button', 'btn btn-primary quiz-check', 'Ellenőrzés');
    check.type = 'button';
    check.disabled = quiz.selected.length === 0;
    lablec.appendChild(check);
    card.appendChild(lablec);

    quizList.textContent = '';
    quizList.appendChild(card);
  }

  function kvizJelek(buttons) {
    buttons.forEach(function (btn, i) {
      var on = quiz.selected.indexOf(i) !== -1;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var jel = btn.querySelector('.option-jel');
      if (jel) { jel.textContent = on ? '✓ Kiválasztva' : ''; }
    });
  }

  function kvizErtekel(card, q, buttons, checkBtn) {
    var selected = quiz.selected.slice();
    var ok = selected.length === q.correct.length && selected.every(function (i) {
      return q.correct.indexOf(i) !== -1;
    });
    quiz.checked = true;
    quiz.results.push({ ok: ok, topic: q.topic, id: q.id });
    var utolso = quiz.index === quiz.items.length - 1;
    if (utolso) { quiz.endedAt = Date.now(); }

    buttons.forEach(function (btn, idx) {
      var picked = selected.indexOf(idx) !== -1;
      var isCorrect = q.correct.indexOf(idx) !== -1;
      btn.disabled = true;
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', picked ? 'true' : 'false');
      var jel = btn.querySelector('.option-jel');
      if (isCorrect) {
        btn.classList.add('is-correct');
        if (jel) { jel.textContent = '✓ Helyes'; }
      } else if (picked) {
        btn.classList.add('is-wrong');
        if (jel) { jel.textContent = '✗ Hibás'; }
      } else if (jel) {
        jel.textContent = '';
      }
    });

    var feedback = card.querySelector('.feedback');
    feedback.hidden = false;
    feedback.classList.toggle('is-good', ok);
    feedback.classList.toggle('is-bad', !ok);
    feedback.textContent = '';
    var lead = document.createElement('strong');
    lead.textContent = ok
      ? '✓ Helyes! '
      : '✗ Nem talált. A helyes válasz' + (q.correct.length > 1 ? 'ok: ' : ': ') + lettersOf(q.correct) + '. ';
    feedback.appendChild(lead);
    feedback.appendChild(document.createTextNode(q.explain));
    if (window.pitonNyit) { window.pitonNyit(feedback); }
    if (ok && window.pitonPulz) { window.pitonPulz(feedback); }

    checkBtn.textContent = utolso ? 'Eredmény megtekintése →' : 'Következő kérdés →';
    checkBtn.disabled = false;
  }

  function kvizKovetkezo() {
    quiz.index += 1;
    quiz.selected = [];
    quiz.checked = false;
    kvizRajzol();
    var card = quizList.querySelector('.kv-kartya');
    if (card) { kvizLathato(card); }
  }

  function kvizOsszegzes() {
    var osszes = quiz.items.length;
    var helyes = quiz.results.filter(function (r) { return r.ok; }).length;
    var temaNev = quiz.topic === 'all' ? 'Vegyes' : quiz.topic;
    var ido = kvizIdo((quiz.endedAt || Date.now()) - quiz.startedAt);
    kvizFolyamat(osszes, osszes, temaNev);

    var card = el('article', 'quiz-card kv-kartya kv-osszegzes');
    var meta = el('div', 'quiz-meta');
    meta.appendChild(el('span', 'quiz-kind', 'Kör vége'));
    meta.appendChild(el('span', 'quiz-kind kv-tema-cimke', temaNev));
    card.appendChild(meta);
    card.appendChild(el('h3', 'kv-osszeg-cim', 'Az eredményed'));

    var pont = el('p', 'kv-pontszam');
    pont.setAttribute('aria-label', helyes + ' / ' + osszes + ' helyes válasz');
    var ertek = el('b', 'kv-pont-ertek', '0');
    pont.appendChild(ertek);
    pont.appendChild(document.createTextNode(' / ' + osszes + ' helyes'));
    card.appendChild(pont);
    card.appendChild(el('p', 'kv-osszeg-meta', 'Témakör: ' + temaNev + ' · Idő: ' + ido));

    var temak = [];
    quiz.results.forEach(function (r) {
      var t = temak.filter(function (x) { return x.tema === r.topic; })[0];
      if (!t) { t = { tema: r.topic, jo: 0, db: 0 }; temak.push(t); }
      t.db += 1;
      if (r.ok) { t.jo += 1; }
    });
    var lista = el('ul', 'kv-temak');
    lista.setAttribute('aria-label', 'Témakörönkénti eredmény');
    temak.forEach(function (t) {
      var li = el('li', 'kv-tema-sor');
      li.appendChild(el('span', 'kv-tema-sor-nev', t.tema));
      li.appendChild(el('span', 'kv-tema-sor-ertek' + (t.jo === t.db ? ' is-mind' : ''), t.jo + ' / ' + t.db + ' helyes'));
      lista.appendChild(li);
    });
    card.appendChild(lista);

    var akciok = el('div', 'kv-osszeg-akciok');
    var uj = el('button', 'btn btn-primary', 'Új kör indítása');
    uj.type = 'button';
    uj.setAttribute('data-kv-uj', '');
    akciok.appendChild(uj);
    card.appendChild(akciok);

    quizList.textContent = '';
    quizList.appendChild(card);
    kvizLathato(card);

    /* Pontszám-gördülés: 0-tól a helyes válaszok számáig; csökkentett mozgásnál azonnal. */
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !helyes || typeof requestAnimationFrame !== 'function') {
      ertek.textContent = String(helyes);
      return;
    }
    var t0 = null;
    var idotartam = 600;
    function lep(ts) {
      if (t0 === null) { t0 = ts; }
      var p = Math.min(1, (ts - t0) / idotartam);
      var lassit = 1 - Math.pow(1 - p, 3);
      ertek.textContent = String(Math.round(helyes * lassit));
      if (p < 1) { requestAnimationFrame(lep); } else { ertek.textContent = String(helyes); }
    }
    ertek.textContent = '0';
    requestAnimationFrame(lep);
  }

  function onQuizClick(event) {
    if (!event.target || !event.target.closest) { return; }
    if (event.target.closest('[data-kv-uj]')) { kvizIndit(true); return; }
    var card = event.target.closest('.kv-kartya');
    if (!card || !quiz) { return; }
    var checkBtn = card.querySelector('.quiz-check');
    if (event.target.closest('.quiz-check')) {
      if (!checkBtn) { return; }
      if (quiz.checked) { kvizKovetkezo(); }
      else if (quiz.selected.length) { kvizErtekel(card, quiz.items[quiz.index], Array.prototype.slice.call(card.querySelectorAll('.option')), checkBtn); }
      return;
    }
    if (quiz.checked) { return; }
    var option = event.target.closest('.option');
    if (!option) { return; }
    var q = quiz.items[quiz.index];
    if (!q) { return; }
    var idx = parseInt(option.getAttribute('data-index'), 10);
    if (q.type === 'single') {
      quiz.selected = [idx];
    } else {
      var pos = quiz.selected.indexOf(idx);
      if (pos === -1) { quiz.selected.push(idx); } else { quiz.selected.splice(pos, 1); }
      quiz.selected.sort(function (a, b) { return a - b; });
    }
    kvizJelek(Array.prototype.slice.call(card.querySelectorAll('.option')));
    if (checkBtn) { checkBtn.disabled = quiz.selected.length === 0; }
  }

  /* ---------- Példatár (R7: szűrő-oldalsáv, mentett szűrők, teljes kártya kattintható, állapot) ---------- */
  var peldatarData = window.PELDATAR_DATA;
  var peldatarFilters = document.getElementById('peldatar-filters');
  var peldatarNehezseg = document.getElementById('peldatar-nehezseg');
  var peldatarGrid = document.getElementById('peldatar-grid');
  var peldatarCount = document.getElementById('peldatar-count');
  var peldatarMore = document.getElementById('peldatar-more');
  var peldatarSearch = document.getElementById('peldatar-search');
  var peldatarTorles = document.getElementById('peldatar-torles');
  var peldatarUres = document.getElementById('peldatar-ures');
  var peldatarUresTorles = document.getElementById('peldatar-ures-torles');
  var peldatarSzuroGomb = document.getElementById('peldatar-szuro-gomb');
  var peldatarSzuroPanel = document.getElementById('peldatar-szuro-panel');
  var peldatarSzuroKesz = document.getElementById('peldatar-szuro-kesz');
  var peldatarState = null;
  var PELDATAR_PAGE = 9;
  var PELDATAR_DEBOUNCE = 175;
  var PELDATAR_KEY = 'pitonpont-peldatar-v1';
  var PELDATAR_NEHEZSEG = [
    { id: 'kezdo', nev: 'Kezdő' },
    { id: 'halado', nev: 'Haladó' },
    { id: 'nehez', nev: 'Nehéz' }
  ];

  function peldatarBetolt() {
    var alap = { topic: 'all', nehezseg: 'all', query: '', megnyitott: [] };
    try {
      var nyers = window.localStorage.getItem(PELDATAR_KEY);
      if (!nyers) { return alap; }
      var mentett = JSON.parse(nyers);
      if (!mentett || typeof mentett !== 'object') { return alap; }
      if (typeof mentett.topic === 'string') { alap.topic = mentett.topic; }
      if (typeof mentett.nehezseg === 'string') { alap.nehezseg = mentett.nehezseg; }
      if (typeof mentett.query === 'string') { alap.query = mentett.query; }
      if (Array.isArray(mentett.megnyitott)) {
        alap.megnyitott = mentett.megnyitott.filter(function (x) { return typeof x === 'string'; });
      }
    } catch (error) { /* sérült vagy nem olvasható mentés: alapállapot */ }
    return alap;
  }

  function peldatarMent() {
    try {
      window.localStorage.setItem(PELDATAR_KEY, JSON.stringify({
        v: 1,
        topic: peldatarState.topic,
        nehezseg: peldatarState.nehezseg,
        query: peldatarState.query,
        megnyitott: peldatarState.megnyitott
      }));
    } catch (error) { /* privát mód: a szűrő a lapon belül marad */ }
  }

  /* A példatár adatai nem tartalmaznak nehézséget és időt. A nehézség a kódból számított
     besorolás (milyen szerkezetet használ), az idő pedig a kód hosszából becsült érték. */
  function peldatarNehezsegSzint(example) {
    var code = example.code || '';
    if (/(^|\n)\s*(class |import |from \w+ import |open\(|with )/.test(code) || /\bclass \w+/.test(code)) { return 'nehez'; }
    if (/(^|\n)\s*(def |for |while )/.test(code) || /\bdef \w+/.test(code) || /\btry:/.test(code)) { return 'halado'; }
    return 'kezdo';
  }

  function peldatarNehezsegNev(id) {
    for (var i = 0; i < PELDATAR_NEHEZSEG.length; i++) {
      if (PELDATAR_NEHEZSEG[i].id === id) { return PELDATAR_NEHEZSEG[i].nev; }
    }
    return '';
  }

  function peldatarPerc(example) {
    var sorok = String(example.code || '').split('\n').filter(function (s) { return s.trim(); }).length;
    var szint = peldatarNehezsegSzint(example);
    return Math.min(12, 1 + Math.ceil(sorok / 3) + (szint === 'halado' ? 1 : (szint === 'nehez' ? 2 : 0)));
  }

  function peldatarMegnyitva(example) {
    return peldatarState.megnyitott.indexOf(example.id) !== -1;
  }

  function peldatarHref(example) {
    return example.try ? ('fordito.html?pelda=' + encodeURIComponent(example.try)) : 'fordito.html';
  }

  function peldatarSzuroAktiv() {
    return peldatarState.topic !== 'all' || peldatarState.nehezseg !== 'all' || !!peldatarState.query;
  }

  function buildSnippet(example, index) {
    var szint = peldatarNehezsegSzint(example);
    var megnyitva = peldatarMegnyitva(example);
    var art = el('article', 'snippet snippet-megjelen');
    art.style.setProperty('--kesleltetes', Math.min(index * 35, 315) + 'ms');
    art.setAttribute('data-id', example.id);
    art.setAttribute('data-nehezseg', szint);

    var cimkek = el('div', 'snippet-cimkek');
    cimkek.appendChild(el('span', 'snippet-cimke snippet-tema', example.topic));
    cimkek.appendChild(el('span', 'snippet-cimke snippet-nehezseg is-' + szint, peldatarNehezsegNev(szint)));
    art.appendChild(cimkek);

    var head = el('div', 'snippet-head');
    var h3 = el('h3');
    var cimLink = el('a', 'snippet-cim-link', example.title);
    cimLink.href = peldatarHref(example);
    cimLink.setAttribute('data-peldatar-megnyit', example.id);
    h3.appendChild(cimLink);
    head.appendChild(h3);
    art.appendChild(head);

    art.appendChild(el('p', 'snippet-desc', example.desc));

    var pre = el('pre', 'code code-small');
    pre.appendChild(el('code', '', example.code));
    art.appendChild(pre);

    var out = el('div', 'snippet-out');
    var prompt = el('span', 'prompt', '▸');
    prompt.setAttribute('aria-hidden', 'true');
    out.appendChild(prompt);
    out.appendChild(el('span', 'snippet-output-text', example.output));
    art.appendChild(out);

    var meta = el('p', 'snippet-meta');
    var ido = el('span', 'snippet-ido');
    ido.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    ido.appendChild(el('span', '', 'kb. ' + peldatarPerc(example) + ' perc'));
    meta.appendChild(ido);
    var elvalaszto = el('span', 'snippet-elvalaszto', '·');
    elvalaszto.setAttribute('aria-hidden', 'true');
    meta.appendChild(elvalaszto);
    meta.appendChild(el('span', 'snippet-allapot ' + (megnyitva ? 'is-kesz' : 'is-uj'), megnyitva ? '✓ kipróbáltad' : 'új'));
    art.appendChild(meta);

    var lablec = el('div', 'snippet-lablec');
    var tryLink = el('a', 'snippet-try', 'Megnyitás a fordítóban →');
    tryLink.href = peldatarHref(example);
    tryLink.setAttribute('data-peldatar-megnyit', example.id);
    lablec.appendChild(tryLink);
    var copy = el('button', 'copy-btn');
    copy.type = 'button';
    copy.setAttribute('data-copy', '');
    copy.setAttribute('aria-label', 'Kód másolása: ' + example.title);
    copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span class="copy-label">Kód másolása</span>';
    lablec.appendChild(copy);
    art.appendChild(lablec);

    return art;
  }

  function peldatarSzurokFrissit() {
    Array.prototype.forEach.call(document.querySelectorAll('#peldatar-filters .pv-input'), function (input) {
      input.checked = input.value === peldatarState.topic;
    });
    Array.prototype.forEach.call(document.querySelectorAll('#peldatar-nehezseg .pv-input'), function (input) {
      input.checked = input.value === peldatarState.nehezseg;
    });
    if (peldatarSearch && peldatarSearch.value.trim().toLowerCase() !== peldatarState.query) {
      peldatarSearch.value = peldatarState.query;
    }
    if (peldatarTorles) { peldatarTorles.hidden = !peldatarSzuroAktiv(); }
  }

  function renderPeldatar() {
    var items = peldatarData.examples.filter(function (example) {
      if (peldatarState.topic !== 'all' && example.topic !== peldatarState.topic) { return false; }
      if (peldatarState.nehezseg !== 'all' && peldatarNehezsegSzint(example) !== peldatarState.nehezseg) { return false; }
      if (!peldatarState.query) { return true; }
      var hay = (example.title + ' ' + example.desc + ' ' + example.topic + ' ' + example.code).toLowerCase();
      return hay.indexOf(peldatarState.query) !== -1;
    });
    var visible = items.slice(0, peldatarState.visible);

    peldatarSzurokFrissit();

    peldatarGrid.textContent = '';
    visible.forEach(function (example, index) {
      peldatarGrid.appendChild(buildSnippet(example, index));
    });

    var ures = items.length === 0;
    if (peldatarUres) { peldatarUres.hidden = !ures; }

    if (peldatarCount) {
      var shown;
      if (ures) {
        shown = '0 / ' + peldatarData.examples.length + ' példa látszik';
      } else if (items.length > visible.length) {
        shown = visible.length + ' / ' + peldatarData.examples.length + ' példa látszik';
      } else if (peldatarSzuroAktiv()) {
        shown = items.length + ' / ' + peldatarData.examples.length + ' példa látszik';
      } else {
        shown = 'Mind a ' + items.length + ' példaprogram látható.';
      }
      peldatarCount.textContent = shown;
    }

    /* H csomag (Hick): egyszerre legfeljebb 9 kártya; a többit gomb nyitja ki. */
    if (peldatarMore) {
      var remaining = items.length - visible.length;
      peldatarMore.hidden = remaining <= 0;
      peldatarMore.textContent = remaining > 0 ? 'További példák (' + remaining + ')' : 'További példák';
    }
  }

  function peldatarSzurokTorlese() {
    peldatarState.topic = 'all';
    peldatarState.nehezseg = 'all';
    peldatarState.query = '';
    peldatarState.visible = PELDATAR_PAGE;
    if (peldatarSearch) { peldatarSearch.value = ''; }
    peldatarMent();
    renderPeldatar();
  }

  /* I csomag (Doherty): a keresés a gépelés után 175 ms-mal szűr, így nem kell minden betűnél újrarajzolni. */
  function initPeldatarSearch() {
    if (!peldatarSearch) { return; }
    var timer = null;
    peldatarSearch.addEventListener('input', function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        peldatarState.query = peldatarSearch.value.trim().toLowerCase();
        peldatarState.visible = PELDATAR_PAGE;
        peldatarMent();
        renderPeldatar();
      }, PELDATAR_DEBOUNCE);
    });
  }

  function peldatarSzuroValasztas(name, value, nev, db) {
    var label = el('label', 'peldatar-valasztas');
    var input = el('input', 'pv-input');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    label.appendChild(input);
    var jel = el('span', 'pv-jel');
    jel.setAttribute('aria-hidden', 'true');
    label.appendChild(jel);
    label.appendChild(el('span', 'pv-nev', nev));
    label.appendChild(el('span', 'pv-db', '(' + db + ')'));
    return label;
  }

  function initPeldatar() {
    if (!peldatarData || !peldatarData.examples || !peldatarData.examples.length || !peldatarFilters || !peldatarGrid) { return; }
    var examples = peldatarData.examples;
    var topics = peldatarData.topics || [];
    peldatarState = peldatarBetolt();
    peldatarState.visible = PELDATAR_PAGE;
    if (peldatarState.topic !== 'all' && topics.indexOf(peldatarState.topic) === -1) { peldatarState.topic = 'all'; }
    var nehezsegOk = peldatarState.nehezseg === 'all' || PELDATAR_NEHEZSEG.some(function (n) { return n.id === peldatarState.nehezseg; });
    if (!nehezsegOk) { peldatarState.nehezseg = 'all'; }

    var szintDb = { kezdo: 0, halado: 0, nehez: 0 };
    examples.forEach(function (example) { szintDb[peldatarNehezsegSzint(example)] += 1; });

    peldatarFilters.appendChild(peldatarSzuroValasztas('peldatar-tema', 'all', 'Mind', examples.length));
    topics.forEach(function (topic) {
      var count = examples.filter(function (example) { return example.topic === topic; }).length;
      if (count) { peldatarFilters.appendChild(peldatarSzuroValasztas('peldatar-tema', topic, topic, count)); }
    });
    if (peldatarNehezseg) {
      peldatarNehezseg.appendChild(peldatarSzuroValasztas('peldatar-nehezseg', 'all', 'Mind', examples.length));
      PELDATAR_NEHEZSEG.forEach(function (n) {
        peldatarNehezseg.appendChild(peldatarSzuroValasztas('peldatar-nehezseg', n.id, n.nev, szintDb[n.id]));
      });
    }

    peldatarFilters.addEventListener('change', function (event) {
      if (!event.target || event.target.name !== 'peldatar-tema') { return; }
      peldatarState.topic = event.target.value;
      peldatarState.visible = PELDATAR_PAGE;
      peldatarMent();
      renderPeldatar();
    });
    if (peldatarNehezseg) {
      peldatarNehezseg.addEventListener('change', function (event) {
        if (!event.target || event.target.name !== 'peldatar-nehezseg') { return; }
        peldatarState.nehezseg = event.target.value;
        peldatarState.visible = PELDATAR_PAGE;
        peldatarMent();
        renderPeldatar();
      });
    }

    if (peldatarTorles) { peldatarTorles.addEventListener('click', peldatarSzurokTorlese); }
    if (peldatarUresTorles) { peldatarUresTorles.addEventListener('click', peldatarSzurokTorlese); }

    /* Mobilon a „Szűrők” gomb nyitja a szűrőpanelt; a „Kész” zárja. Asztalin a panel mindig látszik. */
    function szuroPanel(nyit) {
      if (!peldatarSzuroPanel || !peldatarSzuroGomb) { return; }
      peldatarSzuroPanel.classList.toggle('is-nyitva', nyit);
      peldatarSzuroGomb.setAttribute('aria-expanded', nyit ? 'true' : 'false');
    }
    if (peldatarSzuroGomb) {
      peldatarSzuroGomb.addEventListener('click', function () {
        szuroPanel(!peldatarSzuroPanel.classList.contains('is-nyitva'));
      });
    }
    if (peldatarSzuroKesz) {
      peldatarSzuroKesz.addEventListener('click', function () {
        szuroPanel(false);
        if (peldatarSzuroGomb) { peldatarSzuroGomb.focus(); }
      });
    }

    if (peldatarMore) {
      peldatarMore.addEventListener('click', function () {
        peldatarState.visible += PELDATAR_PAGE;
        renderPeldatar();
      });
    }

    initPeldatarSearch();
    renderPeldatar();
  }

  /* A kártya teljes felülete a fordítóba visz: a cím linkje a kártya egészére kifeszül, a gombok
     fölötte maradnak. Kattintáskor a megnyitott példa bekerül a mentett állapotba. */
  function peldatarMegnyitKezelo(event) {
    if (!event.target || !event.target.closest || !peldatarState) { return; }
    var link = event.target.closest('[data-peldatar-megnyit]');
    if (!link) { return; }
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button === 1) { return; }
    var kijeloles = '';
    try {
      kijeloles = window.getSelection ? String(window.getSelection()) : '';
    } catch (error) { kijeloles = ''; }
    if (kijeloles) { return; }
    var id = link.getAttribute('data-peldatar-megnyit');
    var example = null;
    for (var i = 0; i < peldatarData.examples.length; i++) {
      if (peldatarData.examples[i].id === id) { example = peldatarData.examples[i]; break; }
    }
    if (!example) { return; }
    event.preventDefault();
    if (peldatarState.megnyitott.indexOf(id) === -1) {
      peldatarState.megnyitott.push(id);
      peldatarMent();
    }
    if (!example.try) {
      try {
        window.localStorage.setItem('pitonpont-fordito-v1', example.code);
        window.localStorage.setItem('pitonpont-fordito-v1-stdin', '');
      } catch (error) { /* a fordító alapértelmezett kóddal nyílik */ }
    }
    window.location.href = peldatarHref(example);
  }

  document.addEventListener('click', peldatarMegnyitKezelo);

  /* ---------- Kód másolása (a dinamikusan beszúrt példákhoz is) ---------- */
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  document.addEventListener('click', function (event) {
    if (!event.target || !event.target.closest) { return; }
    var button = event.target.closest('[data-copy]');
    if (!button) { return; }
    var snippet = button.closest('.snippet');
    var code = snippet ? snippet.querySelector('pre code') : null;
    if (!code) { return; }

    var text = code.innerText;
    var label = button.querySelector('.copy-label');
    var original = label ? label.textContent : '';

    function showResult(ok) {
      button.classList.toggle('is-copied', ok);
      if (ok && window.pitonPulz) { window.pitonPulz(button); }
      if (label) {
        label.textContent = ok ? 'Másolva!' : 'Nem sikerült';
      }
      window.setTimeout(function () {
        if (label) {
          label.textContent = original;
        }
        button.classList.remove('is-copied', 'piton-pulz');
      }, 1600);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { showResult(true); },
        function () { showResult(fallbackCopy(text)); }
      );
    } else {
      showResult(fallbackCopy(text));
    }
  });

  initQuiz();
  initPeldatar();
}());

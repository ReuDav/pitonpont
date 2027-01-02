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

  /* ---------- Kvíz ---------- */
  var QUIZ_PAGE = 12;
  var LETTERS = ['A', 'B', 'C', 'D', 'E'];
  var quizData = window.KVIZ_DATA;
  var quizFilters = document.getElementById('quiz-filters');
  var quizList = document.getElementById('quiz-list');
  var quizMore = document.getElementById('quiz-more');
  var quizProgress = document.getElementById('quiz-progress');
  var quiz = null;

  function lettersOf(indices) {
    return indices.slice().sort(function (a, b) { return a - b; })
      .map(function (i) { return LETTERS[i] || '?'; })
      .join(', ');
  }

  function findQuestion(id) {
    var list = quizData.questions;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { return list[i]; }
    }
    return null;
  }

  function quizByTopic() {
    return quizData.questions.filter(function (q) {
      return quiz.topic === 'all' || q.topic === quiz.topic;
    });
  }

  function updateQuizProgress() {
    if (!quizProgress) { return; }
    var items = quizByTopic();
    var answered = items.filter(function (q) { return !!quiz.answered[q.id]; });
    var correct = answered.filter(function (q) { return quiz.answered[q.id].correct; });
    quizProgress.textContent = answered.length + ' / ' + items.length + ' kérdés megválaszolva · ' + correct.length + ' helyes';
  }

  function initQuiz() {
    if (!quizData || !quizData.questions || !quizData.questions.length || !quizFilters || !quizList) { return; }
    quiz = { topic: 'all', visible: QUIZ_PAGE, answered: {} };

    var topics = quizData.topics || [];
    quizFilters.appendChild(makeChip('Mind', 'all', quizData.questions.length));
    topics.forEach(function (topic) {
      var count = quizData.questions.filter(function (q) { return q.topic === topic; }).length;
      if (count) { quizFilters.appendChild(makeChip(topic, topic, count)); }
    });

    quizFilters.addEventListener('click', function (event) {
      var btn = chipFromEvent(event);
      if (!btn) { return; }
      quiz.topic = btn.getAttribute('data-topic');
      quiz.visible = QUIZ_PAGE;
      renderQuiz();
    });

    quizList.addEventListener('click', onQuizClick);

    if (quizMore) {
      quizMore.addEventListener('click', function () {
        quiz.visible += QUIZ_PAGE;
        renderQuiz();
      });
    }

    renderQuiz();
  }

  function buildQuizCard(q, number) {
    var card = el('article', 'quiz-card quiz-item');
    card.setAttribute('data-qid', q.id);

    var meta = el('div', 'quiz-meta');
    meta.appendChild(el('span', 'quiz-index', (number + 1) + '. kérdés · ' + q.topic));
    meta.appendChild(el('span', 'quiz-kind', q.type === 'multi' ? 'Több helyes válasz' : 'Egy helyes válasz'));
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

    var group = el('div', 'options options-stack');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Válaszlehetőségek');
    var buttons = [];
    q.options.forEach(function (text, idx) {
      var btn = el('button', 'option');
      btn.type = 'button';
      btn.setAttribute('data-index', String(idx));
      btn.setAttribute('aria-pressed', 'false');
      var letter = el('span', 'option-letter', LETTERS[idx]);
      letter.setAttribute('aria-hidden', 'true');
      btn.appendChild(letter);
      btn.appendChild(el('span', 'option-text', text));
      group.appendChild(btn);
      buttons.push(btn);
    });
    card.appendChild(group);

    var check = null;
    if (q.type === 'multi') {
      var actions = el('div', 'quiz-actions');
      check = el('button', 'btn btn-primary btn-small quiz-check', 'Ellenőrzés');
      check.type = 'button';
      check.disabled = true;
      actions.appendChild(check);
      card.appendChild(actions);
    }

    var feedback = el('p', 'feedback');
    feedback.hidden = true;
    feedback.setAttribute('aria-live', 'polite');
    card.appendChild(feedback);

    var given = quiz.answered[q.id];
    if (given) {
      applyQuizAnswer(q, buttons, check, feedback, given.selected);
    }
    return card;
  }

  function renderQuiz() {
    var items = quizByTopic();
    var visible = items.slice(0, quiz.visible);
    quizList.textContent = '';

    Array.prototype.forEach.call(quizFilters.children, function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-topic') === quiz.topic ? 'true' : 'false');
    });

    visible.forEach(function (q) {
      quizList.appendChild(buildQuizCard(q, quizData.questions.indexOf(q)));
    });

    updateQuizProgress();

    if (quizMore) {
      var remaining = items.length - visible.length;
      quizMore.hidden = remaining <= 0;
      quizMore.textContent = remaining > 0 ? 'További kérdések (' + remaining + ')' : 'További kérdések';
    }
  }

  function applyQuizAnswer(q, buttons, check, feedback, selected) {
    var wasHidden = feedback.hidden;
    buttons.forEach(function (btn, idx) {
      var picked = selected.indexOf(idx) !== -1;
      var isCorrect = q.correct.indexOf(idx) !== -1;
      btn.disabled = true;
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', picked ? 'true' : 'false');
      if (isCorrect) { btn.classList.add('is-correct'); }
      if (picked && !isCorrect) { btn.classList.add('is-wrong'); }
    });
    if (check) { check.hidden = true; }

    var ok = selected.length === q.correct.length && selected.every(function (i) {
      return q.correct.indexOf(i) !== -1;
    });

    feedback.hidden = false;
    feedback.classList.toggle('is-good', ok);
    feedback.classList.toggle('is-bad', !ok);
    feedback.textContent = '';

    var lead = document.createElement('strong');
    lead.textContent = ok
      ? '✓ Helyes! '
      : 'Nem talált. A helyes válasz' + (q.correct.length > 1 ? 'ok: ' : ': ') + lettersOf(q.correct) + '. ';
    feedback.appendChild(lead);
    feedback.appendChild(document.createTextNode(q.explain));
    /* E csomag: a magyarázat ugyanabban a kártyában, a helyén nő ki. */
    if (wasHidden && window.pitonNyit) { window.pitonNyit(feedback); }
    return ok;
  }

  function finishQuizAnswer(q, card, buttons, selected) {
    var check = card.querySelector('.quiz-check');
    var feedback = card.querySelector('.feedback');
    var ok = applyQuizAnswer(q, buttons, check, feedback, selected);
    if (ok && window.pitonPulz) { window.pitonPulz(feedback); }
    quiz.answered[q.id] = {
      selected: selected.slice(),
      correct: selected.length === q.correct.length && selected.every(function (i) {
        return q.correct.indexOf(i) !== -1;
      })
    };
    updateQuizProgress();
  }

  function onQuizClick(event) {
    if (!event.target || !event.target.closest) { return; }
    var card = event.target.closest('.quiz-item');
    if (!card) { return; }
    var q = findQuestion(card.getAttribute('data-qid'));
    if (!q || quiz.answered[q.id]) { return; }
    var buttons = Array.prototype.slice.call(card.querySelectorAll('.option'));

    var option = event.target.closest('.option');
    if (option) {
      var idx = parseInt(option.getAttribute('data-index'), 10);
      if (q.type === 'single') {
        finishQuizAnswer(q, card, buttons, [idx]);
        return;
      }
      if (option.disabled) { return; }
      var on = option.classList.toggle('is-selected');
      option.setAttribute('aria-pressed', on ? 'true' : 'false');
      var check = card.querySelector('.quiz-check');
      var chosen = buttons.filter(function (b) { return b.classList.contains('is-selected'); });
      if (check) { check.disabled = chosen.length === 0; }
      return;
    }

    var checkBtn = event.target.closest('.quiz-check');
    if (checkBtn) {
      var selected = [];
      buttons.forEach(function (b, i) {
        if (b.classList.contains('is-selected')) { selected.push(i); }
      });
      if (selected.length) { finishQuizAnswer(q, card, buttons, selected); }
    }
  }

  /* ---------- Példatár ---------- */
  var peldatarData = window.PELDATAR_DATA;
  var peldatarFilters = document.getElementById('peldatar-filters');
  var peldatarGrid = document.getElementById('peldatar-grid');
  var peldatarCount = document.getElementById('peldatar-count');
  var peldatarMore = document.getElementById('peldatar-more');
  var peldatarSearch = document.getElementById('peldatar-search');
  var peldatarState = null;
  var PELDATAR_PAGE = 9;
  var PELDATAR_DEBOUNCE = 175;

  function buildSnippet(example) {
    var art = el('article', 'snippet');
    var head = el('div', 'snippet-head');
    head.appendChild(el('h3', '', example.title));

    var copy = el('button', 'copy-btn');
    copy.type = 'button';
    copy.setAttribute('data-copy', '');
    copy.setAttribute('aria-label', 'Kód másolása: ' + example.title);
    copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span class="copy-label">Másolás</span>';
    head.appendChild(copy);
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

    if (example.try) {
      var tryLink = el('a', 'snippet-try', 'Kipróbálom a fordítóban →');
      tryLink.href = 'fordito.html?pelda=' + encodeURIComponent(example.try);
      art.appendChild(tryLink);
    }

    return art;
  }

  function renderPeldatar() {
    var items = peldatarData.examples.filter(function (example) {
      if (peldatarState.topic !== 'all' && example.topic !== peldatarState.topic) { return false; }
      if (!peldatarState.query) { return true; }
      var hay = (example.title + ' ' + example.desc + ' ' + example.topic + ' ' + example.code).toLowerCase();
      return hay.indexOf(peldatarState.query) !== -1;
    });
    var visible = items.slice(0, peldatarState.visible);

    Array.prototype.forEach.call(peldatarFilters.children, function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-topic') === peldatarState.topic ? 'true' : 'false');
    });

    peldatarGrid.textContent = '';
    visible.forEach(function (example) {
      peldatarGrid.appendChild(buildSnippet(example));
    });

    if (peldatarCount) {
      var shown = items.length > visible.length
        ? 'Megjelenítve ' + visible.length + ' / ' + items.length + ' példaprogram'
        : (peldatarState.topic === 'all' ? 'Mind a ' + items.length + ' példaprogram látható.' : peldatarState.topic + ': ' + items.length + ' példaprogram.');
      peldatarCount.textContent = shown;
    }

    /* H csomag (Hick): egyszerre legfeljebb 9 kártya; a többit gomb nyitja ki. */
    if (peldatarMore) {
      var remaining = items.length - visible.length;
      peldatarMore.hidden = remaining <= 0;
      peldatarMore.textContent = remaining > 0 ? 'További példák (' + remaining + ')' : 'További példák';
    }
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
        renderPeldatar();
      }, PELDATAR_DEBOUNCE);
    });
  }

  function initPeldatar() {
    if (!peldatarData || !peldatarData.examples || !peldatarData.examples.length || !peldatarFilters || !peldatarGrid) { return; }
    peldatarState = { topic: 'all', query: '', visible: PELDATAR_PAGE };

    var topics = peldatarData.topics || [];
    peldatarFilters.appendChild(makeChip('Mind', 'all', peldatarData.examples.length));
    topics.forEach(function (topic) {
      var count = peldatarData.examples.filter(function (example) { return example.topic === topic; }).length;
      if (count) { peldatarFilters.appendChild(makeChip(topic, topic, count)); }
    });

    peldatarFilters.addEventListener('click', function (event) {
      var btn = chipFromEvent(event);
      if (!btn) { return; }
      peldatarState.topic = btn.getAttribute('data-topic');
      peldatarState.visible = PELDATAR_PAGE;
      renderPeldatar();
    });

    if (peldatarMore) {
      peldatarMore.addEventListener('click', function () {
        peldatarState.visible += PELDATAR_PAGE;
        renderPeldatar();
      });
    }

    initPeldatarSearch();
    renderPeldatar();
  }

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

/* PitonPont – apró interakciók: mobil menü, fejezetváltó, kvíz, példatár, másolás */
(function () {
  'use strict';

  /* ---------- Mobil menü ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  if (toggle && nav) {
    var toggleLabel = toggle.querySelector('.sr-only');

    function setNavState(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (toggleLabel) {
        toggleLabel.textContent = open ? 'Menü bezárása' : 'Menü megnyitása';
      }
    }

    toggle.addEventListener('click', function () {
      setNavState(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        setNavState(false);
      }
    });
  }

  /* ---------- Fejezetváltó ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.module-tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.module-panel'));

  function activate(tab) {
    tabs.forEach(function (item) {
      var on = item === tab;
      item.classList.toggle('is-active', on);
      item.setAttribute('aria-selected', String(on));
      item.tabIndex = on ? 0 : -1;
    });

    panels.forEach(function (panel) {
      var on = panel.id === tab.getAttribute('data-target');
      panel.classList.toggle('is-active', on);
      panel.hidden = !on;
    });
  }

  tabs.forEach(function (tab, index) {
    tab.tabIndex = tab.classList.contains('is-active') ? 0 : -1;

    tab.addEventListener('click', function () {
      activate(tab);
    });

    tab.addEventListener('keydown', function (event) {
      var next = null;
      var key = event.key;

      if (key === 'ArrowDown' || key === 'ArrowRight') {
        next = tabs[(index + 1) % tabs.length];
      } else if (key === 'ArrowUp' || key === 'ArrowLeft') {
        next = tabs[(index - 1 + tabs.length) % tabs.length];
      } else if (key === 'Home') {
        next = tabs[0];
      } else if (key === 'End') {
        next = tabs[tabs.length - 1];
      }

      if (next) {
        event.preventDefault();
        next.focus();
        activate(next);
      }
    });
  });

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

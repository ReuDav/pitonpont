/* PitonPont – Kihívás: játéklogika, Python futtatás a böngészőben (Pyodide), visszajelzés, konfetti */
(function () {
  'use strict';

  var DATA = window.KIHIVAS_DATA;
  if (!DATA || !DATA.tasks || !DATA.tasks.length) {
    return;
  }

  var allTasks = DATA.tasks;
  var tiers = DATA.tiers || [];
  var STORAGE_KEY = 'pitonpont-kihivas-v2';
  var EXEC_LIMIT_MS = 4000;
  var MAX_OUTPUT = 6000;
  var TIME_LIMIT_ERR = 'TimeLimitError';

  var MODES = {
    free: { label: 'Nyugodt mód', seconds: 0 },
    '30': { label: '30 perc', seconds: 30 * 60 },
    '45': { label: '45 perc', seconds: 45 * 60 },
    '60': { label: '60 perc', seconds: 60 * 60 }
  };

  var PRAISE = ['Szép munka!', 'Ez igen!', 'Remek megoldás!', 'Ügyes vagy!', 'Pontosan így kell!', 'Szuper, tovább!'];
  var COLORS = ['#3776AB', '#FFD43B', '#AB7036', '#4B8BBE', '#FFE873', '#1F7A4D', '#C88954', '#7FC4F5'];

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- Apró segédek ---------- */
  function $(id) { return document.getElementById(id); }

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  /* Magyar névelő szám előtt: az 1., az 5., minden másra a. */
  function az(n) { return (n === 1 || n === 5) ? 'az ' : 'a '; }
  function Az(n) { return (n === 1 || n === 5) ? 'Az ' : 'A '; }

  function clip(text, max) {
    var s = String(text);
    max = max || 70;
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }

  function formatTime(totalSeconds) {
    var s = Math.max(0, Math.floor(totalSeconds));
    var m = Math.floor(s / 60);
    var sec = s % 60;
    return pad2(m) + ':' + pad2(sec);
  }

  /* ---------- DOM elemek ---------- */
  var startScreen = $('start-screen');
  var startBtn = $('start-btn');
  var engineStatus = $('engine-status');
  var game = $('game');
  var progressLabel = $('progress-label');
  var modeLabel = $('mode-label');
  var progressBar = $('progress-bar');
  var progressTrack = $('progress-track');
  var timerChip = $('timer-chip');
  var timerText = $('timer-text');
  var finishBtn = $('finish-btn');
  var taskList = $('task-list');
  var stage = $('stage');
  var taskLevel = $('task-level');
  var taskTopic = $('task-topic');
  var taskCount = $('task-count');
  var taskTitle = $('task-title');
  var taskStatement = $('task-statement');
  var taskInput = $('task-input');
  var taskOutput = $('task-output');
  var sampleIn = $('sample-in');
  var sampleOut = $('sample-out');
  var taskFiles = $('task-files');
  var taskFilesList = $('task-files-list');
  var sampleNote = $('sample-note');
  var codeInput = $('code-input');
  var gutter = $('code-gutter');
  var checkBtn = $('check-btn');
  var checkLabel = $('check-label');
  var runBtn = $('run-btn');
  var hintBtn = $('hint-btn');
  var hintCount = $('hint-count');
  var resetBtn = $('reset-btn');
  var hintBox = $('hint-box');
  var hintList = $('hint-list');
  var feedback = $('feedback');
  var busyNote = $('ch-busy');
  var summary = $('summary');
  var summaryKicker = $('summary-kicker');
  var summaryTitle = $('summary-title');
  var summaryMessage = $('summary-message');
  var summaryMeta = $('summary-meta');
  var summaryLevels = $('summary-levels');
  var summaryList = $('summary-list');
  var scoreRing = $('score-ring');
  var scoreNum = $('score-num');
  var scoreTotal = $('score-total');
  var summaryContinue = $('summary-continue');
  var summaryRestart = $('summary-restart');
  var difficultyInputs = document.querySelectorAll('input[name="ch-difficulty"]');
  var countInputs = document.querySelectorAll('input[name="ch-count"]');
  var customCount = $('custom-count');
  var poolHint = $('pool-hint');
  var countCustomNote = $('count-custom-note');
  var difficultyPicks = $('ch-picks-difficulty');
  var difficultyMore = $('difficulty-more');

  if (!startScreen || !game || !summary || !codeInput || !taskList) {
    return;
  }

  /* ---------- Konfetti ---------- */
  var confetti = (function () {
    var canvas = $('confetti');
    if (!canvas || !canvas.getContext) {
      return { launch: function () {}, burst: function () {} };
    }
    var ctx = canvas.getContext('2d');
    var particles = [];
    var raf = null;
    var last = 0;
    var W = 0;
    var H = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticle(x, y, vx, vy, kind) {
      return {
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        w: 5 + Math.random() * 6,
        h: 4 + Math.random() * 6,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.34,
        shape: Math.random() < 0.3 ? 'circle' : 'rect',
        life: 1,
        decay: kind === 'burst' ? 0.016 + Math.random() * 0.01 : 0.0032 + Math.random() * 0.003,
        sway: Math.random() * Math.PI * 2
      };
    }

    function ensure() {
      if (!raf) {
        resize();
        last = 0;
        raf = window.requestAnimationFrame(tick);
      }
    }

    function drawParticle(p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.35 + 0.65 * Math.abs(Math.cos(p.sway))));
      }
      ctx.restore();
    }

    function tick(ts) {
      raf = window.requestAnimationFrame(tick);
      var dt = last ? Math.min(2.5, (ts - last) / 16.67) : 1;
      last = ts;
      ctx.clearRect(0, 0, W, H);
      var alive = 0;
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.vy += 0.16 * dt;
        p.vx *= Math.pow(0.992, dt);
        p.sway += 0.07 * dt;
        p.x += (p.vx + Math.sin(p.sway) * 0.55) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0 || p.y > H + 30) {
          particles.splice(i, 1);
          continue;
        }
        alive += 1;
        drawParticle(p);
      }
      if (!alive) {
        window.cancelAnimationFrame(raf);
        raf = null;
        ctx.clearRect(0, 0, W, H);
      }
    }

    function launch(count) {
      if (prefersReduced()) { return; }
      resize();
      var n = 90 + Math.min(count || 0, 20) * 15;
      ensure();
      for (var i = 0; i < n; i++) {
        particles.push(makeParticle(
          Math.random() * W,
          -20 - Math.random() * H * 0.35,
          -1.7 + Math.random() * 3.4,
          1.7 + Math.random() * 3.2,
          'top'
        ));
      }
    }

    function burst(x, y, count) {
      if (prefersReduced()) { return; }
      resize();
      ensure();
      var n = count || 28;
      for (var i = 0; i < n; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 2 + Math.random() * 5.5;
        particles.push(makeParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 2.4, 'burst'));
      }
    }

    window.addEventListener('resize', function () {
      if (raf) { resize(); }
    });

    return { launch: launch, burst: burst };
  }());

  /* ---------- Játékállapot ---------- */
  var state = null;
  var busy = false;
  var timerId = null;
  var gutterLines = 0;
  var praiseIndex = 0;

  /* ---------- R5: kódírás – zónák, szintaxiskiemelés, összecsukható feladat ---------- */
  var chHatterKod = null;
  var chPos = null;
  var chMentve = null;
  var chTaskFold = null;

  function mostIdo() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function chSorOszlop() {
    var kod = codeInput.value;
    var caret = codeInput.selectionStart || 0;
    var sorok = kod.slice(0, caret).split('\n');
    return { sor: sorok.length, oszlop: sorok[sorok.length - 1].length + 1, index: sorok.length - 1 };
  }

  function syncChHatter() {
    if (!chHatterKod) { return; }
    chHatterKod.style.transform = 'translate(' + (-codeInput.scrollLeft) + 'px,' + (-codeInput.scrollTop) + 'px)';
  }

  function kiemelKihivas() {
    var Szerk = window.PitonSzerkeszto;
    if (!chHatterKod || !Szerk || !Szerk.kiemelKod) { return; }
    var a = chSorOszlop();
    var zar = Szerk.zarojelPar ? Szerk.zarojelPar(codeInput.value, codeInput.selectionStart || 0) : null;
    chHatterKod.innerHTML = Szerk.kiemelKod(codeInput.value, a.index, zar);
    syncChHatter();
    if (chPos) { chPos.textContent = a.sor + '. sor, ' + a.oszlop + '. oszlop'; }
  }
  var toastTimer = null;

  function findTask(id) {
    for (var i = 0; i < allTasks.length; i++) {
      if (allTasks[i].id === id) { return allTasks[i]; }
    }
    return null;
  }

  function normalizeDifficulty(value) {
    if (value === 'all') { return 'all'; }
    var n = parseInt(value, 10);
    if (String(n) === String(value) && tiers[n]) { return String(n); }
    return 'all';
  }

  function difficultyLabel(value) {
    var d = normalizeDifficulty(value);
    if (d === 'all') { return 'Minden szint'; }
    var tier = tiers[parseInt(d, 10)];
    return tier ? tier.name + ' szint' : 'Minden szint';
  }

  function tierPool(difficulty) {
    var d = normalizeDifficulty(difficulty);
    if (d === 'all') { return allTasks.slice(); }
    var tierIndex = parseInt(d, 10);
    return allTasks.filter(function (t) { return t.tier === tierIndex; });
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  /* Feladatok válogatása: szint szerint szűr, majd a kért darabszámot véletlenül kiválasztja.
     Minden szintnél körkörösen osztunk, hogy az egyes szintek arányosan szerepeljenek. */
  function pickTasks(difficulty, count) {
    var d = normalizeDifficulty(difficulty);
    var pool = tierPool(d);
    var want = parseInt(count, 10);
    if (!want || want < 1) { want = 12; }
    if (want > pool.length) { want = pool.length; }
    var picked = [];
    if (d === 'all') {
      var buckets = tiers.map(function (tier, tierIndex) {
        return shuffle(pool.filter(function (t) { return t.tier === tierIndex; }));
      });
      while (picked.length < want) {
        var added = false;
        for (var b = 0; b < buckets.length && picked.length < want; b++) {
          if (buckets[b].length) {
            picked.push(buckets[b].shift());
            added = true;
          }
        }
        if (!added) { break; }
      }
    } else {
      picked = shuffle(pool).slice(0, want);
    }
    picked.sort(function (x, y) { return x.tier - y.tier; });
    return picked.map(function (t) { return t.id; });
  }

  function roundIds() {
    return (state && state.taskIds) ? state.taskIds : [];
  }

  function roundTasks() {
    return roundIds().map(findTask).filter(function (t) { return !!t; });
  }

  function roundTotal() {
    return roundIds().length;
  }

  function indexInRound(id) {
    return roundIds().indexOf(id);
  }

  function currentTask() {
    return (state && findTask(state.current)) || allTasks[0];
  }

  function isSolved(id) {
    return !!(state && state.solved.indexOf(id) !== -1);
  }

  function allSolved() {
    return !!(state && state.solved.length >= roundTotal());
  }

  function firstUnsolvedTask() {
    var round = roundTasks();
    if (!state) { return round[0] || null; }
    for (var i = 0; i < round.length; i++) {
      if (!isSolved(round[i].id)) { return round[i]; }
    }
    return null;
  }

  function freshState(mode, difficulty, count) {
    var now = Date.now();
    var seconds = MODES[mode] ? MODES[mode].seconds : 0;
    var d = normalizeDifficulty(difficulty);
    var ids = pickTasks(d, count);
    return {
      mode: mode,
      difficulty: d,
      startedAt: now,
      deadline: seconds ? now + seconds * 1000 : 0,
      taskIds: ids,
      solved: [],
      code: {},
      hints: {},
      attempts: {},
      current: ids[0],
      finished: null
    };
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || !MODES[raw.mode]) { return null; }
    var difficulty = normalizeDifficulty(raw.difficulty);
    var s = freshState(raw.mode, difficulty, 12);
    s.startedAt = (typeof raw.startedAt === 'number' && raw.startedAt > 0) ? raw.startedAt : Date.now();
    s.deadline = raw.mode === 'free' ? 0 : ((typeof raw.deadline === 'number' && raw.deadline > 0) ? raw.deadline : 0);

    var validIds = allTasks.map(function (t) { return t.id; });
    var picked = [];
    if (Array.isArray(raw.taskIds)) {
      raw.taskIds.forEach(function (id) {
        if (validIds.indexOf(id) !== -1 && picked.indexOf(id) === -1) { picked.push(id); }
      });
    }
    if (picked.length) {
      picked.sort(function (x, y) { return findTask(x).tier - findTask(y).tier; });
      s.taskIds = picked;
    }

    s.solved = [];
    if (Array.isArray(raw.solved)) {
      raw.solved.forEach(function (id) {
        if (s.taskIds.indexOf(id) !== -1 && s.solved.indexOf(id) === -1) { s.solved.push(id); }
      });
    }
    s.code = {};
    s.hints = {};
    s.attempts = {};
    s.taskIds.forEach(function (id) {
      if (raw.code && typeof raw.code[id] === 'string') { s.code[id] = raw.code[id].slice(0, 20000); }
      if (raw.hints && raw.hints[id]) { s.hints[id] = Math.max(0, Math.min(9, raw.hints[id] | 0)); }
      if (raw.attempts && raw.attempts[id]) { s.attempts[id] = Math.max(0, Math.min(999, raw.attempts[id] | 0)); }
    });
    s.current = s.taskIds.indexOf(raw.current) !== -1 ? raw.current : null;
    if (!s.current) {
      var first = null;
      s.taskIds.forEach(function (id) {
        if (!first && s.solved.indexOf(id) === -1) { first = id; }
      });
      s.current = first || s.taskIds[0];
    }
    return s;
  }

  function save() {
    if (!state) { return; }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* privát mód vagy tele tárhely: a játék így is működik */ }
  }

  function clearSaved() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* nincs teendő */ }
  }

  function loadSaved() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) { return null; }
      return sanitizeState(JSON.parse(raw));
    } catch (e) {
      return null;
    }
  }

  /* ---------- Toast ---------- */
  function showToast(message) {
    var old = document.querySelector('.ch-toast');
    if (old && old.parentNode) { old.parentNode.removeChild(old); }
    var toast = h('div', 'ch-toast', message);
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    window.setTimeout(function () { toast.classList.add('is-in'); }, 20);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-in');
      window.setTimeout(function () {
        if (toast.parentNode) { toast.parentNode.removeChild(toast); }
      }, 350);
    }, 3800);
  }

  /* ---------- Python motor (Pyodide háttérszálon) ---------- */
  var INIT_TIMEOUT = 90000;
  var worker = null;
  var workerReady = false;
  var workerSeq = 0;
  var workerPending = {};

  /* A motor a háttérszálban töltődik be; a gombok addig is aktívak maradnak,
     az első ellenőrzés megvárja a betöltést. Ha nem sikerül, hibaüzenetet adunk. */
  function engineAvailable() {
    return true;
  }

  function setEngineError() {
    if (engineStatus) {
      engineStatus.textContent = 'A Python motor nem töltődött be, ezért most nem tudod ellenőrizni a megoldásokat. Töltsd újra az oldalt!';
      engineStatus.classList.add('is-error');
      engineStatus.classList.remove('is-loading');
    }
    if (startBtn) { startBtn.disabled = true; }
  }

  function stopWorker() {
    if (worker) {
      try { worker.terminate(); } catch (err) { /* már leállt */ }
    }
    worker = null;
    workerReady = false;
    Object.keys(workerPending).forEach(function (id) {
      var item = workerPending[id];
      window.clearTimeout(item.timer);
      delete workerPending[id];
      item.reject({ code: 'failure', message: 'A Python motor leállt.' });
    });
  }

  function ensureWorker() {
    if (worker) { return worker; }
    worker = new Worker('pyodide-worker.js', { type: 'module' });
    worker.onmessage = function (event) {
      var msg = event.data || {};
      var item = workerPending[msg.id];
      if (!item) { return; }
      if (msg.type !== 'status') {
        window.clearTimeout(item.timer);
        delete workerPending[msg.id];
      }
      if (msg.type === 'status') { return; }
      if (msg.type === 'ready') {
        item.resolve({ type: 'ready' });
      } else if (msg.type === 'result') {
        item.resolve({ type: 'result', payload: msg.payload });
      } else {
        item.reject({ code: 'failure', message: msg.message || 'A Python motor hibára futott.' });
      }
    };
    worker.onerror = function () {
      workerReady = false;
      stopWorker();
    };
    return worker;
  }

  function workerRequest(payload, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var id = ++workerSeq;
      var w;
      try {
        w = ensureWorker();
      } catch (err) {
        reject({ code: 'failure', message: String(err) });
        return;
      }
      workerPending[id] = {
        resolve: resolve,
        reject: reject,
        timer: window.setTimeout(function () {
          delete workerPending[id];
          stopWorker();
          reject({ code: 'timeout' });
        }, timeoutMs)
      };
      try {
        w.postMessage(Object.assign({ id: id }, payload));
      } catch (err) {
        window.clearTimeout(workerPending[id].timer);
        delete workerPending[id];
        reject({ code: 'failure', message: String(err) });
      }
    });
  }

  function engineReady() {
    if (worker && workerReady) { return Promise.resolve(); }
    return workerRequest({ action: 'init' }, INIT_TIMEOUT).then(function () {
      workerReady = true;
    });
  }

  /* Lefuttat egy kódot a megadott bemenettel és fájlokkal.
     Sosem utasít el, mindig eredménnyel tér vissza. */
  function runProgram(code, inputText, files) {
    return engineReady().then(function () {
      return workerRequest({
        action: 'run',
        code: code,
        stdin: String(inputText || ''),
        debug: false,
        maxSteps: 3000,
        echoInput: false,
        files: files || null
      }, EXEC_LIMIT_MS);
    }).then(function (response) {
      var payload = (response && response.payload) || {};
      var output = String(payload.output || '');
      if (payload.outputTruncated || output.length > MAX_OUTPUT) {
        return { status: 'outputlimit', output: output.slice(0, 400) };
      }
      if (payload.error) {
        var type = payload.error.type || 'Error';
        return {
          status: 'error',
          name: type,
          message: payload.error.message || '',
          line: payload.error.line || 0,
          output: output,
          overread: type === 'EOFError'
        };
      }
      return { status: 'ok', output: output, overread: false };
    }).catch(function (error) {
      if (error && error.code === 'timeout') {
        return { status: 'error', name: TIME_LIMIT_ERR, message: 'A program túl sokáig futott.', line: 0, output: '', overread: false };
      }
      return { status: 'engine' };
    });
  }

  /* ---------- Kimenet összehasonlítás ---------- */
  function outputLines(text) {
    var lines = String(text === undefined || text === null ? '' : text)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map(function (line) { return line.replace(/[ \t]+$/g, ''); });
    while (lines.length && lines[0] === '') { lines.shift(); }
    while (lines.length && lines[lines.length - 1] === '') { lines.pop(); }
    return lines;
  }

  function sameOutput(got, expected) {
    var a = outputLines(got);
    var b = outputLines(expected);
    if (a.length !== b.length) { return false; }
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) { return false; }
    }
    return true;
  }

  /*
   * A tesztlista első eleme a minta, a többi rejtett.
   * Elfogadás: minden teszt kimenete egyezik. A hibánál az első eltérő teszten megállunk.
   */
  function checkTask(task, code) {
    var index = 0;

    function step() {
      if (index >= task.tests.length) {
        return Promise.resolve({ kind: 'ok', total: task.tests.length });
      }
      var test = task.tests[index];
      var thisIndex = index;
      return runProgram(code, test.input, test.files).then(function (res) {
        if (res.status === 'engine') { return { kind: 'engine' }; }
        if (res.status === 'outputlimit') { return { kind: 'outputlimit', testIndex: thisIndex }; }
        if (res.status === 'error') {
          return {
            kind: 'error',
            testIndex: thisIndex,
            name: res.name,
            message: res.message,
            line: res.line,
            got: res.output,
            overread: res.overread
          };
        }
        if (!sameOutput(res.output, test.output)) {
          return {
            kind: 'wrong',
            testIndex: thisIndex,
            test: test,
            got: res.output,
            overread: res.overread
          };
        }
        index += 1;
        return step();
      });
    }

    return step();
  }

  /* ---------- Visszajelzés szövegek ---------- */
  function errorHint(name, overread) {
    if (name === TIME_LIMIT_ERR) {
      return 'A program túl sokáig futott – valószínűleg egy ciklus nem ér véget. A while-nál ellenőrizd, hogy a feltétel egyszer hamissá válik-e, és hogy a ciklusváltozó változik-e a blokkban.';
    }
    if (overread) {
      return 'A program több adatot kér be, mint amennyi a bemenetben van. Számold meg, hányszor hívod meg az input()-ot, és hogy hányszor fut le a beolvasó ciklus!';
    }
    switch (name) {
      case 'FileNotFoundError':
        return 'A program olyan fájlt akar megnyitni, ami nem létezik. Ellenőrizd a fájl nevét és az útvonalát: az adatfájlok az adatok/ mappában vannak (pl. adatok/jatekosok.txt). Az open() hívásba írd bele: encoding="utf-8".';
      case 'ModuleNotFoundError':
      case 'ImportError':
        return 'A program olyan modult akar importálni, amely nem érhető el. A feladatok megoldásához nincs szükség külső modulra: a beépített függvények és a fájlok elég.';
      case 'SyntaxError':
      case 'IndentationError':
      case 'TabError':
        return 'Szintaxis- vagy behúzási hiba. Nézd meg az adott sort és az előtte lévőt is: ott van a kettőspont (:) az if, for, while vagy def végén? Be van zárva minden zárójel és idézőjel? A blokk sorai ugyanazzal a behúzással kezdődnek?';
      case 'NameError':
        return 'Egy név nem létezik ezen a ponton. Jól írtad a változó nevét? Létrehoztad már előtte? A kis- és nagybetű számít, és a változónak a ciklus után is elérhetőnek kell lennie.';
      case 'ValueError':
        return 'Egy érték átalakítása nem sikerült. Az input() szöveget ad: számhoz int() vagy float() kell. Üres sort kaptál? Olvasd be pontosan annyi sort, amennyi a bemenetben van!';
      case 'ZeroDivisionError':
        return 'Nullával osztasz. Nézd meg az osztót: lehet, hogy egy változó értéke 0 lett (például egy üres lista hossza vagy egy maradék).';
      case 'TypeError':
        return 'Két különböző típust használsz egy műveletben. Például szöveget és számot adsz össze: az input() eredményét alakítsd int()-tel, vagy a print() előtt írd át szöveggé.';
      case 'IndexError':
        return 'Olyan listaelemre hivatkozol, amely nem létezik. A lista 0-tól indul, az utolsó elem indexe len(lista) - 1.';
      case 'KeyError':
        return 'Olyan kulcsot keresel a szótárban, ami nincs benne. Nézd meg a kulcs írásmódját, vagy használd a get() metódust.';
      case 'AttributeError':
        return 'Egy metódus vagy tulajdonság nem létezik ezen az értéken. Nézd meg a nevét és az érték típusát (str, list, dict).';
      case 'RecursionError':
        return 'Egy függvény túl mélyen hívja önmagát. Ellenőrizd, van-e olyan eset, amikor hívás nélkül tér vissza.';
      default:
        return 'Olvasd el figyelmesen a hibaüzenetet: megmutatja a hiba fajtáját és a sor számát. Nézd meg azt a sort, majd az előtte lévőket is!';
    }
  }

  function leadText(label, text) {
    var p = h('p', 'ch-feedback-lead');
    p.appendChild(document.createTextNode(label + ' '));
    p.appendChild(h('strong', '', text));
    return p;
  }

  function feedbackTitle(iconText, text) {
    var title = h('p', 'ch-feedback-title');
    var icon = h('span', 'ch-fb-icon', iconText);
    icon.setAttribute('aria-hidden', 'true');
    title.appendChild(icon);
    title.appendChild(document.createTextNode(text));
    return title;
  }

  function causeBox(title, text) {
    var cause = h('div', 'ch-cause');
    cause.appendChild(h('strong', '', title));
    cause.appendChild(document.createTextNode(text));
    return cause;
  }

  function testBox(caption, text) {
    var box = h('div', 'ch-test-box');
    box.appendChild(h('span', '', caption));
    var pre = h('pre');
    var code = h('code', '', text === '' ? '(üres)' : text);
    pre.appendChild(code);
    box.appendChild(pre);
    return box;
  }

  function testDetail(caption, boxes, note) {
    var det = h('div', 'ch-test');
    det.appendChild(h('p', 'ch-test-cap', caption));
    var grid = h('div', 'ch-test-grid');
    boxes.forEach(function (pair) { grid.appendChild(testBox(pair[0], pair[1])); });
    det.appendChild(grid);
    if (note) { det.appendChild(h('p', 'ch-test-note', note)); }
    return det;
  }

  function mismatchHint(got, expected, isSample, overread) {
    var g = outputLines(got);
    var e = outputLines(expected);
    var msg;
    if (!g.length) {
      msg = 'A program nem írt ki semmit erre a bemenetre. Nézd meg, eljut-e a print()-ig, és hogy a kiírás a bemenettől függ-e!';
    } else if (g.length !== e.length) {
      msg = 'A kimeneted ' + g.length + ' sor(os), az elvárt kimenet ' + e.length + ' sor(os). Nézd meg, hány print() fut le, és nem maradt-e ki vagy nem duplázódott-e valami.';
    } else {
      var line = -1;
      for (var i = 0; i < g.length; i++) {
        if (g[i] !== e[i]) { line = i; break; }
      }
      if (line === -1) {
        msg = 'A kimenet majdnem egyezik, de valahol mégis eltér. Nézd meg a sorvégi szóközöket is!';
      } else if (isSample) {
        msg = Az(line + 1) + (line + 1) + '. sorban tér el: az elvárt „' + clip(e[line]) + '”, a tiéd „' + clip(g[line]) + '”.';
      } else {
        msg = Az(line + 1) + (line + 1) + '. sorban tér el a kimenet. A te sora ott: „' + clip(g[line]) + '”. Számold ki kézzel az eredményt erre a bemenetre!';
      }
    }
    if (overread) {
      msg += ' A program több adatot kér be, mint amennyi a bemenetben van.';
    }
    return msg;
  }

  /* ---------- Visszajelzés megjelenítése ---------- */
  function resetFeedback() {
    feedback.textContent = '';
    markEditorError(false);
  }

  function markEditorError(on) {
    var editor = codeInput && codeInput.closest ? codeInput.closest('.ch-editor') : null;
    if (editor) { editor.classList.toggle('is-hiba', !!on); }
  }

  function revealFeedback() {
    if (!feedback.firstChild) { return; }
    /* E csomag: a visszajelzés a helyén nő ki, nem ugrik. */
    if (window.pitonNyit) { window.pitonNyit(feedback); }
    try {
      feedback.scrollIntoView({ block: 'nearest', behavior: prefersReduced() ? 'auto' : 'smooth' });
    } catch (e) {
      feedback.scrollIntoView(false);
    }
  }

  function renderEmptyFeedback() {
    feedback.textContent = '';
    var box = h('div', 'ch-feedback is-info');
    box.appendChild(feedbackTitle('i', 'Előbb írj egy kis kódot!'));
    box.appendChild(h('p', '', 'A kódszerkesztő még üres. Kezdd a kiinduló kóddal, vagy írd be a megoldásod, aztán nyomd meg az Ellenőrzést.'));
    feedback.appendChild(box);
  }

  function renderEngineFeedback() {
    feedback.textContent = '';
    var box = h('div', 'ch-feedback is-bad');
    box.appendChild(feedbackTitle('!', 'A Python motor nem érhető el.'));
    box.appendChild(h('p', '', 'Most nem tudjuk lefuttatni a kódodat. Töltsd újra az oldalt! Ha az sem segít, ellenőrizd az internetkapcsolatot, mert a Python motor (Pyodide) az első használatkor töltődik be.'));
    feedback.appendChild(box);
  }

  function renderLimitFeedback(testIndex) {
    feedback.textContent = '';
    var isSample = testIndex === 0;
    var box = h('div', 'ch-feedback is-bad');
    box.appendChild(feedbackTitle('!', 'Majdnem! A program túl sok szöveget ír ki.'));
    box.appendChild(leadText('A program ' + (isSample ? 'a mintabemeneten' : az(testIndex) + testIndex + '. rejtett bemeneten') + ' túl hosszú kimenetet adott.', 'Valószínűleg egy ciklus nem áll le.'));
    box.appendChild(causeBox('Hol keresd a hibát?', 'Nézd meg a ciklusok feltételét és azt, hogy a ciklusváltozó minden körben változik-e. A while feltétele előbb-utóbb váljon hamissá!'));
    feedback.appendChild(box);
  }

  function renderSuccessFeedback(task, attempt, total, firstTime) {
    feedback.textContent = '';
    var box = h('div', 'ch-feedback is-good');
    var titleText = attempt === 1 ? 'Első próbára, hibátlan!' : PRAISE[praiseIndex++ % PRAISE.length];
    box.appendChild(feedbackTitle('✓', titleText));

    var lead = h('p', 'ch-feedback-lead');
    lead.appendChild(document.createTextNode('Mind a ' + total + ' teszt zöld: '));
    lead.appendChild(h('strong', '', 'a minta és a rejtett bemenetek is stimmelnek.'));
    lead.appendChild(document.createTextNode(firstTime ? ' A feladat megvan, jöhet a következő!' : ' Ezt a feladatot korábban is megoldottad – szuper, hogy újra ellenőrizted!'));
    box.appendChild(lead);

    box.appendChild(causeBox(
      'Miért lett jó?',
      firstTime
        ? 'A kód több különböző bemeneten is a helyes kimenetet adja.'
        : 'A kód ismét a helyes kimenetet adja több bemeneten.'
    ));

    var actions = h('div', 'ch-feedback-actions');
    var next = h('button', 'btn btn-primary', allSolved() ? 'Eredmények megtekintése' : 'Következő feladat');
    next.type = 'button';
    next.id = 'next-btn';
    next.addEventListener('click', goNext);
    actions.appendChild(next);
    box.appendChild(actions);

    feedback.appendChild(box);
    if (window.pitonPulz) { window.pitonPulz(box); }
  }

  function renderWrongFeedback(task, result) {
    feedback.textContent = '';
    var idx = result.testIndex;
    var isSample = idx === 0;
    var label = isSample ? 'a mintateszt' : az(idx) + idx + '. rejtett teszt';
    var hiddenCount = task.tests.length - 1;

    var box = h('div', 'ch-feedback is-bad');
    box.appendChild(feedbackTitle('!', 'Majdnem! A kimenet még nem egyezik.'));
    box.appendChild(leadText('A program hibátlanul lefutott, de', label + ' kimenete eltér az elvárttól.'));
    box.appendChild(causeBox('Hol keresd a hibát?', mismatchHint(result.got, result.test.output, isSample, result.overread)));

    var boxes = [['Bemenet', result.test.input]];
    if (isSample) { boxes.push(['Elvárt kimenet', result.test.output]); }
    boxes.push(['A te kimeneted', result.got]);

    box.appendChild(testDetail(
      isSample ? 'A teszt, ahol elakadt: minta bemenet' : 'A teszt, ahol elakadt: rejtett teszt ' + idx + ' / ' + hiddenCount,
      boxes,
      isSample
        ? 'A minta elvárt kimenete a feladat elején is ott van. Hasonlítsd össze a kettőt karakterről karakterre!'
        : 'A rejtett teszt elvárt kimenetét nem áruljuk el. A fenti nyom alapján javítsd a programot, aztán ellenőrizd újra!'
    ));
    feedback.appendChild(box);
  }

  function renderErrorFeedback(task, result) {
    feedback.textContent = '';
    var idx = result.testIndex;
    var isSample = idx === 0;
    var isTimeout = result.name === TIME_LIMIT_ERR;
    var where = isSample ? 'a mintabemeneten' : az(idx) + idx + '. rejtett bemeneten';
    var linePart = result.line ? ' ' + az(result.line) + result.line + '. sorban' : '';

    var box = h('div', 'ch-feedback is-bad');
    box.appendChild(feedbackTitle('!', isTimeout ? 'Majdnem! A program túl sokáig futott.' : 'Majdnem! A program hibával állt meg.'));
    box.appendChild(h('p', 'ch-feedback-lead', 'A program ' + where + ' hibával állt meg' + linePart + '.'));

    var cause = causeBox('Hol keresd a hibát?', errorHint(result.name, result.overread));
    box.appendChild(cause);

    if (result.message) {
      box.appendChild(h('p', 'ch-pymsg', 'Python üzenet: ' + result.name + ' – ' + clip(result.message, 180)));
    }

    box.appendChild(testDetail(
      isSample ? 'A bemenet, ahol a hiba történt: minta' : 'A bemenet, ahol a hiba történt: rejtett teszt ' + idx + ' / ' + (task.tests.length - 1),
      [['Bemenet', result.test ? result.test.input : task.sample.input], ['Kimenet a hiba előtt', result.got || '']],
      'A hibaüzenet a saját programod futásából származik.'
    ));
    feedback.appendChild(box);
  }

  function renderPreviewFeedback(task, output, overread) {
    feedback.textContent = '';
    var ok = sameOutput(output, task.sample.output);
    var box = h('div', 'ch-feedback ' + (ok ? 'is-info' : 'is-bad'));
    box.appendChild(feedbackTitle(ok ? '▶' : '!', ok ? 'Lefutott! A minta bemenetére ezt írta ki:' : 'Lefutott, de a minta kimenete még nem egyezik.'));

    box.appendChild(testDetail(
      'Kipróbálás a mintabemenettel',
      [['Bemenet', task.sample.input], ['Elvárt kimenet', task.sample.output], ['A te kimeneted', output]],
      ok
        ? 'A minta stimmel! Nyomd meg az Ellenőrzést, hogy a rejtett teszteken is lefusson.'
        : 'A minta elvárt kimenete a feladat elején is ott van. Hasonlítsd össze a kettőt karakterről karakterre!'
    ));

    if (!ok) {
      box.appendChild(causeBox('Hol keresd a hibát?', mismatchHint(output, task.sample.output, true, overread)));
    }
    feedback.appendChild(box);
    if (ok && window.pitonPulz) { window.pitonPulz(box); }
  }

  /* ---------- Képernyők, feladatok ---------- */
  function scrollToStage() {
    try {
      stage.scrollIntoView({ block: 'start', behavior: prefersReduced() ? 'auto' : 'smooth' });
    } catch (e) { /* régebbi böngésző: marad a hely */ }
  }

  function focusQuietly(el) {
    if (!el) { return; }
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* nincs teendő */ } }
  }

  function updateProgress() {
    if (!state) { return; }
    var total = roundTotal();
    var n = state.solved.length;
    var pct = total ? Math.round(n / total * 100) : 0;
    progressLabel.textContent = n + ' / ' + total + ' megoldva';
    progressBar.style.width = pct + '%';
    progressTrack.setAttribute('aria-valuenow', String(n));
    progressTrack.setAttribute('aria-valuemax', String(total));
    modeLabel.textContent = (MODES[state.mode] || MODES.free).label + ' · ' + difficultyLabel(state.difficulty) + ' · ' + total + ' feladat';
  }

  function syncGutter() {
    if (gutter) { gutter.scrollTop = codeInput.scrollTop; }
  }

  function updateGutter() {
    var count = codeInput.value.split('\n').length;
    if (count === gutterLines) { return; }
    gutterLines = count;
    var rows = [];
    for (var i = 1; i <= count; i++) { rows.push(i); }
    gutter.textContent = rows.join('\n');
    syncGutter();
  }

  /* H csomag (Hick törvénye): egyszerre legfeljebb 8 feladat látszik a listában;
     a mostani mindig látható, a többit egy „További feladatok” gomb nyitja ki. */
  function renderSidebar() {
    if (!state) { return; }
    var round = roundTasks();
    taskList.textContent = '';
    var limit = 8;
    var curIdx = indexInRound(state.current);
    var collapse = round.length > limit && !state.showAllTasks;
    var hidden = 0;

    function visible(i) {
      if (!collapse) { return true; }
      return i < limit || i === curIdx;
    }

    tiers.forEach(function (tier, tierIndex) {
      var idxs = [];
      round.forEach(function (task, i) {
        if (task.tier !== tierIndex) { return; }
        if (visible(i)) { idxs.push(i); } else { hidden += 1; }
      });
      if (!idxs.length) { return; }

      var row = h('li', 'ch-tier-row');
      row.appendChild(h('span', '', tier.name));
      var firstNum = idxs[0] + 1;
      var lastNum = idxs[idxs.length - 1] + 1;
      row.appendChild(h('small', '', (firstNum === lastNum ? firstNum + '. feladat' : firstNum + '–' + lastNum + '. feladat')));
      taskList.appendChild(row);

      idxs.forEach(function (i) {
        var task = round[i];
        var done = isSolved(task.id);
        var cur = state.current === task.id;
        var li = h('li');
        var btn = h('button', 'ch-task-btn' + (done ? ' is-done' : '') + (cur ? ' is-current' : ''));
        btn.type = 'button';
        btn.setAttribute('data-task', task.id);
        if (cur) { btn.setAttribute('aria-current', 'true'); }
        btn.setAttribute('aria-label', (i + 1) + '. feladat: ' + task.title + (done ? ' – megoldva' : '') + (cur ? ' – most ezen dolgozol' : ''));
        btn.appendChild(h('span', 'ch-task-num', pad2(i + 1)));
        btn.appendChild(h('span', 'ch-task-name', task.title));
        var st = h('span', 'ch-task-state');
        st.setAttribute('aria-hidden', 'true');
        btn.appendChild(st);
        btn.addEventListener('click', function () { openTask(task.id); });
        li.appendChild(btn);
        taskList.appendChild(li);
      });
    });

    if (round.length > limit) {
      var moreRow = h('li', 'ch-task-more-row');
      var moreBtn = h('button', 'ch-task-more', state.showAllTasks ? 'Kevesebb feladat' : 'További feladatok (' + hidden + ')');
      moreBtn.type = 'button';
      moreBtn.setAttribute('aria-expanded', state.showAllTasks ? 'true' : 'false');
      moreBtn.addEventListener('click', function () {
        state.showAllTasks = !state.showAllTasks;
        renderSidebar();
      });
      moreRow.appendChild(moreBtn);
      taskList.appendChild(moreRow);
    }
  }

  function renderHints() {
    var task = currentTask();
    var used = Math.min(state.hints[task.id] || 0, task.hints.length);
    hintList.textContent = '';
    for (var i = 0; i < used; i++) {
      hintList.appendChild(h('li', '', task.hints[i]));
    }
    hintBox.hidden = used === 0;
    hintCount.textContent = '(' + used + '/' + task.hints.length + ')';
    hintBtn.title = used >= task.hints.length ? 'Minden tipp megvan ehhez a feladathoz' : 'Finom lökés a helyes irányba – a megoldást nem árulja el';
  }

  /* I csomag (Doherty): a gomb felirata azonnal vált, és amíg a tesztek futnak,
     a gomb pörgő jelzést és külön állapotsort kap. */
  function refreshButtons() {
    var task = currentTask();
    var used = task ? Math.min(state && state.hints[task.id] || 0, task.hints.length) : 0;
    var noEngine = !engineAvailable();
    checkBtn.disabled = busy || noEngine;
    runBtn.disabled = busy || noEngine;
    resetBtn.disabled = busy;
    finishBtn.disabled = busy;
    hintBtn.disabled = busy || !task || used >= task.hints.length;
    checkLabel.textContent = busy ? 'Ellenőrzés…' : 'Ellenőrzés';
    checkBtn.classList.toggle('is-busy', !!busy);
    checkBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    if (busyNote) { busyNote.hidden = !busy; }
  }

  function renderTask() {
    if (!state) { return; }
    var task = currentTask();
    var idx = indexInRound(task.id);
    var tier = tiers[task.tier] || { name: '' };

    taskLevel.className = 'ch-badge ch-level lvl-' + task.tier;
    taskLevel.textContent = tier.name;
    taskTopic.textContent = task.topic;
    taskCount.textContent = (idx + 1) + '. feladat · ' + roundTotal() + '-ból';
    taskTitle.textContent = task.title;
    taskStatement.innerHTML = task.statement;
    taskInput.innerHTML = task.inputSpec;
    taskOutput.innerHTML = task.outputSpec;
    var givenFiles = task.files || {};
    var fileNames = Object.keys(givenFiles);
    if (taskFiles && taskFilesList) {
      taskFilesList.textContent = '';
      taskFiles.hidden = fileNames.length === 0;
      fileNames.forEach(function (name) {
        var box = h('div', 'ch-file-box');
        var cap = h('p', 'ch-file-cap');
        cap.appendChild(h('code', '', name));
        var lines = givenFiles[name].split('\n').filter(function (line) { return line !== ''; });
        cap.appendChild(document.createTextNode(' – ' + lines.length + ' sor'));
        var pre = h('pre');
        pre.appendChild(h('code', '', givenFiles[name]));
        box.appendChild(cap);
        box.appendChild(pre);
        taskFilesList.appendChild(box);
      });
    }
    sampleIn.textContent = task.sample.input || '(nincs – a fájlt olvassa)';
    sampleOut.textContent = task.sample.output;
    if (sampleNote) {
      sampleNote.innerHTML = fileNames.length
        ? 'A mintán kívül <strong>rejtett teszteken</strong> is lefut a program: más fájltartalommal és néha más bemenettel. A kimenetbe csak a <code>print()</code> sorai számítanak; az <code>input()</code> kérdőszövege nem.'
        : 'A mintán kívül <strong>rejtett teszteken</strong> is lefut a program, más bemenetekkel. A kimenetbe csak a <code>print()</code> sorai számítanak; az <code>input()</code> kérdőszövege nem.';
    }

    if (state.code[task.id] === undefined) {
      state.code[task.id] = task.starter;
    }
    codeInput.value = state.code[task.id];
    codeInput.scrollTop = 0;
    try { codeInput.setSelectionRange(0, 0); } catch (e) { /* nem gond */ }
    gutterLines = 0;
    updateGutter();
    codeInput.scrollTop = 0;
    syncGutter();
    kiemelKihivas();
    if (chMentve) { chMentve.textContent = 'Mentve · ' + mostIdo(); }

    resetFeedback();
    renderHints();
    refreshButtons();
  }

  function openTask(id) {
    if (!state || busy) { return; }
    var task = findTask(id);
    if (!task) { return; }
    state.code[state.current] = codeInput.value;
    state.current = id;
    renderSidebar();
    renderTask();
    save();
    scrollToStage();
    focusQuietly(taskTitle);
  }

  function goNext() {
    if (!state || busy) { return; }
    if (allSolved()) {
      finishGame('done');
      return;
    }
    var round = roundTasks();
    var startIdx = indexInRound(state.current);
    if (startIdx < 0) { startIdx = 0; }
    for (var step = 1; step <= round.length; step++) {
      var candidate = round[(startIdx + step) % round.length];
      if (candidate && !isSolved(candidate.id)) {
        openTask(candidate.id);
        return;
      }
    }
  }

  /* ---------- Időmérés ---------- */
  function stopTimer() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function tickTimer() {
    if (!state) { return; }
    var seconds;
    if (state.mode === 'free') {
      seconds = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
      timerChip.classList.remove('is-warn', 'is-danger');
      timerChip.setAttribute('aria-label', 'Eltelt idő');
    } else {
      var leftMs = state.deadline - Date.now();
      if (leftMs <= 0) {
        timerText.textContent = '00:00';
        finishGame('time');
        return;
      }
      seconds = Math.ceil(leftMs / 1000);
      timerChip.classList.toggle('is-danger', seconds <= 60);
      timerChip.classList.toggle('is-warn', seconds > 60 && seconds <= 300);
      timerChip.setAttribute('aria-label', 'Hátralévő idő');
    }
    timerText.textContent = formatTime(seconds);
  }

  function startTimer() {
    stopTimer();
    tickTimer();
    timerId = window.setInterval(tickTimer, 250);
  }

  /* ---------- Játék indítása, befejezése ---------- */
  function showStart(moveFocus) {
    stopTimer();
    game.hidden = true;
    summary.hidden = true;
    startScreen.hidden = false;
    if (moveFocus) {
      try {
        startScreen.scrollIntoView({ block: 'start', behavior: prefersReduced() ? 'auto' : 'smooth' });
      } catch (e) { /* marad a hely */ }
      window.setTimeout(function () { focusQuietly(startBtn); }, 80);
    }
  }

  function enterGame() {
    startScreen.hidden = true;
    summary.hidden = true;
    game.hidden = false;
    renderSidebar();
    renderTask();
    updateProgress();
    startTimer();
    scrollToStage();
    focusQuietly(taskTitle);
  }

  function finishGame(reason) {
    if (!state || state.finished) { return; }
    state.finished = reason;
    stopTimer();
    busy = false;
    refreshButtons();
    clearSaved();
    showSummary(reason);
  }

  function pickSummaryMessage(n) {
    var total = roundTotal();
    var pct = total ? n / total : 0;
    if (n >= total) {
      return 'Hibátlan végigjátszás! A kör minden feladatát megoldottad.';
    }
    if (pct >= 0.75) {
      return 'Kiváló munka! Majdnem minden feladat sikerült.';
    }
    if (pct >= 0.5) {
      return 'Szép munka! A feladatok több mint a fele sikerült.';
    }
    if (pct >= 0.25) {
      return 'Jó úton jársz! A gyakorlás hozza az eredményt.';
    }
    if (n > 0) {
      return 'Minden megoldott feladat számít. Próbáld újra!';
    }
    return 'Most nem sikerült egy feladat sem, de ez nem baj. Próbáld újra!';
  }

  function showSummary(reason) {
    if (!state) { return; }
    var total = roundTotal();
    var n = state.solved.length;
    var all = n >= total;
    var pct = total ? Math.round(n / total * 100) : 0;

    var kicker;
    var title;
    if (all) {
      kicker = 'Végigértél!';
      title = 'Mind a ' + total + ' feladatot megoldottad!';
    } else if (reason === 'time') {
      kicker = 'Lejárt az idő';
      title = 'Lejárt az idő – ennyi sikerült';
    } else if (n > 0) {
      kicker = 'A kör vége';
      title = 'Szép munka! Az eredményed:';
    } else {
      kicker = 'A kör vége';
      title = 'Most nem sikerült egy feladat sem';
    }

    summaryKicker.textContent = kicker;
    summaryTitle.textContent = title;
    scoreNum.textContent = String(n);
    scoreTotal.textContent = '/ ' + total;
    scoreRing.style.setProperty('--p', String(pct));
    summaryMessage.textContent = pickSummaryMessage(n);

    var elapsed;
    if (reason === 'time' && state.mode !== 'free') {
      elapsed = MODES[state.mode].seconds;
    } else {
      elapsed = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
    }
    var metaParts = [n + ' / ' + total + ' feladat · ' + pct + '%', difficultyLabel(state.difficulty)];
    if (state.mode === 'free') {
      metaParts.push('Nyugodt mód · eltelt idő: ' + formatTime(elapsed));
    } else if (reason === 'time') {
      metaParts.push(MODES[state.mode].label + ' · az időkeret lejárt');
    } else {
      metaParts.push(MODES[state.mode].label + ' · felhasznált idő: ' + formatTime(elapsed));
    }
    summaryMeta.textContent = metaParts.join(' · ');

    summaryLevels.textContent = '';
    var round = roundTasks();
    tiers.forEach(function (tier, tierIndex) {
      var tierTasks = round.filter(function (t) { return t.tier === tierIndex; });
      if (!tierTasks.length) { return; }
      var done = tierTasks.filter(function (t) { return isSolved(t.id); }).length;
      var tierPct = Math.round(done / tierTasks.length * 100);
      var li = h('li');
      li.appendChild(h('span', '', tier.name));
      var bar = h('span', 'ch-mini-bar' + (done === tierTasks.length ? ' is-full' : ''));
      bar.setAttribute('aria-hidden', 'true');
      var fill = h('i');
      fill.style.width = tierPct + '%';
      bar.appendChild(fill);
      li.appendChild(bar);
      li.appendChild(h('em', '', done + ' / ' + tierTasks.length));
      li.setAttribute('aria-label', tier.name + ': ' + done + ' / ' + tierTasks.length + ' feladat kész');
      summaryLevels.appendChild(li);
    });

    summaryList.textContent = '';
    round.forEach(function (task, i) {
      var done = isSolved(task.id);
      var li = h('li', done ? 'is-done' : '');
      li.setAttribute('aria-label', (done ? 'Megoldva: ' : 'Nincs kész: ') + task.title);
      var res = h('span', 'ch-res', done ? '✓' : '·');
      res.setAttribute('aria-hidden', 'true');
      li.appendChild(res);
      li.appendChild(h('span', 'ch-res-name', pad2(i + 1) + '. ' + task.title));
      summaryList.appendChild(li);
    });

    summaryContinue.hidden = all;

    /* Csökkentett mozgás esetén nincs mozgó konfetti: helyette álló, színes konfetti-sáv ünnepli az eredményt. */
    var card = summary.querySelector('.ch-summary-card');
    if (card) {
      var calm = card.querySelector('.ch-calm-confetti');
      if (prefersReduced()) {
        if (!calm) {
          calm = h('div', 'ch-calm-confetti');
          calm.setAttribute('aria-hidden', 'true');
          for (var k = 0; k < 20; k++) {
            var piece = h('i');
            piece.style.background = COLORS[k % COLORS.length];
            piece.style.setProperty('--r', String(((k * 37) % 61) - 30) + 'deg');
            calm.appendChild(piece);
          }
          card.insertBefore(calm, card.firstChild);
        }
      } else if (calm && calm.parentNode) {
        calm.parentNode.removeChild(calm);
      }
      card.scrollTop = 0;
    }

    summary.hidden = false;
    summary.scrollTop = 0;
    focusQuietly(summaryTitle);

    /* Az oldal görgetésének visszaállítása néha az overlayt is elmozdítja: tartsuk felül. */
    window.requestAnimationFrame(function () {
      if (!summary.hidden) { summary.scrollTop = 0; }
    });
    window.setTimeout(function () {
      if (!summary.hidden) { summary.scrollTop = 0; }
    }, 200);

    window.setTimeout(function () {
      if (!summary.hidden) { confetti.launch(n); }
    }, 180);
  }

  function resumeFree() {
    if (!state) { return; }
    state.mode = 'free';
    state.deadline = 0;
    state.finished = null;
    summary.hidden = true;
    startScreen.hidden = true;
    game.hidden = false;
    updateProgress();
    busy = false;
    refreshButtons();
    renderSidebar();
    renderTask();
    startTimer();
    save();
    var next = firstUnsolvedTask();
    if (next && next.id !== state.current) {
      openTask(next.id);
    } else {
      scrollToStage();
      focusQuietly(taskTitle);
    }
    showToast('Folytatjuk nyugodt módban – nincs több időmérés.');
  }

  /* ---------- Kód szerkesztése ---------- */
  function onCodeChanged() {
    if (!state) { return; }
    state.code[state.current] = codeInput.value;
    updateGutter();
    save();
    kiemelKihivas();
    if (chMentve) {
      chMentve.textContent = 'Mentve · ' + mostIdo();
      chMentve.classList.remove('is-mentes');
    }
  }

  function insertText(text) {
    var inserted = false;
    try {
      inserted = document.execCommand('insertText', false, text);
    } catch (e) {
      inserted = false;
    }
    if (!inserted) {
      var start = codeInput.selectionStart;
      var end = codeInput.selectionEnd;
      codeInput.setRangeText(text, start, end, 'end');
      codeInput.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    onCodeChanged();
    syncGutter();
  }

  (function () {
    var Szerk = window.PitonSzerkeszto;
    /* Szintaxiskiemelés rétege a szövegmező mögött. */
    var codeBox = codeInput && codeInput.closest ? codeInput.closest('.ch-code') : null;
    if (codeBox) {
      var ter = document.createElement('div');
      ter.className = 'ch-kod-ter';
      codeBox.insertBefore(ter, codeInput);
      if (Szerk && Szerk.kiemelKod) {
        var hatter = document.createElement('pre');
        hatter.className = 'ch-hatter';
        hatter.setAttribute('aria-hidden', 'true');
        chHatterKod = document.createElement('code');
        chHatterKod.className = 'ch-hatter-kod';
        hatter.appendChild(chHatterKod);
        ter.appendChild(hatter);
        codeBox.classList.add('ch-kiemelt');
      }
      ter.appendChild(codeInput);
    }
    /* Lábléc: sor és oszlop, „Mentve” jelzés. */
    var foot = codeInput.closest ? (codeInput.closest('.ch-editor') || document).querySelector('.ch-editor-foot') : null;
    if (foot) {
      var status = document.createElement('span');
      status.className = 'ch-editor-status';
      chPos = document.createElement('span');
      chPos.className = 'ch-pos';
      chPos.textContent = '1. sor, 1. oszlop';
      chMentve = document.createElement('span');
      chMentve.className = 'ch-mentve';
      chMentve.setAttribute('role', 'status');
      status.appendChild(chPos);
      status.appendChild(chMentve);
      foot.insertBefore(status, foot.firstChild);
    }
    /* Összecsukható feladat + zóna-feliratok. */
    var taskEl = document.querySelector('.ch-task');
    if (taskEl) {
      taskEl.classList.add('ch-zona', 'ch-zona-feladat');
      var top = taskEl.querySelector('.ch-task-top');
      var body = document.createElement('div');
      body.className = 'ch-task-body';
      body.id = 'ch-task-body';
      ['.ch-statement', '.ch-spec', '.ch-files', '.ch-sample'].forEach(function (sel) {
        var n = taskEl.querySelector(sel);
        if (n) { body.appendChild(n); }
      });
      if (body.firstChild) { taskEl.appendChild(body); }
      if (top) {
        chTaskFold = document.createElement('button');
        chTaskFold.type = 'button';
        chTaskFold.className = 'ch-task-fold';
        chTaskFold.textContent = 'Összecsukás';
        chTaskFold.setAttribute('aria-expanded', 'true');
        chTaskFold.setAttribute('aria-controls', 'ch-task-body');
        chTaskFold.addEventListener('click', function () {
          var csukva = taskEl.classList.toggle('is-csukva');
          body.hidden = csukva;
          chTaskFold.textContent = csukva ? 'Kinyitás' : 'Összecsukás';
          chTaskFold.setAttribute('aria-expanded', csukva ? 'false' : 'true');
        });
        top.appendChild(chTaskFold);
      }
      var edEl = document.querySelector('.ch-editor');
      if (edEl) { edEl.classList.add('ch-zona', 'ch-zona-kod'); }
      if (feedback && feedback.classList) { feedback.classList.add('ch-zona-kimenet'); }
    }
    ['keyup', 'click', 'select', 'focus', 'mouseup'].forEach(function (nev) {
      codeInput.addEventListener(nev, kiemelKihivas);
    });
    codeInput.addEventListener('scroll', syncChHatter);
  }());

  codeInput.addEventListener('input', onCodeChanged);
  codeInput.addEventListener('scroll', syncGutter);
  codeInput.addEventListener('keydown', function (event) {
    if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      insertText('    ');
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      var value = codeInput.value;
      var start = codeInput.selectionStart;
      var end = codeInput.selectionEnd;
      if (start !== end) { return; }
      var lineStart = value.lastIndexOf('\n', start - 1) + 1;
      var before = value.slice(lineStart, start);
      var indentMatch = before.match(/^[ \t]*/);
      var indent = indentMatch ? indentMatch[0] : '';
      var extra = /:\s*$/.test(before) ? '    ' : '';
      event.preventDefault();
      insertText('\n' + indent + extra);
    }
  });

  /* ---------- Ellenőrzés, kipróbálás, tippek ---------- */
  function celebrate() {
    var rect = feedback.getBoundingClientRect();
    var x = Math.min(Math.max(rect.left + 64, 30), Math.max(30, window.innerWidth - 30));
    var y = Math.min(Math.max(rect.top + 42, 30), Math.max(30, window.innerHeight - 30));
    confetti.burst(x, y, 32);
  }

  function handleCheck() {
    if (busy || !state || state.finished) { return; }
    var task = currentTask();
    var code = codeInput.value;
    if (!code.trim()) {
      renderEmptyFeedback();
      revealFeedback();
      return;
    }
    if (!engineAvailable()) {
      renderEngineFeedback();
      revealFeedback();
      return;
    }

    markEditorError(false);
    busy = true;
    refreshButtons();
    var attempt = (state.attempts[task.id] || 0) + 1;
    state.attempts[task.id] = attempt;

    checkTask(task, code).then(function (result) {
      busy = false;
      if (!state || state.finished) {
        refreshButtons();
        return;
      }

      var celebrated = false;
      if (result.kind === 'ok') {
        var firstTime = !isSolved(task.id);
        if (firstTime) { state.solved.push(task.id); }
        renderSidebar();
        updateProgress();
        renderSuccessFeedback(task, attempt, result.total, firstTime);
        /* J csomag (frequency of use): ünneplés csak az első megoldásnál; a már megoldott
           feladat újraellenőrzése csak visszajelzést ad, konfettit nem. */
        celebrated = firstTime;
      } else if (result.kind === 'wrong') {
        renderWrongFeedback(task, result);
      } else if (result.kind === 'error') {
        renderErrorFeedback(task, result);
      } else if (result.kind === 'outputlimit') {
        renderLimitFeedback(result.testIndex);
      } else {
        renderEngineFeedback();
      }

      if (result.kind === 'error') { markEditorError(!!result.line); }
      refreshButtons();
      save();
      revealFeedback();
      if (celebrated) { celebrate(); }
    });
  }

  function handleRun() {
    if (busy || !state || state.finished) { return; }
    var task = currentTask();
    var code = codeInput.value;
    if (!code.trim()) {
      renderEmptyFeedback();
      revealFeedback();
      return;
    }
    if (!engineAvailable()) {
      renderEngineFeedback();
      revealFeedback();
      return;
    }

    markEditorError(false);
    busy = true;
    refreshButtons();
    runProgram(code, task.sample.input, task.sample.files).then(function (res) {
      busy = false;
      if (!state || state.finished) {
        refreshButtons();
        return;
      }
      if (res.status === 'engine') {
        renderEngineFeedback();
      } else if (res.status === 'outputlimit') {
        renderLimitFeedback(0);
      } else if (res.status === 'error') {
        renderErrorFeedback(task, {
          testIndex: 0,
          name: res.name,
          message: res.message,
          line: res.line,
          got: res.output,
          overread: res.overread,
          test: task.tests[0]
        });
        markEditorError(!!res.line);
      } else {
        renderPreviewFeedback(task, res.output, res.overread);
      }
      refreshButtons();
      revealFeedback();
    });
  }

  /* ---------- Kezdőképernyő vezérlői: nehézség és darabszám ---------- */
  function selectedDifficultyValue() {
    var el = document.querySelector('input[name="ch-difficulty"]:checked');
    return normalizeDifficulty(el ? el.value : 'all');
  }

  function checkedCountValue() {
    var el = document.querySelector('input[name="ch-count"]:checked');
    return el ? el.value : '12';
  }

  function selectedCount(difficulty) {
    var pool = tierPool(difficulty).length;
    var value = checkedCountValue();
    var n;
    if (value === 'custom') {
      n = parseInt(customCount ? customCount.value : '', 10);
      if (!n || n < 1) { n = 1; }
    } else {
      n = parseInt(value, 10) || 12;
    }
    if (n > pool) { n = pool; }
    return n;
  }

  function syncStartControls() {
    if (!customCount || !poolHint) { return; }
    var difficulty = selectedDifficultyValue();
    var pool = tierPool(difficulty).length;
    var custom = checkedCountValue() === 'custom';

    customCount.disabled = !custom;
    customCount.max = String(pool);
    if (custom) {
      var n = parseInt(customCount.value, 10);
      if (!n || n < 1) { n = 1; }
      if (n > pool) { n = pool; }
      customCount.value = String(n);
    }
    if (countCustomNote) { countCustomNote.textContent = '1–' + pool; }
    if (difficulty === 'all') {
      poolHint.textContent = 'Összesen ' + allTasks.length + ' feladat; a körben minden szintről kerülhet sorra.';
    } else {
      poolHint.textContent = difficultyLabel(difficulty) + ': ' + pool + ' feladat közül válogatunk.';
    }
  }

  /* H csomag: a kezdőképernyőn csak a három ajánlott szint látszik;
     az Ügyes, Mester és Ágazati a „További szintek” gombra nyílik ki. */
  function openDifficultyPicks() {
    if (!difficultyPicks) { return; }
    difficultyPicks.classList.add('is-open');
    if (difficultyMore) {
      difficultyMore.setAttribute('aria-expanded', 'true');
      difficultyMore.textContent = 'Kevesebb szint';
    }
  }
  if (difficultyMore && difficultyPicks) {
    difficultyMore.addEventListener('click', function () {
      var open = !difficultyPicks.classList.contains('is-open');
      difficultyPicks.classList.toggle('is-open', open);
      difficultyMore.setAttribute('aria-expanded', String(open));
      difficultyMore.textContent = open ? 'Kevesebb szint' : 'További szintek (3)';
    });
  }
  Array.prototype.forEach.call(difficultyInputs, function (input) {
    input.addEventListener('change', function () {
      syncStartControls();
      if (input.closest && input.closest('.ch-pick-extra')) { openDifficultyPicks(); }
    });
  });
  Array.prototype.forEach.call(countInputs, function (input) {
    input.addEventListener('change', function () {
      syncStartControls();
      if (input.value === 'custom' && customCount) {
        focusQuietly(customCount);
        try { customCount.select(); } catch (e) { /* nem gond */ }
      }
    });
  });
  if (customCount) {
    customCount.addEventListener('input', function () {
      if (customCount.value === '') { return; }
      var pool = tierPool(selectedDifficultyValue()).length;
      var n = parseInt(customCount.value, 10);
      if (n > pool) { customCount.value = String(pool); }
    });
    customCount.addEventListener('change', function () {
      var pool = tierPool(selectedDifficultyValue()).length;
      var n = parseInt(customCount.value, 10);
      if (!n || n < 1) { n = 1; }
      if (n > pool) { n = pool; }
      customCount.value = String(n);
    });
  }

  /* ---------- Események ---------- */
  if (startBtn) {
    startBtn.addEventListener('click', function () {
      if (!engineAvailable()) {
        setEngineError();
        return;
      }
      var checked = document.querySelector('input[name="ch-mode"]:checked');
      var mode = (checked && MODES[checked.value]) ? checked.value : 'free';
      var difficulty = selectedDifficultyValue();
      state = freshState(mode, difficulty, selectedCount(difficulty));
      enterGame();
      save();
    });
  }

  checkBtn.addEventListener('click', handleCheck);
  runBtn.addEventListener('click', handleRun);

  hintBtn.addEventListener('click', function () {
    if (busy || !state || state.finished) { return; }
    var task = currentTask();
    var used = state.hints[task.id] || 0;
    if (used >= task.hints.length) { return; }
    var hintWasHidden = hintBox.hidden;
    state.hints[task.id] = used + 1;
    renderHints();
    if (hintWasHidden && window.pitonNyit) { window.pitonNyit(hintBox); }
    refreshButtons();
    save();
    try {
      hintBox.scrollIntoView({ block: 'nearest', behavior: prefersReduced() ? 'auto' : 'smooth' });
    } catch (e) { /* marad a hely */ }
  });

  function alaphelyzet(task) {
    codeInput.value = task.starter;
    state.code[task.id] = task.starter;
    gutterLines = 0;
    updateGutter();
    resetFeedback();
    kiemelKihivas();
    save();
    if (chMentve) { chMentve.textContent = 'Mentve · ' + mostIdo(); }
    focusQuietly(codeInput);
  }

  resetBtn.addEventListener('click', function () {
    if (busy || !state || state.finished) { return; }
    var task = currentTask();
    /* R5: visszaállítás csak megerősítés után. */
    if (window.PitonSzerkeszto && window.PitonSzerkeszto.megerosito) {
      window.PitonSzerkeszto.megerosito({
        cim: 'Visszaállítod az alapkódot?',
        szoveg: 'A most beírt kód elvész, és a feladat eredeti alapkódja kerül vissza. Az eddigi próbáid eredménye megmarad.',
        ok: 'Alapkód visszaállítása',
        onOk: function () { alaphelyzet(task); }
      });
    } else {
      alaphelyzet(task);
    }
  });

  finishBtn.addEventListener('click', function () {
    if (!state || busy || state.finished) { return; }
    if (allSolved()) {
      finishGame('done');
      return;
    }
    var msg = 'Befejezed a kört? A megoldatlan feladatok nyitva maradnak, az eredményedet összegzünk' +
      (state.mode === 'free' ? '.' : ', a hátralévő idő pedig elvész.');
    if (window.confirm(msg)) {
      finishGame('manual');
    }
  });

  summaryContinue.addEventListener('click', function () {
    if (!state) { return; }
    resumeFree();
  });

  summaryRestart.addEventListener('click', function () {
    summary.hidden = true;
    state = null;
    busy = false;
    clearSaved();
    stopTimer();
    var freeRadio = document.querySelector('input[name="ch-mode"][value="free"]');
    if (freeRadio) { freeRadio.checked = true; }
    syncStartControls();
    showStart(true);
    showToast('Új kör! Válassz nehézséget, darabszámot és időkeretet.');
  });

  summary.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') { return; }
    var nodes = summary.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    var visible = Array.prototype.filter.call(nodes, function (el) {
      return !el.disabled && !el.hidden && el.offsetParent !== null;
    });
    if (!visible.length) { return; }
    var first = visible[0];
    var last = visible[visible.length - 1];
    var active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === summaryTitle) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ---------- Indulás ---------- */
  function init() {
    if (engineStatus) {
      engineStatus.textContent = 'A Python motor betöltése… (első alkalommal néhány másodperc)';
      engineStatus.classList.remove('is-error');
      engineStatus.classList.add('is-loading');
    }
    engineReady().then(function () {
      if (engineStatus) {
        engineStatus.textContent = 'Kész! A Python motor betöltődött, kezdheted.';
        engineStatus.classList.remove('is-loading');
      }
    }, function () {
      setEngineError();
    });

    syncStartControls();

    var saved = loadSaved();
    if (saved) {
      state = saved;
      if (saved.mode !== 'free' && saved.deadline <= Date.now()) {
        state.finished = 'time';
        clearSaved();
        showSummary('time');
      } else {
        enterGame();
        showToast('Folytatjuk, ahol abbahagytad.');
      }
    } else {
      showStart(false);
    }
  }

  init();
}());

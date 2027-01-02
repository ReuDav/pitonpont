/* PitonPont – Python fordító: futtatás Pyodide-dal, magyar hibaüzenetek, soronkénti debugger */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var codeInput = $('fd-code');
  var gutter = $('fd-gutter');
  var lineHl = $('fd-line-hl');
  var stdinInput = $('fd-stdin');
  var exampleSelect = $('fd-examples');
  var runBtn = $('fd-run');
  var debugBtn = $('fd-debug');
  var statusEl = $('fd-status');
  var progressEl = $('fd-progress');
  var outputEl = $('fd-output');
  var errorCard = $('fd-error');
  var errorBody = $('fd-error-body');
  var debugCard = $('fd-debug-panel');
  var dbgPrev = $('fd-dbg-prev');
  var dbgNext = $('fd-dbg-next');
  var dbgEnd = $('fd-dbg-end');
  var dbgCount = $('fd-dbg-count');
  var dbgWhere = $('fd-dbg-where');
  var dbgLine = $('fd-dbg-line');
  var dbgVars = $('fd-dbg-vars');
  var dbgVarsEmpty = $('fd-dbg-vars-empty');
  var dbgOutput = $('fd-dbg-output');
  var dbgNote = $('fd-dbg-note');
  var liveWrap = $('fd-live-input');
  var liveTip = $('fd-live-tip');
  var liveField = $('fd-live-field');
  var liveSend = $('fd-live-send');
  var liveTipCheck = $('fd-live-tip-check');
  var liveTipClose = $('fd-live-tip-close');

  if (!codeInput || !gutter || !runBtn || !debugBtn || !statusEl || !outputEl) { return; }

  var STORAGE_KEY = 'pitonpont-fordito-v1';
  var TIP_KEY = 'pitonpont-input-tip-until';
  var TIP_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
  var MAX_STEPS = 3000;
  var RUN_TIMEOUT = 15000;
  var DEBUG_TIMEOUT = 30000;
  var INIT_TIMEOUT = 90000;
  var DEFAULT_STATUS = 'Kész. Írd meg a kódot, majd nyomd meg a Futtatást vagy a Debuggert.';

  /* ---------- Példák ---------- */

  var EXAMPLES = [
    {
      id: '',
      label: 'Válassz példát…',
      code: ''
    },
    {
      id: 'ciklus',
      label: 'Ciklus és változók (debuggerhez)',
      stdin: '',
      code: 'nevek = ["Anna", "Béla", "Csilla"]\npontok = [72, 45, 91]\n\natlag = sum(pontok) / len(pontok)\nprint("Átlag:", atlag)\n\nfor nev, pont in zip(nevek, pontok):\n    if pont >= 50:\n        print(nev, "átment")\n    else:\n        print(nev, "bukott")\n'
    },
    {
      id: 'hello',
      label: 'Hello, világ!',
      stdin: '',
      code: 'print("Helló, világ!")\n'
    },
    {
      id: 'fuggveny',
      label: 'Függvény és visszatérési érték',
      stdin: '',
      code: 'def atlag(a, b):\n    return (a + b) / 2\n\nprint("Átlag:", atlag(4, 10))\n'
    },
    {
      id: 'math',
      label: 'math: négyzetgyök és π',
      stdin: '',
      code: 'import math\n\nr = 5\nterulet = math.pi * r ** 2\nprint("A kör területe:", round(terulet, 2))\nprint("Négyzetgyök 2:", math.sqrt(2))\n'
    },
    {
      id: 'numpy',
      label: 'numpy: tömb műveletek',
      stdin: '',
      code: 'import numpy as np\n\nszamok = np.array([4, 9, 16, 25])\nprint("Tömb:", szamok)\nprint("Átlag:", szamok.mean())\nprint("Négyzetgyökök:", np.sqrt(szamok))\n'
    },
    {
      id: 'input',
      label: 'input(): beolvasás a Bemenet mezőből',
      stdin: 'Anna',
      code: 'nev = input("Hogy hívnak? ")\nprint("Szia,", nev + "!")\n'
    },
    {
      id: 'hiba',
      label: 'Hiba: elgépelt változó',
      stdin: '',
      code: 'pont = 90\nprint("Pontszám:", pontszam)\n'
    },
    {
      id: 'brawl-stars',
      label: 'Brawl Stars: hány meccs kell a következő szintig?',
      stdin: '',
      code: 'trophy = 1450\ncel = 1600\nmeccs = (cel - trophy) // 8\nprint(f"Még {cel - trophy} trófea kell, ez körülbelül {meccs} győzelem.")\n'
    },
    {
      id: 'fortnite',
      label: 'Fortnite: győzelmi arány elágazással',
      stdin: '',
      code: 'meccsek = 250\ngyozelmek = 47\narany = gyozelmek / meccsek * 100\n\nif arany >= 20:\n    print(round(arany, 1), "% – Victory Royale!")\nelif arany >= 10:\n    print(round(arany, 1), "% – jó úton jársz!")\nelse:\n    print(round(arany, 1), "% – gyakorolj még!")\n'
    },
    {
      id: 'among-us',
      label: 'Among Us: ki kapja a legtöbb szavazatot?',
      stdin: '',
      code: 'szavazatok = {"Piros": 3, "Kék": 1, "Zöld": 3, "Sárga": 0}\nmax_szavazat = max(szavazatok.values())\ngyoztesek = [nev for nev, szam in szavazatok.items() if szam == max_szavazat]\n\nfor nev, szam in szavazatok.items():\n    print(nev + ":", szam)\nprint("Legtöbb szavazat:", ", ".join(gyoztesek))\n'
    },
    {
      id: 'math-random',
      label: 'math + random demó: dobókocka és gyök',
      stdin: '',
      code: 'import math\nimport random\n\nrandom.seed(7)\ndobasok = [random.randint(1, 6) for _ in range(10)]\nprint("Dobások:", dobasok)\nprint("Átlag:", round(sum(dobasok) / len(dobasok), 2))\nprint("Legnagyobb:", max(dobasok))\nprint("Négyzetgyök 2:", round(math.sqrt(2), 3))\n'
    },
    {
      id: 'jatekos-osszeg',
      label: 'Ágazati: fájl + összegzés (játékospontok)',
      stdin: '',
      code: 'with open("adatok/jatekosok.txt", encoding="utf-8") as f:\n    osszpont = 0\n    osszperc = 0\n    for sor in f:\n        nev, pont, perc = sor.strip().split(";")\n        osszpont += int(pont)\n        osszperc += int(perc)\n\nprint("Összpontszám:", osszpont)\nprint("Összes perc:", osszperc)\n'
    },
    {
      id: 'jatekos-max',
      label: 'Ágazati: fájl + maximum kiválasztás',
      stdin: '',
      code: 'with open("adatok/jatekosok.txt", encoding="utf-8") as f:\n    legjobb_nev = ""\n    legjobb_pont = -1\n    for sor in f:\n        nev, pont, perc = sor.strip().split(";")\n        pont = int(pont)\n        if pont > legjobb_pont:\n            legjobb_pont = pont\n            legjobb_nev = nev\n\nprint(f"A legjobb játékos: {legjobb_nev} ({legjobb_pont} pont)")\n'
    },
    {
      id: 'jatekos-kivalogatas',
      label: 'Ágazati: fájl + kiválogatás 70 ponttól',
      stdin: '',
      code: 'with open("adatok/jatekosok.txt", encoding="utf-8") as f:\n    nevek = []\n    for sor in f:\n        nev, pont, perc = sor.strip().split(";")\n        if int(pont) >= 70:\n            nevek.append(nev)\n\nfor nev in nevek:\n    print(nev)\nprint("Összesen:", len(nevek), "játékos")\n'
    },
    {
      id: 'memek-kereses',
      label: 'Ágazati: fájl + keresés (mém keresése)',
      stdin: 'Rizz',
      code: 'keresett = input("Melyik mém érdekel? ")\ntalalat = None\n\nwith open("adatok/memek.txt", encoding="utf-8") as f:\n    for sor in f:\n        nev, like, ev = sor.strip().split(";")\n        if nev == keresett:\n            talalat = (nev, int(like))\n            break\n\nif talalat is None:\n    print("Nincs ilyen mém.")\nelse:\n    print(f"{talalat[0]}: {talalat[1]} kedvelés")\n'
    },
    {
      id: 'tanulo-osztaly',
      label: 'Ágazati: osztály + fájl (Tanulo és jeles())',
      stdin: '',
      code: 'class Tanulo:\n    def __init__(self, nev, osztaly, atlag):\n        self.nev = nev\n        self.osztaly = osztaly\n        self.atlag = atlag\n\n    def jeles(self):\n        return self.atlag >= 4.5\n\n\nwith open("adatok/tanulok.txt", encoding="utf-8") as f:\n    for sor in f:\n        nev, osztaly, atlag = sor.strip().split(";")\n        t = Tanulo(nev, osztaly, float(atlag))\n        print(f"{t.nev} ({t.osztaly}): {\'jeles\' if t.jeles() else \'nem jeles\'}")\n'
    },
    {
      id: 'jatekos-osztaly',
      label: 'Ágazati: osztály + maximum kiválasztás (Jatekos)',
      stdin: '',
      code: 'class Jatekos:\n    def __init__(self, nev, pont, perc):\n        self.nev = nev\n        self.pont = pont\n        self.perc = perc\n\n    def szint(self):\n        if self.pont >= 85:\n            return "Arany"\n        if self.pont >= 60:\n            return "Ezüst"\n        return "Bronz"\n\n\njatekosok = []\nwith open("adatok/jatekosok.txt", encoding="utf-8") as f:\n    for sor in f:\n        nev, pont, perc = sor.strip().split(";")\n        jatekosok.append(Jatekos(nev, int(pont), int(perc)))\n\nfor j in jatekosok:\n    print(f"{j.nev}: {j.szint()}")\n\nlegjobb = jatekosok[0]\nfor j in jatekosok:\n    if j.pont > legjobb.pont:\n        legjobb = j\nprint(f"A legjobb: {legjobb.nev} ({legjobb.pont} pont)")\n'
    }
  ];

  function exampleById(id) {
    for (var i = 0; i < EXAMPLES.length; i++) {
      if (EXAMPLES[i].id === id) { return EXAMPLES[i]; }
    }
    return null;
  }

  var pickedFromUrl = null;

  function defaultCode() {
    return EXAMPLES[1].code;
  }

  /* ---------- Szerkesztő: sorszámok, kiemelés ---------- */

  var gutterSpans = [];
  var gutterCount = 0;
  var mark = { current: 0, error: 0 };

  function rebuildGutter() {
    var count = codeInput.value.split('\n').length;
    if (count === gutterCount) { return; }
    gutterCount = count;
    gutter.textContent = '';
    gutterSpans = [];
    for (var i = 1; i <= count; i++) {
      var span = document.createElement('span');
      span.textContent = String(i);
      gutter.appendChild(span);
      gutterSpans.push(span);
    }
    syncScroll();
    applyMarks();
  }

  function syncScroll() {
    if (gutter) { gutter.scrollTop = codeInput.scrollTop; }
  }

  function applyMarks() {
    var i;
    for (i = 0; i < gutterSpans.length; i++) {
      var n = i + 1;
      gutterSpans[i].classList.toggle('is-current', n === mark.current);
      gutterSpans[i].classList.toggle('is-error', n === mark.error && n !== mark.current);
    }
    var line = mark.current || mark.error;
    if (!lineHl) { return; }
    if (!line) {
      lineHl.hidden = true;
      return;
    }
    var cs = window.getComputedStyle(codeInput);
    var lh = parseFloat(cs.lineHeight) || 25.6;
    var padTop = parseFloat(cs.paddingTop) || 14;
    lineHl.hidden = false;
    lineHl.classList.toggle('is-error', !mark.current && !!mark.error);
    lineHl.style.height = lh + 'px';
    lineHl.style.transform = 'translateY(' + (padTop + (line - 1) * lh - codeInput.scrollTop) + 'px)';
  }

  function setMarks(current, error) {
    mark.current = current || 0;
    mark.error = error || 0;
    applyMarks();
  }

  function scrollToLine(line) {
    if (!line) { return; }
    var cs = window.getComputedStyle(codeInput);
    var lh = parseFloat(cs.lineHeight) || 25.6;
    var padTop = parseFloat(cs.paddingTop) || 14;
    var top = (line - 1) * lh;
    var view = codeInput.clientHeight - padTop * 2;
    if (top < codeInput.scrollTop || top + lh > codeInput.scrollTop + view) {
      codeInput.scrollTop = Math.max(0, top - view / 2);
    }
    syncScroll();
    applyMarks();
  }

  codeInput.addEventListener('input', function () {
    rebuildGutter();
    saveCode();
  });

  codeInput.addEventListener('scroll', function () {
    syncScroll();
    applyMarks();
  });

  codeInput.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) { return; }
    event.preventDefault();
    var start = codeInput.selectionStart;
    var end = codeInput.selectionEnd;
    var value = codeInput.value;
    var indent = '    ';
    codeInput.value = value.slice(0, start) + indent + value.slice(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + indent.length;
    rebuildGutter();
    saveCode();
  });

  window.addEventListener('resize', applyMarks);

  function saveCode() {
    try {
      window.localStorage.setItem(STORAGE_KEY, codeInput.value);
    } catch (error) { /* privát mód: nem baj */ }
  }

  function loadCode() {
    var wanted = '';
    try {
      wanted = new URLSearchParams(window.location.search).get('pelda') || '';
    } catch (error) { wanted = ''; }
    pickedFromUrl = wanted ? exampleById(wanted) : null;
    if (pickedFromUrl) {
      codeInput.value = pickedFromUrl.code;
      if (stdinInput) { stdinInput.value = pickedFromUrl.stdin || ''; }
      if (exampleSelect) { exampleSelect.value = pickedFromUrl.id; }
      rebuildGutter();
      return;
    }
    var saved = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) { saved = null; }
    codeInput.value = typeof saved === 'string' && saved.trim() ? saved : defaultCode();
    rebuildGutter();
  }

  /* ---------- Képernyő állapotok ---------- */

  var busy = false;
  var engineState = 'idle'; // idle | loading | ready | failed
  var readyPromise = null;
  var statusNote = '';

  function setStatus(text, isError) {
    statusEl.textContent = text || '';
    statusEl.classList.toggle('is-error', !!isError);
    statusEl.classList.remove('is-ok');
  }

  /* I csomag (Doherty): a gomb azonnal vált, és amíg a motor dolgozik,
     folyamatjelző sáv látszik az állapotsor alatt. */
  function updateControls() {
    var disabled = busy || engineState === 'loading';
    var working = busy || engineState === 'loading';
    runBtn.disabled = disabled;
    debugBtn.disabled = disabled;
    runBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    if (progressEl) { progressEl.hidden = !working; }
    statusEl.setAttribute('aria-busy', working ? 'true' : 'false');
  }

  function resetResultViews() {
    outputEl.textContent = '';
    outputEl.classList.remove('is-error');
    if (errorCard) { errorCard.hidden = true; }
    if (errorBody) { errorBody.textContent = ''; }
    if (debugCard) { debugCard.hidden = true; }
    interactive = null;
    hideLiveInput();
    dbg = null;
    setMarks(0, 0);
  }

  /* ---------- Python motor (Pyodide háttérszálon) ---------- */

  var worker = null;
  var workerReady = false;
  var seq = 0;
  var pending = {};

  function stopWorker() {
    if (worker) {
      try { worker.terminate(); } catch (error) { /* már leállt */ }
    }
    worker = null;
    workerReady = false;
    Object.keys(pending).forEach(function (id) {
      var item = pending[id];
      window.clearTimeout(item.timer);
      delete pending[id];
      item.reject({ code: 'failure', message: 'A Python motor leállt.' });
    });
  }

  function failAllPending(message) {
    Object.keys(pending).forEach(function (id) {
      var item = pending[id];
      window.clearTimeout(item.timer);
      delete pending[id];
      item.reject({ code: 'failure', message: message });
    });
  }

  function ensureWorker() {
    if (worker) { return worker; }
    worker = new Worker('pyodide-worker.js', { type: 'module' });
    worker.onmessage = function (event) {
      var msg = event.data || {};
      var item = pending[msg.id];
      if (msg.type === 'status') {
        if (item && item.onStatus) { item.onStatus(msg.text); }
        return;
      }
      if (!item) { return; }
      if (msg.type === 'ready') {
        window.clearTimeout(item.timer);
        delete pending[msg.id];
        item.resolve({ type: 'ready' });
        return;
      }
      if (msg.type === 'result') {
        window.clearTimeout(item.timer);
        delete pending[msg.id];
        item.resolve({ type: 'result', payload: msg.payload });
        return;
      }
      window.clearTimeout(item.timer);
      delete pending[msg.id];
      item.reject({ code: 'failure', message: msg.message || 'A Python motor hibára futott.' });
    };
    worker.onerror = function (event) {
      var text = (event && event.message) || 'A Python motor nem indult el.';
      workerReady = false;
      engineState = 'failed';
      stopWorker();
      failAllPending(text);
      setStatus('A Python motor nem töltődött be. Töltsd újra az oldalt!', true);
      updateControls();
    };
    return worker;
  }

  function request(payload, timeoutMs, onStatus) {
    return new Promise(function (resolve, reject) {
      var id = ++seq;
      var w;
      try {
        w = ensureWorker();
      } catch (error) {
        reject({ code: 'failure', message: String(error) });
        return;
      }
      pending[id] = {
        resolve: resolve,
        reject: reject,
        onStatus: onStatus,
        timer: window.setTimeout(function () {
          delete pending[id];
          stopWorker();
          reject({ code: 'timeout' });
        }, timeoutMs)
      };
      try {
        w.postMessage(Object.assign({ id: id }, payload));
      } catch (error) {
        window.clearTimeout(pending[id].timer);
        delete pending[id];
        reject({ code: 'failure', message: String(error) });
      }
    });
  }

  function engineReady() {
    if (worker && workerReady) { return Promise.resolve(); }
    if (readyPromise) { return readyPromise; }
    engineState = 'loading';
    updateControls();
    setStatus('A Python motor betöltése… (első alkalommal néhány másodperc)');
    readyPromise = request({ action: 'init' }, INIT_TIMEOUT).then(function () {
      workerReady = true;
      engineState = 'ready';
      readyPromise = null;
      setStatus(DEFAULT_STATUS);
      updateControls();
    }, function (error) {
      engineState = 'failed';
      readyPromise = null;
      stopWorker();
      setStatus(error && error.code === 'timeout'
        ? 'A Python motor betöltése túl sokáig tartott. Töltsd újra az oldalt!'
        : 'A Python motort nem sikerült betölteni. Töltsd újra az oldalt!', true);
      updateControls();
      throw error;
    });
    return readyPromise;
  }

  /* ---------- Magyar hibamagyarázatok ---------- */

  function quote(name) {
    return '„' + name + '”';
  }

  function explainError(error) {
    var type = (error && error.type) || 'Error';
    var message = (error && error.message) || '';
    var low = message.toLowerCase();
    var line = (error && error.line) || 0;
    var info = { title: type, text: '', tip: '' };
    var m;

    if (type === 'SyntaxError' || type === 'IndentationError' || type === 'TabError') {
      info.title = 'Hibás a kód felépítése (' + type + ')';
      var parts = [];
      if (/expected ':'/.test(message)) {
        parts.push('A sor végén hiányzik a kettőspont (:).');
      } else if (/unexpected indent|unexpected unindent|unindent does not match/.test(low)) {
        parts.push('A behúzás nem megfelelő. A blokk sorai 4 szóközzel beljebb kezdődnek, és minden sor ugyanott kezdődik, ahol a blokk első sora.');
      } else if (/expected an indented block/.test(low)) {
        parts.push('A blokk első sorának beljebb kell kezdődnie, 4 szóközzel.');
      } else if (/was never closed|unterminated/.test(low)) {
        parts.push('Valamelyik zárójel vagy idézőjel nincs lezárva.');
      } else if (/unmatched/.test(low)) {
        parts.push('Felesleges vagy hiányzó zárójel van a sorban.');
      } else if (/invalid character/.test(low)) {
        parts.push('Ismeretlen karakter van a sorban. Lehet, hogy okos idézőjel (” ”) vagy más helyről bemásolt láthatatlan jel került a kódba.');
      } else if (/cannot assign to/.test(low)) {
        parts.push('Ennek a kifejezésnek nem adhatsz értéket. Az = bal oldalán csak változónév állhat.');
      } else if (/non-default argument follows default/.test(low)) {
        parts.push('A függvény paramétereiben a kötelező paraméterek előbb jönnek, mint az alapértelmezett értékűek.');
      } else if (/invalid syntax/.test(low)) {
        parts.push('A Python nem érti ezt a sort. A leggyakoribb okok: hiányzó zárójel, vessző vagy kettőspont, elgépelt kulcsszó, vagy egy idézőjel nélküli szöveg.');
      } else {
        parts.push('A Python nem tudja értelmezni a kódot.');
      }
      if (line) {
        parts.push('A hiba a(z) ' + line + '. sorban (vagy az előtte lévő sorban) van.');
      }
      info.text = parts.join(' ');
      info.tip = 'Ellenőrizd a(z) ' + (line || 1) + '. sort és a fölötte lévőt is. Sokszor az előző sorban maradt nyitva zárójel vagy hiányzik a kettőspont.';
      return info;
    }

    if (type === 'NameError' || type === 'UnboundLocalError') {
      if (type === 'UnboundLocalError') {
        info.title = 'Még nincs értéke a változónak (' + type + ')';
        m = message.match(/local variable '([^']+)'/);
        info.text = 'A(z) ' + (m ? quote(m[1]) : '') + ' változót a függvényen belül használtad, de ott még nem kapott értéket. Ha a függvényen kívül hoztad létre, a függvényben meg kell adni a global kulcsszót, vagy át kell adni paraméterként.';
        info.tip = 'Ellenőrizd, hogy a függvény minden ágában kap-e értéket a változó, mielőtt használod.';
        return info;
      }
      info.title = 'Ismeretlen név (' + type + ')';
      m = message.match(/name '([^']+)' is not defined/);
      info.text = (m ? 'A(z) ' + quote(m[1]) + ' nevet' : 'Ezt a nevet') + ' a Python nem ismeri. Vagy még nem kapott értéket, vagy el van gépelve, vagy idézőjelbe tetted.';
      info.tip = 'Ha szöveget akarsz kiírni, tedd idézőjelbe: print("szöveg"). Ha változót használsz, előbb add neki értéket, pl. x = 5.';
      return info;
    }

    if (type === 'TypeError') {
      info.title = 'Nem illik össze a típus (' + type + ')';
      if (/unsupported operand type\(s\) for \+: 'int' and 'str'|'str' and 'int'/.test(message)) {
        info.text = 'Számot és szöveget nem lehet összeadni. A számot a str() függvénnyel szöveggé alakíthatod, pl. print("Kor: " + str(12)).';
      } else if (/can only concatenate str/.test(message)) {
        info.text = 'Szöveghez csak szöveget lehet fűzni a + jellel. A számot vagy más értéket előbb str() függvénnyel alakítsd szöveggé.';
      } else if (/can only concatenate list/.test(message)) {
        info.text = 'Listához csak listát lehet fűzni a + jellel. Egy elemet a lista.append(elem) hívással adhatsz hozzá.';
      } else if (/not callable/.test(message)) {
        info.text = 'Valamit zárójellel függvényként hívtál meg, de az nem függvény. Ez akkor fordul elő, ha egy változó neve megegyezik egy függvény nevével, pl. sum = 0 után a sum(...) már nem működik.';
      } else if (/missing .* required positional argument/.test(low)) {
        info.text = 'A függvény hívásakor kevesebb adatot adtál meg, mint amennyi paramétert a függvény kér.';
      } else if (/takes .* positional arguments? but .* were given|takes .* arguments? but .* were given/.test(low)) {
        info.text = 'Több adatot adtál meg a függvénynek, mint amennyi paramétere van.';
      } else if (/unsupported operand type\(s\)/.test(message)) {
        info.text = 'Ezzel a művelettel (pl. +, -, *, /) két olyan értéket használtál, amelyek nem illenek össze. Gyakori eset: szöveget és számot kevertél.';
      } else if (/not iterable|not subscriptable/.test(low)) {
        info.text = 'Olyan értékből akarsz elemet kivenni vagy végigmenni, amely nem lista, szótár vagy szöveg. Gyakori ok: a függvényed None-t adott vissza, mert kimaradt belőle a return.';
      } else {
        info.text = 'Egy művelethez nem megfelelő típusú adatot adtál. A program üzenete megmutatja, melyik művelet hibázott.';
      }
      info.tip = 'Nézd meg a(z) ' + (line || 1) + '. sorban szereplő értékek típusát: az int() és float() számmá, a str() szöveggé alakít.';
      return info;
    }

    if (type === 'ValueError') {
      info.title = 'Nem megfelelő érték (' + type + ')';
      if (/invalid literal for int\(\)/.test(message)) {
        m = message.match(/invalid literal for int\(\)[^:]*:\s*'([^']*)'/);
        info.text = 'Az int() csak számot tartalmazó szöveget tud számmá alakítani' + (m ? ', a(z) ' + quote(m[1]) + ' nem az.' : '.');
      } else if (/could not convert string to float/.test(message)) {
        m = message.match(/could not convert string to float:\s*'([^']*)'/);
        info.text = 'A float() csak számot tartalmazó szöveget tud tizedes számmá alakítani' + (m ? ', a(z) ' + quote(m[1]) + ' nem az.' : '.');
      } else if (/not enough values to unpack/.test(low)) {
        info.text = 'A felbontásnál kevesebb érték van, mint amennyi változó. Pl. a, b = [1] hibát ad, mert csak egy elem van.';
      } else if (/too many values to unpack/.test(low)) {
        info.text = 'A felbontásnál több érték van, mint amennyi változó. Pl. a, b = [1, 2, 3] hibát ad.';
      } else if (/not in list/.test(low)) {
        info.text = 'A listában nincs ilyen elem, ezért a remove() nem tudja törölni.';
      } else if (/substring not found/.test(low)) {
        info.text = 'A szövegben nincs ilyen részsorozat, ezért az index() nem találta.';
      } else {
        info.text = 'A függvény megfelelő típusú adatot kapott, de az érték nem megfelelő (pl. a int("szöveg") vagy egy listából kivett elem).';
      }
      info.tip = 'Ellenőrizd a(z) ' + (line || 1) + '. sorban a bemeneti értéket. Ha szöveget alakítasz számmá, előbb szedd le a szóközöket a strip() metódussal.';
      return info;
    }

    if (type === 'ZeroDivisionError') {
      info.title = 'Nullával osztás (' + type + ')';
      info.text = 'Egy számot nullával osztottál (a /, // vagy % műveletben). Nullával nem lehet osztani.';
      info.tip = 'Ellenőrizd az osztó értékét a(z) ' + (line || 1) + '. sorban. Ha változó, lehet, hogy 0 lett. Védekezz: if oszto != 0: ...';
      return info;
    }

    if (type === 'IndexError') {
      info.title = 'Nincs ilyen elem (' + type + ')';
      info.text = 'Olyan sorszámot kértél, amely nem létezik. A sorszámozás 0-val kezdődik: egy 3 elemű lista érvényes indexei 0, 1 és 2. Az utolsó elem a [-1] indexszel érhető el.';
      info.tip = 'A(z) ' + (line || 1) + '. sorban ellenőrizd az indexet, és hogy a lista vagy szöveg elég hosszú-e (len()).';
      return info;
    }

    if (type === 'KeyError') {
      info.title = 'Nincs ilyen kulcs (' + type + ')';
      m = message.match(/^'?(.*?)'?$/);
      info.text = (m && m[1] ? 'A(z) ' + quote(m[1]) + ' kulcs nincs a szótárban.' : 'Ez a kulcs nincs a szótárban.') + ' A szögletes zárójeles lekérés ilyenkor hibát ad.';
      info.tip = 'Ellenőrizd a kulcs helyesírását, vagy használd a szotar.get("kulcs") módszert: az nem ad hibát, hanem None-t ad vissza.';
      return info;
    }

    if (type === 'AttributeError') {
      info.title = 'Nincs ilyen tulajdonság vagy metódus (' + type + ')';
      m = message.match(/'([^']+)' object has no attribute '([^']+)'/);
      if (m) {
        info.text = 'A(z) ' + m[1] + ' típusú értéknek nincs ' + quote(m[2]) + ' nevű tulajdonsága vagy metódusa.';
      } else {
        info.text = 'Egy értéknek olyan tulajdonságát vagy metódusát akarod használni, ami nem létezik.';
      }
      info.tip = 'Ellenőrizd a metódus nevét (pl. a listához append() és nem push()), és hogy a változó valóban azt a típust kapta-e, amit vársz.';
      return info;
    }

    if (type === 'ModuleNotFoundError' || type === 'ImportError') {
      info.title = 'A modult nem sikerült betölteni (' + type + ')';
      m = message.match(/No module named '([^']+)'/);
      info.text = (m ? 'A(z) ' + quote(m[1]) + ' modult' : 'Ezt a modult') + ' nem sikerült betölteni. A fordító a Python beépített moduljait (pl. math, random, statistics, datetime, itertools, collections) és a numpy-t ismeri.';
      info.tip = 'Ellenőrizd a modul nevét és a helyesírást: import math, import random, import numpy as np.';
      return info;
    }

    if (type === 'RecursionError') {
      info.title = 'Végtelen ismétlődés (' + type + ')';
      info.text = 'A függvény túl sokszor hívta meg önmagát egymás után. Valószínűleg nincs benne olyan feltétel, ami megállítaná.';
      info.tip = 'Ellenőrizd a függvényt: van-e olyan ág, amely nem hívja meg újra önmagát (pl. if n == 0: return 1).';
      return info;
    }

    if (type === 'FileNotFoundError') {
      info.title = 'Nincs meg a fájl (' + type + ')';
      m = message.match(/No such file or directory:\s*'([^']*)'/);
      info.text = (m ? 'A(z) ' + quote(m[1]) + ' fájlt' : 'A megnyitni kívánt fájlt') + ' nem találta a program. A fordítóban előre feltöltött adatfájlok az adatok/ mappában vannak: jatekosok.txt, memek.txt, bolt.csv, tanulok.txt.';
      info.tip = 'Ellenőrizd a fájl nevét és az útvonalat: open("adatok/jatekosok.txt", encoding="utf-8"). Az adatok/ részt ne hagyd ki!';
      return info;
    }

    if (type === 'PermissionError' || type === 'IsADirectoryError') {
      info.title = 'A fájl nem olvasható (' + type + ')';
      info.text = 'A program megpróbálta megnyitni a fájlt, de az nem olvasható. Lehet, hogy mappa nevet adtál meg fájl helyett, vagy olyan fájlt próbálsz megnyitni, amire nincs jogosultság.';
      info.tip = 'A fordítóban az adatfájlokat csak olvasni lehet (open(..., encoding="utf-8")), írásra nincs szükség. Ellenőrizd az útvonalat!';
      return info;
    }

    if (type === 'UnicodeDecodeError') {
      info.title = 'A fájl szövege nem olvasható (' + type + ')';
      info.text = 'A fájl karakterei nem olvashatók a megadott kódolással. A magyar ékezetes szöveghez UTF-8 kódolás kell.';
      info.tip = 'Írd bele az open() hívásba: encoding="utf-8", például open("adatok/jatekosok.txt", encoding="utf-8").';
      return info;
    }

    if (type === 'MemoryError') {
      info.title = 'Elfogyott a memória (' + type + ')';
      info.text = 'A program túl sok adatot akart tárolni. Gyakori ok: nagyon nagy lista vagy nagyon sok ismétlés.';
      info.tip = 'Csökkentsd a ciklus ismétlésszámát vagy a lista méretét.';
      return info;
    }

    if (type === 'EOFError') {
      info.title = 'Elfogyott a bemenet (EOFError)';
      info.text = 'Az input() több sort kért, mint amennyi válasz a Bemenet mezőben van. Minden input() egy új sort olvas be.';
      info.tip = 'Írd be a válaszokat a Bemenet mezőbe, soronként egyet, vagy cseréld a kódban az input() hívását fix értékre.';
      return info;
    }

    if (type === 'OverflowError') {
      info.title = 'Túl nagy szám (' + type + ')';
      info.text = 'A számítás eredménye túl nagy ahhoz, hogy tizedes számként (float) tárolja a Python.';
      info.tip = 'Próbáld meg egész számokkal (nem float-tal), vagy kisebb értékekkel.';
      return info;
    }

    if (type === 'StopIteration') {
      info.title = 'Elfogyott az iterátor (' + type + ')';
      info.text = 'A next() olyan következő elemet kért, amely már nincs. Az iterátor végére ért.';
      info.tip = 'Használj next(iterator, alapérték) formát, hogy ne dobjon hibát, ha elfogy az elem.';
      return info;
    }

    if (type === 'AssertionError') {
      info.title = 'Nem teljesült az állítás (' + type + ')';
      info.text = 'Egy assert ellenőrzés hamisnak bizonyult, ezért a program leállt.';
      info.tip = 'Nézd meg az assert utáni feltételt a(z) ' + (line || 1) + '. sorban.';
      return info;
    }

    info.title = 'Hiba: ' + type;
    info.text = 'A program hibával leállt (' + type + ').' + (message ? ' A Python üzenete lent látható.' : '');
    info.tip = 'Futtasd a Debuggerrel, és nézd meg sorról sorra, melyik változó milyen értéket kap.';
    return info;
  }

  function showError(error) {
    if (!errorCard || !errorBody) { return; }
    var info = explainError(error);
    var line = error.line || 0;
    errorBody.textContent = '';

    var head = document.createElement('p');
    head.className = 'fd-err-where';
    head.textContent = line ? 'Hiba a(z) ' + line + '. sorban' : 'Hiba';
    errorBody.appendChild(head);

    if (error.text) {
      var code = document.createElement('p');
      code.className = 'fd-err-code';
      var codeEl = document.createElement('code');
      codeEl.textContent = error.text;
      code.appendChild(codeEl);
      errorBody.appendChild(code);
    }

    var title = document.createElement('p');
    title.className = 'fd-err-title';
    title.textContent = info.title;
    errorBody.appendChild(title);

    var text = document.createElement('p');
    text.className = 'fd-err-text';
    text.textContent = info.text;
    errorBody.appendChild(text);

    if (info.tip) {
      var tip = document.createElement('p');
      tip.className = 'fd-err-tip';
      var tipStrong = document.createElement('strong');
      tipStrong.textContent = 'Tipp: ';
      tip.appendChild(tipStrong);
      tip.appendChild(document.createTextNode(info.tip));
      errorBody.appendChild(tip);
    }

    var details = document.createElement('details');
    details.className = 'fd-err-orig';
    var summary = document.createElement('summary');
    summary.textContent = 'A Python eredeti üzenete';
    details.appendChild(summary);
    var orig = document.createElement('code');
    orig.textContent = (error.type || 'Error') + ': ' + (error.message || '');
    details.appendChild(orig);
    errorBody.appendChild(details);

    errorCard.hidden = false;
    /* E csomag: a magyarázat kártyája a helyén nő ki. */
    if (window.pitonNyit) { window.pitonNyit(errorCard); }
    setMarks(0, line);
  }

  /* ---------- Futtatás ---------- */

  function resetRunLabels() {
    runBtn.textContent = 'Futtatás';
    debugBtn.textContent = 'Debugger';
    runBtn.classList.remove('is-fut');
    debugBtn.classList.remove('is-fut');
    if (outputEl) { outputEl.classList.remove('is-loading'); }
  }

  /* ---------- Interaktív input() ----------
     Ha a Bemenet mező elfogy, a program megáll, és a Kimenet alatt mezőben
     kérjük be a következő sort. A válasz után a program újra lefut a már
     megadott sorokkal, így ugyanúgy folytatódik, mintha előre odaírták volna. */

  var interactive = null; // { debug, code, baseLines, lines, waiting }

  function baseInputLines() {
    var raw = stdinInput ? stdinInput.value : '';
    if (!raw) { return []; }
    var lines = raw.split(/\r?\n/);
    while (lines.length && lines[lines.length - 1] === '') { lines.pop(); }
    return lines;
  }

  function tipHidden() {
    try {
      var until = Number(window.localStorage.getItem(TIP_KEY) || 0);
      return until > Date.now();
    } catch (error) {
      return false;
    }
  }

  function hideTipForYear() {
    try { window.localStorage.setItem(TIP_KEY, String(Date.now() + TIP_YEAR_MS)); } catch (error) { /* privát mód */ }
    if (liveTip) { liveTip.hidden = true; }
  }

  function hideLiveInput() {
    if (liveWrap) { liveWrap.hidden = true; }
    if (liveField) { liveField.value = ''; }
    if (liveTip) { liveTip.hidden = true; }
  }

  function showLiveInput() {
    if (!liveWrap || !liveField) { return; }
    liveWrap.hidden = false;
    if (window.pitonNyit) { window.pitonNyit(liveWrap); }
    liveField.value = '';
    if (liveTip) { liveTip.hidden = tipHidden(); }
    if (liveTipCheck) { liveTipCheck.checked = false; }
    try {
      liveField.focus({ preventScroll: true });
    } catch (error) {
      try { liveField.focus(); } catch (error2) { /* régebbi böngésző */ }
    }
    try { liveWrap.scrollIntoView({ block: 'nearest' }); } catch (error) { /* marad a hely */ }
  }

  function submitLiveInput() {
    var session = interactive;
    if (!session || !session.waiting) { return; }
    session.lines.push(liveField ? liveField.value : '');
    session.waiting = false;
    hideLiveInput();
    beginAttempt(session);
  }

  if (liveSend) { liveSend.addEventListener('click', submitLiveInput); }
  if (liveField) {
    liveField.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitLiveInput();
      } else if (event.key === 'Escape') {
        liveField.blur();
      }
    });
  }
  if (liveTipCheck) {
    liveTipCheck.addEventListener('change', function () {
      if (liveTipCheck.checked) { hideTipForYear(); }
    });
  }
  if (liveTipClose) {
    liveTipClose.addEventListener('click', function () {
      if (liveTip) { liveTip.hidden = true; }
    });
  }

  function waitForInput(session, payload) {
    session.waiting = true;
    busy = false;
    resetRunLabels();
    updateControls();
    setOutput(payload.output || '', false);
    if (errorCard) { errorCard.hidden = true; }
    setMarks(0, 0);
    setStatus('A program bemenetre vár: írd be a választ a Kimenet alá, majd nyomj Entert. A Futtatás újraindítja a programot.');
    showLiveInput();
  }

  function beginAttempt(session) {
    busy = true;
    runBtn.textContent = session.debug ? 'Futtatás' : 'Futtatás…';
    debugBtn.textContent = session.debug ? 'Debugger…' : 'Debugger';
    (session.debug ? debugBtn : runBtn).classList.add('is-fut');
    if (outputEl) { outputEl.classList.add('is-loading'); }
    updateControls();
    setStatus(session.debug ? 'Debugger előkészítése…' : 'Futtatás…');

    engineReady().then(function () {
      if (interactive !== session) { throw { code: 'cancelled' }; }
      return request({
        action: 'run',
        code: session.code,
        stdinLines: session.baseLines.concat(session.lines),
        debug: session.debug,
        maxSteps: MAX_STEPS
      }, session.debug ? DEBUG_TIMEOUT : RUN_TIMEOUT, function (text) {
        setStatus(text);
      });
    }).then(function (response) {
      if (interactive !== session) { return; }
      if (!response || response.type !== 'result' || !response.payload) {
        throw { code: 'failure', message: 'Váratlan válasz a Python motortól.' };
      }
      if (response.payload.needInput) {
        waitForInput(session, response.payload);
        return;
      }
      busy = false;
      interactive = null;
      resetRunLabels();
      updateControls();
      handleResult(response.payload, session.debug);
    }).catch(function (error) {
      if (interactive !== session) { return; }
      busy = false;
      interactive = null;
      resetRunLabels();
      updateControls();
      hideLiveInput();
      if (error && error.code === 'timeout') {
        stopWorker();
        workerReady = false;
        engineState = 'idle';
        setStatus('A program túl sokáig futott, ezért leállítottam. Valószínűleg végtelen ciklus van benne: a while vagy for feltétele soha nem áll le. A következő futtatáskor a motort újra betöltöm.', true);
      } else if (error && error.code === 'failure') {
        setStatus('Hiba a Python motorban: ' + (error.message || 'ismeretlen hiba') + ' Töltsd újra az oldalt!', true);
      } else if (engineState !== 'failed') {
        setStatus('A futtatás nem sikerült. Töltsd újra az oldalt!', true);
      }
    });
  }

  function startRun(debug) {
    if (busy) { return; }
    var code = codeInput.value;
    if (!code.trim()) {
      setStatus('Írj be egy kis Python kódot a szerkesztőbe!', true);
      codeInput.focus();
      return;
    }

    resetResultViews();
    var session = {
      debug: !!debug,
      code: code,
      baseLines: baseInputLines(),
      lines: [],
      waiting: false
    };
    interactive = session;
    beginAttempt(session);
  }

  function setOutput(text, truncated) {
    outputEl.textContent = text || '';
    outputEl.classList.remove('is-error', 'piton-pulz', 'is-loading');
    if (truncated) {
      outputEl.textContent += (text ? '\n' : '') + '… (a kimenet túl hosszú lett, ezért levágtam)';
    }
  }

  function handleResult(result, debug) {
    setOutput(result.output || '', !!result.outputTruncated);

    if (result.error) {
      showError(result.error);
    } else {
      if (errorCard) { errorCard.hidden = true; }
      setMarks(0, 0);
    }

    if (debug && result.steps && result.steps.length) {
      startDebugger(result);
      setStatus(result.error
        ? 'A program hibával állt le. A Debuggerrel visszalapozhatsz, hogy lásd, melyik lépésnél romlott el.'
        : 'Debugger kész: ' + result.steps.length + ' lépés. Lapozz az Előző és a Következő gombbal.');
    } else if (debug) {
      if (dbgNote) { dbgNote.hidden = true; }
      setStatus(result.error ? 'A program el sem indult: javítsd a hibát a kódban.' : 'A program lefutott, de nem volt mit lépésenként végigkövetni.');
    } else {
      setStatus(result.error ? 'A program hibával leállt. Alább elmagyaráztam, mi a baj.' : 'A program lefutott.');
    }

    if (!result.error) {
      statusEl.classList.add('is-ok');
      if (window.pitonPulz) { window.pitonPulz(outputEl); }
    }
  }

  /* ---------- Debugger ---------- */

  var dbg = null;

  function startDebugger(result) {
    dbg = {
      steps: result.steps,
      output: result.output || '',
      index: 0,
      truncated: !!result.truncated,
      error: result.error || null
    };
    if (debugCard) {
      debugCard.hidden = false;
      if (window.pitonNyit) { window.pitonNyit(debugCard); }
    }
    if (dbgNote) {
      dbgNote.hidden = !dbg.truncated;
      dbgNote.textContent = dbg.truncated
        ? 'A program ennél több lépést is végrehajt, de csak az első ' + MAX_STEPS + ' lépést rögzítettem. A kimenet a teljes futásból származik.'
        : '';
    }
    renderStep(true);
  }

  function codePointSlice(text, count) {
    if (count >= text.length) { return text; }
    var arr = Array.from(text);
    if (count >= arr.length) { return text; }
    return arr.slice(0, count).join('');
  }

  function renderStep(scroll) {
    if (!dbg) { return; }
    var step = dbg.steps[dbg.index];
    if (!step) { return; }
    var total = dbg.steps.length;

    if (dbgCount) { dbgCount.textContent = (dbg.index + 1) + ' / ' + total + ' lépés'; }
    if (dbgPrev) { dbgPrev.disabled = dbg.index === 0; }
    if (dbgNext) { dbgNext.disabled = dbg.index >= total - 1; }
    if (dbgEnd) { dbgEnd.disabled = dbg.index >= total - 1; }

    if (dbgWhere) {
      dbgWhere.textContent = step.func ? 'Függvény: ' + step.func : 'Főprogram';
    }

    var lines = codeInput.value.split('\n');
    var lineText = lines[step.line - 1];
    if (dbgLine) {
      dbgLine.textContent = '';
      var num = document.createElement('span');
      num.className = 'fd-dbg-lineno';
      num.textContent = step.line + '. sor';
      var code = document.createElement('code');
      code.textContent = lineText === undefined ? '' : lineText.trim();
      dbgLine.appendChild(num);
      dbgLine.appendChild(code);
    }

    if (dbgVars) {
      dbgVars.textContent = '';
      var vars = step.vars || [];
      if (dbgVarsEmpty) { dbgVarsEmpty.hidden = vars.length > 0; }
      /* R5: változás-kiemelés – ami az előzó lépéshez képest új vagy módosult. */
      var elozoMap = {};
      if (dbg.index > 0 && dbg.steps[dbg.index - 1]) {
        (dbg.steps[dbg.index - 1].vars || []).forEach(function (elozo) { elozoMap[elozo[0]] = elozo[1]; });
      }
      vars.forEach(function (item) {
        var tr = document.createElement('tr');
        var name = document.createElement('td');
        name.className = 'fd-var-name';
        name.textContent = item[0];
        if (dbg.index > 0) {
          var uj = !Object.prototype.hasOwnProperty.call(elozoMap, item[0]);
          var modositott = !uj && elozoMap[item[0]] !== item[1];
          if (uj || modositott) {
            tr.className = 'is-valtozott';
            tr.setAttribute('data-valtozas', uj ? 'uj' : 'modositott');
            var jel = document.createElement('span');
            jel.className = 'fd-var-jel';
            jel.textContent = uj ? 'új' : 'változott';
            name.appendChild(jel);
          }
        }
        var value = document.createElement('td');
        value.className = 'fd-var-value';
        var valueCode = document.createElement('code');
        valueCode.textContent = item[1];
        value.appendChild(valueCode);
        var type = document.createElement('td');
        type.className = 'fd-var-type';
        type.textContent = item[2];
        tr.appendChild(name);
        tr.appendChild(value);
        tr.appendChild(type);
        dbgVars.appendChild(tr);
      });
    }

    if (dbgOutput) {
      dbgOutput.textContent = codePointSlice(dbg.output, step.out || 0);
    }

    setMarks(step.line, 0);
    if (scroll) { scrollToLine(step.line); }
  }

  function stepDebugger(delta) {
    if (!dbg) { return; }
    var next = dbg.index + delta;
    if (next < 0 || next >= dbg.steps.length) { return; }
    dbg.index = next;
    renderStep(true);
  }

  /* R5: feliratozott debugger-vezérlők. */
  if (dbgPrev) {
    dbgPrev.textContent = '← Előző lépés';
    dbgPrev.setAttribute('aria-label', 'Előző lépés a programban');
  }
  if (dbgNext) {
    dbgNext.textContent = 'Következő lépés →';
    dbgNext.setAttribute('aria-label', 'Következő lépés a programban');
  }
  if (dbgEnd) {
    dbgEnd.textContent = 'Ugrás a végére';
    dbgEnd.setAttribute('aria-label', 'Ugrás a program utolsó lépésére');
  }
  if (dbgPrev) { dbgPrev.addEventListener('click', function () { stepDebugger(-1); }); }
  if (dbgNext) { dbgNext.addEventListener('click', function () { stepDebugger(1); }); }
  if (dbgEnd) {
    dbgEnd.addEventListener('click', function () {
      if (!dbg) { return; }
      dbg.index = dbg.steps.length - 1;
      renderStep(true);
    });
  }

  /* ---------- Gombok, példák, kezdeti állapot ---------- */

  runBtn.addEventListener('click', function () { startRun(false); });
  debugBtn.addEventListener('click', function () { startRun(true); });

  function applyExample(picked) {
    if (!picked || !picked.id) { return; }
    codeInput.value = picked.code;
    if (stdinInput) {
      stdinInput.value = picked.stdin || '';
      try { window.localStorage.setItem(STORAGE_KEY + '-stdin', stdinInput.value); } catch (error) { /* privát mód */ }
    }
    if (exampleSelect) { exampleSelect.value = picked.id; }
    codeInput.scrollTop = 0;
    rebuildGutter();
    resetResultViews();
    saveCode();
    setStatus(engineState === 'ready' ? DEFAULT_STATUS : statusEl.textContent);
    codeInput.focus();
  }

  if (exampleSelect) {
    EXAMPLES.forEach(function (example) {
      var option = document.createElement('option');
      option.value = example.id;
      option.textContent = example.label;
      exampleSelect.appendChild(option);
    });
    exampleSelect.addEventListener('change', function () {
      applyExample(exampleById(exampleSelect.value));
    });
  }

  /* Gyors példagombok: „További példák” lista, „math + random demó”, ágazati példák. */
  var moreExamplesBtn = $('fd-more-examples');
  var exampleList = $('fd-example-list');

  if (exampleList) {
    EXAMPLES.forEach(function (example) {
      if (!example.id) { return; }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fd-example-item';
      btn.textContent = example.label;
      btn.addEventListener('click', function () {
        applyExample(example);
        if (exampleList) { exampleList.hidden = true; }
        if (moreExamplesBtn) { moreExamplesBtn.setAttribute('aria-expanded', 'false'); }
      });
      exampleList.appendChild(btn);
    });
  }

  if (moreExamplesBtn && exampleList) {
    moreExamplesBtn.addEventListener('click', function () {
      var open = exampleList.hidden;
      exampleList.hidden = !open;
      moreExamplesBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-example]'), function (btn) {
    btn.addEventListener('click', function () {
      applyExample(exampleById(btn.getAttribute('data-example')));
    });
  });

  loadCode();
  updateControls();
  if (stdinInput) {
    stdinInput.addEventListener('input', function () {
      try { window.localStorage.setItem(STORAGE_KEY + '-stdin', stdinInput.value); } catch (error) { /* nem baj */ }
    });
    if (!pickedFromUrl) {
      try {
        var savedStdin = window.localStorage.getItem(STORAGE_KEY + '-stdin');
        if (typeof savedStdin === 'string') { stdinInput.value = savedStdin; }
      } catch (error) { /* nem baj */ }
    }
  }

  window.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') { return; }
    if (!dbg || debugCard.hidden) { return; }
    if (document.activeElement === codeInput || document.activeElement === stdinInput || document.activeElement === liveField) { return; }
    if (event.altKey || event.ctrlKey || event.metaKey) { return; }
    event.preventDefault();
    stepDebugger(event.key === 'ArrowLeft' ? -1 : 1);
  });

  engineReady().catch(function () { /* az állapotsor már jelzi */ });
}());

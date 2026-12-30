/* PitonPont – Python vizualizátor felület.
   Az algoritmusok lépéslistáját a viz-algoritmusok.js adja; ez a fájl kirajzolja
   az aktuális lépést (oszlopok vagy gráf), magyarázza, és vezérli a lejátszást. */
(function () {
  'use strict';

  var A = window.PitonVizAlg;
  if (!A) { return; }

  function $(id) { return document.getElementById(id); }

  function lassit() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var ALGOK = [
    {
      id: 'buborek', csoport: 'Rendezés', nev: 'Buborékrendezés', tipus: 'lista', futtat: function (l) { return A.buborek(l); },
      leiras: 'Szomszédos elemeket hasonlít össze, és ha rossz a sorrend, helyet cserélnek. Minden körben a legnagyobb elem a lista végére „buborékol”. Egyszerű, kicsi listákhoz való.',
      bonyolultsag: 'Legrosszabb eset: O(n²) összehasonlítás. Helyben rendez.',
      kod: 'def buborek(lista):\n    a = lista[:]\n    n = len(a)\n    for i in range(n - 1):\n        for j in range(n - 1 - i):\n            if a[j] > a[j + 1]:\n                a[j], a[j + 1] = a[j + 1], a[j]\n    return a'
    },
    {
      id: 'beszuras', csoport: 'Rendezés', nev: 'Beszúrásos rendezés', tipus: 'lista', futtat: function (l) { return A.beszuras(l); },
      leiras: 'Az első elemtől indulva a már rendezett részt építi: a következő elemet addig lépteri balra, amíg jó helyre nem kerül. Kicsi vagy majdnem rendezett listánál gyors.',
      bonyolultsag: 'Legrosszabb eset: O(n²). Majdnem rendezett listán O(n). Helyben rendez.',
      kod: 'def beszuras(lista):\n    a = lista[:]\n    for i in range(1, len(a)):\n        j = i\n        while j > 0 and a[j - 1] > a[j]:\n            a[j - 1], a[j] = a[j], a[j - 1]\n            j -= 1\n    return a'
    },
    {
      id: 'kivalasztas', csoport: 'Rendezés', nev: 'Kiválasztásos rendezés', tipus: 'lista', futtat: function (l) { return A.kivalasztas(l); },
      leiras: 'A lista elejétől haladva minden helyre megkeresi a hátralévő rész legkisebb elemét, és oda teszi. Kevés cserével rendezi a listát.',
      bonyolultsag: 'Legrosszabb eset: O(n²) összehasonlítás, legfeljebb n − 1 csere. Helyben rendez.',
      kod: 'def kivalasztas(lista):\n    a = lista[:]\n    for i in range(len(a) - 1):\n        legkisebb = i\n        for j in range(i + 1, len(a)):\n            if a[j] < a[legkisebb]:\n                legkisebb = j\n        a[i], a[legkisebb] = a[legkisebb], a[i]\n    return a'
    },
    {
      id: 'osszefesules', csoport: 'Rendezés', nev: 'Összefésüléses rendezés', tipus: 'lista', futtat: function (l) { return A.osszefesules(l); },
      leiras: 'Oszd meg és uralkodj: a listát kettéosztja, amíg egyelemű darabok lesznek, majd a rendezett darabokat páronként összefűzi. Nagy listánál is gyors marad.',
      bonyolultsag: 'Minden esetben O(n log n). Nem helyben rendez: a másoláshoz memória kell.',
      kod: 'def osszefesul(a, b):\n    eredmeny = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            eredmeny.append(a[i]); i += 1\n        else:\n            eredmeny.append(b[j]); j += 1\n    return eredmeny + a[i:] + b[j:]\n\ndef osszefesules(lista):\n    if len(lista) <= 1:\n        return lista\n    kozep = len(lista) // 2\n    return osszefesul(osszefesules(lista[:kozep]),\n                      osszefesules(lista[kozep:]))'
    },
    {
      id: 'gyorsrendezes', csoport: 'Rendezés', nev: 'Gyorsrendezés', tipus: 'lista', futtat: function (l) { return A.gyorsrendezes(l); },
      leiras: 'A tartomány utolsó elemét támaszpontnak választja. A kisebbeket balra, a nagyobbakat jobbra teszi, így a támaszpont a helyére kerül, és a két oldalt külön rendezjük.',
      bonyolultsag: 'Átlagosan O(n log n), legrosszabb esetben O(n²). Helyben rendez.',
      kod: 'def gyorsrendezes(lista):\n    a = lista[:]\n    def quick(lo, hi):\n        if lo >= hi:\n            return\n        pivot = a[hi]\n        i = lo\n        for j in range(lo, hi):\n            if a[j] < pivot:\n                a[i], a[j] = a[j], a[i]\n                i += 1\n        a[i], a[hi] = a[hi], a[i]\n        quick(lo, i - 1)\n        quick(i + 1, hi)\n    quick(0, len(a) - 1)\n    return a'
    },
    {
      id: 'bineres', csoport: 'Keresés', nev: 'Bináris keresés', tipus: 'lista', cel: true, futtat: function (l, cel) { return A.bineresKereses(l, cel); },
      leiras: 'Rendezett listában keresi a megadott értéket. Minden lépésben a vizsgált rész közepét nézi meg, és a felét eldobja. Sokkal gyorsabb, mint az elemenkénti keresés.',
      bonyolultsag: 'O(log n) lépés. A lista előre rendezve kell, hogy legyen.',
      kod: 'def bineres_kereses(rendezett, cel):\n    lo, hi = 0, len(rendezett) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if rendezett[mid] == cel:\n            return mid\n        if rendezett[mid] < cel:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1'
    },
    {
      id: 'bfs', csoport: 'Gráf', nev: 'Szélességi bejárás (BFS)', tipus: 'graf', futtat: function (l, cel, start) { return A.bfs(start); },
      leiras: 'A kiinduló csúcsból indul, és előbb az összes közvetlen szomszédot keresi be, aztán azok szomszédait. Sor (várakozási lista) szerint halad. Legrövidebb utat talál súlyozatlan gráfban.',
      bonyolultsag: 'O(V + E): minden csúcsot és élt egyszer néz meg.',
      kod: 'from collections import deque\n\ndef bfs(graf, start):\n    sor = deque([start])\n    latott = {start}\n    sorrend = []\n    while sor:\n        u = sor.popleft()\n        sorrend.append(u)\n        for v in graf[u]:\n            if v not in latott:\n                latott.add(v)\n                sor.append(v)\n    return sorrend'
    },
    {
      id: 'dfs', csoport: 'Gráf', nev: 'Mélységi bejárás (DFS)', tipus: 'graf', futtat: function (l, cel, start) { return A.dfs(start); },
      leiras: 'A kiinduló csúcsból egy úton a lehető legmélyebbre megy, és csak akkor lép vissza, ha már nincs új szomszéd. Rekurzióval vagy veremmel működik.',
      bonyolultsag: 'O(V + E): minden csúcsot és élt egyszer néz meg.',
      kod: 'def dfs(graf, start, latott=None):\n    if latott is None:\n        latott = set()\n    latott.add(start)\n    print(start, end=" ")\n    for v in graf[start]:\n        if v not in latott:\n            dfs(graf, v, latott)\n\ngraf = {\n    "A": ["B", "C"], "B": ["A", "C", "D"],\n    "C": ["A", "B", "D", "E"], "D": ["B", "C", "E", "F"],\n    "E": ["C", "D", "F"], "F": ["D", "E"],\n}\ndfs(graf, "A")'
    },
    {
      id: 'dijkstra', csoport: 'Gráf', nev: 'Dijkstra-algoritmus', tipus: 'graf', futtat: function (l, cel, start) { return A.dijkstra(start); },
      leiras: 'Súlyozott gráfban keresi a legrövidebb utakat a kiinduló csúcsból. Minden lépésben a legkisebb ismert távolságú csúcsot rögzíti, és frissíti a szomszédai távolságát. Az élek súlya nem lehet negatív.',
      bonyolultsag: 'Ezzel az egyszerű változattal O(V²); prioritási sorral O((V + E) log V).',
      kod: 'def dijkstra(graf, start):\n    tav = {csucs: float("inf") for csucs in graf}\n    tav[start] = 0\n    kesz = set()\n    while len(kesz) < len(graf):\n        u = min((c for c in graf if c not in kesz), key=lambda c: tav[c])\n        kesz.add(u)\n        for v, suly in graf[u].items():\n            if tav[u] + suly < tav[v]:\n                tav[v] = tav[u] + suly\n    return tav'
    }
  ];

  var GRAF_POZ = {
    A: [52, 150], B: [150, 64], C: [150, 236], D: [262, 150], E: [372, 72], F: [384, 228]
  };

  var state = {
    algo: null,
    lista: [5, 2, 8, 1, 9, 3],
    cel: 5,
    start: 'A',
    steps: [],
    idx: 0,
    playing: false,
    timer: null,
    speed: 1
  };

  /* ---------- DOM ---------- */
  var algoSelect = $('vz-algo');
  var leirasEl = $('vz-leiras');
  var bonyolultsagEl = $('vz-bonyolultsag');
  var kodEl = $('vz-kod');
  var vizEl = $('vz-viz');
  var listaPanel = $('vz-lista-panel');
  var celPanel = $('vz-cel-panel');
  var startPanel = $('vz-start-panel');
  var listaEl = $('vz-lista');
  var ujElemInput = $('vz-uj-elem');
  var ujElemBtn = $('vz-elem-hozzaad');
  var randomBtn = $('vz-veletlen');
  var csokkenoBtn = $('vz-csokkeno');
  var celSelect = $('vz-cel');
  var startSelect = $('vz-start');
  var elozoBtn = $('vz-elozo');
  var jatszikBtn = $('vz-jatszik');
  var kovetkezoBtn = $('vz-kovetkezo');
  var ujraBtn = $('vz-ujra');
  var sebessegSelect = $('vz-sebesseg');
  var lepesszamEl = $('vz-lepesszam');
  var folyamatEl = $('vz-folyamat');
  var magyarazatEl = $('vz-magyarazat');
  var naploEl = $('vz-naplo');
  var statuszEl = $('vz-statusz');

  if (!algoSelect || !vizEl) { return; }

  /* ---------- Alap elemek ---------- */

  function algoById(id) {
    for (var i = 0; i < ALGOK.length; i++) {
      if (ALGOK[i].id === id) { return ALGOK[i]; }
    }
    return ALGOK[0];
  }

  function szamBeallit(value) {
    var n = parseInt(value, 10);
    if (isNaN(n)) { n = 1; }
    return Math.max(1, Math.min(99, n));
  }

  function hianyzoSzam() {
    for (var n = 1; n <= 99; n++) {
      if (state.lista.indexOf(n) === -1) { return n; }
    }
    return 99;
  }

  /* ---------- Lista szerkesztő ---------- */

  function rajzolLista() {
    if (!listaEl) { return; }
    listaEl.textContent = '';
    state.lista.forEach(function (ertek, i) {
      var chip = document.createElement('div');
      chip.className = 'vz-elem';

      var input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '99';
      input.inputMode = 'numeric';
      input.value = String(ertek);
      input.setAttribute('aria-label', (i + 1) + '. elem értéke');
      input.addEventListener('input', function () {
        var n = parseInt(input.value, 10);
        if (isNaN(n)) { return; }
        state.lista[i] = szamBeallit(n);
        listaValtozott(false);
      });
      input.addEventListener('change', function () {
        state.lista[i] = szamBeallit(input.value);
        input.value = String(state.lista[i]);
        listaValtozott(true);
      });

      var torol = document.createElement('button');
      torol.type = 'button';
      torol.className = 'vz-elem-torol';
      torol.setAttribute('aria-label', (i + 1) + '. elem törlése (' + ertek + ')');
      torol.innerHTML = '&times;';
      torol.disabled = state.lista.length <= 2;
      torol.addEventListener('click', function () {
        if (state.lista.length <= 2) { return; }
        state.lista.splice(i, 1);
        rajzolLista();
        celOpciok();
        listaValtozott(true);
      });

      chip.appendChild(input);
      chip.appendChild(torol);
      listaEl.appendChild(chip);
    });
  }

  function celOpciok() {
    if (!celSelect) { return; }
    var egyedi = [];
    state.lista.slice().sort(function (a, b) { return a - b; }).forEach(function (n) {
      if (egyedi.indexOf(n) === -1) { egyedi.push(n); }
    });
    var volt = state.cel;
    celSelect.textContent = '';
    egyedi.forEach(function (n) {
      var opt = document.createElement('option');
      opt.value = String(n);
      opt.textContent = String(n) + ' (szerepel a listában)';
      celSelect.appendChild(opt);
    });
    var hiany = hianyzoSzam();
    var opt2 = document.createElement('option');
    opt2.value = String(hiany);
    opt2.textContent = String(hiany) + ' (nincs a listában)';
    celSelect.appendChild(opt2);
    if (String(volt) === String(hiany) || egyedi.indexOf(Number(volt)) === -1) {
      celSelect.value = String(hiany);
    } else {
      celSelect.value = String(volt);
    }
    state.cel = Number(celSelect.value);
  }

  function listaValtozott(ujraepit) {
    if (ujraepit) { celOpciok(); }
    var algo = state.algo;
    if (!algo) { return; }
    if (algo.cel) {
      if (state.lista.indexOf(state.cel) === -1 && celSelect) {
        celSelect.value = String(hianyzoSzam());
        state.cel = Number(celSelect.value);
      }
    }
    szamolLepesek();
  }

  /* ---------- Lépések ---------- */

  function szamolLepesek() {
    megallit();
    var algo = state.algo;
    if (!algo) { return; }
    if (algo.tipus === 'lista') {
      state.steps = algo.cel ? algo.futtat(state.lista, state.cel) : algo.futtat(state.lista);
    } else {
      state.steps = algo.futtat(state.lista, state.cel, state.start);
    }
    state.idx = 0;
    rajzolLepes();
  }

  function megallit() {
    state.playing = false;
    if (state.timer) {
      window.clearTimeout(state.timer);
      state.timer = null;
    }
    if (jatszikBtn) {
      jatszikBtn.textContent = 'Lejátszás';
      jatszikBtn.setAttribute('aria-pressed', 'false');
      jatszikBtn.classList.remove('is-jatszik');
    }
  }

  function lepesIdo() {
    var alap = 900;
    if (state.algo && state.algo.tipus === 'graf') { alap = 1000; }
    return Math.max(80, Math.round(alap / state.speed));
  }

  function jatszik() {
    if (!state.steps.length) { return; }
    if (state.idx >= state.steps.length - 1) { state.idx = 0; }
    state.playing = true;
    if (jatszikBtn) {
      jatszikBtn.textContent = 'Szünet';
      jatszikBtn.setAttribute('aria-pressed', 'true');
      jatszikBtn.classList.add('is-jatszik');
    }
    function tick() {
      if (!state.playing) { return; }
      if (state.idx >= state.steps.length - 1) {
        megallit();
        if (statuszEl) { statuszEl.textContent = 'A végére értünk. Nyomd meg az Újraindítást az elejétől.'; }
        return;
      }
      state.idx += 1;
      rajzolLepes(false);
      state.timer = window.setTimeout(tick, lepesIdo());
    }
    state.timer = window.setTimeout(tick, lepesIdo());
  }

  function lep(delta) {
    if (!state.steps.length) { return; }
    megallit();
    var next = Math.max(0, Math.min(state.steps.length - 1, state.idx + delta));
    if (next === state.idx) { return; }
    state.idx = next;
    rajzolLepes(true);
  }

  /* ---------- Rajzolás: oszlopok ---------- */

  function oszlopok(step) {
    var a = step.a || [];
    var max = Math.max.apply(null, a.concat([1]));
    var ok = step.ok || [];
    var cmp = step.cmp || [];
    var swap = step.swap || [];
    var range = step.range || null;
    var wrap = document.createElement('div');
    wrap.className = 'vz-bars';
    a.forEach(function (ertek, i) {
      var bar = document.createElement('div');
      bar.className = 'vz-bar';
      if (i < 12) { bar.classList.add('is-feliratos'); }
      var cls = '';
      if (range && i >= range[0] && i <= range[1]) { cls += ' is-range'; }
      if (ok.indexOf(i) !== -1) { cls += ' is-ok'; }
      if (cmp.indexOf(i) !== -1) { cls += ' is-cmp'; }
      if (swap.indexOf(i) !== -1) { cls += ' is-swap'; }
      if (step.put === i) { cls += ' is-put'; }
      if (step.pivot === i) { cls += ' is-pivot'; }
      if (step.found === i) { cls += ' is-found'; }
      if (step.found === i) { cls += ' is-ok'; }
      bar.className += cls;

      var ertekEl = document.createElement('span');
      ertekEl.className = 'vz-bar-ertek';
      ertekEl.textContent = String(ertek);

      var torzs = document.createElement('div');
      torzs.className = 'vz-bar-torzs';
      torzs.style.height = Math.round(12 + (ertek / max) * 80) + '%';
      torzs.setAttribute('aria-hidden', 'true');

      bar.appendChild(ertekEl);
      bar.appendChild(torzs);
      bar.setAttribute('aria-label', (i + 1) + '. elem: ' + ertek);
      wrap.appendChild(bar);
    });
    vizEl.textContent = '';
    vizEl.appendChild(wrap);
  }

  /* ---------- Rajzolás: gráf ---------- */

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function graf(step) {
    var G = A.GRAF;
    var visited = step.visited || [];
    var frontier = step.frontier || [];
    var edge = step.edge || null;
    var aktu = step.current || null;
    var svg = svgEl('svg', { viewBox: '0 0 480 290', class: 'vz-graf', role: 'img', 'aria-label': 'Gráf a bejárás állapotával' });

    G.edges.forEach(function (e) {
      var p1 = GRAF_POZ[e[0]];
      var p2 = GRAF_POZ[e[1]];
      var aktiv = edge && ((edge[0] === e[0] && edge[1] === e[1]) || (edge[0] === e[1] && edge[1] === e[0]));
      var line = svgEl('line', {
        x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1],
        class: 'vz-el' + (aktiv ? ' is-aktiv' : '')
      });
      svg.appendChild(line);
      if (state.algo && state.algo.id === 'dijkstra') {
        var mx = (p1[0] + p2[0]) / 2;
        var my = (p1[1] + p2[1]) / 2;
        var w = svgEl('text', { x: mx, y: my - 4, class: 'vz-suly', 'text-anchor': 'middle' });
        w.textContent = String(e[2]);
        svg.appendChild(w);
      }
    });

    G.nodes.forEach(function (n) {
      var p = GRAF_POZ[n];
      var osztaly = 'vz-csucs';
      if (visited.indexOf(n) !== -1) { osztaly += ' is-latott'; }
      if (frontier.indexOf(n) !== -1) { osztaly += ' is-sorban'; }
      if (n === aktu) { osztaly += ' is-aktiv'; }
      var g = svgEl('g', { class: osztaly });
      g.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: 22 }));
      var t = svgEl('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle', class: 'vz-csucs-betű' });
      t.textContent = n;
      g.appendChild(t);
      if (state.algo && state.algo.id === 'dijkstra' && step.dist) {
        var d = step.dist[n];
        var dt = svgEl('text', { x: p[0], y: p[1] + 40, 'text-anchor': 'middle', class: 'vz-tavolsag' });
        dt.textContent = d === Infinity ? '∞' : String(d);
        g.appendChild(dt);
      }
      svg.appendChild(g);
    });

    vizEl.textContent = '';
    vizEl.appendChild(svg);
  }

  /* ---------- Rajzolás: lépés, magyarázat, napló ---------- */

  function rajzolLepes(gorget) {
    var total = state.steps.length;
    if (!total) { return; }
    var step = state.steps[state.idx] || state.steps[0];
    if (!step) { return; }

    if (state.algo.tipus === 'graf') { graf(step); } else { oszlopok(step); }

    if (magyarazatEl) { magyarazatEl.textContent = step.text || ''; }
    if (lepesszamEl) { lepesszamEl.textContent = (state.idx + 1) + ' / ' + total + ' lépés'; }
    if (folyamatEl) { folyamatEl.style.width = Math.round((state.idx + 1) / total * 100) + '%'; }
    if (elozoBtn) { elozoBtn.disabled = state.idx === 0; }
    if (kovetkezoBtn) { kovetkezoBtn.disabled = state.idx >= total - 1; }

    if (naploEl) {
      naploEl.textContent = '';
      var startIdx = Math.max(0, state.idx - 40);
      for (var i = startIdx; i <= state.idx; i++) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vz-naplo-lepes' + (i === state.idx ? ' is-aktualis' : '');
        if (i === state.idx) { btn.setAttribute('aria-current', 'step'); }
        btn.textContent = (i + 1) + '. ' + state.steps[i].text;
        btn.addEventListener('click', (function (target) {
          return function () {
            megallit();
            state.idx = target;
            rajzolLepes(true);
          };
        }(i)));
        li.appendChild(btn);
        naploEl.appendChild(li);
      }
      if (gorget && naploEl.lastElementChild) {
        try { naploEl.lastElementChild.scrollIntoView({ block: 'nearest' }); } catch (e) { /* marad a hely */ }
      }
    }
  }

  /* ---------- Algoritmus váltása ---------- */

  function valasztAlgo(id) {
    var algo = algoById(id);
    state.algo = algo;
    megallit();
    if (leirasEl) { leirasEl.textContent = algo.leiras; }
    if (bonyolultsagEl) { bonyolultsagEl.textContent = algo.bonyolultsag; }
    if (kodEl) { kodEl.textContent = algo.kod; }
    if (listaPanel) { listaPanel.hidden = algo.tipus !== 'lista'; }
    if (celPanel) { celPanel.hidden = !algo.cel; }
    if (startPanel) { startPanel.hidden = algo.tipus !== 'graf'; }
    if (statuszEl) { statuszEl.textContent = ''; }
    if (algo.cel) { celOpciok(); }
    szamolLepesek();
  }

  /* ---------- Események ---------- */

  ALGOK.forEach(function (algo, i) {
    var group = algoSelect.querySelector('optgroup[data-csoport="' + algo.csoport + '"]');
    if (!group) {
      group = document.createElement('optgroup');
      group.setAttribute('data-csoport', algo.csoport);
      group.label = algo.csoport;
      algoSelect.appendChild(group);
    }
    var opt = document.createElement('option');
    opt.value = algo.id;
    opt.textContent = algo.nev;
    group.appendChild(opt);
    if (i === 0) { algoSelect.value = algo.id; }
  });

  algoSelect.addEventListener('change', function () { valasztAlgo(algoSelect.value); });

  if (ujElemBtn && ujElemInput) {
    ujElemBtn.addEventListener('click', function () {
      if (state.lista.length >= 16) {
        if (statuszEl) { statuszEl.textContent = 'Legfeljebb 16 elem lehet a listában.'; }
        return;
      }
      var n = szamBeallit(ujElemInput.value);
      state.lista.push(n);
      ujElemInput.value = String(Math.min(99, n + 1));
      rajzolLista();
      celOpciok();
      listaValtozott(true);
      if (statuszEl) { statuszEl.textContent = 'Új elem: ' + n + '. A lista most ' + state.lista.length + ' elemű.'; }
    });
    ujElemInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        ujElemBtn.click();
      }
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener('click', function () {
      var n = 6 + Math.floor(Math.random() * 3);
      state.lista = [];
      for (var i = 0; i < n; i++) {
        state.lista.push(1 + Math.floor(Math.random() * 20));
      }
      rajzolLista();
      celOpciok();
      listaValtozott(true);
      if (statuszEl) { statuszEl.textContent = 'Új véletlen lista: ' + n + ' elem.'; }
    });
  }

  if (csokkenoBtn) {
    csokkenoBtn.addEventListener('click', function () {
      state.lista = [9, 7, 6, 4, 3, 1];
      rajzolLista();
      celOpciok();
      listaValtozott(true);
      if (statuszEl) { statuszEl.textContent = 'Csökkenő lista betöltve.'; }
    });
  }

  if (celSelect) {
    celSelect.addEventListener('change', function () {
      state.cel = Number(celSelect.value);
      szamolLepesek();
    });
  }

  if (startSelect) {
    startSelect.addEventListener('change', function () {
      state.start = startSelect.value;
      szamolLepesek();
    });
  }

  if (elozoBtn) { elozoBtn.addEventListener('click', function () { lep(-1); }); }
  if (kovetkezoBtn) { kovetkezoBtn.addEventListener('click', function () { lep(1); }); }
  if (ujraBtn) {
    ujraBtn.addEventListener('click', function () {
      megallit();
      state.idx = 0;
      rajzolLepes(true);
      if (statuszEl) { statuszEl.textContent = ''; }
    });
  }
  if (jatszikBtn) {
    jatszikBtn.addEventListener('click', function () {
      if (state.playing) { megallit(); } else { jatszik(); }
    });
  }
  if (sebessegSelect) {
    sebessegSelect.addEventListener('change', function () {
      state.speed = Number(sebessegSelect.value) || 1;
      if (state.playing) {
        window.clearTimeout(state.timer);
        state.playing = false;
        megallit();
        jatszik();
      }
    });
  }

  /* A lejátszás a lap elhagyásakor álljon le. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { megallit(); }
  });

  if (lassit()) {
    document.documentElement.classList.add('vz-csendes');
  }

  /* ---------- Indulás ---------- */
  celOpciok();
  state.start = startSelect ? startSelect.value : 'A';
  rajzolLista();
  valasztAlgo(algoSelect.value);
})();

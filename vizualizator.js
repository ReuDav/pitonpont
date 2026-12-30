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
    },
    {
      id: 'topologia', csoport: 'Gráf', nev: 'Topológiai rendezés', tipus: 'graf', nincsStart: true, futtat: function () { return A.topologia(); },
      leiras: 'Irányított, kör nélküli gráf csúcsait rendezi sorba úgy, hogy minden nyíl kiindulója előbb álljon, mint a végpontja. Mindig azt a csúcsot vesszük ki, amelybe már nem mutat nyíl. Előfeltételek sorrendjének tervezésére való.',
      bonyolultsag: 'O(V + E): minden csúcsot és élt egyszer néz meg.',
      kod: 'def topologia(graf):\n    be = {csucs: 0 for csucs in graf}\n    for u in graf:\n        for v in graf[u]:\n            be[v] += 1\n    sor = [c for c in graf if be[c] == 0]\n    sorrend = []\n    while sor:\n        u = sor.pop(0)\n        sorrend.append(u)\n        for v in graf[u]:\n            be[v] -= 1\n            if be[v] == 0:\n                sor.append(v)\n    return sorrend\n\ngraf = {\n    "A": ["B", "C"], "B": ["D"], "C": ["D", "E"],\n    "D": ["F"], "E": ["F"], "F": [],\n}\nprint(topologia(graf))'
    },
    {
      id: 'prim', csoport: 'Gráf', nev: 'Prim-algoritmus (feszítőfa)', tipus: 'graf', suly: true, futtat: function (l, cel, start) { return A.prim(start); },
      leiras: 'Súlyozott gráfban minimális feszítőfát épít: az összes csúcsot a lehető legkisebb összsúllyal köti össze, kör nélkül. Mindig a fához legközelebb álló, legkönnyebb élt választja.',
      bonyolultsag: 'Ezzel az egyszerű változattal O(V²); prioritási sorral O((V + E) log V).',
      kod: 'def prim(graf, start):\n    fa = {start}\n    elek = []\n    while len(fa) < len(graf):\n        legjobb = None\n        for u in fa:\n            for v, suly in graf[u].items():\n                if v not in fa and (legjobb is None or suly < legjobb[2]):\n                    legjobb = (u, v, suly)\n        u, v, suly = legjobb\n        fa.add(v)\n        elek.append((u, v, suly))\n    return elek'
    },
    {
      id: 'kruskal', csoport: 'Gráf', nev: 'Kruskal-algoritmus (feszítőfa)', tipus: 'graf', suly: true, nincsStart: true, futtat: function () { return A.kruskal(); },
      leiras: 'Súlyozott gráfban minimális feszítőfát épít. Az éleket súly szerint növekvő sorrendben nézi, és egy élt akkor tesz be, ha nem zár be kört. Ha kör keletkezne, az élt kihagyja.',
      bonyolultsag: 'Rendezés után O(E log E); a halmazok kezelésével majdnem lineáris.',
      kod: 'def kruskal(csucsok, elek):\n    szulo = {c: c for c in csucsok}\n    def gyoker(c):\n        while szulo[c] != c:\n            c = szulo[c]\n        return c\n    fa = []\n    for u, v, suly in sorted(elek, key=lambda e: e[2]):\n        a, b = gyoker(u), gyoker(v)\n        if a != b:\n            szulo[a] = b\n            fa.append((u, v, suly))\n    return fa'
    },
    {
      id: 'kiralynok', csoport: 'Visszalépés', nev: 'Visszalépéses keresés (4 királynő)', tipus: 'tabla', nincsStart: true, futtat: function () { return A.kiralynok(4); },
      leiras: 'A 4×4-es táblára 4 királynőt teszünk úgy, hogy egyik se üsse a másikat: se sorban, se oszlopban, se átlósan. Sorról sorra próbálkozunk, és ha egy út zsákutcába vezet, visszalépünk, majd a következő oszlopot próbáljuk.',
      bonyolultsag: 'Legrosszabb eset: sok próbálkozás. A visszalépés idejében eldobja a zsákutcákat.',
      kod: 'def megoldasok(n):\n    tabla = [-1] * n\n    eredmeny = []\n    def jo(sor, oszlop):\n        for q in range(sor):\n            if tabla[q] == oszlop or abs(tabla[q] - oszlop) == sor - q:\n                return False\n        return True\n    def helyez(sor):\n        if sor == n:\n            eredmeny.append(tabla[:])\n            return\n        for oszlop in range(n):\n            if jo(sor, oszlop):\n                tabla[sor] = oszlop\n                helyez(sor + 1)\n                tabla[sor] = -1\n    helyez(0)\n    return eredmeny\n\nprint(megoldasok(4))'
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

  function azonosEl(a, b, x, y) { return (a === x && b === y) || (a === y && b === x); }

  function graf(step) {
    var G = A.GRAF;
    var edges = step.edges || G.edges;
    var iranyitott = !!step.iranyitott;
    var visited = step.visited || [];
    var frontier = step.frontier || [];
    var edge = step.edge || null;
    var faElek = step.elek || [];
    var kihagyott = step.elutasit || [];
    var aktu = step.current || null;
    var R = 22;
    var svg = svgEl('svg', { viewBox: '0 0 480 290', class: 'vz-graf', role: 'img', 'aria-label': 'Gráf az algoritmus állapotával' });

    edges.forEach(function (e) {
      var p1 = GRAF_POZ[e[0]];
      var p2 = GRAF_POZ[e[1]];
      var x1 = p1[0];
      var y1 = p1[1];
      var x2 = p2[0];
      var y2 = p2[1];
      var ux = 0;
      var uy = 0;
      if (iranyitott) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        var hossz = Math.sqrt(dx * dx + dy * dy) || 1;
        ux = dx / hossz;
        uy = dy / hossz;
        x1 = x1 + ux * R;
        y1 = y1 + uy * R;
        x2 = x2 - ux * (R + 4);
        y2 = y2 - uy * (R + 4);
      }
      var aktiv = edge && azonosEl(edge[0], edge[1], e[0], e[1]);
      var fae = !iranyitott && faElek.some(function (f) { return azonosEl(f[0], f[1], e[0], e[1]); });
      var kihagy = !iranyitott && kihagyott.some(function (f) { return azonosEl(f[0], f[1], e[0], e[1]); });
      var line = svgEl('line', {
        x1: x1, y1: y1, x2: x2, y2: y2,
        class: 'vz-el' + (aktiv ? ' is-aktiv' : '') + (fae ? ' is-fa' : '') + (kihagy ? ' is-elutasit' : '')
      });
      svg.appendChild(line);
      if (iranyitott) {
        var bx = x2 - ux * 9;
        var by = y2 - uy * 9;
        var px = -uy * 4.5;
        var py = ux * 4.5;
        var nyil = svgEl('polygon', {
          points: x2 + ',' + y2 + ' ' + (bx + px) + ',' + (by + py) + ' ' + (bx - px) + ',' + (by - py),
          class: 'vz-nyil-fej' + (aktiv ? ' is-aktiv' : '')
        });
        svg.appendChild(nyil);
      }
      if (state.algo && state.algo.suly && e[2] !== undefined) {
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
      g.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: R }));
      var t = svgEl('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle', class: 'vz-csucs-betű' });
      t.textContent = n;
      g.appendChild(t);
      if (state.algo && state.algo.id === 'dijkstra' && step.dist) {
        var d = step.dist[n];
        var dt = svgEl('text', { x: p[0], y: p[1] + 40, 'text-anchor': 'middle', class: 'vz-tavolsag' });
        dt.textContent = d === Infinity ? '∞' : String(d);
        g.appendChild(dt);
      }
      if (state.algo && state.algo.id === 'topologia' && step.fok) {
        var ft = svgEl('text', { x: p[0], y: p[1] + 40, 'text-anchor': 'middle', class: 'vz-tavolsag' });
        ft.textContent = 'be: ' + step.fok[n];
        g.appendChild(ft);
      }
      svg.appendChild(g);
    });

    vizEl.textContent = '';
    vizEl.appendChild(svg);
  }

  /* ---------- Rajzolás: tábla (visszalépéses keresés) ---------- */

  function tabla(step) {
    var n = step.tabla || 4;
    var k = step.kiralynok || [];
    var akt = step.aktualis || null;
    var tamadok = step.tamadok || [];
    function tartalmaz(lista, r, c) {
      return lista.some(function (x) { return x[0] === r && x[1] === c; });
    }
    var wrap = document.createElement('div');
    wrap.className = 'vz-tabla-wrap';
    var racs = document.createElement('div');
    racs.className = 'vz-tabla';
    racs.style.setProperty('--n', String(n));
    racs.setAttribute('role', 'img');
    racs.setAttribute('aria-label', step.text || 'Királynők a táblán');
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var cella = document.createElement('div');
        var cls = 'vz-cella' + ((r + c) % 2 ? ' is-sotet' : '');
        var kiralyno = k[r] === c;
        var proba = akt && akt[0] === r && akt[1] === c;
        if (kiralyno) { cls += ' is-kiralyno'; }
        if (proba && step.utkozes) { cls += ' is-utkozes'; }
        if (proba && !step.utkozes && !kiralyno) { cls += ' is-proba'; }
        if (tartalmaz(tamadok, r, c)) { cls += ' is-tamado'; }
        cella.className = cls;
        cella.setAttribute('aria-hidden', 'true');
        if (kiralyno) { cella.textContent = '♛'; }
        racs.appendChild(cella);
      }
    }
    wrap.appendChild(racs);
    vizEl.textContent = '';
    vizEl.appendChild(wrap);
  }

  /* ---------- Rajzolás: lépés, magyarázat, napló ---------- */

  function rajzolLepes(gorget) {
    var total = state.steps.length;
    if (!total) { return; }
    var step = state.steps[state.idx] || state.steps[0];
    if (!step) { return; }

    if (state.algo.tipus === 'graf') { graf(step); } else if (step.tabla) { tabla(step); } else { oszlopok(step); }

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
    if (startPanel) { startPanel.hidden = algo.tipus !== 'graf' || !!algo.nincsStart; }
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

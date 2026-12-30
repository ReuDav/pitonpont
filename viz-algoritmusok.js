/* PitonPont – vizualizátor: az algoritmusok lépésenkénti nyoma.
   Minden függvény egy lépéslistát ad vissza. Egy lépés:
     { a: a lista pillanatképe, cmp: [i, j], swap: [i, j], put: i, ok: [i],
       range: [lo, hi], found: i, text: 'magyar magyarázat' }
   Grafhoz: { visited, current, edge, frontier, dist, text }.
   A függvények nem módosítják a bemenetet. Node-ban is betölthető (teszthez). */
(function () {
  'use strict';

  var GRAF = {
    nodes: ['A', 'B', 'C', 'D', 'E', 'F'],
    /* Minden él egyszer szerepel: [egyik, másik, súly] */
    edges: [
      ['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 5],
      ['C', 'D', 8], ['C', 'E', 10], ['D', 'E', 2], ['D', 'F', 6], ['E', 'F', 3]
    ]
  };

  /* Irányított, kör nélküli gráf a topológiai rendezéshez. Minden él [honnan, hova]. */
  var GRAF_IRANY = {
    nodes: GRAF.nodes,
    edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']]
  };

  function fmt(a) { return '[' + a.join(', ') + ']'; }
  function fmtTav(d) { return d === Infinity ? '∞' : String(d); }
  function masolat(lista) { return lista.slice(); }

  function szomszedok() {
    var map = {};
    GRAF.nodes.forEach(function (n) { map[n] = []; });
    GRAF.edges.forEach(function (e) {
      map[e[0]].push({ csucs: e[1], suly: e[2] });
      map[e[1]].push({ csucs: e[0], suly: e[2] });
    });
    return map;
  }

  function mind(lista) { return lista.map(function (_, i) { return i; }); }

  /* ---------- Rendezés: buborék ---------- */
  function buborek(lista) {
    var a = masolat(lista);
    var n = a.length;
    var steps = [];
    var ok = [];
    steps.push({ a: masolat(a), ok: [], text: 'Kezdés: a lista ' + fmt(a) + '. A buborékrendezés szomszédos elemeket hasonlít össze, és minden körben a legnagyobb elem a végére „buborékol”.' });
    for (var i = 0; i < n - 1; i++) {
      var csere = false;
      for (var j = 0; j < n - 1 - i; j++) {
        var nagyobb = a[j] > a[j + 1];
        steps.push({
          a: masolat(a), cmp: [j, j + 1], ok: ok.slice(),
          text: 'Hasonlítsd össze a(z) ' + (j + 1) + '. és ' + (j + 2) + '. elemet: ' + a[j] + ' és ' + a[j + 1] + '. ' +
            (nagyobb ? 'Az első nagyobb, ezért cserélünk.' : 'Ez a sorrend jó, nincs csere.')
        });
        if (nagyobb) {
          var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
          csere = true;
          steps.push({
            a: masolat(a), swap: [j, j + 1], ok: ok.slice(),
            text: 'Csere: ' + a[j + 1] + ' és ' + a[j] + ' helyet cserél. A lista most ' + fmt(a) + '.'
          });
        }
      }
      ok.unshift(n - 1 - i);
      steps.push({
        a: masolat(a), ok: ok.slice(),
        text: 'A kör vége: a(z) ' + (n - i) + '. helyen álló ' + a[n - 1 - i] + ' mostantól a helyén van.' + (csere ? '' : ' Ebben a körben nem volt csere.')
      });
      if (!csere) {
        var marad = [];
        for (var k = 0; k < n - 1 - i; k++) { marad.push(k); }
        steps.push({ a: masolat(a), ok: mind(a), text: 'Mivel egy körben nem volt csere, a maradék is rendezett. Kész: ' + fmt(a) + '.' });
        return steps;
      }
    }
    steps.push({ a: masolat(a), ok: mind(a), text: 'Kész! A lista rendezve: ' + fmt(a) + '.' });
    return steps;
  }

  /* ---------- Rendezés: beszúrás ---------- */
  function beszuras(lista) {
    var a = masolat(lista);
    var n = a.length;
    var steps = [];
    steps.push({ a: masolat(a), ok: [0], text: 'Kezdés: a lista ' + fmt(a) + '. Az első elem egymagában rendezett. A többi elemet sorban beillesztjük a már rendezett elejébe.' });
    for (var i = 1; i < n; i++) {
      var j = i;
      steps.push({
        a: masolat(a), cmp: [i - 1, i], ok: [],
        text: 'Vedd a(z) ' + (i + 1) + '. elemet: ' + a[i] + '. Hasonlítsd össze az előtte lévővel (' + a[i - 1] + ').'
      });
      while (j > 0 && a[j - 1] > a[j]) {
        var t = a[j - 1]; a[j - 1] = a[j]; a[j] = t;
        steps.push({
          a: masolat(a), swap: [j - 1, j],
          text: 'A(z) ' + a[j - 1] + ' kisebb, mint a(z) ' + a[j] + ', ezért helyet cserélnek. A lista most ' + fmt(a) + '.'
        });
        j--;
      }
      var rendezett = [];
      for (var k = 0; k <= i; k++) { rendezett.push(k); }
      steps.push({ a: masolat(a), ok: rendezett, text: 'Az első ' + (i + 1) + ' elem most rendezett: ' + fmt(a.slice(0, i + 1)) + '.' });
    }
    steps.push({ a: masolat(a), ok: mind(a), text: 'Kész! A lista rendezve: ' + fmt(a) + '.' });
    return steps;
  }

  /* ---------- Rendezés: kiválasztás ---------- */
  function kivalasztas(lista) {
    var a = masolat(lista);
    var n = a.length;
    var steps = [];
    var ok = [];
    steps.push({ a: masolat(a), ok: [], text: 'Kezdés: a lista ' + fmt(a) + '. A kiválasztásos rendezés minden helyre megkeresi a hátralévő rész legkisebb elemét.' });
    for (var i = 0; i < n - 1; i++) {
      var min = i;
      for (var j = i + 1; j < n; j++) {
        var kisebb = a[j] < a[min];
        steps.push({
          a: masolat(a), cmp: [min, j], ok: ok.slice(),
          text: 'Hasonlítsd össze a mostani legkisebbet (' + a[min] + ') a következővel (' + a[j] + '). ' +
            (kisebb ? 'Ez kisebb, ezért ez lesz az új legkisebb.' : 'Nem kisebb, marad a mostani.')
        });
        if (kisebb) { min = j; }
      }
      if (min !== i) {
        var t = a[i]; a[i] = a[min]; a[min] = t;
        steps.push({ a: masolat(a), swap: [i, min], ok: ok.slice(), text: 'A legkisebb (' + a[i] + ') a(z) ' + (i + 1) + '. helyre kerül. A lista most ' + fmt(a) + '.' });
      }
      ok.push(i);
      steps.push({ a: masolat(a), ok: ok.slice(), text: 'A(z) ' + (i + 1) + '. elem (' + a[i] + ') a helyén van.' });
    }
    steps.push({ a: masolat(a), ok: mind(a), text: 'Kész! A lista rendezve: ' + fmt(a) + '.' });
    return steps;
  }

  /* ---------- Rendezés: összefésülés ---------- */
  function osszefesules(lista) {
    var a = masolat(lista);
    var steps = [];
    steps.push({ a: masolat(a), text: 'Kezdés: a lista ' + fmt(a) + '. Az összefésüléses rendezés kettéosztja a listát, amíg egyelemű darabok lesznek, majd a rendezett darabokat páronként összefűzi.' });
    function merge(lo, mid, hi) {
      var bal = a.slice(lo, mid + 1);
      var jobb = a.slice(mid + 1, hi + 1);
      var i = 0;
      var j = 0;
      var k = lo;
      steps.push({ a: masolat(a), range: [lo, hi], text: 'Fésüljük össze a két rendezett részt: ' + fmt(bal) + ' és ' + fmt(jobb) + '.' });
      while (i < bal.length && j < jobb.length) {
        steps.push({
          a: masolat(a), range: [lo, hi], act: k,
          text: 'Hasonlítsd össze a két rész következő elemét: ' + bal[i] + ' és ' + jobb[j] + '. A kisebbet tesszük a(z) ' + (k + 1) + '. helyre.'
        });
        if (bal[i] <= jobb[j]) { a[k++] = bal[i++]; } else { a[k++] = jobb[j++]; }
        steps.push({ a: masolat(a), range: [lo, hi], put: k - 1, text: 'Bekerült: ' + a[k - 1] + '. Az összefésült rész eddig: ' + fmt(a.slice(lo, k)) + '.' });
      }
      while (i < bal.length) {
        a[k++] = bal[i++];
        steps.push({ a: masolat(a), range: [lo, hi], put: k - 1, text: 'A bal rész maradéka jön: ' + a[k - 1] + '.' });
      }
      while (j < jobb.length) {
        a[k++] = jobb[j++];
        steps.push({ a: masolat(a), range: [lo, hi], put: k - 1, text: 'A jobb rész maradéka jön: ' + a[k - 1] + '.' });
      }
      steps.push({ a: masolat(a), range: [lo, hi], text: 'A két rész összefésülve: ' + fmt(a.slice(lo, hi + 1)) + '.' });
    }
    function sort(lo, hi) {
      if (lo >= hi) { return; }
      var mid = Math.floor((lo + hi) / 2);
      steps.push({ a: masolat(a), range: [lo, hi], text: 'Oszd ketté a(z) ' + (lo + 1) + '–' + (hi + 1) + '. elemet: ' + fmt(a.slice(lo, hi + 1)) + ' → bal: ' + fmt(a.slice(lo, mid + 1)) + ', jobb: ' + fmt(a.slice(mid + 1, hi + 1)) + '.' });
      sort(lo, mid);
      sort(mid + 1, hi);
      merge(lo, mid, hi);
    }
    sort(0, a.length - 1);
    steps.push({ a: masolat(a), ok: mind(a), text: 'Kész! A lista rendezve: ' + fmt(a) + '.' });
    return steps;
  }

  /* ---------- Rendezés: gyorsrendezés ---------- */
  function gyorsrendezes(lista) {
    var a = masolat(lista);
    var steps = [];
    var ok = [];
    steps.push({ a: masolat(a), ok: [], text: 'Kezdés: a lista ' + fmt(a) + '. A gyorsrendezés minden tartomány utolsó elemét választja támaszpontnak, a kisebbeket balra, a nagyobbakat jobbra teszi, majd a két oldalt külön rendezi.' });
    function quick(lo, hi) {
      if (lo > hi) { return; }
      if (lo === hi) {
        if (ok.indexOf(lo) === -1) { ok.push(lo); }
        steps.push({ a: masolat(a), ok: ok.slice(), text: 'A(z) ' + (lo + 1) + '. elem (' + a[lo] + ') egymagában álló tartomány, a helyén van.' });
        return;
      }
      var pivot = a[hi];
      var i = lo;
      steps.push({ a: masolat(a), range: [lo, hi], pivot: hi, ok: ok.slice(), text: 'Tartomány: ' + fmt(a.slice(lo, hi + 1)) + '. Támaszpont: ' + pivot + ' (a tartomány utolsó eleme).' });
      for (var j = lo; j < hi; j++) {
        var kisebb = a[j] < pivot;
        steps.push({
          a: masolat(a), range: [lo, hi], pivot: hi, cmp: [j], ok: ok.slice(),
          text: 'Hasonlítsd össze a(z) ' + (j + 1) + '. elemet (' + a[j] + ') a támaszponttal (' + pivot + '). ' +
            (kisebb ? 'Kisebb, ezért a bal oldali részbe kerül.' : 'Nem kisebb, marad a jobb oldalon.')
        });
        if (kisebb) {
          if (i !== j) {
            var t = a[i]; a[i] = a[j]; a[j] = t;
            steps.push({ a: masolat(a), range: [lo, hi], pivot: hi, swap: [i, j], ok: ok.slice(), text: 'Csere: ' + a[j] + ' és ' + a[i] + ' helyet cserél. A lista most ' + fmt(a) + '.' });
          }
          i++;
        }
      }
      var tp = a[i]; a[i] = a[hi]; a[hi] = tp;
      steps.push({ a: masolat(a), range: [lo, hi], swap: [i, hi], ok: ok.slice(), text: 'A támaszpont (' + pivot + ') a(z) ' + (i + 1) + '. helyre kerül.' });
      if (ok.indexOf(i) === -1) { ok.push(i); }
      steps.push({ a: masolat(a), ok: ok.slice(), text: 'A(z) ' + (i + 1) + '. elem (' + pivot + ') most a végleges helyén van. Balra tőle a kisebbek, jobbra a nagyobbak.' });
      quick(lo, i - 1);
      quick(i + 1, hi);
    }
    quick(0, a.length - 1);
    steps.push({ a: masolat(a), ok: mind(a), text: 'Kész! A lista rendezve: ' + fmt(a) + '.' });
    return steps;
  }

  /* ---------- Keresés: bináris keresés ---------- */
  function bineresKereses(lista, cel) {
    cel = Number(cel);
    var a = lista.slice().sort(function (x, y) { return x - y; });
    var steps = [];
    steps.push({ a: masolat(a), text: 'Előbb rendezzük a listát: ' + fmt(a) + '. A bináris keresés csak rendezett listán működik. Keresett érték: ' + cel + '.' });
    var lo = 0;
    var hi = a.length - 1;
    var found = -1;
    while (lo <= hi) {
      var mid = Math.floor((lo + hi) / 2);
      steps.push({ a: masolat(a), range: [lo, hi], cmp: [mid], text: 'A vizsgált rész a(z) ' + (lo + 1) + '–' + (hi + 1) + '. elem. Középső elem: a(z) ' + (mid + 1) + '. (' + a[mid] + ').' });
      if (a[mid] === cel) {
        found = mid;
        steps.push({ a: masolat(a), range: [lo, hi], found: mid, ok: [mid], text: 'Megvan! A(z) ' + (mid + 1) + '. elem (' + cel + ') egyezik a keresett értékkel.' });
        break;
      }
      if (a[mid] < cel) {
        steps.push({ a: masolat(a), range: [mid + 1, hi], cmp: [mid], text: a[mid] + ' kisebb, mint ' + cel + '. A bal felet eldobjuk, csak a jobb oldalon (' + (mid + 2) + '–' + (hi + 1) + '. elem) keresünk tovább.' });
        lo = mid + 1;
      } else {
        steps.push({ a: masolat(a), range: [lo, mid - 1], cmp: [mid], text: a[mid] + ' nagyobb, mint ' + cel + '. A jobb felet eldobjuk, csak a bal oldalon (' + (lo + 1) + '–' + mid + '. elem) keresünk tovább.' });
        hi = mid - 1;
      }
    }
    if (found === -1) {
      steps.push({ a: masolat(a), text: 'Nincs a listában ' + cel + '. A vizsgált rész elfogyott, a keresés véget ért.' });
    }
    return steps;
  }

  /* ---------- Gráf: szélességi bejárás (BFS) ---------- */
  function bfs(start) {
    var sz = szomszedok();
    start = sz[start] ? start : GRAF.nodes[0];
    var steps = [];
    var visited = [start];
    var queue = [start];
    var szulo = {};
    szulo[start] = null;
    steps.push({ visited: visited.slice(), frontier: queue.slice(), current: start, text: 'Kezdés: a(z) ' + start + ' csúcsból indulunk. A szélességi bejárás előbb a közvetlen szomszédokat nézi, aztán azok szomszédait.' });
    while (queue.length) {
      var u = queue.shift();
      steps.push({ visited: visited.slice(), frontier: queue.slice(), current: u, edge: szulo[u] ? [szulo[u], u] : null, text: 'Sor eleje: ' + u + '. Most az ő szomszédait vizsgáljuk meg.' });
      for (var i = 0; i < sz[u].length; i++) {
        var v = sz[u][i].csucs;
        if (visited.indexOf(v) === -1) {
          visited.push(v);
          szulo[v] = u;
          queue.push(v);
          steps.push({ visited: visited.slice(), frontier: queue.slice(), current: u, edge: [u, v], text: u + ' → ' + v + ': még nem jártunk itt, ezért bekerül a sor végére.' });
        } else {
          steps.push({ visited: visited.slice(), frontier: queue.slice(), current: u, edge: [u, v], text: u + ' → ' + v + ': már jártunk itt, kihagyjuk.' });
        }
      }
    }
    steps.push({ visited: visited.slice(), frontier: [], text: 'Kész! A bejárás sorrendje: ' + visited.join(' → ') + '.' });
    return steps;
  }

  /* ---------- Gráf: mélységi bejárás (DFS) ---------- */
  function dfs(start) {
    var sz = szomszedok();
    start = sz[start] ? start : GRAF.nodes[0];
    var steps = [];
    var visited = [];
    steps.push({ visited: [], frontier: [], text: 'Kezdés: a(z) ' + start + ' csúcsból indulunk. A mélységi bejárás ameddig csak tud, egy úton megy tovább, és csak akkor lép vissza, ha már nincs új szomszéd.' });
    function visit(u, from) {
      visited.push(u);
      steps.push({ visited: visited.slice(), current: u, edge: from ? [from, u] : null, text: 'Megérkeztünk a(z) ' + u + ' csúcsba. A látott csúcsok: ' + visited.join(', ') + '.' });
      for (var i = 0; i < sz[u].length; i++) {
        var v = sz[u][i].csucs;
        if (visited.indexOf(v) === -1) {
          visit(v, u);
        } else {
          steps.push({ visited: visited.slice(), current: u, edge: [u, v], text: u + ' → ' + v + ': már látott csúcs, erre nem megyünk tovább.' });
        }
      }
    }
    visit(start, null);
    steps.push({ visited: visited.slice(), text: 'Kész! A bejárás sorrendje: ' + visited.join(' → ') + '.' });
    return steps;
  }

  /* ---------- Gráf: Dijkstra legrövidebb utak ---------- */
  function dijkstra(start) {
    var sz = szomszedok();
    start = sz[start] ? start : GRAF.nodes[0];
    var steps = [];
    var dist = {};
    var elozo = {};
    var visited = [];
    GRAF.nodes.forEach(function (n) { dist[n] = Infinity; elozo[n] = null; });
    dist[start] = 0;
    steps.push({ dist: Object.assign({}, dist), visited: [], current: start, text: 'Kezdés: a(z) ' + start + ' távolsága 0, a többi csúcsé ∞ (még nem ismert út). Minden lépésben a legkisebb ismert távolságú, még nem rögzített csúcsot választjuk.' });
    while (visited.length < GRAF.nodes.length) {
      var u = null;
      GRAF.nodes.forEach(function (n) {
        if (visited.indexOf(n) !== -1) { return; }
        if (u === null || dist[n] < dist[u]) { u = n; }
      });
      if (u === null || dist[u] === Infinity) { break; }
      visited.push(u);
      steps.push({ dist: Object.assign({}, dist), visited: visited.slice(), current: u, text: 'A legkisebb távolságú csúcs: ' + u + ' (' + fmtTav(dist[u]) + '). Az ő távolsága most végleges.' });
      for (var i = 0; i < sz[u].length; i++) {
        var v = sz[u][i].csucs;
        var w = sz[u][i].suly;
        if (visited.indexOf(v) !== -1) { continue; }
        var uj = dist[u] + w;
        var regi = dist[v];
        var jobb = uj < regi;
        if (jobb) { dist[v] = uj; elozo[v] = u; }
        steps.push({
          dist: Object.assign({}, dist), visited: visited.slice(), current: u, edge: [u, v],
          text: u + ' → ' + v + ' él súlya ' + w + '. ' + fmtTav(dist[u]) + ' + ' + w + ' = ' + uj + '. ' +
            (jobb ? 'Rövidebb, mint az eddigi (' + fmtTav(regi) + '), ezért ' + v + ' új távolsága ' + uj + ' lesz.' : 'Nem rövidebb, mint az eddigi (' + fmtTav(regi) + '), ezért ' + v + ' távolsága marad.')
        });
      }
    }
    var osszefoglalo = GRAF.nodes.map(function (n) { return n + ': ' + fmtTav(dist[n]); }).join(', ');
    steps.push({ dist: Object.assign({}, dist), visited: visited.slice(), text: 'Kész! A(z) ' + start + ' csúcsból mért legrövidebb távolságok: ' + osszefoglalo + '.' });
    return steps;
  }

  /* ---------- Gráf: topológiai rendezés (irányított gráf bejárása) ---------- */
  function topologia() {
    var nodes = GRAF_IRANY.nodes;
    var edges = GRAF_IRANY.edges;
    var steps = [];
    var fok = {};
    var kiment = {};
    nodes.forEach(function (n) { fok[n] = 0; kiment[n] = []; });
    edges.forEach(function (e) { kiment[e[0]].push(e[1]); fok[e[1]] += 1; });
    var sor = nodes.filter(function (n) { return fok[n] === 0; });
    var sorrend = [];
    function fokSzoveg() {
      return nodes.map(function (n) { return n + ': ' + fok[n]; }).join(', ');
    }
    steps.push({
      edges: edges, iranyitott: true, visited: [], frontier: sor.slice(), current: null, fok: Object.assign({}, fok),
      text: 'Kezdés: a nyilak azt mutatják, melyik csúcsnak melyik az előfeltétele (A → B: A-nak előbb kell jönnie, mint B). A bejövő élek száma: ' + fokSzoveg() + '. Azok a csúcsok jöhetnek elsőként, amelyekbe nem mutat nyíl: ' + sor.join(', ') + '.'
    });
    while (sor.length) {
      var u = sor.shift();
      sorrend.push(u);
      steps.push({
        edges: edges, iranyitott: true, visited: sorrend.slice(), frontier: sor.slice(), current: u, fok: Object.assign({}, fok),
        text: 'Kivesszük a sorból a(z) ' + u + ' csúcsot, és beírjuk a sorrendbe: ' + sorrend.join(' → ') + '. Most a belőle kiinduló élek végpontjainál csökkentjük a bejövő élek számát.'
      });
      for (var i = 0; i < kiment[u].length; i++) {
        var v = kiment[u][i];
        fok[v] -= 1;
        var nulla = fok[v] === 0;
        if (nulla) { sor.push(v); }
        steps.push({
          edges: edges, iranyitott: true, visited: sorrend.slice(), frontier: sor.slice(), current: u, edge: [u, v], fok: Object.assign({}, fok),
          text: u + ' → ' + v + ': ' + v + ' bejövő éleinek száma most ' + fok[v] + '. ' +
            (nulla ? 'Nulla lett, ezért ' + v + ' bekerül a sorba.' : 'Még nem nulla, ezért várunk vele: előbb más előfeltételének is teljesülnie kell.')
        });
      }
    }
    steps.push({
      edges: edges, iranyitott: true, visited: sorrend.slice(), frontier: [], fok: Object.assign({}, fok),
      text: 'Kész! Egy lehetséges sorrend, amelyben minden él kiindulója előbb áll, mint a végpontja: ' + sorrend.join(' → ') + '.'
    });
    return steps;
  }

  /* ---------- Gráf: Prim-algoritmus (minimális feszítőfa) ---------- */
  function prim(start) {
    var sz = szomszedok();
    start = sz[start] ? start : GRAF.nodes[0];
    var steps = [];
    var fa = [start];
    var elek = [];
    var ossz = 0;
    steps.push({
      visited: fa.slice(), current: start, elek: [],
      text: 'Kezdés: a feszítőfát a(z) ' + start + ' csúcsból építjük. Minden lépésben a fába tartozó csúcsokból a legkisebb súlyú olyan élt választjuk, amelynek másik vége még nincs a fában.'
    });
    while (fa.length < GRAF.nodes.length) {
      var jeloltek = [];
      var legjobb = null;
      GRAF.nodes.forEach(function (u) {
        if (fa.indexOf(u) === -1) { return; }
        sz[u].forEach(function (s) {
          if (fa.indexOf(s.csucs) !== -1) { return; }
          jeloltek.push(u + '–' + s.csucs + ' (' + s.suly + ')');
          if (legjobb === null || s.suly < legjobb.suly) { legjobb = { u: u, v: s.csucs, suly: s.suly }; }
        });
      });
      if (!legjobb) { break; }
      steps.push({
        visited: fa.slice(), current: legjobb.u, edge: [legjobb.u, legjobb.v], elek: elek.slice(), frontier: [legjobb.v],
        text: 'A fából kivezető élek: ' + jeloltek.join(', ') + '. A legkönnyebb: ' + legjobb.u + '–' + legjobb.v + ' (' + legjobb.suly + '). Ezért ezt vesszük.'
      });
      fa.push(legjobb.v);
      elek.push([legjobb.u, legjobb.v]);
      ossz += legjobb.suly;
      steps.push({
        visited: fa.slice(), current: legjobb.v, edge: [legjobb.u, legjobb.v], elek: elek.slice(),
        text: legjobb.v + ' bekerül a fába a(z) ' + legjobb.u + '–' + legjobb.v + ' éllel (súly ' + legjobb.suly + '). A fa csúcsai: ' + fa.join(', ') + '. Eddigi összsúly: ' + ossz + '.'
      });
    }
    steps.push({
      visited: fa.slice(), elek: elek.slice(),
      text: 'Kész! A minimális feszítőfa élei: ' + elek.map(function (e) { return e[0] + '–' + e[1]; }).join(', ') + '. Összsúly: ' + ossz + '. Minden csúcsot összeköt, és nincs benne kör.'
    });
    return steps;
  }

  /* ---------- Gráf: Kruskal-algoritmus (minimális feszítőfa) ---------- */
  function kruskal() {
    var steps = [];
    var sorrend = GRAF.edges.slice().sort(function (x, y) { return x[2] - y[2]; });
    var szulo = {};
    GRAF.nodes.forEach(function (n) { szulo[n] = n; });
    function gyoker(n) {
      while (szulo[n] !== n) { n = szulo[n]; }
      return n;
    }
    var fa = [];
    var kihagyott = [];
    var ossz = 0;
    steps.push({
      visited: [], elek: [],
      text: 'Kezdés: az éleket súly szerint növekvő sorrendbe tesszük: ' + sorrend.map(function (e) { return e[0] + '–' + e[1] + ' (' + e[2] + ')'; }).join(', ') + '. Ebben a sorrendben vizsgáljuk őket, és egy élt akkor teszünk be a feszítőfába, ha nem zár be kört.'
    });
    for (var i = 0; i < sorrend.length; i++) {
      var e = sorrend[i];
      var a = gyoker(e[0]);
      var b = gyoker(e[1]);
      if (a !== b) {
        szulo[a] = b;
        fa.push([e[0], e[1]]);
        ossz += e[2];
        steps.push({
          visited: [], elek: fa.slice(), edge: [e[0], e[1]], elutasit: kihagyott.slice(),
          text: 'Vizsgáld a(z) ' + e[0] + '–' + e[1] + ' élt (súly ' + e[2] + '). A két vége még külön áll, ezért nem zár be kört: bekerül a fába. Eddigi összsúly: ' + ossz + '.'
        });
      } else {
        kihagyott.push([e[0], e[1]]);
        steps.push({
          visited: [], elek: fa.slice(), edge: [e[0], e[1]], elutasit: kihagyott.slice(),
          text: 'Vizsgáld a(z) ' + e[0] + '–' + e[1] + ' élt (súly ' + e[2] + '). A két vége már össze van kötve, ezért ez az él kört zárna be: kihagyjuk.'
        });
      }
    }
    steps.push({
      visited: [], elek: fa.slice(), elutasit: kihagyott.slice(),
      text: 'Kész! A minimális feszítőfa élei: ' + fa.map(function (e) { return e[0] + '–' + e[1]; }).join(', ') + '. Összsúly: ' + ossz + '. Minden csúcsot összeköt, és nincs benne kör.'
    });
    return steps;
  }

  /* ---------- Visszalépéses keresés: 4 királynő ---------- */
  function kiralynok(n) {
    n = n || 4;
    var steps = [];
    var k = [];
    for (var r = 0; r < n; r++) { k.push(-1); }
    function tamadok(sor, oszlop) {
      var lista = [];
      for (var q = 0; q < sor; q++) {
        if (k[q] === -1) { continue; }
        if (k[q] === oszlop || Math.abs(k[q] - oszlop) === Math.abs(q - sor)) { lista.push(q); }
      }
      return lista;
    }
    steps.push({
      tabla: n, kiralynok: k.slice(),
      text: 'Kezdés: ' + n + ' királynőt kell a ' + n + '×' + n + '-es táblára tenni úgy, hogy egyik se üsse a másikat: se egy sorban, se egy oszlopban, se átlósan. Soronként haladunk, minden sorba egy királynőt teszünk. Ha egy sorban nincs jó hely, visszalépünk az előző sorhoz.'
    });
    function helyez(sor) {
      if (sor === n) {
        steps.push({
          tabla: n, kiralynok: k.slice(), kesz: true,
          text: 'Kész! Megvan a megoldás: ' + k.map(function (c, i) { return (i + 1) + '. sor: ' + (c + 1) + '. oszlop'; }).join(', ') + '. Egyik királynő sem üti a másikat.'
        });
        return true;
      }
      for (var oszlop = 0; oszlop < n; oszlop++) {
        steps.push({
          tabla: n, kiralynok: k.slice(), aktualis: [sor, oszlop],
          text: 'Próba: a(z) ' + (sor + 1) + '. sorba a(z) ' + (oszlop + 1) + '. oszlopot nézzük meg. Ütésben van-e valamelyik korábbi királynőtől?'
        });
        var tam = tamadok(sor, oszlop);
        if (tam.length) {
          steps.push({
            tabla: n, kiralynok: k.slice(), aktualis: [sor, oszlop], utkozes: true,
            tamadok: tam.map(function (q) { return [q, k[q]]; }),
            text: 'Ütközés: a(z) ' + (sor + 1) + '. sor ' + (oszlop + 1) + '. oszlopa nem jó. ' +
              tam.map(function (q) { return 'A(z) ' + (q + 1) + '. sor királynője (' + (k[q] + 1) + '. oszlop) támadja. '; }).join('') +
              'Ezt az oszlopot kihagyjuk.'
          });
          continue;
        }
        k[sor] = oszlop;
        steps.push({
          tabla: n, kiralynok: k.slice(), aktualis: [sor, oszlop],
          text: 'Nincs ütközés, ezért a(z) ' + (sor + 1) + '. sor királynője a(z) ' + (oszlop + 1) + '. oszlopba kerül. Jöhet a következő sor.'
        });
        if (helyez(sor + 1)) { return true; }
        k[sor] = -1;
        steps.push({
          tabla: n, kiralynok: k.slice(), aktualis: [sor, oszlop],
          text: 'Visszalépés: a(z) ' + (sor + 1) + '. sor ' + (oszlop + 1) + '. oszlopából nem vezet út a megoldáshoz. Levesszük innen a királynőt, és a következő oszlopot próbáljuk.'
        });
      }
      if (sor > 0) {
        steps.push({
          tabla: n, kiralynok: k.slice(),
          text: 'A(z) ' + (sor + 1) + '. sor minden oszlopát kipróbáltuk, egyik sem jó. Visszalépünk a(z) ' + sor + '. sorhoz.'
        });
      }
      return false;
    }
    helyez(0);
    return steps;
  }

  var api = {
    GRAF: GRAF,
    GRAF_IRANY: GRAF_IRANY,
    buborek: buborek,
    beszuras: beszuras,
    kivalasztas: kivalasztas,
    osszefesules: osszefesules,
    gyorsrendezes: gyorsrendezes,
    bineresKereses: bineresKereses,
    bfs: bfs,
    dfs: dfs,
    dijkstra: dijkstra,
    topologia: topologia,
    prim: prim,
    kruskal: kruskal,
    kiralynok: kiralynok
  };
  if (typeof window !== 'undefined') { window.PitonVizAlg = api; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})();

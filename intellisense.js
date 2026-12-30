/* PitonPont – intelligens kiegészítés a fordító szerkesztőjéhez.
   Gépelés közben (2 betű után) vagy Ctrl+Space-re felugrik a javaslatlista:
   kulcsszavak, beépített függvények, metódusok, gyakori kódrészek (sablonok)
   és a saját kódban szereplő nevek. Nyilakkal lehet lapozni, Enter/Tab
   elfogadja, Esc bezárja. Egérrel vagy érintéssel is választható. */
(function () {
  'use strict';

  var KULCSSZAVAK = ['def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not',
    'and', 'or', 'is', 'None', 'True', 'False', 'import', 'from', 'as', 'with', 'try', 'except',
    'finally', 'raise', 'pass', 'break', 'continue', 'lambda', 'yield', 'global', 'nonlocal',
    'assert', 'del', 'async', 'await'];

  var FUGGVENYEK = ['print', 'len', 'range', 'input', 'int', 'float', 'str', 'list', 'dict', 'set',
    'tuple', 'sum', 'min', 'max', 'abs', 'round', 'sorted', 'reversed', 'enumerate', 'zip', 'map',
    'filter', 'open', 'type', 'isinstance', 'any', 'all', 'bool', 'chr', 'ord', 'divmod', 'pow',
    'format', 'next', 'iter', 'repr', 'help'];

  var METODUSOK = ['append', 'extend', 'insert', 'remove', 'pop', 'clear', 'index', 'count', 'sort',
    'reverse', 'copy', 'keys', 'values', 'items', 'get', 'update', 'setdefault', 'popitem', 'split',
    'join', 'strip', 'replace', 'lower', 'upper', 'title', 'capitalize', 'startswith', 'endswith',
    'find', 'isdigit', 'isalpha', 'isalnum', 'read', 'readline', 'readlines', 'write', 'close', 'seek'];

  var SABLONOK = [
    { m: 'for', n: 'for ciklus', k: 'sablon', ins: 'for i in range(10):\n    ' },
    { m: 'for', n: 'for ... in lista', k: 'sablon', ins: 'for elem in lista:\n    ' },
    { m: 'if', n: 'if ... else', k: 'sablon', ins: 'if feltetel:\n    \nelse:\n    ' },
    { m: 'def', n: 'def függvény', k: 'sablon', ins: 'def fuggveny():\n    ' },
    { m: 'class', n: 'class + __init__', k: 'sablon', ins: 'class Osztaly:\n    def __init__(self):\n        ' },
    { m: 'while', n: 'while ciklus', k: 'sablon', ins: 'while feltetel:\n    ' },
    { m: 'with', n: 'with open(...)', k: 'sablon', ins: 'with open("adatok/jatekosok.txt", encoding="utf-8") as f:\n    ' },
    { m: 'try', n: 'try ... except', k: 'sablon', ins: 'try:\n    \nexcept Exception as e:\n    print(e)' }
  ];

  function alapertelmezett() {
    var out = [];
    KULCSSZAVAK.forEach(function (n) { out.push({ n: n, k: 'kulcsszó' }); });
    FUGGVENYEK.forEach(function (n) { out.push({ n: n, k: 'függvény', c: true }); });
    METODUSOK.forEach(function (n) { out.push({ n: n, k: 'metódus', c: true }); });
    SABLONOK.forEach(function (s) { out.push({ n: s.n, m: s.m, k: s.k, ins: s.ins }); });
    return out;
  }

  var SZAVAK = alapertelmezett();

  function sajatNevek(code, caret, prefix) {
    var before = code.slice(0, caret - prefix.length) + code.slice(caret);
    var found = before.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
    var seen = {};
    var out = [];
    found.forEach(function (w) {
      if (seen[w] || w === prefix || w.length < 2) { return; }
      seen[w] = 1;
      out.push({ n: w, k: 'kód' });
    });
    return out;
  }

  /* Visszaadja az aktuális előtagot és a hozzá illő javaslatokat. Tiszta függvény, teszthez is. */
  function suggest(code, caret) {
    code = String(code || '');
    if (typeof caret !== 'number') { caret = code.length; }
    var before = code.slice(0, caret);
    var m = before.match(/[A-Za-z_][A-Za-z0-9_]*$/);
    var prefix = m ? m[0] : '';
    var low = prefix.toLowerCase();
    var starts = [];
    var contains = [];
    var seen = {};

    function add(list, item) {
      if (seen[item.n]) { return; }
      seen[item.n] = 1;
      list.push(item);
    }

    function match(item, key) {
      if (!low) { return true; }
      return key.toLowerCase().indexOf(low) === 0;
    }

    SZAVAK.forEach(function (item) {
      var key = item.m || item.n;
      if (match(item, key)) { add(starts, item); }
      else if (low && item.n.toLowerCase().indexOf(low) > 0) { add(contains, item); }
    });
    sajatNevek(code, caret, prefix).forEach(function (item) {
      if (match(item, item.n)) { add(starts, item); }
    });

    starts.sort(function (a, b) {
      /* pontos egyezés felülre, aztán a rövidebb név */
      if ((a.n === prefix) !== (b.n === prefix)) { return a.n === prefix ? -1 : 1; }
      return 0;
    });

    var items = starts.concat(contains);
    if (!prefix) { items = items.slice(0, 40); }
    return { prefix: prefix, items: items };
  }

  var api = { suggest: suggest, SZAVAK: SZAVAK };
  if (typeof window !== 'undefined') { window.PitonIntel = api; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  if (typeof document === 'undefined') { return; }

  /* ---------- Felület ---------- */
  var area = document.getElementById('fd-code');
  if (!area) { return; }

  var popup = document.createElement('div');
  popup.className = 'fd-intel';
  popup.id = 'fd-intel-list';
  popup.hidden = true;
  popup.setAttribute('role', 'listbox');
  popup.setAttribute('aria-label', 'Kód kiegészítése');
  var list = document.createElement('ul');
  list.setAttribute('role', 'presentation');
  popup.appendChild(list);
  var head = document.createElement('div');
  head.className = 'fd-intel-head';
  head.innerHTML = '<span>Kiegészítés</span><kbd>↑</kbd><kbd>↓</kbd><kbd>Enter</kbd><kbd>Esc</kbd>';
  popup.insertBefore(head, list);
  document.body.appendChild(popup);

  var items = [];
  var active = -1;
  var prefixLen = 0;
  var open = false;

  area.setAttribute('aria-autocomplete', 'list');
  area.setAttribute('aria-controls', 'fd-intel-list');
  area.setAttribute('aria-expanded', 'false');

  var mirror = null;
  function caretPoint() {
    if (!mirror) {
      mirror = document.createElement('div');
      mirror.setAttribute('aria-hidden', 'true');
      mirror.style.position = 'fixed';
      mirror.style.top = '0';
      mirror.style.left = '0';
      mirror.style.visibility = 'hidden';
      mirror.style.pointerEvents = 'none';
      mirror.style.whiteSpace = 'pre';
      mirror.style.overflow = 'hidden';
      document.body.appendChild(mirror);
    }
    var cs = window.getComputedStyle(area);
    ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize',
      'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth',
      'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing'].forEach(function (prop) {
      mirror.style[prop] = cs[prop];
    });
    mirror.style.width = area.clientWidth + 'px';
    mirror.textContent = area.value.slice(0, area.selectionStart);
    var span = document.createElement('span');
    span.textContent = area.value.slice(area.selectionStart, area.selectionStart + 1) || '.';
    mirror.appendChild(span);
    var lh = parseFloat(cs.lineHeight) || 20;
    var rect = area.getBoundingClientRect();
    return {
      x: rect.left + span.offsetLeft - area.scrollLeft,
      y: rect.top + span.offsetTop - area.scrollTop + lh,
      lh: lh
    };
  }

  function kindLabel(item) {
    return item.k;
  }

  function render() {
    list.textContent = '';
    items.forEach(function (item, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === active ? 'true' : 'false');
      if (i === active) { li.className = 'is-aktiv'; }
      var name = document.createElement('span');
      name.className = 'fd-intel-name';
      var label = item.n;
      if (item.c) { label += '()'; }
      if (item.k === 'sablon') { label = item.n; }
      name.textContent = label;
      var kind = document.createElement('span');
      kind.className = 'fd-intel-kind';
      kind.textContent = kindLabel(item);
      li.appendChild(name);
      li.appendChild(kind);
      li.addEventListener('mousedown', function (event) {
        event.preventDefault();
        accept(i);
      });
      li.addEventListener('touchstart', function (event) {
        event.preventDefault();
        accept(i);
      }, { passive: false });
      list.appendChild(li);
    });
  }

  function place() {
    var p = caretPoint();
    var w = popup.offsetWidth || 240;
    var h = popup.offsetHeight || 200;
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var left = Math.max(8, Math.min(p.x, vw - w - 8));
    var top = p.y + 4;
    if (top + h > vh - 8) { top = Math.max(8, p.y - p.lh - h - 4); }
    popup.style.left = left + 'px';
    popup.style.top = top + 'px';
  }

  function close() {
    if (!open) { return; }
    open = false;
    popup.hidden = true;
    area.setAttribute('aria-expanded', 'false');
    area.removeAttribute('aria-activedescendant');
    items = [];
    active = -1;
  }

  function show(force) {
    if (document.activeElement !== area) { close(); return; }
    if (area.selectionStart !== area.selectionEnd) { close(); return; }
    var code = area.value;
    var caret = area.selectionStart;
    var res = suggest(code, caret);
    var prefix = res.prefix;
    if (!force && prefix.length < 2) { close(); return; }
    var list0 = res.items.slice(0, 8);
    if (!list0.length) { close(); return; }
    items = list0;
    prefixLen = prefix.length;
    active = 0;
    open = true;
    popup.hidden = false;
    render();
    place();
    area.setAttribute('aria-expanded', 'true');
  }

  function accept(index) {
    var item = items[index];
    if (!item) { return; }
    var start = area.selectionStart - prefixLen;
    var end = area.selectionStart;
    var text;
    var caretOffset;
    if (item.ins) {
      text = item.ins;
      caretOffset = text.length;
      /* A sablon végén marad a kurzor; ha a sor már folytatódik, nem duplázunk sort. */
      if (area.value.charAt(end) === '\n' && /\n\s*$/.test(text) && /\n\s*$/.test(text.slice(0, -1) + ' ')) {
        text = text.replace(/\n\s*$/, '');
        caretOffset = text.length;
      }
    } else if (item.c) {
      text = item.n + '()';
      caretOffset = item.n.length + 1;
    } else {
      text = item.n;
      caretOffset = text.length;
    }
    area.value = area.value.slice(0, start) + text + area.value.slice(end);
    var pos = start + caretOffset;
    area.selectionStart = area.selectionEnd = pos;
    close();
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }

  area.addEventListener('input', function () {
    close();
    show(false);
  });

  area.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === ' ') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (open) { close(); } else { show(true); }
      return;
    }
    if (!open) { return; }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopImmediatePropagation();
      active = (active + 1) % items.length;
      render();
      place();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopImmediatePropagation();
      active = (active - 1 + items.length) % items.length;
      render();
      place();
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      event.stopImmediatePropagation();
      accept(active);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  }, true);

  area.addEventListener('blur', function () { close(); });
  area.addEventListener('scroll', function () { close(); });
  window.addEventListener('resize', function () { close(); });
  window.addEventListener('scroll', function (event) {
    if (event.target === popup || popup.contains(event.target)) { return; }
    close();
  }, true);
})();

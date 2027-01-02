/* PitonPont – közös fejléc: mobil menü, Eszközök csoport, aktív állapot, HUD (XP), kereső.
   Minden oldal betölti. Külső függőség nincs. */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var nav = document.getElementById('site-nav');
  var toggle = document.querySelector('.nav-toggle');

  /* ---------- Mobil menü ---------- */
  function setNavState(open) {
    if (!nav || !toggle) { return; }
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    var label = toggle.querySelector('.sr-only');
    if (label) { label.textContent = open ? 'Menü bezárása' : 'Menü megnyitása'; }
    if (!open) { closeGroup(null); }
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setNavState(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (event) {
      var a = event.target.closest ? event.target.closest('a') : null;
      if (a) { setNavState(false); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setNavState(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) { return; }
      if (nav.contains(event.target) || toggle.contains(event.target)) { return; }
      setNavState(false);
    });
  }

  /* ---------- Eszközök csoport (desktop dropdown, mobilon lenyíló) ---------- */
  var groupBtn = document.querySelector('.nav-group-btn');
  var groupMenu = document.getElementById('nav-eszkozok');

  function closeGroup(except) {
    if (!groupBtn || !groupMenu) { return; }
    groupBtn.setAttribute('aria-expanded', 'false');
    groupMenu.hidden = true;
    groupBtn.classList.remove('is-open');
    if (except) { except.focus(); }
  }

  function openGroup() {
    if (!groupBtn || !groupMenu) { return; }
    groupBtn.setAttribute('aria-expanded', 'true');
    groupMenu.hidden = false;
    groupBtn.classList.add('is-open');
  }

  if (groupBtn && groupMenu) {
    groupBtn.addEventListener('click', function () {
      if (groupMenu.hidden) { openGroup(); } else { closeGroup(); }
    });
    var group = groupBtn.closest('.nav-group');
    group.addEventListener('mouseenter', function () {
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 860) { openGroup(); }
    });
    group.addEventListener('mouseleave', function () {
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 860) { groupMenu.hidden = true; groupBtn.setAttribute('aria-expanded', 'false'); groupBtn.classList.remove('is-open'); }
    });
    document.addEventListener('click', function (event) {
      if (groupMenu.hidden) { return; }
      if (group.contains(event.target)) { return; }
      closeGroup();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !groupMenu.hidden) {
        closeGroup(groupBtn);
      }
    });
    groupMenu.addEventListener('focusout', function (event) {
      if (window.innerWidth > 860 && groupMenu && !group.contains(event.relatedTarget)) {
        groupMenu.hidden = true;
        groupBtn.setAttribute('aria-expanded', 'false');
        groupBtn.classList.remove('is-open');
      }
    });
  }

  /* ---------- Aktív állapot: ha a szerveroldali aria-current hiányzik, itt jelöljük ---------- */
  if (nav) {
    var vanAktiv = nav.querySelector('[aria-current="page"]');
    if (!vanAktiv) {
      var ut = location.pathname.split('/').pop() || 'index.html';
      Array.prototype.forEach.call(nav.querySelectorAll('a[href]'), function (a) {
        var cel = a.getAttribute('href').split('#')[0].split('?')[0];
        if (cel === ut) { a.setAttribute('aria-current', 'page'); }
      });
    }
    // Ha a csoport egyik eleme az aktuális oldal, a csoport gomb is aktív.
    if (groupBtn && groupMenu) {
      var aktivCsoport = groupMenu.querySelector('[aria-current="page"], [aria-current="true"]');
      if (aktivCsoport) {
        groupBtn.classList.add('is-active');
        groupBtn.setAttribute('aria-current', 'true');
      }
    }
  }

  /* ---------- HUD: XP és szint a fejlécben (localStorage-ból, fiók nélkül is) ---------- */
  var SZINTEK = [0, 100, 250, 500, 900, 1500];
  var SZINT_NEV = ['Kezdő', 'Felfedező', 'Gyakorló', 'Építő', 'Mester', 'Nagymester'];

  function hudFrissit() {
    var xp = 0;
    try {
      var nyers = localStorage.getItem('pitonpont-tanulo-v1');
      if (nyers) { xp = Math.max(0, Math.floor(Number(JSON.parse(nyers).xp) || 0)); }
    } catch (error) { xp = 0; }
    var szint = 1;
    for (var i = 0; i < SZINTEK.length; i++) { if (xp >= SZINTEK[i]) { szint = i + 1; } }
    Array.prototype.forEach.call(document.querySelectorAll('[data-hud]'), function (el) {
      var szam = el.querySelector('[data-hud-szint]');
      var xpEl = el.querySelector('[data-hud-xp]');
      if (szam) { szam.textContent = String(szint); }
      if (xpEl) { xpEl.textContent = xp + ' XP'; }
      el.setAttribute('title', 'Haladásom: ' + szint + '. szint (' + SZINT_NEV[szint - 1] + ') · ' + xp + ' XP – ugrás a tanulási központba');
    });
  }

  hudFrissit();
  window.addEventListener('storage', function (event) { if (event.key === 'pitonpont-tanulo-v1') { hudFrissit(); } });
  window.addEventListener('piton:tanulo-mentve', hudFrissit);
  window.addEventListener('focus', hudFrissit);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { hudFrissit(); } });
  window.PitonHud = { frissit: hudFrissit };

  /* ---------- Fejléc összemenő magassága görgetésre ---------- */
  if (header) {
    var ticking = false;
    function onScroll() {
      ticking = false;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      if (y > 48) { header.classList.add('is-compact'); }
      else if (y < 16) { header.classList.remove('is-compact'); }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
  }

  /* ---------- Kereső (Ctrl+K, fejléc gomb, mobil menü) ---------- */
  var dialog = null;
  var input = null;
  var lista = null;
  var utolsoFokusz = null;
  var aktivIndex = -1;
  var talalatok = [];
  var KATEGORIA = { oldal: 'Oldalak', lecke: 'Leckék', kviz: 'Kvíz témakörök', pelda: 'Példatár', kihivas: 'Kihívások' };
  var NEPZERU = [
    ['leckek.html', 'Leckék'],
    ['kihivas.html', 'Kihívás'],
    ['index.html#peldatar', 'Példatár'],
    ['fordito.html', 'Fordító'],
    ['tanul.html', 'Tanulás']
  ];

  function normal(s) {
    s = String(s || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (error) { /* régi böngésző */ }
    return s;
  }

  function elem(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }

  function keresesPanel() {
    if (dialog) { return; }
    dialog = elem('div', 'kereses');
    dialog.id = 'kereses';
    dialog.hidden = true;
    var panel = elem('div', 'kereses-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Keresés az oldalon');
    panel.setAttribute('tabindex', '-1');

    var top = elem('div', 'kereses-top');
    top.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
    input = elem('input', 'kereses-input');
    input.type = 'search';
    input.id = 'kereses-input';
    input.placeholder = 'Keresés oldalra, leckére, példára, kihívásra…';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('aria-label', 'Keresés az oldalon');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-controls', 'kereses-lista');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('enterkeyhint', 'search');
    top.appendChild(input);
    var close = elem('button', 'kereses-close', 'Esc');
    close.type = 'button';
    close.setAttribute('aria-label', 'Keresés bezárása');
    close.addEventListener('click', function () { keresesBezar(); });
    top.appendChild(close);
    panel.appendChild(top);

    lista = elem('div', 'kereses-lista');
    lista.id = 'kereses-lista';
    lista.setAttribute('role', 'listbox');
    lista.setAttribute('aria-label', 'Találatok');
    panel.appendChild(lista);

    var lable = elem('div', 'kereses-lable');
    lable.setAttribute('aria-label', 'Billentyűparancsok');
    [
      [['↑', '↓'], 'választás'],
      [['Enter'], 'megnyitás'],
      [['Tab'], 'linkek között'],
      [['Esc'], 'zárás'],
      [['Ctrl', 'K'], 'nyitás'],
      [['/'], 'nyitás az oldalon']
    ].forEach(function (par) {
      var span = elem('span', 'kl-par');
      par[0].forEach(function (gomb, i) {
        if (i > 0) { span.appendChild(document.createTextNode(' ')); }
        span.appendChild(elem('kbd', '', gomb));
      });
      span.appendChild(document.createTextNode(' ' + par[1]));
      lable.appendChild(span);
    });
    panel.appendChild(lable);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) { keresesBezar(); }
    });
    input.addEventListener('input', function () { keresesRajzol(input.value); });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') { event.preventDefault(); aktivValt(1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); aktivValt(-1); }
      else if (event.key === 'Enter') {
        var a = lista.querySelector('.kereses-talalat.is-aktiv');
        if (a) { event.preventDefault(); location.href = a.getAttribute('href'); }
      }
    });
    panel.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') { return; }
      var fok = panel.querySelectorAll('a[href], button, input');
      if (!fok.length) { return; }
      var elso = fok[0], utolso = fok[fok.length - 1];
      if (event.shiftKey && document.activeElement === elso) { event.preventDefault(); utolso.focus(); }
      else if (!event.shiftKey && document.activeElement === utolso) { event.preventDefault(); elso.focus(); }
    });
  }

  function keresesNyit() {
    keresesPanel();
    utolsoFokusz = document.activeElement;
    dialog.hidden = false;
    document.documentElement.classList.add('kereses-nyitva');
    if (nav && nav.classList.contains('is-open')) { setNavState(false); }
    aktivIndex = -1;
    keresesRajzol('');
    window.setTimeout(function () { input.focus(); }, 30);
  }

  function keresesBezar() {
    if (!dialog || dialog.hidden) { return; }
    dialog.hidden = true;
    document.documentElement.classList.remove('kereses-nyitva');
    if (utolsoFokusz && utolsoFokusz.focus) { utolsoFokusz.focus(); }
  }

  function aktivValt(irany) {
    var linkek = Array.prototype.slice.call(lista.querySelectorAll('.kereses-talalat'));
    if (!linkek.length) { return; }
    if (aktivIndex < 0) { aktivIndex = irany > 0 ? 0 : linkek.length - 1; }
    else { aktivIndex = (aktivIndex + irany + linkek.length) % linkek.length; }
    linkek.forEach(function (a, i) { a.classList.toggle('is-aktiv', i === aktivIndex); });
    var a = linkek[aktivIndex];
    if (a && a.scrollIntoView) { a.scrollIntoView({ block: 'nearest' }); }
    input.setAttribute('aria-activedescendant', a.id);
  }

  /* Keresés kiemelése: a normalizált szövegben megkeresi a találatot
     (ékezet nélkül is), és az eredeti szövegben <mark>-kal jelöli. */
  function normalTerkeppel(szoveg) {
    var eredeti = String(szoveg || '');
    var normalizalt = '';
    var terkep = [];
    for (var i = 0; i < eredeti.length; i++) {
      var n = normal(eredeti.charAt(i));
      for (var j = 0; j < n.length; j++) { normalizalt += n.charAt(j); terkep.push(i); }
    }
    return { szoveg: normalizalt, terkep: terkep, eredeti: eredeti };
  }

  function jeloltSzoveg(szoveg, q) {
    var frag = document.createDocumentFragment();
    var eredeti = String(szoveg || '');
    if (!q) { frag.appendChild(document.createTextNode(eredeti)); return frag; }
    var t = normalTerkeppel(eredeti);
    var from = 0;
    while (from <= t.szoveg.length - q.length) {
      var idx = t.szoveg.indexOf(q, from);
      if (idx === -1) { break; }
      var startEredeti = t.terkep[idx];
      var vegEredeti = t.terkep[idx + q.length - 1] + 1;
      if (startEredeti > from) { frag.appendChild(document.createTextNode(eredeti.slice(from, startEredeti))); }
      var mark = elem('mark', 'kt-jel', eredeti.slice(startEredeti, vegEredeti));
      frag.appendChild(mark);
      from = vegEredeti;
      if (q.length === 0) { break; }
    }
    if (from < eredeti.length) { frag.appendChild(document.createTextNode(eredeti.slice(from))); }
    return frag;
  }

  function talalatLink(adat, index, q) {
    var a = elem('a', 'kereses-talalat');
    a.href = adat.u;
    a.id = 'kereses-talalat-' + index;
    a.setAttribute('role', 'option');
    var cim = elem('span', 'kt-cim');
    cim.appendChild(jeloltSzoveg(adat.t, q));
    var le = elem('span', 'kt-le');
    le.appendChild(jeloltSzoveg(adat.d || '', q));
    a.appendChild(cim);
    a.appendChild(le);
    a.addEventListener('click', function () { keresesBezar(); });
    return a;
  }

  function keresesRajzol(kereses) {
    if (!lista) { return; }
    var adatok = window.PITON_KERESES || [];
    var q = normal(kereses).trim();
    lista.textContent = '';
    aktivIndex = -1;
    input.removeAttribute('aria-activedescendant');
    talalatok = [];

    if (!q) {
      var cim = elem('p', 'kereses-csoport', 'Gyors ugrás');
      lista.appendChild(cim);
      NEPZERU.forEach(function (p, i) {
        lista.appendChild(talalatLink({ k: 'oldal', t: p[1], u: p[0], d: 'Gyors ugrás' }, i));
      });
      return;
    }

    var talalt = [];
    adatok.forEach(function (a) {
      var t = normal(a.t);
      var d = normal(a.d);
      var pont = 0;
      if (t === q) { pont = 100; }
      else if (t.indexOf(q) === 0) { pont = 80; }
      else if (t.indexOf(q) !== -1) { pont = 60; }
      else if (d.indexOf(q) !== -1) { pont = 30; }
      if (pont) { talalt.push({ a: a, p: pont }); }
    });
    talalt.sort(function (x, y) { return y.p - x.p || x.a.t.length - y.a.t.length; });
    talalatok = talalt.slice(0, 16).map(function (x) { return x.a; });

    if (!talalatok.length) {
      var ures = elem('div', 'kereses-ures');
      ures.appendChild(elem('p', '', 'Nincs találat erre: „' + kereses.trim() + '”.'));
      ures.appendChild(elem('p', 'apro', 'Próbáld rövidebben: például „ciklus”, „lista” vagy „kvíz”.'));
      lista.appendChild(ures);
      return;
    }

    var utolsoK = null;
    talalatok.forEach(function (a, i) {
      if (a.k !== utolsoK) {
        lista.appendChild(elem('p', 'kereses-csoport', KATEGORIA[a.k] || 'Találatok'));
        utolsoK = a.k;
      }
      lista.appendChild(talalatLink(a, i, q));
    });
  }

  document.addEventListener('click', function (event) {
    var b = event.target.closest ? event.target.closest('[data-search-open]') : null;
    if (b) { event.preventDefault(); keresesNyit(); }
  });

  document.addEventListener('keydown', function (event) {
    var cel = event.target;
    var gepel = cel && (cel.tagName === 'INPUT' || cel.tagName === 'TEXTAREA' || cel.tagName === 'SELECT' || cel.isContentEditable);
    if ((event.ctrlKey || event.metaKey) && (event.key === 'k' || event.key === 'K')) {
      event.preventDefault();
      if (dialog && !dialog.hidden) { keresesBezar(); } else { keresesNyit(); }
      return;
    }
    if (event.key === '/' && !gepel && !(dialog && !dialog.hidden)) {
      event.preventDefault();
      keresesNyit();
      return;
    }
    if (event.key === 'Escape' && dialog && !dialog.hidden) {
      event.preventDefault();
      keresesBezar();
    }
  });

  /* Nyitott kereső: a nyitó gomboknak (nem link) legalább 44 px-esek legyenek (CSS). */
}());

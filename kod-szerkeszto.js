/* PitonPont – könnyű kódszerkesztő a tanulási felülethez (külső CDN nélkül).
   Szintaxiskiemelés, sorszámok, hiba-aláhúzás a hibás soron, kódkiegészítés
   (a meglévő PitonIntel javaslataiból), Tab = 4 szóköz, Ctrl+Enter = futtatás. */
(function (root) {
  'use strict';

  var KULCSSZAVAK = /^(def|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|pass|break|continue|class|None|True|False|lambda|is|global|nonlocal|raise|assert|del|yield)$/;
  var TOKEN = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function sorKiemel(sor) {
    var out = '';
    var last = 0;
    var m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(sor))) {
      out += esc(sor.slice(last, m.index));
      if (m[1]) { out += '<span class="tok-com">' + esc(m[1]) + '</span>'; }
      else if (m[2]) { out += '<span class="tok-str">' + esc(m[2]) + '</span>'; }
      else if (m[3]) { out += '<span class="tok-num">' + esc(m[3]) + '</span>'; }
      else {
        var szo = m[4];
        if (KULCSSZAVAK.test(szo)) { out += '<span class="tok-kw">' + esc(szo) + '</span>'; }
        else if (/^\s*\(/.test(sor.slice(m.index + szo.length))) { out += '<span class="tok-fn">' + esc(szo) + '</span>'; }
        else { out += esc(szo); }
      }
      last = m.index + m[0].length;
    }
    out += esc(sor.slice(last));
    return out;
  }

  function letrehoz(szulo, opciok) {
    opciok = opciok || {};
    szulo.textContent = '';

    var doboz = document.createElement('div');
    doboz.className = 'ks-doboz';

    var fejlec = document.createElement('div');
    fejlec.className = 'ks-fejlec';
    var cim = document.createElement('span');
    cim.textContent = opciok.cim || 'kód.py';
    fejlec.appendChild(cim);
    var futtatGomb = document.createElement('button');
    futtatGomb.type = 'button';
    futtatGomb.textContent = '▶ Futtatás (Ctrl+Enter)';
    futtatGomb.hidden = typeof opciok.onFuttat !== 'function';
    fejlec.appendChild(futtatGomb);
    doboz.appendChild(fejlec);

    var torzs = document.createElement('div');
    torzs.className = 'ks-torzs';

    var gutter = document.createElement('div');
    gutter.className = 'ks-gutter';
    gutter.setAttribute('aria-hidden', 'true');
    torzs.appendChild(gutter);

    var kodTer = document.createElement('div');
    kodTer.className = 'ks-kod-ter';

    var hatter = document.createElement('pre');
    hatter.className = 'ks-hatter';
    hatter.setAttribute('aria-hidden', 'true');
    var hatterKod = document.createElement('code');
    hatter.appendChild(hatterKod);
    kodTer.appendChild(hatter);

    var ta = document.createElement('textarea');
    ta.className = 'ks-textarea';
    ta.value = opciok.kod || '';
    ta.spellcheck = false;
    ta.autocapitalize = 'off';
    ta.autocomplete = 'off';
    ta.setAttribute('autocorrect', 'off');
    ta.setAttribute('wrap', 'off');
    ta.setAttribute('aria-label', opciok.ariaLabel || 'Python kód szerkesztő');
    kodTer.appendChild(ta);

    var popup = document.createElement('div');
    popup.className = 'ks-popup';
    popup.hidden = true;
    popup.setAttribute('role', 'listbox');
    popup.setAttribute('aria-label', 'Kódkiegészítési javaslatok');
    kodTer.appendChild(popup);

    torzs.appendChild(kodTer);
    doboz.appendChild(torzs);
    szulo.appendChild(doboz);

    var hibas = 0;
    var popupAllapot = { nyitva: false, items: [], index: 0, prefix: '', start: 0 };

    function rajzol() {
      var kod = ta.value;
      var sorok = kod.split('\n');
      gutter.textContent = '';
      var html = '';
      sorok.forEach(function (sor, i) {
        var szam = i + 1;
        var gs = document.createElement('span');
        gs.textContent = String(szam);
        if (hibas === szam) { gs.className = 'hibas'; }
        gutter.appendChild(gs);
        var belso = sorKiemel(sor);
        if (hibas === szam) { html += '<span class="ks-hiba-sor">' + belso + '</span>'; }
        else { html += belso; }
        if (i < sorok.length - 1) { html += '\n'; }
      });
      hatterKod.innerHTML = html + '\n';
      ta.style.height = 'auto';
      ta.style.height = Math.max(120, ta.scrollHeight + 2) + 'px';
      hatter.style.transform = 'translateX(' + (-ta.scrollLeft) + 'px)';
      gutter.style.paddingTop = '12px';
    }

    function zarPopup() {
      popupAllapot.nyitva = false;
      popup.hidden = true;
      popup.textContent = '';
    }

    function popupRajzol() {
      popup.textContent = '';
      popupAllapot.items.forEach(function (item, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.tabIndex = -1;
        if (i === popupAllapot.index) { b.className = 'aktiv'; }
        var nev = document.createElement('span');
        nev.textContent = item.n;
        b.appendChild(nev);
        var tip = document.createElement('span');
        tip.className = 'kp-tipus';
        tip.textContent = item.k || '';
        b.appendChild(tip);
        b.addEventListener('mousedown', function (ev) { ev.preventDefault(); elfogad(i); });
        popup.appendChild(b);
      });
    }

    function popupNyit(force) {
      var Intel = root.PitonIntel;
      if (!Intel || !Intel.suggest) { return; }
      var caret = ta.selectionStart;
      if (caret !== ta.selectionEnd) { zarPopup(); return; }
      var res = Intel.suggest(ta.value, caret);
      var prefix = res.prefix || '';
      if (!force && prefix.length < 2) { zarPopup(); return; }
      var items = (res.items || []).slice(0, 8);
      if (!items.length) { zarPopup(); return; }
      popupAllapot.nyitva = true;
      popupAllapot.items = items;
      popupAllapot.index = 0;
      popupAllapot.prefix = prefix;
      popupAllapot.start = caret - prefix.length;
      popup.hidden = false;
      popupRajzol();
    }

    function elfogad(i) {
      var item = popupAllapot.items[i];
      if (!item) { return; }
      var kod = ta.value;
      var start = popupAllapot.start;
      var end = ta.selectionStart;
      var beszur = item.ins !== undefined ? item.ins : item.n;
      var elotte = kod.slice(0, start);
      var utana = kod.slice(end);
      if (item.ins !== undefined && item.m) {
        /* sablon: a már beírt előtagot (pl. "for") ne duplázzuk */
        if (beszur.indexOf(item.m) === 0) { beszur = beszur; } else { elotte = kod.slice(0, end); }
      }
      ta.value = elotte + beszur + utana;
      var ujCaret = elotte.length + beszur.length;
      if (item.ins !== undefined && /\n\s*$/.test(beszur)) {
        ujCaret = ta.value.indexOf('\n', elotte.length + beszur.replace(/\s+$/, '').length);
        if (ujCaret === -1) { ujCaret = ta.value.length; }
        else { ujCaret += 1 + (beszur.match(/\n( *)$/) || ['', ''])[1].length; }
      }
      ta.selectionStart = ta.selectionEnd = ujCaret;
      zarPopup();
      rajzol();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.focus();
    }

    ta.addEventListener('input', function () {
      rajzol();
      popupNyit(false);
      if (typeof opciok.onValtozas === 'function') { opciok.onValtozas(ta.value); }
    });

    ta.addEventListener('scroll', function () {
      hatter.style.transform = 'translateX(' + (-ta.scrollLeft) + 'px)';
    });

    ta.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey && ev.key === 'Enter') {
        ev.preventDefault();
        if (typeof opciok.onFuttat === 'function') { opciok.onFuttat(); }
        return;
      }
      if (ev.ctrlKey && ev.key === ' ') {
        ev.preventDefault();
        popupNyit(true);
        return;
      }
      if (popupAllapot.nyitva) {
        if (ev.key === 'ArrowDown') { ev.preventDefault(); popupAllapot.index = (popupAllapot.index + 1) % popupAllapot.items.length; popupRajzol(); return; }
        if (ev.key === 'ArrowUp') { ev.preventDefault(); popupAllapot.index = (popupAllapot.index - 1 + popupAllapot.items.length) % popupAllapot.items.length; popupRajzol(); return; }
        if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); elfogad(popupAllapot.index); return; }
        if (ev.key === 'Escape') { ev.preventDefault(); zarPopup(); return; }
      }
      if (ev.key === 'Tab') {
        ev.preventDefault();
        var s = ta.selectionStart, e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(e);
        ta.selectionStart = ta.selectionEnd = s + 4;
        rajzol();
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    ta.addEventListener('blur', function () { setTimeout(zarPopup, 120); });

    futtatGomb.addEventListener('click', function () {
      if (typeof opciok.onFuttat === 'function') { opciok.onFuttat(); }
    });

    rajzol();

    return {
      elem: doboz,
      ta: ta,
      ertek: function () { return ta.value; },
      beallit: function (kod) { ta.value = String(kod || ''); hibas = 0; rajzol(); zarPopup(); },
      hibasSor: function (n) { hibas = Number(n) || 0; rajzol(); if (hibas) { ta.focus(); } },
      fokusz: function () { ta.focus(); }
    };
  }

  root.PitonSzerkeszto = { letrehoz: letrehoz, sorKiemel: sorKiemel };
}(typeof window !== 'undefined' ? window : this));

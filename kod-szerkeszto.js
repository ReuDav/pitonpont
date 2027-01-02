/* PitonPont – könnyű kódszerkesztő a tanulási felülethez (külső CDN nélkül).
   Élő szintaxiskiemelés, sorszámok, aktuális sor és zárójelpár kiemelése,
   hiba-aláhúzás a hibás soron (és ugrás a sorra), kódkiegészítés
   (a meglévő PitonIntel javaslataiból), Tab = 4 szóköz, Ctrl+Enter = futtatás,
   Esc majd Tab = kilépés a szerkesztőből, „Mentve” jelzés, alapkód visszaállítása
   megerősítő ablakkal, mobil kód-segítő gombsor. */
(function (root) {
  'use strict';

  var KULCSSZAVAK = /^(def|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|pass|break|continue|class|None|True|False|lambda|is|global|nonlocal|raise|assert|del|yield)$/;
  var TOKEN = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  var PAROK = { '(': ')', '[': ']', '{': '}' };
  var FORDITOTT = { ')': '(', ']': '[', '}': '{' };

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

  /* A beszúrási pont melletti zárójel párja a teljes kódban (a szövegekben és
     a megjegyzésekben lévő zárójeleket kihagyjuk). Visszaad: [i1, i2] vagy null. */
  function zarojelPar(kod, caret) {
    var parok = [];
    var i = 0;
    var n = kod.length;
    var idezojel = '';
    while (i < n) {
      var c = kod[i];
      if (idezojel) {
        if (c === '\\') { i += 2; continue; }
        if (c === idezojel) { idezojel = ''; }
        i += 1;
        continue;
      }
      if (c === '#') {
        while (i < n && kod[i] !== '\n') { i += 1; }
        continue;
      }
      if (c === '"' || c === "'") { idezojel = c; i += 1; continue; }
      if (PAROK[c] || FORDITOTT[c]) { parok.push(i); }
      i += 1;
    }
    /* A beszúrás előtti vagy utáni zárójel lehet a pár egyik tagja. */
    var jelolt = -1;
    if (PAROK[kod[caret]] || FORDITOTT[kod[caret]]) { jelolt = caret; }
    else if (caret > 0 && (PAROK[kod[caret - 1]] || FORDITOTT[kod[caret - 1]])) { jelolt = caret - 1; }
    if (jelolt < 0) { return null; }
    var poz = parok.indexOf(jelolt);
    if (poz < 0) { return null; }
    if (PAROK[kod[jelolt]]) {
      var nyito = kod[jelolt];
      var zaro = PAROK[nyito];
      var melyseg = 0;
      for (var k = poz; k < parok.length; k++) {
        var ch = kod[parok[k]];
        if (ch === nyito) { melyseg += 1; }
        else if (ch === zaro) {
          melyseg -= 1;
          if (melyseg === 0) { return [jelolt, parok[k]]; }
        }
      }
      return null;
    }
    var nyito2 = FORDITOTT[kod[jelolt]];
    var zaro2 = PAROK[nyito2];
    var m2 = 0;
    for (var k2 = poz; k2 >= 0; k2--) {
      var ch2 = kod[parok[k2]];
      if (ch2 === zaro2) { m2 += 1; }
      else if (ch2 === nyito2) {
        m2 -= 1;
        if (m2 === 0) { return [parok[k2], jelolt]; }
      }
    }
    return null;
  }

  /* A teljes kód HTML-je a háttér-réteghez: soronként saját span, az aktuális
     sor és a zárójelpár kiemelve. */
  function kiemelKod(kod, aktSor, zarojel) {
    var sorok = String(kod).split('\n');
    return sorok.map(function (sor, i) {
      var kezd = null;
      var veg = null;
      if (zarojel) {
        var elotte = 0;
        for (var j = 0; j < i; j++) { elotte += sorok[j].length + 1; }
        var a = zarojel[0] - elotte;
        var b = zarojel[1] - elotte;
        if (a >= 0 && a < sor.length) { kezd = a; }
        if (b >= 0 && b < sor.length) { veg = b; }
      }
      var belso;
      if (kezd === null && veg === null) {
        belso = sorKiemel(sor);
      } else {
        var pontok = [];
        if (kezd !== null) { pontok.push(kezd); }
        if (veg !== null && veg !== kezd) { pontok.push(veg); }
        pontok.sort(function (x, y) { return x - y; });
        belso = '';
        var p = 0;
        pontok.forEach(function (idx) {
          belso += sorKiemel(sor.slice(p, idx));
          belso += '<span class="ks-zarojel">' + esc(sor.charAt(idx)) + '</span>';
          p = idx + 1;
        });
        belso += sorKiemel(sor.slice(p));
      }
      var osztaly = 'ks-sor' + (i === aktSor ? ' ks-akt-sor' : '');
      return '<span class="' + osztaly + '">' + belso + '</span>';
    }).join('\n') + '\n';
  }

  function idoMost() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  /* Egyszerű megerősítő ablak (pl. alapkód visszaállítása). */
  function megerosito(opciok) {
    opciok = opciok || {};
    var elozoFokusz = document.activeElement;
    var overlay = document.createElement('div');
    overlay.className = 'ks-modal-hatter';
    var ablak = document.createElement('div');
    ablak.className = 'ks-modal';
    ablak.setAttribute('role', 'alertdialog');
    ablak.setAttribute('aria-modal', 'true');
    ablak.setAttribute('aria-labelledby', 'ks-modal-cim');
    ablak.setAttribute('aria-describedby', 'ks-modal-szoveg');
    var cim = document.createElement('h2');
    cim.className = 'ks-modal-cim';
    cim.id = 'ks-modal-cim';
    cim.textContent = opciok.cim || 'Biztosan visszaállítod?';
    var szoveg = document.createElement('p');
    szoveg.className = 'ks-modal-szoveg';
    szoveg.id = 'ks-modal-szoveg';
    szoveg.textContent = opciok.szoveg || 'A most beírt kód elvész, és az eredeti alapkód kerül vissza.';
    var gombok = document.createElement('div');
    gombok.className = 'ks-modal-gombok';
    var megsem = document.createElement('button');
    megsem.type = 'button';
    megsem.className = 'btn btn-ghost';
    megsem.textContent = opciok.megsem || 'Mégsem';
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'btn btn-veszely';
    ok.textContent = opciok.ok || 'Alapkód visszaállítása';
    gombok.appendChild(megsem);
    gombok.appendChild(ok);
    ablak.appendChild(cim);
    ablak.appendChild(szoveg);
    ablak.appendChild(gombok);
    overlay.appendChild(ablak);
    document.body.appendChild(overlay);

    function zar() {
      overlay.remove();
      document.removeEventListener('keydown', billentyu, true);
      if (elozoFokusz && elozoFokusz.focus) { try { elozoFokusz.focus(); } catch (e) { /* marad */ } }
    }
    function billentyu(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); zar(); return; }
      if (ev.key === 'Tab') {
        var fokusz = [megsem, ok];
        var i = fokusz.indexOf(document.activeElement);
        if (ev.shiftKey) {
          if (i <= 0) { ev.preventDefault(); fokusz[1].focus(); }
        } else if (i === 1 || i === -1) {
          ev.preventDefault(); fokusz[0].focus();
        }
      }
    }
    megsem.addEventListener('click', zar);
    ok.addEventListener('click', function () {
      zar();
      if (typeof opciok.onOk === 'function') { opciok.onOk(); }
    });
    overlay.addEventListener('mousedown', function (ev) { if (ev.target === overlay) { zar(); } });
    document.addEventListener('keydown', billentyu, true);
    try { ok.focus(); } catch (e) { /* marad */ }
    return overlay;
  }

  function letrehoz(szulo, opciok) {
    opciok = opciok || {};
    szulo.textContent = '';

    var doboz = document.createElement('div');
    doboz.className = 'ks-doboz';

    var fejlec = document.createElement('div');
    fejlec.className = 'ks-fejlec';
    var bal = document.createElement('span');
    bal.className = 'ks-fejlec-bal';
    var cim = document.createElement('span');
    cim.className = 'ks-cim';
    cim.textContent = opciok.cim || 'kód.py';
    bal.appendChild(cim);
    var escJel = document.createElement('span');
    escJel.className = 'ks-esc-jel';
    escJel.textContent = 'Tab: kilépés a szerkesztőből';
    bal.appendChild(escJel);
    var mentveJel = document.createElement('span');
    mentveJel.className = 'ks-mentve';
    mentveJel.setAttribute('role', 'status');
    mentveJel.hidden = true;
    bal.appendChild(mentveJel);
    fejlec.appendChild(bal);

    var jobb = document.createElement('span');
    jobb.className = 'ks-fejlec-jobb';
    var alapGomb = null;
    if (typeof opciok.alapkod === 'string') {
      alapGomb = document.createElement('button');
      alapGomb.type = 'button';
      alapGomb.className = 'ks-alaphelyzet';
      alapGomb.textContent = 'Visszaállítás az alapkódra';
      jobb.appendChild(alapGomb);
    }
    var futtatGomb = document.createElement('button');
    futtatGomb.type = 'button';
    futtatGomb.className = 'ks-futtat';
    futtatGomb.textContent = '▶ Futtatás (Ctrl+Enter)';
    futtatGomb.hidden = typeof opciok.onFuttat !== 'function';
    jobb.appendChild(futtatGomb);
    fejlec.appendChild(jobb);
    doboz.appendChild(fejlec);

    var torzs = document.createElement('div');
    torzs.className = 'ks-torzs';
    if (opciok.magassag) { torzs.style.minHeight = opciok.magassag + 'px'; }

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
    if (opciok.magassag) { ta.style.minHeight = opciok.magassag + 'px'; }
    kodTer.appendChild(ta);

    var popup = document.createElement('div');
    popup.className = 'ks-popup';
    popup.hidden = true;
    popup.setAttribute('role', 'listbox');
    popup.setAttribute('aria-label', 'Kódkiegészítési javaslatok');
    kodTer.appendChild(popup);

    torzs.appendChild(kodTer);
    doboz.appendChild(torzs);

    /* Mobil kód-segítő gombsor: gyakori karakterek egy koppintásra. */
    var segitok = document.createElement('div');
    segitok.className = 'ks-segitok';
    segitok.setAttribute('aria-label', 'Kód-segítő gombok');
    segitok.setAttribute('role', 'toolbar');
    [
      { felirat: 'Tab', beszur: '    ', nev: 'Behúzás (4 szóköz)' },
      { felirat: ':', beszur: ': ', nev: 'Kettőspont' },
      { felirat: '( )', beszur: '()', vissza: 1, nev: 'Zárójelpár' },
      { felirat: '" "', beszur: '""', vissza: 1, nev: 'Idézőjelpár' },
      { felirat: '=', beszur: ' = ', nev: 'Egyenlőségjel' },
      { felirat: '_', beszur: '_', nev: 'Aláhúzásjel' },
      { felirat: 'Új sor', beszur: '\n', nev: 'Új sor' }
    ].forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ks-segito';
      b.textContent = g.felirat;
      b.setAttribute('aria-label', g.nev);
      b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      b.addEventListener('click', function () {
        var s = ta.selectionStart;
        var e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + g.beszur + ta.value.slice(e);
        var uj = s + g.beszur.length - (g.vissza || 0);
        ta.selectionStart = ta.selectionEnd = uj;
        rajzol();
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        ta.focus();
      });
      segitok.appendChild(b);
    });
    doboz.appendChild(segitok);
    szulo.appendChild(dobozFix());

    var hibas = 0;
    var aktSor = 0;
    var zarojel = null;
    var escTor = false;
    var popupAllapot = { nyitva: false, items: [], index: 0, prefix: '', start: 0 };

    function dobozFix() { return doboz; }

    function sorIndex(kod, pos) {
      return kod.slice(0, Math.max(0, pos)).split('\n').length - 1;
    }

    function allapotFrissit() {
      aktSor = sorIndex(ta.value, ta.selectionStart);
      zarojel = zarojelPar(ta.value, ta.selectionStart);
    }

    function hatterRajzol() {
      hatterKod.innerHTML = kiemelKod(ta.value, aktSor, zarojel);
      hatter.style.transform = 'translateX(' + (-ta.scrollLeft) + 'px)';
    }

    function rajzol() {
      var kod = ta.value;
      var sorok = kod.split('\n');
      allapotFrissit();
      gutter.textContent = '';
      sorok.forEach(function (sor, i) {
        var szam = i + 1;
        var gs = document.createElement('span');
        gs.textContent = String(szam);
        if (hibas === szam) { gs.className = 'hibas'; }
        else if (aktSor === i) { gs.className = 'akt'; }
        gutter.appendChild(gs);
      });
      hatterRajzol();
      ta.style.height = 'auto';
      ta.style.height = Math.max(opciok.magassag || 120, ta.scrollHeight + 2) + 'px';
      gutter.style.paddingTop = '12px';
    }

    function ujraKiemel() {
      allapotFrissit();
      hatterRajzol();
      var gs = gutter.children;
      for (var i = 0; i < gs.length; i++) {
        gs[i].className = (hibas === i + 1) ? 'hibas' : (aktSor === i ? 'akt' : '');
      }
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

    function beallit(kod) {
      ta.value = String(kod || '');
      hibas = 0;
      rajzol();
      zarPopup();
    }

    function mentve() {
      if (!opciok.mentve) { return; }
      mentveJel.hidden = false;
      mentveJel.textContent = 'Mentve · ' + idoMost();
      mentveJel.classList.remove('is-mentes');
    }

    function hibasSor(n) {
      hibas = Number(n) || 0;
      if (hibas > 0) {
        var sorok = ta.value.split('\n');
        var idx = Math.max(0, Math.min(sorok.length - 1, hibas - 1));
        var kezd = 0;
        for (var i = 0; i < idx; i++) { kezd += sorok[i].length + 1; }
        try { ta.setSelectionRange(kezd, kezd); } catch (e) { /* marad */ }
        aktSor = idx;
        zarojel = null;
        rajzol();
        var lh = parseFloat(root.getComputedStyle ? root.getComputedStyle(ta).lineHeight : 20) || 20;
        ta.scrollTop = Math.max(0, idx * lh - Math.max(0, (ta.clientHeight - lh) / 2));
        hatter.style.transform = 'translateX(' + (-ta.scrollLeft) + 'px)';
        ta.focus();
        return;
      }
      rajzol();
    }

    ta.addEventListener('input', function () {
      rajzol();
      popupNyit(false);
      if (opciok.mentve) {
        mentveJel.hidden = false;
        mentveJel.textContent = 'Mentés…';
        mentveJel.classList.add('is-mentes');
      }
      if (typeof opciok.onValtozas === 'function') { opciok.onValtozas(ta.value); }
    });

    ta.addEventListener('scroll', function () {
      hatter.style.transform = 'translateX(' + (-ta.scrollLeft) + 'px)';
    });

    /* Az aktuális sor és a zárójelpár követi a kurzort. */
    ['keyup', 'click', 'mouseup', 'focus', 'select'].forEach(function (nev) {
      ta.addEventListener(nev, function (ev) {
        if (ev && ev.key && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab'].indexOf(ev.key) !== -1) { return; }
        var elozoSor = aktSor;
        var elozoZar = zarojel;
        ujraKiemel();
        if (elozoSor === aktSor && elozoZar === zarojel) { /* változatlan */ }
      });
    });

    ta.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        escTor = true;
        doboz.classList.add('ks-esc');
        if (popupAllapot.nyitva) { ev.preventDefault(); zarPopup(); }
        return;
      }
      if (ev.key === 'Tab' && escTor && !ev.shiftKey) {
        /* Esc után a Tab továbblép a következő elemre, nem húz be szóközt. */
        escTor = false;
        doboz.classList.remove('ks-esc');
        return;
      }
      escTor = false;
      doboz.classList.remove('ks-esc');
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
      if (ev.key === 'Tab' && !ev.shiftKey) {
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

    if (alapGomb) {
      alapGomb.addEventListener('click', function () {
        megerosito({
          cim: 'Visszaállítod az alapkódot?',
          szoveg: 'A most beírt kód elvész, és az eredeti alapkód kerül vissza. Az eddigi próbáid eredménye megmarad.',
          ok: 'Alapkód visszaállítása',
          onOk: function () {
            beallit(opciok.alapkod);
            if (typeof opciok.onAlaphelyzet === 'function') { opciok.onAlaphelyzet(); }
            ta.focus();
          }
        });
      });
    }

    rajzol();

    return {
      elem: doboz,
      ta: ta,
      ertek: function () { return ta.value; },
      beallit: beallit,
      hibasSor: hibasSor,
      mentve: mentve,
      fokusz: function () { ta.focus(); }
    };
  }

  root.PitonSzerkeszto = { letrehoz: letrehoz, sorKiemel: sorKiemel, kiemelKod: kiemelKod, zarojelPar: zarojelPar, megerosito: megerosito };
}(typeof window !== 'undefined' ? window : this));

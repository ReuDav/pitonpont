/* PitonPont – vizuális debugger: változók és hívási lánc lépésenként,
   megosztható állapotlinkkel (debugger.html?kod=...&lepes=N). */
(function () {
  'use strict';
  var UI = window.PitonUI;
  var el = UI.el;
  var app = document.getElementById('app');

  var MINTA = 'def osszeg(lista):\n    total = 0\n    for x in lista:\n        total += x\n    return total\n\ndef atlag(lista):\n    return osszeg(lista) / len(lista)\n\nszamok = [4, 7, 2]\nprint("Átlag:", atlag(szamok))\n';

  function kodBe(kod) {
    try { return decodeURIComponent(escape(atob(String(kod).replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return ''; }
  }
  function kodKi(kod) {
    return btoa(unescape(encodeURIComponent(kod))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  var appDoboz = el('div');
  app.appendChild(appDoboz);

  var szerkHely = el('div');
  var szerk = window.PitonSzerkeszto.letrehoz(szerkHely, { kod: kodBe(UI.parameter('kod')) || MINTA, cim: 'debug.py', onFuttat: function () { lepked(); } });
  app.appendChild(szerkHely);

  var bemenetSor = el('div');
  var bemenetCimke = el('label', 'apro', 'Bemenet (ha a program input()-ot használ):');
  bemenetCimke.style.display = 'block';
  var bemenet = el('textarea');
  bemenet.rows = 2;
  bemenet.value = '';
  bemenet.style.cssText = 'width:100%;padding:9px 12px;margin:4px 0 8px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
  bemenetSor.appendChild(bemenetCimke);
  bemenetSor.appendChild(bemenet);
  app.appendChild(bemenetSor);

  var gombSor = el('div', 'gomb-sor');
  var debugGomb = UI.btn('▶ Lépésenkénti nyomkövetés', 'btn btn-primary btn-nagy');
  var futGomb = UI.btn('Futtatás', 'btn btn-ghost');
  var linkGomb = UI.btn('🔗 Állapotlink másolása', 'btn btn-ghost');
  gombSor.appendChild(debugGomb);
  gombSor.appendChild(futGomb);
  gombSor.appendChild(linkGomb);
  app.appendChild(gombSor);

  var allapotDoboz = el('div');
  var eredmenyDoboz = el('div');
  app.appendChild(allapotDoboz);
  app.appendChild(eredmenyDoboz);

  var futas = null; /* {steps, error, output, index} */

  function kimenetKi(r) {
    allapotDoboz.textContent = '';
    if (r.error) {
      szerk.hibasSor(r.error.line || 0);
      allapotDoboz.appendChild(UI.hibaDoboz(r.error, { kod: szerk.ertek(), valtozok: r.error.valtozok || [] }));
    } else {
      szerk.hibasSor(0);
    }
  }

  function lepked() {
    debugGomb.disabled = true;
    eredmenyDoboz.textContent = '';
    eredmenyDoboz.appendChild(el('p', 'apro', 'Nyomkövetés… (első alkalommal a Python betöltése 2–5 másodperc lehet)'));
    window.PitonFut.debug(szerk.ertek(), bemenet.value).then(function (r) {
      debugGomb.disabled = false;
      futas = { steps: r.steps || [], error: r.error, output: r.output || '', truncated: r.truncated, index: 0 };
      kimenetKi(r);
      if (UI.parameter('lepes')) { futas.index = Math.min(futas.steps.length - 1, Math.max(0, Number(UI.parameter('lepes')) - 1)); if (!(futas.index >= 0)) { futas.index = 0; } }
      rajzol();
    }).catch(function (hiba) {
      debugGomb.disabled = false;
      eredmenyDoboz.textContent = '';
      eredmenyDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
    });
  }

  function rajzol() {
    eredmenyDoboz.textContent = '';
    if (!futas) { return; }
    if (!futas.steps.length) {
      eredmenyDoboz.appendChild(el('p', 'figyelem', 'A nyomkövetés nem rögzített lépést. ' + (futas.error ? 'A program már az elején hibával állt meg – nézd meg a hibaüzenetet feljebb.' : 'A program nem tartalmaz végrehajtható lépést.')));
      return;
    }
    var step = futas.steps[futas.index];
    var k = el('section', 'kartya');
    var fej = el('div', 'eredmeny-sor');
    fej.appendChild(el('h2', '', '🔎 Lépés ' + (futas.index + 1) + ' / ' + futas.steps.length));
    fej.lastChild.style.margin = '0';
    fej.lastChild.style.flex = '1 1 auto';
    var elozo = UI.btn('◀ Előző', 'btn btn-small btn-ghost');
    elozo.disabled = futas.index === 0;
    var kov = UI.btn('Következő ▶', 'btn btn-small btn-primary');
    kov.disabled = futas.index >= futas.steps.length - 1;
    var csuszka = el('input');
    csuszka.type = 'range';
    csuszka.min = '0';
    csuszka.max = String(futas.steps.length - 1);
    csuszka.value = String(futas.index);
    csuszka.setAttribute('aria-label', 'Lépés kiválasztása');
    csuszka.style.flex = '1 1 160px';
    csuszka.addEventListener('input', function () { futas.index = Number(csuszka.value); rajzol(); });
    elozo.addEventListener('click', function () { if (futas.index > 0) { futas.index -= 1; rajzol(); } });
    kov.addEventListener('click', function () { if (futas.index < futas.steps.length - 1) { futas.index += 1; rajzol(); } });
    fej.appendChild(elozo); fej.appendChild(kov);
    k.appendChild(fej);
    var csSor = el('div', 'eredmeny-sor');
    csSor.appendChild(csuszka);
    k.appendChild(csSor);
    k.appendChild(el('p', 'apro', 'A kiemelt sor következik végrehajtásra. A hívási lánc alulról felfelé: a legbelső (éppen futó) függvény elöl.'));

    var kodSorok = szerk.ertek().split('\n');
    var kodDoboz = el('div', 'viz-doboz');
    var mostSor = step.stack.length ? step.stack[step.stack.length - 1].line : step.line;
    var vizKod = el('pre', 'viz-kod');
    kodSorok.forEach(function (s, i) {
      var span = el('span', 'viz-sor' + (i + 1 === mostSor ? ' aktiv' : ''), String(i + 1).padStart(3, ' ') + ' | ' + s);
      vizKod.appendChild(span);
      vizKod.appendChild(document.createTextNode('\n'));
    });
    kodDoboz.appendChild(vizKod);
    k.appendChild(kodDoboz);

    k.appendChild(el('h3', '', 'Hívási lánc (call stack) és változók'));
    var racs = el('div', 'racs racs-3');
    var stack = step.stack.slice().reverse();
    stack.forEach(function (frame, idx) {
      var p = el('div', 'viz-panel');
      if (idx === 0) { p.style.borderColor = 'var(--blue)'; }
      p.appendChild(el('h3', '', (idx === 0 ? '▶ ' : '↳ ') + frame.func + ' · ' + frame.line + '. sor'));
      var v = el('div', 'viz-ertek');
      v.textContent = frame.vars.length ? frame.vars.map(function (x) { return x[0] + ' = ' + x[1] + '  (' + x[2] + ')'; }).join('\n') : '(nincs helyi változó)';
      p.appendChild(v);
      racs.appendChild(p);
    });
    k.appendChild(racs);

    if (futas.truncated) { k.appendChild(el('p', 'figyelem', 'A nyomkövetés 250 lépésnél megállt, hogy gyors maradjon. A lépések egy része nem látszik.')); }
    k.appendChild(el('h3', '', 'Kimenet a futás végén'));
    k.appendChild(el('pre', 'kod-blokk', futas.output === '' ? '(a program nem írt ki semmit)' : futas.output));
    if (futas.error) {
      k.appendChild(el('p', 'figyelem', 'A program hibával állt meg a nyomkövetés végén – a hiba részletei a fenti hibadobozban láthatók.'));
    }
    eredmenyDoboz.appendChild(k);
  }

  function futtat() {
    futGomb.disabled = true;
    allapotDoboz.textContent = '';
    eredmenyDoboz.textContent = '';
    eredmenyDoboz.appendChild(el('p', 'apro', 'Fut…'));
    window.PitonFut.run(szerk.ertek(), bemenet.value, { idokorlat: 3 }).then(function (r) {
      futGomb.disabled = false;
      eredmenyDoboz.textContent = '';
      kimenetKi(r);
      if (r.error) { eredmenyDoboz.appendChild(el('p', 'hibajelzes', 'A program hibával állt meg – a részletek feljebb.')); }
      else { eredmenyDoboz.appendChild(el('p', 'apro', 'Kimenet:')); eredmenyDoboz.appendChild(el('pre', 'kod-blokk', r.output === '' ? '(a program nem írt ki semmit)' : r.output)); }
    }).catch(function (hiba) {
      futGomb.disabled = false;
      eredmenyDoboz.textContent = '';
      eredmenyDoboz.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
    });
  }

  linkGomb.addEventListener('click', function () {
    if (!futas) { UI.toast('Előbb futtasd a nyomkövetést, hogy legyen mit megosztani!'); return; }
    var url = window.location.href.split('?')[0].split('#')[0] + '?kod=' + kodKi(szerk.ertek()) + '&lepes=' + (futas.index + 1);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(function () { UI.toast('Állapotlink a vágólapra másolva!'); }, function () { window.prompt('Másold ki az állapotlinket:', url); });
    } else {
      window.prompt('Másold ki az állapotlinket:', url);
    }
  });
  debugGomb.addEventListener('click', lepked);
  futGomb.addEventListener('click', futtat);

  if (UI.parameter('kod')) { lepked(); }
}());

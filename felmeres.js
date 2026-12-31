/* PitonPont – szintfelmérő: bizonyításalapú átugrás és tudástérkép. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var LECKÉK = window.PITON_LECKÉK || [];
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var F = T.felmeres;
  var valaszok = {};
  var index = 0;

  function lecke(fogalom) {
    for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].fogalom === fogalom) { return LECKÉK[i]; } }
    return null;
  }
  function fogalomNev(id) {
    for (var i = 0; i < T.fogalmak.length; i++) { if (T.fogalmak[i].id === id) { return T.fogalmak[i]; } }
    return { nev: id, angol: '' };
  }
  function ment() { N.ment(state); UI.frissitsSavat(state); }

  app.appendChild(UI.tanuloSav(state));
  var doboz = el('div');
  app.appendChild(doboz);

  function eleje() {
    doboz.textContent = '';
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '📝 Szintfelmérő'));
    k.appendChild(el('p', '', F.leiras));
    k.appendChild(el('p', 'apro', 'Nincs időkorlát és nincs pontozás: ez nem vizsga, hanem kiindulópont. Ha valamit nem tudsz, nyugodtan tippelj – a rossz válasz csak azt jelenti, hogy az a lecke hasznos lesz.'));
    var gomb = UI.btn('Kezdjük (' + F.kerdesek.length + ' kérdés)', 'btn btn-primary btn-nagy');
    gomb.addEventListener('click', function () { valaszok = {}; index = 0; kerdes(); });
    k.appendChild(gomb);
    doboz.appendChild(k);
  }

  function kerdes() {
    doboz.textContent = '';
    var q = F.kerdesek[index];
    var k = el('section', 'kartya');
    k.appendChild(el('p', 'apro', (index + 1) + ' / ' + F.kerdesek.length + ' kérdés · fogalom: ' + fogalomNev(q.fogalom).nev));
    var sav = el('div', 'eredmeny-sor');
    sav.appendChild(UI.pontSav(index, F.kerdesek.length));
    k.appendChild(sav);
    k.appendChild(el('h2', '', q.kerdes));
    if (q.kod) { k.appendChild(el('pre', 'kod-blokk', q.kod)); }
    var lista = el('div', 'valasz-lista');
    var gombok = [];
    q.valaszok.forEach(function (v, i) {
      var b = el('button', 'valasz-gomb', v);
      b.type = 'button';
      b.style.fontFamily = 'var(--mono)';
      b.addEventListener('click', function () {
        gombok.forEach(function (g, gi) {
          g.disabled = true;
          if (gi === q.jo) { g.classList.add('is-helyes'); }
          if (gi === i && i !== q.jo) { g.classList.add('is-hibas'); }
        });
        valaszok[q.id] = (i === q.jo);
        feedback.textContent = '';
        feedback.appendChild(el('p', i === q.jo ? 'siker' : 'figyelem', i === q.jo ? '✓ Helyes!' : 'A helyes válasz: „' + q.valaszok[q.jo] + '”. Ez a fogalom jó jelölt a tanulásra.'));
        var tovabb = UI.btn(index < F.kerdesek.length - 1 ? 'Következő kérdés →' : 'Eredmény megtekintése →', 'btn btn-primary');
        tovabb.addEventListener('click', function () { index += 1; if (index < F.kerdesek.length) { kerdes(); } else { eredmeny(); } });
        feedback.appendChild(tovabb);
        tovabb.focus();
      });
      gombok.push(b);
      lista.appendChild(b);
    });
    k.appendChild(lista);
    var feedback = el('div');
    feedback.setAttribute('aria-live', 'polite');
    k.appendChild(feedback);
    doboz.appendChild(k);
  }

  function eredmeny() {
    doboz.textContent = '';
    var fogalmakSz = {};
    F.kerdesek.forEach(function (q) {
      if (!fogalmakSz[q.fogalom]) { fogalmakSz[q.fogalom] = { osszes: 0, jo: 0 }; }
      fogalmakSz[q.fogalom].osszes += 1;
      if (valaszok[q.id]) { fogalmakSz[q.fogalom].jo += 1; }
    });
    var bizonyitott = [], gyakorlando = [];
    Object.keys(fogalmakSz).forEach(function (fid) {
      var c = fogalmakSz[fid];
      if (c.jo === c.osszes) {
        bizonyitott.push(fid);
        state.felmeres[fid] = true;
      } else {
        gyakorlando.push(fid);
        if (c.jo === 0 && state.felmeres[fid]) { delete state.felmeres[fid]; }
      }
    });
    ment();
    var k = el('section', 'kartya');
    k.appendChild(el('h2', '', '🗺️ A tudástérképed'));
    k.appendChild(el('p', '', 'Amit bizonyítottál, azt átugorhatod: a hozzá tartozó leckét a tanulási központ „Bizonyított” jelöléssel mutatja, és nem kell újra végigcsinálnod (de bármikor visszatérhetsz hozzá). Ami nem ment, onnan érdemes indulni.'));
    if (bizonyitott.length) {
      k.appendChild(el('h3', '', '✓ Bizonyított fogalmak (' + bizonyitott.length + ')'));
      var ul = el('ul', 'lista-tiszta');
      bizonyitott.forEach(function (fid) {
        var f = fogalomNev(fid);
        var l = lecke(fid);
        var li = el('li');
        li.appendChild(el('strong', '', f.nev));
        li.appendChild(document.createTextNode(' (' + f.angol + ') – '));
        if (l) {
          var next = l;
          var link = UI.link('Ugrás a következő leckére: ' + next.cim + ' →', 'leckek.html?l=' + encodeURIComponent(next.id), 'btn btn-small btn-ghost');
          li.appendChild(link);
        }
        ul.appendChild(li);
      });
      k.appendChild(ul);
    }
    if (gyakorlando.length) {
      k.appendChild(el('h3', '', '📚 Kezdjük ezekkel (' + gyakorlando.length + ')'));
      var ul2 = el('ul', 'lista-tiszta');
      gyakorlando.forEach(function (fid) {
        var f = fogalomNev(fid);
        var l = lecke(fid);
        var li = el('li');
        li.appendChild(el('strong', '', f.nev));
        li.appendChild(el('span', 'apro', ' (' + f.angol + ')'));
        if (l) {
          var a = UI.link('Lecke: ' + l.cim + ' →', 'leckek.html?l=' + encodeURIComponent(l.id), 'btn btn-small btn-primary');
          a.style.marginLeft = '8px';
          li.appendChild(a);
        }
        ul2.appendChild(li);
      });
      k.appendChild(ul2);
    }
    var sor = el('div', 'gomb-sor');
    var ujra = UI.btn('Szintfelmérő újra', 'btn btn-ghost');
    ujra.addEventListener('click', eleje);
    sor.appendChild(ujra);
    sor.appendChild(UI.link('Tanulási központ', 'tanul.html', 'btn btn-ghost'));
    if (gyakorlando.length) {
      var l0 = lecke(gyakorlando[0]);
      if (l0) { sor.appendChild(UI.link('Kezdem: ' + l0.cim + ' →', 'leckek.html?l=' + encodeURIComponent(l0.id), 'btn btn-primary')); }
    }
    k.appendChild(sor);
    doboz.appendChild(k);
  }

  if ((UI.parameter('ujra') || '') === '1') { eleje(); } else { eleje(); }
}());

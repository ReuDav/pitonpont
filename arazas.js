/* PitonPont – árazás: forintos csomagok, sötét minta nélkül. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var A = T.arazas;

  var racs = el('div', 'racs racs-4');
  A.terv.forEach(function (t) {
    var k = el('div', 'kartya ar-kartya' + (t.kiemelt ? ' is-kiemelt' : ''));
    if (t.kiemelt) { k.appendChild(el('span', 'ar-kiemelt-jelzo', 'Legnépszerűbb út')); }
    k.appendChild(el('h2', '', t.nev));
    k.appendChild(el('div', 'ar-szam', t.arSzoveg));
    k.appendChild(el('div', 'ar-periodus', t.periodus));
    k.appendChild(el('p', '', t.leiras));
    var ul = el('ul', 'ar-lista');
    t.tartalom.forEach(function (s) { ul.appendChild(el('li', '', s)); });
    k.appendChild(ul);
    if (t.id === 'ingyenes') {
      k.appendChild(UI.link('Kezdd ingyen, fiók nélkül →', 'leckek.html?l=elso-program', 'btn btn-primary btn-nagy'));
    } else if (t.id === 'iskola') {
      k.appendChild(UI.link('Ajánlatkérés a tanári oldalon →', 'tanar.html', 'btn btn-ghost btn-nagy'));
    } else {
      var b = UI.btn('Előjegyzés – fizetés nélkül', 'btn btn-primary btn-nagy');
      b.addEventListener('click', function () {
        b.textContent = '✓ Feljegyezve (nincs terhelés)';
        b.disabled = true;
        UI.toast('Előjegyzés feljegyezve. Fizetés még nincs bekötve, így semmilyen terhelés nem történt.');
      });
      k.appendChild(b);
    }
    racs.appendChild(k);
  });
  app.appendChild(racs);

  var ig = el('section', 'kartya');
  ig.appendChild(el('h2', '', '🛡️ Őszinte árazás – a mi ígéretünk'));
  ig.appendChild(el('p', '', A.elv));
  var ul = el('ul', 'lista-tiszta');
  A.igazsagok.forEach(function (s) { ul.appendChild(el('li', '', s)); });
  ig.appendChild(ul);
  app.appendChild(ig);

  var kerd = el('section', 'kartya kartya-szurke');
  kerd.appendChild(el('h2', '', 'Gyakori kérdések'));
  [['Kell kártyaadat a próbaidőszakhoz?', 'Nem. A próba kártyaadat nélkül indul, és nem vált át automatikusan fizetős csomagra.'],
   ['Mi van, ha egy hónap után abbahagyom?', 'A lemondás egy kattintás, a már kifizetett időszak végéig a hozzáférés megmarad. Nincs hűségidő és nincs büntetés.'],
   ['Mennyi marad ingyen?', 'Az elmélet, az első modulok interaktívan, a böngészős Python, a magyar hibaüzenetek, a napi gyakorlás és a hibabank. Az érettségi próbaérettségi és a tanári eszközök a fizetős rész.'],
   ['Miért nincs még fizetési oldal?', 'Mert nem akarunk látszatfizetést. Az előjegyzés csak jelzi a szándékot; a fizetést a tanulóknak szóló visszajelzések után kötjük be.'],
   ['Kapok számlát?', 'Iskolai és egyéni vásárlásnál is igen, a számlázás a fizetési rendszer bekötésekor indul.']].forEach(function (q) {
    var d = el('details');
    d.appendChild(el('summary', '', q[0]));
    d.appendChild(el('p', '', q[1]));
    kerd.appendChild(d);
  });
  app.appendChild(kerd);
}());

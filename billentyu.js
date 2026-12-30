/* PitonPont – J csomag: billentyűzetes interakció azonnali.
   Ha a felhasználó billentyűzettel dolgozik, a html.billentyu osztály addig él,
   amíg a következő egér- vagy érintéses művelet el nem indul. Ilyenkor a
   styles.css kikapcsolja az átmeneteket és az animációkat. */
(function () {
  'use strict';

  var root = document.documentElement;
  var timer = null;

  function billentyuzet() {
    root.classList.add('billentyu');
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { root.classList.remove('billentyu'); }, 2500);
  }

  function mutato() {
    if (root.classList.contains('billentyu')) { root.classList.remove('billentyu'); }
  }

  window.addEventListener('keydown', function (event) {
    var key = event.key;
    if (key === 'Tab' || key === 'Enter' || key === ' ' || key === 'Escape' ||
        key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      billentyuzet();
    }
  }, true);

  window.addEventListener('pointerdown', mutato, true);
})();

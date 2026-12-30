/* PitonPont – E csomag: ugyanaz az elem nő ki részletté.
   A rejtett elemet a saját helyén, a saját magasságából nyitja ki (220 ms, ease-out).
   Csökkentett mozgásnál vagy régebbi böngészőnél nincs animáció: az elem azonnal látszik. */
(function () {
  'use strict';

  function lassit() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function nyit(el) {
    if (!el || lassit() || typeof el.animate !== 'function') { return; }
    var h = el.scrollHeight;
    if (!h) { return; }
    el.animate([
      { height: '0px', opacity: 0, overflow: 'hidden' },
      { height: h + 'px', opacity: 1, overflow: 'hidden' }
    ], { duration: 220, easing: 'cubic-bezier(.22, .61, .36, 1)' });
  }

  window.pitonNyit = nyit;
})();

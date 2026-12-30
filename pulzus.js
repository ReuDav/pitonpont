/* PitonPont – B csomag: egyszeri pulzálás sikeres művelet megerősítésére.
   A mozgást a styles.css .piton-pulz szabálya adja; csökkentett mozgásnál azonnali. */
(function () {
  'use strict';

  function pulz(el) {
    if (!el || !el.classList) { return; }
    el.classList.remove('piton-pulz');
    /* Újrakényszerítjük az animációt, ha a művelet gyorsan ismétlődik. */
    void el.offsetWidth;
    el.classList.add('piton-pulz');
  }

  window.pitonPulz = pulz;
})();

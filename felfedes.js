/* PitonPont – D/R8 csomag: maszkos felfedés
   A [data-felfedes] elemek a html.felfedes osztálytól rejtettek (clip-path maszk),
   és amikor a nézetbe érnek, kitakaródnak. Csökkentett mozgásnál minden azonnal látszik.
   R8: a láthatóságot getBoundingClientRect adja (a clip-path nem takarja el az
   IntersectionObserver elől), így a maszkolt elem is mindig felfedődik. */
(function () {
  'use strict';

  var root = document.documentElement;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }

  root.classList.add('felfedes');

  function kesz(el) {
    el.classList.add('is-kesz');
  }

  function figyel(el) {
    var puffer = 0;
    el.addEventListener('transitionend', function onEnd(event) {
      if (event.target !== el || event.propertyName !== 'clip-path') { return; }
      el.removeEventListener('transitionend', onEnd);
      if (puffer) { clearTimeout(puffer); }
      kesz(el);
    });
    /* Biztonsági háló, ha a transitionend kimarad (pl. háttérfül, rövidített mozgás). */
    puffer = setTimeout(function () { kesz(el); }, 900);
  }

  function start() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-felfedes]'));
    if (!items.length) {
      root.classList.remove('felfedes');
      return;
    }

    function lathato(el) {
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      return r.top < vh * 0.94 && r.bottom > 0;
    }

    var figyelt = false;
    function ellenoriz() {
      figyelt = false;
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        if (el.classList.contains('is-latva')) { continue; }
        if (lathato(el)) {
          el.classList.add('is-latva');
          figyel(el);
        }
      }
    }
    function jelzes() {
      if (figyelt) { return; }
      figyelt = true;
      if (window.requestAnimationFrame) { window.requestAnimationFrame(ellenoriz); } else { ellenoriz(); }
    }

    window.addEventListener('scroll', jelzes, { passive: true });
    window.addEventListener('resize', jelzes);
    /* Ha a görgetés hirtelen ugrik (horgony), a következő képkockán már felfedünk. */
    window.addEventListener('hashchange', jelzes);
    ellenoriz();
    setTimeout(ellenoriz, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

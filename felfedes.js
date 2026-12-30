/* PitonPont – D csomag: maszkos felfedés
   A [data-felfedes] elemek a html.felfedes osztálytól rejtettek (clip-path maszk),
   és amikor a nézetbe érnek, kitakaródnak. Csökkentett mozgásnál minden azonnal látszik. */
(function () {
  'use strict';

  var root = document.documentElement;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
  if (!('IntersectionObserver' in window)) { return; }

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
    /* Biztonsági háló, ha a transitionend kimarad (pl. háttérfület). */
    puffer = setTimeout(function () { kesz(el); }, 700);
  }

  function start() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-felfedes]'));
    if (!items.length) {
      root.classList.remove('felfedes');
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        var el = entry.target;
        io.unobserve(el);
        el.classList.add('is-latva');
        figyel(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    items.forEach(function (item) { io.observe(item); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

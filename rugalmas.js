/* PitonPont – K csomag: ellenállásos túlnyúlás (rubber-band).
   A mobil menü és a fordító interaktív input sávja fogantyúval húzható.
   Húzás közben a mozgás ellenállással követi az ujjat (a túlnyúlás legfeljebb
   a húzás töredéke), elengedéskor az elem visszaugrik a helyére.
   A menüt erősebb lehúzásra bezárja. Egérrel is működik. */
(function () {
  'use strict';

  function lassit() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function fogantyutKeszit(el, cls) {
    var h = document.createElement('span');
    h.className = 'huzo ' + cls;
    h.setAttribute('aria-hidden', 'true');
    el.insertBefore(h, el.firstChild);
    return h;
  }

  function huzas(el, handle, opts) {
    var dragging = false;
    var startY = 0;
    var dy = 0;

    function lep(e) {
      if (!dragging) { return; }
      dy = e.clientY - startY;
      var y = opts.resist(dy);
      el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    }

    function elenged() {
      if (!dragging) { return; }
      dragging = false;
      el.classList.remove('is-huzva');
      el.style.transform = '';
      if (opts.onRelease) { opts.onRelease(dy); }
    }

    handle.addEventListener('pointerdown', function (e) {
      if (opts.only && !opts.only()) { return; }
      dragging = true;
      startY = e.clientY;
      dy = 0;
      el.classList.add('is-huzva');
      try { handle.setPointerCapture(e.pointerId); } catch (error) { /* régebbi böngésző */ }
      e.preventDefault();
    });
    handle.addEventListener('pointermove', lep);
    handle.addEventListener('pointerup', elenged);
    handle.addEventListener('pointercancel', elenged);
  }

  function initMenu() {
    var nav = document.getElementById('site-nav');
    var toggle = document.querySelector('.nav-toggle');
    if (!nav || !toggle) { return; }
    var handle = fogantyutKeszit(nav, 'nav-huzo');
    huzas(nav, handle, {
      only: function () { return window.innerWidth <= 860; },
      resist: function (dy) {
        var y = dy > 0 ? dy * 0.45 : dy * 0.2;
        return Math.max(-36, Math.min(140, y));
      },
      onRelease: function (dy) {
        if (dy > 84 && nav.classList.contains('is-open')) { toggle.click(); }
      }
    });
  }

  function initLiveInput() {
    var bar = document.getElementById('fd-live-input');
    if (!bar) { return; }
    var handle = fogantyutKeszit(bar, 'fd-live-huzo');
    huzas(bar, handle, {
      resist: function (dy) {
        var y = dy * 0.35;
        return Math.max(-22, Math.min(30, y));
      }
    });
    /* Csökkentett mozgásnál a visszaugrás is azonnali. */
    if (lassit()) { bar.classList.add('is-azonnal'); }
  }

  initMenu();
  initLiveInput();
})();

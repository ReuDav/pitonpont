/* PitonPont – mobil gyorsgomb: kompakt Futtatás / Ellenőrzés gomb a nézet alján.
   Csak akkor jelenik meg, ha a szerkesztő látszik, és a saját gombsora kigördült a nézetből. */
(function () {
  'use strict';

  var PAGES = [
    { actions: '.fd-actions', editor: '.fd-editor', source: 'fd-run' },
    { actions: '.ch-actions', editor: '.ch-editor', source: 'check-btn' }
  ];

  function init(cfg) {
    var editor = document.querySelector(cfg.editor);
    var actions = document.querySelector(cfg.actions);
    var source = document.getElementById(cfg.source);
    if (!editor || !actions || !source) { return; }

    /* R5: ha a saját gombsor ragadós (a nézet alján marad), nincs szükség
       külön lebegő gombra – az csak duplázná a műveletet. */
    try {
      if (window.getComputedStyle(actions).position === 'sticky') { return; }
    } catch (e) { /* marad a régi mûködés */ }

    var dock = document.createElement('button');
    dock.type = 'button';
    dock.className = 'btn btn-primary mobil-akcio';
    document.body.appendChild(dock);

    /* A gomb felirata és letiltott állapota kövesse az eredeti gombét. */
    function sync() {
      var text = source.textContent.replace(/\s+/g, ' ').trim();
      if (text && dock.textContent !== text) { dock.textContent = text; }
      if (dock.disabled !== source.disabled) { dock.disabled = source.disabled; }
    }
    sync();
    if (typeof MutationObserver === 'function') {
      new MutationObserver(sync).observe(source, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['disabled']
      });
    }

    dock.addEventListener('click', function () {
      if (!source.disabled) { source.click(); }
    });

    function measure() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var e = editor.getBoundingClientRect();
      var a = actions.getBoundingClientRect();
      var editorVisible = e.bottom > 0 && e.top < vh;
      var actionsVisible = a.bottom > 0 && a.top < vh;
      dock.classList.toggle('is-on', editorVisible && !actionsVisible);
    }

    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    measure();
  }

  for (var i = 0; i < PAGES.length; i++) {
    if (document.querySelector(PAGES[i].actions)) { init(PAGES[i]); break; }
  }
})();

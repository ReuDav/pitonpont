/* PitonPont – világos és sötét téma.
   Alapértelmezés: a rendszer (System) beállítása. A választás a böngésző
   tárolójában marad meg (localStorage). A gomb kattintásra vált:
   Rendszer → Világos → Sötét → Rendszer. */
(function () {
  'use strict';

  var KEY = 'pitonpont-theme';
  var LABELS = { system: 'Rendszer', light: 'Világos', dark: 'Sötét' };
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var setting = readSetting();

  function readSetting() {
    try {
      var value = window.localStorage.getItem(KEY);
      return (value === 'light' || value === 'dark') ? value : 'system';
    } catch (error) {
      return 'system';
    }
  }

  function resolved() {
    if (setting === 'dark') { return 'dark'; }
    if (setting === 'light') { return 'light'; }
    return (mq && mq.matches) ? 'dark' : 'light';
  }

  function updateButtons() {
    document.documentElement.setAttribute('data-theme-mode', setting);
    var next = setting === 'system' ? 'Világos' : setting === 'light' ? 'Sötét' : 'Rendszer';
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('data-mode', setting);
      btn.setAttribute('aria-label', 'Téma: ' + LABELS[setting] + '. Kattintásra: ' + next + '.');
      btn.setAttribute('title', 'Téma: ' + LABELS[setting] + ' (kattintásra: ' + next + ')');
    });
  }

  function apply() {
    var mode = resolved();
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
    updateButtons();
  }

  function cycle() {
    setting = setting === 'system' ? 'light' : setting === 'light' ? 'dark' : 'system';
    try {
      window.localStorage.setItem(KEY, setting);
    } catch (error) { /* privát mód: csak most érvényes */ }
    apply();
  }

  apply();

  if (mq) {
    var onChange = function () {
      if (setting === 'system') { apply(); }
    };
    if (mq.addEventListener) { mq.addEventListener('change', onChange); }
    else if (mq.addListener) { mq.addListener(onChange); }
  }

  // Ha egy másik lapon váltanak témát, ez a lap is kövesse.
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY) { return; }
    setting = readSetting();
    apply();
  });

  function enhance() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.addEventListener('click', cycle);
    });
    updateButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhance);
  } else {
    enhance();
  }
}());

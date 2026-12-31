/* PitonPont – offline PWA: a szolgáltatásmunkás regisztrálása (csak https és helyi fejlesztői cím alatt). */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) { return; }
  window.addEventListener('load', function () {
    var host = window.location.hostname;
    var jo = window.location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (!jo) { return; }
    navigator.serviceWorker.register('sw.js').catch(function () { /* offline gyorsítótár nélkül is működik az oldal */ });
  });
}());

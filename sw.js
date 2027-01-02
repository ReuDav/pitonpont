/* PitonPont – szolgáltatásmunkás (offline iskolai gépekhez).
   Hálózat először (hogy a frissítések azonnal megjöjjenek), gyorsítótár tartalék.
   A Pyodide motor és az adatfájlok nagyok: ezek cache-first módon tárolódnak. */
'use strict';
var CACHE = 'pitonpont-v9';
var SHELL = [
  './', 'index.html', 'tanul.html', 'leckek.html', 'erettsegi.html', 'ismetles.html', 'felmeres.html',
  'debugger.html', 'tanul.html', 'projektek.html', 'galeria.html', 'tanar.html', 'tutor.html', 'oklevel.html',
  'styles.css', 'tanulas.css', 'theme.js', 'pwa.js', 'tananyag.js', 'leckek-alapok.js', 'leckek-halado.js',
  'tanulo.js', 'hiba-magyar.js', 'ertekelo.js', 'tanulas-ui.js', 'kod-szerkeszto.js', 'futtato.js',
  'tanul-worker.js', 'tanulas.py', 'tutor.js', 'lecke.js', 'tanul.js', 'favicon.svg',
  'gyakorlas.html', 'gyakorlas.js', 'gyakorlas-mag.js', 'vizsga.html', 'vizsga.js', 'vizsga.css',
  'edge-blokkol.js', 'api-kliens.js', 'fiok.js', 'tanar-szerver.js',
  'nav.js', 'kereses-index.js', '404.html'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (url) {
      return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* egy hiányzó fájl ne törje az installt */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (kulcsok) {
    return Promise.all(kulcsok.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') { return; }
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) { return; }
  var nagy = url.pathname.indexOf('vendor/pyodide/') !== -1 || url.pathname.indexOf('adatok/') !== -1;
  if (nagy) {
    event.respondWith(caches.match(req).then(function (talalat) {
      if (talalat) { return talalat; }
      return fetch(req).then(function (valasz) {
        if (valasz && valasz.ok) {
          var masolat = valasz.clone();
          caches.open(CACHE).then(function (c) { c.put(req, masolat); });
        }
        return valasz;
      });
    }));
    return;
  }
  event.respondWith(fetch(req).then(function (valasz) {
    if (valasz && valasz.ok) {
      var masolat = valasz.clone();
      caches.open(CACHE).then(function (c) { c.put(req, masolat); });
    }
    return valasz;
  }).catch(function () {
    return caches.match(req).then(function (talalat) {
      return talalat || caches.match('tanul.html') || new Response('Offline mód: ez az oldal még nincs a gyorsítótárban.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    });
  }));
});

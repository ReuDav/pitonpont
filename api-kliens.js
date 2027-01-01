/* PitonPont – API-kliens a szerveres backendhez (api.pithon.hu).
   Cookie-alapú session (credentials: include) + CSRF token minden módosító kéréshez.
   Ha a szerver nem érhető el, a hívás elutasított Promise-szal tér vissza
   (code: 'network'), és a felület helyi módban tovább működik. */
(function (root) {
  'use strict';

  function alapUrl() {
    var b = root.PITON_API_BASE || 'https://api.pithon.hu';
    return String(b).replace(/\/+$/, '');
  }

  var csrf = '';

  function parseValasz(res) {
    return res.text().then(function (szoveg) {
      var adat = null;
      try { adat = szoveg ? JSON.parse(szoveg) : null; } catch (e) { adat = null; }
      if (!res.ok) {
        var hiba = new Error((adat && adat.hiba) || ('Szerverhiba (' + res.status + ')'));
        hiba.status = res.status;
        hiba.code = (adat && adat.code) || 'http_' + res.status;
        throw hiba;
      }
      if (adat && adat.csrf_token) { csrf = adat.csrf_token; }
      return adat;
    });
  }

  function fetchBiztos(url, opciok) {
    return root.fetch(url, opciok).catch(function () {
      var e = new Error('A szerver (api.pithon.hu) most nem érhető el. Ellenőrizd az internetkapcsolatot, vagy használd tovább a böngésződben mentett haladást.');
      e.code = 'network';
      e.status = 0;
      throw e;
    });
  }

  function csrfBiztos() {
    if (csrf) { return Promise.resolve(csrf); }
    return fetchBiztos(alapUrl() + '/auth/csrf', { method: 'GET', credentials: 'include' }).then(function (d) {
      csrf = (d && d.csrf_token) || '';
      return csrf;
    });
  }

  function keres(method, path, body) {
    var mutato = method !== 'GET' && method !== 'HEAD';
    var elokesz = mutato ? csrfBiztos() : Promise.resolve(csrf);
    return elokesz.then(function () {
      var fej = {};
      var opciok = { method: method, credentials: 'include', headers: fej };
      if (body !== undefined && body !== null) {
        fej['Content-Type'] = 'application/json';
        opciok.body = JSON.stringify(body);
      }
      if (mutato && csrf) { fej['X-CSRF-Token'] = csrf; }
      return fetchBiztos(alapUrl() + path, opciok);
    }).then(parseValasz);
  }

  /* CSV letöltés (tanári export) – szövegként adja vissza. */
  function csv(path) {
    return fetchBiztos(alapUrl() + path, { method: 'GET', credentials: 'include' }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          var adat = null;
          try { adat = JSON.parse(t); } catch (e) { adat = null; }
          var e = new Error((adat && adat.hiba) || ('Szerverhiba (' + res.status + ')'));
          e.status = res.status;
          e.code = (adat && adat.code) || 'http_' + res.status;
          throw e;
        });
      }
      return res.text();
    }).catch(function (e) {
      if (e && e.code) { throw e; }
      var n = new Error('A szerver most nem érhető el.');
      n.code = 'network';
      throw n;
    });
  }

  root.PitonApi = {
    alapUrl: alapUrl,
    csrf: function () { return csrf; },
    csrfFrissit: csrfBiztos,
    keres: keres,
    get: function (p) { return keres('GET', p); },
    post: function (p, b) { return keres('POST', p, b || {}); },
    put: function (p, b) { return keres('PUT', p, b || {}); },
    csv: csv,
    me: function () { return keres('GET', '/auth/me'); },
    login: function (u, p) { return keres('POST', '/auth/login', { username: u, password: p }); },
    logout: function () { return keres('POST', '/auth/logout', {}); },
    jelszoCsere: function (current, uj) { return keres('POST', '/auth/password', { current: current, new: uj }); }
  };
}(typeof window !== 'undefined' ? window : this));

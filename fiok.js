/* PitonPont – iskolai fiók panel a Tanulási központban.
   Belépés a tanár által generált fiókkal, kötelező jelszócsere első belépéskor,
   haladás mentése a szerverre (api.pithon.hu). Kijelentkezve minden a böngészőben
   mentett haladással működik tovább. */
(function () {
  'use strict';
  var UI = window.PitonUI, N = window.PitonTanulo, Api = window.PitonApi;
  if (!UI || !N || !Api) { return; }
  var app = document.getElementById('app');
  if (!app) { return; }
  var el = UI.el;

  var panel = el('section', 'kartya');
  panel.id = 'fiok-panel';
  app.insertBefore(panel, app.firstChild);

  var currentUser = null;
  var syncTimer = null;
  var syncAllapot = '';

  function input(tipus, placeholder, cimke) {
    var i = el('input');
    i.type = tipus;
    i.placeholder = placeholder || '';
    i.setAttribute('aria-label', cimke || placeholder || '');
    i.autocomplete = tipus === 'password' ? 'current-password' : 'username';
    i.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);flex:1 1 160px;max-width:100%;';
    return i;
  }

  function gomb(text, cls, fn) {
    var b = UI.btn(text, cls || 'btn btn-primary');
    b.addEventListener('click', fn);
    return b;
  }

  function hibauzenet(doboz, szoveg) {
    doboz.textContent = '';
    doboz.appendChild(el('p', 'hibajelzes', szoveg));
  }

  /* ---------- Haladás összeállítása a szervernek ---------- */
  function osszeallit(st) {
    var solved = {};
    var topics = {};
    Object.keys(st.feladatok || {}).forEach(function (id) {
      var f = st.feladatok[id] || {};
      var tema = f.tagek && f.tagek.tema;
      if (tema) {
        topics[tema] = topics[tema] || { ok: 0, total: 0 };
        topics[tema].total += 1;
        if (f.megoldva) { topics[tema].ok += 1; }
      }
      if (f.megoldva) { solved[id] = true; }
    });
    var pos = st.beallitasok && st.beallitasok.last_position;
    if (pos && typeof pos === 'object') {
      pos = [pos.oldal, pos.lecke, pos.lepes ? (pos.lepes + '. lépés') : ''].filter(Boolean).join(' · ');
    }
    return {
      xp: Number(st.xp) || 0,
      solved: solved,
      topics: topics,
      last_position: pos || '',
      leckek: Object.keys(st.leckek || {}).length,
      datum: N.mai()
    };
  }

  function pozicio() {
    var oldal = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
    var st = N.betolt();
    if (oldal === 'leckek') {
      var l = UI.parameter('l') || '';
      return { oldal: 'leckek', lecke: l, lepes: l && st.leckek[l] ? (st.leckek[l].lepes || 0) : 0 };
    }
    return { oldal: oldal };
  }

  function szinkronMent() {
    if (!currentUser || currentUser.must_change_password) { return Promise.resolve(); }
    var st = N.betolt();
    return Api.put('/student/progress', { data: osszeallit(st) }).then(function () {
      syncAllapot = 'Mentve a fiókba: ' + new Date().toLocaleTimeString('hu-HU');
      frissitAllapot();
    }).catch(function (e) {
      syncAllapot = 'A fiókba mentés most nem sikerült: ' + e.message;
      frissitAllapot();
    });
  }

  function frissitAllapot() {
    var node = document.getElementById('fiok-sync-allapot');
    if (node) { node.textContent = syncAllapot; }
  }

  var eredetiMent = N.ment;
  N.ment = function (st, taro) {
    try {
      if (st && st.beallitasok) { st.beallitasok.last_position = pozicio(); }
    } catch (e) { /* és */ }
    var ok = eredetiMent.apply(this, arguments);
    if (!taro && currentUser && !currentUser.must_change_password) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(szinkronMent, 4000);
    }
    return ok;
  };

  /* ---------- Nézetek ---------- */
  function rajzBejelentkezes() {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '🔑 Iskolai fiók'));
    panel.appendChild(el('p', '', 'A fiókot a tanár hozza létre: felhasználónévvel és egyszer használatos ideiglenes jelszóval. Fiók nélkül is tanulhatsz – a haladásod a böngésződben marad.'));
    var sor = el('div', 'gomb-sor');
    var u = input('text', 'Felhasználónév', 'Felhasználónév');
    u.autocomplete = 'username';
    var p = input('password', 'Jelszó', 'Jelszó');
    var b = gomb('Belépés', 'btn btn-primary', function () {
      hibauzenet(doboz, '');
      b.disabled = true;
      Api.login(u.value.trim(), p.value).then(function (d) {
        currentUser = d.user;
        if (currentUser.must_change_password) { rajzJelszoCsere(); }
        else { belepesUtani(); }
      }).catch(function (e) {
        b.disabled = false;
        hibauzenet(doboz, e.message);
      });
    });
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') { b.click(); } });
    sor.appendChild(u);
    sor.appendChild(p);
    sor.appendChild(b);
    panel.appendChild(sor);
    var doboz = el('div');
    panel.appendChild(doboz);
    panel.appendChild(el('p', 'apro', 'A szerver címe: ' + Api.alapUrl() + ' – a belépés csak HTTPS-en és engedélyezett oldalról működik.'));
  }

  function rajzJelszoCsere() {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '🔒 Új jelszó megadása'));
    panel.appendChild(el('p', 'figyelem', 'Első belépéskor kötelező megváltoztatnod az ideiglenes jelszót. Amíg nem teszed meg, semmi mást nem érhetsz el.'));
    var sor = el('div', 'gomb-sor');
    var most = input('password', 'Jelenlegi (ideiglenes) jelszó', 'Jelenlegi jelszó');
    var uj = input('password', 'Új jelszó (legalább 8 karakter)', 'Új jelszó');
    var uj2 = input('password', 'Új jelszó újra', 'Új jelszó újra');
    uj.autocomplete = 'new-password';
    uj2.autocomplete = 'new-password';
    var b = gomb('Jelszó megváltoztatása', 'btn btn-primary', function () {
      if (uj.value !== uj2.value) { hibauzenet(doboz, 'A két új jelszó nem egyezik.'); return; }
      b.disabled = true;
      Api.jelszoCsere(most.value, uj.value).then(function (d) {
        currentUser = d.user || currentUser;
        if (currentUser) { currentUser.must_change_password = false; }
        belepesUtani();
      }).catch(function (e) {
        b.disabled = false;
        hibauzenet(doboz, e.message);
      });
    });
    sor.appendChild(most);
    sor.appendChild(uj);
    sor.appendChild(uj2);
    sor.appendChild(b);
    panel.appendChild(sor);
    var doboz = el('div');
    panel.appendChild(doboz);
    var kilep = gomb('Kijelentkezés', 'btn btn-small btn-ghost', function () {
      Api.logout().catch(function () { /* és */ }).then(function () { currentUser = null; rajzBejelentkezes(); });
    });
    panel.appendChild(kilep);
  }

  function belepesUtani() {
    var st = N.betolt();
    var ures = !st.xp && !Object.keys(st.leckek || {}).length && !Object.keys(st.feladatok || {}).length && !st.nev;
    if (!ures) {
      rajzFiok();
      szinkronMent();
      return;
    }
    // Új gépen: ha a szerveren van mentett haladás, betöltjük.
    Api.get('/student/progress').then(function (d) {
      if (d && d.data) {
        var srv = d.data;
        var uj = N.betolt();
        uj.xp = Number(srv.xp) || 0;
        Object.keys(srv.solved || {}).forEach(function (id) {
          uj.feladatok[id] = uj.feladatok[id] || { megoldva: true, probalkozasok: 1, legjobbReszpont: 1 };
          uj.feladatok[id].megoldva = true;
        });
        if (srv.last_position) { uj.beallitasok.last_position = srv.last_position; }
        eredetiMent(uj);
        location.reload();
      } else {
        rajzFiok();
        szinkronMent();
      }
    }).catch(function () {
      rajzFiok();
    });
  }

  function rajzFiok() {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '🔑 Iskolai fiók'));
    var sor = el('div', 'cimke-sor');
    sor.appendChild(UI.cimke('Belépve: ' + (currentUser.name || currentUser.username), 'cimke-jo'));
    sor.appendChild(UI.cimke('Felhasználónév: ' + currentUser.username));
    if (currentUser.role !== 'student') { sor.appendChild(UI.cimke('Szerepkör: ' + currentUser.role)); }
    panel.appendChild(sor);
    var gs = el('div', 'gomb-sor');
    gs.appendChild(gomb('💾 Haladás mentése a fiókba', 'btn btn-primary', function () { syncAllapot = 'Mentés…'; frissitAllapot(); szinkronMent(); }));
    gs.appendChild(UI.link('🎯 Differenciáló gyakorlás', 'gyakorlas.html', 'btn btn-ghost'));
    gs.appendChild(UI.link('📝 Számonkérés', 'vizsga.html', 'btn btn-ghost'));
    gs.appendChild(gomb('Kijelentkezés', 'btn btn-ghost', function () {
      Api.logout().catch(function () { /* és */ }).then(function () { currentUser = null; syncAllapot = ''; rajzBejelentkezes(); });
    }));
    panel.appendChild(gs);
    var allapot = el('p', 'apro', syncAllapot || 'A haladásod automatikusan mentődik a fiókba, amikor tanulsz.');
    allapot.id = 'fiok-sync-allapot';
    panel.appendChild(allapot);
    if (currentUser.role !== 'student') {
      panel.appendChild(el('p', 'apro', 'Tanárként a szerveres osztálykezelés a Tanár oldalon érhető el.'));
    }
  }

  document.addEventListener('DOMContentLoaded', function () { /* az app már kész */ });
  Api.me().then(function (d) {
    if (d && d.user) {
      currentUser = d.user;
      if (currentUser.must_change_password) { rajzJelszoCsere(); }
      else { rajzFiok(); }
    } else {
      rajzBejelentkezes();
    }
  }).catch(function () {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '🔑 Iskolai fiók'));
    panel.appendChild(el('p', 'apro', 'A szerveres fiók (api.pithon.hu) most nem érhető el. Addig minden a böngésződben mentett haladással működik.'));
  });
}());

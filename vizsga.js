/* PitonPont – számonkérés kliens.
   Egy kérdés egyszerre, visszalépés nélkül; minden válasz azonnal a szerverre megy
   (automatikus mentés), szívverés 15 másodpercenként, fókuszvesztés-naplózás,
   beillesztés/másolás/jobb klikk tiltása, vízjel a diák nevével és az idővel.
   A helyes válasz és a pontszám a szerveren marad; a diák csak a saját, közzétett
   eredményét látja. */
(function () {
  'use strict';
  var UI = window.PitonUI, Api = window.PitonApi;
  if (!UI || !Api) { return; }
  var el = UI.el;
  var app = document.getElementById('app');
  if (!app) { return; }

  var ESZKOZ_KULCS = 'pitonpont-eszkoz-v1';
  function eszkozId() {
    var id = '';
    try { id = localStorage.getItem(ESZKOZ_KULCS) || ''; } catch (e) { id = ''; }
    if (!id) {
      id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem(ESZKOZ_KULCS, id); } catch (e) { /* és */ }
    }
    return id;
  }

  var user = null;
  var stateModel = null;
  var clockTimer = null;
  var heartbeatTimer = null;
  var totalDeadline = 0;
  var questionDeadline = 0;
  var kuldFolyamatban = false;
  var kijelolt = null;
  var utolsoFokuszEsemeny = 0;
  var vizsgaDoboz = null;
  var figyelmeztetesDoboz = null;
  var vizjelDoboz = null;
  var vizjelIdo = '';
  var kilepesFigyelo = null;

  function input(tipus, placeholder, cimke) {
    var i = el('input');
    i.type = tipus;
    i.placeholder = placeholder || '';
    i.setAttribute('aria-label', cimke || placeholder || '');
    if (window.PitonUI) {
      i.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);flex:1 1 160px;max-width:100%;';
    }
    return i;
  }
  function gomb(text, cls, fn) {
    var b = UI.btn(text, cls || 'btn btn-primary');
    b.addEventListener('click', fn);
    return b;
  }
  function idoFormaz(mp) {
    mp = Math.max(0, Math.floor(Number(mp) || 0));
    var p = Math.floor(mp / 60), s = mp % 60;
    return (p < 10 ? '0' : '') + p + ':' + (s < 10 ? '0' : '') + s;
  }

  function takarit() {
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (kilepesFigyelo) {
      window.removeEventListener('blur', kilepesFigyelo.blur);
      window.removeEventListener('focus', kilepesFigyelo.focus);
      document.removeEventListener('visibilitychange', kilepesFigyelo.vis);
      kilepesFigyelo = null;
    }
    if (vizsgaDoboz) {
      vizsgaDoboz.removeEventListener('copy', tiltCopy);
      vizsgaDoboz.removeEventListener('paste', tiltPaste);
      vizsgaDoboz.removeEventListener('contextmenu', tiltContext);
    }
    vizsgaDoboz = null;
    if (vizjelDoboz && vizjelDoboz.parentNode) { vizjelDoboz.parentNode.removeChild(vizjelDoboz); }
    vizjelDoboz = null;
  }

  function tiltCopy(e) {
    if (!vizsgaAktiv()) { return; }
    e.preventDefault();
    esemeny('copy_attempt');
  }
  function tiltPaste(e) {
    if (!vizsgaAktiv()) { return; }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      e.preventDefault();
      esemeny('paste_attempt');
    }
  }
  function tiltContext(e) {
    if (!vizsgaAktiv()) { return; }
    e.preventDefault();
    esemeny('contextmenu_attempt');
  }
  function vizsgaAktiv() {
    return stateModel && stateModel.session && stateModel.session.status === 'in_progress';
  }

  function esemeny(tipus) {
    if (!stateModel || !stateModel.session) { return; }
    var sid = stateModel.session.id;
    var most = Date.now();
    if ((tipus === 'blur' || tipus === 'visibility_hidden') && most - utolsoFokuszEsemeny < 700) { return; }
    if (tipus === 'blur' || tipus === 'visibility_hidden') { utolsoFokuszEsemeny = most; }
    Api.post('/student/exams/sessions/' + sid + '/event', { type: tipus }).then(function (d) {
      if (!d || !d.logged) { return; }
      if (d.closed) {
        lezarvaKepernyo('A számonkérés automatikusan lezárult, mert többször elhagytad a fület. A eddigi válaszaidat a rendszer értékelte.');
        return;
      }
      if (d.warning && d.warning_text) {
        figyelmeztetes(d.warning_text);
      }
    }).catch(function () { /* az esemény naplózása nem akaszthatja meg a vizsgát */ });
  }

  function figyelmeztetes(szoveg) {
    if (!vizsgaDoboz) { return; }
    if (!figyelmeztetesDoboz) {
      figyelmeztetesDoboz = el('div', 'vizsga-figyelmeztetes');
      figyelmeztetesDoboz.setAttribute('role', 'alert');
      vizsgaDoboz.insertBefore(figyelmeztetesDoboz, vizsgaDoboz.firstChild);
    }
    figyelmeztetesDoboz.textContent = '⚠ ' + szoveg;
  }

  function vizjelKeszit(nev) {
    if (vizjelDoboz && vizjelDoboz.parentNode) { vizjelDoboz.parentNode.removeChild(vizjelDoboz); }
    vizjelDoboz = el('div', 'vizsga-vizjel');
    vizjelDoboz.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 30; i++) {
      vizjelDoboz.appendChild(el('span', '', nev + ' · ' + vizjelIdo));
    }
    document.body.appendChild(vizjelDoboz);
  }
  function vizjelFrissit() {
    if (!vizjelDoboz) { return; }
    var d = new Date();
    vizjelIdo = d.toLocaleTimeString('hu-HU');
    Array.prototype.forEach.call(vizjelDoboz.children, function (s) {
      s.textContent = (user ? (user.name || user.username) : '') + ' · ' + vizjelIdo;
    });
  }

  /* ---------- Képernyők ---------- */
  function torol() {
    app.textContent = '';
    app.appendChild(UI.link('← Vissza a Tanulási központba', 'tanul.html', 'btn btn-small btn-ghost'));
  }

  function rajzBejelentkezes(uzenet) {
    takarit();
    torol();
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('h2', '', '🔑 Belépés a számonkéréshez'));
    k.appendChild(el('p', '', 'A számonkéréshez a tanár által létrehozott fiókkal kell belépned. Ha még nincs fiókod, szólj a tanárodnak.'));
    if (uzenet) { k.appendChild(el('p', 'figyelem', uzenet)); }
    var sor = el('div', 'gomb-sor');
    var u = input('text', 'Felhasználónév', 'Felhasználónév');
    u.autocomplete = 'username';
    var p = input('password', 'Jelszó', 'Jelszó');
    var b = gomb('Belépés', 'btn btn-primary', function () {
      doboz.textContent = '';
      b.disabled = true;
      Api.login(u.value.trim(), p.value).then(function (d) {
        user = d.user;
        if (user.must_change_password) { rajzJelszoCsere(); }
        else { belepesUtani(); }
      }).catch(function (e) { b.disabled = false; doboz.appendChild(el('p', 'hibajelzes', e.message)); });
    });
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') { b.click(); } });
    sor.appendChild(u); sor.appendChild(p); sor.appendChild(b);
    k.appendChild(sor);
    var doboz = el('div');
    k.appendChild(doboz);
    app.appendChild(k);
  }

  function rajzJelszoCsere() {
    takarit();
    torol();
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('h2', '', '🔒 Új jelszó megadása'));
    k.appendChild(el('p', 'figyelem', 'Első belépéskor kötelező megváltoztatnod az ideiglenes jelszót. Utána tudsz számonkérést írni.'));
    var sor = el('div', 'gomb-sor');
    var most = input('password', 'Jelenlegi (ideiglenes) jelszó', 'Jelenlegi jelszó');
    var uj = input('password', 'Új jelszó (legalább 8 karakter)', 'Új jelszó');
    var uj2 = input('password', 'Új jelszó újra', 'Új jelszó újra');
    uj.autocomplete = 'new-password'; uj2.autocomplete = 'new-password';
    var b = gomb('Jelszó megváltoztatása', 'btn btn-primary', function () {
      if (uj.value !== uj2.value) { doboz.textContent = ''; doboz.appendChild(el('p', 'hibajelzes', 'A két új jelszó nem egyezik.')); return; }
      b.disabled = true;
      Api.jelszoCsere(most.value, uj.value).then(function (d) {
        user = d.user || user;
        if (user) { user.must_change_password = false; }
        belepesUtani();
      }).catch(function (e) { b.disabled = false; doboz.textContent = ''; doboz.appendChild(el('p', 'hibajelzes', e.message)); });
    });
    sor.appendChild(most); sor.appendChild(uj); sor.appendChild(uj2); sor.appendChild(b);
    k.appendChild(sor);
    var doboz = el('div');
    k.appendChild(doboz);
    app.appendChild(k);
  }

  function belepesUtani() {
    if (user.role !== 'student') {
      torol();
      var k = el('section', 'kartya vizsga-keret');
      k.appendChild(el('h2', '', 'Tanári fiók'));
      k.appendChild(el('p', '', 'A számonkérés írása diákfiókkal működik. A tanári kezelés a Tanár oldalon érhető el.'));
      k.appendChild(UI.link('Tanár oldal →', 'tanar.html', 'btn btn-primary'));
      app.appendChild(k);
      return;
    }
    rajzLista();
  }

  function rajzLista() {
    takarit();
    torol();
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('h2', '', '📝 Számonkérések – ' + (user.name || user.username)));
    k.appendChild(el('p', 'apro', 'Csak a saját osztályod nyitott számonkérései látszanak. Belépve: ' + user.username + '.'));
    var lista = el('div', 'vizsga-lista');
    lista.appendChild(el('p', 'apro', 'Betöltés…'));
    k.appendChild(lista);
    app.appendChild(k);
    Api.get('/student/exams').then(function (d) {
      lista.textContent = '';
      var exams = d.exams || [];
      if (!exams.length) {
        lista.appendChild(el('p', 'figyelem', 'Most nincs nyitott számonkérés az osztályodnak. Ha a tanár indít egyet, itt fog megjelenni.'));
        return;
      }
      exams.forEach(function (e) {
        var kk = el('div', 'vizsga-kartya');
        kk.appendChild(el('h3', '', e.title));
        kk.appendChild(el('p', 'apro', e.config.question_count + ' kérdés · ' + e.config.minutes + ' perc összesen' +
          (e.config.per_question_seconds ? ' · ' + e.config.per_question_seconds + ' mp / kérdés' : '') +
          ' · fókusz-szabály: ' + ({ log: 'csak naplózás', warn: 'figyelmeztetés', close: 'lezárás ' + e.config.focus_limit + ' után' }[e.config.focus_policy] || e.config.focus_policy)));
        var sor = el('div', 'gomb-sor');
        if (e.session_status === 'in_progress') {
          sor.appendChild(gomb('▶ Folytatás ott, ahol abbahagytad', 'btn btn-primary', function () { indit(e.id); }));
        } else if (e.session_status) {
          sor.appendChild(el('span', 'cimke cimke-jo', 'Beadva'));
          if (e.results_visible && e.score !== undefined) {
            sor.appendChild(el('span', 'cimke', 'Eredmény: ' + e.score + ' / ' + e.max_score));
          } else {
            sor.appendChild(el('span', 'apro', 'Az eredményt a tanár közzététele után látod.'));
          }
          sor.appendChild(gomb('Eredmény megtekintése', 'btn btn-small btn-ghost', function () { eredmenyBetolt(e.session_id); }));
        } else {
          sor.appendChild(gomb('Számonkérés indítása', 'btn btn-primary', function () {
            if (window.confirm('Indul a számonkérés: „' + e.title + '”. Egyszerre egy kérdés lesz a képernyőn, visszalépés nélkül, és az idő megy. Kezdjük?')) {
              indit(e.id);
            }
          }));
        }
        kk.appendChild(sor);
        var uzenet = el('div');
        kk.appendChild(uzenet);
        lista.appendChild(kk);
      });
    }).catch(function (e) {
      lista.textContent = '';
      lista.appendChild(el('p', 'hibajelzes', e.message));
    });
  }

  function indit(examId) {
    Api.post('/student/exams/' + examId + '/start', { device_id: eszkozId() }).then(function (st) {
      atvetel(st);
    }).catch(function (e) {
      if (e.code === 'edge_blocked') { window.alert(e.message); return; }
      window.alert(e.message);
      if (e.code === 'exam_closed' || e.code === 'not_your_exam') { rajzLista(); }
    });
  }

  function eredmenyBetolt(sid) {
    Api.get('/student/exams/sessions/' + sid + '/result').then(function (d) {
      takarit();
      torol();
      if (!d || !d.result) { rajzLista(); return; }
      rajzEredmeny(d.result);
    }).catch(function (e) {
      torol();
      var k = el('section', 'kartya vizsga-keret');
      k.appendChild(el('p', 'figyelem', e.message));
      k.appendChild(gomb('Vissza a listához', 'btn btn-primary', rajzLista));
      app.appendChild(k);
    });
  }

  function rajzEredmeny(r) {
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('h2', '', 'Eredmény: ' + r.title));
    k.appendChild(el('p', 'vizsga-eredmeny-szam', r.score + ' / ' + r.max_score + ' pont (' + r.percent + '%)'));
    k.appendChild(el('p', '', 'Helyes válaszok: ' + r.correct_count + ' / ' + r.total + ' · állapot: ' + (r.status === 'auto_closed' ? 'automatikusan lezárva' : 'befejezve')));
    var ul = el('ul', 'vizsga-teszt-lista');
    (r.answers || []).forEach(function (a) {
      var li = el('li');
      li.appendChild(el('strong', '', (a.idx + 1) + '. kérdés'));
      li.appendChild(el('span', '', a.is_correct ? '✓ helyes' : (a.answered ? '✗ hibás' : '– nincs válasz')));
      li.appendChild(el('span', 'apro', a.earned + ' / ' + a.points + ' pont'));
      ul.appendChild(li);
    });
    k.appendChild(ul);
    var gs = el('div', 'gomb-sor');
    gs.appendChild(gomb('Vissza a számonkérésekhez', 'btn btn-primary', rajzLista));
    k.appendChild(gs);
    app.appendChild(k);
  }

  function atvetel(st) {
    stateModel = st;
    if (!st || !st.session) { rajzLista(); return; }
    if (st.finished) {
      if (st.result) {
        takarit(); torol(); rajzEredmeny(st.result);
      } else {
        lezarvaKepernyo('A számonkérés befejeződött. Az eredményt a tanár közzététele után látod.');
      }
      return;
    }
    rajzVizsga();
  }

  function lezarvaKepernyo(szoveg) {
    var s = stateModel && stateModel.session;
    takarit();
    stateModel = stateModel;
    torol();
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('h2', '', 'Számonkérés lezárva'));
    k.appendChild(el('p', 'figyelem', szoveg || 'A számonkérés lezárult.'));
    if (s && s.id) {
      var gs = el('div', 'gomb-sor');
      gs.appendChild(gomb('Eredmény állapota', 'btn btn-primary', function () { eredmenyBetolt(s.id); }));
      gs.appendChild(gomb('Vissza a listához', 'btn btn-ghost', rajzLista));
      k.appendChild(gs);
    } else {
      k.appendChild(gomb('Vissza a listához', 'btn btn-primary', rajzLista));
    }
    app.appendChild(k);
  }

  function rajzVizsga() {
    var s = stateModel.session;
    var q = stateModel.question;
    if (!q) {
      // Nincs aktuális kérdés (pl. éppen lezárult): kérjük le a friss állapotot.
      frissitAllapot();
      return;
    }
    app.textContent = '';
    vizsgaDoboz = el('div', 'vizsga-keret');
    figyelmeztetesDoboz = null;
    vizjelIdo = new Date().toLocaleTimeString('hu-HU');
    vizjelKeszit(user.name || user.username);

    var fej = el('div', 'vizsga-fej');
    fej.appendChild(el('h2', '', s.title));
    var ora = el('span', 'vizsga-ora');
    ora.textContent = idoFormaz(s.remaining_seconds);
    fej.appendChild(ora);
    fej.appendChild(el('span', 'vizsga-haladas', (q.idx + 1) + ' / ' + q.total + ' kérdés'));
    fej.appendChild(gomb('Befejezés', 'btn btn-small btn-ghost vizsga-ki', function () {
      if (window.confirm('Biztosan befejezed a számonkérést? Utána már nem tudsz válaszolni.')) {
        befejez();
      }
    }));
    vizsgaDoboz.appendChild(fej);

    var kerdes = el('div', 'vizsga-kerdes');
    kerdes.appendChild(el('h3', '', q.prompt));
    if (q.code) { kerdes.appendChild(el('pre', 'kod-blokk', q.code)); }
    kerdes.appendChild(el('p', 'apro', q.points + ' pont' + (q.seconds_left !== null && q.seconds_left !== undefined ? ' · ebben a kérdésben ' + idoFormaz(q.seconds_left) + ' van hátra' : '')));

    kijelolt = null;
    var valaszSor = el('div', 'vizsga-valasz-sor');
    var valaszMezo = null;
    if (q.answer_type === 'choice') {
      var opciok = el('div', 'vizsga-opciok');
      var gombok = [];
      (q.options || []).forEach(function (szoveg, i) {
        var b = UI.btn(String(szoveg), 'vizsga-opcio');
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          kijelolt = i;
          gombok.forEach(function (g, gi) { g.setAttribute('aria-pressed', String(gi === i)); });
          kuldGomb.disabled = false;
        });
        gombok.push(b);
        opciok.appendChild(b);
      });
      kerdes.appendChild(opciok);
    } else {
      valaszMezo = input('text', 'Írd ide a kimenetet', 'Válasz');
      valaszMezo.autocomplete = 'off';
      valaszMezo.maxLength = 200;
      valaszSor.appendChild(valaszMezo);
    }
    var kuldGomb = gomb(q.idx + 1 >= q.total ? 'Beadás és befejezés' : 'Válasz elküldése →', 'btn btn-primary btn-nagy', function () { valaszKuld(q, valaszMezo); });
    if (q.answer_type === 'choice') { kuldGomb.disabled = true; }
    valaszSor.appendChild(kuldGomb);
    kerdes.appendChild(valaszSor);
    var allapotSor = el('div', 'vizsga-eszkozok');
    var mentesJel = el('span', 'vizsga-mentes-jel apro', 'Minden válasz azonnal mentődik a szerverre.');
    allapotSor.appendChild(mentesJel);
    kerdes.appendChild(allapotSor);
    vizsgaDoboz.appendChild(kerdes);
    app.appendChild(vizsgaDoboz);

    vizsgaDoboz.addEventListener('copy', tiltCopy);
    vizsgaDoboz.addEventListener('paste', tiltPaste);
    vizsgaDoboz.addEventListener('contextmenu', tiltContext);

    // Időzítők: összes idő + kérdésenkénti idő.
    var most = Date.now();
    totalDeadline = most + (Number(s.remaining_seconds) || 0) * 1000;
    questionDeadline = (q.seconds_left !== null && q.seconds_left !== undefined) ? most + Number(q.seconds_left) * 1000 : 0;
    if (clockTimer) { clearInterval(clockTimer); }
    clockTimer = setInterval(function () {
      var hatra = Math.max(0, Math.ceil((totalDeadline - Date.now()) / 1000));
      ora.textContent = idoFormaz(hatra);
      if (hatra <= 30) { ora.classList.add('is-hamar'); }
      if (hatra <= 0) {
        clearInterval(clockTimer); clockTimer = null;
        frissitAllapot();
      }
      if (questionDeadline && Date.now() >= questionDeadline && !kuldFolyamatban) {
        questionDeadline = 0;
        frissitAllapot();
      }
    }, 1000);

    // Szívverés 15 másodpercenként.
    if (heartbeatTimer) { clearInterval(heartbeatTimer); }
    heartbeatTimer = setInterval(function () {
      if (!vizsgaAktiv()) { return; }
      Api.post('/student/exams/sessions/' + s.id + '/heartbeat', { device_id: eszkozId() }).then(function (d) {
        if (d && d.status && d.status !== 'in_progress') { frissitAllapot(); }
      }).catch(function () { /* kapcsolat-szakadás: a következő szívverés újrapróbálja */ });
    }, 15000);

    // Fókuszvesztés és fülváltás naplózása.
    kilepesFigyelo = {
      blur: function () { if (vizsgaAktiv()) { esemeny('blur'); } },
      focus: function () { /* visszatérés */ },
      vis: function () {
        if (!vizsgaAktiv()) { return; }
        esemeny(document.hidden ? 'visibility_hidden' : 'visibility_visible');
      }
    };
    window.addEventListener('blur', kilepesFigyelo.blur);
    window.addEventListener('focus', kilepesFigyelo.focus);
    document.addEventListener('visibilitychange', kilepesFigyelo.vis);
    vizjelFrissit();
  }

  function frissitAllapot() {
    if (!stateModel || !stateModel.session) { return; }
    var sid = stateModel.session.id;
    Api.get('/student/exams/sessions/' + sid).then(function (st) {
      if (!st || !st.session) { return; }
      if (st.session.status !== 'in_progress') {
        stateModel = st;
        if (st.finished && st.result) { takarit(); torol(); rajzEredmeny(st.result); }
        else { stateModel = st; lezarvaKepernyo('A számonkérés lezárult (lejárt az idő vagy a tanár lezárta). A válaszaidat a rendszer értékelte.'); }
        return;
      }
      // Ha ugyanaz a kérdés van, csak az időt frissítjük.
      var elozo = stateModel && stateModel.question ? stateModel.question.idx : -1;
      stateModel = st;
      if (st.question && st.question.idx === elozo) {
        renderFelulIr(st);
      } else {
        rajzVizsga();
      }
    }).catch(function () {
      // hálózati hiba: a következő szívverés újrapróbálja
    });
  }

  function renderFelulIr(st) {
    // Ugyanaz a kérdés, csak az idő változott (pl. lejárt a kérdés ideje): újrarajzolunk.
    rajzVizsga();
  }

  function valaszKuld(q, valaszMezo) {
    if (kuldFolyamatban) { return; }
    var answer;
    if (q.answer_type === 'choice') {
      if (kijelolt === null) { return; }
      answer = kijelolt;
    } else {
      answer = valaszMezo ? valaszMezo.value.trim() : '';
      if (answer === '') {
        window.alert('Írd be a választ, mielőtt elküldöd!');
        return;
      }
    }
    kuldFolyamatban = true;
    var sid = stateModel.session.id;
    Api.post('/student/exams/sessions/' + sid + '/answer', { idx: q.idx, answer: answer }).then(function (st) {
      kuldFolyamatban = false;
      if (!st || !st.session) { return; }
      stateModel = st;
      if (st.late) {
        window.alert('Lejárt a kérdés ideje – ez a válasz már nem számított. A következő kérdés következik.');
      }
      if (st.finished) {
        takarit();
        if (st.result) { torol(); rajzEredmeny(st.result); }
        else { lezarvaKepernyo('Beküldve! Az eredményt a tanár közzététele után látod.'); }
        return;
      }
      rajzVizsga();
    }).catch(function (e) {
      kuldFolyamatban = false;
      if (e.code === 'wrong_index' || e.code === 'not_finished' || e.status === 403 || e.status === 409) {
        frissitAllapot();
        return;
      }
      window.alert('A válasz most nem ment át: ' + e.message + ' Próbáld újra elküldeni – az eddigi válaszaid megvannak a szerveren.');
    });
  }

  function befejez() {
    if (!stateModel || !stateModel.session) { return; }
    var sid = stateModel.session.id;
    Api.post('/student/exams/sessions/' + sid + '/finish', {}).then(function (d) {
      if (d && d.result) {
        takarit(); torol(); rajzEredmeny(d.result);
      } else {
        lezarvaKepernyo('Beküldve! Az eredményt a tanár közzététele után látod.');
      }
    }).catch(function (e) {
      window.alert('A befejezés most nem sikerült: ' + e.message);
    });
  }

  /* ---------- Indulás ---------- */
  if (window.PitonEdge && window.PitonEdge.edgeE()) {
    // Az edge-blokkol.js már lefedi a képernyőt; itt nem indítunk semmit.
    return;
  }
  Api.me().then(function (d) {
    if (d && d.user) {
      user = d.user;
      if (user.must_change_password) { rajzJelszoCsere(); }
      else { belepesUtani(); }
    } else {
      rajzBejelentkezes();
    }
  }).catch(function () {
    torol();
    var k = el('section', 'kartya vizsga-keret');
    k.appendChild(el('p', 'hibajelzes', 'A szerver (api.pithon.hu) most nem érhető el. A számonkérés csak a szerverrel működik – próbáld újra kicsit később.'));
    app.appendChild(k);
  });
}());

/* PitonPont – szerveres tanári panel (api.pithon.hu).
   Osztályok, diákok tömeges felvétele névsorból/CSV-ből, ideiglenes jelszavak
   nyomtatható listája és CSV-je, jelszó-visszaállítás, letiltás, áthelyezés,
   haladás-áttekintés, témánkénti összesítés, CSV-export, számonkérés kezelése. */
(function () {
  'use strict';
  var UI = window.PitonUI, Api = window.PitonApi;
  if (!UI || !Api) { return; }
  var app = document.getElementById('app');
  if (!app) { return; }
  var el = UI.el;

  var panel = el('section', 'kartya');
  panel.id = 'tanar-szerver';
  panel.style.border = '2px solid var(--accent, #3776AB)';
  app.insertBefore(panel, app.firstChild);

  var user = null;
  var osztalyok = [];
  var aktivOsztaly = null;
  var sablonok = [];
  var frissCred = null;

  var stilus = document.createElement('style');
  stilus.textContent = '#tanar-szerver input[type=text],#tanar-szerver input[type=password],#tanar-szerver input[type=number],#tanar-szerver select,#tanar-szerver textarea{min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);max-width:100%;box-sizing:border-box}#tanar-szerver textarea{width:100%;min-height:120px;font-family:var(--mono)}#tanar-szerver .ts-sor{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:8px 0}#tanar-szerver .ts-sor>*{min-width:0;max-width:100%}#tanar-szerver label.ts-cimke{display:flex;flex-direction:column;gap:4px;font-size:.9rem;flex:1 1 150px;min-width:0}#tanar-szerver table{width:100%;border-collapse:collapse;font-size:.92rem}#tanar-szerver .tabla-wrap{overflow-x:auto}#tanar-szerver td,#tanar-szerver th{padding:6px 8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}';
  document.head.appendChild(stilus);

  function inp(tipus, cimke, placeholder, value) {
    var i = el('input');
    i.type = tipus;
    if (placeholder) { i.placeholder = placeholder; }
    if (value !== undefined && value !== null) { i.value = String(value); }
    i.setAttribute('aria-label', cimke);
    return i;
  }
  function cimkezett(cimke, node) {
    var l = el('label', 'ts-cimke');
    l.appendChild(el('span', 'apro', cimke));
    l.appendChild(node);
    return l;
  }
  function gomb(text, cls, fn) {
    var b = UI.btn(text, cls || 'btn btn-small btn-primary');
    b.addEventListener('click', fn);
    return b;
  }
  function hibauzenet(doboz, szoveg) {
    doboz.textContent = '';
    if (szoveg) { doboz.appendChild(el('p', 'hibajelzes', szoveg)); }
  }
  function letolt(szoveg, fajlnev, tipus) {
    var blob = new Blob([szoveg], { type: tipus || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fajlnev;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function csvIdezo(ertek) {
    return '"' + String(ertek === undefined || ertek === null ? '' : ertek).replace(/"/g, '""') + '"';
  }
  function tanarSzerverCsv(cred) {
    var sorok = ['Név;Felhasználónév;Ideiglenes jelszó;Osztály;Művelet'];
    cred.forEach(function (c) {
      sorok.push([c.name, c.username, c.temp_password, c.class_name || '', 'Első belépéskor kötelező jelszócsere'].map(csvIdezo).join(';'));
    });
    letolt('\ufeff' + sorok.join('\r\n'), 'pitonpont-fiokok.csv', 'text/csv;charset=utf-8');
  }
  function tanarSzerverNyomtat(cred) {
    var w = window.open('', '_blank');
    if (!w) { UI.toast('A böngésző blokkolta a felugró ablakot – használd a CSV letöltést.'); return; }
    var sorok = cred.map(function (c) {
      return '<tr><td>' + UI.esc(c.name) + '</td><td><b>' + UI.esc(c.username) + '</b></td><td><b>' + UI.esc(c.temp_password) + '</b></td><td>' + UI.esc(c.class_name || '') + '</td></tr>';
    }).join('');
    w.document.write('<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8"><title>PitonPont fiókok</title><style>body{font-family:system-ui,sans-serif;padding:16px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #999;padding:6px 8px;text-align:left}h1{font-size:18px}p{font-size:13px}</style></head><body>' +
      '<h1>PitonPont – ideiglenes belépési adatok</h1><p>Első belépéskor a diák kötelezően új jelszót ad meg. Az ideiglenes jelszó utána érvénytelenné válik. Belépés: https://pithon.hu/tanul.html</p>' +
      '<table><thead><tr><th>Név</th><th>Felhasználónév</th><th>Ideiglenes jelszó</th><th>Osztály</th></tr></thead><tbody>' + sorok + '</tbody></table>' +
      '<p style="margin-top:16px"><button onclick="window.print()">Nyomtatás</button></p></body></html>');
    w.document.close();
  }

  /* ---------- Belépés ---------- */
  function rajzBejelentkezes(uzenet) {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '👩‍🏫 Szerveres tanári fiók'));
    panel.appendChild(el('p', '', 'Jelentkezz be a tanári fiókoddal az osztályok, diákok és számonkérések kezeléséhez. A fiókot az admin hozza létre; az alábbi helyi (böngészős) tanári funkciók továbbra is működnek.'));
    if (uzenet) { panel.appendChild(el('p', 'figyelem', uzenet)); }
    var sor = el('div', 'ts-sor');
    var u = inp('text', 'Felhasználónév', 'Felhasználónév');
    u.autocomplete = 'username';
    var p = inp('password', 'Jelszó', 'Jelszó');
    var b = gomb('Belépés', 'btn btn-primary', function () {
      hibauzenet(doboz, '');
      b.disabled = true;
      Api.login(u.value.trim(), p.value).then(function (d) {
        user = d.user;
        if (user.must_change_password) { rajzJelszoCsere(); }
        else { belepes(); }
      }).catch(function (e) { b.disabled = false; hibauzenet(doboz, e.message); });
    });
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') { b.click(); } });
    sor.appendChild(cimkezett('Felhasználónév', u));
    sor.appendChild(cimkezett('Jelszó', p));
    sor.appendChild(b);
    panel.appendChild(sor);
    var doboz = el('div');
    panel.appendChild(doboz);
  }

  function rajzJelszoCsere() {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '🔒 Új jelszó megadása'));
    panel.appendChild(el('p', 'figyelem', 'Első belépéskor kötelező megváltoztatnod az ideiglenes jelszót.'));
    var sor = el('div', 'ts-sor');
    var most = inp('password', 'Jelenlegi jelszó', 'Jelenlegi (ideiglenes) jelszó');
    var uj = inp('password', 'Új jelszó', 'Új jelszó (legalább 8 karakter)');
    var uj2 = inp('password', 'Új jelszó újra', 'Új jelszó újra');
    var b = gomb('Jelszó megváltoztatása', 'btn btn-primary', function () {
      if (uj.value !== uj2.value) { hibauzenet(doboz, 'A két új jelszó nem egyezik.'); return; }
      b.disabled = true;
      Api.jelszoCsere(most.value, uj.value).then(function (d) {
        user = d.user || user;
        if (user) { user.must_change_password = false; }
        belepes();
      }).catch(function (e) { b.disabled = false; hibauzenet(doboz, e.message); });
    });
    sor.appendChild(cimkezett('Jelenlegi jelszó', most));
    sor.appendChild(cimkezett('Új jelszó', uj));
    sor.appendChild(cimkezett('Új jelszó újra', uj2));
    sor.appendChild(b);
    panel.appendChild(sor);
    var doboz = el('div');
    panel.appendChild(doboz);
  }

  /* ---------- Fő panel ---------- */
  var foDoboz = el('div');

  function belepes() {
    panel.textContent = '';
    var fej = el('div', 'gomb-sor');
    fej.appendChild(UI.cimke('Belépve: ' + (user.name || user.username) + ' (' + user.role + ')', 'cimke-jo'));
    fej.appendChild(gomb('Kilépés', 'btn btn-small btn-ghost', function () {
      Api.logout().catch(function () { /* és */ }).then(function () { user = null; rajzBejelentkezes(); });
    }));
    panel.appendChild(fej);
    if (user.role !== 'teacher' && user.role !== 'admin') {
      panel.appendChild(el('p', 'figyelem', 'Ez a panel tanári fiókhoz készült.'));
      return;
    }
    panel.appendChild(foDoboz);
    foDoboz.textContent = '';
    foDoboz.appendChild(el('p', 'apro', 'Betöltés…'));
    Promise.all([
      Api.get('/teacher/classes'),
      Api.get('/teacher/exams').catch(function () { return { exams: [], templates: [] }; })
    ]).then(function (res) {
      osztalyok = res[0].classes || [];
      sablonok = (res[1] && res[1].templates) || [];
      if (!aktivOsztaly || !osztalyok.some(function (c) { return c.id === aktivOsztaly.id; })) {
        aktivOsztaly = osztalyok.filter(function (c) { return !c.archived; })[0] || osztalyok[0] || null;
      }
      rajzFo();
    }).catch(function (e) {
      foDoboz.textContent = '';
      foDoboz.appendChild(el('p', 'hibajelzes', e.message));
    });
  }

  function rajzFo() {
    foDoboz.textContent = '';
    foDoboz.appendChild(osztalySzekcio());
    foDoboz.appendChild(felvetelSzekcio());
    foDoboz.appendChild(diakokSzekcio());
    foDoboz.appendChild(attekintesSzekcio());
    foDoboz.appendChild(vizsgaSzekcio());
  }

  function ujraToltes() {
    Api.get('/teacher/classes').then(function (d) {
      osztalyok = d.classes || [];
      if (aktivOsztaly) { aktivOsztaly = osztalyok.filter(function (c) { return c.id === aktivOsztaly.id; })[0] || null; }
      rajzFo();
    }).catch(function (e) { UI.toast(e.message); });
  }

  function osztalySzekcio() {
    var k = el('div', 'kartya kartya-szurke');
    k.style.marginTop = '12px';
    k.appendChild(el('h3', '', '🏫 Osztályok'));
    var liste = el('div', 'cimke-sor');
    osztalyok.forEach(function (c) {
      var b = UI.btn(c.name + ' (' + c.student_count + ')' + (c.archived ? ' · archivált' : ''), 'filter-chip');
      b.setAttribute('aria-pressed', String(aktivOsztaly && aktivOsztaly.id === c.id));
      b.addEventListener('click', function () { aktivOsztaly = c; rajzFo(); });
      liste.appendChild(b);
    });
    k.appendChild(liste);
    var sor = el('div', 'ts-sor');
    var nev = inp('text', 'Új osztály neve', 'Osztály neve (pl. 9.A informatika)');
    var ev = inp('text', 'Tanév', 'Tanév (pl. 2026/27)');
    ev.style.flex = '0 1 130px';
    sor.appendChild(cimkezett('Osztály neve', nev));
    sor.appendChild(cimkezett('Tanév', ev));
    sor.appendChild(gomb('Osztály létrehozása', 'btn btn-primary', function () {
      Api.post('/teacher/classes', { name: nev.value.trim(), school_year: ev.value.trim() }).then(function (d) {
        aktivOsztaly = d['class'];
        aktivOsztaly.student_count = 0;
        UI.toast('Osztály létrehozva.');
        ujraToltes();
      }).catch(function (e) { UI.toast(e.message); });
    }));
    k.appendChild(sor);
    if (aktivOsztaly) {
      var ak = aktivOsztaly;
      var cimek = el('div', 'gomb-sor');
      cimek.appendChild(el('span', 'apro', 'Aktív osztály: ' + ak.name + (ak.school_year ? ' · ' + ak.school_year : '') + (ak.archived ? ' · archivált' : '')));
      cimek.appendChild(gomb(ak.archived ? 'Archiválás visszavonása' : 'Archiválás tanév végén', 'btn btn-small btn-ghost', function () {
        Api.post('/teacher/classes/' + ak.id + '/archive', { archived: !ak.archived }).then(function () {
          UI.toast(ak.archived ? 'Osztály visszaállítva.' : 'Osztály archiválva (nem törölve).');
          ujraToltes();
        }).catch(function (e) { UI.toast(e.message); });
      }));
      k.appendChild(cimek);
    }
    return k;
  }

  function felvetelSzekcio() {
    var k = el('div', 'kartya kartya-szurke');
    k.style.marginTop = '12px';
    k.appendChild(el('h3', '', '➕ Diákok tömeges felvétele'));
    if (!aktivOsztaly) {
      k.appendChild(el('p', 'figyelem', 'Előbb hozz létre egy osztályt!'));
      return k;
    }
    k.appendChild(el('p', 'apro', 'Illeszd be a névsort (soronként egy nevet), vagy CSV-t „Név;Osztály” formában. A rendszer ékezet nélküli felhasználónevet és egyszer használatos ideiglenes jelszót generál. Az oszlopban megadott osztályt szükség esetén létrehozza.'));
    var ta = el('textarea');
    ta.setAttribute('aria-label', 'Névsor vagy CSV');
    ta.placeholder = 'Kiss Anna\nNagy Béla\nTóth Csilla;9.B informatika';
    k.appendChild(ta);
    var sor = el('div', 'gomb-sor');
    var doboz = el('div');
    sor.appendChild(gomb('Diákok létrehozása', 'btn btn-primary', function () {
      hibauzenet(doboz, '');
      Api.post('/teacher/classes/' + aktivOsztaly.id + '/students', { text: ta.value }).then(function (d) {
        frissCred = d.created || [];
        ujraToltes();
      }).catch(function (e) { hibauzenet(doboz, e.message); });
    }));
    k.appendChild(sor);
    k.appendChild(doboz);
    if (frissCred) {
      megjelenitCreds(doboz, frissCred);
      frissCred = null;
    }
    return k;
  }

  function megjelenitCreds(doboz, cred) {
    doboz.textContent = '';
    if (!cred.length) { return; }
    doboz.appendChild(el('p', 'siker', cred.length + ' fiók elkészült. Add át a diákoknak – az ideiglenes jelszó csak az első belépésig érvényes.'));
    var tw = el('div', 'tabla-wrap');
    var t = el('table');
    var thead = el('thead');
    var tr = el('tr');
    ['Név', 'Felhasználónév', 'Ideiglenes jelszó', 'Osztály'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tb = el('tbody');
    cred.forEach(function (c) {
      var r = el('tr');
      r.appendChild(el('td', '', c.name));
      r.appendChild(el('td', '', c.username));
      r.appendChild(el('td', '', c.temp_password));
      r.appendChild(el('td', '', c.class_name || ''));
      tb.appendChild(r);
    });
    t.appendChild(tb);
    tw.appendChild(t);
    doboz.appendChild(tw);
    var gs = el('div', 'gomb-sor');
    gs.appendChild(gomb('⬇ CSV letöltése', 'btn btn-small btn-primary', function () { tanarSzerverCsv(cred); }));
    gs.appendChild(gomb('🖨 Nyomtatható lista', 'btn btn-small btn-ghost', function () { tanarSzerverNyomtat(cred); }));
    doboz.appendChild(gs);
  }

  function diakokSzekcio() {
    var k = el('div', 'kartya kartya-szurke');
    k.style.marginTop = '12px';
    k.appendChild(el('h3', '', '👥 Diákok kezelése'));
    if (!aktivOsztaly) { k.appendChild(el('p', 'apro', 'Válassz osztályt.')); return k; }
    var ak = aktivOsztaly;
    var tartalom = el('div');
    tartalom.appendChild(el('p', 'apro', 'Betöltés…'));
    k.appendChild(tartalom);
    Api.get('/teacher/classes/' + ak.id + '/students').then(function (d) {
      tartalom.textContent = '';
      var diakok = d.students || [];
      if (!diakok.length) { tartalom.appendChild(el('p', 'apro', 'Ebben az osztályban még nincs diák.')); return; }
      var tw = el('div', 'tabla-wrap');
      var t = el('table');
      var thead = el('thead');
      var tr = el('tr');
      ['Név', 'Felhasználónév', 'Állapot', 'Műveletek'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
      thead.appendChild(tr);
      t.appendChild(thead);
      var tb = el('tbody');
      diakok.forEach(function (diak) {
        var r = el('tr');
        r.appendChild(el('td', '', diak.name));
        r.appendChild(el('td', '', diak.username));
        r.appendChild(el('td', '', (diak.active ? 'aktív' : 'letiltva') + (diak.must_change_password ? ' · jelszócsere függőben' : '') + (diak.last_login_at ? ' · belépett: ' + diak.last_login_at : '')));
        var mu = el('td');
        var gs = el('div', 'gomb-sor');
        gs.appendChild(gomb('Új ideiglenes jelszó', 'btn btn-small btn-ghost', function () {
          Api.post('/teacher/students/' + diak.id + '/reset-password', {}).then(function (res) {
            megjelenitCreds(k, [{ name: res.name, username: res.username, temp_password: res.temp_password, class_name: ak.name }]);
          }).catch(function (e) { UI.toast(e.message); });
        }));
        gs.appendChild(gomb(diak.active ? 'Letiltás' : 'Engedélyezés', 'btn btn-small btn-ghost', function () {
          Api.post('/teacher/students/' + diak.id + '/active', { active: !diak.active }).then(function () {
            UI.toast(diak.active ? 'Diák letiltva.' : 'Diák engedélyezve.');
            rajzFo();
          }).catch(function (e) { UI.toast(e.message); });
        }));
        var masik = osztalyok.filter(function (c) { return c.id !== ak.id && !c.archived; });
        if (masik.length) {
          var sel = el('select');
          sel.setAttribute('aria-label', 'Áthelyezés osztályba');
          masik.forEach(function (c) {
            var o = el('option', '', c.name);
            o.value = String(c.id);
            sel.appendChild(o);
          });
          gs.appendChild(sel);
          gs.appendChild(gomb('Áthelyezés', 'btn btn-small btn-ghost', function () {
            Api.post('/teacher/students/' + diak.id + '/move', { class_id: Number(sel.value) }).then(function () {
              UI.toast('Diák áthelyezve.');
              rajzFo();
            }).catch(function (e) { UI.toast(e.message); });
          }));
        }
        mu.appendChild(gs);
        r.appendChild(mu);
        tb.appendChild(r);
      });
      t.appendChild(tb);
      tw.appendChild(t);
      tartalom.appendChild(tw);
    }).catch(function (e) {
      tartalom.textContent = '';
      tartalom.appendChild(el('p', 'hibajelzes', e.message));
    });
    return k;
  }

  function attekintesSzekcio() {
    var k = el('div', 'kartya kartya-szurke');
    k.style.marginTop = '12px';
    k.appendChild(el('h3', '', '📊 Haladás és eredmények'));
    if (!aktivOsztaly) { k.appendChild(el('p', 'apro', 'Válassz osztályt.')); return k; }
    var ak = aktivOsztaly;
    var tartalom = el('div');
    tartalom.appendChild(el('p', 'apro', 'Betöltés…'));
    k.appendChild(tartalom);
    Api.get('/teacher/classes/' + ak.id + '/overview').then(function (d) {
      tartalom.textContent = '';
      var diakok = d.students || [];
      if (!diakok.length) { tartalom.appendChild(el('p', 'apro', 'Még nincs adat.')); return; }
      var tw = el('div', 'tabla-wrap');
      var t = el('table');
      var thead = el('thead');
      var tr = el('tr');
      ['Diák', 'XP', 'Megoldott', 'Utolsó pozíció', 'Utolsó aktivitás', 'Számonkérések', 'Lemaradás'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
      thead.appendChild(tr);
      t.appendChild(thead);
      var tb = el('tbody');
      diakok.forEach(function (s) {
        var r = el('tr');
        r.appendChild(el('td', '', s.name));
        r.appendChild(el('td', '', String(s.xp)));
        r.appendChild(el('td', '', String(s.solved_count)));
        r.appendChild(el('td', '', s.last_position || '–'));
        r.appendChild(el('td', '', s.last_seen || '–'));
        r.appendChild(el('td', '', (s.exam_results || []).map(function (e) { return e.title + ': ' + e.score + '/' + e.max_score; }).join(' | ') || '–'));
        r.appendChild(el('td', '', s.lagging ? '⚠ ' + s.lagging_reason : '–'));
        tb.appendChild(r);
      });
      t.appendChild(tb);
      tw.appendChild(t);
      tartalom.appendChild(tw);
      if ((d.topics || []).length) {
        tartalom.appendChild(el('h4', '', 'Témánkénti összesítés'));
        var ul = el('ul', 'lista-tiszta');
        d.topics.forEach(function (tp) {
          ul.appendChild(el('li', '', tp.topic + ': ' + tp.percent + '% (' + tp.ok + '/' + tp.total + ' · ' + tp.students + ' diák)'));
        });
        tartalom.appendChild(ul);
      }
      var gs = el('div', 'gomb-sor');
      gs.appendChild(gomb('⬇ Osztály eredményei CSV-ben', 'btn btn-small btn-primary', function () {
        Api.csv('/teacher/classes/' + ak.id + '/export.csv').then(function (szoveg) {
          letolt(szoveg, 'pitonpont-' + ak.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '.csv', 'text/csv;charset=utf-8');
        }).catch(function (e) { UI.toast(e.message); });
      }));
      tartalom.appendChild(gs);
    }).catch(function (e) {
      tartalom.textContent = '';
      tartalom.appendChild(el('p', 'hibajelzes', e.message));
    });
    return k;
  }

  function vizsgaSzekcio() {
    var k = el('div', 'kartya kartya-szurke');
    k.style.marginTop = '12px';
    k.appendChild(el('h3', '', '📝 Számonkérések'));
    k.appendChild(el('p', 'apro', 'A feladatokat a szerver generálja (A/B/C csoport, más számok és sorrend), és a szerver értékel. A helyes válasz nem kerül a diák gépére. Microsoft Edge-ből a számonkérés nem indul.'));
    if (!aktivOsztaly) { k.appendChild(el('p', 'apro', 'Válassz osztályt.')); return k; }
    var ak = aktivOsztaly;
    if (ak.archived) { k.appendChild(el('p', 'figyelem', 'Az osztály archivált – új számonkéréshez nyisd meg újra.')); }

    var sor = el('div', 'ts-sor');
    var cim = inp('text', 'Számonkérés címe', 'Cím (pl. Ciklusok dolgozat)');
    var db = inp('number', 'Kérdések száma', 'Kérdések', 6);
    db.min = 1; db.max = 30; db.style.flex = '0 1 100px';
    var perc = inp('number', 'Idő percekben', 'Perc', 15);
    perc.min = 1; perc.max = 180; perc.style.flex = '0 1 100px';
    var kperc = inp('number', 'Idő kérdésenként (másodperc, 0 = nincs)', 'Kérdés mp', 60);
    kperc.min = 0; kperc.max = 600; kperc.style.flex = '0 1 120px';
    var szabaly = el('select');
    szabaly.setAttribute('aria-label', 'Fókuszvesztési szabály');
    [['log', 'Csak naplózás'], ['warn', 'Figyelmeztetés'], ['close', 'Automatikus lezárás N után']].forEach(function (o) {
      var op = el('option', '', o[1]);
      op.value = o[0];
      szabaly.appendChild(op);
    });
    var limit = inp('number', 'Fókuszvesztés-limit', 'Limit', 3);
    limit.min = 1; limit.max = 10; limit.style.flex = '0 1 90px';
    var hatra = el('select');
    hatra.setAttribute('aria-label', 'Visszalépés');
    [['0', 'Visszalépés nélkül'], ['1', 'Visszalépés engedélyezve']].forEach(function (o) {
      var op = el('option', '', o[1]);
      op.value = o[0];
      hatra.appendChild(op);
    });
    sor.appendChild(cimkezett('Cím', cim));
    sor.appendChild(cimkezett('Kérdések', db));
    sor.appendChild(cimkezett('Perc', perc));
    sor.appendChild(cimkezett('Kérdés mp', kperc));
    sor.appendChild(cimkezett('Fókusz-szabály', szabaly));
    sor.appendChild(cimkezett('Fókusz-limit', limit));
    sor.appendChild(cimkezett('Visszalépés', hatra));
    k.appendChild(sor);
    var doboz = el('div');
    k.appendChild(el('div', 'gomb-sor'));
    k.lastChild.appendChild(gomb('Számonkérés indítása az osztálynak', 'btn btn-primary', function () {
      hibauzenet(doboz, '');
      Api.post('/teacher/exams', {
        class_id: ak.id, title: cim.value.trim(), question_count: Number(db.value),
        minutes: Number(perc.value), per_question_seconds: Number(kperc.value),
        focus_policy: szabaly.value, focus_limit: Number(limit.value), allow_back: hatra.value === '1'
      }).then(function () {
        UI.toast('Számonkérés elindítva – a diákok a Számonkérés oldalon látják.');
        cim.value = '';
        listaz();
      }).catch(function (e) { hibauzenet(doboz, e.message); });
    }));
    k.appendChild(doboz);

    var listaDoboz = el('div');
    k.appendChild(listaDoboz);
    var riportDoboz = el('div');
    k.appendChild(riportDoboz);

    function listaz() {
      listaDoboz.textContent = '';
      listaDoboz.appendChild(el('p', 'apro', 'Számonkérések betöltése…'));
      Api.get('/teacher/exams').then(function (d) {
        listaDoboz.textContent = '';
        var lista = (d.exams || []).filter(function (e) { return e.class_id === ak.id; });
        if (!lista.length) { listaDoboz.appendChild(el('p', 'apro', 'Ehhez az osztályhoz még nincs számonkérés.')); return; }
        lista.forEach(function (e) {
          var kk = el('div', 'allapot-pont');
          kk.style.flexWrap = 'wrap';
          kk.appendChild(el('strong', '', e.title));
          kk.appendChild(el('span', 'apro', e.status + ' · ' + e.session_count + ' kitöltő · ' + e.config.question_count + ' kérdés · ' + e.config.minutes + ' perc · eredmény: ' + (e.results_visible ? 'közzétéve' : 'rejtve') + ' · fókusz: ' + e.config.focus_policy));
          var gs = el('span', 'gomb-sor');
          gs.appendChild(gomb('Riport', 'btn btn-small btn-primary', function () { riport(e); }));
          gs.appendChild(gomb(e.results_visible ? 'Eredmény elrejtése' : 'Eredmény közzététele', 'btn btn-small btn-ghost', function () {
            Api.post('/teacher/exams/' + e.id + '/publish', { results_visible: !e.results_visible }).then(function () {
              UI.toast(e.results_visible ? 'Eredmény elrejtve.' : 'Eredmény közzétéve a diákoknak.');
              listaz();
            }).catch(function (err) { UI.toast(err.message); });
          }));
          gs.appendChild(gomb(e.status === 'open' ? 'Lezárás' : 'Megnyitás', 'btn btn-small btn-ghost', function () {
            Api.post('/teacher/exams/' + e.id + (e.status === 'open' ? '/close' : '/open'), {}).then(function () {
              UI.toast(e.status === 'open' ? 'Számonkérés lezárva.' : 'Számonkérés megnyitva.');
              listaz();
            }).catch(function (err) { UI.toast(err.message); });
          }));
          gs.appendChild(gomb('⬇ CSV', 'btn btn-small btn-ghost', function () {
            Api.csv('/teacher/exams/' + e.id + '/export.csv').then(function (szoveg) {
              letolt(szoveg, 'szamonkeres-' + e.id + '.csv', 'text/csv;charset=utf-8');
            }).catch(function (err) { UI.toast(err.message); });
          }));
          kk.appendChild(gs);
          listaDoboz.appendChild(kk);
        });
      }).catch(function (e) {
        listaDoboz.textContent = '';
        listaDoboz.appendChild(el('p', 'hibajelzes', e.message));
      });
    }

    function riport(e) {
      riportDoboz.textContent = '';
      riportDoboz.appendChild(el('p', 'apro', 'Riport betöltése…'));
      Api.get('/teacher/exams/' + e.id).then(function (d) {
        riportDoboz.textContent = '';
        riportDoboz.appendChild(el('h4', '', 'Riport: ' + d.exam.title));
        var ss = d.sessions || [];
        if (!ss.length) { riportDoboz.appendChild(el('p', 'apro', 'Még senki sem kezdte el.')); return; }
        var tw = el('div', 'tabla-wrap');
        var t = el('table');
        var thead = el('thead');
        var tr = el('tr');
        ['Diák', 'Csoport', 'Állapot', 'Pont', 'Fókuszvesztés', 'Jelölve', 'Események'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
        thead.appendChild(tr);
        t.appendChild(thead);
        var tb = el('tbody');
        ss.forEach(function (s) {
          var r = el('tr');
          r.appendChild(el('td', '', s.name));
          r.appendChild(el('td', '', s.group));
          r.appendChild(el('td', '', s.status));
          r.appendChild(el('td', '', s.score + ' / ' + s.max_score));
          r.appendChild(el('td', '', String(s.focus_events)));
          r.appendChild(el('td', '', s.flagged ? '⚠ igen' : '–'));
          r.appendChild(el('td', '', (s.events || []).map(function (ev) { return ev.type + ' (' + ev.at + ')'; }).join(', ') || '–'));
          tb.appendChild(r);
        });
        t.appendChild(tb);
        tw.appendChild(t);
        riportDoboz.appendChild(tw);
      }).catch(function (err) {
        riportDoboz.textContent = '';
        riportDoboz.appendChild(el('p', 'hibajelzes', err.message));
      });
    }

    listaz();
    return k;
  }

  Api.me().then(function (d) {
    if (d && d.user) {
      user = d.user;
      if (user.must_change_password) { rajzJelszoCsere(); }
      else { belepes(); }
    } else {
      rajzBejelentkezes();
    }
  }).catch(function () {
    panel.textContent = '';
    panel.appendChild(el('h2', '', '👩‍🏫 Szerveres tanári fiók'));
    panel.appendChild(el('p', 'apro', 'A szerver (api.pithon.hu) most nem érhető el. A helyi tanári funkciók alább tovább működnek.'));
  });
}());

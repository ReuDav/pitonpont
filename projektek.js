/* PitonPont – magyar mini-projektek és portfólió. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo, E = window.PitonErtekelo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var aktivId = UI.parameter('p') || '';

  function ment() { N.ment(state); UI.frissitsSavat(state); }
  app.appendChild(UI.tanuloSav(state));
  var doboz = el('div');
  app.appendChild(doboz);

  function projektById(id) { for (var i = 0; i < T.projektek.length; i++) { if (T.projektek[i].id === id) { return T.projektek[i]; } } return null; }

  function tesztek(p) {
    var l = (p.lathato || []).map(function (t) { return Object.assign({ lathato: true }, t); });
    var r = (p.rejtett || []).map(function (t) { return Object.assign({ lathato: false }, t); });
    return l.concat(r);
  }

  function munkater(p, mentettKod) {
    var d = el('div');
    String(p.leiras).split('\n').forEach(function (s) { d.appendChild(el('p', '', s)); });
    var ul = el('ul', 'lista-tiszta');
    (p.kovetelmenyek || []).forEach(function (k) { ul.appendChild(el('li', '', k)); });
    d.appendChild(ul);
    var m = el('div', 'racs racs-2');
    (p.lathato || []).slice(0, 2).forEach(function (t, i) {
      var panel = el('div', 'viz-panel');
      panel.appendChild(el('h3', '', 'Minta ' + (i + 1) + (t.nev ? ' – ' + t.nev : '')));
      panel.appendChild(el('div', 'viz-ertek', 'Bemenet:\n' + (t.bemenet || '(nincs)') + '\n\nKimenet:\n' + t.vart));
      m.appendChild(panel);
    });
    d.appendChild(m);

    d.appendChild(el('p', 'apro', 'A tesztek a teljes kimenetet hasonlítják össze (a sorvégi szóközök nem számítanak). Előbb Futtatás, aztán Ellenőrzés!'));
    var szerkHely = el('div');
    var szerk = window.PitonSzerkeszto.letrehoz(szerkHely, { kod: mentettKod || p.starter, cim: p.id + '.py', onFuttat: function () { futtat(); } });
    d.appendChild(szerkHely);

    var bemenetD = el('div');
    var bc = el('label', 'apro', 'Bemenet a Futtatáshoz (a minta be van írva):');
    bc.style.display = 'block';
    var bemenet = el('textarea');
    bemenet.rows = 2;
    bemenet.value = (p.lathato && p.lathato[0] && p.lathato[0].bemenet) || '';
    bemenet.style.cssText = 'width:100%;padding:9px 12px;margin:4px 0 8px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);resize:vertical;';
    bemenetD.appendChild(bc); bemenetD.appendChild(bemenet);
    d.appendChild(bemenetD);

    var sor = el('div', 'gomb-sor');
    var futGomb = UI.btn('▶ Futtatás', 'btn btn-ghost btn-nagy');
    var ellGomb = UI.btn('✓ Ellenőrzés', 'btn btn-primary btn-nagy');
    var mentGomb = UI.btn('💾 Mentés a portfólióba', 'btn btn-ghost btn-nagy');
    sor.appendChild(futGomb); sor.appendChild(ellGomb); sor.appendChild(mentGomb);
    d.appendChild(sor);

    var kimenet = el('div');
    var eredmeny = el('div');
    eredmeny.setAttribute('aria-live', 'polite');
    var tippDoboz = el('div');
    d.appendChild(kimenet);
    d.appendChild(eredmeny);
    d.appendChild(tippDoboz);

    var tippek = p.tippek || [];
    var tippDb = 0;
    function tippRajzol() {
      tippDoboz.textContent = '';
      if (!tippek.length) { return; }
      var lista = el('ul', 'lista-tiszta');
      for (var i = 0; i < tippDb; i++) { lista.appendChild(el('li', '', (i + 1) + '. ' + E.TIPP_NEV[i] + ': ' + tippek[i])); }
      if (tippDb) { tippDoboz.appendChild(lista); }
      if (tippDb < tippek.length) {
        var tb = UI.btn('💡 ' + E.TIPP_NEV[tippDb] + ' kérése (' + (E.tippKoltseg(tippDb + 1) ? E.tippKoltseg(tippDb + 1) + ' XP' : 'ingyenes') + ')', 'btn btn-small btn-ghost');
        tb.addEventListener('click', function () { tippDb += 1; tippRajzol(); });
        tippDoboz.appendChild(tb);
      }
    }
    tippRajzol();

    function futtat() {
      futGomb.disabled = true;
      kimenet.textContent = '';
      kimenet.appendChild(el('p', 'apro', 'Fut… (első alkalommal a Python betöltése 2–5 másodperc lehet)'));
      window.PitonFut.run(szerk.ertek(), bemenet.value, { idokorlat: 3 }).then(function (r) {
        futGomb.disabled = false;
        kimenet.textContent = '';
        if (r.error) {
          szerk.hibasSor(r.error.line || 0);
          kimenet.appendChild(UI.hibaDoboz(r.error, { kod: szerk.ertek(), valtozok: r.error.valtozok || [] }));
        } else {
          szerk.hibasSor(0);
          kimenet.appendChild(el('p', 'apro', 'Kimenet:'));
          kimenet.appendChild(el('pre', 'kod-blokk', r.output === '' ? '(a program nem írt ki semmit)' : r.output));
        }
      }).catch(function (hiba) {
        futGomb.disabled = false;
        kimenet.textContent = '';
        kimenet.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
      });
    }

    function mentes() {
      var azon = 'projekt:' + p.id;
      var marVolt = (state.projektek || []).some(function (x) { return x.id === azon; });
      var uj = { id: azon, cim: p.cim, leiras: p.leiras, kod: szerk.ertek(), datum: N.mai(), forras: 'projekt' };
      state.projektek = (state.projektek || []).filter(function (x) { return x.id !== azon; });
      state.projektek.push(uj);
      var xp = 0, jelveny = [];
      if (!marVolt) { xp = N.xpHozzaad(state, 5).hozzaadva; jelveny = N.jelvenyEllenorzes(state); }
      ment();
      UI.toast(marVolt ? 'A portfólió frissítve' : 'Elmentve a portfólióba (+5 XP)');
      eredmeny.appendChild(el('p', 'siker', '💾 Elmentve a portfólióba: „' + p.cim + '”.' + (xp ? ' (+' + xp + ' XP)' : '') + (jelveny.length ? ' Új jelvény: ' + jelveny.map(function (j) { return (T.jelvenyek[j] && T.jelvenyek[j].nev) || j; }).join(', ') : '')));
      portfoRajzol();
    }

    ellGomb.addEventListener('click', function () {
      ellGomb.disabled = true;
      futGomb.disabled = true;
      eredmeny.textContent = '';
      eredmeny.appendChild(el('p', 'apro', 'Tesztek futtatása…'));
      var list = tesztek(p);
      var kod = szerk.ertek();
      window.PitonFut.tests(kod, list, { idokorlat: 2, osszIdo: 6 }).then(function (eredmenyek) {
        ellGomb.disabled = false; futGomb.disabled = false;
        var ertek = E.ertekel(list, eredmenyek);
        var hibak = [], elsoHiba = null;
        eredmenyek.forEach(function (r) { if (r.hiba) { hibak.push(r.hiba.type); if (!elsoHiba) { elsoHiba = r.hiba; } } });
        var feladatId = 'projekt:' + p.id;
        var marVolt = !!(state.feladatok[feladatId] && state.feladatok[feladatId].megoldva);
        var xp = E.xp({ nehezseg: p.nehezseg, tippek: tippDb, ujra: marVolt });
        var r = N.kiserletRogzit(state, { feladatId: feladatId, siker: ertek.sikeres, reszpont: ertek.reszpont, hibak: hibak, tippek: tippDb, tutorKorok: 0, xp: xp, forras: 'projekt', tagek: { tema: p.tagek.tema, tipus: p.tagek.tipus } });
        if (ertek.sikeres) { (p.tippek || []).forEach(function () {}); }
        ment();
        eredmeny.textContent = '';
        eredmeny.appendChild(UI.tesztekDoboz(ertek));
        if (elsoHiba) { szerk.hibasSor(elsoHiba.line || 0); eredmeny.appendChild(UI.hibaDoboz(elsoHiba, { kod: kod, valtozok: elsoHiba.valtozok || [] })); }
        if (ertek.sikeres) {
          var s = el('p', 'siker', '🎉 Minden teszt zöld! ' + (r.xp > 0 ? '+' + r.xp + ' XP' : 'Ismétlés – XP nem jár érte.') + ' Mentheted a portfólióba, és a készültségmérő is számol vele.');
          eredmeny.appendChild(s);
        }
      }).catch(function (hiba) {
        ellGomb.disabled = false; futGomb.disabled = false;
        eredmeny.textContent = '';
        eredmeny.appendChild(el('p', 'hibajelzes', 'A Python motor most nem érhető el: ' + ((hiba && hiba.message) || 'ismeretlen hiba')));
      });
    });
    futGomb.addEventListener('click', futtat);
    mentGomb.addEventListener('click', mentes);
    return d;
  }

  /* Portfólió */
  var portDoboz = el('div');
  function portfoRajzol() {
    portDoboz.textContent = '';
    var k = el('section', 'kartya');
    k.id = 'portfolio';
    k.appendChild(el('h2', '', '🗂️ Portfólióm'));
    var lista = state.projektek || [];
    if (!lista.length) {
      k.appendChild(el('p', 'apro', 'Még nincs mentett projekted. Nyiss meg egy projektet fentebb, oldd meg, és nyomd meg a „Mentés a portfólióba” gombot!'));
      portDoboz.appendChild(k);
      return;
    }
    k.appendChild(el('p', 'apro', 'A portfólió a böngésződben tárolódik. A „Megosztó szöveg” gombbal másolható és elküldhető; ha ezen a gépen nyitod meg a linket, itt jelenik meg a projekt.'));
    lista.forEach(function (pj) {
      var pk = el('article', 'kartya kartya-szurke');
      pk.style.marginTop = '12px';
      if (pj.id === 'projekt:' + aktivId) { pk.style.borderColor = 'var(--blue)'; }
      pk.appendChild(el('h3', '', pj.cim));
      pk.appendChild(el('p', 'apro', 'Mentve: ' + UI.datum(pj.datum)));
      var nyitva = el('pre', 'kod-blokk', pj.kod);
      nyitva.hidden = !(pj.id === 'projekt:' + aktivId);
      pk.appendChild(nyitva);
      var sor = el('div', 'gomb-sor');
      var meg = UI.btn('Kód megjelenítése', 'btn btn-small btn-ghost');
      meg.addEventListener('click', function () { nyitva.hidden = !nyitva.hidden; meg.textContent = nyitva.hidden ? 'Kód megjelenítése' : 'Kód elrejtése'; });
      sor.appendChild(meg);
      var dl = UI.btn('⬇ Letöltés (.py)', 'btn btn-small btn-ghost');
      dl.addEventListener('click', function () {
        var blob = new Blob([pj.kod], { type: 'text/x-python;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = pj.id.replace(/[^A-Za-z0-9]+/g, '-') + '.py';
        document.body.appendChild(a); a.click(); a.remove();
      });
      sor.appendChild(dl);
      var link = UI.link('Megnyitás külön nézetben', 'projektek.html?p=' + encodeURIComponent(pj.id.replace(/^projekt:/, '')) + '#portfolio', 'btn btn-small btn-ghost');
      sor.appendChild(link);
      var torol = UI.btn('Törlés', 'btn btn-small btn-veszely');
      torol.addEventListener('click', function () {
        if (!window.confirm('Biztosan törlöd a(z) „' + pj.cim + '” projektet a portfólióból?')) { return; }
        state.projektek = state.projektek.filter(function (x) { return x.id !== pj.id; });
        ment();
        portfoRajzol();
      });
      sor.appendChild(torol);
      pk.appendChild(sor);
      k.appendChild(pk);
    });
    portDoboz.appendChild(k);
  }

  function rajzol() {
    doboz.textContent = '';

    /* Külön nézet: ?p=id – csak a projekt (portfólióból vagy a projektek közül) */
    if (aktivId) {
      var sajat = (state.projektek || []).filter(function (x) { return x.id === 'projekt:' + aktivId || x.id === aktivId; })[0];
      var p = projektById(aktivId);
      if (sajat && !p) {
        var nk = el('section', 'kartya');
        nk.appendChild(el('h2', '', '🗂️ ' + sajat.cim));
        nk.appendChild(el('p', 'apro', 'Portfólió-projekt · mentve: ' + UI.datum(sajat.datum)));
        nk.appendChild(el('pre', 'kod-blokk', sajat.kod));
        var vissza = UI.link('← Vissza a projektekhez', 'projektek.html', 'btn btn-small btn-ghost');
        nk.appendChild(vissza);
        doboz.appendChild(nk);
        portfoRajzol();
        doboz.appendChild(portDoboz);
        return;
      }
      if (p) {
        var mk = el('section', 'kartya');
        mk.appendChild(el('h2', '', '🧩 ' + p.cim));
        var saved = sajat ? sajat.kod : null;
        mk.appendChild(munkater(p, saved));
        mk.appendChild(UI.link('← Vissza a projektekhez', 'projektek.html', 'btn btn-small btn-ghost'));
        doboz.appendChild(mk);
        doboz.appendChild(portDoboz);
        portfoRajzol();
        return;
      }
    }

    /* Projektek listája */
    var be = el('section', 'kartya kartya-szurke');
    be.appendChild(el('h2', '', '🧩 Mini-projektek'));
    be.appendChild(el('p', '', 'Négy valódi, magyar élethelyzetből vett program. Mindegyik lépésenként épül, tesztekkel ellenőrizhető, és a kész munkád a portfóliódba kerül. Kezdd azzal, amelyik a legközelebb áll hozzád – a nehézséget a címke mutatja.'));
    doboz.appendChild(be);

    T.projektek.forEach(function (p) {
      var k = el('section', 'kartya');
      var cimek = el('div', 'cimke-sor');
      cimek.appendChild(UI.cimke('Nehézség ' + p.nehezseg + '/3'));
      cimek.appendChild(UI.cimke(p.tagek.tema));
      cimek.appendChild(UI.cimke(p.tagek.tipus, 'cimke-kiemelt'));
      if (state.feladatok['projekt:' + p.id] && state.feladatok['projekt:' + p.id].megoldva) { cimek.appendChild(UI.cimke('✓ Megoldva', 'cimke-jo')); }
      k.appendChild(cimek);
      var h = el('h2', '', p.cim);
      h.style.margin = '8px 0';
      k.appendChild(h);
      var reszlet = el('div');
      reszlet.hidden = true;
      var nyito = UI.btn('Projekt megnyitása ▾', 'btn btn-small btn-primary');
      nyito.addEventListener('click', function () {
        if (reszlet.hidden) {
          if (!reszlet._kesz) { reszlet.appendChild(munkater(p, null)); reszlet._kesz = true; }
          reszlet.hidden = false;
          nyito.textContent = 'Projekt bezárása ▴';
        } else {
          reszlet.hidden = true;
          nyito.textContent = 'Projekt megnyitása ▾';
        }
      });
      k.appendChild(nyito);
      k.appendChild(reszlet);
      doboz.appendChild(k);
    });

    doboz.appendChild(portDoboz);
    portfoRajzol();
  }

  rajzol();
}());

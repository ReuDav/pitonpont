/* PitonPont – tanulási központ: útvonalak, tudástérkép, napi sorozat, következő lépés,
   haladás, jelvények, portfólió, export/import. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var LECKÉK = window.PITON_LECKÉK || [];
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();
  var utolso = N.mai();

  function lecke(id) { for (var i = 0; i < LECKÉK.length; i++) { if (LECKÉK[i].id === id) { return LECKÉK[i]; } } return null; }
  function ment() { N.ment(state); UI.frissitsSavat(state); }
  function aktIvUt() {
    var id = state.beallitasok.utvonal || 'kezdo';
    for (var i = 0; i < T.utvonalak.length; i++) { if (T.utvonalak[i].id === id) { return T.utvonalak[i]; } }
    return T.utvonalak[0];
  }
  function utLeckei(ut) {
    var ids = [];
    T.modulok.forEach(function (m) { if (ut.modulok.indexOf(m.id) !== -1) { m.leckek.forEach(function (l) { ids.push(l); }); } });
    return ids;
  }
  function kovetkezoLecke() {
    var ut = aktIvUt();
    var ids = utLeckei(ut);
    for (var i = 0; i < ids.length; i++) { if (!(state.leckek[ids[i]] && state.leckek[ids[i]].kesz)) { return lecke(ids[i]); } }
    return null;
  }
  function fogalomAllapot(f) {
    if (state.felmeres && state.felmeres[f.id]) { return { kulcs: 'bizonyitott', szoveg: 'Bizonyított (szintfelmérő)', osztaly: 'cimke-jo' }; }
    if (state.fogalomTudas && state.fogalomTudas[f.id] && state.fogalomTudas[f.id].szazalek >= 100) { return { kulcs: 'kesz', szoveg: 'Megtanult', osztaly: 'cimke-jo' }; }
    var elozoKesz = f.elofeltetelek.every(function (p) { return (state.fogalomTudas && state.fogalomTudas[p] && state.fogalomTudas[p].szazalek >= 100) || (state.felmeres && state.felmeres[p]); });
    return elozoKesz ? { kulcs: 'elerheto', szoveg: 'Következik', osztaly: 'cimke-kiemelt' } : { kulcs: 'var', szoveg: 'Előbb az előfeltétel', osztaly: '' };
  }

  /* ---------- Sorozat + napi tájékoztató ---------- */
  var belepes = N.napiBelepes(state, utolso);
  ment();
  app.appendChild(UI.tanuloSav(state));

  var nyit = el('div', 'racs racs-2');
  /* Következő lépés */
  var kov = el('div', 'kartya');
  kov.appendChild(el('h2', '', '▶ Következő lépés'));
  var kovLecke = kovetkezoLecke();
  if (kovLecke) {
    kov.appendChild(el('p', '', 'A(z) „' + aktIvUt().nev + '” útvonalon itt tartasz:'));
    kov.appendChild(el('h3', '', kovLecke.cim));
    kov.appendChild(el('p', 'apro', kovLecke.perc + ' perc · ' + kovLecke.tagek.tema + ' · ' + kovLecke.tagek.tipus.join(', ')));
    var gs = el('div', 'gomb-sor');
    gs.appendChild(UI.link('Folytatom: ' + kovLecke.cim + ' →', 'leckek.html?l=' + encodeURIComponent(kovLecke.id), 'btn btn-primary btn-nagy'));
    gs.appendChild(UI.link('Minden lecke', 'leckek.html', 'btn btn-ghost btn-small'));
    kov.appendChild(gs);
  } else {
    kov.appendChild(el('p', 'siker', 'Végigcsináltad az útvonal összes leckéjét! Irány az Érettségi készültségmérő vagy a projektek.'));
    var gs2 = el('div', 'gomb-sor');
    gs2.appendChild(UI.link('Érettségi készültség', 'erettsegi.html', 'btn btn-primary'));
    gs2.appendChild(UI.link('Projektek', 'projektek.html', 'btn btn-ghost'));
    kov.appendChild(gs2);
  }
  var sor = el('div', 'gomb-sor');
  sor.style.marginTop = '12px';
  sor.appendChild(UI.link('🎯 Szintfelmérő (átugorható leckék)', 'felmeres.html', 'btn btn-small btn-ghost'));
  sor.appendChild(UI.link('🃏 Napi gyakorlás', 'ismetles.html', 'btn btn-small btn-ghost'));
  kov.appendChild(sor);
  nyit.appendChild(kov);

  /* Napi 5 perc + sorozat */
  var napi = el('div', 'kartya');
  napi.appendChild(el('h2', '', '🔥 Napi öt perc'));
  napi.appendChild(el('p', '', 'Sorozat: ' + state.streak.aktualis + ' nap · leghosszabb: ' + state.streak.leghosszabb + ' nap · 🛟 ' + state.streak.mentok + ' mentőnap elérhető. Ha kihagysz egy napot, a mentőnap megvédi a sorozatot – a szív/energia típusú büntetésnek nálunk nincs helye.'));
  if (belepes.mentett) { napi.appendChild(el('p', 'siker', 'A mentőnap segített: ' + belepes.mentett + ' kihagyott nap nem törte meg a sorozatot.')); }
  var esedekes = N.srsEsedekes(state, utolso);
  napi.appendChild(el('p', '', esedekes.length ? ('Hibabank: ' + esedekes.length + ' kártya esedékes ma.') : 'Hibabank: ma nincs esedékes kártya – a leckék kihívásai tesznek be újat.'));
  var mikro = T.mikro[(N.napKulombseg('2026-01-01', utolso)) % T.mikro.length];
  var mBox = el('div', 'viz-doboz');
  mBox.appendChild(el('h3', '', 'Mai mikrolecke: ' + mikro.cim));
  mBox.appendChild(el('pre', 'kod-blokk', mikro.kerdes));
  var mGomb = UI.btn('Mutasd a választ', 'btn btn-small btn-ghost');
  var mValasz = el('p', '', mikro.valasz);
  mValasz.hidden = true;
  mGomb.addEventListener('click', function () { mValasz.hidden = !mValasz.hidden; mGomb.textContent = mValasz.hidden ? 'Mutasd a választ' : 'Elrejtés'; });
  mBox.appendChild(mGomb);
  mBox.appendChild(mValasz);
  napi.appendChild(mBox);
  nyit.appendChild(napi);
  app.appendChild(nyit);

  /* ---------- Útvonalak ---------- */
  var utKartya = el('section', 'kartya');
  utKartya.appendChild(el('h2', '', '🧭 Négy útvonal, egy közös mag'));
  utKartya.appendChild(el('p', '', 'Válaszd ki, hova tartasz. Az útvonal csak azt szabja meg, mely leckék és feladatok következnek elsőként – bármikor válthatsz.'));
  var utRacs = el('div', 'racs racs-4');
  T.utvonalak.forEach(function (ut) {
    var aktiv = aktIvUt().id === ut.id;
    var k = el('div', 'kartya ' + (aktiv ? 'is-kiemelt' : 'kartya-szurke'));
    k.style.borderColor = aktiv ? 'var(--blue)' : '';
    k.appendChild(el('div', '', ut.ikon + ' ' + ut.nev));
    k.appendChild(el('p', 'apro', ut.leiras));
    var ids = utLeckei(ut);
    var keszDb = ids.filter(function (id) { return state.leckek[id] && state.leckek[id].kesz; }).length;
    k.appendChild(el('p', 'apro', keszDb + ' / ' + ids.length + ' lecke kész'));
    if (!aktiv) {
      var valt = UI.btn('Ezt az utat választom', 'btn btn-small btn-ghost');
      valt.addEventListener('click', function () { state.beallitasok.utvonal = ut.id; ment(); window.location.reload(); });
      k.appendChild(valt);
    } else {
      k.appendChild(UI.cimke('✓ Aktív útvonal', 'cimke-jo'));
    }
    utRacs.appendChild(k);
  });
  utKartya.appendChild(utRacs);
  app.appendChild(utKartya);

  /* ---------- Tudástérkép ---------- */
  var terkep = el('section', 'kartya');
  terkep.appendChild(el('h2', '', '🗺️ Tudástérkép'));
  terkep.appendChild(el('p', '', 'A fogalmak egymásra épülnek. A „Bizonyított” fogalmakat a szintfelmérővel átugorhatod, a „Megtanult” fogalmak leckéje kész.'));
  var fRacs = el('div', 'racs racs-2');
  T.fogalmak.forEach(function (f) {
    var all = fogalomAllapot(f);
    var l = lecke(f.lecke);
    var sor2 = el('div', 'allapot-pont');
    sor2.appendChild(el('strong', '', f.nev));
    sor2.appendChild(el('span', 'apro', f.angol));
    sor2.appendChild(UI.cimke(all.szoveg, all.osztaly));
    if (l && all.kulcs !== 'bizonyitott') {
      var link = UI.link('Lecke →', 'leckek.html?l=' + encodeURIComponent(l.id), 'btn btn-small btn-ghost');
      link.style.marginLeft = 'auto';
      sor2.appendChild(link);
    }
    fRacs.appendChild(sor2);
  });
  terkep.appendChild(fRacs);
  app.appendChild(terkep);

  /* ---------- Haladás ---------- */
  var hal = el('section', 'kartya');
  hal.id = 'haladas';
  hal.appendChild(el('h2', '', '📈 Haladásom'));
  var sz = N.szintAllapot(state.xp);
  hal.appendChild(el('p', '', 'Szint: ' + sz.szint + ' · ' + sz.nev + ' · ' + state.xp + ' XP' + (sz.kovetkezo ? ' · ' + sz.kovetkezo.hatra + ' XP a következő szintig' : '')));
  var megoldott = N.megoldottDb(state);
  var til = el('div', 'racs racs-4');
  [['Megoldott feladatok', megoldott], ['Kész leckék', Object.keys(state.leckek).filter(function (k) { return state.leckek[k].kesz; }).length],
   ['Próbálkozások', state.kiserletek.length], ['Hibabank-kártyák', Object.keys(state.srs).length]].forEach(function (p) {
    var mk = el('div', 'kartya kartya-szurke');
    mk.appendChild(el('div', 'ar-szam', String(p[1])));
    mk.appendChild(el('div', 'apro', p[0]));
    til.appendChild(mk);
  });
  hal.appendChild(til);

  hal.appendChild(el('h3', '', 'Jelvények'));
  var jRacs = el('div', 'racs racs-3');
  Object.keys(T.jelvenyek).forEach(function (id) {
    var j = T.jelvenyek[id];
    var megvan = state.jelvenyek.indexOf(id) !== -1;
    var jk = el('div', 'allapot-pont');
    if (!megvan) { jk.classList.add('is-zarva'); }
    jk.appendChild(el('span', '', megvan ? j.ikon : '🔒'));
    var jt = el('div');
    jt.appendChild(el('strong', '', j.nev));
    jt.appendChild(el('div', 'apro', j.leiras));
    jk.appendChild(jt);
    jRacs.appendChild(jk);
  });
  hal.appendChild(jRacs);

  var hibak = Object.keys(state.hibaprofil || {}).sort(function (a, b) { return state.hibaprofil[b] - state.hibaprofil[a]; });
  hal.appendChild(el('h3', '', 'Típushiba-profil'));
  if (hibak.length) {
    hal.appendChild(el('p', '', 'Ezekkel a hibatípusokkal találkoztál eddig (a legutóbbi próbálkozásokból):'));
    var hLista = el('div', 'cimke-sor');
    hibak.slice(0, 8).forEach(function (h) { hLista.appendChild(UI.cimke(h + ' × ' + state.hibaprofil[h])); });
    hal.appendChild(hLista);
    var gy = UI.link('Célzott gyakorlás a gyenge típusokra →', 'ismetles.html#celzott', 'btn btn-small btn-primary');
    gy.style.marginTop = '10px';
    gy.style.display = 'inline-block';
    hal.appendChild(gy);
  } else {
    hal.appendChild(el('p', 'apro', 'Még nincs hibarekord. Ez nem baj: a hibák nyomok, amelyekből a rendszer kártyákat készít.'));
  }

  /* Profil, export/import, oklevél */
  hal.appendChild(el('h3', '', 'Profil és adatok'));
  var pSor = el('div', 'gomb-sor');
  var nevIn = el('input');
  nevIn.type = 'text';
  nevIn.maxLength = 40;
  nevIn.placeholder = 'Becenév';
  nevIn.value = state.nev || '';
  nevIn.setAttribute('aria-label', 'Becenév');
  nevIn.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:16px;background:var(--surface);color:var(--ink);';
  var nevMent = UI.btn('Becenév mentése', 'btn btn-small btn-primary');
  nevMent.addEventListener('click', function () { N.profil(state, nevIn.value); ment(); UI.toast('Becenév elmentve'); });
  pSor.appendChild(nevIn); pSor.appendChild(nevMent);
  hal.appendChild(pSor);
  hal.appendChild(el('p', 'apro', 'Minden adat a böngésződ saját tárolójában van. Nem kérünk e-mailt, és nem küldünk semmit a szerverre. Az exporttal saját fájlba mentheted, az importtal másik gépre viheted.'));
  var esSor = el('div', 'gomb-sor');
  var expGomb = UI.btn('⬇ Haladás exportálása (.json)', 'btn btn-small btn-ghost');
  expGomb.addEventListener('click', function () {
    var blob = new Blob([N.exportal(state)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pitonpont-haladas-' + utolso + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  var impInput = el('input');
  impInput.type = 'file';
  impInput.accept = 'application/json,.json';
  impInput.hidden = true;
  var impGomb = UI.btn('⬆ Haladás importálása', 'btn btn-small btn-ghost');
  impGomb.addEventListener('click', function () { impInput.click(); });
  impInput.addEventListener('change', function () {
    var fajl = impInput.files && impInput.files[0];
    if (!fajl) { return; }
    var olvaso = new FileReader();
    olvaso.onload = function () {
      var uj = N.importal(String(olvaso.result || ''));
      if (!uj) { UI.toast('Ez a fájl nem érvényes PitonPont-mentés.'); return; }
      state = uj;
      ment();
      window.location.reload();
    };
    olvaso.readAsText(fajl);
  });
  esSor.appendChild(expGomb); esSor.appendChild(impGomb); esSor.appendChild(impInput);
  esSor.appendChild(UI.link('🎓 Oklevél', 'oklevel.html', 'btn btn-small btn-ghost'));
  esSor.appendChild(UI.link('🖼️ Portfólió', 'projektek.html#portfolio', 'btn btn-small btn-ghost'));
  hal.appendChild(esSor);
  app.appendChild(hal);

  /* ---------- Portfólió gyorsnézet ---------- */
  var port = el('section', 'kartya');
  port.appendChild(el('h2', '', '🧩 Portfólióm'));
  if ((state.projektek || []).length) {
    var pl = el('ul', 'lista-tiszta');
    state.projektek.forEach(function (p) {
      var li = el('li');
      li.appendChild(el('strong', '', p.cim));
      li.appendChild(el('span', 'apro', ' · ' + UI.datum(p.datum)));
      pl.appendChild(li);
    });
    port.appendChild(pl);
    port.appendChild(UI.link('Portfólió megnyitása →', 'projektek.html#portfolio', 'btn btn-small btn-primary'));
  } else {
    port.appendChild(el('p', 'apro', 'Még nincs mentett projekted. A leckék végén és a Projektek oldalon készíthetsz magadénak valót.'));
    port.appendChild(UI.link('Projektek megnyitása →', 'projektek.html', 'btn btn-small btn-ghost'));
  }
  app.appendChild(port);
}());

/* PitonPont – tanulói modell (localStorage, fiók nélkül is).
   XP, streak mentőnappal, jelvények, jegylista nélkül; büntető mechanika NINCS:
   szív/energia nincs, a hibázás nem vesz el semmit. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PitonTanulo = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var KULCS = 'pitonpont-tanulo-v1';

  function alap() {
    return {
      v: 1,
      nev: '',
      letrehozva: '',
      xp: 0,
      streak: { aktualis: 0, leghosszabb: 0, utolso: '', mentok: 2 },
      jelvenyek: [],
      leckek: {},
      feladatok: {},
      kiserletek: [],
      hibaprofil: {},
      fogalomTudas: {},
      srs: {},
      tutor: { nap: '', hasznalt: 0, osszesToken: 0, naplo: [] },
      felmeres: {},
      galeria: [],
      osztalyok: [],
      projektek: [],
      beallitasok: { tutorMod: 'teljes', osztalyKod: '' }
    };
  }

  function taroloAlap() {
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
  }

  function betolt(tarolo) {
    tarolo = tarolo || taroloAlap();
    var s = alap();
    if (!tarolo) { return s; }
    try {
      var nyers = tarolo.getItem(KULCS);
      if (!nyers) { return s; }
      var mentett = JSON.parse(nyers);
      Object.keys(s).forEach(function (k) {
        if (mentett && mentett[k] !== undefined && mentett[k] !== null) { s[k] = mentett[k]; }
      });
      s.streak = Object.assign(alap().streak, s.streak || {});
      s.tutor = Object.assign(alap().tutor, s.tutor || {});
      s.beallitasok = Object.assign(alap().beallitasok, s.beallitasok || {});
    } catch (e) { /* sérült tároló: tiszta lappal indulunk, adat nem vész el a fájlból */ }
    return s;
  }

  function ment(state, tarolo) {
    tarolo = tarolo || taroloAlap();
    if (!tarolo) { return false; }
    try {
      tarolo.setItem(KULCS, JSON.stringify(state));
      /* A fejléc XP-jelzője (nav.js) azonnal frissüljön. */
      if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('piton:tanulo-mentve'));
      }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Dátumok (YYYY-MM-DD, helyi idő) ---------- */
  function ketjegy(n) { return (n < 10 ? '0' : '') + n; }

  function datumSzoveg(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ketjegy(d.getMonth() + 1) + '-' + ketjegy(d.getDate());
  }

  function mai() { return datumSzoveg(new Date()); }

  function napHozzaad(ma, napok) {
    var p = String(ma).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + (Number(napok) || 0));
    return datumSzoveg(d);
  }

  function napKulombseg(a, b) {
    var pa = String(a).split('-'), pb = String(b).split('-');
    var da = Date.UTC(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]));
    var db = Date.UTC(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2]));
    return Math.round((db - da) / 86400000);
  }

  function profil(state, nev) {
    state.nev = String(nev || '').trim().slice(0, 40);
    if (!state.letrehozva) { state.letrehozva = mai(); }
    return state.nev;
  }

  /* ---------- XP ---------- */
  function xpHozzaad(state, pont) {
    pont = Math.max(0, Math.floor(Number(pont) || 0));
    var elozo = szintAllapot(state.xp);
    state.xp = (Number(state.xp) || 0) + pont;
    var uj = szintAllapot(state.xp);
    return {
      hozzaadva: pont,
      xp: state.xp,
      szint: uj.szint,
      nev: uj.nev,
      szintValtas: uj.szint > elozo.szint,
      elozoNev: elozo.nev
    };
  }

  var SZINTEK = [
    { szint: 1, nev: 'Kezdő', xp: 0 }, { szint: 2, nev: 'Felfedező', xp: 100 },
    { szint: 3, nev: 'Gyakorló', xp: 250 }, { szint: 4, nev: 'Építő', xp: 500 },
    { szint: 5, nev: 'Mester', xp: 900 }, { szint: 6, nev: 'Nagymester', xp: 1500 }
  ];

  function szintAllapot(xp) {
    var x = Math.max(0, Number(xp) || 0);
    var akt = SZINTEK[0], kov = null;
    for (var i = 0; i < SZINTEK.length; i++) {
      if (x >= SZINTEK[i].xp) { akt = SZINTEK[i]; kov = SZINTEK[i + 1] || null; }
    }
    return {
      szint: akt.szint, nev: akt.nev, xp: x,
      kovetkezo: kov ? { nev: kov.nev, xp: kov.xp, hatra: kov.xp - x } : null,
      haladas: kov ? Math.max(0, Math.min(1, (x - akt.xp) / (kov.xp - akt.xp))) : 1
    };
  }

  /* ---------- Streak mentőnappal ----------
     Egy kihagyott nap nem törli a sorozatot, ha van mentőnap (max 2).
     Ha elfogyott, a sorozat újraindul 1-ről, de a leghosszabb megmarad.
     A hétvége külön nem számít: a mentőnap bármely kihagyott napra használható. */
  function napiBelepes(state, ma) {
    ma = ma || mai();
    var s = state.streak;
    var elozo = s.aktualis || 0;
    var mentett = 0;
    if (!s.utolso) {
      s.aktualis = 1;
    } else if (s.utolso === ma) {
      return { aktualis: s.aktualis, valtozas: 0, mentett: 0, mentok: s.mentok, ma: ma };
    } else {
      var diff = napKulombseg(s.utolso, ma);
      if (diff <= 0) {
        return { aktualis: s.aktualis, valtozas: 0, mentett: 0, mentok: s.mentok, ma: ma };
      }
      if (diff === 1) {
        s.aktualis = elozo + 1;
      } else {
        var kihagyott = diff - 1;
        if (kihagyott <= (s.mentok || 0)) {
          s.mentok = (s.mentok || 0) - kihagyott;
          s.aktualis = elozo + 1;
          mentett = kihagyott;
        } else {
          s.aktualis = 1;
        }
      }
    }
    s.utolso = ma;
    s.leghosszabb = Math.max(s.leghosszabb || 0, s.aktualis);
    return {
      aktualis: s.aktualis,
      valtozas: s.aktualis - elozo,
      mentett: mentett,
      mentok: s.mentok,
      leghosszabb: s.leghosszabb,
      ma: ma
    };
  }

  /* ---------- Jelvények (csak pozitív mérföldkövek) ---------- */
  var JELVENY_SZABALYOK = {
    elso_program: function (s) { return megoldottDb(s) >= 1; },
    elso_lecke: function (s) { return Object.keys(s.leckek).length >= 1; },
    ciklusmester: function (s) { return s.fogalomTudas && s.fogalomTudas.ciklus && s.fogalomTudas.ciklus.szazalek >= 100; },
    hibavadasz: function (s) { return Object.keys(s.hibaprofil || {}).length >= 3; },
    kitarto: function (s) { return Object.keys(s.feladatok || {}).some(function (id) { var f = s.feladatok[id]; return f.megoldva && f.probalkozasok >= 3; }); },
    tizes: function (s) { return megoldottDb(s) >= 10; },
    hetnapos: function (s) { return (s.streak && s.streak.leghosszabb) >= 7; },
    ismetlo: function (s) { return Object.keys(s.srs || {}).some(function (id) { return (s.srs[id].ismetles || 0) >= 1; }); },
    projektes: function (s) { return (s.projektek || []).length >= 1; },
    vizsgaeles: function (s) { return Object.keys(s.feladatok || {}).some(function (id) { return id.indexOf('vizsga:') === 0 && s.feladatok[id].megoldva; }); },
    galerias: function (s) { return (s.galeria || []).some(function (g) { return g.sajat; }); }
  };

  function megoldottDb(s) {
    return Object.keys(s.feladatok || {}).filter(function (id) { return s.feladatok[id].megoldva; }).length;
  }

  function jelvenyEllenorzes(state) {
    var ujak = [];
    Object.keys(JELVENY_SZABALYOK).forEach(function (id) {
      if (state.jelvenyek.indexOf(id) === -1 && JELVENY_SZABALYOK[id](state)) {
        state.jelvenyek.push(id);
        ujak.push(id);
      }
    });
    return ujak;
  }

  /* ---------- Próbálkozás rögzítése ----------
     adat: {feladatId, tipus, siker, reszpont, hibak:[hibatipus], tippek, tutorKorok,
            nehezseg, xp, fogalom, tema, forras} */
  function kiserletRogzit(state, adat, ma) {
    adat = adat || {};
    ma = ma || mai();
    var id = String(adat.feladatId || 'ismeretlen');
    var elozo = state.feladatok[id];
    var ujMegoldas = !!adat.siker && !(elozo && elozo.megoldva);

    var bejegyzes = {
      feladatId: id,
      siker: !!adat.siker,
      reszpont: Math.max(0, Math.min(1, Number(adat.reszpont) || 0)),
      hibak: (adat.hibak || []).slice(0, 3),
      datum: ma
    };
    state.kiserletek.push(bejegyzes);
    if (state.kiserletek.length > 300) { state.kiserletek = state.kiserletek.slice(-300); }

    (adat.hibak || []).forEach(function (tipus) {
      var t = String(tipus || '');
      if (!t) { return; }
      state.hibaprofil[t] = (state.hibaprofil[t] || 0) + 1;
    });

    if (!elozo) {
      elozo = state.feladatok[id] = {
        megoldva: false, probalkozasok: 0, legjobbReszpont: 0,
        tippek: 0, tutorKorok: 0, datum: ma, tipus: adat.tipusa || '', forras: adat.forras || ''
      };
    }
    elozo.probalkozasok += 1;
    elozo.legjobbReszpont = Math.max(elozo.legjobbReszpont || 0, bejegyzes.reszpont);
    elozo.tippek = Math.max(elozo.tippek || 0, Number(adat.tippek) || 0);
    elozo.tutorKorok = (elozo.tutorKorok || 0) + (Number(adat.tutorKorok) || 0);
    elozo.datum = ma;
    if (adat.siker) { elozo.megoldva = true; elozo.megoldasDatum = elozo.megoldasDatum || ma; }
    if (adat.tagek) { elozo.tagek = adat.tagek; }

    var fogalom = adat.fogalom;
    if (fogalom && (adat.siker || Number(adat.reszpont) > 0)) {
      var elozoF = state.fogalomTudas[fogalom] || { szazalek: 0 };
      var ertek = adat.siker ? 100 : Math.round(bejegyzes.reszpont * 100);
      state.fogalomTudas[fogalom] = {
        szazalek: Math.max(elozoF.szazalek || 0, ertek),
        datum: ma
      };
    }

    var kapott = 0;
    if (ujMegoldas && Number(adat.xp) > 0) { kapott = xpHozzaad(state, adat.xp).hozzaadva; }
    var ujJelvenyek = jelvenyEllenorzes(state);
    return { ujMegoldas: ujMegoldas, xp: kapott, ujJelvenyek: ujJelvenyek };
  }

  function leckeKesz(state, leckeId, pont, ma) {
    ma = ma || mai();
    var elozo = state.leckek[leckeId];
    var uj = !(elozo && elozo.kesz);
    state.leckek[leckeId] = {
      kesz: true,
      datum: elozo && elozo.datum ? elozo.datum : ma,
      lepes: Math.max((elozo && elozo.lepes) || 0, 10)
    };
    var xp = 0;
    if (uj && Number(pont) > 0) { xp = xpHozzaad(state, pont).hozzaadva; }
    return { uj: uj, xp: xp, ujJelvenyek: jelvenyEllenorzes(state) };
  }

  function lepesMent(state, leckeId, lepes) {
    var l = state.leckek[leckeId] || { kesz: false, datum: mai(), lepes: 0 };
    l.lepes = Math.max(l.lepes || 0, Number(lepes) || 0);
    state.leckek[leckeId] = l;
    return l;
  }

  /* ---------- Készültség (érettségi / témánkénti mastery) ----------
     tetelek: [{id, tema, tipus, pont}] – a feladatbank címkéi. */
  function keszultseg(state, tetelek) {
    tetelek = Array.isArray(tetelek) ? tetelek : [];
    var temak = {};
    var tipusok = {};
    var ossz = { osszes: 0, kesz: 0, pontOssz: 0, pontKesz: 0 };
    tetelek.forEach(function (t) {
      var tema = t.tema || 'Egyéb';
      var tip = t.tipus || 'Egyéb';
      if (!temak[tema]) { temak[tema] = { nev: tema, osszes: 0, kesz: 0, pontOssz: 0, pontKesz: 0, reszpontOssz: 0 }; }
      if (!tipusok[tip]) { tipusok[tip] = { nev: tip, osszes: 0, kesz: 0, pontOssz: 0, pontKesz: 0, reszpontOssz: 0 }; }
      var f = state.feladatok[t.id];
      var pont = Number(t.pont) || 1;
      [temak[tema], tipusok[tip], ossz].forEach(function (c) {
        c.osszes += 1;
        c.pontOssz += pont;
        if (f && f.megoldva) { c.kesz += 1; c.pontKesz += pont; }
        if (f) { c.reszpontOssz = (c.reszpontOssz || 0) + (f.legjobbReszpont || 0) * pont; }
      });
    });
    function zaro(c) {
      c.szazalek = Math.round((c.pontOssz ? (c.pontKesz / c.pontOssz) * 100 : 0));
      c.reszszazalek = Math.round((c.pontOssz ? c.reszpontOssz / c.pontOssz * 100 : 0));
      return c;
    }
    var temaLista = Object.keys(temak).map(function (k) { return zaro(temak[k]); });
    var tipusLista = Object.keys(tipusok).map(function (k) { return zaro(tipusok[k]); });
    temaLista.sort(function (a, b) { return b.szazalek - a.szazalek || a.nev.localeCompare(b.nev, 'hu'); });
    tipusLista.sort(function (a, b) { return a.szazalek - b.szazalek || a.nev.localeCompare(b.nev, 'hu'); });
    return {
      osszesen: zaro(ossz),
      temak: temaLista,
      tipusok: tipusLista
    };
  }

  /* ---------- SRS (időközönkénti ismétlés) ---------- */
  var SRS_NAPOS = [1, 3, 7, 21, 45, 90];

  function srsHozzaad(state, kartya, ma) {
    ma = ma || mai();
    if (!kartya || !kartya.id) { return null; }
    if (state.srs[kartya.id]) { return state.srs[kartya.id]; }
    state.srs[kartya.id] = {
      id: kartya.id,
      kerdes: String(kartya.kerdes || ''),
      valasz: String(kartya.valasz || ''),
      forras: String(kartya.forras || ''),
      tema: String(kartya.tema || ''),
      kovetkezo: ma,
      intervallum: 0,
      ismetles: 0,
      nehezseg: 0
    };
    return state.srs[kartya.id];
  }

  function srsEsedekes(state, ma) {
    ma = ma || mai();
    return Object.keys(state.srs).map(function (id) { return state.srs[id]; })
      .filter(function (k) { return !k.kovetkezo || k.kovetkezo <= ma; })
      .sort(function (a, b) { return String(a.kovetkezo).localeCompare(String(b.kovetkezo)); });
  }

  /* foku: 'ujra' | 'nehez' | 'jo' | 'konnyu' – az 'ujra' csak korábbra hozza a kártyát, nem büntet. */
  function srsErtekel(state, id, foku, ma) {
    ma = ma || mai();
    var k = state.srs[id];
    if (!k) { return null; }
    var idx = Math.min(k.ismetles || 0, SRS_NAPOS.length - 1);
    var nap;
    if (foku === 'ujra') { k.ismetles = 0; nap = 1; k.nehezseg = (k.nehezseg || 0) + 1; }
    else if (foku === 'nehez') { nap = SRS_NAPOS[Math.max(0, idx - 1)]; k.nehezseg = (k.nehezseg || 0) + 1; }
    else if (foku === 'konnyu') { k.ismetles = Math.min(idx + 2, SRS_NAPOS.length - 1); nap = SRS_NAPOS[k.ismetles]; }
    else { k.ismetles = Math.min(idx + 1, SRS_NAPOS.length - 1); nap = SRS_NAPOS[k.ismetles]; }
    k.intervallum = nap;
    k.kovetkezo = napHozzaad(ma, nap);
    k.utolso = ma;
    return k;
  }

  /* ---------- Tutor-keret ---------- */
  var TUTOR_NAPILIMIT = 12;

  function tutorKvota(state, ma, limit) {
    ma = ma || mai();
    limit = Number(limit) || TUTOR_NAPILIMIT;
    var t = state.tutor;
    if (t.nap !== ma) { t.nap = ma; t.hasznalt = 0; }
    return { hasznalt: t.hasznalt, limit: limit, maradt: Math.max(0, limit - t.hasznalt), ma: ma };
  }

  function tutorHasznal(state, ma, tokenek) {
    ma = ma || mai();
    tutorKvota(state, ma);
    state.tutor.hasznalt += 1;
    state.tutor.osszesToken = (state.tutor.osszesToken || 0) + Math.max(0, Number(tokenek) || 0);
    state.tutor.naplo.push({ nap: ma, tokenek: Math.max(0, Number(tokenek) || 0) });
    if (state.tutor.naplo.length > 100) { state.tutor.naplo = state.tutor.naplo.slice(-100); }
    return state.tutor;
  }

  /* ---------- Oklevél (ingyenes teljesítési igazolás, ellenőrző kóddal) ---------- */
  function oklevelAdat(state) {
    return {
      nev: state.nev || 'Névtelen tanuló',
      xp: Number(state.xp) || 0,
      leckek: Object.keys(state.leckek || {}).length,
      feladatok: Object.keys(state.feladatok || {}).filter(function (id) { return state.feladatok[id].megoldva; }).length,
      datum: mai()
    };
  }

  function fnv(szoveg) {
    var h = 2166136261;
    for (var i = 0; i < szoveg.length; i++) {
      h ^= szoveg.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  function oklevelKod(adat) {
    return fnv([adat.nev, adat.xp, adat.leckek, adat.feladatok, adat.datum].join('|'));
  }

  function oklevelEllenorzes(kod, adat) {
    return String(kod || '').toLowerCase() === oklevelKod(adat);
  }

  /* ---------- Export / import (átjárhatóság, PWA-mentés) ---------- */
  function exportal(state) {
    return JSON.stringify(state);
  }

  function importal(szoveg) {
    try {
      var nyers = JSON.parse(String(szoveg || ''));
      if (!nyers || typeof nyers !== 'object' || Array.isArray(nyers)) { return null; }
      var s = alap();
      Object.keys(s).forEach(function (k) {
        if (nyers[k] !== undefined && nyers[k] !== null) { s[k] = nyers[k]; }
      });
      s.streak = Object.assign(alap().streak, s.streak || {});
      s.tutor = Object.assign(alap().tutor, s.tutor || {});
      s.xp = Math.max(0, Number(s.xp) || 0);
      return s;
    } catch (e) { return null; }
  }

  return {
    KULCS: KULCS,
    alap: alap,
    betolt: betolt,
    ment: ment,
    mai: mai,
    napHozzaad: napHozzaad,
    napKulombseg: napKulombseg,
    profil: profil,
    xpHozzaad: xpHozzaad,
    szintAllapot: szintAllapot,
    SZINTEK: SZINTEK,
    napiBelepes: napiBelepes,
    JELVENY_SZABALYOK: JELVENY_SZABALYOK,
    jelvenyEllenorzes: jelvenyEllenorzes,
    megoldottDb: megoldottDb,
    kiserletRogzit: kiserletRogzit,
    leckeKesz: leckeKesz,
    lepesMent: lepesMent,
    keszultseg: keszultseg,
    SRS_NAPOS: SRS_NAPOS,
    srsHozzaad: srsHozzaad,
    srsEsedekes: srsEsedekes,
    srsErtekel: srsErtekel,
    TUTOR_NAPILIMIT: TUTOR_NAPILIMIT,
    tutorKvota: tutorKvota,
    tutorHasznal: tutorHasznal,
    oklevelAdat: oklevelAdat,
    oklevelKod: oklevelKod,
    oklevelEllenorzes: oklevelEllenorzes,
    exportal: exportal,
    importal: importal
  };
}));

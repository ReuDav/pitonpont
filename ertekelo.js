/* PitonPont – értékelő mag (tiszta függvények, teszthez is).
   Látható és rejtett tesztek, részpontszám, első bukó teszt várt vs. kapott
   értékkel, tipp-létra ára, XP és szintszámítás. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PitonErtekelo = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Egységes kimenet-összehasonlítás: a sorvégi szóközök és a záró üres sorok nem számítanak. */
  function szovegNormal(szoveg) {
    return String(szoveg === null || szoveg === undefined ? '' : szoveg)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map(function (sor) { return sor.replace(/[ \t]+$/g, ''); })
      .join('\n')
      .replace(/^\n+/, '')
      .replace(/\n+$/, '');
  }

  function ertekNormal(ertek) {
    if (typeof ertek === 'number') {
      if (isFinite(ertek) && Math.floor(ertek) === ertek) { return ertek; }
      return Math.round(ertek * 1e9) / 1e9;
    }
    if (Array.isArray(ertek)) { return ertek.map(ertekNormal); }
    return ertek;
  }

  function egyezik(teszt, eredmeny) {
    if (!eredmeny) { return false; }
    if (eredmeny.hiba) { return false; }
    if (teszt.tipus === 'funkcio') {
      if (!eredmeny.ok) { return false; }
      return JSON.stringify(ertekNormal(eredmeny.kapt)) === JSON.stringify(ertekNormal(teszt.vart));
    }
    if (!eredmeny.ok) { return false; }
    return szovegNormal(eredmeny.kapt) === szovegNormal(teszt.vart);
  }

  /* tesztek: [{id, tipus:'stdout'|'funkcio', lathato, nev?, bemenet?, hivas?, vart}]
     eredmenyek: [{id, ok, kapt, hiba}] (a sorrend nem számít) */
  function ertekel(tesztek, eredmenyek, opciok) {
    tesztek = Array.isArray(tesztek) ? tesztek : [];
    eredmenyek = Array.isArray(eredmenyek) ? eredmenyek : [];
    opciok = opciok || {};
    var map = {};
    eredmenyek.forEach(function (r) { if (r && r.id !== undefined) { map[r.id] = r; } });
    var reszletek = [];
    var elsoBukas = null;
    var osszes = 0, atment = 0;
    var lathato = { osszes: 0, atment: 0 };
    var rejtett = { osszes: 0, atment: 0 };
    tesztek.forEach(function (t, index) {
      var r = map[t.id] || null;
      var ok = egyezik(t, r);
      var lathatoE = t.lathato !== false;
      osszes += 1;
      if (ok) { atment += 1; }
      if (lathatoE) { lathato.osszes += 1; if (ok) { lathato.atment += 1; } }
      else { rejtett.osszes += 1; if (ok) { rejtett.atment += 1; } }
      var elem = {
        id: t.id,
        tipus: t.tipus || 'stdout',
        lathato: lathatoE,
        nev: t.nev || (lathatoE ? 'Látható teszt' : 'Rejtett teszt'),
        ok: ok,
        vart: t.vart,
        kapt: r ? r.kapt : null,
        bemenet: t.bemenet,
        hivas: t.hivas,
        hiba: r && r.hiba ? r.hiba : null,
        sorszam: index + 1
      };
      reszletek.push(elem);
      if (!ok && !elsoBukas) { elsoBukas = elem; }
    });
    var siker = osszes > 0 && atment === osszes;
    var arany = osszes ? atment / osszes : 0;
    var maxPont = Number(opciok.maxPont);
    var e = {
      osszes: osszes,
      atment: atment,
      sikeres: siker,
      reszpont: arany,
      szazalek: Math.round(arany * 100),
      lathato: lathato,
      rejtett: rejtett,
      elsoBukas: elsoBukas,
      reszletek: reszletek
    };
    if (maxPont > 0) {
      e.maxPont = maxPont;
      e.pont = Math.round(maxPont * arany * 2) / 2;
    }
    e.uzenet = uzenet(e);
    return e;
  }

  function uzenet(e) {
    if (!e.osszes) { return 'Ehhez a feladathoz nincs teszt.'; }
    if (e.sikeres) {
      return 'Minden teszt átment (' + e.atment + '/' + e.osszes + '). ' +
        (e.rejtett.osszes ? 'A rejtett tesztek is rendben vannak.' : '');
    }
    var b = e.elsoBukas;
    var resz = 'Részeredmény: ' + e.atment + '/' + e.osszes + ' teszt (' + e.szazalek + '%).';
    if (!b) { return resz; }
    if (b.hiba) {
      var hol = b.lathato ? 'A(z) ' + b.sorszam + '. látható teszt' : 'Egy rejtett teszt';
      return resz + ' ' + hol + ' futtatásakor a program hibával megállt. Nézd meg a hibaüzenetet a Futtatás fülön.';
    }
    if (b.lathato) {
      return resz + ' Az első bukó teszt a(z) ' + b.sorszam + '. látható teszt. Várt eredmény: `' + mutat(b.vart) + '`, a program ezt adta: `' + mutat(b.kapt) + '`.';
    }
    return resz + ' A rejtett tesztek közül nem ment át mindegyik. A látható tesztek és a mintabemenet alapján gondold át a szélső eseteket (pl. üres lista, nulla, egyetlen elem).';
  }

  function mutat(ertek) {
    if (ertek === null || ertek === undefined) { return '(nincs)'; }
    if (typeof ertek === 'string') { return ertek === '' ? '(üres)' : ertek; }
    try { return JSON.stringify(ertek); } catch (e) { return String(ertek); }
  }

  /* Tipp-létra: 1. irány (ingyenes), 2. részlet (8 XP), 3. megoldás-részlet (20 XP). */
  var TIPP_KOLTSEG = [0, 8, 20];
  var TIPP_NEV = ['Irány', 'Részlet', 'Megoldás-részlet'];

  function tippKoltseg(szint) {
    szint = Number(szint) || 1;
    return TIPP_KOLTSEG[Math.max(1, Math.min(3, szint)) - 1];
  }

  /* hasznalt: hány tippet kért már el a tanuló (0..3) */
  function tippLetra(tippek, hasznalt) {
    tippek = Array.isArray(tippek) ? tippek : [];
    var h = Math.max(0, Math.min(tippek.length, Number(hasznalt) || 0));
    if (h >= tippek.length) {
      return { kovetkezo: null, hasznalt: h, osszes: tippek.length, koltseg: 0, kesz: true };
    }
    return {
      kovetkezo: { szint: h + 1, nev: TIPP_NEV[h] || ('Tipp ' + (h + 1)), szoveg: tippek[h], koltseg: tippKoltseg(h + 1) },
      hasznalt: h,
      osszes: tippek.length,
      koltseg: tippKoltseg(h + 1),
      kesz: false
    };
  }

  function tippekKoltsege(hasznalt) {
    var sum = 0;
    for (var i = 1; i <= (Number(hasznalt) || 0); i++) { sum += tippKoltseg(i); }
    return sum;
  }

  var TUTOR_KOLTSEG = 5;

  /* XP egy feladatért. Nehezseg: 1..3. Az ismételt megoldás 0 XP-t ad (nem büntetés, csak nem jutalom). */
  function xp(opciok) {
    opciok = opciok || {};
    var nehezseg = Math.max(1, Math.min(3, Number(opciok.nehezseg) || 1));
    var alap = nehezseg * 10;
    if (opciok.ujra) { return 0; }
    var levonas = tippekKoltsege(opciok.tippek) + (Number(opciok.tutorKorok) || 0) * TUTOR_KOLTSEG;
    return Math.max(5, alap - levonas);
  }

  var SZINTEK = [
    { szint: 1, nev: 'Kezdő', xp: 0 },
    { szint: 2, nev: 'Felfedező', xp: 100 },
    { szint: 3, nev: 'Gyakorló', xp: 250 },
    { szint: 4, nev: 'Építő', xp: 500 },
    { szint: 5, nev: 'Mester', xp: 900 },
    { szint: 6, nev: 'Nagymester', xp: 1500 }
  ];

  function szint(xpPont) {
    var x = Math.max(0, Number(xpPont) || 0);
    var akt = SZINTEK[0];
    var kov = null;
    for (var i = 0; i < SZINTEK.length; i++) {
      if (x >= SZINTEK[i].xp) { akt = SZINTEK[i]; kov = SZINTEK[i + 1] || null; }
    }
    var haladas = 1;
    if (kov) { haladas = (x - akt.xp) / (kov.xp - akt.xp); }
    return {
      szint: akt.szint,
      nev: akt.nev,
      xp: x,
      kovetkezo: kov ? { nev: kov.nev, xp: kov.xp, hatra: kov.xp - x } : null,
      haladas: Math.max(0, Math.min(1, haladas))
    };
  }

  function idoFormaz(mp) {
    var m = Math.max(0, Math.floor(Number(mp) || 0));
    var p = Math.floor(m / 60), s = m % 60;
    return (p < 10 ? '0' : '') + p + ':' + (s < 10 ? '0' : '') + s;
  }

  return {
    szovegNormal: szovegNormal,
    ertekNormal: ertekNormal,
    ertekel: ertekel,
    tippKoltseg: tippKoltseg,
    tippLetra: tippLetra,
    tippekKoltsege: tippekKoltsege,
    TIPP_KOLTSEG: TIPP_KOLTSEG,
    TIPP_NEV: TIPP_NEV,
    TUTOR_KOLTSEG: TUTOR_KOLTSEG,
    xp: xp,
    szint: szint,
    SZINTEK: SZINTEK,
    idoFormaz: idoFormaz
  };
}));

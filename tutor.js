/* PitonPont – szókratészi magyar AI tutor (megosztott mag).
   Ugyanez a fájl fut a böngészőben (window.PitonTutor) és a szerveroldali
   függvényben (api/tutor.js: require('../tutor.js')).
   Szabály: SOHA nem ad kész megoldást, kérdésekkel vezet; a válasz ellenőrzésen megy át.
   Ha nincs beállított LLM-kulcs, a helyi szabályalapú motor válaszol (ingyenes, offline). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PitonTutor = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LIMITEK = {
    maxBemenet: 6000,      // karakter a kontextusból (kb. 1500 token)
    maxKimenet: 400,       // token a modell válaszára
    maxKorok: 12,          // naponta (a tanulói modell is számolja)
    xpKoltseg: 5           // XP / kör
  };

  var SYSTEM_PROMPT = [
    'Te a PitonPont magyar Python-oktatóplatform szókratészi tutora vagy.',
    'A tanuló kezdő vagy érettségire készülő diák; magyarul beszélsz, világosan és türelmesen.',
    'Python kulcsszavakat (if, for, def, return) soha ne magyaríts, csak magyarázd a szerepüket.',
    'A legfontosabb szabály: SOHA nem adsz meg kész megoldást, és nem írsz le annyi kódot, amit a tanuló szó szerint be tud másolni a megoldás helyére.',
    'Egy válaszban legfeljebb 2 rövid bekezdést írj (legfeljebb 90 szó), és a végén pontosan EGY kérdést tegyél fel, amely a tanuló következő gondolkodási lépésére irányít.',
    'A tanuló kódjára és a hibaüzenetére hivatkozz sorszámmal (pl. „a 4. sorban”). Ha a hiba oka egy fogalom félreértése, egy rövid ellenőrző kérdéssel tárd fel (pl. „Mit ad vissza az input()?”).',
    'A hibát soha ne a tanulónak tulajdonítsd: ne írd, hogy hibázott, figyelmetlen volt vagy rosszul csinálta. A program viselkedéséről beszélj.',
    'Ha a tanuló kész megoldást kér, udvariasan utasítsd el, és kérdezz rá, hol akadt el; ajánld a tipp-létra következő fokát.',
    'Ha a tanuló 3 kör után sem jut előre, javasold a tipp-létra következő szintjét vagy a tanár segítségét; ne oldd meg helyette.',
    'Vizsga (próbaérettségi, dolgozat) közben nem segítesz: ilyenkor csak annyit írj, hogy dolgozat módban a tutor nem használható.',
    'Ne találj ki a feladatban nem szereplő követelményt, és ne állíts a tanuló kódjáról olyat, ami nem szerepel a kontextusban.',
    'A válaszod végén ne legyen kódblokk teljes megoldással; legfeljebb egy rövid kódrészletet (egy kifejezés vagy egy sor) mutathatsz példaként, ha a kérdéshez elengedhetetlen.'
  ].join(' ');

  var MODOK = {
    teljes: { nev: 'Teljes tutor', leiras: 'Szókratészi kérdésekkel segít (alapértelmezés).' },
    hint: { nev: 'Csak tipp-létra', leiras: 'A tutor csak a tipp-létra következő fokát ajánlja fel, saját kérdést nem tesz fel.' },
    kikapcsolva: { nev: 'Kikapcsolva', leiras: 'Dolgozat vagy tanári beállítás miatt a tutor nem használható.' }
  };

  function becsultToken(szoveg) {
    return Math.ceil(String(szoveg || '').length / 4);
  }

  function vag(szoveg, max) {
    szoveg = String(szoveg === null || szoveg === undefined ? '' : szoveg);
    if (szoveg.length <= max) { return szoveg; }
    return szoveg.slice(0, max) + '\n… (rövidítve)';
  }

  function hibaSzoveg(hiba) {
    if (!hiba) { return 'A program hibaüzenet nélkül futott le (vagy még nem futott).'; }
    if (typeof hiba === 'string') { return hiba; }
    var reszek = [];
    reszek.push('Típus: ' + (hiba.tipus || hiba.type || 'ismeretlen'));
    if (hiba.sor) { reszek.push('Sor: ' + hiba.sor + (hiba.sorSzoveg ? ' – `' + hiba.sorSzoveg + '`' : '')); }
    if (hiba.miTorten) { reszek.push('Mi történt: ' + hiba.miTorten); }
    if (hiba.miert) { reszek.push('Miért: ' + hiba.miert); }
    var nyers = hiba.eredeti && hiba.eredeti.message ? hiba.eredeti.message : (hiba.message || hiba.uzenet || '');
    if (nyers) { reszek.push('Eredeti üzenet: ' + nyers); }
    return reszek.join('\n');
  }

  /* Feladathoz kötött kontextus – nincs nyers chatelőzmény, csak a feladat, a kód, a hiba és a típushiba-profil. */
  function kontextus(o) {
    o = o || {};
    var reszek = [];
    if (o.leckeCim) { reszek.push('Lecke: ' + o.leckeCim); }
    if (o.feladat) { reszek.push('Feladat:\n' + vag(o.feladat, 1500)); }
    if (o.minta) { reszek.push('Minta bemenet → kimenet:\n' + vag(o.minta, 500)); }
    reszek.push('A tanuló kódja:\n```python\n' + vag(o.kod || '(még üres)', 2500) + '\n```');
    reszek.push('Legutóbbi hiba / állapot:\n' + vag(hibaSzoveg(o.hiba), 900));
    if (o.elozoHibak && o.elozoHibak.length) {
      reszek.push('A tanuló korábbi típushibái (típushiba-profil): ' + o.elozoHibak.slice(0, 5).join(', ') + '.');
    }
    if (o.tippSzint) { reszek.push('A tanuló már a tipp-létra ' + o.tippSzint + '. fokánál tart.'); }
    if (o.uzenet) { reszek.push('A tanuló kérdése: ' + vag(o.uzenet, 400)); }
    else { reszek.push('A tanuló csak annyit jelzett: „Elakadtam”. Kezdd egy rövid megfigyeléssel, majd kérdezz.'); }
    var szoveg = reszek.join('\n\n');
    if (szoveg.length > LIMITEK.maxBemenet) { szoveg = szoveg.slice(0, LIMITEK.maxBemenet) + '\n… (rövidítve)'; }
    return szoveg;
  }

  function normal(szoveg) {
    return String(szoveg || '').replace(/\s+/g, ' ').trim();
  }

  /* A modell válaszának ellenőrzése: nem szivárog-e ki a megoldás, van-e kérdés. */
  function ellenoriz(valasz, o) {
    o = o || {};
    valasz = String(valasz || '').trim();
    if (!valasz) { return { ok: false, okok: ['ures'], valasz: '' }; }
    var okok = [];
    var normValasz = normal(valasz);
    var megoldas = String(o.megoldas || '');
    if (megoldas) {
      var sorok = megoldas.split('\n').map(function (s) { return normal(s); })
        .filter(function (s) { return s.length >= 10; });
      for (var i = 0; i < sorok.length; i++) {
        if (normValasz.indexOf(sorok[i]) !== -1) { okok.push('megoldas-szivargas'); break; }
      }
    }
    if (/kész megoldás|teljes megoldás|ím[eé] a megoldás|másold be ezt|ezt írd be a kódba/i.test(valasz)) { okok.push('megoldas-igeret'); }
    var vanKerdes = valasz.indexOf('?') !== -1;
    if (!vanKerdes) { okok.push('nincs-kerdes'); }
    if (okok.length) {
      if (okok.length === 1 && okok[0] === 'nincs-kerdes') {
        return { ok: true, okok: okok, valasz: valasz + '\n\nMit gondolsz, melyik soron érdemes először változtatni?' };
      }
      return { ok: false, okok: okok, valasz: '' };
    }
    return { ok: true, okok: [], valasz: valasz };
  }

  /* ---------- Helyi szabályalapú szókratészi motor (LLM nélkül) ---------- */
  function hibakerdes(hiba) {
    var tipus = (hiba && (hiba.tipus || hiba.type)) || '';
    var sor = hiba && hiba.sor ? ' a(z) ' + hiba.sor + '. sorban' : '';
    switch (tipus) {
      case 'SyntaxError': return 'A Python' + sor + ' elakadt, mielőtt a program elindult volna. Mi zárja le a fejlécet (if, for, def) és a zárójeleket ebben a sorban?';
      case 'IndentationError':
      case 'TabError': return 'A behúzás számít a Pythonnak: hány szóközzel kezdődik' + (sor || ' az a sor') + ', és hány sor tartozik a fejléc alá?';
      case 'NameError': return 'A program egy nevet használ' + sor + ', amelyet korábban nem hozott létre. Hol adsz ennek a változónak értéket, és az a használat előtt van-e?';
      case 'TypeError': return 'A művelet' + sor + ' két különböző típusú értéket kapott. Milyen típusa van a `+` (vagy a függvény) két oldalán álló értéknek?';
      case 'ValueError': return 'Egy átalakítás' + sor + ' olyan szöveget kapott, amit nem tud számmá tenni. Pontosan mi érkezik be az `input()`-ból: számjegyek, szóköz, betű?';
      case 'ZeroDivisionError': return 'A program' + sor + ' nullával oszt. Mi adhat 0-t az osztó helyén, és honnan származik az az érték?';
      case 'IndexError': return 'A program' + sor + ' egy olyan elemre hivatkozik, amely nincs a listában vagy szövegben. Hány eleme van, és hányas indexre kérsz rá?';
      case 'KeyError': return 'A szótár' + sor + ' nem tartalmazza azt a kulcsot, amelyet kérsz. Milyen kulcsok vannak tényleg a szótárban?';
      case 'IdokorlatError':
      case 'TimeoutError': return 'A program' + sor + ' nem állt le magától, tehát a ciklus feltétele sosem lett hamis. Melyik változó változik minden ismétlésnél – vagy változik-e egyáltalán?';
      case 'AttributeError': return 'Az az érték' + sor + ' nem rendelkezik azzal a metódussal, amelyet hívsz. Milyen típusú, és annak milyen metódusai vannak?';
      case 'FileNotFoundError': return 'A program egy fájlt keres' + sor + ', amelyet nem talál. Pontosan hogyan írtad le az útvonalat, és hol van a fájl?';
      case 'EOFError': return 'A program több beolvasást kér, mint amennyi bemenet van. Hányszor kell az `input()` a feladat szerint?';
      default: return 'A program hibával állt meg' + sor + '. Mit gondolsz, melyik utasításnál tért el a program attól, amit a feladat kér?';
    }
  }

  var KOVETKEZO_LEPES = {
    SyntaxError: 'Olvasd el újra a megjelölt sort, és keresd a hiányzó jelet a sor végén.',
    IndentationError: 'Igazítsd a behúzást az előző sorhoz (4 szóköz), majd futtasd újra.',
    TabError: 'Használj mindenhol 4 szóközt a Tab helyett.',
    NameError: 'Keresd meg, hol kellene létrehozni a változót, és írd be az értékadást a használat elé.',
    TypeError: 'Írasd ki a két érték típusát: `print(type(ertek))`, és alakítsd át, ha kell (`int()`, `float()`, `str()`).',
    ValueError: 'Írasd ki a beolvasott értéket: `print(repr(ertek))`, és nézd meg, mi van benne.',
    ZeroDivisionError: 'Írasd ki az osztót közvetlenül az osztás előtt, és vizsgáld meg, mikor lehet 0.',
    IndexError: 'Írasd ki a lista hosszát (`print(len(lista))`), és hasonlítsd össze az indexszel.',
    KeyError: 'Írasd ki a szótár kulcsait: `print(list(szotar))`.',
    IdokorlatError: 'Írd ki a ciklus elején a feltételben szereplő változót (pl. `print(i)`), és nézd meg, változik-e.',
    TimeoutError: 'Írd ki a ciklus elején a feltételben szereplő változót, és nézd meg, változik-e.',
    AttributeError: 'Írasd ki az érték típusát (`print(type(ertek))`), és nézd meg a metódus nevét.',
    FileNotFoundError: 'Ellenőrizd az útvonal pontos írását, és hogy létezik-e a fájl.',
    EOFError: 'Számold meg az `input()` hívásokat, és adj meg annyi bemeneti sort.'
  };

  var ALTALANOS_KERDESEK = [
    'Mit vársz, mit ír ki a program a mintabemenetre? Futtasd le a Futtatás gombbal, és hasonlítsd össze a minta kimenetével – melyik az első sor, ahol eltér?',
    'Olvasd végig a kódod sorait a feladat szempontjából: melyik sor felelős azért, amit a feladat kér, és melyik sor nem csinál semmit?',
    'Van olyan eset, amire a mintabemenet nem tér ki (üres lista, nulla, egyetlen elem)? Mi történne a kódoddal akkor?',
    'Ha kivennéd a ciklust (vagy a függvényt), és kézzel számolnád végig egy kis példán, ugyanaz jönne ki, mint a programban?'
  ];

  function helyi(o) {
    o = o || {};
    var kod = String(o.kod || '');
    var hiba = o.hiba || null;
    var tipus = hiba ? (hiba.tipus || hiba.type || '') : '';
    var uzenet = String(o.uzenet || '');
    var kerdes = '';
    var elso = '';
    var kovetkezo = '';
    var tippSzint = Number(o.tippSzint) || 0;
    var tippek = Array.isArray(o.tippek) ? o.tippek : [];

    if (/k[eé]sz megold|oldd meg|írd meg helyettem|add meg a k[oó]dot|megaold/i.test(uzenet)) {
      return {
        valasz: 'A kész megoldást nem adom meg – pont az a cél, hogy te találd meg. A tipp-létra következő foka viszont segít: ' +
          (tippSzint < tippek.length ? '„' + tippek[tippSzint] + '”' : 'kérj egy újabb tippet a „Tipp” gombbal.') +
          '\n\nMelyik részével akadtál el: a feladat értelmezése, a bemenet beolvasása vagy a számítás?',
        forras: 'helyi', kerdes: true
      };
    }
    if (tipus) {
      kerdes = hibakerdes(hiba);
      kovetkezo = KOVETKEZO_LEPES[tipus] || 'Írasd ki a hiba előtti értékeket, és nézd meg, hol tér el a várt működéstől.';
      elso = 'Nézzük meg együtt. ' + (hiba.miTorten ? 'A hibaüzenet szerint: ' + hiba.miTorten + ' ' : '');
    } else if (!kod.trim()) {
      elso = 'Még nincs kód a szerkesztőben. ';
      kerdes = 'Mi lehet az első sor, amit a feladat alapján be kell írnod?';
      kovetkezo = 'Írd be a legelső lépést (pl. a bemenet beolvasását vagy egy `print`-et), és futtasd le a Futtatás gombbal.';
    } else {
      elso = msgKezd(o);
      if (o.fuggveny && !/\breturn\b/.test(kod) && /def\s+/.test(kod)) {
        kerdes = 'A függvényedben van `return`, vagy a `print`-tel írod ki az eredményt? Mit vár a feladat: visszaadott értéket vagy kiírt szöveget?';
        kovetkezo = 'Ha a feladat visszaadott értéket vár, a függvény végén `return` legyen, ne `print`.';
      } else if (o.elvart && kod.indexOf('print') === -1) {
        kerdes = 'A feladat mit kér: a program írja ki az eredményt, vagy egy függvény adja vissza? A kódodban hol jelenik meg az eredmény?';
        kovetkezo = 'Használd a feladat által kért kimenetet (pl. `print(...)`), majd ellenőrizd a mintabemenettel.';
      } else {
        var idx = (Number(o.kor) || 0) % ALTALANOS_KERDESEK.length;
        if (o.elozoHibak && o.elozoHibak.length && (Number(o.kor) || 0) === 0) {
          var elozo = o.elozoHibak[0];
          kerdes = 'Legutóbb „' + elozo + '” típusú hibád volt. Most hol ellenőrzöd azt, ami akkor elakadt?';
          kovetkezo = 'Futtasd le a kódot a mintabemenettel, és hasonlítsd össze az első eltérő sort.';
        } else {
          kerdes = ALTALANOS_KERDESEK[idx];
          kovetkezo = 'Futtasd le a Futtatás gombbal, majd az Ellenőrzéssel, és nézd meg az első bukó tesztet.';
        }
      }
    }
    if (tippSzint >= 2 && tippek.length && tippSzint <= tippek.length) {
      kovetkezo = 'A tipp-létra ' + tippSzint + '. foka: „' + tippek[tippSzint - 1] + '”. ' + kovetkezo;
    }
    var valasz = (elso + kerdes + '\n\nMit próbálj most: ' + kovetkezo).trim();
    return { valasz: valasz, forras: 'helyi', kerdes: valasz.indexOf('?') !== -1 };
  }

  function msgKezd(o) {
    if (o.elsoKor) { return 'Kezdjük a feladattal. '; }
    return 'Rendben, nézzük meg lépésenként. ';
  }

  /* Egy tutor-kör: keret- és módellenőrzés, távoli LLM (ha van), helyi tartalék, guardrail. */
  function kerdez(o) {
    o = o || {};
    var mod = o.mod || 'teljes';
    return Promise.resolve().then(function () {
      if (mod === 'kikapcsolva') {
        return { ok: false, ok: 'kikapcsolva', valasz: 'A tutor most ki van kapcsolva (dolgozat vagy tanári beállítás miatt). A Futtatás és az Ellenőrzés gomb továbbra is segít.', forras: 'semmi' };
      }
      if (o.maradt !== undefined && o.maradt !== null && Number(o.maradt) <= 0) {
        return { ok: false, ok: 'keret', valasz: 'A mai tutor-kereted elfogyott. Holnap újra elérhető; addig a tipp-létra és a Futtatás segít.', forras: 'semmi' };
      }
      if (mod === 'hint') {
        return { ok: true, ok: 'hint', valasz: 'Csak tipp-létra módban vagy: a tutor saját kérdést nem tesz fel. Kérd a következő tippet a „Tipp” gombbal, és olvasd el figyelmesen.', forras: 'helyi', kerdes: false, xpKoltseg: 0 };
      }
      var helyiValasz = helyi(o);
      var vanBackend = !!o.backendUrl;
      if (!vanBackend || typeof fetch !== 'function' && !o.fetchFn) {
        return { ok: true, valasz: helyiValasz.valasz, forras: 'helyi', kerdes: helyiValasz.kerdes, tokenek: becsultToken(helyiValasz.valasz), xpKoltseg: LIMITEK.xpKoltseg };
      }
      var fetchFn = o.fetchFn || fetch;
      var szabalyzo = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var idozito = szabalyzo ? setTimeout(function () { szabalyzo.abort(); }, 9000) : null;
      return fetchFn(o.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uzenet: String(o.uzenet || 'Elakadtam.').slice(0, 400),
          kontextus: kontextus(o),
          tippSzint: Number(o.tippSzint) || 0
        }),
        signal: szabalyzo ? szabalyzo.signal : undefined
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (adat) {
        if (idozito) { clearTimeout(idozito); }
        var ell = adat && adat.valasz ? ellenoriz(adat.valasz, { megoldas: o.megoldas }) : { ok: false };
        if (ell.ok) {
          return { ok: true, valasz: ell.valasz, forras: 'llm', kerdes: ell.valasz.indexOf('?') !== -1, tokenek: adat.tokenek || becsultToken(ell.valasz), xpKoltseg: LIMITEK.xpKoltseg };
        }
        return { ok: true, valasz: helyiValasz.valasz, forras: 'helyi', kerdes: helyiValasz.kerdes, tokenek: becsultToken(helyiValasz.valasz), xpKoltseg: LIMITEK.xpKoltseg, megjegyzes: 'A távoli tutor nem adott használható választ, a helyi motor válaszolt.' };
      }).catch(function () {
        if (idozito) { clearTimeout(idozito); }
        return { ok: true, valasz: helyiValasz.valasz, forras: 'helyi', kerdes: helyiValasz.kerdes, tokenek: becsultToken(helyiValasz.valasz), xpKoltseg: LIMITEK.xpKoltseg };
      });
    });
  }

  return {
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    LIMITEK: LIMITEK,
    MODOK: MODOK,
    becsultToken: becsultToken,
    hibaSzoveg: hibaSzoveg,
    kontextus: kontextus,
    ellenoriz: ellenoriz,
    helyi: helyi,
    kerdez: kerdez
  };
}));

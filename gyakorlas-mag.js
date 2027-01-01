/* PitonPont – differenciáló gyakorlás mag (tiszta függvények, teszthez is).
   Három szint (1 Alap, 2 Közép, 3 Haladó), témakör- és tévhit-címke, három szintű
   tipp-létra megoldás nélkül. A javaslat a diák előző eredményei alapján lép
   könnyebbet vagy nehezebbet; hibás válasz után ugyanarra a tévhitre ad célzott
   gyakorlófeladatot. A feladatbank sablonalapú, AI nélkül. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PitonGyakorlas = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SZINTEK = { 1: 'Alap', 2: 'Közép', 3: 'Haladó' };

  function szintNev(szint) { return SZINTEK[szint] || 'Alap'; }

  /* Minden témában és szinten két feladat tartozik ugyanahhoz a tévhithez,
     hogy a célzott gyakorlás valóban másik feladatot adjon ugyanarra a hibára. */
  var FELADATOK = [
    /* ---------- Ciklus ---------- */
    {
      id: 'ciklus-1-a', tema: 'Ciklus', szint: 1, tevhit: 'tartomany-hatar',
      tevhitNev: 'A range felső határa nincs benne',
      cim: 'Számok összege 1-től 5-ig',
      utasitas: 'Írj programot, ami kiírja az 1-től 5-ig terjedő egész számok összegét (1 + 2 + 3 + 4 + 5).',
      starter: 'total = 0\n# írd ide a ciklust\nprint(total)',
      tesztek: [{ vart: '15', lathato: true }],
      tippek: ['Használj for ciklust a range() függvénnyel.', 'A range(1, 6) pont az 1, 2, 3, 4, 5 számokat adja – a felső határ nem tartozik bele.', 'A ciklus törzsében total = total + i szerepeljen.']
    },
    {
      id: 'ciklus-1-b', tema: 'Ciklus', szint: 1, tevhit: 'tartomany-hatar',
      tevhitNev: 'A range felső határa nincs benne',
      cim: 'Páros számok 2-től 8-ig',
      utasitas: 'Írj programot, ami kiírja a 2, 4, 6, 8 számokat külön sorban, majd a végén az összegüket ebben a formában: "Összeg: 20".',
      starter: 'total = 0\nfor i in range(2, 10, 2):\n    print(i)\n    total += i\n# írd ki az összeget\ntotal',
      tesztek: [{ vart: '2\n4\n6\n8\nÖsszeg: 20', lathato: true }],
      tippek: ['A kiíráshoz print("Összeg:", total) kell.', 'A range(2, 10, 2) a 2-től 8-ig terjedő páros számokat adja, mert a 10 már nem tartozik bele.', 'Ellenőrizd: a ciklus után, a behúzás nélküli sorban írd ki az összeget.']
    },
    /* ---------- Feltétel ---------- */
    {
      id: 'feltetel-1-a', tema: 'Feltétel', szint: 1, tevhit: 'egyenloseg-jel',
      tevhitNev: 'Az egyenlőség vizsgálata ==, nem =',
      cim: 'Páros vagy páratlan?',
      utasitas: 'A megadott számról (szam = 14) írd ki, hogy "páros" vagy "páratlan". A programnak a 14-re "páros"-t kell kiírnia.',
      starter: 'szam = 14\nif szam % 2 = 0:\n    print("páros")\nelse:\n    print("páratlan")',
      tesztek: [{ vart: 'páros', lathato: true }],
      tippek: ['A feltételben az egyenlőség vizsgálata két egyenlőségjel: ==.', 'A % operátor a maradékot adja: páros szám maradéka 0.', 'Javítsd: if szam % 2 == 0:']
    },
    {
      id: 'feltetel-1-b', tema: 'Feltétel', szint: 1, tevhit: 'egyenloseg-jel',
      tevhitNev: 'Az egyenlőség vizsgálata ==, nem =',
      cim: 'Nagyobb-e 10-nél?',
      utasitas: 'A megadott számról (x = 7) írd ki: "nagyobb", ha több mint 10, különben "kisebb vagy egyenlő". A 7-re "kisebb vagy egyenlő" a helyes kimenet.',
      starter: 'x = 7\nif x > 10\n    print("nagyobb")\nelse:\n    print("kisebb vagy egyenlő")',
      tesztek: [{ vart: 'kisebb vagy egyenlő', lathato: true }],
      tippek: ['A feltétel után kettőspont kell.', 'Az összehasonlításhoz >, <, ==, != használható – a = értékadás, nem vizsgálat.', 'Javítsd: if x > 10: és utána behúzott sor.']
    },
    /* ---------- Lista ---------- */
    {
      id: 'lista-1-a', tema: 'Lista', szint: 1, tevhit: 'lista-index',
      tevhitNev: 'A lista indexelése 0-tól indul',
      cim: 'Az első elem kiírása',
      utasitas: 'A megadott lista első elemét írd ki. A helyes kimenet: "alma".',
      starter: 'gyumolcsok = ["alma", "korte", "szilva"]\n# írd ki az első elemet\nprint(gyumolcsok[1])',
      tesztek: [{ vart: 'alma', lathato: true }],
      tippek: ['A lista első elemének indexe nem 1, hanem 0.', 'A gyumolcsok[0] az első elem.', 'Javítsd a print sort: print(gyumolcsok[0])']
    },
    {
      id: 'lista-1-b', tema: 'Lista', szint: 1, tevhit: 'lista-index',
      tevhitNev: 'A lista indexelése 0-tól indul',
      cim: 'Az utolsó elem kiírása',
      utasitas: 'A megadott lista utolsó elemét írd ki. A helyes kimenet: "cseresznye".',
      starter: 'gyumolcsok = ["alma", "korte", "szilva", "cseresznye"]\n# 4 elemű lista: melyik index az utolsó?\nprint(gyumolcsok[4])',
      tesztek: [{ vart: 'cseresznye', lathato: true }],
      tippek: ['Négy elem indexei: 0, 1, 2, 3.', 'Az utolsó elem a gyumolcsok[-1] vagy a gyumolcsok[3].', 'Javítsd: print(gyumolcsok[-1])']
    },

    /* ---------- Ciklus, közép ---------- */
    {
      id: 'ciklus-2-a', tema: 'Ciklus', szint: 2, tevhit: 'szamlalo-kezdoertek',
      tevhitNev: 'A számlálót a ciklus előtt kell nullázni',
      cim: 'Páros számok megszámlálása 1-től 20-ig',
      utasitas: 'Számold meg, hány páros szám van 1 és 20 között, és írd ki az eredményt. Helyes kimenet: 10.',
      starter: 'db = 0\nfor i in range(1, 21):\n    if i % 2 == 0:\n        print(i)\nprint(db)',
      tesztek: [{ vart: '10', lathato: true }],
      tippek: ['A számlálót minden találatnál növelni kell: db += 1.', 'A print(i) most minden páros számot kiír, azt nem akarjuk.', 'A ciklust 0-ról indítod (db = 0), és a találatnál db += 1 legyen.']
    },
    {
      id: 'ciklus-2-b', tema: 'Ciklus', szint: 2, tevhit: 'szamlalo-kezdoertek',
      tevhitNev: 'A számlálót a ciklus előtt kell nullázni',
      cim: 'Hárommal osztható számok összege',
      utasitas: 'Számold ki az 1-től 15-ig terjedő, 3-mal osztható számok összegét, és írd ki. Helyes kimenet: 45.',
      starter: 'osszeg = 0\nfor i in range(1, 16):\n    if i % 3 == 0:\n        osszeg = i\nprint(osszeg)',
      tesztek: [{ vart: '45', lathato: true }],
      tippek: ['A számlálásnál az előző értékhez kell hozzáadni az újat.', 'Az osszeg = i felülírja az eddigi összeget; helyette osszeg = osszeg + i kell.', 'A 3, 6, 9, 12, 15 összege 45 – ezt adja az osszeg += i.']
    },
    /* ---------- Feltétel, közép ---------- */
    {
      id: 'feltetel-2-a', tema: 'Feltétel', szint: 2, tevhit: 'tobb-feltetel-and',
      tevhitNev: 'Több feltétel együtt: and / or',
      cim: 'Jó jegy-e? (5 és 7 között)',
      utasitas: 'A jegy = 6 esetén írd ki: "jó", ha a jegy 3 és 5 között van, különben "más". Helyes kimenet: "más".',
      starter: 'jegy = 6\nif jegy >= 3 or jegy <= 5:\n    print("jó")\nelse:\n    print("más")',
      tesztek: [{ vart: 'más', lathato: true }],
      tippek: ['"A 3 és az 5 között van" egyszerre két feltétel: a szám legalább 3 ÉS legfeljebb 5.', 'Az or akkor igaz, ha legalább az egyik feltétel igaz; itt mindkettőnek igaznak kell lennie: and.', 'Javítsd: if jegy >= 3 and jegy <= 5:']
    },
    {
      id: 'feltetel-2-b', tema: 'Feltétel', szint: 2, tevhit: 'tobb-feltetel-and',
      tevhitNev: 'Több feltétel együtt: and / or',
      cim: 'Hőmérséklet-tartomány',
      utasitas: 'A homerseklet = 26 esetén írd ki: "kellemes", ha 18 és 25 között van, különben "nem kellemes". Helyes kimenet: "nem kellemes".',
      starter: 'homerseklet = 26\nif homerseklet >= 18 or homerseklet <= 25:\n    print("kellemes")\nelse:\n    print("nem kellemes")',
      tesztek: [{ vart: 'nem kellemes', lathato: true }],
      tippek: ['A két feltételnek egyszerre kell teljesülnie.', 'A 26 nem kisebb vagy egyenlő 25-nél, tehát a feltételnek hamisnak kell lennie.', 'Javítsd: if homerseklet >= 18 and homerseklet <= 25:']
    },
    /* ---------- Lista, közép ---------- */
    {
      id: 'lista-2-a', tema: 'Lista', szint: 2, tevhit: 'szures-uj-lista',
      tevhitNev: 'A szűrés új listát ad, az eredeti nem változik',
      cim: 'Szűrés és összegzés',
      utasitas: 'A megadott számok közül csak az 5-nél nagyobbakat vedd, és azok összegét írd ki. Helyes kimenet: 16.',
      starter: 'szamok = [3, 7, 2, 9, 5]\nvalogatott = [x for x in szamok if x > 5]\nprint(sum(szamok))',
      tesztek: [{ vart: '16', lathato: true }],
      tippek: ['A valogatott lista már csak a nagyobb számokat tartalmazza.', 'A sum(szamok) az eredeti listát összegzi; a szűrt listát kell összegezni.', 'Javítsd: print(sum(valogatott)) – a 7 + 9 = 16.']
    },
    {
      id: 'lista-2-b', tema: 'Lista', szint: 2, tevhit: 'szures-uj-lista',
      tevhitNev: 'A szűrés új listát ad, az eredeti nem változik',
      cim: 'Páros számok az új listában',
      utasitas: 'A megadott számokból készíts új listát, amely csak a párosakat tartalmazza, majd írd ki a hosszát. Helyes kimenet: 3.',
      starter: 'szamok = [4, 9, 12, 7, 20]\nparosak = [x for x in szamok if x % 2 == 0]\nprint(len(szamok))',
      tesztek: [{ vart: '3', lathato: true }],
      tippek: ['A parosak listában a páros számok vannak.', 'A len(szamok) az eredeti, öt elemű lista hosszát adja.', 'Javítsd: print(len(parosak))']
    },

    /* ---------- Ciklus, haladó ---------- */
    {
      id: 'ciklus-3-a', tema: 'Ciklus', szint: 3, tevhit: 'beagyazott-ciklus',
      tevhitNev: 'Beágyazott ciklus: a belső ciklus újra végigfut',
      cim: 'Csillagok téglalapban',
      utasitas: 'Írj programot, ami kiír 3 sort, mindegyik sorban 4 csillagot egymás mellett, szóköz nélkül. Helyes kimenet: három sor, mindegyikben "****".',
      starter: 'for sor in range(3):\n    for oszlop in range(4):\n        print("*", end="")\nprint("*")',
      tesztek: [{ vart: '****\n****\n****', lathato: true }],
      tippek: ['A belső ciklus 4 csillagot ír egy sorban (end="" miatt egy sorban maradnak).', 'Sor végén kell egy sortörés: a print("*", end="") után, a belső cikluson KÍVÜL írj print().', 'A belső ciklus behúzása alatt legyen a csillagírás, a print() pedig a belső ciklussal azonos behúzással.']
    },
    {
      id: 'ciklus-3-b', tema: 'Ciklus', szint: 3, tevhit: 'beagyazott-ciklus',
      tevhitNev: 'Beágyazott ciklus: a belső ciklus újra végigfut',
      cim: 'Szorzótábla-részlet',
      utasitas: 'Írd ki a 2-es és a 3-as szorzótábla első három eredményét soronként, így: "2*1=2" ... "3*3=9". Helyes kimenet hat sor: 2*1=2, 2*2=4, 2*3=6, 3*1=3, 3*2=6, 3*3=9.',
      starter: 'for a in [2, 3]:\n    for b in range(1, 4):\n        print(a, "*", b, "=", a * b)',
      tesztek: [{ vart: '2 * 1 = 2\n2 * 2 = 4\n2 * 3 = 6\n3 * 1 = 3\n3 * 2 = 6\n3 * 3 = 9', lathato: true }],
      tippek: ['A print több értéket szóközzel választ el: a, "*", b így "2 * 1" lesz, nem "2*1".', 'Használj f-stringet vagy összefűzést: print(f"{a}*{b}={a*b}").', 'A belső ciklus range(1, 4) a b = 1, 2, 3 értékeket adja.']
    },
    /* ---------- Feltétel, haladó ---------- */
    {
      id: 'feltetel-3-a', tema: 'Feltétel', szint: 3, tevhit: 'beagyazott-ág',
      cim: 'Osztályozás több ággal',
      tevhitNev: 'A feltételek sorrendje számít',
      utasitas: 'A pont = 85 esetén írd ki: "jeles", ha a pont legalább 80, "jó", ha legalább 60, különben "elégtelen". Helyes kimenet: "jeles".',
      starter: 'pont = 85\nif pont >= 60:\n    print("jó")\nelif pont >= 80:\n    print("jeles")\nelse:\n    print("elégtelen")',
      tesztek: [{ vart: 'jeles', lathato: true }],
      tippek: ['Az elif csak akkor fut le, ha az előtte lévő feltétel hamis volt.', 'A 85 legalább 60, ezért az első ág teljesül, és az elif-hez már nem jut el.', 'A szigorúbb feltételt (>= 80) írd előre.']
    },
    {
      id: 'feltetel-3-b', tema: 'Feltétel', szint: 3, tevhit: 'beagyazott-ág',
      cim: 'Belépőjegy-szabály',
      tevhitNev: 'A feltételek sorrendje számít',
      utasitas: 'A kor = 12 esetén írd ki: "gyerek", ha 14 alatti, "felnőtt", ha 18 vagy idősebb, különben "ifjúsági". Helyes kimenet: "gyerek".',
      starter: 'kor = 12\nif kor < 18:\n    print("ifjúsági")\nelif kor < 14:\n    print("gyerek")\nelse:\n    print("felnőtt")',
      tesztek: [{ vart: 'gyerek', lathato: true }],
      tippek: ['A 12 kisebb 18-nál, ezért az első feltétel igaz lesz.', 'A szűkebb (14 alatti) feltételnek kell előbb lennie.', 'Írd előre: if kor < 14: … elif kor < 18: … else: …']
    },
    /* ---------- Lista, haladó ---------- */
    {
      id: 'lista-3-a', tema: 'Lista', szint: 3, tevhit: 'maximum-helye',
      cim: 'Legnagyobb elem és indexe',
      tevhitNev: 'A maximum helyét index() adja meg',
      cim: 'Legnagyobb elem és indexe',
      utasitas: 'A megadott listából írd ki egy sorban a legnagyobb elemet és annak indexét, szóközzel elválasztva. Helyes kimenet: "20 2".',
      starter: 'szamok = [5, 11, 20, 7]\nlegnagyobb = max(szamok)\nprint(legnagyobb, szamok.index(legnagyobb))',
      tesztek: [{ vart: '20 2', lathato: true }],
      tippek: ['A max(szamok) a legnagyobb ÉRTÉKET adja vissza, nem a helyét.', 'Az index() megkeresi, hányadik helyen áll az adott érték (0-tól számozva).', 'A 20 a lista harmadik eleme, indexe 2 – a szamok.index(legnagyobb) ezt adja.']
    },
    {
      id: 'lista-3-b', tema: 'Lista', szint: 3, tevhit: 'maximum-helye',
      tevhitNev: 'A maximum helyét index() adja meg',
      cim: 'Minimum értéke és helye',
      utasitas: 'A megadott listából írd ki a legkisebb értéket és indexét szóközzel elválasztva. Helyes kimenet: "3 0".',
      starter: 'szamok = [3, 8, 15, 4]\nlegkisebb = min(szamok)\nprint(legkisebb, szamok.index(min(szamok)) + 1)',
      tesztek: [{ vart: '3 0', lathato: true }],
      tippek: ['A min(szamok) a legkisebb érték: 3.', 'A 3 a lista első eleme, az indexelés 0-tól indul, tehát az indexe 0.', 'Ne adj hozzá 1-et: a szamok.index(legkisebb) értéke 0.']
    }
  ];

  function feladatById(id) {
    for (var i = 0; i < FELADATOK.length; i++) { if (FELADATOK[i].id === id) { return FELADATOK[i]; } }
    return null;
  }

  function temak() {
    var out = [];
    FELADATOK.forEach(function (f) { if (out.indexOf(f.tema) === -1) { out.push(f.tema); } });
    return out;
  }

  function feladatValaszt(tema, szint, tevhit, kihagyId) {
    var lista = FELADATOK.filter(function (f) {
      return f.tema === tema && f.szint === szint && (!tevhit || f.tevhit === tevhit);
    });
    if (!lista.length) {
      lista = FELADATOK.filter(function (f) { return f.tema === tema && f.szint === szint; });
    }
    if (!lista.length) {
      lista = FELADATOK.filter(function (f) { return f.tema === tema; });
    }
    if (!lista.length) { return null; }
    if (kihagyId) {
      var masik = lista.filter(function (f) { return f.id !== kihagyId; });
      if (masik.length) { lista = masik; }
    }
    return lista[0];
  }

  /* Javaslat: ugyanaz a szabály, mint a szerveren (practice_recommend).
     history: legfrissebb elöl [{topic, level, misconception, correct, hints_used, task_id}].
     Visszaad: {topic, level, level_name, target_misconception, reason, direction, task}. */
  function ajanl(history, topic, kihagyTaskId) {
    history = Array.isArray(history) ? history : [];
    var filtered = history.filter(function (h) { return h && h.topic === topic; });
    var topicLista = FELADATOK.filter(function (f) { return f.tema === topic; });
    if (!topicLista.length) {
      topic = temak()[0];
      topicLista = FELADATOK.filter(function (f) { return f.tema === topic; });
    }
    var level, target = null, reason, direction;
    if (!filtered.length) {
      level = 1;
      direction = 'start';
      reason = 'Ebben a témában még nincs eredményed, kezdjük az alap szinttel.';
    } else {
      var last = filtered[0];
      var lastLevel = Math.max(1, Math.min(3, Number(last.level) || 1));
      if (last.correct) {
        level = Math.min(3, lastLevel + 1);
        direction = 'up';
        reason = level > lastLevel
          ? 'Jól ment a feladat, jöhet egy nehezebb ugyanebből a témából.'
          : 'Haladó szinten is jól megy, itt a legnehezebb feladatok következnek.';
      } else {
        var hints = Number(last.hints_used) || 0;
        if (hints >= 3) {
          level = Math.max(1, lastLevel - 1);
          direction = 'down';
          reason = 'Nézzünk egy könnyebb feladatot ugyanebből a témából, aztán újra próbáljuk.';
        } else {
          level = lastLevel;
          direction = 'targeted';
          target = last.misconception || null;
          reason = target
            ? 'Hibás válasz után ugyanarra a tévhitre (' + target + ') kapsz egy célzott gyakorlófeladatot.'
            : 'Hibás válasz után kapsz egy másik gyakorlófeladatot ugyanebből a témából.';
        }
      }
    }
    var task = feladatValaszt(topic, level, target, kihagyTaskId);
    if (task && target && task.tevhit !== target) {
      // Ha nincs másik feladat ugyanerre a tévhitre, a szint legközelebbi feladatát adjuk.
      task = feladatValaszt(topic, level, null, kihagyTaskId);
    }
    if (task) {
      level = task.szint;
    }
    return {
      topic: topic,
      level: level,
      level_name: szintNev(level),
      target_misconception: target,
      reason: reason,
      direction: direction,
      task: task
    };
  }

  return {
    SZINTEK: SZINTEK,
    szintNev: szintNev,
    FELADATOK: FELADATOK,
    temak: temak,
    feladatById: feladatById,
    ajanl: ajanl
  };
}));

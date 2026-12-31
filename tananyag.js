/* PitonPont – tananyag-mag: útvonalak, modulok, fogalmak, jelvények, érettségi
   címkézés, árazás, projektek, felmérő, mikroleckék, AI-műveltség.
   A leckék tartalma a leckek-alapok.js és a leckek-halado.js fájlokban van
   (window.PITON_LECKÉK). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PITON_TANANYAG = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TANANYAG = {
    verzio: 1,

    /* ---------- Négy útvonal egy közös magon ---------- */
    utvonalak: [
      { id: 'kezdo', nev: 'Teljes kezdő', ikon: '🌱', kezdoLecke: 'elso-program',
        leiras: 'Nulláról az első programtól a saját mini-projektig. Nem kell előképzettség, nem kell telepíteni semmit.',
        cel: 'Önállóan tudj egyszerű programokat írni: beolvasás, feltétel, ciklus, lista, függvény, szótár.',
        modulok: ['alapok', 'halado'] },
      { id: 'karrier', nev: 'Karrierváltó', ikon: '🚀', kezdoLecke: 'elso-program',
        leiras: 'Heti 3–4 óra tanulással építhető alap: a programozási tételek és a függvények után portfólió-projektek.',
        cel: 'Biztos Python-alap, amivel junior automatizálási vagy adatfeldolgozási feladatokat meg tudsz oldani.',
        modulok: ['alapok', 'halado', 'vizsga'] },
      { id: 'erettsegi', nev: 'Digitális kultúra érettségi', ikon: '🎓', kezdoLecke: 'elso-program',
        leiras: 'Közép- és emeltszintű érettségi: témánkénti készültségmérő, típusfeladatok, időzített próbaérettségi.',
        cel: 'Minden érettségi témakörben 70% feletti készültség és sikeres próbaérettségi.',
        modulok: ['alapok', 'halado', 'vizsga'], erettsegi: true },
      { id: 'agazati', nev: 'Ágazati alapvizsga', ikon: '🛠️', kezdoLecke: 'ciklus-osszegzes',
        leiras: 'Informatika ágazati alapvizsga: programozási tételek, fájlbeolvasás, osztály, szöveges kimenet.',
        cel: 'Az ágazati vizsga típusfeladatainak önálló megoldása (összegzés, kiválogatás, maximum, osztály).',
        modulok: ['alapok', 'halado', 'vizsga'], agazati: true }
    ],

    /* ---------- Modulok (a leckék sorrendje) ---------- */
    modulok: [
      { id: 'alapok', nev: 'Python alapok', leiras: 'Az első programtól az összegzésig.',
        leckek: ['elso-program', 'valtozok', 'feltetel', 'ciklus-osszegzes'] },
      { id: 'halado', nev: 'Adatok és függvények', leiras: 'Lista, függvény, szótár – a programozási tételek eszközei.',
        leckek: ['lista', 'fuggveny', 'szotar'] },
      { id: 'vizsga', nev: 'Érettségi és ágazati', leiras: 'Fájlbeolvasás, vizsgatípusok, próbaérettségi.',
        leckek: ['fajlbeolvasas'] }
    ],

    /* ---------- Fogalmak (tudástérkép, előfeltételekkel) ---------- */
    fogalmak: [
      { id: 'print', nev: 'Kiírás', angol: 'print()', elofeltetelek: [], lecke: 'elso-program' },
      { id: 'valtozo', nev: 'Változó és beolvasás', angol: 'variable, input()', elofeltetelek: ['print'], lecke: 'valtozok' },
      { id: 'feltetel', nev: 'Feltétel', angol: 'if / elif / else', elofeltetelek: ['valtozo'], lecke: 'feltetel' },
      { id: 'ciklus', nev: 'Ciklus és összegzés', angol: 'for, loop', elofeltetelek: ['feltetel'], lecke: 'ciklus-osszegzes' },
      { id: 'lista', nev: 'Lista', angol: 'list', elofeltetelek: ['ciklus'], lecke: 'lista' },
      { id: 'fuggveny', nev: 'Függvény', angol: 'def, return', elofeltetelek: ['ciklus'], lecke: 'fuggveny' },
      { id: 'szotar', nev: 'Szótár', angol: 'dict', elofeltetelek: ['lista'], lecke: 'szotar' },
      { id: 'fajl', nev: 'Fájlbeolvasás', angol: 'open(), with', elofeltetelek: ['szotar', 'fuggveny'], lecke: 'fajlbeolvasas' }
    ],

    /* ---------- Jelvények (csak pozitív mérföldkövek) ---------- */
    jelvenyek: {
      elso_program: { nev: 'Első program', leiras: 'Első sikeresen ellenőrzött feladatod.', ikon: '🚀' },
      elso_lecke: { nev: 'Végigcsináltam', leiras: 'Befejeztél egy teljes leckét a kihívásig.', ikon: '📘' },
      ciklusmester: { nev: 'Ciklusmester', leiras: 'A ciklusok lecke kihívása 100%-os.', ikon: '🔁' },
      hibavadasz: { nev: 'Hibavadász', leiras: 'Háromféle hibatípussal is találkoztál és tovább dolgoztál. A hiba nem büntetés, hanem nyom.', ikon: '🔍' },
      kitarto: { nev: 'Kitartó', leiras: 'Egy feladatot legalább három próbálkozás után oldottál meg.', ikon: '💪' },
      tizes: { nev: 'Tízes lista', leiras: 'Tíz feladatot oldottál meg.', ikon: '🏅' },
      hetnapos: { nev: 'Hetes sorozat', leiras: 'Hét egymást követő nap tanultál (mentőnappal is).', ikon: '🔥' },
      ismetlo: { nev: 'Ismétlő', leiras: 'Először ismételtél át egy hibabank-kártyát.', ikon: '🃏' },
      projektes: { nev: 'Projektépítő', leiras: 'Elkészítettél egy mini-projektet a portfólióba.', ikon: '🧩' },
      vizsgaeles: { nev: 'Vizsgaéles', leiras: 'Sikeresen megoldottál egy próbaérettségi feladatot.', ikon: '🎯' },
      galerias: { nev: 'Galériás', leiras: 'Megosztottad a megoldásodat a galériában.', ikon: '🖼️' }
    },

    /* ---------- Érettségi / ágazati címkézés ---------- */
    tetelekLeiras: {
      'Beolvasás': 'Számok és szövegek beolvasása, típusátalakítás (int, float, str).',
      'Számolás': 'Aritmetika, átváltás, számelmélet, számrendszerek.',
      'Feltétel': 'Elágazás: egy vagy több feltétel, elif/else ágak.',
      'Ciklus': 'Ismétlés: for és while ciklus, számláló, léptetés.',
      'Összegzés': 'Programozási tétel: add össze az elemeket (számlálóval vagy sum()-mal).',
      'Megszámlálás': 'Programozási tétel: számold meg, hány elem tesz eleget egy feltételnek.',
      'Kiválogatás': 'Programozási tétel: gyűjtsd ki a feltételnek eleget tévő elemeket.',
      'Eldöntés': 'Programozási tétel: van-e a feltételnek eleget tévő elem?',
      'Keresés': 'Programozási tétel: keresd meg az első (vagy minden) elemet, amely megfelel.',
      'Maximum kiválasztás': 'Programozási tétel: keresd meg a legnagyobb (vagy legkisebb) elemet és a helyét.',
      'Lista': 'Lista létrehozása, indexelés, bejárás, append, szűrés.',
      'Szótár': 'Kulcs–érték párok: tárolás, keresés, get(), items().',
      'Szöveg': 'Szövegkezelés: szeletelés, split, join, strip, cserék.',
      'Halmaz': 'Halmaz (set): egyediség, metszet, unió, különbség.',
      'Mátrix': 'Kétdimenziós lista: sorok és oszlopok bejárása.',
      'Osztály': 'Osztály és objektum: __init__, attribútumok, metódusok.',
      'Fájl': 'Szövegfájl beolvasása: open() és with, soronkénti feldolgozás.',
      'Függvény': 'Függvény írása: def, paraméter, return.',
      'Összetett': 'Több programozási tétel egy feladatban.'
    },

    /* Nyers feladat-téma -> érettségi témakör (készültségmérőhöz). */
    temaSorrend: ['Alapok', 'Ciklusok', 'Adatszerkezetek', 'Fájl, osztály', 'Számelmélet'],

    tema: function (nyers) {
      var t = String(nyers || '');
      if (t.indexOf('Ágazati') === 0) { return 'Fájl, osztály'; }
      if (/^(Számelmélet|Prímszámok|Számrendszer|Átváltás)$/.test(t)) { return 'Számelmélet'; }
      if (/^(Ciklus|while ciklus|Összegzés|Eldöntés|Keresés)$/.test(t)) { return 'Ciklusok'; }
      if (/^(Lista|Szótár|Halmaz|Mátrix|Szöveg)/.test(t) || t.indexOf('Szótár') !== -1 || t.indexOf('Lista') !== -1) { return 'Adatszerkezetek'; }
      return 'Alapok';
    },

    tipus: function (nyers) {
      var t = String(nyers || '');
      var agazati = t.replace(/^Ágazati:\s*/, '');
      if (t.indexOf('Ágazati') === 0) {
        if (/maximum/i.test(agazati)) { return 'Maximum kiválasztás'; }
        if (/összegzés/i.test(agazati)) { return 'Összegzés'; }
        if (/kiválogatás/i.test(agazati)) { return 'Kiválogatás'; }
        if (/eldöntés/i.test(agazati)) { return 'Eldöntés'; }
        if (/keresés/i.test(agazati)) { return 'Keresés'; }
        if (/megszámlálás/i.test(agazati)) { return 'Megszámlálás'; }
        if (/osztály/i.test(agazati)) { return 'Osztály'; }
        return 'Összetett';
      }
      if (/^Összegzés/.test(t)) { return 'Összegzés'; }
      if (/^Prímszámok$|^Számelmélet$|^Számrendszer$|^Átváltás$|^Aritmetika$/.test(t)) { return 'Számolás'; }
      if (/^Változók/.test(t)) { return 'Beolvasás'; }
      if (/^Elágazás$/.test(t)) { return 'Feltétel'; }
      if (/^Ciklus$|^while ciklus$/.test(t)) { return 'Ciklus'; }
      if (/^Eldöntés$/.test(t)) { return 'Eldöntés'; }
      if (/^Keresés$/.test(t)) { return 'Keresés'; }
      if (/^Szótár/.test(t)) { return 'Szótár'; }
      if (/^Szöveg/.test(t)) { return 'Szöveg'; }
      if (/^Lista/.test(t)) { return 'Lista'; }
      if (/^Halmaz$/.test(t)) { return 'Halmaz'; }
      if (/^Mátrix$/.test(t)) { return 'Mátrix'; }
      return 'Összetett';
    },

    /* Egy kihívásbanki feladat -> címkézett tétel az értékelőhöz. */
    bankTetel: function (task) {
      if (!task || !task.id) { return null; }
      var tier = Number(task.tier) || 0;
      var pontok = [2, 3, 4, 5, 8];
      var tesztek = (task.tests || []).map(function (t, i) {
        return {
          id: 'bank:' + task.id + ':' + i,
          tipus: 'stdout',
          lathato: i < Math.min(2, Math.max(1, (task.tests || []).length - 1)),
          nev: 'Teszt ' + (i + 1),
          bemenet: t.input === undefined ? '' : String(t.input),
          vart: t.output === undefined ? '' : String(t.output)
        };
      });
      return {
        id: 'bank:' + task.id,
        feladatId: 'bank:' + task.id,
        nyersId: task.id,
        tema: this.tema(task.topic),
        nyersTema: task.topic || '',
        tipus: this.tipus(task.topic),
        pont: tier === 4 ? 10 : (pontok[tier] || 3),
        forras: 'bank',
        nehezseg: Math.min(3, Math.max(1, tier === 4 ? 3 : tier === 0 ? 1 : tier === 1 ? 2 : 3)),
        tesztek: tesztek
      };
    },

    /* ---------- Árazás (forintban, sötét minta nélkül) ---------- */
    arazas: {
      elv: 'Az ár a legelső pillanatban látható, regisztráció előtt. Nincs automatikusan terhelő próba, nincs kártyaadat a próbaidőszakhoz, és a lemondás egy kattintás.',
      terv: [
        { id: 'ingyenes', nev: 'Ingyenes mag', ar: 0, arSzoveg: '0 Ft', periodus: 'örökre',
          leiras: 'Az első leckék, a Python futtatása a böngészőben, a magyar hibaüzenetek és a napi gyakorlás.',
          tartalom: ['Minden lecke elmélete és első modulja interaktívan', 'Python futtatás a böngészőben (Pyodide)', 'Háromrétegű magyar hibaüzenetek', 'Napi 3 tutor-kör XP-ért', 'Hibabank (SRS) és napi kihívás'],
          kiemelt: false, gomb: 'Kezdd ingyen, fiók nélkül', cel: 'leckek.html' },
        { id: 'tanulo', nev: 'Tanuló', ar: 2490, arSzoveg: '2 490 Ft / hó', periodus: 'havi előfizetés',
          leiras: 'A teljes tananyag, a próbaérettségi és a korlátlan tipp-létra.',
          tartalom: ['Minden lecke és kihívás, rejtett tesztekkel', 'Próbaérettségi időmérővel, részpontozással', 'Korlátlan tipp-létra (XP-áron)', 'Napi 12 tutor-kör', 'Megoldás-galéria és portfólió'],
          kiemelt: true, gomb: 'Előjegyzés – fizetés nélkül', cel: 'tanul.html' },
        { id: 'erettsegi', nev: 'Érettségi csomag', ar: 14900, arSzoveg: '14 900 Ft', periodus: 'egyszeri díj, 6 hónap hozzáférés',
          leiras: 'Célzott felkészülés a digitális kultúra érettségire és az ágazati alapvizsgára.',
          tartalom: ['Tanuló csomag 6 hónapra', 'Érettségi témakörök készültségmérője', '10 időzített próbaérettségi', 'Típushiba-profil és célzott gyakorlás', 'Ingyenes teljesítési oklevél'],
          kiemelt: false, gomb: 'Előjegyzés – fizetés nélkül', cel: 'erettsegi.html' },
        { id: 'iskola', nev: 'Iskolai licenc', ar: 990, arSzoveg: '990 Ft / tanuló / év', periodus: 'min. 15 fős csoporttól',
          leiras: 'Osztályterem, feladatkiadás, elakadás-követés és osztályliga tanároknak.',
          tartalom: ['Tanári dashboard és osztálykód', 'Feladatkiadás és elakadás-követés típushibák szerint', 'Osztályliga (XP) és heti összefoglaló', 'Dolgozat mód: a tutor kikapcsolható', 'Számla, iskolai megrendelés'],
          kiemelt: false, gomb: 'Ajánlatkérés', cel: 'tanar.html' }
      ],
      igazsagok: [
        'A próbaidőszakhoz nem kérünk kártyaadatot – a próbát bármikor elkezdheted fizetés nélkül.',
        'Nincs automatikus átváltás próba után fizetős csomagra, és nincs elrejtett díj.',
        'Lemondás bármikor, egy kattintással; a már kifizetett időszak végéig a hozzáférés megmarad.',
        '30 napos pénzvisszafizetési garancia: ha nem tanulsz vele, visszakapod az összeget.',
        'A tananyag elmélete ingyenes és nyomtatható; a fizetős rész a gyakorlás, a vizsga és a tanári eszközök.',
        'A fizetési oldal ezen a ponton még nincs bekötve: az „Előjegyzés” gomb csak jelzi a szándékot, terhelés nem történik.'
      ]
    }
  };

  /* ---------- Magyar mini-projektek (portfólióhoz) ---------- */
  TANANYAG.projektek = [
    { id: 'bufenyugta', cim: 'Büfé-nyugta', nehezseg: 2, fogalom: 'ciklus', tagek: { tema: 'Ciklusok', tipus: 'Összegzés', szint: 'haladó' },
      leiras: 'Egy iskolai büfé kasszája. Az első sor megadja, hány terméket vettek, utána soronként: termék;ár;darab. Írd ki soronként a részösszeget és a végén a nap összes bevételét, pontosan ebben a formában:\nkakaós csiga: 350*2 = 700 Ft\nÖsszesen: 700 Ft',
      kovetelmenyek: ['Első sor: N (hányféle termék)', 'N sor: termék;ár;darab', 'Soronként: „termék: ár*darab = részösszeg Ft”', 'Utolsó sor: „Összesen: X Ft”'],
      starter: 'n = int(input())\nosszesen = 0\nfor _ in range(n):\n    sor = input().split(";")\n    # Írd ide a feldolgozást!\n\nprint("Összesen:", osszesen, "Ft")\n',
      lathato: [
        { id: 'p1l1', tipus: 'stdout', bemenet: '2\nkakaós csiga;350;2\násványvíz;220;1', vart: 'kakaós csiga: 350*2 = 700 Ft\násványvíz: 220*1 = 220 Ft\nÖsszesen: 920 Ft', nev: 'Két termék' },
        { id: 'p1l2', tipus: 'stdout', bemenet: '1\nsajtos kifli;280;3', vart: 'sajtos kifli: 280*3 = 840 Ft\nÖsszesen: 840 Ft', nev: 'Egy termék' }
      ],
      rejtett: [
        { id: 'p1r1', tipus: 'stdout', bemenet: '3\ntej;180;4\nkávé;900;1\ncukor;280;2', vart: 'tej: 180*4 = 720 Ft\nkávé: 900*1 = 900 Ft\ncukor: 280*2 = 560 Ft\nÖsszesen: 2180 Ft' }
      ],
      tippek: ['A sort pontosvessző mentén bontsd fel: sor = input().split(";").', 'A darabszámot és az árat is számmá kell alakítani: int(sor[1]), int(sor[2]).', 'A részösszeg: ar * darab; ezt add a részösszeghez és az összesenhez is, majd print-tel írd ki a kért formában.'],
      megoldas: 'n = int(input())\nosszesen = 0\nfor _ in range(n):\n    sor = input().split(";")\n    termek = sor[0]\n    ar = int(sor[1])\n    darab = int(sor[2])\n    resz = ar * darab\n    osszesen += resz\n    print(termek + ": " + str(ar) + "*" + str(darab) + " = " + str(resz) + " Ft")\nprint("Összesen:", osszesen, "Ft")' },

    { id: 'zsebpenz', cim: 'Zsebpénz-követő', nehezseg: 1, fogalom: 'feltetel', tagek: { tema: 'Alapok', tipus: 'Összegzés', szint: 'kezdő' },
      leiras: 'Első sor: a heti zsebpénz. Második sor: hány kiadás volt (N). Utána N sorban a kiadások összege. Írd ki, mennyi maradt: „Maradék: X Ft”. Ha a kiadások meghaladják a zsebpénzt, írd ki: „Túlköltés: X Ft”.',
      kovetelmenyek: ['Első sor: zsebpénz, második sor: N', 'N sor: egy-egy kiadás', 'Ha maradék ≥ 0: „Maradék: X Ft”, különben „Túlköltés: X Ft”'],
      starter: 'zsebpenz = int(input())\nn = int(input())\nkiadas = 0\nfor _ in range(n):\n    kiadas += int(input())\n# Írd ki az eredményt!\n',
      lathato: [
        { id: 'p2l1', tipus: 'stdout', bemenet: '5000\n3\n1200\n800\n900', vart: 'Maradék: 2100 Ft', nev: 'Van maradék' },
        { id: 'p2l2', tipus: 'stdout', bemenet: '1000\n2\n800\n500', vart: 'Túlköltés: 300 Ft', nev: 'Túlköltés' }
      ],
      rejtett: [
        { id: 'p2r1', tipus: 'stdout', bemenet: '3000\n0', vart: 'Maradék: 3000 Ft' },
        { id: 'p2r2', tipus: 'stdout', bemenet: '2000\n1\n2000', vart: 'Maradék: 0 Ft' }
      ],
      tippek: ['Számold ki a különbséget: maradek = zsebpenz - kiadas.', 'Ha maradek >= 0, akkor „Maradék”, különben „Túlköltés” szót írj ki.', 'A mínusz jelet ne írd ki: a túlköltésnél a kiadas - zsebpenz értéket írasd ki.'],
      megoldas: 'zsebpenz = int(input())\nn = int(input())\nkiadas = 0\nfor _ in range(n):\n    kiadas += int(input())\nmaradek = zsebpenz - kiadas\nif maradek >= 0:\n    print("Maradék:", maradek, "Ft")\nelse:\n    print("Túlköltés:", -maradek, "Ft")' },

    { id: 'menetrend', cim: 'Menetrend-kereső', nehezseg: 2, fogalom: 'szotar', tagek: { tema: 'Adatszerkezetek', tipus: 'Keresés', szint: 'haladó' },
      leiras: 'Első sor: N járat. Utána N sor: járat;indulás;érkezés (percekben). Az utolsó sor egy járat neve. Írd ki, hány percet utazik: „X perc”. Ha nincs ilyen járat: „Nincs ilyen járat”.',
      kovetelmenyek: ['Első sor: N', 'N sor: járat;indulás;érkezés', 'Utolsó sor: keresett járat neve', 'Kimenet: „X perc” vagy „Nincs ilyen járat”'],
      starter: 'n = int(input())\njaratok = {}\nfor _ in range(n):\n    sor = input().split(";")\n    # Tárold el a szótárban: jaratok[nev] = erkezes - indul\nkeresett = input()\n# Írd ki az eredményt!\n',
      lathato: [
        { id: 'p3l1', tipus: 'stdout', bemenet: '2\nHelyi;435;462\nTávolsági;460;580\nHelyi', vart: '27 perc', nev: 'Megvan a járat' },
        { id: 'p3l2', tipus: 'stdout', bemenet: '1\nHelyi;435;462\nÉjszakai', vart: 'Nincs ilyen járat', nev: 'Nincs ilyen járat' }
      ],
      rejtett: [
        { id: 'p3r1', tipus: 'stdout', bemenet: '3\nA;600;615\nB;600;720\nC;700;701\nB', vart: '120 perc' },
        { id: 'p3r2', tipus: 'stdout', bemenet: '1\nA;100;100\nA', vart: '0 perc' }
      ],
      tippek: ['A járat neve a sor első eleme, az időpontok a második és harmadik int()-té alakított értékei.', 'Tárold a szótárban az utazási időt: jaratok[nev] = int(sor[2]) - int(sor[1]).', 'A kereséshez használd a jaratok.get(keresett) alakot: ha None, akkor nincs ilyen járat.'],
      megoldas: 'n = int(input())\njaratok = {}\nfor _ in range(n):\n    sor = input().split(";")\n    jaratok[sor[0]] = int(sor[2]) - int(sor[1])\nkeresett = input()\nido = jaratok.get(keresett)\nif ido is None:\n    print("Nincs ilyen járat")\nelse:\n    print(ido, "perc")' },

    { id: 'fociadat', cim: 'Focicsapat-elemző', nehezseg: 2, fogalom: 'lista', tagek: { tema: 'Adatszerkezetek', tipus: 'Maximum kiválasztás', szint: 'haladó' },
      leiras: 'Első sor: N játékos. Utána N sor: név;gól. Írd ki a csapat összes gólját („Összes gól: X”), majd a gólkirály nevét („Gólkirály: Név”). Holtversenynél az elsőként szereplő játékos nyer.',
      kovetelmenyek: ['Első sor: N', 'N sor: név;gól', '„Összes gól: X” és „Gólkirály: Név” sorok'],
      starter: 'n = int(input())\nnevek = []\ngolok = []\nfor _ in range(n):\n    sor = input().split(";")\n    nevek.append(sor[0])\n    golok.append(int(sor[1]))\n# Írd ki az összeget és a gólkirályt!\n',
      lathato: [
        { id: 'p4l1', tipus: 'stdout', bemenet: '3\nPisti;2\nZoli;5\nÁgi;3', vart: 'Összes gól: 10\nGólkirály: Zoli', nev: 'Három játékos' },
        { id: 'p4l2', tipus: 'stdout', bemenet: '2\nAnna;0\nBéla;0', vart: 'Összes gól: 0\nGólkirály: Anna', nev: 'Holtverseny' }
      ],
      rejtett: [
        { id: 'p4r1', tipus: 'stdout', bemenet: '4\nA;1\nB;3\nC;3\nD;2', vart: 'Összes gól: 9\nGólkirály: B' }
      ],
      tippek: ['Az összeghez használhatod a sum(golok) függvényt.', 'A maximum kiválasztásához indulj az első játékosból, és csak akkor válts, ha szigorúan nagyobb gólt találsz.', 'A gólkirály indexét keresd meg (maxGol = max(golok); golok.index(maxGol)), és onnan vedd a nevet.'],
      megoldas: 'n = int(input())\nnevek = []\ngolok = []\nfor _ in range(n):\n    sor = input().split(";")\n    nevek.append(sor[0])\n    golok.append(int(sor[1]))\nprint("Összes gól:", sum(golok))\nmaxGol = max(golok)\nprint("Gólkirály:", nevek[golok.index(maxGol)])' }
  ];

  /* ---------- Szintfelmérő (bizonyításalapú átugrás) ---------- */
  TANANYAG.felmeres = {
    leiras: '8 rövid kérdés. Amelyik fogalomból minden kérdés helyes, azt bizonyítottnak jelöljük, és a hozzá tartozó leckét kihagyhatod. Ami nem megy, onnan indul a tanulás – nem kell az elejéről kezdeni.',
    kerdesek: [
      { id: 'f1', fogalom: 'print', kerdes: 'Mit ír ki a program?', kod: 'print(3 * 4)', valaszok: ['12', '34', '3 * 4'], jo: 0 },
      { id: 'f2', fogalom: 'valtozo', kerdes: 'Mit ír ki a program?', kod: 'x = 4\nx = x + 3\nprint(x)', valaszok: ['7', '4', '43'], jo: 0 },
      { id: 'f3', fogalom: 'feltetel', kerdes: 'Mit ír ki a program?', kod: 'x = 10\nif x > 5:\n    print("nagy")\nelse:\n    print("kicsi")', valaszok: ['nagy', 'kicsi', 'semmit'], jo: 0 },
      { id: 'f4', fogalom: 'ciklus', kerdes: 'Mit ír ki a program?', kod: 'osszeg = 0\nfor i in range(1, 4):\n    osszeg += i\nprint(osszeg)', valaszok: ['6', '10', '3'], jo: 0 },
      { id: 'f5', fogalom: 'lista', kerdes: 'Mit ír ki a program?', kod: 'l = [4, 2, 5]\nl.append(3)\nprint(l[1])', valaszok: ['2', '4', '3'], jo: 0 },
      { id: 'f6', fogalom: 'fuggveny', kerdes: 'Mit ír ki a program?', kod: 'def dupla(x):\n    return x * 2\nprint(dupla(5) + 1)', valaszok: ['11', '10', 'None'], jo: 0 },
      { id: 'f7', fogalom: 'szotar', kerdes: 'Mit ír ki a program?', kod: 'pont = {"Anna": 3, "Béla": 5}\nprint(pont["Béla"])', valaszok: ['5', 'Béla', '3'], jo: 0 },
      { id: 'f8', fogalom: 'fajl', kerdes: 'Mit ír ki a program, ha a fájl két sort tartalmaz?', kod: 'with open("adatok/memek.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\nprint(len(sorok))', valaszok: ['2', '1', 'a fájl teljes tartalmát'], jo: 0 }
    ]
  };

  /* ---------- Mobil mikroleckék (napi 5 perc) ---------- */
  TANANYAG.mikro = [
    { id: 'm1', cim: 'Mit ír ki?', kerdes: 'print(len("alma") + 1)', valasz: '5 – a len("alma") 4, plusz 1.' },
    { id: 'm2', cim: 'Mit ír ki?', kerdes: 'print("7" + "3")', valasz: '73 – két szöveget fűz össze a +.' },
    { id: 'm3', cim: 'Mit ír ki?', kerdes: 'print(7 // 2, 7 % 2)', valasz: '3 1 – a // egész osztás, a % maradék.' },
    { id: 'm4', cim: 'Igaz vagy hamis?', kerdes: 'A range(1, 5) az 1, 2, 3, 4, 5 számokat adja.', valasz: 'Hamis – az 5 már nem szerepel benne.' },
    { id: 'm5', cim: 'Mit ír ki?', kerdes: 'l = [1, 2, 3]\nl.append([4, 5])\nprint(len(l))', valasz: '4 – a [4, 5] egyetlen elemként került be.' },
    { id: 'm6', cim: 'Mi a hiba?', kerdes: 'x = 5\nif x = 5:\n    print("igen")', valasz: 'Feltételben == kell: if x == 5: – a sima = értéket ad.' },
    { id: 'm7', cim: 'Mit ír ki?', kerdes: 'print("igen" if 3 > 2 else "nem")', valasz: 'igen.' }
  ];

  /* ---------- AI-műveltség modul (a tutor használata előtt / mellett) ---------- */
  TANANYAG.aiMuveltseg = [
    { id: 'ai1', cim: 'Hogyan működik az AI tutor?',
      szoveg: 'A nyelvi modell nem adatbázis és nem számolás: a tanult szövegminták alapján valószínű folytatást ír. Ezért lehet hasznos magyarázó, de tévedhet is. A tananyag és a tesztek a biztos talp: ha az AI és a teszt ellentmond, a tesztnek higgy, és kérdezd meg a tanárt.',
      kerdes: 'Mi a legbiztosabb ellenőrzés, ha az AI kódot javasol?', valaszok: ['Lefuttatom és ellenőrzöm a tesztekkel', 'Elhiszem, mert magabiztosan írta', 'Bemásolom a megoldás helyére'], jo: 0,
      magyarazat: 'A futás és a tesztek döntenek; az AI magabiztos hangneme nem bizonyíték.' },
    { id: 'ai2', cim: 'Mit kérhetsz a tutortól?',
      szoveg: 'Kérj kérdést vissza, magyarázatot egy fogalomra, tippet a következő lépéshez, vagy ellenőrző kérdést. Ne kérd a kész megoldást: a kutatás szerint a saját erőből megtalált lépés marad meg. A PitonPont tutora ezért nem ad kész kódot.',
      kerdes: 'Melyik a jó kérés egy szókratészi tutortól?', valaszok: ['Miért lesz ez a ciklusfeltétel mindig igaz?', 'Írd meg helyettem a teljes programot', 'Add meg a megoldást, vizsga van'], jo: 0,
      magyarazat: 'A kérdés a gondolkodást indítja el; a kész kódé a tanulást venné el.' },
    { id: 'ai3', cim: 'AI-kód ellenőrzése: „javítsd az AI kódját”',
      szoveg: 'Az AI gyakran ír hibás vagy majdnem jó kódot: elfelejt típusátalakítást, rossz a ciklushatár, vagy None-t ad vissza. A hibafelismerés és -javítás a programozás része. A Futtatás és az Ellenőrzés gomb a te bíróságod.',
      kerdes: 'Egy AI-kód így kezdődik: „szamok = input().split()” majd „sum(szamok)”. Mi a hiba?', valaszok: ['A split() szövegek listáját adja, a sum() számokat vár', 'Semmi, ez így jó', 'A split() nem használható inputtal'], jo: 0,
      magyarazat: 'Előbb számmá kell alakítani: [int(x) for x in input().split()].' },
    { id: 'ai4', cim: 'Adatvédelem és etika',
      szoveg: 'A tanuló kódja és a tutor-beszélgetés a böngésződben marad, ha a helyi motor válaszol. Szerveroldali tutor esetén csak a feladat, a kód és a hibaüzenet megy el, naplózás költségméréshez történik. Soha ne ossz meg személyes adatot (teljes név, cím, iskola, jelszó) kódban vagy kérdésben.',
      kerdes: 'Mi az a személyes adat, amit ne tegyél a kódba?', valaszok: ['Az osztálytársad teljes neve és címe', 'Egy minta név, pl. „Anna”', 'Egy kitalált jelszó a feladatban'], jo: 0,
      magyarazat: 'Valódi személyek adatait ne használd; a feladatok kitalált nevekkel dolgoznak.' }
  ];

  /* ---------- Próbaérettségi beállítások ---------- */
  TANANYAG.vizsga = {
    leiras: 'A próbaérettségi valódi feladatsorból válogat: 4 feladat, 45 perc, részfeladatonkénti pontozás. Dolgozat módban a tutor nem használható, a tipp-létra pedig csak a feladatra vonatkozó irányt adja.',
    idoPerc: 45,
    feladatszam: 4
  };

  return TANANYAG;
}));

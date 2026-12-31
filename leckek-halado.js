/* PitonPont – leckék 5–8 (Adatok és függvények, Érettségi és ágazati modul). */
(function (root) {
  'use strict';
  var lista = root.PITON_LECKÉK = root.PITON_LECKÉK || [];

  lista.push({
    id: 'lista',
    modul: 'halado',
    cim: 'Listák',
    perc: 35,
    fogalom: 'lista',
    tagek: { ev: 'minden év', tema: 'Adatszerkezetek', szint: 'haladó', tipus: ['Lista', 'Kiválogatás'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'gyumolcsok = ["alma", "körte", "szilva"]\nprint(gyumolcsok[1])',
      valaszok: ['alma', 'körte', 'szilva'],
      jo: 1,
      magyarazat: 'A lista indexelése 0-tól indul: a [0] az alma, a [1] a körte, a [2] a szilva.'
    },
    intuicio: {
      szoveg: 'A lista (list) több értéket tárol egy név alatt, sorrendben. Az elemekre indexszel hivatkozunk (0-tól), az új elem a végére kerül (append), a darabszámot a len() adja. A for ciklus elemenként bejárja.',
      viz: {
        kod: 'jegyek = [4, 2, 5]\njegyek.append(3)\nprint(len(jegyek), jegyek[0])',
        lepesek: [
          { sor: 1, valtozok: { jegyek: '[4, 2, 5]' }, kimenet: '', magyarazat: 'Három elemű lista jön létre.' },
          { sor: 2, valtozok: { jegyek: '[4, 2, 5, 3]' }, kimenet: '', magyarazat: 'Az append(3) a lista végére teszi a 3-at.' },
          { sor: 3, valtozok: { jegyek: '[4, 2, 5, 3]' }, kimenet: '4 4', magyarazat: 'A len() 4, a jegyek[0] pedig a 4. A print() szóközzel választja el őket.' }
        ]
      }
    },
    pelda: {
      cim: 'Hány ötös van?',
      kod: 'jegyek = [4, 5, 2, 5, 5]\ndb = 0\nfor j in jegyek:\n    if j == 5:\n        db += 1\nprint("Ötösök:", db)',
      kimenet: 'Ötösök: 3',
      kerdes: 'Miért 3 lesz a db értéke, és miért nem 5?',
      valaszok: ['Mert csak a feltételnek megfelelő (5-tel egyenlő) elemeknél növeljük', 'Mert a lista hossza 3', 'Mert a db 3-ról indul'],
      jo: 0,
      magyarazat: 'A számlálás tételénél a db csak akkor nő, ha a j == 5 feltétel igaz. A listában 3 darab ötös van.',
      hibas: {
        cim: 'Szándékosan hibás: miért áll meg a program?',
        kod: 'jegyek = [4, 2, 5]\nprint(jegyek[3])',
        magyarazat: 'A lista 3 elemű, az érvényes indexek 0, 1, 2. A [3] már nem létezik: IndexError. Javítás: print(jegyek[2]) vagy print(jegyek[-1]).'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely megszámolja, hány ötös van a jegyek listában!',
      blokkok: ['jegyek = [4, 5, 2, 5, 5]', 'db = 0', 'for j in jegyek:', '    if j == 5:', '        db += 1', 'print(db)'],
      tipp: 'A gyűjtő 0-ról indul, a ciklus minden elemet megnéz, és csak az 5-tel egyenlőnél növeli a db-t. A db += 1 kétszeresen behúzott sor.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a programot, hogy a beolvasott számok listába kerüljenek! A bemenet: 1, 2, 3 (három sorban)',
      kod: 'szamok = []\nfor i in range(3):\n    szamok.___(int(input()))\nprint(szamok)',
      reszek: ['append', 'extend', 'add'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '1\n2\n3', vart: '[1, 2, 3]' }
      ]
    },
    kihivas: {
      utasitas: 'Kiválogatás: az első sor megadja N-t, a következő N sorban egy-egy egész szám áll. Írd ki a páros számokat szóközzel elválasztva egy sorban. Ha nincs páros szám, ne írj ki semmit!',
      starter: 'n = int(input())\nparosak = []\nfor _ in range(n):\n    szam = int(input())\n    # Ha a szám páros, kerüljön a parosak listába!\n\n# Írd ki a parosak elemeit szóközzel elválasztva!\n',
      minta: { bemenet: '5\n3\n8\n1\n6\n7', kimenet: '8 6' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '5\n3\n8\n1\n6\n7', vart: '8 6', nev: 'Minta: két páros' },
        { id: 'l2', tipus: 'stdout', bemenet: '3\n1\n3\n5', vart: '', nev: 'Csak páratlanok (üres kimenet)' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '1\n4', vart: '4' },
        { id: 'r2', tipus: 'stdout', bemenet: '4\n10\n11\n12\n13', vart: '10 12' }
      ],
      tippek: [
        'A kiválogatásnál a feltétel: if szam % 2 == 0, és ekkor a listához fűzöd: parosak.append(szam).',
        'A kiíráshoz alakítsd a számokat szöveggé és fűzd össze szóközzel: " ".join(...), vagy egy ciklusban print(szam, end=" ").',
        'Üres lista esetén ne írj ki semmit: if parosak: print(" ".join(str(x) for x in parosak))'
      ],
      megoldas: 'n = int(input())\nparosak = []\nfor _ in range(n):\n    szam = int(input())\n    if szam % 2 == 0:\n        parosak.append(str(szam))\nif parosak:\n    print(" ".join(parosak))',
      nehezseg: 3
    },
    vizsga: {
      leiras: 'A kiválogatás az érettségi és az ágazati vizsga visszatérő típusfeladata: egy feltételnek megfelelő elemeket kell összegyűjteni és kiírni (gyakran szóközzel vagy vesszővel elválasztva).',
      tipus: 'Kiválogatás', ev: '2025. május (minta)', pont: 7
    },
    projekt: {
      cim: 'Kedvenc zenék listája',
      leiras: 'Kérd be, hány zenét szeretnél felvenni, majd a címeket. Írd ki sorszámozva (1. cím), és a végén: „Összesen: N dal”.',
      starter: 'n = int(input())\ndalok = []\n'
    },
    srs: [
      { id: 'lista-1', kerdes: 'Melyik a lista első elemének indexe?', valasz: '0.' },
      { id: 'lista-2', kerdes: 'Mit csinál az append()?', valasz: 'A lista végére fűz egy új elemet.' }
    ]
  });

  lista.push({
    id: 'fuggveny',
    modul: 'halado',
    cim: 'Függvények',
    perc: 35,
    fogalom: 'fuggveny',
    tagek: { ev: 'minden év', tema: 'Adatszerkezetek', szint: 'haladó', tipus: ['Függvény'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'def kerulet(a):\n    return 4 * a\nprint(kerulet(3))',
      valaszok: ['12', '9', '4 * a'],
      jo: 0,
      magyarazat: 'A kerulet(3) hívásnál a = 3, a függvény visszaadja a 4 * 3 = 12 értéket, amit a print() kiír.'
    },
    intuicio: {
      szoveg: 'A függvény (function) névvel ellátott kódrészlet, amelyet újra felhasználhatunk. A def adja a nevét és a paramétereit, a return adja vissza az eredményt a hívás helyére. A visszaadott értékkel tovább lehet számolni; a print() csak kiír.',
      viz: {
        kod: 'def dupla(x):\n    return x * 2\nprint(dupla(5) + 1)',
        lepesek: [
          { sor: 1, valtozok: {}, kimenet: '', magyarazat: 'A def még csak megdefined: létrejön a dupla függvény, de nem fut le.' },
          { sor: 3, valtozok: { x: '5' }, kimenet: '', magyarazat: 'A dupla(5) hívás: az x paraméter felveszi az 5 értékét.' },
          { sor: 2, valtozok: { x: '5' }, kimenet: '', magyarazat: 'A return x * 2 kiszámolja: 10, és visszaadja a hívás helyére.' },
          { sor: 3, valtozok: {}, kimenet: '11', magyarazat: 'A hívás helyén 10 áll, így 10 + 1 = 11 kerül a print()-be.' }
        ]
      }
    },
    pelda: {
      cim: 'Két szám átlaga',
      kod: 'def atlag(a, b):\n    return (a + b) / 2\n\nprint(atlag(4, 6))',
      kimenet: '5.0',
      kerdes: 'Mit ad vissza az atlag(4, 6)?',
      valaszok: ['5.0', '5', '(4 + 6) / 2 szöveget'],
      jo: 0,
      magyarazat: 'A (4 + 6) / 2 = 5.0: a sima / osztás mindig tizedes számot (float) ad. A return ezt az értéket adja vissza a print()-nek.',
      hibas: {
        cim: 'Szándékosan hibás: print a return helyett',
        kod: 'def kerulet(a):\n    print(4 * a)\n\nprint(kerulet(3) + 1)',
        magyarazat: 'A kerulet függvény csak kiír, de nem ad vissza értéket: az eredmény None. A None + 1 TypeError. Javítás: a print(4 * a) helyett return 4 * a.'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely kiszámolja az 5 négyzetét egy függvénnyel!',
      blokkok: ['def negyzet(x):', '    return x * x', 'print(negyzet(5))'],
      tipp: 'A def sorában van a függvény neve és paramétere, a return adja vissza az eredményt, a print hívja meg a függvényt.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a függvényt, hogy visszaadja, páros-e a szám! A kimenet: True',
      kod: 'def paros(x):\n    ___ x % 2 == 0\n\nprint(paros(4))',
      reszek: ['return', 'print', 'if'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '', vart: 'True' }
      ]
    },
    kihivas: {
      utasitas: 'Írj függvényt atlag(a, b) néven, amely visszaadja (return) két szám átlagát! A programodban ne legyen print, csak a függvény definíciója – a tesztek hívják meg. (Tört eredmény is lehet, pl. 1 és 2 átlaga 1.5.)',
      starter: 'def atlag(a, b):\n    # Írd ide a visszatérési értéket!\n    pass\n',
      minta: { bemenet: 'atlag(4, 6)', kimenet: '5' },
      lathato: [
        { id: 'l1', tipus: 'funkcio', hivas: 'atlag(4, 6)', vart: 5, nev: 'atlag(4, 6) → 5' },
        { id: 'l2', tipus: 'funkcio', hivas: 'atlag(1, 2)', vart: 1.5, nev: 'atlag(1, 2) → 1.5' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'funkcio', hivas: 'atlag(0, 0)', vart: 0 },
        { id: 'r2', tipus: 'funkcio', hivas: 'atlag(-2, 2)', vart: 0 },
        { id: 'r3', tipus: 'funkcio', hivas: 'atlag(10, 20)', vart: 15 }
      ],
      tippek: [
        'A paramétereket már megkaptad: a és b. Az átlag képlete: (a + b) / 2.',
        'A függvényben return utasítás legyen, ne print – a teszt a visszaadott értéket ellenőrzi.',
        'A függvény törzse egyetlen sor: return (a + b) / 2'
      ],
      megoldas: 'def atlag(a, b):\n    return (a + b) / 2',
      nehezseg: 2
    },
    vizsga: {
      leiras: 'Az érettségin a függvény gyakran részfeladat: a visszatérési értékkel (return) kell továbbszámolni. A print és a return összekeverése tipikus pontvesztő hiba.',
      tipus: 'Függvény', ev: '2024. május (minta)', pont: 6
    },
    projekt: {
      cim: 'Pontszámító függvények',
      leiras: 'Írj két függvényt: osztalyzat(pont) (visszaadja az osztályzat szövegét) és atlag(pontok) (a lista átlagát). Írd ki három tantárgy átlagát és osztályzatát.',
      starter: 'def osztalyzat(pont):\n    pass\n\ndef atlag(pontok):\n    pass\n'
    },
    srs: [
      { id: 'fuggveny-1', kerdes: 'Mi a különbség a print() és a return között egy függvényben?', valasz: 'A print kiír a képernyőre, a return visszaad egy értéket a hívás helyére, amivel tovább lehet számolni.' },
      { id: 'fuggveny-2', kerdes: 'Mit ad vissza egy függvény, ha nincs benne return?', valasz: 'None-t.' }
    ]
  });

  lista.push({
    id: 'szotar',
    modul: 'halado',
    cim: 'Szótárak',
    perc: 35,
    fogalom: 'szotar',
    tagek: { ev: 'minden év', tema: 'Adatszerkezetek', szint: 'haladó', tipus: ['Szótár', 'Keresés'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'arak = {"alma": 120, "körte": 150}\nprint(arak["alma"])',
      valaszok: ['120', 'alma', '0'],
      jo: 0,
      magyarazat: 'A szótár (dict) kulcs–érték párokat tárol. Az „alma” kulcshoz 120 tartozik, ezt kéri vissza a szögletes zárójel.'
    },
    intuicio: {
      szoveg: 'A szótár (dict) kulcs alapján tárol értékeket, mint egy névjegyzék: név → pontszám. A szotar[kulcs] megadja az értéket, de ha a kulcs nincs benne, KeyError-t ad. A get(kulcs, alapérték) biztonságosan keres: ha nincs meg, az alapértéket adja. Bejárni az items() metódussal lehet.',
      viz: {
        kod: 'pontok = {"Anna": 3, "Béla": 5}\npontok["Anna"] += 2\nprint(pontok["Anna"])',
        lepesek: [
          { sor: 1, valtozok: { pontok: "{'Anna': 3, 'Béla': 5}" }, kimenet: '', magyarazat: 'Két kulcs–érték pár jön létre.' },
          { sor: 2, valtozok: { pontok: "{'Anna': 5, 'Béla': 5}" }, kimenet: '', magyarazat: 'Az „Anna” kulcshoz tartozó érték 3 + 2 = 5 lesz.' },
          { sor: 3, valtozok: { pontok: "{'Anna': 5, 'Béla': 5}" }, kimenet: '5', magyarazat: 'A print kiírja az „Anna” értékét: 5.' }
        ]
      }
    },
    pelda: {
      cim: 'Szavazatszámlálás',
      kod: 'szavazatok = ["Anna", "Béla", "Anna"]\nszamlalo = {}\nfor nev in szavazatok:\n    szamlalo[nev] = szamlalo.get(nev, 0) + 1\nprint(szamlalo)',
      kimenet: "{'Anna': 2, 'Béla': 1}",
      kerdes: 'Mit csinál a szamlalo.get(nev, 0) + 1?',
      valaszok: ['Ha a név még nincs a szótárban, 0-t ad, különben a meglévő számot, és ehhez ad 1-et', 'Törli a nevet a szótárból', 'Megszámolja a lista hosszát'],
      jo: 0,
      magyarazat: 'A get(nev, 0) biztonságos: nem ad KeyError-t, hanem 0-t, ha a kulcs még nincs benne. Így a szótár egy ciklusban is építhető.',
      hibas: {
        cim: 'Szándékosan hibás: miért KeyError?',
        kod: 'arak = {"alma": 120}\nprint(arak["szilva"])',
        magyarazat: 'A „szilva” kulcs nincs a szótárban, ezért a szotar[kulcs] KeyError-t ad. Javítás: print(arak.get("szilva", 0)) vagy előbb ellenőrizd: if "szilva" in arak:'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely kiírja minden diák nevét és pontszámát!',
      blokkok: ['pontok = {"Anna": 3, "Béla": 5}', 'for nev, pont in pontok.items():', '    print(nev, pont)'],
      tipp: 'A szótárt az items() metódussal lehet kulcs–érték páronként bejárni.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a programot, hogy ne álljon meg hibaüzenettel, ha a „szilva” nincs a szótárban! A kimenet: 0',
      kod: 'arak = {"alma": 120, "körte": 150}\nprint(arak.___("szilva", 0))',
      reszek: ['get', 'keys', 'pop'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '', vart: '0' }
      ]
    },
    kihivas: {
      utasitas: 'Árufeltöltés: az első sor N, a következő N sorban „név ár” alakú adatok állnak (pl. alma 120). Az utolsó sor egy keresett áru neve. Írd ki az árát számként, vagy ha nincs ilyen áru: Nincs ilyen áru',
      starter: 'n = int(input())\narak = {}\nfor _ in range(n):\n    reszek = input().split()\n    # Tárold el: arak[nev] = ar\nkeresett = input()\n# Írd ki az árat, vagy a „Nincs ilyen áru” üzenetet!\n',
      minta: { bemenet: '2\nalma 120\nkörte 150\nalma', kimenet: '120' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '2\nalma 120\nkörte 150\nalma', vart: '120', nev: 'Minta: alma' },
        { id: 'l2', tipus: 'stdout', bemenet: '1\nkenyér 400\nsajt', vart: 'Nincs ilyen áru', nev: 'Nincs ilyen áru' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '3\nkávé 900\nteja 350\ncukor 280\nteja', vart: '350' },
        { id: 'r2', tipus: 'stdout', bemenet: '2\nvaj 650\nsajt 800\nvaj', vart: '650' }
      ],
      tippek: [
        'A sor feldarabolása: reszek = input().split(); a név a reszek[0], az ár az int(reszek[1]).',
        'A tárolás: arak[reszek[0]] = int(reszek[1]). A kereséshez használd a get() metódust: ar = arak.get(keresett).',
        'Ha az ar None, akkor print("Nincs ilyen áru"), különben print(ar).'
      ],
      megoldas: 'n = int(input())\narak = {}\nfor _ in range(n):\n    reszek = input().split()\n    arak[reszek[0]] = int(reszek[1])\nkeresett = input()\nar = arak.get(keresett)\nif ar is None:\n    print("Nincs ilyen áru")\nelse:\n    print(ar)',
      nehezseg: 3
    },
    vizsga: {
      leiras: 'Az érettségin és az ágazati vizsgán a szótár gyakran fordul elő: kulcs szerinti keresés, darabszámolás, csoportosítás. A get() használata megvéd a KeyError-tól.',
      tipus: 'Szótár', ev: '2024. október (minta)', pont: 8
    },
    projekt: {
      cim: 'Kis webshop kosár',
      leiras: 'Kérd be, hány terméket tesz a kosárba a vásárló (terméknév és darabszám), tárold szótárban, majd írd ki a tételeket és a végösszeget (az árakat egy fix szótárban vedd fel).',
      starter: 'arak = {"alma": 120, "kenyér": 400, "tej": 350}\nkosar = {}\n'
    },
    srs: [
      { id: 'szotar-1', kerdes: 'Mit ad a szotar[kulcs], ha a kulcs nincs a szótárban?', valasz: 'KeyError-t – a get(kulcs, alapérték) viszont nem ad hibát.' },
      { id: 'szotar-2', kerdes: 'Hogyan lehet egy szótár kulcs–érték párjait bejárni?', valasz: 'for kulcs, ertek in szotar.items():' }
    ]
  });

  lista.push({
    id: 'fajlbeolvasas',
    modul: 'vizsga',
    cim: 'Fájlbeolvasás',
    perc: 40,
    fogalom: 'fajl',
    tagek: { ev: 'ágazati / érettségi', tema: 'Fájl, osztály', szint: 'haladó', tipus: ['Fájl', 'Összegzés', 'Beolvasás'] },
    kampo: {
      kerdes: 'Az adatok/memek.txt fájl 5 sort tartalmaz. Mit ír ki a program?',
      kod: 'with open("adatok/memek.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\nprint(len(sorok))',
      valaszok: ['5', '4', 'a fájl teljes tartalmát egy sorban'],
      jo: 0,
      magyarazat: 'A readlines() a fájl minden sorát egy listába teszi, a len() pedig megadja, hány sor van: 5.'
    },
    intuicio: {
      szoveg: 'A fájl (file) sorait a with open(...) as f: szerkezettel olvassuk be. A with gondoskodik a fájl bezárásáról. A readlines() soronkénti listát ad, a readline() egy sort olvas. A sorok végén ott marad a sortörés (\\n), ezért érdemes a strip() metódust használni. A fájlok az adatok/ mappában vannak (pl. adatok/tanulok.txt).',
      viz: {
        kod: 'with open("adatok/tanulok.txt", encoding="utf-8") as f:\n    elso = f.readline()\nsor = elso.strip()\nprint(sor)',
        lepesek: [
          { sor: 1, valtozok: { f: '<fájl>' }, kimenet: '', magyarazat: 'Megnyílik a fájl olvasásra, a with után automatikusan bezárul.' },
          { sor: 2, valtozok: { elso: "'Anna;9/A;4.6\\n'" }, kimenet: '', magyarazat: 'A readline() beolvassa az első sort – a sortöréssel együtt.' },
          { sor: 3, valtozok: { sor: "'Anna;9/A;4.6'" }, kimenet: '', magyarazat: 'A strip() leveszi a sor elejéről és végéről a felesleges szóközöket és a sortörést.' },
          { sor: 4, valtozok: { sor: "'Anna;9/A;4.6'" }, kimenet: 'Anna;9/A;4.6', magyarazat: 'A sor már mezőkre bontható: sor.split(";") → ["Anna", "9/A", "4.6"].' }
        ]
      }
    },
    pelda: {
      cim: 'Osztályátlag fájlból',
      kod: 'with open("adatok/tanulok.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\n\nosszeg = 0\nfor sor in sorok:\n    reszek = sor.strip().split(";")\n    osszeg += float(reszek[2])\n\nprint("Tanulók:", len(sorok))\nprint("Átlag:", round(osszeg / len(sorok), 2))',
      kimenet: 'Tanulók: 5\nÁtlag: 4.12',
      kerdes: 'Miért kell a float(reszek[2])?',
      valaszok: ['Mert a beolvasott jegy szöveg, és összeadni csak számmal lehet', 'Mert a float szépíti a szöveget', 'Mert a reszek[2] a tanuló neve'],
      jo: 0,
      magyarazat: 'A split() szövegek listáját adja: a jegy „4.6” szöveg. Az összegzéshez számmá kell alakítani: float().',
      hibas: {
        cim: 'Szándékosan hibás: elírt fájlnév',
        kod: 'with open("adatok/diakok.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\nprint(len(sorok))',
        magyarazat: 'Ilyen nevű fájl nincs az adatok/ mappában: FileNotFoundError. A helyes név: adatok/tanulok.txt. Ellenőrizd az útvonal pontos írását!'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely beolvassa a tanulok.txt fájl sorait és kiírja, hány tanuló van!',
      blokkok: ['with open("adatok/tanulok.txt", encoding="utf-8") as f:', '    sorok = f.readlines()', 'print("Tanulók:", len(sorok))'],
      tipp: 'A fájl megnyitása után a readlines() során belül, behúzva van, a print már kint.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a programot, hogy beolvassa a fájl összes sorát listába! A kimenet: 5',
      kod: 'with open("adatok/memek.txt", encoding="utf-8") as f:\n    sorok = f.___()\nprint(len(sorok))',
      reszek: ['readlines', 'readline', 'write'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '', vart: '5' }
      ]
    },
    kihivas: {
      utasitas: 'Az adatok/tanulok.txt fájl minden sora: név;osztály;jegy (pl. Anna;9/A;4.6). Olvasd be a fájlt, és írd ki pontosan ebben a formában:\nTanulók: N\nÁtlag: X\nahol N a tanulók száma, X az átlag két tizedesjegyre kerekítve.',
      starter: 'with open("adatok/tanulok.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\n\n# Számold ki az átlagot és írd ki a két sort!\n',
      minta: { bemenet: '', kimenet: 'Tanulók: 5\nÁtlag: 4.12' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '', vart: 'Tanulók: 5\nÁtlag: 4.12', nev: 'Osztálystatisztika' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '', vart: 'Tanulók: 5\nÁtlag: 4.12' }
      ],
      tippek: [
        'Soronként bontsd fel: reszek = sor.strip().split(";"), a jegy a reszek[2], amit float()-tá kell alakítani.',
        'Az átlag: összeg / len(sorok), két tizedesjegyre kerekítve: round(..., 2).',
        'A kiírás: print("Tanulók:", len(sorok)) és print("Átlag:", round(osszeg / len(sorok), 2)) – a print a vessző után szóközt tesz, ezt nem kell külön beírni.'
      ],
      megoldas: 'with open("adatok/tanulok.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\n\nosszeg = 0\nfor sor in sorok:\n    reszek = sor.strip().split(";")\n    osszeg += float(reszek[2])\n\nprint("Tanulók:", len(sorok))\nprint("Átlag:", round(osszeg / len(sorok), 2))',
      nehezseg: 3
    },
    vizsga: {
      leiras: 'Az ágazati alapvizsga és az emelt szintű érettségi visszatérő eleme a fájlbeolvasás: adatok/jatekosok.txt, adatok/bolt.csv, adatok/tanulok.txt. A feladat leírja a fájl nevét és a mezők sorrendjét – mindig pontosan azt használd.',
      tipus: 'Fájl', ev: 'ágazati alapvizsga (minta)', pont: 10
    },
    projekt: {
      cim: 'Osztálynévsor fájlból',
      leiras: 'Olvasd be az adatok/tanulok.txt fájlt, és írd ki soronként: „Név (osztály): jegy”. A végén: „Tanulók száma: N”.',
      starter: 'with open("adatok/tanulok.txt", encoding="utf-8") as f:\n    sorok = f.readlines()\n'
    },
    srs: [
      { id: 'fajl-1', kerdes: 'Mit ad a readlines()?', valasz: 'A fájl sorainak listáját (soronként egy szöveg, a végén sortöréssel).' },
      { id: 'fajl-2', kerdes: 'Miért használunk with open(...) as f: szerkezetet?', valasz: 'Mert a with blokk végén automatikusan bezárja a fájlt, akkor is, ha hiba történik.' }
    ]
  });
}(typeof window !== 'undefined' ? window : this));

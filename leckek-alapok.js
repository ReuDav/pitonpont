/* PitonPont – leckék 1–4 (Python alapok modul).
   Minden lecke a tízlépéses koreográfiát követi:
   kampó → intuíció → kidolgozott példa (hibás kóddal) → Parsons → kiegészítő →
   üres szerkesztős kihívás → szókratészi tutor → érettségi kapcsolat → mini-projekt → SRS. */
(function (root) {
  'use strict';
  var lista = root.PITON_LECKÉK = root.PITON_LECKÉK || [];

  lista.push({
    id: 'elso-program',
    modul: 'alapok',
    cim: 'Az első program',
    perc: 25,
    fogalom: 'print',
    tagek: { ev: 'minden év', tema: 'Alapok', szint: 'kezdő', tipus: ['Kiírás'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'print("Szia, Pityu!")\nprint(2 + 3)',
      valaszok: ['Szia, Pityu! 5', 'Szia, Pityu!\\n5', 'Szia, Pityu!\\n2 + 3'],
      jo: 1,
      magyarazat: 'A print() mindent kiír, ami zárójelben áll. A 2 + 3-ot a Python előbb kiszámolja (5), és úgy írja ki. Két print() két külön sor.'
    },
    intuicio: {
      szoveg: 'A print() függvény kiírja a zárójelében álló értéket. A szöveget (string) idézőjelek közé tesszük, a számot nem. A Python a számolást a kiírás előtt elvégzi.',
      viz: {
        kod: 'print("Helló")\nprint(2 + 3)',
        lepesek: [
          { sor: 1, valtozok: {}, kimenet: '', magyarazat: 'A Python az első sort olvassa: a print() kiírja a szöveget.' },
          { sor: 1, valtozok: {}, kimenet: 'Helló', magyarazat: 'A szöveg idézőjel nélkül kerül a képernyőre.' },
          { sor: 2, valtozok: {}, kimenet: 'Helló', magyarazat: 'A 2 + 3 kiszámolódik: az eredmény 5.' },
          { sor: 2, valtozok: {}, kimenet: 'Helló\n5', magyarazat: 'Az 5 kerül ki a második sorba. Kész a program!' }
        ]
      }
    },
    pelda: {
      cim: 'Bemutatkozó kártya',
      kod: 'print("Név: Pityu")\nprint("Kedvenc számom:", 7)',
      kimenet: 'Név: Pityu\nKedvenc számom: 7',
      kerdes: 'Mit ír ki a második sor?',
      valaszok: ['Kedvenc számom: 7', 'Kedvenc számom:7', '7'],
      jo: 0,
      magyarazat: 'A vesszővel elválasztott értékek közé a print() egy szóközt tesz, ezért lesz „Kedvenc számom: 7”.',
      hibas: {
        cim: 'Szándékosan hibás: mi a baj ezzel a sorral?',
        kod: 'print("Helló"',
        magyarazat: 'A nyitó zárójelnek nincs párja: a Python „( was never closed” hibát ad. Javítás: print("Helló"). Futtasd le, és nézd meg a magyar hibaüzenetet!'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely kiírja Anna nevét, az életkorát és a „Kész” szót.',
      blokkok: ['print("Név: Anna")', 'print("Kor:", 17)', 'print("Kész")'],
      tipp: 'Három külön print() sor kell: a szöveg idézőjelben, a szám nem.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a programot, hogy kiírja: Szia, világ!',
      kod: 'print(___ )',
      reszek: ['"Szia, világ!"', 'Szia, világ!', '"Szia, " + világ'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '', vart: 'Szia, világ!' }
      ]
    },
    kihivas: {
      utasitas: 'Írj programot, amely kiírja három kedvenc ételedet külön sorokba, pontosan ebben a formában:\nElső: pizza\nMásodik: lecsó\nHarmadik: túrós palacsinta',
      starter: '# Írd ide a három print() sort!\n',
      minta: { bemenet: '', kimenet: 'Első: pizza\nMásodik: lecsó\nHarmadik: túrós palacsinta' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '', vart: 'Első: pizza\nMásodik: lecsó\nHarmadik: túrós palacsinta', nev: 'Minta kimenet' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '', vart: 'Első: pizza\nMásodik: lecsó\nHarmadik: túrós palacsinta', nev: 'Pontos kimenet' }
      ],
      tippek: [
        'Három print() sor kell, mindegyik egy ételt ír ki.',
        'A szövegben a kettőspont után pontosan egy szóköz legyen: "Első: pizza".',
        'A sorok: print("Első: pizza"), print("Második: lecsó"), print("Harmadik: túrós palacsinta").'
      ],
      megoldas: 'print("Első: pizza")\nprint("Második: lecsó")\nprint("Harmadik: túrós palacsinta")',
      nehezseg: 1
    },
    vizsga: {
      leiras: 'Az érettségin és az ágazati alapvizsgán a kimenet pontos formázása pontot ér: a plusz szóköz vagy hiányzó sor elveszíti a pontot.',
      tipus: 'Kiírás', ev: 'minden év', pont: 2
    },
    projekt: {
      cim: 'Bemutatkozó kártya',
      leiras: 'Írj programot, amely kiírja a nevedet, az osztályodat és egy hobbidat külön sorokba. Mentés után a portfóliódba kerül.',
      starter: 'print("Név: ...")\n'
    },
    srs: [
      { id: 'elso-program-1', kerdes: 'Mit ír ki: print("Kor:", 17)?', valasz: 'Kor: 17 – a vessző után a print() egy szóközt tesz.' },
      { id: 'elso-program-2', kerdes: 'Hogyan írunk ki egy szöveget és hogyan egy számot?', valasz: 'A szöveget idézőjelbe tesszük ("szia"), a számot nem (17).' }
    ]
  });

  lista.push({
    id: 'valtozok',
    modul: 'alapok',
    cim: 'Változók és beolvasás',
    perc: 30,
    fogalom: 'valtozo',
    tagek: { ev: 'minden év', tema: 'Alapok', szint: 'kezdő', tipus: ['Beolvasás', 'Számolás'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'x = 5\nx = x + 2\nprint(x)',
      valaszok: ['5', '7', 'x + 2'],
      jo: 1,
      magyarazat: 'A változó egy névvel ellátott doboz. Először 5 kerül bele, majd a jobb oldal kiszámolódik (5 + 2 = 7), és felülírja az értékét.'
    },
    intuicio: {
      szoveg: 'A változó (variable) névvel ellátott tároló: értéket adunk neki (=), később a nevével hivatkozunk rá. A beolvasás (input) mindig szöveget ad vissza, ezért számnál int() vagy float() kell.',
      viz: {
        kod: 'pont = 10\npont = pont + 5\nprint(pont)',
        lepesek: [
          { sor: 1, valtozok: { pont: '10' }, kimenet: '', magyarazat: 'Létrejön a pont változó, értéke 10.' },
          { sor: 2, valtozok: { pont: '10' }, kimenet: '', magyarazat: 'A jobb oldal kiszámolódik: 10 + 5 = 15.' },
          { sor: 2, valtozok: { pont: '15' }, kimenet: '', magyarazat: 'A 15 bekerül a pont dobozába, felülírva a régit.' },
          { sor: 3, valtozok: { pont: '15' }, kimenet: '15', magyarazat: 'A print() kiírja a pont aktuális értékét.' }
        ]
      }
    },
    pelda: {
      cim: 'Köszönés és életkor',
      kod: 'nev = input("Neved: ")\nkor = int(input("Korod: "))\nprint(nev, "jövőre", kor + 1, "éves lesz.")',
      bemenet: 'Anna\n17',
      kimenet: 'Anna jövőre 18 éves lesz.',
      kerdes: 'Miért kell az int() a kor beolvasásánál?',
      valaszok: ['Mert az input() szöveget ad vissza, és szöveghez nem lehet 1-et adni', 'Mert az int() szépíti a szöveget', 'Nem kell, anélkül is működik'],
      jo: 0,
      magyarazat: 'Az input() mindig szöveget ad vissza. A kor + 1 csak akkor működik, ha a kor egész szám (int).',
      hibas: {
        cim: 'Szándékosan hibás: elfelejtettük az int()-et',
        kod: 'kor = input("Korod: ")\nprint(kor + 1)',
        bemenet: '17',
        magyarazat: 'A „17” szöveg, a + 1 nem fűzhető hozzá: TypeError. Javítsd így: kor = int(input("Korod: ")). Futtasd le, és olvasd el a három réteget!'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely beolvassa a nevet, majd köszön.',
      blokkok: ['nev = input("Neved: ")', 'print("Szia,", nev + "!")'],
      tipp: 'Előbb kell beolvasni a nevet, csak utána tudjuk kiírni.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a programot, hogy a beolvasott szám kétszeresét írja ki. A bemenet: 21',
      kod: 'szam = ___(input())\nprint(szam * 2)',
      reszek: ['int', 'str', 'float'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '21', vart: '42' }
      ]
    },
    kihivas: {
      utasitas: 'Kérd be a felhasználó nevét és életkorát (két külön sorban, kérdőszöveg nélkül), majd írd ki pontosan ebben a formában:\nAnna 17 éves.\n(helyette persze a beolvasott név és életkor szerepeljen)',
      starter: 'nev = input()\nkor = int(input())\n# Írd ki az eredményt a kért formában!\n',
      minta: { bemenet: 'Anna\n17', kimenet: 'Anna 17 éves.' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: 'Anna\n17', vart: 'Anna 17 éves.', nev: 'Minta: Anna, 17' },
        { id: 'l2', tipus: 'stdout', bemenet: 'Béla\n9', vart: 'Béla 9 éves.', nev: 'Béla, 9' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: 'Zénó\n105', vart: 'Zénó 105 éves.' },
        { id: 'r2', tipus: 'stdout', bemenet: 'Pisti\n0', vart: 'Pisti 0 éves.' }
      ],
      tippek: [
        'A print()-nek három részt kell adni vesszővel: a nevet, az életkort és az „éves.” szót.',
        'A vessző után a print() szóközt tesz, tehát print(nev, kor, "éves.") pont jó formát ad.',
        'A megoldás szerkezete: print(nev, kor, "éves.") – a kor változót nem kell szöveggé alakítani, a print elvégzi.'
      ],
      megoldas: 'nev = input()\nkor = int(input())\nprint(nev, kor, "éves.")',
      nehezseg: 2
    },
    vizsga: {
      leiras: 'Az érettségi feladatsor első feladatai között gyakran kell számot beolvasni és továbbszámolni. A típusátalakítás (int, float) elfelejtése tipikus hiba.',
      tipus: 'Beolvasás', ev: '2023. május (minta)', pont: 3
    },
    projekt: {
      cim: 'Napi költség kalkulátor',
      leiras: 'Kérd be egy termék árát és a darabszámot, majd írd ki a fizetendő összeget. Később a zsebpénz-követő projektben folytathatod.',
      starter: 'ar = int(input())\ndarab = int(input())\n'
    },
    srs: [
      { id: 'valtozok-1', kerdes: 'Mit ad vissza az input()?', valasz: 'Mindig szöveget (str) – számnál int() vagy float() kell.' },
      { id: 'valtozok-2', kerdes: 'Mit jelent: x = x + 2?', valasz: 'A jobb oldal kiszámolódik a régi x-szel, majd az eredmény felülírja az x-et.' }
    ]
  });

  lista.push({
    id: 'feltetel',
    modul: 'alapok',
    cim: 'Feltétel: if, elif, else',
    perc: 30,
    fogalom: 'feltetel',
    tagek: { ev: 'minden év', tema: 'Alapok', szint: 'kezdő', tipus: ['Feltétel'] },
    kampo: {
      kerdes: 'Mit ír ki ez a program?',
      kod: 'kor = 17\nif kor >= 18:\n    print("Felnőtt")\nelse:\n    print("Fiatal")\nprint("Vége")',
      valaszok: ['Fiatal', 'Fiatal\nVége', 'Felnőtt\nVége'],
      jo: 1,
      magyarazat: 'A 17 nem nagyobb-egyenlő 18-nál, ezért az else ág fut. A „Vége” sor nincs behúzva, ezért az mindig lefut.'
    },
    intuicio: {
      szoveg: 'A feltétel (if) egy eldöntendő kérdés: ha igaz, a behúzott sorok futnak le. Az elif további esetet vizsgál, az else pedig minden mást elkap. A fejlécet kettőspont zárja, a blokk behúzva kezdődik.',
      viz: {
        kod: 'pont = 75\nif pont >= 80:\n    print("Jeles")\nelif pont >= 60:\n    print("Közepes")\nelse:\n    print("Elégtelen")',
        lepesek: [
          { sor: 2, valtozok: { pont: '75' }, kimenet: '', magyarazat: 'Az első feltétel: 75 >= 80? Hamis, ezért ezt a blokkot kihagyjuk.' },
          { sor: 4, valtozok: { pont: '75' }, kimenet: '', magyarazat: 'Következő feltétel: 75 >= 60? Igaz, tehát ez az ág fut.' },
          { sor: 5, valtozok: { pont: '75' }, kimenet: 'Közepes', magyarazat: 'Kiírja: Közepes. Az else ágra már nem lépünk.' }
        ]
      }
    },
    pelda: {
      cim: 'Páros vagy páratlan?',
      kod: 'szam = int(input())\nif szam % 2 == 0:\n    print("Páros")\nelse:\n    print("Páratlan")',
      bemenet: '8',
      kimenet: 'Páros',
      kerdes: 'Mit jelent a szam % 2 == 0 feltétel?',
      valaszok: ['A szam kettővel osztva 0 maradékot ad (tehát páros)', 'A szam egyenlő 2-vel', 'A szam nagyobb, mint 0'],
      jo: 0,
      magyarazat: 'A % a maradékos osztás: ha a kettővel osztás maradéka 0, a szám páros.',
      hibas: {
        cim: 'Szándékosan hibás: mi a baj a feltétellel?',
        kod: 'pont = int(input())\nif pont = 50:\n    print("Egyenlő")\nelse:\n    print("Nem egyenlő")',
        bemenet: '50',
        magyarazat: 'A feltételben sima = áll, az értékadás jele. Összehasonlításhoz == kell: if pont == 50: Futtasd le, és nézd meg a magyarázatot!'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely eldönti egy számról, hogy páros-e.',
      blokkok: ['szam = int(input())', 'if szam % 2 == 0:', '    print("Páros")', 'else:', '    print("Páratlan")'],
      tipp: 'Előbb beolvasás, aztán a feltétel és a két ág. A két print behúzva van.'
    },
    kieg: {
      utasitas: 'Egészítsd ki a feltételt, hogy egy szám akkor legyen páros, ha a kettővel osztás maradéka nulla. A bemenet: 6',
      kod: 'szam = int(input())\nif szam ___ 2 == 0:\n    print("Páros")\nelse:\n    print("Páratlan")',
      reszek: ['%', '/', '//'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '6', vart: 'Páros' },
        { id: 'k2', tipus: 'stdout', bemenet: '7', vart: 'Páratlan' }
      ]
    },
    kihivas: {
      utasitas: 'Kérj be egy pontszámot (egész szám 0 és 100 között), majd írd ki az osztályzatot:\n90-től: Jeles\n75-től: Jó\n60-tól: Közepes\n40-től: Elégséges\negyébként: Elégtelen',
      starter: 'pont = int(input())\n# Írd meg az if / elif / else szerkezetet!\n',
      minta: { bemenet: '95', kimenet: 'Jeles' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '95', vart: 'Jeles', nev: '95 pont' },
        { id: 'l2', tipus: 'stdout', bemenet: '75', vart: 'Jó', nev: '75 pont (határérték)' },
        { id: 'l3', tipus: 'stdout', bemenet: '59', vart: 'Elégséges', nev: '59 pont' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '90', vart: 'Jeles' },
        { id: 'r2', tipus: 'stdout', bemenet: '74', vart: 'Közepes' },
        { id: 'r3', tipus: 'stdout', bemenet: '60', vart: 'Közepes' },
        { id: 'r4', tipus: 'stdout', bemenet: '0', vart: 'Elégtelen' }
      ],
      tippek: [
        'A sorrend számít: a legszigorúbb határértékkel kezdj, és lefelé haladj.',
        'Használj if / elif / elif / elif / else szerkezetet, és a feltételben >= jelet.',
        'A szerkezet: if pont >= 90: Jeles; elif pont >= 75: Jó; elif pont >= 60: Közepes; elif pont >= 40: Elégséges; else: Elégtelen.'
      ],
      megoldas: 'pont = int(input())\nif pont >= 90:\n    print("Jeles")\nelif pont >= 75:\n    print("Jó")\nelif pont >= 60:\n    print("Közepes")\nelif pont >= 40:\n    print("Elégséges")\nelse:\n    print("Elégtelen")',
      nehezseg: 2
    },
    vizsga: {
      leiras: 'Az érettségin és az ágazati vizsgán az elágazás önálló feladat vagy egy nagyobb feladat része (pl. kedvezmény, kategória, feltételes kiírás). A határértékeket (>= vagy >) pontosan kell eltalálni.',
      tipus: 'Feltétel', ev: '2024. május (minta)', pont: 4
    },
    projekt: {
      cim: 'Beléptető',
      leiras: 'Kérd be az életkort és egy jelszót. Ha az életkor legalább 16 és a jelszó „piton”, írd ki: „Belépés engedélyezve”, különben: „Belépés megtagadva”. Használj és (and) feltételt!',
      starter: 'kor = int(input())\njelszo = input()\n'
    },
    srs: [
      { id: 'feltetel-1', kerdes: 'Mi a különbség a = és a == között?', valasz: 'A = értéket ad, a == összehasonlít (feltételben ezt kell használni).' },
      { id: 'feltetel-2', kerdes: 'Mikor fut le az else ág?', valasz: 'Ha egyik megelőző if/elif feltétel sem volt igaz.' }
    ]
  });

  lista.push({
    id: 'ciklus-osszegzes',
    modul: 'alapok',
    cim: 'Ciklusok: összegzés',
    perc: 35,
    fogalom: 'ciklus',
    tagek: { ev: 'minden év', tema: 'Ciklusok', szint: 'kezdő', tipus: ['Összegzés', 'Ciklus'] },
    kampo: {
      kerdes: 'Egy büfé három napi bevétele: 1200, 850, 1500 Ft. Mennyi a három nap bevétele összesen?',
      kod: 'bevetel = [1200, 850, 1500]\nprint(sum(bevetel))',
      valaszok: ['3550', '3250', '1200'],
      jo: 0,
      magyarazat: 'Az összegzés (sum) a 1200 + 850 + 1500 = 3550 értéket adja. A ciklus ugyanezt lépésenként számolja ki, ami akkor is működik, ha az elemeket fájlból olvassuk.'
    },
    intuicio: {
      szoveg: 'A ciklus (for) egy lista minden elemét sorban végigveszi. Az összegzés tétele: legyen egy gyűjtő változó (kezdetben 0), minden elemhez add hozzá (osszeg += x), és a ciklus után írd ki. A ciklusváltozó minden ismétlésnél felveszi a következő elem értékét.',
      viz: {
        kod: 'szamok = [4, 7, 2]\nosszeg = 0\nfor x in szamok:\n    osszeg += x\nprint(osszeg)',
        lepesek: [
          { sor: 1, valtozok: { szamok: '[4, 7, 2]', osszeg: '0', x: '?' }, kimenet: '', magyarazat: 'Létrejön a lista és a 0-ra állított gyűjtő változó.' },
          { sor: 3, valtozok: { szamok: '[4, 7, 2]', osszeg: '0', x: '4' }, kimenet: '', magyarazat: '1. ismétlés: az x felveszi az első elem értékét, a 4-et.' },
          { sor: 4, valtozok: { szamok: '[4, 7, 2]', osszeg: '4', x: '4' }, kimenet: '', magyarazat: 'osszeg += x: 0 + 4 = 4.' },
          { sor: 3, valtozok: { szamok: '[4, 7, 2]', osszeg: '4', x: '7' }, kimenet: '', magyarazat: '2. ismétlés: x = 7.' },
          { sor: 4, valtozok: { szamok: '[4, 7, 2]', osszeg: '11', x: '7' }, kimenet: '', magyarazat: 'osszeg += x: 4 + 7 = 11.' },
          { sor: 3, valtozok: { szamok: '[4, 7, 2]', osszeg: '11', x: '2' }, kimenet: '', magyarazat: '3. ismétlés: x = 2.' },
          { sor: 4, valtozok: { szamok: '[4, 7, 2]', osszeg: '13', x: '2' }, kimenet: '', magyarazat: 'osszeg += x: 11 + 2 = 13.' },
          { sor: 5, valtozok: { szamok: '[4, 7, 2]', osszeg: '13', x: '2' }, kimenet: '13', magyarazat: 'A lista végére értünk, a ciklus kiírja a gyűjtőt: 13.' }
        ]
      }
    },
    pelda: {
      cim: 'Napi kiadások összege',
      kod: 'n = int(input())\nosszeg = 0\nfor i in range(n):\n    osszeg += int(input())\nprint("Összesen:", osszeg, "Ft")',
      bemenet: '3\n1200\n850\n1500',
      kimenet: 'Összesen: 3550 Ft',
      kerdes: 'Hányszor fut le a ciklus, ha az első sor 3?',
      valaszok: ['3-szor, mert a range(3) a 0, 1, 2 értékeket adja', '2-szer, mert 3-1 = 2', '4-szer, mert 0-tól indul'],
      jo: 0,
      magyarazat: 'A range(n) n darab értéket ad: 0-tól n−1-ig. Ezért három beolvasás történik.',
      hibas: {
        cim: 'Szándékosan hibás: végtelen ciklus',
        kod: 'i = 1\nwhile i <= 3:\n    print(i)',
        magyarazat: 'Az i értéke sosem változik, ezért a feltétel mindig igaz. A program az időkorlát után leáll, és megmutatja az i értékét. Javítás: a cikluson belül, behúzva: i = i + 1. Futtasd le, és nézd meg a magyar üzenetet!'
      }
    },
    parsons: {
      utasitas: 'Rakd sorba a programot, amely kiszámolja az 1-től 10-ig terjedő számok összegét.',
      blokkok: ['osszeg = 0', 'for i in range(1, 11):', '    osszeg += i', 'print(osszeg)'],
      tipp: 'A gyűjtő 0-ról indul, a range(1, 11) az 1-től 10-ig terjedő számokat adja (a 11 már nem).'
    },
    kieg: {
      utasitas: 'Egészítsd ki a ciklusmagot, hogy a lista elemeit összeadja!',
      kod: 'szamok = [3, 5, 2]\nosszeg = 0\nfor x in szamok:\n    ___\nprint(osszeg)',
      reszek: ['osszeg += x', 'osszeg = x', 'x += osszeg'],
      jo: 0,
      tesztek: [
        { id: 'k1', tipus: 'stdout', bemenet: '', vart: '10' }
      ]
    },
    kihivas: {
      utasitas: 'Vásárlás összege: az első sor megadja, hány terméket vásároltak (N), a következő N sorban egy-egy termék ára áll. Írd ki, mennyi volt az összes vásárlás értéke (csak a számot).',
      starter: 'n = int(input())\nosszeg = 0\nfor _ in range(n):\n    # Olvasd be az árat és add hozzá az összeghez!\n\nprint(osszeg)\n',
      minta: { bemenet: '3\n1200\n850\n1500', kimenet: '3550' },
      lathato: [
        { id: 'l1', tipus: 'stdout', bemenet: '3\n1200\n850\n1500', vart: '3550', nev: 'Minta: három ár' },
        { id: 'l2', tipus: 'stdout', bemenet: '1\n499', vart: '499', nev: 'Egyetlen ár' }
      ],
      rejtett: [
        { id: 'r1', tipus: 'stdout', bemenet: '4\n0\n0\n0\n0', vart: '0' },
        { id: 'r2', tipus: 'stdout', bemenet: '2\n1000000\n250000', vart: '1250000' },
        { id: 'r3', tipus: 'stdout', bemenet: '5\n1\n2\n3\n4\n5', vart: '15' }
      ],
      tippek: [
        'A cikluson belül minden árat be kell olvasni, és a gyűjtőhöz adni: osszeg += int(input()).',
        'A beolvasásnak a cikluson belül kell lennie, különben csak egyszer olvasna.',
        'A ciklusmag egyetlen sor: osszeg += int(input()). Figyelj a behúzásra (4 szóköz)!'
      ],
      megoldas: 'n = int(input())\nosszeg = 0\nfor _ in range(n):\n    osszeg += int(input())\nprint(osszeg)',
      nehezseg: 2
    },
    vizsga: {
      leiras: 'Az összegzés a legtöbbet kért programozási tétel az érettségin és az ágazati alapvizsgán: fájlból vagy bemenetről olvasott számok összege, esetleg feltétellel szűrve.',
      tipus: 'Összegzés', ev: '2024. október (minta)', pont: 6
    },
    projekt: {
      cim: 'Zsebpénz-követő',
      leiras: 'A Zsebpénz-követő a projektek oldalon is megtalálható: kérd be a heti zsebpénzt és a kiadásokat, majd írd ki a maradékot. Kezdd ezzel az összegzéssel, utána egészítsd ki feltétellel!',
      starter: 'zsebpenz = int(input())\nn = int(input())\nkiadas = 0\n'
    },
    srs: [
      { id: 'ciklus-1', kerdes: 'Mi az összegzés tételének három lépése?', valasz: '1) Gyűjtő = 0, 2) ciklusban gyűjtő += elem, 3) ciklus után kiírás.' },
      { id: 'ciklus-2', kerdes: 'Mit ad a range(1, 4)?', valasz: 'Az 1, 2, 3 számokat (a felső határ nem szerepel benne).' },
      { id: 'ciklus-3', kerdes: 'Miért lesz végtelen egy while ciklus?', valasz: 'Ha a feltételben szereplő változó sosem változik (vagy sosem lesz hamissá a feltétel).' }
    ]
  });
}(typeof window !== 'undefined' ? window : this));

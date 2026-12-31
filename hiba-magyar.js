/* PitonPont – háromrétegű magyar hibaüzenetek.
   Minden hibára: (1) mi történt, (2) miért, (3) mit próbálj.
   Soha nem hibáztat, és a kész megoldást sem adja meg.
   Használat: PitonHiba.magyaraz({type, message, line, text}, {kod, valtozok}) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PitonHiba = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function sor(ctx) {
    return ctx.line ? 'A(z) ' + ctx.line + '. sorban' : 'A kódban';
  }

  function idezo(ctx) {
    return ctx.text ? ' Nézd meg ezt a sort: `' + String(ctx.text).trim() + '`' : '';
  }

  function valtozokSor(ctx) {
    var v = ctx.valtozok || [];
    if (!v.length) { return ''; }
    var reszek = v.slice(0, 8).map(function (p) {
      var nev = Array.isArray(p) ? p[0] : (p.nev || p.name);
      var ertek = Array.isArray(p) ? p[1] : (p.ertek !== undefined ? p.ertek : p.value);
      return nev + ' = ' + ertek;
    });
    return 'A ciklusfeltétel változóinak állapota a leállításkor: ' + reszek.join(', ') + '.';
  }

  var ELGEPSZAVAK = {
    prnt: 'print', pirnt: 'print', pritn: 'print', pint: 'print', primt: 'print',
    ln: 'len', lne: 'len', rnage: 'range', rangee: 'range', inpt: 'input', inpu: 'input',
    summ: 'sum', sm: 'sum', ture: 'True', fasle: 'False', flase: 'False', strr: 'str',
    intt: 'int', floats: 'float', lenn: 'len', prntt: 'print', its: 'is', nto: 'not'
  };

  var SABLONOK = {};

  /* ---------- 1. SyntaxError ---------- */
  SABLONOK.SyntaxError = function (ctx) {
    var m = String(ctx.message || '');
    var low = m.toLowerCase();
    var sorSzoveg = String(ctx.text || '').trim();
    if (/missing parentheses in call to 'print'/.test(low)) {
      return {
        miTorten: sor(ctx) + ' a `print` függvényt zárójel nélkül hívtad, a Python 3 pedig zárójelet kér.',
        miert: 'A Python 3-ban a `print` egy függvény: a kiírni kívánt érték zárójelbe kerül, pl. `print("Szia")`.',
        mitProbalj: 'Tedd a kiírni kívánt szöveget vagy értéket zárójelbe: `print(...)`.'
      };
    }
    if (/expected ':'/.test(low) || /^\s*(if|elif|else|for|while|def|try|except|finally|with|class)\b[^:]*$/.test(sorSzoveg)) {
      return {
        miTorten: sor(ctx) + ' a Python egy kettőspontot (:) vár a sor végén, de nem talált.',
        miert: 'Az `if`, `for`, `while`, `def` és hasonló fejléceket kettőspont zárja: ez jelzi, hogy a következő behúzott sorok hozzá tartoznak.',
        mitProbalj: 'Írd a sor végére a `:` jelet, majd ellenőrizd, hogy a következő sor beljebb kezdődik-e.'
      };
    }
    if (/^\s*(if|elif|while)\b.*[^=!<>+\-*/%]=[^=]/.test(sorSzoveg)) {
      return {
        miTorten: sor(ctx) + ' egy feltételben egyenlőségjelet (=) használsz összehasonlításra.',
        miert: 'A sima `=` értéket ad a változónak, a feltételben viszont össze kell hasonlítani: arra a `==` művelet való.',
        mitProbalj: 'A feltételben írj dupla egyenlőségjelet: `==`. Pl. `if szam == 5:`.'
      };
    }
    if (/was never closed|unmatched|does not match opening|unexpected eof|unterminated triple-quoted/.test(low) || /expected '\)'|expected '\]'|expected '\}'/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy zárójel vagy idézőjel nyitva maradt: a Python nem találta a párját.',
        miert: 'Minden nyitó zárójelnek és idézőjelnek van párja. A Python a hibát gyakran a sor végén jelzi, de a hiányzó pár a sor közepén is lehet.',
        mitProbalj: 'Számold meg a nyitó és záró zárójeleket, és ellenőrizd az idézőjeleket is ebben a sorban és az előtte lévőben.'
      };
    }
    if (/unterminated string|eol while scanning string/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy szöveg (string) idézőjele nyitva maradt.',
        miert: 'A szöveget idézőjelek zárják, pl. `"szia"`, és a nyitó és záró idézőjel ugyanolyan típusú kell legyen.',
        mitProbalj: 'Tedd ki a záró idézőjelet a szöveg végére, vagy ellenőrizd, hogy nem keveredett-e össze a `"` és a `\'`.'
      };
    }
    if (/cannot assign to|maybe you meant '=='|invalid syntax\. maybe/.test(low) && /=/.test(sorSzoveg)) {
      return {
        miTorten: sor(ctx) + ' valami olyannak próbálsz értéket adni, aminek nem lehet, vagy feltételben sima `=` áll.',
        miert: 'A `=` bal oldalán egy változónév állhat. Összehasonlításra a `==` való, értékadásra a sima `=`.',
        mitProbalj: 'Ha össze akarod hasonlítani a két értéket, írj `==`-t. Ha értéket adsz, a bal oldalon csak egy változónév legyen.'
      };
    }
    if (/invalid character|invalid decimal literal|invalid non-printable/.test(low)) {
      return {
        miTorten: sor(ctx) + ' a Python olyan karaktert talált, amelyet nem tud értelmezni (pl. magyar ékezetes betű vagy láthatatlan szóköz).',
        miert: 'A Python kódban a nevek és a számok csak angol betűket, számokat és aláhúzást tartalmazhatnak. A szövegek viszont nyugodtan lehetnek ékezetesek.',
        mitProbalj: 'A neveket írd ékezet nélkül (pl. `osszeg`, `atlag`). Ha szöveget írtál ki, tedd idézőjelek közé.'
      };
    }
    return {
      miTorten: sor(ctx) + ' a Python nem érti a kód szerkezetét (szintaxis).' + idezo(ctx),
      miert: 'A Python a teljes sort egyben olvassa, ezért egy hiányzó zárójel, idézőjel, vessző vagy kettőspont gyakran a sor végén vagy a következő sorban okoz hibát.',
      mitProbalj: 'Nézd át ezt a sort és az előtte lévőt: minden zárójelnek és idézőjelnek legyen párja, a lista elemei közé vessző kerüljön, a fejlécet pedig `:` zárja.'
    };
  };

  /* ---------- 2. IndentationError / TabError ---------- */
  SABLONOK.IndentationError = function (ctx) {
    var low = String(ctx.message || '').toLowerCase();
    if (/expected an indented block/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy kettősponttal záruló fejléc (pl. `if`, `for`, `def`) után a következő sor nincs beljebb húzva.',
        miert: 'A Python a behúzást (indentation) használja a blokk határának jelölésére, nem kapcsos zárójelet. A fejléc alatti sorok tartoznak a blokkhoz.',
        mitProbalj: 'Húzd beljebb a blokk első sorát 4 szóközzel. Ha nem akarsz oda semmit, írj a behúzott sorba `pass` szót.'
      };
    }
    if (/unexpected indent|unexpected unindent/.test(low)) {
      return {
        miTorten: sor(ctx) + ' feleslegesen beljebb kezdődik, mint az előző sor.',
        miert: 'A behúzás csak fejléc (pl. `if`, `for`, `def`) után számít. Egyéb helyen a Python nem vár beljebb kezdődő sort.',
        mitProbalj: 'Húzd vissza a sort ugyanarra a szintre, mint az előző sort, vagy ellenőrizd, hogy nem maradt-e el egy fejléc.'
      };
    }
    return {
      miTorten: sor(ctx) + ' behúzása nem egyezik a korábbi sorok behúzásával.',
      miert: 'Egy blokkon belül minden sornak ugyanannyi szóközzel kell kezdődnie. A Tab és a szóközök keverése is eltérést okoz.',
      mitProbalj: 'Használj mindenhol 4 szóközt (a szerkesztőben a Tab is szóközt ír), és igazítsd a sort az előző sorhoz.'
    };
  };
  SABLONOK.TabError = SABLONOK.IndentationError;

  /* ---------- 3. NameError ---------- */
  SABLONOK.NameError = function (ctx) {
    var m = String(ctx.message || '').match(/name '([^']+)' is not defined/);
    var nev = m ? m[1] : 'a név';
    var tipp = ELGEPSZAVAK[nev.toLowerCase()];
    var miert = 'A Python a neveket létrehozásuktól a program végéig ismeri; létrehozni értékadással lehet (pl. `x = 5`). Ha egy nevet csak használsz, de sehol nem adsz neki értéket, ez a hiba jön.';
    var miTorten = sor(ctx) + ' a(z) `' + nev + '` nevet használod, de a Python még nem találkozott ilyen névvel.';
    var mitProbalj = 'Keresd meg, hol szeretnéd létrehozni a(z) `' + nev + '` változót, és az értékadás kerüljön a használat elé (pl. `' + nev + ' = 0`). Ellenőrizd a kis- és nagybetűket is.';
    if (tipp) {
      miTorten += ' Talán a(z) `' + tipp + '` nevet szeretnéd használni?';
      mitProbalj = 'Ellenőrizd a nevet: a Python beépített függvénye `' + tipp + '`. Ha saját változót akartál, add neki értéket még a használat előtt.';
    }
    return { miTorten: miTorten, miert: miert, mitProbalj: mitProbalj };
  };

  /* ---------- 4. TypeError ---------- */
  SABLONOK.TypeError = function (ctx) {
    var m = String(ctx.message || '');
    var low = m.toLowerCase();
    var nemCallable = m.match(/'([^']+)' object is not callable/);
    if (nemCallable) {
      return {
        miTorten: sor(ctx) + ' valamit függvényként hívtál (zárójelet tettél utána), de az a név nem függvényt tartalmaz, hanem más értéket (pl. számot, szöveget, listát).',
        miert: 'A zárójel a hívás jele: a Python a név mögötti értéket próbálja végrehajtani. Ha egy változónak ugyanazt a nevét adtad, mint egy függvénynek (pl. `sum = 0`), eltakarod a függvényt.',
        mitProbalj: 'Nézd meg, mi van a(z) `' + nemCallable[1] + '` névben (pl. `print(type(...))`), és ha véletlenül írtad felül egy függvény nevét, adj a változónak más nevet.'
      };
    }
    if (/takes .* positional argument|missing \d+ required positional argument/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy függvényt nem annyi értékkel hívtál, mint ahányat vár.',
        miert: 'A függvény fejlécében megadott paraméterek mindegyikének érték kell a hívásnál (kivéve, ha van alapértelmezett értéke).',
        mitProbalj: 'Hasonlítsd össze a `def` sorában lévő paraméterek számát a híváskor átadott értékekével, és pótold a hiányzókat.'
      };
    }
    if (/'nonetype' object is not (subscriptable|iterable)|'noneType' object is not/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy olyan értéket használsz listaként vagy szótárként, amely valójában `None`.',
        miert: 'A `None` azt jelenti: nincs érték. Gyakran egy függvény azért ad vissza `None`-t, mert nem volt `return` utasítása, vagy a `return` után nem állt érték.',
        mitProbalj: 'Nézd meg a függvényt, amelyik az értéket adja: van-e benne `return valami`? Írasd ki az eredményt (`print(eredmeny)`) közvetlenül a használat előtt.'
      };
    }
    if (/unsupported operand type\(s\) for \+|can only concatenate/.test(low)) {
      if (/'nonetype'/.test(low)) {
        return {
          miTorten: sor(ctx) + ' a `+` egyik oldalán egy függvény eredménye áll, de az az érték `None`.',
          miert: 'Ha egy függvény nem tér vissza értékkel (`return`), a hívás eredménye `None`. A `None`-nal nem lehet számolni.',
          mitProbalj: 'Nézd meg a hívott függvényt: van-e benne `return valami`? A `print(...)` csak kiír, nem ad vissza értéket.'
        };
      }
      return {
        miTorten: sor(ctx) + ' a `+` egyik oldalán szám, a másikon szöveg áll.',
        miert: 'A Python nem fűz össze számot és szöveget magától: a `+` vagy két számot ad össze, vagy két szöveget fűz össze.',
        mitProbalj: 'A számot `str(szam)` alakkal szöveggé alakíthatod. Kiíráshoz viszont elég a vessző: `print("Pont:", szam)`.'
      };
    }
    if (/unsupported operand type\(s\)|can't multiply sequence|can't divide/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy művelethez (pl. `+`, `*`, `-`, `/`) olyan típusú értékeket adtál, amelyekkel nem végezhető el.',
        miert: 'A Python minden értéknek ismeri a típusát (szám, szöveg, lista). Egy művelet csak bizonyos típuspárokkal működik: pl. szöveget számmal nem lehet összeadni.',
        mitProbalj: 'Írasd ki mindkét érték típusát: `print(type(a), type(b))`. Ha az `input()` szövegét számként használod, alakítsd át: `int(...)` vagy `float(...)`.'
      };
    }
    return {
      miTorten: sor(ctx) + ' egy művelethez vagy függvényhíváshoz nem megfelelő típusú értéket adtál.',
      miert: 'A Python értékek típusát (szám, szöveg, lista, None) a művelet végzésekor ellenőrzi, és csak a odaillő típusokat fogadja el.',
      mitProbalj: 'Írasd ki az érintett értékek típusát (`print(type(ertek))`), és hasonlítsd össze azzal, milyen típust vár a művelet vagy a függvény.'
    };
  };

  /* ---------- 5. ValueError ---------- */
  SABLONOK.ValueError = function (ctx) {
    var m = String(ctx.message || '');
    var low = m.toLowerCase();
    var literal = m.match(/invalid literal for int\(\) with base 10: '([^']*)'/);
    if (literal) {
      return {
        miTorten: sor(ctx) + ' az `int()` olyan szöveget próbált egész számmá alakítani, amely nem tiszta egész szám: `' + literal[1] + '`.',
        miert: 'Az `input()` mindig szöveget ad vissza, az `int()` pedig csak számjegyekből álló szöveget tud számmá alakítani (esetleg előjellel). Szóköz, betű vagy tizedesjel már nem fér bele.',
        mitProbalj: 'Írasd ki, mi érkezett be: `print(repr(beolvasott))`. Ha az érték tizedes tört, `float(...)` kell; ha szöveg, ne alakítsd számmá.'
      };
    }
    if (/could not convert string to float/.test(low)) {
      return {
        miTorten: sor(ctx) + ' a `float()` olyan szöveget próbált tizedes számmá alakítani, amely nem szám.',
        miert: 'A `float()` csak számjegyeket, egy tizedespontot és esetleg előjelet fogad el; a magyar tizedesvesszőt (pl. `3,5`) nem.',
        mitProbalj: 'A tizedesvesszőt cseréld pontra: `szoveg.replace(",", ".")`, utána jöhet a `float(...)`.'
      };
    }
    if (/not enough values to unpack|too many values to unpack/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egyszerre több változónak adnál értéket, de az értékek száma nem egyezik a változók számával.',
        miert: 'A `a, b = ...` alak pontosan annyi elemet vár, ahány változó áll a bal oldalon.',
        mitProbalj: 'Ellenőrizd, hány elemet ad vissza a jobb oldal (pl. `print(len(lista))`), és annyi változót írj, vagy egyetlen változóba vedd fel az egészet.'
      };
    }
    if (/substring not found/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy szövegben olyan részletet kerestél, amely nem szerepel benne.',
        miert: 'A `szoveg.index(...)` hibát ad, ha a keresett részlet nincs a szövegben.',
        mitProbalj: 'Használd inkább az `in` műveletet az ellenőrzésre (`if reszlet in szoveg:`), vagy a `find()` metódust, ami nem ad hibát, hanem −1-et.'
      };
    }
    return {
      miTorten: sor(ctx) + ' egy függvény olyan értéket kapott, amelyet nem tud feldolgozni.',
      miert: 'A függvény a kapott értéket ellenőrzi, és ha nem felel meg a várt alaknak (pl. szám, de szöveg érkezett), ValueError-t ad.',
      mitProbalj: 'Olvasd el az eredeti üzenetet (lent lenyitható), és írasd ki a bemenő értéket közvetlenül a hívás előtt: `print(repr(ertek))`.'
    };
  };

  /* ---------- 6. ZeroDivisionError ---------- */
  SABLONOK.ZeroDivisionError = function (ctx) {
    return {
      miTorten: sor(ctx) + ' nullával (0) osztasz.',
      miert: 'A Python nem tud nullával osztani: a `/`, a `//` és a `%` művelet is hibát ad, ha a jobb oldal értéke 0.',
      mitProbalj: 'Írasd ki az osztó értékét közvetlenül az osztás előtt (`print(oszto)`). Ha a felhasználótól vagy egy ciklusból származik, kezeld külön az esetet: `if oszto != 0:`.'
    };
  };

  /* ---------- 7. IndexError ---------- */
  SABLONOK.IndexError = function (ctx) {
    var low = String(ctx.message || '').toLowerCase();
    if (/string index out of range/.test(low)) {
      return {
        miTorten: sor(ctx) + ' egy szöveg olyan karakterére hivatkozol, amely nem létezik.',
        miert: 'Egy n karakter hosszú szöveg érvényes indexei 0-tól n−1-ig tartanak. Ha az index nagyobb vagy egyenlő, mint a hossz, a Python nem talál karaktert.',
        mitProbalj: 'Írasd ki a hosszt (`print(len(szoveg))`), és hasonlítsd össze az indexszel. Ha minden karaktert be akarsz járni, használj `for karakter in szoveg:` ciklust.'
      };
    }
    return {
      miTorten: sor(ctx) + ' a lista olyan indexére hivatkozol, amely nem létezik.',
      miert: 'Egy n elemű lista érvényes indexei 0-tól n−1-ig tartanak. Ha az index nagyobb vagy egyenlő, mint a lista hossza, a Python nem talál elemet.',
      mitProbalj: 'Írasd ki a lista hosszát (`print(len(lista))`), és hasonlítsd össze az indexszel. Ha minden elemet be akarsz járni, használj `for elem in lista:` ciklust indexelés helyett.'
    };
  };

  /* ---------- 8. KeyError ---------- */
  SABLONOK.KeyError = function (ctx) {
    var m = String(ctx.message || '').match(/^'?([^']+)'?$/);
    var kulcs = m ? m[1] : 'a keresett kulcs';
    return {
      miTorten: sor(ctx) + ' a(z) `' + kulcs + '` kulcsot kéred a szótártól, de ilyen kulcs nincs benne.',
      miert: 'A szótár (dict) kulcs alapján keres. Ha a kulcs nem szerepel benne, a `szotar[kulcs]` hibát ad.',
      mitProbalj: 'Írasd ki a szótár kulcsait: `print(list(szotar))`. Ha a kulcs hiányozhat, használd a `szotar.get(kulcs, 0)` alakot, ami nem ad hibát, hanem alapértéket ad vissza.'
    };
  };

  /* ---------- 9. Végtelen ciklus (időkorlát) ---------- */
  SABLONOK.IdokorlatError = function (ctx) {
    var allapot = valtozokSor(ctx);
    return {
      miTorten: 'A program nem fejeződött be az időkorláton belül (pár másodperc), ezért leállítottuk. Ez általában végtelen ciklus (infinite loop).' + (allapot ? ' ' + allapot : ''),
      miert: 'A `while` ciklus addig ismétel, amíg a feltétele igaz. Ha a feltételben szereplő változó nem változik az ismétlésen belül, vagy mindig ugyanabba az állapotba kerül vissza, a feltétel sosem lesz hamis.',
      mitProbalj: 'Írd ki a ciklus elején a feltételben szereplő változót (pl. `print(i)`), vagy a `for` ciklusnál ellenőrizd a `range()` határát. A `while` ciklusban frissítsd az értéket belül, pl. `i = i + 1` (behúzva!).'
    };
  };
  SABLONOK.TimeoutError = SABLONOK.IdokorlatError;
  SABLONOK.Timeout = SABLONOK.IdokorlatError;

  /* ---------- További gyakori hibák ---------- */
  SABLONOK.AttributeError = function (ctx) {
    var m = String(ctx.message || '').match(/'([^']+)' object has no attribute '([^']+)'/);
    var obj = m ? m[1] : 'az érték';
    var attr = m ? m[2] : 'a keresett metódus';
    return {
      miTorten: sor(ctx) + ' a(z) `' + attr + '` nevű metódust vagy tulajdonságot kéred egy `' + obj + '` típusú értéktől, de annak nincs ilyen.',
      miert: 'Minden típusnak megvannak a saját metódusai. Pl. a listának van `append`, a szótárnak `keys`, de egy számnak egyik sem.',
      mitProbalj: 'Ellenőrizd az elírás betűit, és a típust: `print(type(ertek))`. Ha listát akarsz módosítani, az `eredmeny.append(x)` alakot használd (zárójelekkel).'
    };
  };
  SABLONOK.EOFError = function (ctx) {
    return {
      miTorten: sor(ctx) + ' az `input()` több sort kért, mint amennyi a bemenetben rendelkezésre áll.',
      miert: 'A program minden `input()` hívásra egy új sort olvas be. Ha a bemenet elfogy, nem kap több értéket.',
      mitProbalj: 'A feladat mintabemenete alapján számold meg, hányszor kell `input()`-ot hívni, és annyi sort adj meg. Futtatásnál a Bemenet mezőbe írd be a sorokat.'
    };
  };
  SABLONOK.ModuleNotFoundError = function (ctx) {
    var m = String(ctx.message || '').match(/No module named '([^']+)'/);
    var mod = m ? m[1] : 'a modul';
    return {
      miTorten: sor(ctx) + ' a(z) `' + mod + '` modult próbálod importálni, de nincs telepítve a futtatókörnyezetben.',
      miert: 'A böngészős Python csak a beépített könyvtárakat és a néhány előre betöltött csomagot (pl. numpy) ismeri.',
      mitProbalj: 'Ellenőrizd az importált modul nevét, vagy oldd meg a feladatot a beépített eszközökkel (lista, szótár, ciklus).'
    };
  };
  SABLONOK.UnboundLocalError = function (ctx) {
    var m = String(ctx.message || '').match(/local variable '([^']+)'/);
    var nev = m ? m[1] : 'a változó';
    return {
      miTorten: sor(ctx) + ' a(z) `' + nev + '` helyi változót használod, mielőtt értéket adnál neki a függvényben.',
      miert: 'Ha egy függvényben értéket adsz a változónak, a Python azt helyi változóként kezeli. Az olvasás előtt létre kell hozni.',
      mitProbalj: 'Adj a változónak kezdőértéket a függvény elején (pl. `' + nev + ' = 0`), vagy ha a külső értéket módosítanád, gondold át, hogy tényleg azt szeretnéd-e.'
    };
  };
  SABLONOK.RecursionError = function () {
    return {
      miTorten: 'A program túl mélyen hívta önmagát: egy függvény újra meg újra meghívta saját magát.',
      miert: 'A rekurzió (recursion) csak akkor áll meg, ha van olyan eset, amikor a függvény nem hívja meg önmagát. Ha ez az eset hiányzik, a hívások sosem érnek véget.',
      mitProbalj: 'Keresd meg a függvényben azt az ágat, amelyik nem hívja meg önmagát (az alapesetet), és ellenőrizd, hogy a bemenet előbb-utóbb eljut-e oda.'
    };
  };
  SABLONOK.FileNotFoundError = function (ctx) {
    var m = String(ctx.message || '').match(/No such file or directory: '([^']+)'/);
    var fajl = m ? m[1] : 'a megadott fájl';
    return {
      miTorten: sor(ctx) + ' a(z) `' + fajl + '` fájlt próbálod megnyitni, de ilyen fájl nem létezik.',
      miert: 'A fájlt a megadott útvonalon keresi a program. Az elírás, a hiányzó mappa vagy a rossz útvonal is ezt a hibát adja.',
      mitProbalj: 'Ellenőrizd az útvonal pontos írását (pl. `adatok/jatekosok.txt`), és hogy a fájl tényleg létezik-e a megadott helyen.'
    };
  };
  SABLONOK.AssertionError = function () {
    return {
      miTorten: 'Egy `assert` feltétel nem teljesült, ezért a program megállt.',
      miert: 'Az `assert feltetel` azt fejezi ki, hogy a feltételnek igaznak kell lennie. Ha hamis, a Python AssertionError-t ad.',
      mitProbalj: 'Nézd meg az `assert` melletti üzenetet, és írasd ki a vizsgált értékeket közvetlenül előtte: `print(ertek)`.'
    };
  };
  SABLONOK.OverflowError = function () {
    return {
      miTorten: 'A számítás eredménye túl nagy szám lett a Python számára.',
      miert: 'A lebegőpontos (tizedes) számoknak véges a mérete, és egy nagyon nagy hatvány átlépi ezt a határt.',
      mitProbalj: 'Ellenőrizd a hatványozást vagy a szorzást: biztosan ekkora értékre van szükség? Csökkentsd a lépések vagy az értékek méretét.'
    };
  };

  var ALAPERTELMEZETT = {
    miTorten: 'A program hibával megállt.',
    miert: 'A Python egy olyan helyzetet talált, amit nem tudott feldolgozni. Az eredeti üzenet lent, lenyitva látható.',
    mitProbalj: 'Olvasd el az eredeti üzenetet, és nézd meg a megjelölt sort. Futtasd le a programot egy kisebb résszel, hogy lásd, hol kezdődik a hiba.'
  };

  function tiszta(tipus) {
    var t = String(tipus || '').split('.').pop();
    if (t === 'PyodideError' || t === 'PythonError') { t = 'SyntaxError'; }
    return t;
  }

  /* A mesterterv 9 kötelező hibatípusa. */
  var KOTELEZO = ['SyntaxError', 'IndentationError', 'NameError', 'TypeError', 'ValueError',
    'ZeroDivisionError', 'IndexError', 'KeyError', 'IdokorlatError'];

  function magyaraz(error, ctx) {
    error = error || {};
    ctx = ctx || {};
    var tipus = tiszta(error.type || error.tipus);
    var c = {
      message: String(error.message || error.uzenet || ''),
      line: Number(error.line || error.sor) || 0,
      text: String(error.text || ''),
      kod: String(ctx.kod || ''),
      valtozok: ctx.valtozok || error.valtozok || []
    };
    if (!c.text && c.line && c.kod) {
      var sorok = c.kod.replace(/\r\n?/g, '\n').split('\n');
      c.text = sorok[c.line - 1] || '';
    }
    var sablon = SABLONOK[tipus] || ALAPERTELMEZETT;
    var retegek;
    try { retegek = sablon(c); } catch (e) { retegek = ALAPERTELMEZETT; }
    return {
      tipus: tipus,
      cim: 'Hiba: ' + tipus,
      sor: c.line,
      sorSzoveg: c.text.trim(),
      retegek: {
        miTorten: retegek.miTorten,
        miert: retegek.miert,
        mitProbalj: retegek.mitProbalj
      },
      miTorten: retegek.miTorten,
      miert: retegek.miert,
      mitProbalj: retegek.mitProbalj,
      eredeti: {
        type: tipus,
        message: c.message,
        line: c.line,
        text: c.text
      }
    };
  }

  return {
    magyaraz: magyaraz,
    KOTELEZO: KOTELEZO,
    SABLONOK: SABLONOK,
    valtozokSor: valtozokSor
  };
}));

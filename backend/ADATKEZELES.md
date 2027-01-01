# Adatkezelési tájékoztató – vázlat (tanárnak átnézésre)

> **Fontos:** ez egy vázlat, nem jogi tanácsadás. Az iskola adatvédelmi felelősének
> és az iskola belső szabályzatának megfelelően kell véglegesíteni (pl. a fenntartó
> és az iskola nevével, elérhetőségével, a hatálybalépés dátumával).

## 1. Ki kezeli az adatokat?

A PitonPont tanulási felületét az iskola (a továbbiakban: Adatkezelő) használja
oktatási célra. Az Adatkezelő neve, címe és elérhetősége: ____________________.
Az adatkezelési kérdésekkel az iskola adatvédelmi felelőséhez lehet fordulni.

## 2. Milyen adatokat kezelünk, és miért?

Az adatminimalizálás elve szerint kiskorúakról csak a működéshez szükséges adatot
tároljuk:

| Adat | Cél | Kötelező? |
| --- | --- | --- |
| Név (megjelenített név) | a tanár beazonosítsa a diákot a saját osztályában; vízjel a számonkérésen | igen, a tanár által felvett fiókhoz |
| Osztály, tanév | osztályszintű összesítés, számonkérés kiosztása | igen |
| Felhasználónév | belépés | igen (a rendszer generálja) |
| Jelszó | belépés | igen; csak Argon2id hash formájában tároljuk, nyílt szövegben soha |
| Tanulási eredmények: megoldott feladatok, XP, utolsó pozíció, témánkénti eredmények, számonkérés-eredmények és időbélyegek | tanulási folyamat követése, tanári visszajelzés | igen |
| Számonkérési események: fókuszvesztés/fülváltás időpontja, eszköz-azonosító, IP-cím | a számonkérés integritásának védelme | igen |
| Bejelentkezési napló: időpont, IP-cím, böngésző azonosítója | biztonsági naplózás | igen |
| E-mail cím | nem használjuk, megadása nem kötelező és a felület nem is kéri | nem |

A böngésző `localStorage`-ában (a diák saját eszközén) tárolt haladás nem kerül
automatikusan a szerverre: csak akkor, ha a diák bejelentkezik és mentést indít
(illetve a tanulás közben automatikus mentés történik). Fiók nélkül minden adat a
diák saját böngészőjében marad.

## 3. Jogalap és időtartam

- A tanulási célú adatkezelés jogalapja az iskola köznevelési feladatának ellátása
  (közfeladat) / a tanuló (szülő) hozzájárulása az iskola szabályzata szerint:
  ____________________.
- Az adatokat a tanév végéig, illetve az iskola iratkezelési szabályzata szerinti
  ideig tároljuk; az osztályt tanév végén a tanár **archiválja** (nem törli), a
  tanuló fiókja letiltható.
- A tanár a saját osztályai adatait látja; az admin a rendszer naplóit és felhasználóit
  kezeli. A diák csak a saját eredményét látja, számonkérésen a tanár közzététele után.

## 4. Adatbiztonság

- HTTPS kötelező; a session cookie `Secure`, `HttpOnly`, `SameSite=Lax`.
- Jelszó: Argon2id hash; első belépéskor kötelező az ideiglenes jelszó cseréje.
- Minden módosító kérés CSRF-védelemmel; bejelentkezési korlát (rate limit) és napló.
- A titkok (`.env`) a webgyökéren kívül vannak, nem kerülnek a nyilvános kód közé.
- A tanár által generált ideiglenes jelszó csak az első belépésig érvényes.
- Kamera- és képernyőrögzítés nincs beépítve.

## 5. A diák jogai és a tanár teendői

- A diák (szülő) kérheti az adatai megtekintését, javítását, törlését vagy a
  hozzájárulás visszavonását az adatvédelmi felelősnél.
- A tanár a felületről tudja: a diák nevét/felhasználónevét az osztálylistában látja,
  a jelszavát visszaállítja, a fiókját letiltja, az osztályt archiválja.
- A fiók törlése / a személyes adatok végleges eltávolítása az admin feladata
  (MySQL-ből, a napló kivételével, a jogszabályi megőrzési idő figyelembevételével).

## 6. Külső szolgáltatások

- A tanulás és a számonkérés alapfunkciói nem használnak mesterséges intelligenciát
  és külső hirdetési/tracking szolgáltatást.
- A Python a diák böngészőjében fut (Pyodide, helyi fájlokból – nem külső CDN-ről).
- Az opcionális szerveroldali tutor csak akkor működik, ha az üzemeltető beállít egy
  LLM-végpontot; ekkor csak a feladat, a kód és a hibaüzenet megy el a szolgáltatóhoz,
  személyes adat nem.
- Tárhely: Rackhost (Magyarország/EU) – az adatbázis és az API itt fut.

## 7. Kapcsolat

Adatvédelmi tisztviselő / felelős: ____________________
Elérhetőség: ____________________
A tájékoztató hatályos: ____________________

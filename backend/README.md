# PitonPont backend – telepítés, üzemeltetés, kézi ellenőrzőlista

Ez a mappa a `https://api.pithon.hu` JSON API-t tartalmazza. PHP 8.2+, MySQL/MariaDB
(PDO), Apache `.htaccess`. Nincs Node, nincs daemon, nincs SSH-hozzáférés szükséges:
FTP-vel feltölthető a Rackhost megosztott tárhelyére.

## Mappa felépítése

```
backend/
  public_html/          <- EZ legyen az aldomain DOCUMENT ROOT-ja
    .htaccess           <- URL-átírás, HTTPS kényszerítés
    index.php           <- belépési pont (minden kérés ide fut)
  app/                  <- PHP kód (webgyökéren KÍVÜL)
  db/schema.sql         <- MySQL/MariaDB séma
  tests/                <- tesztek (SQLite, helyi fejlesztéshez)
  tools/cli.php         <- parancssori segéd (felhasználó létrehozás)
  .env.example          <- környezeti változók mintája
```

## 1. Rackhost lépések (ellenőrzőlista)

Minden lépésnél ott van, mit kell látnod, ha sikerült.

1. **Aldomain létrehozása**
   - Rackhost ügyfélkapacitás → tárhely → *Domains / Aldomainek* → új aldomain: `api`.
   - Document root: a `public_html` mappa (pl. `/domains/pithon.hu/public_html/api` vagy
     az aldomain saját `public_html`-je). **Jegyezd fel az útvonalat.** A `public_html`
     MELLETT (egy szinttel feljebb) lesz a `.env`, `app/`, `db/`, `tools/`.
   - Siker jele: az aldomain megjelenik a listában, a dokumentumgyökér beállítva.

2. **SSL (Let's Encrypt)**
   - ugyanott: *SSL tanúsítvány* → Let's Encrypt kérés az `api.pithon.hu` névre.
   - A Rackhost panel *HTTPS előfeltételei* csak akkor lesznek zöldek, ha a `pithon.hu`
     DNS zónában (a szülő zónában) van `A` rekord az `api.pithon.hu` és a
     `www.api.pithon.hu` névre a tárhely IP-címére, ÉS a `pithon.hu` zónában nincs
     `NS` delegáció az `api` névre (ha van `api.pithon.hu` alzóna, annak a szülő zónabeli
     `NS` rekordjait törölni kell, különben a panel nem engedi felvenni az `A` rekordot).
     A tanúsítvány a *Mentés* után kb. 1 percen belül kiáll (Let's Encrypt, `api.pithon.hu`
     + `www.api.pithon.hu` SAN-nal).
   - Siker jele: a tanúsítvány állapota „aktív”, és a böngészőben a
     `https://api.pithon.hu/api/health` lakatot mutat. (A `/health` útvonalat a Rackhost
     proxy elkapja, ezért az API health végpontja `/api/health`.)

3. **MySQL adatbázis és felhasználó**
   - *Adatbázisok* → új adatbázis (pl. `pitonpont`) és új felhasználó erős jelszóval,
     a felhasználóhoz rendeld hozzá az adatbázist (teljes jog).
   - Siker jele: az adatbázis és a felhasználó megjelenik a listában.

4. **Séma importálása**
   - phpMyAdmin → válaszd az adatbázist → *Import* → `db/schema.sql` feltöltése → *Go*.
   - Siker jele: a bal oldali fában ott van a 10 tábla: `classes`, `users`,
     `login_attempts`, `audit_log`, `progress`, `practice_attempts`, `exams`,
     `exam_sessions`, `exam_questions`, `exam_events`.
   - **Migráció előtt mindig készíts biztonsági mentést:** phpMyAdmin → *Export* →
     SQL letöltése. A frontend `localStorage`-os haladását ez nem érinti, nem vész el.

5. **PHP-verzió**
   - *PHP beállítások* → PHP 8.2 vagy újabb (ajánlott 8.3/8.4), kiterjesztések: `pdo_mysql`,
     `mbstring`, `json` (alapból elérhetők). `password_algos()` tartalmazza az `argon2id`-t
     – ha nem, a PHP-verzió túl régi vagy nem támogatja; szólj a tárhely ügyfélszolgálatának.
   - Siker jele: egy `phpinfo`-ban (ideiglenes fájl, utána töröld) a PHP verzió 8.2+.
   - **Python-futtatás ellenőrzése (opcionális, 1 perc):** töltsd fel ideiglenesen a
     `tools/python-probe.php`-t a doc rootba (a `_backend/` mellé, nem a `_backend`
     alá), nyisd meg `https://api.pithon.hu/python-probe.php?token=<SETUP_TOKEN>`
     oldalt, majd **azonnal töröld a fájlt**. A válasz megmutatja, hogy a webes PHP-ból
     van-e `exec`/`shell_exec`/`proc_open`, és van-e `python3`. Ha a `python3_run`
     eredménye `2`, akkor a tárhelyen a Python futtatható PHP-ból – szólj, és a
     számonkérés értékelése átállítható Python-kód futtatására.
   - **Mért eredmény (Rackhost, 2027-01-02, PHP 8.5.14):** `exec_enabled: false`,
     a `disable_functions` tiltja az `exec`, `shell_exec`, `proc_open`, `popen`,
     `passthru`, `system` és `pcntl_*` függvényeket. A webes PHP-ból nem indítható
     folyamat, ezért a `python3` sem futtatható.

6. **Fájlok feltöltése FTP-vel (pl. FileZilla)**
   - A `public_html/` tartalmát töltsd az aldomain dokumentumgyökerébe.
   - Az `app/`, `db/`, `tools/` mappákat a dokumentumgyökér MELLETTI szintre (a
     document root szülőjébe) töltsd.
   - A `.env.example` alapján készíts `.env` fájlt a dokumentumgyökér szülőjébe
     (tehát nem a `public_html`-be!), és töltsd ki:
     `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `SETUP_TOKEN` (hosszú véletlen szöveg),
     `ALLOWED_ORIGINS=https://pithon.hu,https://www.pithon.hu`, `REQUIRE_HTTPS=1`, `COOKIE_SECURE=1`.
   - Ha az FTP csak a dokumentumgyökérbe enged írni (Rackhost tárhely), akkor a
     `_backend/` mappába kerül a `.env`, az `app/`, `db/`, `tools/` (a `public_html/`
     `index.php` a `_backend/` útvonalat használja), és a `_backend/.htaccess` + a doc root
     `.htaccess` tiltja a HTTP-elérést (403). Lásd: `.freebuff/build_backend_deploy.mjs`.
   - Siker jele: `https://api.pithon.hu/api/health` → `{"ok":true,...}`; `https://api.pithon.hu/.env`
     és `https://api.pithon.hu/_backend/` → 403/404 (soha nem szabad letölteni!); `https://api.pithon.hu/student/progress`
     bejelentkezés nélkül → `{"code":"not_logged_in",...}`.

7. **Első admin fiók**
   - Böngészőből vagy `curl`-lal egyszer:
     `POST https://api.pithon.hu/setup`
     `{"token":"<SETUP_TOKEN>","username":"admin","password":"<erős jelszó>","name":"Admin"}`
   - Siker jele: `201 {"ok":true,...}`; másodszor ugyanez `409 already_setup`.
   - Utána töröld a `SETUP_TOKEN`-t a `.env`-ből, vagy cseréld ki.
   - További tanárok: az admin belépve a Tanár oldalon (Szerveres tanári fiók panel)
     nem hoz létre tanárt – ehhez `POST /admin/users` kell admin joggal, vagy
     `php tools/cli.php user-add tanar1 teacher "Kovács Tanár"` a tárhelyen.

## 2. Frontier beállítás

A frontend alapból a `https://api.pithon.hu` címet hívja. Helyi PHP szerverhez vagy
más címhez a HTML-ben a `api-kliens.js` előtt állítsd be:

```html
<script>window.PITON_API_BASE = 'http://127.0.0.1:8790';</script>
```

Az API a `ALLOWED_ORIGINS` listán szereplő eredeteket engedi (CORS + credentials).
A cookie `Secure`, `HttpOnly`, `SameSite=Lax`; a `pithon.hu` és az `api.pithon.hu`
azonos oldal (same-site), ezért a Lax cookie elmegy a `fetch(..., {credentials:'include'})`
kérésben. Minden módosító kérés `X-CSRF-Token` fejlécet kér (a kliens a `/auth/csrf`
végpontról szerzi be).

## 3. API áttekintés

| Végpont | Ki | Mit csinál |
| --- | --- | --- |
| `GET /health` | mindenki | állapot |
| `POST /setup` | SETUP_TOKEN | első admin létrehozása (utána lezár) |
| `GET /auth/csrf`, `GET /auth/me` | mindenki | CSRF token, bejelentkezett felhasználó |
| `POST /auth/login`, `POST /auth/logout` | – | belépés / kilépés (rate limit + napló) |
| `POST /auth/password` | bejelentkezve | jelszócsere (első belépéskor kötelező) |
| `POST /admin/users`, `GET /admin/audit`, `GET /admin/logins` | admin | tanár/admin fiók, naplók |
| `GET/POST /teacher/classes`, `POST /teacher/classes/{id}/archive` | tanár | osztályok létrehozása, archiválás |
| `GET/POST /teacher/classes/{id}/students` | tanár | diáklista, tömeges felvétel névsorból/CSV-ből |
| `GET /teacher/classes/{id}/overview`, `.../export.csv` | tanár | haladás, lemaradás, témák, CSV |
| `POST /teacher/students/{id}/reset-password`, `/active`, `/move` | tanár | jelszó-visszaállítás, letiltás, áthelyezés |
| `GET/POST /teacher/exams`, `GET /teacher/exams/{id}`, `.../publish`, `/close`, `/open`, `.../export.csv` | tanár | számonkérés, riport, közzététel, CSV |
| `GET/PUT /student/progress` | diák | haladás mentése/lekérése |
| `GET /student/practice/next`, `POST /student/practice/attempt` | diák | adaptív gyakorlás javaslat és napló |
| `GET /student/exams` | diák | saját osztály nyitott számonkérései |
| `POST /student/exams/{id}/start` | diák | indítás/folytatás (eszközkötés, Edge-blokk) |
| `GET /student/exams/sessions/{sid}` | diák | aktuális kérdés és idő (válasz nélkül) |
| `POST .../answer`, `.../heartbeat`, `.../event`, `.../finish` | diák | válasz, szívverés, fókusz-esemény, befejezés |
| `GET .../result` | diák | saját eredmény, csak tanári közzététel után |

## 4. Kézi ellenőrzőlista a tanárnak

1. **Tesztosztály létrehozása:** Tanár oldal → „Szerveres tanári fiók” → belépés →
   osztály neve (pl. `9.A teszt`) → „Osztály létrehozása”. Siker: megjelenik az osztály
   chipje, 0 diákkal.
2. **Ideiglenes jelszó kiosztása:** ugyanott a névsor beillesztése (pl. `Teszt Elek`)
   → „Diákok létrehozása”. Siker: táblázat névvel, felhasználónévvel (`tesztelek`),
   ideiglenes jelszóval; „CSV letöltése” és „Nyomtatható lista” működik.
3. **Első belépés és jelszócsere:** nyisd meg Chrome-ban a `tanul.html`-t → „Iskolai fiók”
   → belépés a generált adatokkal → kötelező jelszócsere űrlap jelenik meg. Amíg nem
   cserélsz, a más végpontok 403 `password_change_required`-et adnak (API-szinten).
   Csere után a tanulási oldal betölt, és a „Haladás mentése a fiókba” működik.
4. **Számonkérés indítása Chrome-ban:** Tanár oldal → osztály kiválasztása → „Számonkérés
   indítása” (pl. 3 kérdés, 5 perc) → diák belépés a `vizsga.html`-re → „Számonkérés
   indítása”. Siker: egy kérdés látszik, vissza gomb nincs, a vízjel a diák nevét és az
   időt mutatja, a visszaszámláló megy, a válasz után azonnal a következő kérdés jön.
5. **Edge-blokkolás ellenőrzése:** nyisd meg ugyanazt az oldalt Microsoft Edge-ben
   (`https://pithon.hu/vizsga.html`). Siker: teljes képernyős magyar blokkoló üzenet:
   „Ez a felület Microsoft Edge-ben nem használható. Nyisd meg Chrome-ban vagy Firefoxban.”
   A szerver is elutasítja: Edge User-Agenttel a `/student/exams/.../start` 403 `edge_blocked`.
6. **Fókusz-napló és eredmény:** a tanár „Riport” gombjánál látszik a fókuszvesztés
   száma és az események időbélyege; „Eredmény közzététele” után a diák a `vizsga.html`-en
   látja a saját pontszámát. Közzététel előtt az eredmény 403 `results_hidden`.
7. **Osztály-áttekintés és CSV:** a diák tanulása után a tanár áttekintésében látszik
   az XP, az utolsó pozíció, a témánkénti összesítés, a lemaradás jelzése; a CSV letöltés
   magyar Excelben nyílik (UTF-8 BOM).

## 5. Csalásvédelem – őszinte korlátok

**Mi ellen véd:**

- Az Edge-en keresztüli Copilot-os képernyőfotó segítség (felületen és API-n is, bár a
  User-Agent hamisítható – ez egy réteg, nem egyetlen védelem).
- A megosztott feladatsor: minden diák saját változatot kap (más számok, szavak,
  sorrend, A/B/C csoport), sablonból, AI nélkül.
- A válaszok kiszivárgása: a helyes válasz, a pontszám és a magyarázat soha nem megy
  ki a kliensre a számonkérés alatt; az értékelés a szerveren történik.
- Az időhúzás és a kérdésenkénti időtúllépés: szerveroldali időmérés; a lejárt kérdés
  0 pontot ér, a lejárt munkamenet lezárul.
- A fül elhagyása: fókuszvesztés/fülváltás időbélyeggel naplózva, a tanár beállítása
  szerint csak naplózás / figyelmeztetés / automatikus lezárás N után.
- A beillesztés másolás tiltása, jobb klikk tiltása a számonkérés alatt (gyakorlásban
  engedélyezett), vízjel a diák nevével és az idővel (a képernyőfotó azonosítható).
- Egy diák egyszerre egy eszközön: második eszközről indított belépés `second_device`
  eseményt naplóz és jelölést tesz a riportba; a második eszköz csak akkor veheti át,
  ha az első szívverése 90 másodpercnél elavult (`device_takeover`, szintén jelölve).
- Kapcsolat-szakadás: minden válasz azonnal mentődik, szívverés 15 másodpercenként;
  újracsatlakozáskor ugyanott folytatja, ahol abbahagyta.
- Bejelentkezés: rate limit (5 hiba / felhasználó+IP / 15 perc, 15 hiba / IP),
  napló (ki, mikor, honnan), CSRF minden módosító kérésen.

**Mi ellen NEM véd:**

- Telefon a pad alatt, második képernyő, másik gép, kézzel írt jegyzet: ezek ellen
  szoftveres védelem nincs (a tanár jelenléte és a tanórai szervezés a valódi védelem).
- Kamera-alapú megfigyelés és képernyő-rögzítés szándékosan NINCS beépítve.
- A User-Agent hamisításával az Edge-blokk megkerülhető; a számonkérés kimenetét
  ez nem érinti (a szerver akkor is a saját értékelését adja).
- A tanár a saját fiókjával bármikor letöltheti az osztály adatait (ez szándékos).
- Ha a diák más személy fiókjával lép be, azt a rendszer nem tudja kiszűrni.

## 6. Helyi fejlesztés és tesztek

```bash
cd backend
php -d extension=pdo_sqlite tests/run.php        # 33 integrációs + egységteszt, valódi HTTP-vel
php -S 127.0.0.1:8790 -t public_html public_html/index.php   # helyi API
```

A helyi API-hoz `.env` helyett környezeti változók is elég: `DB_DSN=sqlite:...`,
`REQUIRE_HTTPS=0`, `COOKIE_SECURE=0`, `SETUP_TOKEN=...`. A frontendet a
`window.PITON_API_BASE = 'http://127.0.0.1:8790'` értékkel lehet ráállítani
(a `127.0.0.1:8766` eredet az `ALLOWED_ORIGINS`-ben van).

## 7. Ismert és tudatos döntések

- A számonkérés feladatai sablonalapú kimenet-előrejelző / feleletválasztós /
  rövid szöveges válaszos feladatok. Ennek indoka: a Rackhost tárhelyen a
  `tools/python-probe.php` mérése szerint a webes PHP-ból az `exec`, `shell_exec`,
  `proc_open`, `popen`, `passthru` és `system` függvény is tiltott
  (`disable_functions`), ezért folyamat nem indítható, és a Python sem futtatható.
  Ezért a számonkérést a szerver PHP-ben generálja és értékeli. A szabad kódírásos,
  Pyodide-ban futó feladatok a gyakorlásban és a leckékben maradnak.
  Python-futtatásra csak más futtatási környezettel (SSH/CGI-s csomag vagy külön
  Python-szolgáltatás) lehetne átállítani; a kliensre továbbra sem kerül helyes
  válasz.
- A `allow_back` beállítás a szerveren engedélyezi korábbi válasz módosítását, de a
  számonkérés felülete mindig előre halad (nincs „Vissza” gomb), hogy egy kérdés
  egyszerre legyen a képernyőn.
- A tanár-oldali régi (böngészős, importos) funkciók megmaradtak; a szerveres panel
  fölöttük jelenik meg, és kijelentkezve is minden működik a helyi módban.
- Az e-mail cím nem kötelező, a rendszer nem kér születési dátumot, címet vagy képet.

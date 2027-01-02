# PitonPont backend, fiókrendszer és csalásvédelem – terv és állapot

Utolsó frissítés: 1. fázis kezdete (2027-01-01)

## Kiindulás (audit)

- Frontend: statikus HTML/JS a `pitonpont/` gyökerében (Vercel, `https://pithon.hu`).
  A haladás a böngésző `localStorage`-ában él (`pitonpont-tanulo-v1`, `tanulo.js`).
  A Python a böngészőben fut (Pyodide, `vendor/pyodide/`).
- Meglévő backend: csak `api/tutor.js` (Vercel serverless, opcionális LLM-tutor).
  `adatbazis-sema.sql` egy PostgreSQL-vázlat, nem futó rendszer.
- Tanári oldal (`tanar.js`) jelenleg csak importtal/mintaadatokkal működik, backend nélkül.
- Git: `main` ág, tiszta munkakönyvtár, origin `https://github.com/ReuDav/pitonpont.git`.
- Helyi környezet: PHP 8.4 (pdo_mysql, pdo_sqlite, argon2id), Node, Chrome headless.

## Architektúra

- Backend: `pitonpont/backend/` – PHP 8.2+, MySQL/MariaDB (PDO), `.htaccess` átírás,
  feltölthető FTP-vel a Rackhost `api.pithon.hu` aldomainre. Nincs Node, nincs daemon, nincs SSH.
- Felépítés a tárhelyen (a Rackhost FTP-je csak a document rootba enged írni, ezért ott
  `_backend/` mappában van minden, amit a `.htaccess` tilt):
  ```
  /web/api.pithon.hu/       <- DOCUMENT ROOT
    .htaccess               <- tiltja a _backend/ elérését
    index.php               <- belépési pont (a _backend/app/... fájlokat tölti be)
    _backend/               <- 403 (nem érhető el HTTP-n)
      .htaccess
      .env                  <- titkok (nem kerül repóba)
      app/                  <- PHP kód
      db/schema.sql         <- MySQL séma
      tools/cli.php         <- parancssori segéd (admin, tanár létrehozás)
  ```
- A titkokat a `backend/.env` (élesben: `_backend/.env`) tartalmazza, minta: `.env.example`.", "
- CORS: csak az `ALLOWED_ORIGINS` (alap: `https://pithon.hu`, `https://www.pithon.hu`,
  helyi fejlesztéshez `http://127.0.0.1:8766`, `http://localhost:8766`), `credentials: true`.
- Session cookie: `Secure`, `HttpOnly`, `SameSite=Lax`; CSRF token minden módosító kérésre
  (`X-CSRF-Token` fejléc).
- HTTPS kötelező (`REQUIRE_HTTPS=1`).
- API alapcím a frontenden: `window.PITON_API_BASE || 'https://api.pithon.hu'`.

## Fázisok

| # | Fázis | Állapot |
| --- | --- | --- |
| 1 | Architektúra: belépési pont, konfig, DB, CORS, `.htaccess`, séma, `.env.example` | kész |
| 2 | Fiókrendszer: tanár generálja, ideiglenes jelszó, kötelező csere, szerepkörök, jogosultságok, login-védelem, napló | kész |
| 3 | Haladás és eredmények mentése, tanári nézet, CSV-export | kész |
| 4 | Számonkérés: Edge-blokk, változatgenerálás, időkorlát, fókusz-napló, vízjel, munkamenet-kötés, szerveroldali értékelés | kész |
| 5 | Differenciáló gyakorlás: szintek, tévhit-címkék, célzott feladat, 3 szintű tipp-létra | kész |
| 6 | Tesztek, dokumentáció, zárójelentés | kész |

## Fontosabb döntések (ahol a prompt nem döntött)

- **Első admin/tanár fiók**: nincs nyilvános regisztráció. Az első admin a
  `POST /api/setup` végponttal hozható létre egyszer, a `.env`-ben beállított
  `SETUP_TOKEN` ismeretében; utána a végpont lezár (ha van már admin). További tanárok
  létrehozása: `php tools/cli.php user-add <felhasználó> <szerep> "<Név>"` (PHP CLI, SSH
  nélkül is futtatható Rackhost cron/feladatból, vagy az admin API-ból).
- **Számonkérés értékelése**: a szerveren PHP fut. A `tools/python-probe.php`
  a valódi Rackhost tárhelyen (PHP 8.5.14, Linux) lefutott: a PHP `disable_functions`
  listájában ott van az `exec`, `shell_exec`, `proc_open`, `popen`, `passthru`,
  `system` (és a `pcntl_*` függvények), ezért a webes PHP-ból nem indítható
  folyamat (`exec_enabled: false`), így a `python3` parancs megléte nem is
  ellenőrizhető és nem is futtatható. A Python futtatása a tárhelyen emiatt nem
  megoldható PHP-ból (SSH/CGI nélkül).
  Ezért a számonkérés feladatai sablonalapú, kimenet-előrejelző / feleletválasztós /
  rövid szöveges válaszos feladatok maradnak, amelyeket a szerver PHP-ben generál és
  értékel. A szabad kódírásos, Pyodide-ban futtatott feladatok gyakorlás módban
  maradnak. A helyes válasz és a magyarázat soha nem megy ki a kliensre számonkérés
  alatt. Az értékelés átállítása Python-kód futtatására csak más futtatási
  környezettel (pl. SSH/CGI-s csomag vagy külön Python-szolgáltatás) lehetséges.
- **Egy eszköz**: a kliens egy véletlen `device_id`-t tárol a `localStorage`-ban.
  Ha másik eszközről indul a számonkérés, amíg az első szívverése 90 másodpercnél
  frissebb, a belépést elutasítjuk és `second_device` eseményt naplózunk (a tanár
  riportjában jelölve). Ha a régi szívverés elavult, az új eszköz átveheti a
  munkamenetet (`device_takeover` esemény, jelölve).
- **Fókusz-szabály**: tanár állítja (`log` / `warn` / `close` + `focus_limit`).
  `close` esetén a LIMIT-edik fókuszvesztés után a munkamenet automatikusan lezárul
  (`auto_closed`), a addigi válaszok értékelődnek.
- **Számonkérés eredménye**: a diák csak a tanár „eredmények közzététele” kapcsolója
  után látja a saját eredményét.
- **Adaptív gyakorlás**: a feladatbank a frontenden (`gyakorlas-mag.js`), a javaslatot
  bejelentkezve a szerver is számolja (`attempts` tábla), kijelentkezve a kliens
  ugyanazzal a szabállyal (`ajanl()`).
- **Adatkezelési tájékoztató vázlat**: `backend/ADATKEZELES.md`.

## Tesztállapot (6. fázis)

- `backend/tests/run.php` (PHP + SQLite + valódi HTTP): **33/33 zöld** – fiókgenerálás,
  kötelező jelszócsere API-szinten, szerepkör-jogosultságok, login rate limit, CSRF,
  CORS, Edge-blokk, változatgenerálás egyedisége, fókusz-napló + automatikus lezárás,
  eszközkötés, időkorlát, szerveroldali értékelés, eredmény csak közzététel után,
  adaptív gyakorlás, napló.
- `checks/tesztek-integracio.js` (Node, a projekt gyökeréből): **22/22 zöld** –
  gyakorlás-szabályok, tévhit-célzás, Edge-blokk, HTML-bekötések, backend fájlok,
  sémák, dokumentáció.
- Meglévő tesztek változatlanul zöldek: `checks/tesztek.js` 28/28,
  `checks/tesztek-tanulas.js` 89/89.
- Böngészős E2E (Chrome headless, 375 px + 280 px, sötét mód, 24 px betűméret,
  helyi API-val): `.freebuff/eles_backend_ui.mjs` → **48/48 zöld**, 0 kilógó elem,
  0 alacsony kontraszt; folyamat: tanár belép → diák felvétele → számonkérés indítása →
  diák belép → indítás → válasz → fókuszvesztés figyelmeztetés → folytatás újratöltés
  után → befejezés (eredmény rejtve) → tanulási központ fiókmentés → Edge-blokk.
- Képernyőképek megnézve: gyakorlás 375, tanár szerverpanel 375, számonkérés 375
  világos és sötét, tanulási központ fiókpanellel, Edge-blokk 375.

## Hátralévő lépések

- Élesítés a tanárnál: `backend/README.md` Rackhost-ellenőrzőlistája (feltöltés,
  `.env`, séma import, `/setup`), majd a frontend élesítése (Vercel). A backend
  külön tárhelyen fut, ezért a két deploy független.
- A `TERV.md` a repóban frissítve; új session innen tudja folytatni.
- `tools/python-probe.php` a valódi tárhelyen lefutott (2027-01-02): `exec_enabled`
  = `false`, a PHP futtató függvényei tiltva, ezért a PHP-sablonos értékelés marad.
  A próba a doc rootból törölve, a szerver `_backend/.env` visszaállítva (üres
  `SETUP_TOKEN`).

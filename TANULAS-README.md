# PitonPont tanulási réteg – fejlesztői jegyzet

A tanulási oldalak statikusak (nincs build, nincs backend): a haladás a böngésző
`localStorage`-ában él (`pitonpont-tanulo-v1`). A Python a böngészőben fut
(Pyodide, `vendor/pyodide/`, helyi fájlokból – nem CDN-ről).

## Oldalak

| Oldal | Fájl | Mit tud |
| --- | --- | --- |
| Tanulási központ | `tanul.html` + `tanul.js` | Profil, következő lépés, 4 útvonal, tudástérkép, haladás, jelvények, portfólió, export/import |
| Leckék | `leckek.html` + `lecke.js` | 8 lecke × 10 lépés: kampó, intuíció, példa + hibás példa, Parsons, kiegészítős, kihívás, tutor, vizsga, projekt, ismétlés |
| Érettségi | `erettsegi.html` + `erettsegi.js` | Készültségmérő, típusfeladatok, próbaérettségi stopperrel és részpontozással |
| Szintfelmérő | `felmeres.html` + `felmeres.js` | 8 kérdés; a bizonyított fogalom leckéje átugorható |
| Napi gyakorlás | `ismetles.html` + `ismetles.js` | SRS kártyák, mikroleckék, célzott gyakorlás típushiba szerint |
| Debugger | `debugger.html` + `debugger-oldal.js` | Lépésenkénti futtatás, hívási lánc, állapotlink |
| Projektek | `projektek.html` + `projektek.js` | 4 mini-projekt, ellenőrzés, portfólió |
| Galéria | `galeria.html` + `galeria.js` | Minta megoldások, szavazat/jelentés, Q&A (helyi) |
| Tanár | `tanar.html` + `tanar.js` | Osztályok, tanulói export importja, liga, elakadás-követés, CSV |
| Tutor | `tutor.html` + `tutor-oldal.js` | Szabad tutor chat + AI-műveltség modul |
| Oklevél | `oklevel.html` + `oklevel-oldal.js` | Ingyenes teljesítési oklevél ellenőrző kóddal és linkkel |
| Árazás | `arazas.html` + `arazas.js` | Forintos csomagok, sötét minták nélkül |

## Magmodulok

- `hiba-magyar.js` – `PitonHiba.magyaraz(hiba, {kod, valtozok})`: háromrétegű magyarázat
  (mi történt / miért / mit próbálj) + eredeti traceback. 9 kötelező + 11 további típus.
- `ertekelo.js` – `PitonErtekelo`: látható/rejtett tesztek, részpontszám, első bukó teszt,
  tipp-létra ára (`TIPP_KOLTSEG = [0, 8, 20]`), `xp()`, `szint()`.
- `tanulo.js` – `PitonTanulo`: XP, streak 2 mentőnappal, 11 jelvény, készültség,
  SRS, napi 12 tutor-kör, oklevél-kód (FNV-1a), export/import. Nincs szív/energia.
- `tutor.js` – `PitonTutor`: `SYSTEM_PROMPT`, `kontextus()`, `ellenoriz()` guardrail,
  `helyi()` szabálymotor, `kerdez()` (helyi vagy távoli LLM, mindig tartalékkal).
- `tananyag.js` + `leckek-alapok.js` + `leckek-halado.js` – útvonalak, fogalmak, jelvények,
  árazás, projektek, felmérő, mikroleckék, AI-műveltség, 8 lecke.
- `tanulas.py` + `tanul-worker.js` + `futtato.js` – Pyodide futtató `sys.settrace`
  időkorláttal (`IdokorlatError` + ciklusváltozók állapota), tesztek (stdout és
  függvényhívás), kliensoldali kemény időkorlát worker-leállítással.
- `kod-szerkeszto.js` – saját könnyű szerkesztő (kiemelés, sorszámok, hiba-aláhúzás,
  kiegészítés a `PitonIntel`-ből, Tab = 4 szóköz, Ctrl+Enter = futtatás).
- `tanulas-ui.js` + `tanulas.css` – közös UI (tanuló-sáv, hibadoboz, tesztlista, toast).

## Szerveroldali tutor (opcionális)

Az `api/tutor.js` Vercel serverless függvény OpenAI-kompatibilis végpontot hív.
A kliens csak akkor használja, ha a `window.PITON_TUTOR_API` be van állítva
(pl. `window.PITON_TUTOR_API = '/api/tutor'`). Ha a válasz megvan, a kliens
újra átfuttatja rajta a guardrailt; ha az megbukik, a helyi motor válaszol.

Környezeti változók (Vercel → Settings → Environment Variables):

- `PITON_AI_KEY` – a szolgáltató API-kulcsa (soha ne kerüljön a kliensbe)
- `PITON_AI_URL` – OpenAI-kompatibilis `chat/completions` végpont
- `PITON_AI_MODEL` – modellnév (alap: `gpt-4o-mini`)

Kulcs nélkül a végpont 503-at ad, és minden a helyi motorral működik.

## Helyi indítás (Windows 11, PowerShell)

```powershell
cd C:\Users\reuco\.config\freebuff-desktop\local-projects\db7ad3a9-d8a5-4437-9e91-2d424ac049ef
python .freebuff\serve.py
# böngésző: http://127.0.0.1:8766/tanul.html
```

Tesztek (a projekt gyökeréből):

```powershell
node checks\tesztek.js
node checks\tesztek-tanulas.js
SE_OFFLINE=true python .freebuff\e2e_lecke.py      # a szerver fusson közben
SE_OFFLINE=true python .freebuff\e2e_oldalak.py
```

## Ismert korlátok

- A rejtett tesztek statikus oldalon kliensoldalon vannak: szándékosan nem titkosak,
  a felület viszont nem mutatja a várt értéküket bukásnál.
- A tanári funkciók (osztály, liga, feladatkiadás) backend nélkül, importtal/minta
  diákokkal működnek; a többfelhasználós szinkron a `adatbazis-sema.sql` mentén építhető.
- A fizetés nincs bekötve: az árazási oldal „Előjegyzés” gombjai csak jelzik a szándékot.
- A Docker sandbox csak dokumentált kontraktus; a futtatás a böngésző Pyodide-jában történik.

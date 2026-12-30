# PitonPont – design szabályok és döntések

Ez a fájl a rögzített arányokat, színeket és tiltásokat tartalmazza. Új elem
vagy szekció ezekhez igazodik; a stílus nem dől el újra fejlesztés közben.

## Arányok és rögzített értékek

| Dolog | Érték |
|---|---|
| Színarány | 60% háttér (`#F4F8FB`), 30% felület és szöveg (fehér, `#1B2733`, `#51606E`), 10% accent (`#3776AB`) |
| Accent | Python kék. Csak az elsődleges gombon, az aktív oldalsáv-elemen és a linkek hoverén. |
| Sárga (`#FFD43B`) | Csak a sötét CTA-sáv gombja, a kód-szintaxis és a figyelmeztető tipp-doboz. Dekorációra nincs. |
| Betű | Címek: rendszer-serif (`Iowan Old Style`, `Palatino Linotype`, Georgia). Szöveg: rendszer-sans. Mindkettő 2 család, külső betűtöltés nélkül. |
| Tipográfiai skála | törzs 17px / 1.6, h3 17–18px, h2 29–40px, h1 38–62px, kis felirat 12–13px |
| Betűköz | Nagy cím: −0.01em. Szöveg: 0. Csupa nagybetű: tilos. |
| Spacing | 8px ráncs: 8 / 16 / 24 / 32 / 48. Kivétel a 4px-es apró eltolás. |
| Sarkak | 16px kártya, 10px gomb és mező, 6px kód-chipek és mini sorok, 999px pill. Modal 20px. |
| Felület | Kártya: 1px szegély + `0 1px 2px rgb(0 0 0/.06)` árnyék. Ennél nagyobb árnyék csak lebegő elemre (mobil menü, összegző modal, toast). |
| Szegély | Alfa-szín: `rgb(20 44 64 / .12)`. Tömör hex helyett alpha, hogy minden háttérbe simuljon. |
| Gomb | Legalább 44px magas, 24px oldalsó térköz, 600-as súly, sentence case, ige. Csak a fő akció színes; a második akció szöveglink nyíllal. |
| Fókusz | 2px kék gyűrű, 2px eltolás. Sosem tűnik el. |
| Motion | 150–300 ms, `ease`, funkcióhoz kötött. Nyomásra azonnali 1px süllyedés. `prefers-reduced-motion` esetén kikapcsolva. |
| Kontraszt | Szöveg ≥ 4,5:1, szegély ≥ 3:1. Muted szöveg: `#51606E` fehéren 6,4:1, `#F4F8FB`-n 6,0:1. |

## Tiltáslista

- Nincs háttér-gradiens és fényfolt (blob) a hero mögött. A hero háttér lapos `#F4F8FB`.
- Nincs gradiens gombon, csíkon vagy kártyán. A kivétel a hányados-gyűrű (konik) és a szöveges kiemelés, mert az adatot jelenít meg.
- Nincs pasztell ikoncsempe és négy egyforma kártya. A „Miért Python?” négy ok egyszerű lista 1px elválasztókkal, egy bal éllel.
- Nincs emelkedő hover (`translateY`) és nagy puha árnyék kártyán. A hover a felület értékét és a szegély színét változtatja.
- Nincs felirat a cím fölött (kicker, eyebrow) és nincs csupa nagybetűs alcím.
- Nincs forgatott lebegő chip a hero-ban. A termék (a kód és a kimenet) a vizuál.
- Nincs szuperlatívusz és ellenőrizhetetlen social proof.
- Nincs színkódos szint-jelvény. A szint és a téma semleges szegélyes címke; a szintet a szöveg mondja meg.

## Oldalankénti döntések

- **Főoldal hero:** balra H1, lede, egy kék gomb és egy szöveglink; jobbra a valódi kódrészlet a kimenetével. Alatta a számok kis, semleges sávban (nem hívják el a figyelmet a címről).
- **Kihívás hero:** ugyanaz a szerkezet; a jobb oldali vizuál a négy szint listája.
- **Játék:** a feladatkártya a fókusz. Az ellenőrzés az egyetlen kék gomb a szerkesztő alatt.
- **Összegző réteg:** sötétített háttér, fehér kártya, nagy szám; a folytatás a kék gomb, a többi szöveges vagy semleges gomb.

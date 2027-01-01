<?php
/* PitonPont backend – számonkérés feladatsablonok.
   Minden sablon paraméterezett: más számok, szavak, sorrend. A választ és a
   magyarázatot a szerver számolja; a kliens csak a kérdést és az opciókat kapja. */
declare(strict_types=1);

namespace Piton;

function rng(int $seed): \Closure
{
    $state = $seed & 0x7fffffff;
    if ($state === 0) {
        $state = 1;
    }
    return static function (int $min, int $max) use (&$state): int {
        $state = ($state * 1103515245 + 12345) & 0x7fffffff;
        $frac = $state / 2147483648.0;
        return $min + (int) \floor($frac * ($max - $min + 1));
    };
}

function rng_shuffle(array $items, \Closure $rnd): array
{
    $out = \array_values($items);
    for ($i = \count($out) - 1; $i > 0; $i--) {
        $j = $rnd(0, $i);
        $tmp = $out[$i];
        $out[$i] = $out[$j];
        $out[$j] = $tmp;
    }
    return $out;
}

function unique_options(string $correct, array $wrongs, int $need = 4): array
{
    $out = [$correct];
    foreach ($wrongs as $w) {
        if (\count($out) >= $need) {
            break;
        }
        if (!\in_array($w, $out, true)) {
            $out[] = $w;
        }
    }
    return $out;
}

function choice_question(string $prompt, string $code, string $correct, array $wrongs, \Closure $rnd, string $misconception, float $points = 2.0): array
{
    $opts = unique_options($correct, $wrongs, 4);
    $shuffled = rng_shuffle($opts, $rnd);
    return [
        'prompt' => $prompt,
        'code' => $code,
        'options' => $shuffled,
        'answer' => (string) \array_search($correct, $shuffled, true),
        'answer_type' => 'choice',
        'points' => $points,
        'misconception' => $misconception,
    ];
}

/* Elérhető sablonok. Minden generátor: int seed -> kérdés tömb. */
function exam_templates(): array
{
    return [
        'ciklus-osszeg' => [
            'nev' => 'Ciklus: összegzés',
            'tema' => 'Ciklus',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $a = $rnd(1, 9);
                $b = $rnd($a + 3, $a + 9);
                $sum = 0;
                for ($i = $a; $i < $b; $i++) {
                    $sum += $i;
                }
                $code = "total = 0\nfor i in range($a, $b):\n    total += i\nprint(total)";
                return choice_question(
                    'Mit ír ki az alábbi program?',
                    $code, (string) $sum,
                    [(string) ($sum + $b), (string) ($sum - $a), (string) (($b - $a) * $a), (string) ($sum + 1)],
                    $rnd, 'tartomany-hatar'
                );
            },
        ],
        'ciklus-szamlalo' => [
            'nev' => 'Ciklus: megszámlálás',
            'tema' => 'Ciklus',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $m = $rnd(3, 7);
                $n = $rnd(15, 40);
                $correct = \intdiv($n, $m);
                $code = "db = 0\nfor i in range(1, $n + 1):\n    if i % $m == 0:\n        db += 1\nprint(db)";
                return choice_question(
                    'Mit ír ki az alábbi program?',
                    $code, (string) $correct,
                    [(string) ($correct + 1), (string) ($n - $m), (string) \intdiv($n - 1, $m), (string) ($correct * 2)],
                    $rnd, 'ciklus-megszamlalas'
                );
            },
        ],
        'feltetel' => [
            'nev' => 'Feltétel: beágyazás',
            'tema' => 'Feltétel',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $x = $rnd(10, 60);
                $k = $rnd(20, 50);
                if ($x % 2 === 0) {
                    $correct = $x > $k ? 'nagy páros' : 'kis páros';
                } else {
                    $correct = 'páratlan';
                }
                $code = "x = $x\nif x % 2 == 0:\n    if x > $k:\n        print(\"nagy páros\")\n    else:\n        print(\"kis páros\")\nelse:\n    print(\"páratlan\")";
                return choice_question(
                    'Mit ír ki az alábbi program?',
                    $code, $correct,
                    ['nagy páros', 'kis páros', 'páratlan', 'nagy páratlan'],
                    $rnd, 'feltetel-ágsorrend', 2.0
                );
            },
        ],
        'lista-szures' => [
            'nev' => 'Lista: szűrés és összegzés',
            'tema' => 'Lista',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $list = [];
                for ($i = 0; $i < 6; $i++) {
                    $list[] = $rnd(2, 30);
                }
                $k = $rnd(8, 20);
                $op = $rnd(0, 1) === 0 ? '>=' : '>';
                $sumOk = 0;
                $sumAll = 0;
                $szamlalo = 0;
                foreach ($list as $v) {
                    $sumAll += $v;
                    $ok = $op === '>=' ? $v >= $k : $v > $k;
                    if ($ok) {
                        $sumOk += $v;
                        $szamlalo++;
                    }
                }
                $filt = $op === '>=' ? ">=" : ">";
                $code = 'szamok = [' . \implode(', ', $list) . "]\nvalogatott = [x for x in szamok if x $filt $k]\nprint(sum(valogatott))";
                return choice_question(
                    'Mit ír ki az alábbi program?',
                    $code, (string) $sumOk,
                    [(string) $sumAll, (string) $szamlalo, (string) ($sumAll - $sumOk), (string) ($sumOk + $k)],
                    $rnd, 'lista-szures-hatar'
                );
            },
        ],
        'sztring' => [
            'nev' => 'Sztring: megfordítás és nagybetű',
            'tema' => 'Sztring',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $szavak = ['alma', 'korte', 'pipacs', 'banan', 'dinnye', 'sargadinnye', 'meggy', 'barack'];
                $word = $szavak[$rnd(0, \count($szavak) - 1)];
                $correct = \strtoupper(\strrev($word));
                $code = "s = \"$word\"\nprint(s[::-1].upper())";
                return [
                    'prompt' => 'Írd be, mit ír ki az alábbi program! (A kimenetet pontosan add meg.)',
                    'code' => $code,
                    'options' => [],
                    'answer' => $correct,
                    'answer_type' => 'text',
                    'points' => 2.0,
                    'misconception' => 'sztring-szelet',
                ];
            },
        ],
        'lista-max' => [
            'nev' => 'Lista: maximum és indexe',
            'tema' => 'Lista',
            'generate' => static function (int $seed): array {
                $rnd = rng($seed);
                $pool = \range(3, 40);
                $list = [];
                while (\count($list) < 6) {
                    $v = $rnd(3, 40);
                    if (!\in_array($v, $list, true)) {
                        $list[] = $v;
                    }
                }
                $max = \max($list);
                $idx = (int) \array_search($max, $list, true);
                $code = 'szamok = [' . \implode(', ', $list) . "]\nprint(max(szamok), szamok.index(max(szamok)))";
                return choice_question(
                    'Mit ír ki az alábbi program?',
                    $code, "$max $idx",
                    ["$idx $max", (string) $max, (string) ($max + $idx), (string) ($idx + 1)],
                    $rnd, 'lista-max-index'
                );
            },
        ],
    ];
}

function template_list_public(): array
{
    $out = [];
    foreach (exam_templates() as $id => $t) {
        $out[] = ['id' => $id, 'nev' => $t['nev'], 'tema' => $t['tema']];
    }
    return $out;
}

function normalize_text_answer(string $s): string
{
    $s = \mb_strtolower(\trim($s), 'UTF-8');
    $s = \preg_replace('/\s+/u', ' ', $s) ?? $s;
    return $s;
}

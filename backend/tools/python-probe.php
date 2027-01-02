<?php
/**
 * Python-futtatás ellenőrzése a tárhelyen.
 *
 * Feltöltés: public_html/python-probe.php (ideiglenesen!), majd nyisd meg:
 *   https://api.pithon.hu/python-probe.php?token=<SETUP_TOKEN>
 * A token a .env-ből (document root szülője) olvasódik. Utána TÖRÖLD a fájlt!
 *
 * Azt méri, hogy a webes PHP-ból indítható-e Python:
 *   - mely függvények vannak letiltva (disable_functions),
 *   - elérhető-e exec / shell_exec / proc_open,
 *   - van-e python3 / python parancs, és lefut-e egy egyszerű kód.
 */
declare(strict_types=1);

function probe_env(): array {
    $out = [];
    $candidates = [
        dirname(__DIR__) . '/_backend/.env',
        __DIR__ . '/../.env',
        __DIR__ . '/_backend/.env',
        __DIR__ . '/backend/.env',
        dirname(__DIR__) . '/.env',
        __DIR__ . '/.env',
    ];
    foreach ($candidates as $f) {
        if (is_readable($f)) {
            foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) { continue; }
                [$k, $v] = explode('=', $line, 2);
                $out[trim($k)] = trim($v, " \t\"'");
            }
            break;
        }
    }
    return $out;
}

$env = probe_env();
$expected = $env['SETUP_TOKEN'] ?? '';
$given = $_GET['token'] ?? '';
if ($expected === '' || !hash_equals($expected, (string)$given)) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'token'], JSON_UNESCAPED_UNICODE);
    exit;
}

$disabled = array_filter(array_map('trim', explode(',', (string)ini_get('disable_functions'))));
$funcs = [];
foreach (['exec', 'shell_exec', 'proc_open', 'popen', 'passthru', 'system'] as $fn) {
    $funcs[$fn] = function_exists($fn);
}

function run_cmd(string $cmd): array {
    if (function_exists('proc_open')) {
        $spec = [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
        $p = @proc_open($cmd, $spec, $pipes);
        if (is_resource($p)) {
            fclose($pipes[0]);
            $out = stream_get_contents($pipes[1]);
            $err = stream_get_contents($pipes[2]);
            fclose($pipes[1]);
            fclose($pipes[2]);
            $code = proc_close($p);
            return ['ok' => $code === 0, 'code' => $code, 'out' => trim((string)$out), 'err' => trim((string)$err)];
        }
    }
    if (function_exists('exec')) {
        $out = [];
        $code = 1;
        @exec($cmd . ' 2>&1', $out, $code);
        return ['ok' => $code === 0, 'code' => $code, 'out' => trim(implode("\n", $out)), 'err' => ''];
    }
    if (function_exists('shell_exec')) {
        $out = (string)@shell_exec($cmd . ' 2>&1');
        return ['ok' => trim($out) !== '', 'code' => null, 'out' => trim($out), 'err' => ''];
    }
    return ['ok' => false, 'code' => null, 'out' => '', 'err' => 'nincs engedélyezett futtató függvény'];
}

$exec_enabled = $funcs['proc_open'] || $funcs['exec'] || $funcs['shell_exec'];
$result = [
    'ok' => true,
    'php' => PHP_VERSION,
    'os' => PHP_OS_FAMILY,
    'disable_functions' => array_values($disabled),
    'functions' => $funcs,
    'exec_enabled' => $exec_enabled,
    'python' => [
        'python3_version' => null,
        'python_version' => null,
        'python3_run' => null,
    ],
];

if ($exec_enabled) {
    $r = run_cmd('python3 --version');
    $result['python']['python3_version'] = $r['ok'] ? $r['out'] : null;
    $r2 = run_cmd('python --version');
    $result['python']['python_version'] = $r2['ok'] ? $r2['out'] : null;
    $r3 = run_cmd('python3 -c "print(1+1)"');
    $result['python']['python3_run'] = $r3;
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

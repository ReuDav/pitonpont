<?php
/* PitonPont backend – integrációs és egységtesztek.
   Futtatás a backend/ mappából:
     php -d extension=pdo_sqlite tests/run.php

   A teszt elindítja a PHP beépített szerverét egy ideiglenes SQLite adatbázissal,
   és valódi HTTP-kérésekkel ellenőrzi az API-t (cookie, CSRF, szerepkörök, Edge,
   számonkérés, időkorlát, fókusz-napló, értékelés). Minden teszt után törli a temp fájlokat. */
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '1');

$backend = dirname(__DIR__);
$tmpDb = sys_get_temp_dir() . '/pitonpont-test-' . getmypid() . '.sqlite';
@unlink($tmpDb);

// SQLite séma betöltése külön PHP folyamattal nem kell: ugyanebben a folyamatban.
$pdo = new PDO('sqlite:' . $tmpDb, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec(file_get_contents(__DIR__ . '/schema.sqlite.sql'));

// ---------- Egységtesztek (közvetlenül a kódból) ----------
require_once $backend . '/app/bootstrap.php';
require_once $backend . '/app/auth.php';
require_once $backend . '/app/users.php';
require_once $backend . '/app/templates.php';
require_once $backend . '/app/practice.php';
require_once $backend . '/app/exams.php';

$passed = 0;
$failed = [];
$group = '';
function csoport(string $n): void { global $group; $group = $n; echo "\n" . $n . "\n"; }
function teszt(string $nev, callable $fn): void
{
    global $passed, $failed, $group;
    try {
        $fn();
        $passed++;
        echo "  ✓ " . $nev . "\n";
    } catch (Throwable $e) {
        $failed[] = $group . ' / ' . $nev . ': ' . $e->getMessage();
        echo "  ✗ " . $nev . ' – ' . $e->getMessage() . "\n";
    }
}
function all(bool $cond, string $msg = ''): void
{
    if (!$cond) {
        throw new RuntimeException($msg ?: 'az állítás hamis');
    }
}

csoport('Egység: sablonok és változatgenerálás');
teszt('minden sablon generál érvényes kérdést', function () {
    foreach (Piton\exam_templates() as $id => $t) {
        for ($s = 1; $s <= 30; $s++) {
            $q = $t['generate']($s * 7919);
            all($q['prompt'] !== '', "$id üres kérdés");
            if ($q['answer_type'] === 'choice') {
                all(count($q['options']) >= 3, "$id kevés opció");
                $idx = (int) $q['answer'];
                all($idx >= 0 && $idx < count($q['options']), "$id rossz válaszindex");
                all(count(array_unique($q['options'])) === count($q['options']), "$id ismétlődő opció");
            } else {
                all($q['answer'] !== '', "$id üres szöveges válasz");
            }
        }
    }
});
teszt('változatgenerálás: két diák más kérdéssort kap', function () {
    $cfg = Piton\exam_config_normalize(['question_count' => 4, 'templates' => array_keys(Piton\exam_templates())]);
    $qa = Piton\exam_generate_questions($cfg, 12345, 'A');
    $qb = Piton\exam_generate_questions($cfg, 12345, 'B');
    $pa = array_map(fn($q) => $q['prompt'] . $q['code'], $qa);
    $pb = array_map(fn($q) => $q['prompt'] . $q['code'], $qb);
    all($pa !== $pb, 'az A és B csoport kérdései azonosak');
    $all = [];
    foreach (range(1, 100) as $seed) {
        $qs = Piton\exam_generate_questions($cfg, $seed, 'A');
        foreach ($qs as $q) {
            $all[$q['template'] . '|' . $q['code']] = true;
        }
    }
    all(count($all) > 80, 'túl kevés egyedi változat: ' . count($all));
});
teszt('szöveges válasz normalizálása', function () {
    all(Piton\normalize_text_answer('  ALma ') === 'alma');
    all(Piton\normalize_text_answer("Nagy   Páros") === 'nagy páros');
});

csoport('Egység: fiókgenerálás és jelszószabályok');
teszt('felhasználónév ékezet nélkül, ütközésnél számmal', function () use ($pdo) {
    $pdo->exec('DELETE FROM users');
    $u1 = Piton\username_generate($pdo, 'Ádám Kovács');
    all($u1 === 'adamkovacs', 'rossz generált név: ' . $u1);
    $pdo->prepare('INSERT INTO users (username, display_name, role, password_hash, must_change_password, active, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)')
        ->execute([$u1, 'Ádám Kovács', 'student', 'x', Piton\now()]);
    $u2 = Piton\username_generate($pdo, 'Ádám Kovács');
    all($u2 === 'adamkovacs2', 'rossz ütközéskezelés: ' . $u2);
    all(Piton\username_generate($pdo, '!!!') === 'diak', 'üres névnél diak kell');
});
teszt('jelszószabály: 8 karakter, nem név, nem felhasználónév', function () {
    all(count(Piton\password_errors('rovid', 'adam', 'Ádám')) >= 1);
    all(count(Piton\password_errors('adamkovacs', 'adamkovacs', 'Ádám')) >= 1);
    all(count(Piton\password_errors('Ádám', 'adam', 'Ádám')) >= 1);
    all(Piton\password_errors('zoldkorte7', 'adam', 'Ádám') === []);
});
teszt('ideiglenes jelszó megfelel a szabálynak', function () {
    for ($i = 0; $i < 30; $i++) {
        $pw = Piton\temp_password_generate();
        all(strlen($pw) >= 8, 'rövid temp jelszó');
        all(Piton\password_errors($pw, 'diak', 'Diák') === [], 'gyenge temp jelszó: ' . $pw);
    }
});
teszt('névsor- és CSV-értelmezés', function () {
    $rows = Piton\parse_student_list("Név;Osztály\nKiss Anna;9.A\nNagy Béla\n\n\"Tóth, Csilla\",9.B\n");
    all(count($rows) === 3, 'rossz darabszám: ' . count($rows));
    all($rows[0]['name'] === 'Kiss Anna' && $rows[0]['class'] === '9.A');
    all($rows[1]['name'] === 'Nagy Béla' && $rows[1]['class'] === '');
});

csoport('Egység: adaptív gyakorlás');
teszt('szint lépegetés és célzott gyakorlás', function () {
    $r = Piton\practice_recommend([], 'ciklus');
    all($r['level'] === 1 && $r['direction'] === 'start');
    $r = Piton\practice_recommend([['topic' => 'ciklus', 'level' => 1, 'misconception' => 'hatar', 'correct' => false, 'hints_used' => 1]], 'ciklus');
    all($r['level'] === 1 && $r['target_misconception'] === 'hatar' && $r['direction'] === 'targeted');
    $r = Piton\practice_recommend([['topic' => 'ciklus', 'level' => 1, 'misconception' => '', 'correct' => true, 'hints_used' => 0]], 'ciklus');
    all($r['level'] === 2 && $r['direction'] === 'up');
    $r = Piton\practice_recommend([['topic' => 'ciklus', 'level' => 3, 'misconception' => '', 'correct' => true, 'hints_used' => 0]], 'ciklus');
    all($r['level'] === 3 && $r['direction'] === 'up');
    $r = Piton\practice_recommend([['topic' => 'ciklus', 'level' => 2, 'misconception' => 'x', 'correct' => false, 'hints_used' => 3]], 'ciklus');
    all($r['level'] === 1 && $r['direction'] === 'down');
    // más témakör nem befolyásolja
    $r = Piton\practice_recommend([['topic' => 'lista', 'level' => 3, 'misconception' => '', 'correct' => true, 'hints_used' => 0]], 'ciklus');
    all($r['level'] === 1);
});

// ---------- HTTP integrációs tesztek ----------
$port = 8791;
$base = "http://127.0.0.1:$port";
$descriptors = [0 => ['pipe', 'r'], 1 => ['file', $tmpDb . '.server.log', 'a'], 2 => ['file', $tmpDb . '.server.log', 'a']];
$env = array_merge(getenv(), [
    'DB_DSN' => 'sqlite:' . $tmpDb,
    'REQUIRE_HTTPS' => '0',
    'COOKIE_SECURE' => '0',
    'SETUP_TOKEN' => 'teszt-token-123',
    'EDGE_BLOCK_ALL' => '0',
    'ALLOWED_ORIGINS' => 'https://pithon.hu,http://127.0.0.1:8766',
]);
$cmd = [PHP_BINARY, '-d', 'extension=pdo_sqlite', '-S', "127.0.0.1:$port", '-t', $backend . '/public_html', $backend . '/public_html/index.php'];
$proc = proc_open($cmd, $descriptors, $pipes, $backend, $env);
if (!is_resource($proc)) {
    fwrite(STDERR, "Nem indítható a PHP szerver\n");
    exit(2);
}
register_shutdown_function(function () use ($proc, $tmpDb) {
    proc_terminate($proc);
    proc_close($proc);
    foreach (glob($tmpDb . '*') ?: [] as $f) {
        @unlink($f);
    }
});

final class Kliens
{
    public array $cookies = [];
    public string $csrf = '';
    public string $ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36';
    public function __construct(public string $base) {}

    public function req(string $method, string $path, ?array $body = null, array $opts = []): array
    {
        $headers = ['Accept: application/json'];
        $ua = $opts['ua'] ?? $this->ua;
        $headers[] = 'User-Agent: ' . $ua;
        if ($opts['origin'] ?? null) {
            $headers[] = 'Origin: ' . $opts['origin'];
        }
        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            $payload = json_encode($body, JSON_UNESCAPED_UNICODE);
        } else {
            $payload = null;
        }
        $useCsrf = $opts['csrf'] ?? (in_array($method, ['POST', 'PUT', 'PATCH'], true) && $path !== '/setup');
        if ($useCsrf && $this->csrf !== '') {
            $headers[] = 'X-CSRF-Token: ' . $this->csrf;
        }
        if ($this->cookies) {
            $pairs = [];
            foreach ($this->cookies as $k => $v) {
                $pairs[] = $k . '=' . $v;
            }
            $headers[] = 'Cookie: ' . implode('; ', $pairs);
        }
        $ctx = stream_context_create(['http' => [
            'method' => $method, 'header' => implode("\r\n", $headers), 'content' => $payload ?? '',
            'ignore_errors' => true, 'timeout' => 20, 'follow_location' => 0,
        ]]);
        $raw = @file_get_contents($this->base . $path, false, $ctx);
        $status = 0;
        $respHeaders = $http_response_header ?? [];
        foreach ($respHeaders as $h) {
            if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) {
                $status = (int) $m[1];
            }
            if (stripos($h, 'Set-Cookie:') === 0) {
                $val = trim(substr($h, 11));
                $pair = explode(';', $val)[0];
                [$ck, $cv] = array_pad(explode('=', $pair, 2), 2, '');
                if ($cv === '' || $cv === 'deleted') {
                    unset($this->cookies[$ck]);
                } else {
                    $this->cookies[$ck] = $cv;
                }
            }
        }
        $json = null;
        if ($raw !== false && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $json = $decoded;
                if (isset($decoded['csrf_token'])) {
                    $this->csrf = (string) $decoded['csrf_token'];
                }
            }
        }
        return ['status' => $status, 'json' => $json, 'raw' => $raw === false ? '' : $raw, 'headers' => $respHeaders];
    }
    public function get(string $p, array $o = []): array { return $this->req('GET', $p, null, $o); }
    public function post(string $p, array $b = [], array $o = []): array { return $this->req('POST', $p, $b, $o); }
    public function put(string $p, array $b = [], array $o = []): array { return $this->req('PUT', $p, $b, $o); }
    public function login(string $u, string $p): array
    {
        $this->get('/auth/csrf');
        return $this->post('/auth/login', ['username' => $u, 'password' => $p]);
    }
}

// Szerver indulására várás.
$ready = false;
for ($i = 0; $i < 60; $i++) {
    $probe = @file_get_contents($base . '/health');
    if ($probe !== false && strpos($probe, 'ok') !== false) {
        $ready = true;
        break;
    }
    usleep(150000);
}
if (!$ready) {
    fwrite(STDERR, "A teszt-szerver nem indult el. Napló:\n" . @file_get_contents($tmpDb . '.server.log'));
    exit(2);
}

csoport('HTTP: beállítás, admin, tanár létrehozása');
$admin = new Kliens($base);
$GLOBALS['tmpDb'] = $tmpDb;
$GLOBALS['tanar'] = null;
teszt('health és CORS előellenőrzés', function () use ($admin) {
    $r = $admin->get('/health');
    all($r['status'] === 200 && ($r['json']['ok'] ?? false) === true);
    $r = $admin->req('OPTIONS', '/auth/login', null, ['origin' => 'https://pithon.hu']);
    all($r['status'] === 204);
    all(in_array('Access-Control-Allow-Origin: https://pithon.hu', $r['headers'], true), 'hiányzó CORS fejléc');
    $r = $admin->req('OPTIONS', '/auth/login', null, ['origin' => 'https://evil.example']);
    all(!in_array('Access-Control-Allow-Origin: https://evil.example', $r['headers'], true), 'tiltott eredet engedélyezve');
});
teszt('setup rossz tokennel 403, jóval 201, másodszor 409', function () use ($admin) {
    $r = $admin->post('/setup', ['token' => 'rossz', 'username' => 'admin', 'password' => 'AdminTeszt123', 'name' => 'Admin']);
    all($r['status'] === 403, 'rossz token: ' . $r['status']);
    $r = $admin->post('/setup', ['token' => 'teszt-token-123', 'username' => 'admin', 'password' => 'rovid', 'name' => 'Admin']);
    all($r['status'] === 400, 'gyenge jelszó: ' . $r['status']);
    $r = $admin->post('/setup', ['token' => 'teszt-token-123', 'username' => 'admin', 'password' => 'AdminTeszt123', 'name' => 'Admin']);
    all($r['status'] === 201, 'setup: ' . $r['status'] . ' ' . $r['raw']);
    $r = $admin->post('/setup', ['token' => 'teszt-token-123', 'username' => 'admin2', 'password' => 'AdminTeszt123', 'name' => 'Admin']);
    all($r['status'] === 409, 'második setup: ' . $r['status']);
});
teszt('admin bejelentkezés és tanár létrehozása', function () use ($admin) {
    $r = $admin->login('admin', 'AdminTeszt123');
    all($r['status'] === 200 && $r['json']['user']['role'] === 'admin', 'admin login: ' . $r['raw']);
    $r = $admin->get('/auth/me');
    all($r['json']['user']['username'] === 'admin');
    $r = $admin->post('/admin/users', ['name' => 'Kovács Tanár', 'role' => 'teacher']);
    all($r['status'] === 201, 'tanár létrehozás: ' . $r['raw']);
    $GLOBALS['tanar_cred'] = $r['json'];
});
teszt('CSRF hiánya 403', function () use ($admin) {
    $r = $admin->post('/admin/users', ['name' => 'X', 'role' => 'teacher'], ['csrf' => false]);
    all($r['status'] === 403 && ($r['json']['code'] ?? '') === 'csrf', 'CSRF nélkül: ' . $r['status']);
});

csoport('HTTP: kötelező jelszócsere és szerepkörök');
$tanar = new Kliens($base);
$GLOBALS['tanar'] = $tanar;
teszt('tanár ideiglenes jelszóval: más végpont tiltva, jelszócsere kötelező', function () use ($tanar) {
    $cred = $GLOBALS['tanar_cred'];
    all(($cred['user']['role'] ?? '') === 'teacher');
    $r = $tanar->login($cred['user']['username'], $cred['temp_password']);
    all($r['status'] === 200 && $r['json']['user']['must_change_password'] === true, 'tanár login: ' . $r['raw']);
    all(($cred['user']['username'] ?? '') === 'kovacstanar', 'generált tanár név: ' . ($cred['user']['username'] ?? ''));
    $r = $tanar->get('/teacher/classes');
    all($r['status'] === 403 && ($r['json']['code'] ?? '') === 'password_change_required', 'csere előtt: ' . $r['status'] . ' ' . $r['raw']);
    $r = $tanar->post('/auth/password', ['current' => $cred['temp_password'], 'new' => 'rovid']);
    all($r['status'] === 400, 'gyenge új jelszó: ' . $r['status']);
    $r = $tanar->post('/auth/password', ['current' => $cred['temp_password'], 'new' => 'TanarJelszo2027']);
    all($r['status'] === 200 && $r['json']['user']['must_change_password'] === false, 'jelszócsere: ' . $r['raw']);
    $r = $tanar->get('/teacher/classes');
    all($r['status'] === 200, 'csere után: ' . $r['status']);
});
teszt('régi ideiglenes jelszó érvénytelen', function () use ($base) {
    $cred = $GLOBALS['tanar_cred'];
    $k = new Kliens($base);
    $r = $k->login($cred['user']['username'], $cred['temp_password']);
    all($r['status'] === 401, 'régi jelszóval: ' . $r['status']);
});

csoport('HTTP: osztály és tömeges diákfelvétel');
$osztalyId = 0;
teszt('osztály létrehozása és névsor felvétele (névsor + CSV)', function () use ($tanar) {
    $r = $tanar->post('/teacher/classes', ['name' => '9.A informatika', 'school_year' => '2026/27']);
    all($r['status'] === 201, 'osztály: ' . $r['raw']);
    $GLOBALS['osztaly_id'] = $r['json']['class']['id'];
    $text = "Név;Osztály\nKiss Anna;9.A informatika\nNagy Béla;9.A informatika\nKiss Anna;9.A informatika\nTóth Csilla;9.B informatika\n";
    $r = $tanar->post('/teacher/classes/' . $GLOBALS['osztaly_id'] . '/students', ['text' => $text]);
    all($r['status'] === 201 && count($r['json']['created']) === 4, 'felvétel: ' . $r['raw']);
    $names = array_column($r['json']['created'], 'username');
    all($names[0] === 'kissanna' && $names[2] === 'kissanna2', 'ütköző felhasználónév: ' . implode(',', $names));
    all($names[3] === 'tothcsilla', 'ékezet nélküli név: ' . $names[3]);
    all($r['json']['created'][3]['class_name'] === '9.B informatika', 'CSV osztály: ' . $r['json']['created'][3]['class_name']);
    $GLOBALS['diak_cred'] = $r['json']['created'][0];
    $GLOBALS['diak2_cred'] = $r['json']['created'][1];
    $GLOBALS['diak3_cred'] = $r['json']['created'][3];
    foreach ($r['json']['created'] as $c) {
        all(strlen($c['temp_password']) >= 8, 'rövid temp jelszó');
    }
});
teszt('tanár csak a saját osztályait látja; diák nem érheti el a tanári végpontot', function () use ($tanar, $base) {
    $r = $tanar->get('/teacher/classes');
    all($r['status'] === 200 && count($r['json']['classes']) === 2, 'osztályok: ' . $r['raw']);
    // Bejelentkezés diákkal, jelszócsere, majd tanári végpont.
    $d = new Kliens($base);
    $cred = $GLOBALS['diak_cred'];
    $r = $d->login($cred['username'], $cred['temp_password']);
    all($r['status'] === 200 && $r['json']['user']['must_change_password'] === true);
    $r = $d->get('/student/progress');
    all($r['status'] === 403 && $r['json']['code'] === 'password_change_required', 'diák csere előtt: ' . $r['status']);
    $r = $d->post('/auth/password', ['current' => $cred['temp_password'], 'new' => 'DiakJelszo2027']);
    all($r['status'] === 200, 'diák jelszócsere: ' . $r['raw']);
    $r = $d->get('/student/progress');
    all($r['status'] === 200, 'diák haladás: ' . $r['status']);
    $r = $d->get('/teacher/classes');
    all($r['status'] === 403 && $r['json']['code'] === 'forbidden', 'diák tanári végponton: ' . $r['status']);
    $GLOBALS['diak'] = $d;
    $GLOBALS['diak_uj_jelszo'] = 'DiakJelszo2027';
});
teszt('ideiglenes jelszóval a diák semmit sem ér el (API-szint)', function () use ($base) {
    $d = new Kliens($base);
    $cred = $GLOBALS['diak2_cred'];
    $r = $d->login($cred['username'], $cred['temp_password']);
    all($r['status'] === 200);
    foreach ([['GET', '/student/progress'], ['GET', '/student/exams'], ['PUT', '/student/progress']] as $t) {
        $r = $d->req($t[0], $t[1], $t[0] === 'PUT' ? ['data' => ['xp' => 1]] : null);
        all($r['status'] === 403 && $r['json']['code'] === 'password_change_required', $t[0] . ' ' . $t[1] . ': ' . $r['status']);
    }
    $r = $d->post('/auth/password', ['current' => $cred['temp_password'], 'new' => 'Diak2Jelszo2027']);
    all($r['status'] === 200);
    $GLOBALS['diak2'] = $d;
    $GLOBALS['diak2_uj_jelszo'] = 'Diak2Jelszo2027';
});

csoport('HTTP: haladás mentése és tanári nézet');
teszt('diák haladás mentése és visszaolvasása', function () {
    $d = $GLOBALS['diak'];
    $data = [
        'xp' => 120,
        'solved' => ['lecke:elso-program' => ['megoldva' => true], 'lecke:valtozok' => ['megoldva' => true]],
        'last_position' => ['oldal' => 'leckek', 'lecke' => 'ciklus', 'lepes' => 6],
        'topics' => ['Ciklus' => ['ok' => 3, 'total' => 4], 'Lista' => ['ok' => 1, 'total' => 2]],
        'exam_results' => [],
    ];
    $r = $d->put('/student/progress', ['data' => $data]);
    all($r['status'] === 200 && $r['json']['ok'] === true, 'progress mentés: ' . $r['raw']);
    $r = $d->get('/student/progress');
    all($r['status'] === 200 && $r['json']['data']['xp'] === 120, 'progress olvasás: ' . $r['raw']);
    all($r['json']['data']['topics']['Ciklus']['ok'] === 3);
});
teszt('tanári áttekintés, lemaradás-jelzés, témánkénti összesítés, CSV', function () use ($tanar) {
    $r = $tanar->get('/teacher/classes/' . $GLOBALS['osztaly_id'] . '/overview');
    all($r['status'] === 200, 'overview: ' . $r['raw']);
    $students = $r['json']['students'];
    all(count($students) === 3, 'diákok száma: ' . count($students));
    $anna = $students[0];
    all($anna['xp'] === 120 && $anna['solved_count'] === 2, 'XP/megoldott: ' . $anna['xp'] . '/' . $anna['solved_count']);
    all(strpos((string) $anna['last_position'], 'ciklus') !== false, 'utolsó pozíció: ' . $anna['last_position']);
    $bela = $students[1];
    all($bela['lagging'] === true, 'a nulla XP-s diák nincs lemaradottként jelölve');
    all(count($r['json']['topics']) === 2 && $r['json']['topics'][0]['percent'] === 75, 'téma összesítés: ' . json_encode($r['json']['topics']));
    $r = $tanar->get('/teacher/classes/' . $GLOBALS['osztaly_id'] . '/export.csv');
    all($r['status'] === 200 && strpos($r['raw'], 'Kiss Anna') !== false && strpos($r['raw'], 'Ciklus 75%') !== false, 'CSV tartalom: ' . substr($r['raw'], 0, 200));
});
teszt('tanár: jelszó-visszaállítás, letiltás/engedélyezés, áthelyezés', function () use ($tanar, $base) {
    $sid = $GLOBALS['diak2_cred']['id'];
    $r = $tanar->post('/teacher/students/' . $sid . '/reset-password');
    all($r['status'] === 200 && strlen($r['json']['temp_password']) >= 8, 'reset: ' . $r['raw']);
    $ujTemp = $r['json']['temp_password'];
    $d2 = new Kliens($base);
    $r = $d2->login($GLOBALS['diak2_cred']['username'], $GLOBALS['diak2_uj_jelszo']);
    all($r['status'] === 401, 'régi jelszó reset után: ' . $r['status']);
    $r = $d2->login($GLOBALS['diak2_cred']['username'], $ujTemp);
    all($r['status'] === 200 && $r['json']['user']['must_change_password'] === true, 'új temp jelszó: ' . $r['raw']);
    $r = $d2->post('/auth/password', ['current' => $ujTemp, 'new' => 'Diak2Jelszo2028']);
    all($r['status'] === 200, 'jelszócsere reset után: ' . $r['raw']);
    $GLOBALS['diak2'] = $d2;
    $r = $tanar->post('/teacher/students/' . $sid . '/active', ['active' => false]);
    all($r['status'] === 200 && $r['json']['active'] === false);
    $r = (new Kliens($base))->login($GLOBALS['diak2_cred']['username'], 'Diak2Jelszo2028');
    all($r['status'] === 403 && $r['json']['code'] === 'inactive', 'letiltott belépés: ' . $r['status']);
    $r = $tanar->post('/teacher/students/' . $sid . '/active', ['active' => true]);
    all($r['status'] === 200);
    // Áthelyezés a 9.B osztályba.
    $classes = $tanar->get('/teacher/classes')['json']['classes'];
    $bClass = null;
    foreach ($classes as $c) {
        if ($c['name'] === '9.B informatika') {
            $bClass = $c['id'];
        }
    }
    all($bClass !== null);
    $r = $tanar->post('/teacher/students/' . $sid . '/move', ['class_id' => $bClass]);
    all($r['status'] === 200 && $r['json']['class_id'] === $bClass, 'áthelyezés: ' . $r['raw']);
    // Vissza a 9.A-ba a számonkéréshez.
    $r = $tanar->post('/teacher/students/' . $sid . '/move', ['class_id' => $GLOBALS['osztaly_id']]);
    all($r['status'] === 200);
});
teszt('osztály archiválása (nem törlés)', function () use ($tanar) {
    $r = $tanar->post('/teacher/classes/' . $GLOBALS['osztaly_id'] . '/archive', ['archived' => true]);
    all($r['status'] === 200 && $r['json']['archived'] === true);
    $r = $tanar->get('/teacher/classes');
    $talalt = false;
    foreach ($r['json']['classes'] as $c) {
        if ($c['id'] === $GLOBALS['osztaly_id']) {
            $talalt = true;
            all($c['archived'] === true && $c['student_count'] === 3, 'archivált osztály adatai');
        }
    }
    all($talalt, 'az archivált osztály eltűnt');
    $r = $tanar->post('/teacher/classes/' . $GLOBALS['osztaly_id'] . '/archive', ['archived' => false]);
    all($r['status'] === 200);
});
teszt('bejelentkezési korlát (rate limit)', function () use ($base) {
    $k = new Kliens($base);
    $k->get('/auth/csrf');
    $last = 0;
    for ($i = 0; $i < 6; $i++) {
        $r = $k->post('/auth/login', ['username' => 'nincsilyen', 'password' => 'rossz1234']);
        $last = $r['status'];
    }
    all($last === 429, '6. hibás próbálkozás állapota: ' . $last);
});

csoport('HTTP: számonkérés és csalásvédelem');
$examId = 0;
teszt('tanár számonkérést hoz létre', function () use ($tanar) {
    $r = $tanar->post('/teacher/exams', [
        'class_id' => $GLOBALS['osztaly_id'], 'title' => 'Ciklusok dolgozat',
        'question_count' => 4, 'minutes' => 10, 'per_question_seconds' => 30,
        'allow_back' => false, 'focus_policy' => 'close', 'focus_limit' => 2,
    ]);
    all($r['status'] === 201, 'exam létrehozás: ' . $r['raw']);
    $GLOBALS['exam_id'] = $r['json']['exam']['id'];
    all($r['json']['exam']['config']['focus_policy'] === 'close');
});
teszt('Edge-ből a számonkérés-kérés 403 (kliens és tanár oldal is)', function () use ($tanar) {
    $d = $GLOBALS['diak'];
    $edgeUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0.0.0';
    $r = $d->post('/student/exams/' . $GLOBALS['exam_id'] . '/start', ['device_id' => 'dev-a'], ['ua' => $edgeUa]);
    all($r['status'] === 403 && $r['json']['code'] === 'edge_blocked', 'Edge start: ' . $r['status'] . ' ' . $r['raw']);
    all(strpos($r['json']['hiba'], 'Microsoft Edge') !== false, 'magyar Edge üzenet');
    $r = $tanar->get('/teacher/exams', ['ua' => $edgeUa]);
    all($r['status'] === 403 && $r['json']['code'] === 'edge_blocked', 'Edge tanári exam: ' . $r['status']);
    $r = $d->get('/student/progress', ['ua' => $edgeUa]);
    all($r['status'] === 200, 'EDGE_BLOCK_ALL=0 mellett a nem vizsga végpont megy: ' . $r['status']);
});
teszt('két diák külön feladatváltozatot kap', function () {
    $r1 = $GLOBALS['diak']->post('/student/exams/' . $GLOBALS['exam_id'] . '/start', ['device_id' => 'dev-a']);
    all($r1['status'] === 200 && $r1['json']['resumed'] === false, 'diák1 start: ' . $r1['raw']);
    $GLOBALS['sess1'] = $r1['json']['session']['id'];
    $GLOBALS['q1'] = $r1['json']['question'];
    $r2 = $GLOBALS['diak2']->post('/student/exams/' . $GLOBALS['exam_id'] . '/start', ['device_id' => 'dev-b']);
    all($r2['status'] === 200, 'diák2 start: ' . $r2['raw']);
    $GLOBALS['sess2'] = $r2['json']['session']['id'];
    $GLOBALS['q2'] = $r2['json']['question'];
    all($r1['json']['session']['group'] !== $r2['json']['session']['group'], 'azonos csoport');
    all(($GLOBALS['q1']['prompt'] . ($GLOBALS['q1']['code'] ?? '')) !== ($GLOBALS['q2']['prompt'] . ($GLOBALS['q2']['code'] ?? '')), 'azonos első kérdés');
});
teszt('a kliens nem kapja meg a helyes választ', function () {
    $r = $GLOBALS['diak']->get('/student/exams/sessions/' . $GLOBALS['sess1']);
    all($r['status'] === 200, 'state: ' . $r['status']);
    $raw = $r['raw'];
    foreach (['"answer"', '"correct"', '"is_correct"', 'earned', 'misconception'] as $kulcs) {
        all(strpos($raw, $kulcs) === false, 'kiszivárgott mező: ' . $kulcs);
    }
    all(isset($r['json']['question']['options']) && count($r['json']['question']['options']) >= 3, 'nincsenek opciók');
    all($r['json']['result'] === null, 'eredmény még nem látható');
});
teszt('szerveroldali értékelés, nincs visszalépés, eredmény csak közzététel után', function () use ($tanar) {
    $d = $GLOBALS['diak'];
    $sid = $GLOBALS['sess1'];
    $q = $GLOBALS['q1'];
    // Szándékosan rossz válasz (nem egyezik a válasszal? a választ nem ismerjük, ezért az első opciót küldjük,
    // majd a többit is; a pontszámot a szerver számolja, mi csak a folyamatot ellenőrizzük).
    $r = $d->post('/student/exams/sessions/' . $sid . '/answer', ['idx' => 0, 'answer' => 0]);
    all($r['status'] === 200 && $r['json']['saved'] === true, '1. válasz: ' . $r['raw']);
    all($r['json']['question']['idx'] === 1, 'nem lépett a következő kérdésre');
    // Visszalépés tiltva.
    $r = $d->post('/student/exams/sessions/' . $sid . '/answer', ['idx' => 0, 'answer' => 0]);
    all($r['status'] === 409 && $r['json']['code'] === 'wrong_index', 'visszalépés: ' . $r['status']);
    $r = $d->post('/student/exams/sessions/' . $sid . '/answer', ['idx' => 5, 'answer' => 0]);
    all(in_array($r['status'], [400, 409], true), 'ugrás előre: ' . $r['status']);
    // Végigválaszolás: helyes válaszokat nem ismerünk, de a szerver csak a sajátját fogadja el.
    // A tanár riportjában ellenőrizzük, hogy a pontszám a szerveroldalon számolt érték.
    foreach ([1, 2, 3] as $idx) {
        $r = $d->post('/student/exams/sessions/' . $sid . '/answer', ['idx' => $idx, 'answer' => 0]);
        all($r['status'] === 200 && $r['json']['saved'] === true, "$idx. válasz: " . $r['raw']);
    }
    all($r['json']['finished'] === true, 'a 4. válasz után nem zárult le');
    all($r['json']['result'] === null, 'közzététel előtt kiszivárgott az eredmény');
    $r = $d->get('/student/exams/sessions/' . $sid . '/result');
    all($r['status'] === 403 && $r['json']['code'] === 'results_hidden', 'eredmény közzététel előtt: ' . $r['status']);
    // Tanár közzéteszi.
    $r = $tanar->post('/teacher/exams/' . $GLOBALS['exam_id'] . '/publish', ['results_visible' => true]);
    all($r['status'] === 200 && $r['json']['exam']['results_visible'] === true);
    $r = $d->get('/student/exams/sessions/' . $sid . '/result');
    all($r['status'] === 200 && isset($r['json']['result']['score'], $r['json']['result']['max_score']), 'eredmény: ' . $r['raw']);
    $res = $r['json']['result'];
    all((float) $res['max_score'] === 8.0, 'max pont: ' . $res['max_score']);
    all($res['score'] >= 0 && $res['score'] <= 8, 'pontszám tartományon kívül');
    $GLOBALS['eredmeny'] = $res;
});
teszt('fókuszvesztés naplózása és automatikus lezárás N alkalom után', function () use ($tanar) {
    $d = $GLOBALS['diak2'];
    $sid = $GLOBALS['sess2'];
    $r = $d->post('/student/exams/sessions/' . $sid . '/event', ['type' => 'blur']);
    all($r['status'] === 200 && $r['json']['focus_events'] === 1 && $r['json']['closed'] === false, '1. fókuszvesztés: ' . $r['raw']);
    $r = $d->post('/student/exams/sessions/' . $sid . '/event', ['type' => 'visibility_hidden']);
    all($r['status'] === 200 && $r['json']['focus_events'] === 2 && $r['json']['closed'] === true, '2. fókuszvesztés: ' . $r['raw']);
    all($r['json']['status'] === 'auto_closed', 'állapot: ' . $r['json']['status']);
    $r = $d->get('/student/exams/sessions/' . $sid);
    all($r['json']['finished'] === true && $r['json']['session']['status'] === 'auto_closed', 'lezárás után: ' . $r['raw']);
    $r = $d->post('/student/exams/sessions/' . $sid . '/event', ['type' => 'blur']);
    all($r['status'] === 200 && $r['json']['logged'] === true, 'lezárt session eseménye');
    $r = $tanar->get('/teacher/exams/' . $GLOBALS['exam_id']);
    all($r['status'] === 200, 'riport: ' . $r['raw']);
    $sess = null;
    foreach ($r['json']['sessions'] as $s) {
        if ($s['id'] === $sid) {
            $sess = $s;
        }
    }
    all($sess !== null && $sess['focus_events'] === 2 && $sess['status'] === 'auto_closed', 'riport fókusz: ' . json_encode($sess));
    $types = array_column($sess['events'], 'type');
    all(in_array('blur', $types, true) && in_array('visibility_hidden', $types, true), 'események: ' . implode(',', $types));
});
teszt('eszközkötés: második eszköz jelez, szívverés, folytatás', function () use ($tanar) {
    // Új számonkérés a diák1-nek.
    $r = $tanar->post('/teacher/exams', ['class_id' => $GLOBALS['osztaly_id'], 'title' => 'Második dolgozat', 'question_count' => 2, 'minutes' => 5, 'per_question_seconds' => 0, 'focus_policy' => 'log', 'focus_limit' => 3]);
    $e2 = $r['json']['exam']['id'];
    $d = $GLOBALS['diak'];
    $r = $d->post('/student/exams/' . $e2 . '/start', ['device_id' => 'eszkoz-1']);
    all($r['status'] === 200 && $r['json']['resumed'] === false, 'start: ' . $r['raw']);
    $sid = $r['json']['session']['id'];
    $r = $d->post('/student/exams/' . $e2 . '/start', ['device_id' => 'eszkoz-2']);
    all($r['status'] === 409 && $r['json']['code'] === 'other_device', 'második eszköz: ' . $r['status'] . ' ' . $r['raw']);
    $r = $tanar->get('/teacher/exams/' . $e2);
    $sess = $r['json']['sessions'][0];
    all($sess['flagged'] === true, 'nincs jelölve a második eszköz');
    $types = array_column($sess['events'], 'type');
    all(in_array('second_device', $types, true), 'nincs second_device esemény: ' . implode(',', $types));
    $r = $d->post('/student/exams/' . $e2 . '/start', ['device_id' => 'eszkoz-1']);
    all($r['status'] === 200 && $r['json']['resumed'] === true, 'folytatás ugyanazon az eszközön: ' . $r['raw']);
    $r = $d->post('/student/exams/sessions/' . $sid . '/heartbeat', ['device_id' => 'eszkoz-1']);
    all($r['status'] === 200 && $r['json']['status'] === 'in_progress' && $r['json']['remaining_seconds'] <= 300, 'szívverés: ' . $r['raw']);
    $GLOBALS['exam2'] = $e2;
    $GLOBALS['sess_exam2'] = $sid;
});
teszt('tanár lezárja a számonkérést: a folyamatban lévő munkamenet lezárul', function () use ($tanar) {
    $e2 = $GLOBALS['exam2'];
    $r = $tanar->post('/teacher/exams/' . $e2 . '/close');
    all($r['status'] === 200 && $r['json']['exam']['status'] === 'closed', 'lezárás: ' . $r['raw']);
    $st = $GLOBALS['diak']->get('/student/exams/sessions/' . $GLOBALS['sess_exam2']);
    all($st['json']['finished'] === true, 'lezárás után a diák állapota: ' . $st['raw']);
    $r = $GLOBALS['diak']->post('/student/exams/' . $e2 . '/start', ['device_id' => 'eszkoz-1']);
    all($r['status'] === 409 && $r['json']['code'] === 'exam_closed', 'lezárva indítás: ' . $r['status']);
    all(in_array('finished', array_column($tanar->get('/teacher/exams/' . $e2)['json']['sessions'], 'status'), true));
});
teszt('időkorlát: lejárt kérdés 0 pontot ér, a munkamenet lezárul', function () use ($tanar) {
    $r = $tanar->post('/teacher/exams', ['class_id' => $GLOBALS['osztaly_id'], 'title' => 'Rövid idő', 'question_count' => 2, 'minutes' => 5, 'per_question_seconds' => 1, 'focus_policy' => 'log', 'focus_limit' => 3]);
    $e3 = $r['json']['exam']['id'];
    $d = $GLOBALS['diak'];
    $r = $d->post('/student/exams/' . $e3 . '/start', ['device_id' => 'eszkoz-1']);
    $sid = $r['json']['session']['id'];
    $pdo = new PDO('sqlite:' . $GLOBALS['tmpDb']);
    $pdo->prepare('UPDATE exam_sessions SET question_started_at = ? WHERE id = ?')->execute([gmdate('Y-m-d H:i:s', time() - 10), $sid]);
    $r = $d->get('/student/exams/sessions/' . $sid);
    all($r['status'] === 200 && $r['json']['question']['idx'] === 1, 'lejárt kérdés után nem lépett tovább: ' . $r['raw']);
    $pdo->prepare('UPDATE exam_sessions SET question_started_at = ? WHERE id = ?')->execute([gmdate('Y-m-d H:i:s', time() - 10), $sid]);
    $r = $d->get('/student/exams/sessions/' . $sid);
    all($r['json']['finished'] === true, 'az utolsó lejárt kérdés után nem zárult le: ' . $r['raw']);
    $r = $tanar->get('/teacher/exams/' . $e3);
    all((float) $r['json']['sessions'][0]['score'] === 0.0, 'lejárt kérdésekért pont járt');
});

csoport('HTTP: adaptív gyakorlás és napló');
teszt('gyakorlás: próbálkozás rögzítése és javaslat', function () {
    $d = $GLOBALS['diak'];
    $r = $d->post('/student/practice/attempt', ['task_id' => 'ciklus-1-1', 'topic' => 'Ciklus', 'misconception' => 'tartomany-hatar', 'level' => 1, 'correct' => false, 'hints_used' => 1]);
    all($r['status'] === 200 && $r['json']['recommendation']['level'] === 1 && $r['json']['recommendation']['target_misconception'] === 'tartomany-hatar', 'rossz válasz javaslat: ' . $r['raw']);
    $r = $d->post('/student/practice/attempt', ['task_id' => 'ciklus-1-2', 'topic' => 'Ciklus', 'misconception' => 'tartomany-hatar', 'level' => 1, 'correct' => true, 'hints_used' => 0]);
    all($r['json']['recommendation']['level'] === 2 && $r['json']['recommendation']['direction'] === 'up', 'helyes válasz után: ' . $r['raw']);
    $r = $d->get('/student/practice/next?topic=Ciklus');
    all($r['status'] === 200 && $r['json']['recommendation']['level'] === 2, 'next: ' . $r['raw']);
});
teszt('admin napló: bejelentkezések és audit események', function () use ($admin) {
    $r = $admin->get('/admin/audit');
    all($r['status'] === 200 && count($r['json']['entries']) > 0, 'audit: ' . $r['status']);
    $actions = array_column($r['json']['entries'], 'action');
    all(in_array('login', $actions, true) && in_array('setup_admin', $actions, true), 'audit események: ' . implode(',', array_unique($actions)));
    $r = $admin->get('/admin/logins');
    all($r['status'] === 200 && count($r['json']['entries']) > 0);
    $r = $GLOBALS['tanar']->get('/admin/audit');
    all($r['status'] === 403, 'tanár admin végponton: ' . $r['status']);
});

echo "\n=================================\n";
echo "Átment: $passed\n";
if ($failed) {
    echo "Bukott: " . count($failed) . "\n";
    foreach ($failed as $f) {
        echo "  - $f\n";
    }
    exit(1);
}
echo "Minden teszt zöld.\n";
exit(0);

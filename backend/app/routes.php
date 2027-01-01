<?php
/* PitonPont backend – útvonalkezelés (JSON API). */
declare(strict_types=1);

namespace Piton;

function respond_csv(string $filename, array $header, array $rows): never
{
    \http_response_code(200);
    \header('Content-Type: text/csv; charset=utf-8');
    \header('Content-Disposition: attachment; filename="' . $filename . '"');
    echo "\xEF\xBB\xBF";
    $out = \fopen('php://output', 'w');
    \fputcsv($out, $header, ';');
    foreach ($rows as $r) {
        \fputcsv($out, $r, ';');
    }
    \fclose($out);
    exit;
}

function csv_safe(string $s): string
{
    // Egyszerű CSV-injekció védelem: =, +, -, @ kezdő karakterek elé aposztróf.
    if ($s !== '' && \in_array($s[0], ['=', '+', '-', '@'], true)) {
        return "'" . $s;
    }
    return $s;
}

function is_exam_path(string $path): bool
{
    return \str_starts_with($path, '/student/exams') || \str_starts_with($path, '/teacher/exams');
}

function dispatch(\PDO $pdo): void
{
    require_https();
    cors();
    security_headers();

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = \parse_url($_SERVER['REQUEST_URI'] ?? '/', \PHP_URL_PATH) ?: '/';
    if (\str_starts_with($path, '/api/')) {
        $path = \substr($path, 4);
    } elseif ($path === '/api') {
        $path = '/';
    }
    $path = \rtrim($path, '/') ?: '/';

    session_start_safe();

    // Edge-blokkolás: számonkérésnél mindig, a teljes API-n ha EDGE_BLOCK_ALL=1.
    if (is_edge() && (cfg_bool('EDGE_BLOCK_ALL') || is_exam_path($path))) {
        block_edge();
    }

    $body = [];
    if (\in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
        if ($path === '/setup') {
            $body = body_json();
            $token = (string) ($body['token'] ?? '');
            $expected = cfg('SETUP_TOKEN');
            if ($expected === '' || !\hash_equals($expected, $token)) {
                throw new HttpError(403, 'bad_setup_token', 'Hibás vagy hiányzó beállítási token.');
            }
            $cnt = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
            if ($cnt > 0) {
                throw new HttpError(409, 'already_setup', 'Az admin fiók már létezik. A beállító végpont le van zárva.');
            }
            $username = \strtolower(\trim((string) ($body['username'] ?? 'admin')));
            if (!\preg_match('/^[a-z0-9]{3,24}$/', $username)) {
                throw new HttpError(400, 'bad_username', 'A felhasználónév 3–24 kisbetű/szám legyen.');
            }
            $pw = (string) ($body['password'] ?? '');
            $errors = password_errors($pw, $username, '');
            if ($errors) {
                throw new HttpError(400, 'weak_password', \implode(' ', $errors));
            }
            $name = \trim((string) ($body['name'] ?? 'Admin'));
            $stmt = $pdo->prepare('INSERT INTO users (username, display_name, role, password_hash, must_change_password, active, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)');
            $stmt->execute([$username, \mb_substr($name ?: 'Admin', 0, 80), 'admin', hash_password($pw), now()]);
            $id = (int) $pdo->lastInsertId();
            audit($pdo, $id, 'setup_admin', ['username' => $username]);
            respond(201, ['ok' => true, 'user' => ['id' => $id, 'username' => $username, 'name' => $name, 'role' => 'admin']]);
        }
        require_csrf();
        $body = body_json();
    }

    // ---------- Nyilvános ----------
    if ($method === 'GET' && $path === '/health') {
        respond(200, ['ok' => true, 'idopont' => now()]);
    }
    if ($method === 'GET' && $path === '/auth/csrf') {
        respond(200, ['csrf_token' => csrf_token()]);
    }
    if ($method === 'GET' && $path === '/auth/me') {
        $u = current_user($pdo);
        respond(200, ['user' => $u ? user_public($u) : null, 'csrf_token' => csrf_token()]);
    }
    if ($method === 'POST' && $path === '/auth/login') {
        $u = login_do($pdo, (string) ($body['username'] ?? ''), (string) ($body['password'] ?? ''));
        respond(200, ['user' => user_public($u), 'csrf_token' => csrf_token()]);
    }
    if ($method === 'POST' && $path === '/auth/logout') {
        $u = current_user($pdo);
        if ($u) {
            audit($pdo, (int) $u['id'], 'logout', []);
        }
        $_SESSION = [];
        if (\ini_get('session.use_cookies')) {
            $p = \session_get_cookie_params();
            \setcookie(\session_name(), '', [
                'expires' => \time() - 42000, 'path' => $p['path'], 'domain' => $p['domain'],
                'secure' => $p['secure'], 'httponly' => $p['httponly'], 'samesite' => $p['samesite'] ?: 'Lax',
            ]);
        }
        \session_destroy();
        respond(200, ['ok' => true]);
    }

    // ---------- Jelszócsere (még kötelező csere előtt is elérhető) ----------
    if ($method === 'POST' && $path === '/auth/password') {
        $u = require_login($pdo);
        $current = (string) ($body['current'] ?? '');
        $new = (string) ($body['new'] ?? '');
        if (!\password_verify($current, $u['password_hash'])) {
            throw new HttpError(400, 'bad_current', 'A jelenlegi jelszó nem jó.');
        }
        $errors = password_errors($new, $u['username'], $u['display_name']);
        if ($new === $current) {
            $errors[] = 'Az új jelszó legyen más, mint a jelenlegi.';
        }
        if ($errors) {
            throw new HttpError(400, 'weak_password', \implode(' ', $errors));
        }
        $pdo->prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?')->execute([hash_password($new), $u['id']]);
        \session_regenerate_id(true);
        audit($pdo, (int) $u['id'], 'password_changed', []);
        $u = find_user($pdo, (int) $u['id']);
        respond(200, ['ok' => true, 'user' => $u ? user_public($u) : null]);
    }

    // ---------- Admin ----------
    if (\preg_match('#^/admin/users$#', $path) && $method === 'POST') {
        $admin = require_role($pdo, ['admin']);
        $role = (string) ($body['role'] ?? 'teacher');
        if (!\in_array($role, ['teacher', 'admin'], true)) {
            throw new HttpError(400, 'bad_role', 'Csak teacher vagy admin szerepkör hozható létre itt.');
        }
        $name = \trim((string) ($body['name'] ?? ''));
        if ($name === '') {
            throw new HttpError(400, 'missing', 'Add meg a nevet.');
        }
        $username = \strtolower(\trim((string) ($body['username'] ?? '')));
        if ($username === '') {
            $username = username_generate($pdo, $name);
        }
        if (!\preg_match('/^[a-z0-9]{3,24}$/', $username)) {
            throw new HttpError(400, 'bad_username', 'A felhasználónév 3–24 kisbetű/szám legyen.');
        }
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
        $stmt->execute([$username]);
        if ((int) $stmt->fetchColumn() > 0) {
            throw new HttpError(409, 'username_taken', 'Ez a felhasználónév már foglalt.');
        }
        $givenPw = (string) ($body['password'] ?? '');
        $temp = $givenPw !== '' ? $givenPw : temp_password_generate();
        $errors = password_errors($temp, $username, $name);
        if ($errors) {
            throw new HttpError(400, 'weak_password', \implode(' ', $errors));
        }
        $stmt = $pdo->prepare('INSERT INTO users (username, display_name, role, password_hash, must_change_password, active, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)');
        $stmt->execute([$username, \mb_substr($name, 0, 80), $role, hash_password($temp), now()]);
        $id = (int) $pdo->lastInsertId();
        audit($pdo, (int) $admin['id'], 'user_created', ['user_id' => $id, 'role' => $role]);
        respond(201, ['user' => ['id' => $id, 'username' => $username, 'name' => $name, 'role' => $role], 'temp_password' => $temp]);
    }
    if ($method === 'GET' && $path === '/admin/audit') {
        require_role($pdo, ['admin']);
        $stmt = $pdo->query('SELECT a.id, a.user_id, u.username, a.action, a.ip, a.user_agent, a.details, a.created_at FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 200');
        respond(200, ['entries' => $stmt->fetchAll()]);
    }
    if ($method === 'GET' && $path === '/admin/logins') {
        require_role($pdo, ['admin']);
        $stmt = $pdo->query('SELECT username, ip, success, created_at FROM login_attempts ORDER BY id DESC LIMIT 200');
        respond(200, ['entries' => $stmt->fetchAll()]);
    }

    // ---------- Tanár: osztályok ----------
    if ($method === 'GET' && $path === '/teacher/classes') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $stmt = $pdo->prepare('SELECT c.*, (SELECT COUNT(*) FROM users u WHERE u.class_id = c.id AND u.role = ?) AS student_count FROM classes c WHERE c.teacher_id = ? ORDER BY c.archived, c.name');
        $stmt->execute(['student', (int) $t['id']]);
        $out = [];
        foreach ($stmt->fetchAll() as $c) {
            $out[] = [
                'id' => (int) $c['id'], 'name' => $c['name'], 'school_year' => $c['school_year'],
                'archived' => (bool) $c['archived'], 'student_count' => (int) $c['student_count'], 'created_at' => $c['created_at'],
            ];
        }
        respond(200, ['classes' => $out]);
    }
    if ($method === 'POST' && $path === '/teacher/classes') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = ensure_class($pdo, (int) $t['id'], (string) ($body['name'] ?? ''), \substr(\trim((string) ($body['school_year'] ?? '')), 0, 20));
        audit($pdo, (int) $t['id'], 'class_created', ['class_id' => (int) $c['id']]);
        respond(201, ['class' => ['id' => (int) $c['id'], 'name' => $c['name'], 'school_year' => $c['school_year'], 'archived' => false, 'student_count' => 0]]);
    }
    if (\preg_match('#^/teacher/classes/(\d+)/archive$#', $path, $m) && $method === 'POST') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = find_teacher_class($pdo, (int) $t['id'], (int) $m[1]);
        if (!$c) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        $archived = !empty($body['archived']);
        $pdo->prepare('UPDATE classes SET archived = ? WHERE id = ?')->execute([$archived ? 1 : 0, (int) $c['id']]);
        audit($pdo, (int) $t['id'], $archived ? 'class_archived' : 'class_unarchived', ['class_id' => (int) $c['id']]);
        respond(200, ['ok' => true, 'archived' => $archived]);
    }
    if (\preg_match('#^/teacher/classes/(\d+)/students$#', $path, $m) && $method === 'GET') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = find_teacher_class($pdo, (int) $t['id'], (int) $m[1]);
        if (!$c) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        respond(200, ['class' => ['id' => (int) $c['id'], 'name' => $c['name']], 'students' => class_students($pdo, (int) $c['id'])]);
    }
    if (\preg_match('#^/teacher/classes/(\d+)/students$#', $path, $m) && $method === 'POST') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = find_teacher_class($pdo, (int) $t['id'], (int) $m[1]);
        if (!$c) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        $rows = parse_student_list((string) ($body['text'] ?? ''));
        if (!$rows) {
            throw new HttpError(400, 'empty', 'Illessz be legalább egy diáknevet (soronként egyet).');
        }
        if (\count($rows) > 200) {
            throw new HttpError(400, 'too_many', 'Egyszerre legfeljebb 200 diák vehető fel.');
        }
        $created = [];
        foreach ($rows as $row) {
            $classId = (int) $c['id'];
            $className = $c['name'];
            if ($row['class'] !== '') {
                $target = ensure_class($pdo, (int) $t['id'], $row['class'], $c['school_year']);
                $classId = (int) $target['id'];
                $className = $target['name'];
            }
            $st = create_student($pdo, $classId, $row['name']);
            $st['class_id'] = $classId;
            $st['class_name'] = $className;
            $created[] = $st;
        }
        audit($pdo, (int) $t['id'], 'students_created', ['class_id' => (int) $c['id'], 'count' => \count($created)]);
        respond(201, ['created' => $created]);
    }
    if (\preg_match('#^/teacher/classes/(\d+)/overview$#', $path, $m) && $method === 'GET') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = find_teacher_class($pdo, (int) $t['id'], (int) $m[1]);
        if (!$c) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        $ov = class_overview($pdo, (int) $c['id']);
        respond(200, [
            'class' => ['id' => (int) $c['id'], 'name' => $c['name'], 'school_year' => $c['school_year'], 'archived' => (bool) $c['archived']],
            'students' => $ov['students'], 'topics' => $ov['topics'], 'median_xp' => $ov['median_xp'],
        ]);
    }
    if (\preg_match('#^/teacher/classes/(\d+)/export\.csv$#', $path, $m) && $method === 'GET') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $c = find_teacher_class($pdo, (int) $t['id'], (int) $m[1]);
        if (!$c) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        $ov = class_overview($pdo, (int) $c['id']);
        $rows = [];
        foreach ($ov['students'] as $s) {
            $topics = [];
            foreach ($s['topics'] as $tn => $tv) {
                $pct = $tv['total'] > 0 ? (int) \round(100 * $tv['ok'] / $tv['total']) : 0;
                $topics[] = $tn . ' ' . $pct . '%';
            }
            $exams = [];
            foreach ($s['exam_results'] as $er) {
                $exams[] = $er['title'] . ': ' . $er['score'] . '/' . $er['max_score'] . ' (' . $er['status'] . ')';
            }
            $rows[] = \array_map('Piton\\csv_safe', [
                $s['name'], $s['username'], $s['active'] ? 'igen' : 'nem', $s['xp'], $s['solved_count'],
                $s['last_position'] ?? '', $s['last_seen'] ?? '',
                \implode(' | ', $exams), \implode(' | ', $topics),
                $s['lagging'] ? 'IGEN: ' . $s['lagging_reason'] : '',
            ]);
        }
        respond_csv('pitonpont-' . \preg_replace('/[^a-z0-9]+/i', '-', accent_fold($c['name'])) . '.csv',
            ['Név', 'Felhasználónév', 'Aktív', 'XP', 'Megoldott feladatok', 'Utolsó pozíció', 'Utolsó aktivitás', 'Számonkérések', 'Témák', 'Lemaradt'], $rows);
    }
    if (\preg_match('#^/teacher/students/(\d+)/(reset-password|active|move)$#', $path, $m) && $method === 'POST') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $st = teacher_owns_student($pdo, (int) $t['id'], (int) $m[1]);
        if (!$st) {
            throw new HttpError(404, 'student_not_found', 'Nincs ilyen diákod.');
        }
        if ($m[2] === 'reset-password') {
            $temp = reset_student_password($pdo, (int) $st['id']);
            audit($pdo, (int) $t['id'], 'student_password_reset', ['student_id' => (int) $st['id']]);
            respond(200, ['ok' => true, 'id' => (int) $st['id'], 'name' => $st['display_name'], 'username' => $st['username'], 'temp_password' => $temp]);
        }
        if ($m[2] === 'active') {
            $active = !empty($body['active']);
            $pdo->prepare('UPDATE users SET active = ? WHERE id = ?')->execute([$active ? 1 : 0, (int) $st['id']]);
            audit($pdo, (int) $t['id'], $active ? 'student_enabled' : 'student_disabled', ['student_id' => (int) $st['id']]);
            respond(200, ['ok' => true, 'active' => $active]);
        }
        $classId = (int) ($body['class_id'] ?? 0);
        $target = find_teacher_class($pdo, (int) $t['id'], $classId);
        if (!$target) {
            throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
        }
        $pdo->prepare('UPDATE users SET class_id = ? WHERE id = ?')->execute([$classId, (int) $st['id']]);
        audit($pdo, (int) $t['id'], 'student_moved', ['student_id' => (int) $st['id'], 'class_id' => $classId]);
        respond(200, ['ok' => true, 'class_id' => $classId]);
    }

    // ---------- Tanár: számonkérések ----------
    if ($method === 'GET' && $path === '/teacher/exams') {
        $t = require_role($pdo, ['teacher', 'admin']);
        respond(200, ['exams' => exam_list_for_teacher($pdo, $t), 'templates' => template_list_public()]);
    }
    if ($method === 'POST' && $path === '/teacher/exams') {
        $t = require_role($pdo, ['teacher', 'admin']);
        respond(201, ['exam' => exam_public(exam_create($pdo, $t, $body))]);
    }
    if (\preg_match('#^/teacher/exams/(\d+)$#', $path, $m) && $method === 'GET') {
        $t = require_role($pdo, ['teacher', 'admin']);
        respond(200, exam_report($pdo, $t, (int) $m[1]));
    }
    if (\preg_match('#^/teacher/exams/(\d+)/(publish|close|open)$#', $path, $m) && $method === 'POST') {
        $t = require_role($pdo, ['teacher', 'admin']);
        if ($m[2] === 'publish') {
            respond(200, ['exam' => exam_set_results($pdo, $t, (int) $m[1], !empty($body['results_visible']))]);
        }
        respond(200, ['exam' => $m[2] === 'close' ? exam_close($pdo, $t, (int) $m[1]) : exam_open($pdo, $t, (int) $m[1])]);
    }
    if (\preg_match('#^/teacher/exams/(\d+)/export\.csv$#', $path, $m) && $method === 'GET') {
        $t = require_role($pdo, ['teacher', 'admin']);
        $rep = exam_report($pdo, $t, (int) $m[1]);
        $rows = [];
        foreach ($rep['sessions'] as $s) {
            $counts = [];
            foreach ($s['events'] as $e) {
                $counts[$e['type']] = ($counts[$e['type']] ?? 0) + 1;
            }
            $ev = [];
            foreach ($counts as $k => $v) {
                $ev[] = $k . ':' . $v;
            }
            $rows[] = \array_map('Piton\\csv_safe', [
                $s['name'], $s['username'], $s['group'], $s['status'], $s['score'], $s['max_score'],
                $s['focus_events'], $s['flagged'] ? 'IGEN' : 'nem', $s['started_at'], $s['finished_at'] ?? '', \implode(' ', $ev),
            ]);
        }
        respond_csv('szamonkeres-' . (int) $m[1] . '.csv',
            ['Név', 'Felhasználónév', 'Csoport', 'Állapot', 'Pont', 'Max pont', 'Fókuszvesztés', 'Jelölve', 'Kezdés', 'Befejezés', 'Események'], $rows);
    }

    // ---------- Diák: haladás ----------
    if (\in_array($path, ['/student/progress'], true)) {
        $u = require_role($pdo, ['student']);
        if ($method === 'GET') {
            $stmt = $pdo->prepare('SELECT * FROM progress WHERE user_id = ?');
            $stmt->execute([(int) $u['id']]);
            $row = $stmt->fetch();
            if (!$row) {
                respond(200, ['data' => null, 'updated_at' => null]);
            }
            respond(200, ['data' => $row['data'] ? \json_decode((string) $row['data'], true) : null, 'updated_at' => $row['updated_at']]);
        }
        if ($method === 'PUT') {
            $data = $body['data'] ?? null;
            if (!\is_array($data)) {
                throw new HttpError(400, 'bad_data', 'Hiányzik a haladás adat.');
            }
            // Témakörök szűrése és normalizálása a tanári összesítéshez.
            $topics = [];
            if (isset($data['topics']) && \is_array($data['topics'])) {
                foreach ($data['topics'] as $tn => $tv) {
                    if (\count($topics) >= 40) {
                        break;
                    }
                    if (!\is_array($tv)) {
                        continue;
                    }
                    $topics[\mb_substr((string) $tn, 0, 60)] = [
                        'ok' => \max(0, (int) ($tv['ok'] ?? 0)),
                        'total' => \max(0, (int) ($tv['total'] ?? 0)),
                    ];
                }
            }
            $data['topics'] = $topics;
            $json = \json_encode($data, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES);
            if ($json === false || \strlen($json) > 200000) {
                throw new HttpError(413, 'too_large', 'A haladás adat túl nagy.');
            }
            $xp = \max(0, \min(10000000, (int) ($data['xp'] ?? 0)));
            $solved = isset($data['solved']) && \is_array($data['solved']) ? \count($data['solved']) : 0;
            $pos = '';
            if (isset($data['last_position'])) {
                if (\is_array($data['last_position'])) {
                    $pos = \implode(' · ', \array_map(static fn($x) => \is_scalar($x) ? (string) $x : '', $data['last_position']));
                } else {
                    $pos = (string) $data['last_position'];
                }
            }
            $pos = \mb_substr(\trim($pos), 0, 160);
            $now = now();
            $stmt = $pdo->prepare('SELECT user_id FROM progress WHERE user_id = ?');
            $stmt->execute([(int) $u['id']]);
            if ($stmt->fetchColumn()) {
                $pdo->prepare('UPDATE progress SET xp = ?, solved_count = ?, last_position = ?, last_seen = ?, data = ?, updated_at = ? WHERE user_id = ?')
                    ->execute([$xp, $solved, $pos, $now, $json, $now, (int) $u['id']]);
            } else {
                $pdo->prepare('INSERT INTO progress (user_id, xp, solved_count, last_position, last_seen, data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
                    ->execute([(int) $u['id'], $xp, $solved, $pos, $now, $json, $now]);
            }
            respond(200, ['ok' => true, 'saved_at' => $now]);
        }
    }

    // ---------- Diák: gyakorlás ----------
    if ($method === 'GET' && $path === '/student/practice/next') {
        $u = require_role($pdo, ['student']);
        $topic = \substr(\trim((string) ($_GET['topic'] ?? '')), 0, 60);
        $rec = practice_recommend(practice_history($pdo, (int) $u['id'], $topic), $topic);
        respond(200, ['recommendation' => $rec]);
    }
    if ($method === 'POST' && $path === '/student/practice/attempt') {
        $u = require_role($pdo, ['student']);
        $rec = practice_record($pdo, (int) $u['id'], $body);
        respond(200, ['ok' => true, 'recommendation' => $rec]);
    }

    // ---------- Diák: számonkérés ----------
    if ($method === 'GET' && $path === '/student/exams') {
        $u = require_role($pdo, ['student']);
        respond(200, ['exams' => exam_list_for_student($pdo, $u)]);
    }
    if (\preg_match('#^/student/exams/(\d+)/start$#', $path, $m) && $method === 'POST') {
        $u = require_role($pdo, ['student']);
        respond(200, exam_start($pdo, $u, (int) $m[1], (string) ($body['device_id'] ?? '')));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)$#', $path, $m) && $method === 'GET') {
        $u = require_role($pdo, ['student']);
        $s = exam_load_for_student($pdo, $u, (int) $m[1]);
        $s = exam_sync($pdo, (int) $s['id']);
        respond(200, exam_state_payload($pdo, $s));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)/answer$#', $path, $m) && $method === 'POST') {
        $u = require_role($pdo, ['student']);
        respond(200, exam_answer($pdo, $u, (int) $m[1], (int) ($body['idx'] ?? -1), $body['answer'] ?? null));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)/heartbeat$#', $path, $m) && $method === 'POST') {
        $u = require_role($pdo, ['student']);
        respond(200, exam_heartbeat($pdo, $u, (int) $m[1], (string) ($body['device_id'] ?? '')));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)/event$#', $path, $m) && $method === 'POST') {
        $u = require_role($pdo, ['student']);
        respond(200, exam_event($pdo, $u, (int) $m[1], (string) ($body['type'] ?? '')));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)/finish$#', $path, $m) && $method === 'POST') {
        $u = require_role($pdo, ['student']);
        respond(200, exam_finish($pdo, $u, (int) $m[1]));
    }
    if (\preg_match('#^/student/exams/sessions/(\d+)/result$#', $path, $m) && $method === 'GET') {
        $u = require_role($pdo, ['student']);
        respond(200, ['result' => exam_result($pdo, $u, (int) $m[1])]);
    }

    throw new HttpError(404, 'not_found', 'Nincs ilyen API végpont.');
}

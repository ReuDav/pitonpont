<?php
/* PitonPont backend – fiókok, osztályok, tanári műveletek. */
declare(strict_types=1);

namespace Piton;

const USERNAME_MAX = 24;

function accent_fold(string $s): string
{
    static $map = [
        'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ö' => 'o', 'ő' => 'o', 'ú' => 'u', 'ü' => 'u', 'ű' => 'u',
        'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ö' => 'o', 'Ő' => 'o', 'Ú' => 'u', 'Ü' => 'u', 'Ű' => 'u',
        'ä' => 'a', 'Ä' => 'a', 'ß' => 'ss', 'ç' => 'c', 'ñ' => 'n',
        'à' => 'a', 'è' => 'e', 'ì' => 'i', 'ò' => 'o', 'ù' => 'u', 'â' => 'a', 'ê' => 'e', 'î' => 'i', 'ô' => 'o', 'û' => 'u',
    ];
    $s = \strtr($s, $map);
    $s = \mb_strtolower($s, 'UTF-8');
    $s = \preg_replace('/[^a-z0-9]+/', '', $s) ?? '';
    return $s;
}

/* Felhasználónév: ékezet nélküli, ütközés esetén számmal. */
function username_generate(\PDO $pdo, string $name): string
{
    $base = accent_fold($name);
    if ($base === '') {
        $base = 'diak';
    }
    $base = \substr($base, 0, USERNAME_MAX);
    $candidate = $base;
    $n = 1;
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
    while (true) {
        $stmt->execute([$candidate]);
        if ((int) $stmt->fetchColumn() === 0) {
            return $candidate;
        }
        $n++;
        $suffix = (string) $n;
        $candidate = \substr($base, 0, USERNAME_MAX - \strlen($suffix)) . $suffix;
    }
}

/* Olvasható, egyszer használatos ideiglenes jelszó (nincs benne könnyen összekeveredő karakter). */
function temp_password_generate(): string
{
    $abc = 'abcdefghjkmnpqrstuvwxyz';
    $digits = '23456789';
    for ($proba = 0; $proba < 50; $proba++) {
        $pw = '';
        for ($i = 0; $i < 7; $i++) {
            $pw .= $abc[\random_int(0, \strlen($abc) - 1)];
        }
        $pw .= $digits[\random_int(0, \strlen($digits) - 1)];
        $pw .= $digits[\random_int(0, \strlen($digits) - 1)];
        if (count(password_errors($pw, 'x', 'y')) === 0) {
            return $pw;
        }
    }
    return 'p' . \bin2hex(\random_bytes(5)) . '7';
}

function find_teacher_class(\PDO $pdo, int $teacherId, int $classId): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM classes WHERE id = ? AND teacher_id = ?');
    $stmt->execute([$classId, $teacherId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function ensure_class(\PDO $pdo, int $teacherId, string $name, string $schoolYear = ''): array
{
    $name = \trim($name);
    if ($name === '') {
        throw new HttpError(400, 'missing', 'Add meg az osztály nevét.');
    }
    if (\mb_strlen($name) > 100) {
        throw new HttpError(400, 'too_long', 'Az osztály neve legfeljebb 100 karakter lehet.');
    }
    $stmt = $pdo->prepare('SELECT * FROM classes WHERE teacher_id = ? AND name = ? AND school_year = ?');
    $stmt->execute([$teacherId, $name, $schoolYear]);
    $row = $stmt->fetch();
    if ($row) {
        return $row;
    }
    $stmt = $pdo->prepare('INSERT INTO classes (teacher_id, name, school_year, archived, created_at) VALUES (?, ?, ?, 0, ?)');
    $stmt->execute([$teacherId, $name, $schoolYear, now()]);
    $id = (int) $pdo->lastInsertId();
    $stmt = $pdo->prepare('SELECT * FROM classes WHERE id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch();
}

function create_student(\PDO $pdo, int $classId, string $name): array
{
    $name = \trim($name);
    if ($name === '') {
        throw new HttpError(400, 'missing', 'Hiányzik a diák neve.');
    }
    if (\mb_strlen($name) > 80) {
        $name = \mb_substr($name, 0, 80);
    }
    $username = username_generate($pdo, $name);
    $temp = temp_password_generate();
    $stmt = $pdo->prepare('INSERT INTO users (username, display_name, role, password_hash, must_change_password, active, class_id, created_at) VALUES (?, ?, ?, ?, 1, 1, ?, ?)');
    $stmt->execute([$username, $name, 'student', hash_password($temp), $classId, now()]);
    return [
        'id' => (int) $pdo->lastInsertId(),
        'name' => $name,
        'username' => $username,
        'temp_password' => $temp,
    ];
}

/* Tömeges felvétel: soronként "Név" vagy "Név;Osztály" / "Név,Osztály" (vesszős CSV is).
   A fejlécsort (név/osztály) kihagyja. */
function parse_student_list(string $text): array
{
    $rows = [];
    $lines = \preg_split('/\r\n|\r|\n/', $text) ?: [];
    foreach ($lines as $line) {
        $line = \trim($line);
        if ($line === '') {
            continue;
        }
        $line = \preg_replace('/^\xEF\xBB\xBF/', '', $line) ?? $line;
        $sep = \strpos($line, ';') !== false ? ';' : (\strpos($line, ',') !== false ? ',' : null);
        $name = $line;
        $className = '';
        if ($sep !== null) {
            $parts = \array_map(static fn($p) => \trim($p, " \t\"'"), \explode($sep, $line));
            $name = $parts[0] ?? '';
            $className = $parts[1] ?? '';
        }
        $low = \mb_strtolower($name);
        if ($low === 'név' || $low === 'nev' || $low === 'name' || $low === 'tanuló' || $low === 'tanulo') {
            continue;
        }
        if ($name === '') {
            continue;
        }
        $rows[] = ['name' => $name, 'class' => $className];
    }
    return $rows;
}

/* Tanár: osztály diákjainak listája (jelszó nélkül). */
function class_students(\PDO $pdo, int $classId): array
{
    $stmt = $pdo->prepare('SELECT id, username, display_name, active, must_change_password, last_login_at, created_at FROM users WHERE class_id = ? AND role = ? ORDER BY display_name');
    $stmt->execute([$classId, 'student']);
    return \array_map(static fn($r) => [
        'id' => (int) $r['id'],
        'username' => $r['username'],
        'name' => $r['display_name'],
        'active' => (bool) $r['active'],
        'must_change_password' => (bool) $r['must_change_password'],
        'last_login_at' => $r['last_login_at'],
        'created_at' => $r['created_at'],
    ], $stmt->fetchAll());
}

function teacher_owns_student(\PDO $pdo, int $teacherId, int $studentId): ?array
{
    $stmt = $pdo->prepare('SELECT u.* FROM users u JOIN classes c ON c.id = u.class_id WHERE u.id = ? AND u.role = ? AND c.teacher_id = ?');
    $stmt->execute([$studentId, 'student', $teacherId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

/* Tanár: diák jelszavának visszaállítása új ideiglenes jelszóra. */
function reset_student_password(\PDO $pdo, int $studentId): string
{
    $temp = temp_password_generate();
    $stmt = $pdo->prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ? AND role = ?');
    $stmt->execute([hash_password($temp), $studentId, 'student']);
    return $temp;
}

/* Tanár: osztály áttekintése (ki hol tart, ki maradt le, témánkénti összesítés). */
function class_overview(\PDO $pdo, int $classId): array
{
    $students = class_students($pdo, $classId);
    $stmt = $pdo->prepare('SELECT p.* FROM progress p JOIN users u ON u.id = p.user_id WHERE u.class_id = ? AND u.role = ?');
    $stmt->execute([$classId, 'student']);
    $progress = [];
    foreach ($stmt->fetchAll() as $row) {
        $progress[(int) $row['user_id']] = $row;
    }
    $stmt = $pdo->prepare('SELECT es.student_id, es.score, es.max_score, es.status, es.finished_at, e.title, e.id AS exam_id FROM exam_sessions es JOIN exams e ON e.id = es.exam_id JOIN users u ON u.id = es.student_id WHERE u.class_id = ? AND u.role = ? ORDER BY e.id, es.student_id');
    $stmt->execute([$classId, 'student']);
    $examsByStudent = [];
    foreach ($stmt->fetchAll() as $row) {
        $sid = (int) $row['student_id'];
        $examsByStudent[$sid][] = [
            'exam_id' => (int) $row['exam_id'],
            'title' => $row['title'],
            'score' => (float) $row['score'],
            'max_score' => (float) $row['max_score'],
            'status' => $row['status'],
            'finished_at' => $row['finished_at'],
        ];
    }
    $xps = [];
    $topicAgg = [];
    $rows = [];
    foreach ($students as &$s) {
        $p = $progress[$s['id']] ?? null;
        $xp = $p ? (int) $p['xp'] : 0;
        $xps[] = $xp;
        $data = [];
        if ($p && $p['data']) {
            $decoded = \json_decode((string) $p['data'], true);
            if (\is_array($decoded)) {
                $data = $decoded;
            }
        }
        $topics = [];
        if (isset($data['topics']) && \is_array($data['topics'])) {
            foreach ($data['topics'] as $tname => $tv) {
                if (!\is_array($tv)) {
                    continue;
                }
                $ok = (int) ($tv['ok'] ?? 0);
                $total = (int) ($tv['total'] ?? 0);
                $topics[(string) $tname] = ['ok' => $ok, 'total' => $total];
                if (!isset($topicAgg[(string) $tname])) {
                    $topicAgg[(string) $tname] = ['ok' => 0, 'total' => 0, 'students' => 0];
                }
                $topicAgg[(string) $tname]['ok'] += $ok;
                $topicAgg[(string) $tname]['total'] += $total;
                $topicAgg[(string) $tname]['students']++;
            }
        }
        $s['xp'] = $xp;
        $s['solved_count'] = $p ? (int) $p['solved_count'] : 0;
        $s['last_position'] = $p['last_position'] ?? null;
        $s['last_seen'] = $p['last_seen'] ?? null;
        $s['topics'] = $topics;
        $s['exam_results'] = $examsByStudent[$s['id']] ?? [];
        $rows[] = $s;
    }
    unset($s);
    // Ki maradt le: az osztály medián XP-je alatt a fele, vagy 7 napja nem volt aktív.
    $median = 0;
    if ($xps) {
        \sort($xps);
        $mid = \intdiv(\count($xps), 2);
        $median = \count($xps) % 2 ? $xps[$mid] : (int) (($xps[$mid - 1] + $xps[$mid]) / 2);
    }
    $weekAgo = \gmdate('Y-m-d H:i:s', \time() - 7 * 86400);
    foreach ($rows as &$r) {
        $reasons = [];
        if ($median > 0 && $r['xp'] < $median * 0.5) {
            $reasons[] = 'Az osztályátlag fele alatt van';
        }
        if (!$r['last_seen'] || $r['last_seen'] < $weekAgo) {
            $reasons[] = 'Egy hete nem volt aktív';
        }
        $r['lagging'] = \count($reasons) > 0;
        $r['lagging_reason'] = \implode('; ', $reasons);
    }
    unset($r);
    $topicsOut = [];
    foreach ($topicAgg as $name => $v) {
        $topicsOut[] = [
            'topic' => $name,
            'ok' => $v['ok'],
            'total' => $v['total'],
            'percent' => $v['total'] > 0 ? (int) \round(100 * $v['ok'] / $v['total']) : 0,
            'students' => $v['students'],
        ];
    }
    \usort($topicsOut, static fn($a, $b) => $b['percent'] <=> $a['percent'] ?: \strcmp($a['topic'], $b['topic']));
    return ['students' => $rows, 'topics' => $topicsOut, 'median_xp' => $median];
}

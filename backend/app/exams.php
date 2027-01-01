<?php
/* PitonPont backend – számonkérés: feladatsor-generálás, munkamenet, értékelés,
   időkorlát, fókusz-napló, eszközkötés. Minden értékelés szerveroldalon történik. */
declare(strict_types=1);

namespace Piton;

const EXAM_HEARTBEAT_STALE = 90;   // másodperc: ennél régebbi szívverés után új eszköz átveheti
const EXAM_FOCUS_TYPES = ['blur', 'visibility_hidden'];
const EXAM_EVENT_TYPES = ['blur', 'visibility_hidden', 'visibility_visible', 'copy_attempt', 'paste_attempt', 'contextmenu_attempt', 'resize', 'offline'];

function exam_config_normalize(array $in): array
{
    $templates = \array_keys(exam_templates());
    $chosen = [];
    if (isset($in['templates']) && \is_array($in['templates'])) {
        foreach ($in['templates'] as $t) {
            if (\in_array((string) $t, $templates, true)) {
                $chosen[] = (string) $t;
            }
        }
    }
    if (!$chosen) {
        $chosen = $templates;
    }
    $policy = \in_array($in['focus_policy'] ?? '', ['log', 'warn', 'close'], true) ? $in['focus_policy'] : 'warn';
    return [
        'question_count' => \max(1, \min(30, (int) ($in['question_count'] ?? 8))),
        'minutes' => \max(1, \min(180, (int) ($in['minutes'] ?? 15))),
        'per_question_seconds' => \max(0, \min(600, (int) ($in['per_question_seconds'] ?? 60))),
        'allow_back' => !empty($in['allow_back']),
        'focus_policy' => $policy,
        'focus_limit' => \max(1, \min(10, (int) ($in['focus_limit'] ?? 3))),
        'templates' => $chosen,
    ];
}

function exam_create(\PDO $pdo, array $teacher, array $data): array
{
    $classId = (int) ($data['class_id'] ?? 0);
    $class = find_teacher_class($pdo, (int) $teacher['id'], $classId);
    if (!$class) {
        throw new HttpError(404, 'class_not_found', 'Nincs ilyen osztályod.');
    }
    $title = \trim((string) ($data['title'] ?? ''));
    if ($title === '') {
        throw new HttpError(400, 'missing', 'Add meg a számonkérés címét.');
    }
    if (\mb_strlen($title) > 160) {
        $title = \mb_substr($title, 0, 160);
    }
    $config = exam_config_normalize($data);
    $stmt = $pdo->prepare('INSERT INTO exams (teacher_id, class_id, title, config, status, results_visible, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)');
    $stmt->execute([(int) $teacher['id'], $classId, $title, \json_encode($config, \JSON_UNESCAPED_UNICODE), 'open', now()]);
    $id = (int) $pdo->lastInsertId();
    audit($pdo, (int) $teacher['id'], 'exam_created', ['exam_id' => $id, 'class_id' => $classId]);
    return exam_get($pdo, $teacher, $id);
}

function exam_get(\PDO $pdo, array $teacher, int $examId): array
{
    $stmt = $pdo->prepare('SELECT e.*, c.name AS class_name FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ? AND c.teacher_id = ?');
    $stmt->execute([$examId, (int) $teacher['id']]);
    $row = $stmt->fetch();
    if (!$row) {
        throw new HttpError(404, 'exam_not_found', 'Nincs ilyen számonkérésed.');
    }
    return $row;
}

function exam_public(array $e): array
{
    $cfg = \json_decode((string) $e['config'], true) ?: [];
    return [
        'id' => (int) $e['id'],
        'class_id' => (int) $e['class_id'],
        'class_name' => $e['class_name'] ?? null,
        'title' => $e['title'],
        'status' => $e['status'],
        'results_visible' => (bool) $e['results_visible'],
        'created_at' => $e['created_at'],
        'config' => exam_config_normalize($cfg),
    ];
}

function exam_generate_questions(array $config, int $seed, string $group): array
{
    $templates = exam_templates();
    $ids = $config['templates'];
    $n = \count($ids);
    $offset = \ord($group) - 65;
    $out = [];
    for ($i = 0; $i < $config['question_count']; $i++) {
        $tid = $ids[($i + $offset) % $n];
        $qseed = ($seed + $i * 7919 + $offset * 104729) & 0x7fffffff;
        $q = $templates[$tid]['generate']($qseed);
        $out[] = [
            'idx' => $i,
            'template' => $tid,
            'prompt' => $q['prompt'],
            'code' => $q['code'] ?? null,
            'options' => $q['options'] ?? [],
            'answer' => (string) $q['answer'],
            'answer_type' => $q['answer_type'],
            'points' => (float) $q['points'],
            'misconception' => $q['misconception'] ?? '',
        ];
    }
    return $out;
}

function exam_load_session(\PDO $pdo, int $sessionId): ?array
{
    $stmt = $pdo->prepare('SELECT es.*, e.title, e.config, e.status AS exam_status, e.results_visible, e.class_id, e.teacher_id FROM exam_sessions es JOIN exams e ON e.id = es.exam_id WHERE es.id = ?');
    $stmt->execute([$sessionId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function exam_load_for_student(\PDO $pdo, array $user, int $sessionId): array
{
    $s = exam_load_session($pdo, $sessionId);
    if (!$s || (int) $s['student_id'] !== (int) $user['id']) {
        throw new HttpError(404, 'session_not_found', 'Nincs ilyen számonkérés-munkamenet.');
    }
    return $s;
}

function exam_questions(\PDO $pdo, int $sessionId): array
{
    $stmt = $pdo->prepare('SELECT * FROM exam_questions WHERE session_id = ? ORDER BY idx');
    $stmt->execute([$sessionId]);
    return $stmt->fetchAll();
}

function exam_finalize(\PDO $pdo, int $sessionId, string $status = 'finished'): void
{
    $stmt = $pdo->prepare('SELECT COALESCE(SUM(earned), 0) FROM exam_questions WHERE session_id = ?');
    $stmt->execute([$sessionId]);
    $score = (float) $stmt->fetchColumn();
    $stmt = $pdo->prepare('SELECT COALESCE(SUM(points), 0) FROM exam_questions WHERE session_id = ?');
    $stmt->execute([$sessionId]);
    $max = (float) $stmt->fetchColumn();
    $stmt = $pdo->prepare('UPDATE exam_sessions SET status = ?, finished_at = ?, score = ?, max_score = ? WHERE id = ? AND status = ?');
    $stmt->execute([$status, now(), $score, $max, $sessionId, 'in_progress']);
}

function exam_result_data(\PDO $pdo, array $session): array
{
    $qs = exam_questions($pdo, (int) $session['id']);
    $answers = [];
    $correct = 0;
    foreach ($qs as $q) {
        if ((int) $q['is_correct'] === 1) {
            $correct++;
        }
        $answers[] = [
            'idx' => (int) $q['idx'],
            'points' => (float) $q['points'],
            'earned' => $q['earned'] !== null ? (float) $q['earned'] : 0.0,
            'is_correct' => $q['is_correct'] !== null ? (bool) $q['is_correct'] : false,
            'answered' => $q['answered_at'] !== null,
        ];
    }
    $max = (float) $session['max_score'];
    return [
        'session_id' => (int) $session['id'],
        'exam_id' => (int) $session['exam_id'],
        'title' => $session['title'] ?? '',
        'status' => $session['status'],
        'score' => (float) $session['score'],
        'max_score' => $max,
        'percent' => $max > 0 ? (int) \round(100 * (float) $session['score'] / $max) : 0,
        'correct_count' => $correct,
        'total' => \count($qs),
        'finished_at' => $session['finished_at'],
        'answers' => $answers,
    ];
}

/* Belső állapot: lejárat és kérdésenkénti időkorlát kezelése. */
function exam_sync(\PDO $pdo, int $sessionId): array
{
    $s = exam_load_session($pdo, $sessionId);
    if (!$s) {
        throw new HttpError(404, 'session_not_found', 'Nincs ilyen számonkérés-munkamenet.');
    }
    if ($s['status'] !== 'in_progress') {
        return $s;
    }
    $now = \time();
    $expires = \strtotime($s['expires_at'] . ' UTC');
    if ($now >= $expires) {
        exam_finalize($pdo, $sessionId, 'finished');
        return exam_load_session($pdo, $sessionId);
    }
    $cfg = exam_config_normalize(\json_decode((string) $s['config'], true) ?: []);
    $perQ = $cfg['per_question_seconds'];
    if ($perQ > 0) {
        $guard = 0;
        while ($guard++ < 40) {
            $s = exam_load_session($pdo, $sessionId);
            if ($s['status'] !== 'in_progress') {
                break;
            }
            $qs = exam_questions($pdo, $sessionId);
            $idx = (int) $s['current_idx'];
            if ($idx >= \count($qs)) {
                exam_finalize($pdo, $sessionId, 'finished');
                break;
            }
            $q = $qs[$idx];
            if ($q['answered_at'] !== null) {
                exam_advance($pdo, $sessionId, $idx + 1, (int) $s['current_idx']);
                continue;
            }
            $qStart = \strtotime(($s['question_started_at'] ?? $s['started_at']) . ' UTC');
            if ($now - $qStart <= $perQ) {
                break;
            }
            // Lejárt a kérdés ideje: 0 pont, továbblépés.
            $pdo->prepare('UPDATE exam_questions SET answered_at = ?, given_answer = NULL, earned = 0, is_correct = 0 WHERE id = ?')
                ->execute([now(), $q['id']]);
            if ($idx + 1 >= \count($qs)) {
                exam_finalize($pdo, $sessionId, 'finished');
                break;
            }
            exam_advance($pdo, $sessionId, $idx + 1, (int) $s['current_idx']);
        }
    }
    return exam_load_session($pdo, $sessionId);
}

function exam_advance(\PDO $pdo, int $sessionId, int $nextIdx, int $expectedCurrent): void
{
    $stmt = $pdo->prepare('UPDATE exam_sessions SET current_idx = ?, question_started_at = ? WHERE id = ? AND current_idx = ? AND status = ?');
    $stmt->execute([$nextIdx, now(), $sessionId, $expectedCurrent, 'in_progress']);
}

function exam_state_payload(\PDO $pdo, array $session): array
{
    $cfg = exam_config_normalize(\json_decode((string) $session['config'], true) ?: []);
    $qs = exam_questions($pdo, (int) $session['id']);
    $now = \time();
    $expires = \strtotime($session['expires_at'] . ' UTC');
    $question = null;
    if ($session['status'] === 'in_progress') {
        $idx = (int) $session['current_idx'];
        if (isset($qs[$idx])) {
            $q = $qs[$idx];
            if ($q['answered_at'] === null) {
                $qStart = \strtotime(($session['question_started_at'] ?? $session['started_at']) . ' UTC');
                $question = [
                    'idx' => (int) $q['idx'],
                    'prompt' => $q['prompt'],
                    'code' => $q['code'],
                    'options' => $q['options'] !== null ? (\json_decode((string) $q['options'], true) ?: []) : [],
                    'answer_type' => $q['answer_type'],
                    'points' => (float) $q['points'],
                    'total' => \count($qs),
                    'seconds_left' => $cfg['per_question_seconds'] > 0 ? \max(0, $cfg['per_question_seconds'] - ($now - $qStart)) : null,
                ];
            }
        }
    }
    $finished = $session['status'] !== 'in_progress';
    return [
        'session' => [
            'id' => (int) $session['id'],
            'exam_id' => (int) $session['exam_id'],
            'title' => $session['title'],
            'status' => $session['status'],
            'group' => $session['group_label'],
            'current_idx' => (int) $session['current_idx'],
            'total' => \count($qs),
            'started_at' => $session['started_at'],
            'expires_at' => $session['expires_at'],
            'server_now' => \gmdate('Y-m-d H:i:s', $now),
            'remaining_seconds' => \max(0, $expires - $now),
            'per_question_seconds' => $cfg['per_question_seconds'],
            'allow_back' => $cfg['allow_back'],
            'focus_policy' => $cfg['focus_policy'],
            'focus_limit' => $cfg['focus_limit'],
            'focus_events' => (int) $session['focus_events'],
            'heartbeat_seconds' => 15,
        ],
        'question' => $question,
        'finished' => $finished,
        'result' => ($finished && (int) $session['results_visible']) ? exam_result_data($pdo, $session) : null,
    ];
}

function exam_log_event(\PDO $pdo, int $sessionId, string $type, string $details = ''): void
{
    $stmt = $pdo->prepare('INSERT INTO exam_events (session_id, type, at, ip, details) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$sessionId, $type, now(), client_ip(), $details !== '' ? \substr($details, 0, 255) : null]);
}

/* Diák: számonkérés indítása vagy folytatása. */
function exam_start(\PDO $pdo, array $user, int $examId, string $deviceId): array
{
    $stmt = $pdo->prepare('SELECT e.*, c.name AS class_name FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ?');
    $stmt->execute([$examId]);
    $exam = $stmt->fetch();
    if (!$exam) {
        throw new HttpError(404, 'exam_not_found', 'Nincs ilyen számonkérés.');
    }
    if ((int) $exam['class_id'] !== (int) $user['class_id']) {
        throw new HttpError(403, 'not_your_exam', 'Ez a számonkérés nem a te osztályodé.');
    }
    if ($exam['status'] !== 'open') {
        throw new HttpError(409, 'exam_closed', 'Ez a számonkérés le van zárva.');
    }
    $deviceId = \substr(\preg_replace('/[^A-Za-z0-9_-]/', '', $deviceId) ?? '', 0, 80);
    $stmt = $pdo->prepare('SELECT * FROM exam_sessions WHERE exam_id = ? AND student_id = ?');
    $stmt->execute([$examId, (int) $user['id']]);
    $session = $stmt->fetch();
    if ($session) {
        if ($session['status'] !== 'in_progress') {
            $session = exam_load_session($pdo, (int) $session['id']);
            return ['resumed' => true] + exam_state_payload($pdo, $session);
        }
        if ($deviceId !== '' && $session['device_id'] && $session['device_id'] !== $deviceId) {
            $last = \strtotime(($session['last_heartbeat'] ?? $session['started_at']) . ' UTC');
            if (\time() - $last <= EXAM_HEARTBEAT_STALE) {
                exam_log_event($pdo, (int) $session['id'], 'second_device', 'másik eszközről indított belépés');
                $pdo->prepare('UPDATE exam_sessions SET flagged = 1 WHERE id = ?')->execute([$session['id']]);
                audit($pdo, (int) $user['id'], 'exam_second_device', ['session_id' => (int) $session['id']]);
                throw new HttpError(409, 'other_device', 'Ezen a számonkérésen már egy másik eszközön dolgozol. Ha ez a te új eszközöd, várd meg, amíg az előző kapcsolat elnémul (kb. 1,5 perc), vagy szólj a tanárodnak.');
            }
            exam_log_event($pdo, (int) $session['id'], 'device_takeover', 'elavult szívverés után új eszköz');
            $pdo->prepare('UPDATE exam_sessions SET device_id = ?, flagged = 1, last_heartbeat = ? WHERE id = ?')
                ->execute([$deviceId, now(), $session['id']]);
            audit($pdo, (int) $user['id'], 'exam_device_takeover', ['session_id' => (int) $session['id']]);
        } elseif ($deviceId !== '' && !$session['device_id']) {
            $pdo->prepare('UPDATE exam_sessions SET device_id = ? WHERE id = ?')->execute([$deviceId, $session['id']]);
        }
        $pdo->prepare('UPDATE exam_sessions SET last_heartbeat = ? WHERE id = ?')->execute([now(), $session['id']]);
        $session = exam_sync($pdo, (int) $session['id']);
        return ['resumed' => true] + exam_state_payload($pdo, $session);
    }
    if (!$deviceId) {
        throw new HttpError(400, 'missing_device', 'Hiányzik az eszköz-azonosító.');
    }
    $cfg = exam_config_normalize(\json_decode((string) $exam['config'], true) ?: []);
    $group = ['A', 'B', 'C'][((int) $user['id'] + $examId) % 3];
    $seed = \random_int(1, 2000000000);
    $questions = exam_generate_questions($cfg, $seed, $group);
    $max = 0.0;
    foreach ($questions as $q) {
        $max += $q['points'];
    }
    $started = now();
    $expires = \gmdate('Y-m-d H:i:s', \time() + $cfg['minutes'] * 60);
    $pdo->prepare('INSERT INTO exam_sessions (exam_id, student_id, group_label, seed, device_id, started_at, expires_at, status, current_idx, question_started_at, last_heartbeat, heartbeats, score, max_score, focus_events, flagged) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, 0, ?, 0, 0)')
        ->execute([$examId, (int) $user['id'], $group, $seed, $deviceId, $started, $expires, 'in_progress', $started, $started, $max]);
    $sid = (int) $pdo->lastInsertId();
    $ins = $pdo->prepare('INSERT INTO exam_questions (session_id, idx, template, params, prompt, code, options, answer, answer_type, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    foreach ($questions as $q) {
        $ins->execute([
            $sid, $q['idx'], $q['template'], \json_encode(['seed' => $seed, 'group' => $group]), $q['prompt'], $q['code'],
            $q['options'] ? \json_encode($q['options'], \JSON_UNESCAPED_UNICODE) : null,
            $q['answer'], $q['answer_type'], $q['points'],
        ]);
    }
    audit($pdo, (int) $user['id'], 'exam_started', ['exam_id' => $examId, 'session_id' => $sid, 'group' => $group]);
    $session = exam_load_session($pdo, $sid);
    return ['resumed' => false] + exam_state_payload($pdo, $session);
}

function exam_answer(\PDO $pdo, array $user, int $sessionId, int $idx, mixed $answer): array
{
    $s = exam_load_for_student($pdo, $user, $sessionId);
    if ($s['status'] !== 'in_progress') {
        return ['saved' => false] + exam_state_payload($pdo, $s);
    }
    $s = exam_sync($pdo, $sessionId);
    if ($s['status'] !== 'in_progress') {
        return ['saved' => false] + exam_state_payload($pdo, $s);
    }
    $cfg = exam_config_normalize(\json_decode((string) $s['config'], true) ?: []);
    $qs = exam_questions($pdo, $sessionId);
    $current = (int) $s['current_idx'];
    if ($idx < 0 || $idx >= \count($qs)) {
        throw new HttpError(400, 'bad_index', 'Nincs ilyen kérdés.');
    }
    if ($idx > $current || ($idx < $current && !$cfg['allow_back'])) {
        throw new HttpError(409, 'wrong_index', 'Erre a kérdésre most nem lehet válaszolni.');
    }
    $q = $qs[$idx];
    $now = \time();
    $late = false;
    if ($idx === $current && $cfg['per_question_seconds'] > 0 && $q['answered_at'] === null) {
        $qStart = \strtotime(($s['question_started_at'] ?? $s['started_at']) . ' UTC');
        if ($now - $qStart > $cfg['per_question_seconds']) {
            $late = true;
        }
    }
    $correct = false;
    $earned = 0.0;
    $given = null;
    if (!$late) {
        if ($q['answer_type'] === 'choice') {
            if (!\is_int($answer) && !(\is_string($answer) && \preg_match('/^\d+$/', $answer))) {
                throw new HttpError(400, 'bad_answer', 'Válassz egy válaszlehetőséget.');
            }
            $given = (string) (int) $answer;
            $correct = $given === (string) $q['answer'];
        } else {
            $given = \mb_substr(\trim((string) $answer), 0, 200);
            $correct = normalize_text_answer($given) !== '' && normalize_text_answer($given) === normalize_text_answer((string) $q['answer']);
        }
        $earned = $correct ? (float) $q['points'] : 0.0;
    }
    $pdo->prepare('UPDATE exam_questions SET given_answer = ?, answered_at = ?, earned = ?, is_correct = ? WHERE id = ?')
        ->execute([$given, now(), $earned, $correct ? 1 : 0, $q['id']]);
    if ($idx === $current) {
        if ($idx + 1 >= \count($qs)) {
            exam_finalize($pdo, $sessionId, 'finished');
        } else {
            exam_advance($pdo, $sessionId, $idx + 1, $current);
        }
    }
    $s = exam_load_session($pdo, $sessionId);
    return ['saved' => true, 'late' => $late] + exam_state_payload($pdo, $s);
}

function exam_heartbeat(\PDO $pdo, array $user, int $sessionId, string $deviceId = ''): array
{
    $s = exam_load_for_student($pdo, $user, $sessionId);
    if ($s['status'] === 'in_progress') {
        $pdo->prepare('UPDATE exam_sessions SET last_heartbeat = ?, heartbeats = heartbeats + 1 WHERE id = ?')->execute([now(), $sessionId]);
        $s = exam_sync($pdo, $sessionId);
    }
    $now = \time();
    $expires = \strtotime($s['expires_at'] . ' UTC');
    return [
        'status' => $s['status'],
        'remaining_seconds' => \max(0, $expires - $now),
        'server_now' => \gmdate('Y-m-d H:i:s', $now),
        'focus_events' => (int) $s['focus_events'],
        'flagged' => (bool) $s['flagged'],
    ];
}

function exam_event(\PDO $pdo, array $user, int $sessionId, string $type): array
{
    if (!\in_array($type, EXAM_EVENT_TYPES, true)) {
        throw new HttpError(400, 'bad_event', 'Ismeretlen eseménytípus.');
    }
    $s = exam_load_for_student($pdo, $user, $sessionId);
    if ($s['status'] !== 'in_progress') {
        return ['logged' => true, 'status' => $s['status'], 'focus_events' => (int) $s['focus_events'], 'closed' => true, 'warning' => false];
    }
    exam_log_event($pdo, $sessionId, $type);
    $focus = \in_array($type, EXAM_FOCUS_TYPES, true);
    if (!$focus) {
        return ['logged' => true, 'status' => 'in_progress', 'focus_events' => (int) $s['focus_events'], 'closed' => false, 'warning' => false];
    }
    $cfg = exam_config_normalize(\json_decode((string) $s['config'], true) ?: []);
    $count = (int) $s['focus_events'] + 1;
    $pdo->prepare('UPDATE exam_sessions SET focus_events = ? WHERE id = ?')->execute([$count, $sessionId]);
    $closed = false;
    $warning = false;
    if ($cfg['focus_policy'] === 'close' && $count >= $cfg['focus_limit']) {
        exam_finalize($pdo, $sessionId, 'auto_closed');
        $closed = true;
    } elseif ($cfg['focus_policy'] === 'warn') {
        $warning = true;
    }
    audit($pdo, (int) $user['id'], 'exam_focus', ['session_id' => $sessionId, 'count' => $count, 'policy' => $cfg['focus_policy']]);
    return [
        'logged' => true,
        'status' => $closed ? 'auto_closed' : 'in_progress',
        'focus_events' => $count,
        'focus_limit' => $cfg['focus_limit'],
        'focus_policy' => $cfg['focus_policy'],
        'closed' => $closed,
        'warning' => $warning,
        'warning_text' => $warning ? ('Figyelem! Elhagytad a számonkérés fülét (' . $count . '/' . $cfg['focus_limit'] . '). A tanár látni fogja.') : '',
    ];
}

function exam_finish(\PDO $pdo, array $user, int $sessionId): array
{
    $s = exam_load_for_student($pdo, $user, $sessionId);
    if ($s['status'] === 'in_progress') {
        exam_finalize($pdo, $sessionId, 'finished');
        audit($pdo, (int) $user['id'], 'exam_finished', ['session_id' => $sessionId]);
    }
    $s = exam_load_session($pdo, $sessionId);
    $payload = ['finished' => true, 'results_visible' => (bool) $s['results_visible']];
    if ((int) $s['results_visible']) {
        $payload['result'] = exam_result_data($pdo, $s);
    }
    return $payload;
}

function exam_result(\PDO $pdo, array $user, int $sessionId): array
{
    $s = exam_load_for_student($pdo, $user, $sessionId);
    if ($s['status'] === 'in_progress') {
        throw new HttpError(409, 'not_finished', 'A számonkérés még nincs befejezve.');
    }
    if (!(int) $s['results_visible']) {
        throw new HttpError(403, 'results_hidden', 'Az eredményt a tanár még nem tette közzé.');
    }
    return exam_result_data($pdo, $s);
}

/* Diák: saját osztályának nyitott számonkérései és saját állapotuk. */
function exam_list_for_student(\PDO $pdo, array $user): array
{
    if ($user['class_id'] === null) {
        return [];
    }
    $stmt = $pdo->prepare('SELECT e.*, es.id AS session_id, es.status AS session_status, es.score, es.max_score, es.finished_at FROM exams e LEFT JOIN exam_sessions es ON es.exam_id = e.id AND es.student_id = ? WHERE e.class_id = ? AND e.status = ? ORDER BY e.id DESC');
    $stmt->execute([(int) $user['id'], (int) $user['class_id'], 'open']);
    $out = [];
    foreach ($stmt->fetchAll() as $r) {
        $cfg = exam_config_normalize(\json_decode((string) $r['config'], true) ?: []);
        $item = [
            'id' => (int) $r['id'],
            'title' => $r['title'],
            'config' => $cfg,
            'status' => $r['status'],
            'session_id' => $r['session_id'] !== null ? (int) $r['session_id'] : null,
            'session_status' => $r['session_status'],
            'results_visible' => (bool) $r['results_visible'],
        ];
        if ($r['session_id'] !== null && $r['session_status'] !== 'in_progress' && (int) $r['results_visible']) {
            $item['score'] = (float) $r['score'];
            $item['max_score'] = (float) $r['max_score'];
        }
        $out[] = $item;
    }
    return $out;
}

/* Tanár: riport az osztály összes munkamenetéről, eseményekkel. */
function exam_report(\PDO $pdo, array $teacher, int $examId): array
{
    $exam = exam_get($pdo, $teacher, $examId);
    $stmt = $pdo->prepare('SELECT es.*, u.display_name, u.username FROM exam_sessions es JOIN users u ON u.id = es.student_id WHERE es.exam_id = ? ORDER BY u.display_name');
    $stmt->execute([$examId]);
    $sessions = [];
    foreach ($stmt->fetchAll() as $s) {
        $stmt2 = $pdo->prepare('SELECT type, at, details FROM exam_events WHERE session_id = ? ORDER BY at, id');
        $stmt2->execute([$s['id']]);
        $events = $stmt2->fetchAll();
        $sessions[] = [
            'id' => (int) $s['id'],
            'student_id' => (int) $s['student_id'],
            'name' => $s['display_name'],
            'username' => $s['username'],
            'group' => $s['group_label'],
            'status' => $s['status'],
            'score' => (float) $s['score'],
            'max_score' => (float) $s['max_score'],
            'focus_events' => (int) $s['focus_events'],
            'flagged' => (bool) $s['flagged'],
            'heartbeats' => (int) $s['heartbeats'],
            'started_at' => $s['started_at'],
            'finished_at' => $s['finished_at'],
            'last_heartbeat' => $s['last_heartbeat'],
            'events' => \array_map(static fn($e) => ['type' => $e['type'], 'at' => $e['at'], 'details' => $e['details']], $events),
        ];
    }
    return ['exam' => exam_public($exam), 'sessions' => $sessions, 'templates' => template_list_public()];
}

function exam_set_results(\PDO $pdo, array $teacher, int $examId, bool $visible): array
{
    exam_get($pdo, $teacher, $examId);
    $pdo->prepare('UPDATE exams SET results_visible = ? WHERE id = ?')->execute([$visible ? 1 : 0, $examId]);
    audit($pdo, (int) $teacher['id'], 'exam_results_visibility', ['exam_id' => $examId, 'visible' => $visible]);
    return exam_public(exam_get($pdo, $teacher, $examId));
}

function exam_close(\PDO $pdo, array $teacher, int $examId): array
{
    exam_get($pdo, $teacher, $examId);
    $stmt = $pdo->prepare('SELECT id FROM exam_sessions WHERE exam_id = ? AND status = ?');
    $stmt->execute([$examId, 'in_progress']);
    foreach ($stmt->fetchAll() as $row) {
        exam_finalize($pdo, (int) $row['id'], 'finished');
    }
    $pdo->prepare('UPDATE exams SET status = ? WHERE id = ?')->execute(['closed', $examId]);
    audit($pdo, (int) $teacher['id'], 'exam_closed', ['exam_id' => $examId]);
    return exam_public(exam_get($pdo, $teacher, $examId));
}

function exam_open(\PDO $pdo, array $teacher, int $examId): array
{
    exam_get($pdo, $teacher, $examId);
    $pdo->prepare('UPDATE exams SET status = ? WHERE id = ?')->execute(['open', $examId]);
    return exam_public(exam_get($pdo, $teacher, $examId));
}

function exam_list_for_teacher(\PDO $pdo, array $teacher): array
{
    $stmt = $pdo->prepare('SELECT e.*, c.name AS class_name, (SELECT COUNT(*) FROM exam_sessions es WHERE es.exam_id = e.id) AS session_count FROM exams e JOIN classes c ON c.id = e.class_id WHERE c.teacher_id = ? ORDER BY e.id DESC');
    $stmt->execute([(int) $teacher['id']]);
    $out = [];
    foreach ($stmt->fetchAll() as $r) {
        $item = exam_public($r);
        $item['session_count'] = (int) $r['session_count'];
        $out[] = $item;
    }
    return $out;
}

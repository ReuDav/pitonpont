<?php
/* PitonPont backend – differenciáló gyakorlás: szint- és tévhit-alapú javaslat. */
declare(strict_types=1);

namespace Piton;

const PRACTICE_LEVEL_NAMES = [1 => 'Alap', 2 => 'Közép', 3 => 'Haladó'];

/* Tiszta javaslatfüggvény.
   $history: legfrissebb elöl, elemek: ['topic','level','misconception','correct','hints_used'].
   Visszaad: ['topic','level','level_name','target_misconception','reason','direction']. */
function practice_recommend(array $history, string $topic): array
{
    $topic = \trim($topic);
    $filtered = [];
    foreach ($history as $h) {
        if (isset($h['topic']) && $h['topic'] === $topic) {
            $filtered[] = $h;
        }
    }
    if (!$filtered) {
        $level = 1;
        return [
            'topic' => $topic,
            'level' => $level,
            'level_name' => PRACTICE_LEVEL_NAMES[$level],
            'target_misconception' => null,
            'reason' => 'Ebben a témában még nincs eredményed, kezdjük az alap szinttel.',
            'direction' => 'start',
        ];
    }
    $last = $filtered[0];
    $lastLevel = \max(1, \min(3, (int) ($last['level'] ?? 1)));
    $correct = !empty($last['correct']);
    $mis = isset($last['misconception']) && $last['misconception'] !== '' ? (string) $last['misconception'] : null;
    if ($correct) {
        $level = \min(3, $lastLevel + 1);
        $reason = $level > $lastLevel
            ? 'Jól ment a feladat, jöhet egy nehezebb ugyanebből a témából.'
            : 'Haladó szinten is jól megy, itt a legnehezebb feladatok következnek.';
        return [
            'topic' => $topic,
            'level' => $level,
            'level_name' => PRACTICE_LEVEL_NAMES[$level],
            'target_misconception' => null,
            'reason' => $reason,
            'direction' => 'up',
        ];
    }
    $hints = (int) ($last['hints_used'] ?? 0);
    if ($hints >= 3) {
        $level = \max(1, $lastLevel - 1);
        return [
            'topic' => $topic,
            'level' => $level,
            'level_name' => PRACTICE_LEVEL_NAMES[$level],
            'target_misconception' => null,
            'reason' => 'Nézzünk egy könnyebb feladatot ugyanebből a témából, aztán újra próbáljuk.',
            'direction' => 'down',
        ];
    }
    return [
        'topic' => $topic,
        'level' => $lastLevel,
        'level_name' => PRACTICE_LEVEL_NAMES[$lastLevel],
        'target_misconception' => $mis,
        'reason' => $mis
            ? 'Hibás válasz után ugyanarra a tévhitre (' . $mis . ') kapsz egy célzott gyakorlófeladatot.'
            : 'Hibás válasz után kapsz egy másik gyakorlófeladatot ugyanebből a témából.',
        'direction' => 'targeted',
    ];
}

function practice_history(\PDO $pdo, int $userId, string $topic, int $limit = 20): array
{
    $stmt = $pdo->prepare('SELECT topic, level, misconception, correct, hints_used FROM practice_attempts WHERE user_id = ? AND topic = ? ORDER BY id DESC LIMIT ' . (int) $limit);
    $stmt->execute([$userId, $topic]);
    $out = [];
    foreach ($stmt->fetchAll() as $r) {
        $out[] = [
            'topic' => $r['topic'],
            'level' => (int) $r['level'],
            'misconception' => $r['misconception'],
            'correct' => (bool) $r['correct'],
            'hints_used' => (int) $r['hints_used'],
        ];
    }
    return $out;
}

function practice_record(\PDO $pdo, int $userId, array $data): array
{
    $topic = \trim((string) ($data['topic'] ?? ''));
    $taskId = \trim((string) ($data['task_id'] ?? ''));
    if ($topic === '' || $taskId === '') {
        throw new HttpError(400, 'missing', 'Hiányzik a feladat vagy a témakör.');
    }
    $level = \max(1, \min(3, (int) ($data['level'] ?? 1)));
    $mis = \substr(\trim((string) ($data['misconception'] ?? '')), 0, 80);
    $correct = !empty($data['correct']);
    $hints = \max(0, \min(3, (int) ($data['hints_used'] ?? 0)));
    $stmt = $pdo->prepare('INSERT INTO practice_attempts (user_id, task_id, topic, misconception, level, correct, hints_used, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, \substr($taskId, 0, 80), \substr($topic, 0, 60), $mis, $level, $correct ? 1 : 0, $hints, now()]);
    return practice_recommend(practice_history($pdo, $userId, \substr($topic, 0, 60)), \substr($topic, 0, 60));
}

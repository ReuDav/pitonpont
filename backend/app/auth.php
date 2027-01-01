<?php
/* PitonPont backend – hitelesítés, session, CSRF, jelszószabályok, login-védelem. */
declare(strict_types=1);

namespace Piton;

const LOGIN_ABLAK = 900;          // 15 perc
const LOGIN_MAX_USER = 5;         // hibás próbálkozás / felhasználó + IP / ablak
const LOGIN_MAX_IP = 15;          // hibás próbálkozás / IP / ablak
const PASSZIV_IDO = 7200;         // session tétlenségi idő (másodperc)

function session_start_safe(): void
{
    if (\session_status() === \PHP_SESSION_ACTIVE) {
        return;
    }
    \session_name(cfg('SESSION_NAME', 'pitonpont_session'));
    \session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => cfg_bool('COOKIE_SECURE', true),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    \session_start();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = \bin2hex(\random_bytes(24));
    }
}

function csrf_token(): string
{
    session_start_safe();
    return (string) $_SESSION['csrf'];
}

function require_csrf(): void
{
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $have = $_SESSION['csrf'] ?? '';
    if ($have === '' || $sent === '' || !\hash_equals((string) $have, (string) $sent)) {
        throw new HttpError(403, 'csrf', 'Hiányzó vagy hibás CSRF token. Töltsd újra az oldalt.');
    }
}

/* ---------- Jelszószabályok ---------- */

function password_errors(string $pw, string $username, string $name): array
{
    $errors = [];
    if (\mb_strlen($pw) < 8) {
        $errors[] = 'A jelszó legalább 8 karakter legyen.';
    }
    if (\mb_strlen($pw) > 200) {
        $errors[] = 'A jelszó legfeljebb 200 karakter lehet.';
    }
    $low = \mb_strtolower($pw);
    if ($username !== '' && $low === \mb_strtolower($username)) {
        $errors[] = 'A jelszó ne egyezzen a felhasználónévvel.';
    }
    if ($name !== '' && $low === \mb_strtolower($name)) {
        $errors[] = 'A jelszó ne egyezzen a neveddel.';
    }
    $gyenge = ['jelszo123', 'jelszó123', 'password', 'password1', '12345678', '123456789', 'qwerty123', 'jelszo12', 'abc12345'];
    if (\in_array($low, $gyenge, true)) {
        $errors[] = 'Ez túl gyakori jelszó, válassz másikat.';
    }
    return $errors;
}

function hash_password(string $pw): string
{
    return \password_hash($pw, \PASSWORD_ARGON2ID);
}

/* ---------- Felhasználó ---------- */

function find_user(\PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function current_user(\PDO $pdo): ?array
{
    session_start_safe();
    if (empty($_SESSION['uid'])) {
        return null;
    }
    if (!empty($_SESSION['seen']) && (\time() - (int) $_SESSION['seen']) > PASSZIV_IDO) {
        $_SESSION = [];
        return null;
    }
    $user = find_user($pdo, (int) $_SESSION['uid']);
    if (!$user || !(int) $user['active']) {
        $_SESSION = [];
        return null;
    }
    $_SESSION['seen'] = \time();
    return $user;
}

function require_login(\PDO $pdo): array
{
    $user = current_user($pdo);
    if (!$user) {
        throw new HttpError(401, 'not_logged_in', 'Ehhez be kell jelentkezned.');
    }
    return $user;
}

/* Kötelező jelszócsere szerveroldali kikényszerítése: amíg nem változtatott,
   semmi mást nem érhet el. */
function require_active_account(\PDO $pdo): array
{
    $user = require_login($pdo);
    if ((int) $user['must_change_password']) {
        throw new HttpError(403, 'password_change_required', 'Első belépéskor meg kell változtatnod az ideiglenes jelszót.');
    }
    return $user;
}

function require_role(\PDO $pdo, array $roles): array
{
    $user = require_active_account($pdo);
    if (!\in_array($user['role'], $roles, true)) {
        throw new HttpError(403, 'forbidden', 'Ehhez nincs jogosultságod.');
    }
    return $user;
}

function user_public(array $u): array
{
    return [
        'id' => (int) $u['id'],
        'username' => $u['username'],
        'name' => $u['display_name'],
        'role' => $u['role'],
        'must_change_password' => (bool) $u['must_change_password'],
        'class_id' => $u['class_id'] !== null ? (int) $u['class_id'] : null,
    ];
}

/* ---------- Login-védelem ---------- */

function login_rate_check(\PDO $pdo, string $username, string $ip): void
{
    $since = \gmdate('Y-m-d H:i:s', \time() - LOGIN_ABLAK);
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE username = ? AND ip = ? AND success = 0 AND created_at >= ?');
    $stmt->execute([$username, $ip, $since]);
    $perUser = (int) $stmt->fetchColumn();
    if ($perUser >= LOGIN_MAX_USER) {
        throw new HttpError(429, 'rate_limited', 'Túl sok hibás próbálkozás. Várj 15 percet, és próbáld újra.');
    }
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND success = 0 AND created_at >= ?');
    $stmt->execute([$ip, $since]);
    if ((int) $stmt->fetchColumn() >= LOGIN_MAX_IP) {
        throw new HttpError(429, 'rate_limited', 'Túl sok hibás próbálkozás erről a címről. Várj 15 percet.');
    }
}

function login_attempt_log(\PDO $pdo, string $username, string $ip, bool $success): void
{
    $stmt = $pdo->prepare('INSERT INTO login_attempts (username, ip, success, created_at) VALUES (?, ?, ?, ?)');
    $stmt->execute([$username, $ip, $success ? 1 : 0, now()]);
    // Régi bejegyzések takarítása (1 napnál régebbiek).
    if (\random_int(1, 20) === 1) {
        $pdo->prepare('DELETE FROM login_attempts WHERE created_at < ?')->execute([\gmdate('Y-m-d H:i:s', \time() - 86400)]);
    }
}

function login_do(\PDO $pdo, string $username, string $password): array
{
    $username = \trim($username);
    if ($username === '' || $password === '') {
        throw new HttpError(400, 'missing', 'Add meg a felhasználónevet és a jelszót.');
    }
    $ip = client_ip();
    login_rate_check($pdo, $username, $ip);

    $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ?');
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    $ok = $user && \password_verify($password, $user['password_hash']);
    if ($ok && !(int) $user['active']) {
        login_attempt_log($pdo, $username, $ip, false);
        audit($pdo, (int) $user['id'], 'login_inactive', []);
        throw new HttpError(403, 'inactive', 'Ez a fiók le van tiltva. Szólj a tanárodnak.');
    }
    if (!$ok) {
        login_attempt_log($pdo, $username, $ip, false);
        audit($pdo, $user ? (int) $user['id'] : null, 'login_failed', ['username' => $username]);
        throw new HttpError(401, 'bad_login', 'Hibás felhasználónév vagy jelszó.');
    }
    // Argon2id paraméter frissítése, ha a régi hash elavult.
    if (\password_needs_rehash($user['password_hash'], \PASSWORD_ARGON2ID)) {
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([hash_password($password), $user['id']]);
    }
    login_attempt_log($pdo, $username, $ip, true);
    session_start_safe();
    \session_regenerate_id(true);
    $_SESSION['uid'] = (int) $user['id'];
    $_SESSION['seen'] = \time();
    $pdo->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')->execute([now(), $user['id']]);
    audit($pdo, (int) $user['id'], 'login', ['username' => $username]);
    return $user;
}

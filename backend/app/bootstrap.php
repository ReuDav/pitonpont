<?php
/* PitonPont backend – közös alap: konfiguráció, adatbázis, válasz, CORS, biztonsági fejlécek. */
declare(strict_types=1);

namespace Piton;

final class HttpError extends \RuntimeException
{
    public int $status;
    public string $hibaKod;
    /** @var array<string,mixed> */
    public array $extra;

    public function __construct(int $status, string $hibaKod, string $message, array $extra = [])
    {
        parent::__construct($message);
        $this->status = $status;
        $this->hibaKod = $hibaKod;
        $this->extra = $extra;
    }
}

function base_dir(): string
{
    return \dirname(__DIR__);
}

/* ---------- Konfiguráció (.env) ---------- */

function env_load(string $file): array
{
    $out = [];
    if (!\is_file($file)) {
        return $out;
    }
    foreach (\file($file, \FILE_IGNORE_NEW_LINES | \FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = \trim($line);
        if ($line === '' || $line[0] === '#') {
            continue;
        }
        $pos = \strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $k = \trim(\substr($line, 0, $pos));
        $v = \trim(\substr($line, $pos + 1));
        if (\strlen($v) >= 2 && (($v[0] === '"' && $v[\strlen($v) - 1] === '"') || ($v[0] === "'" && $v[\strlen($v) - 1] === "'"))) {
            $v = \substr($v, 1, -1);
        }
        $out[$k] = $v;
    }
    return $out;
}

function config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $cfg = env_load(base_dir() . '/.env');
    }
    return $cfg;
}

function cfg(string $key, string $default = ''): string
{
    $c = config();
    if (isset($c[$key]) && $c[$key] !== '') {
        return (string) $c[$key];
    }
    $env = \getenv($key);
    if ($env !== false && $env !== '') {
        return (string) $env;
    }
    return $default;
}

function cfg_bool(string $key, bool $default = false): bool
{
    $v = cfg($key, $default ? '1' : '0');
    return \in_array(\strtolower($v), ['1', 'true', 'yes', 'on'], true);
}

/* ---------- Adatbázis ---------- */

function db(): \PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $dsn = cfg('DB_DSN');
    if ($dsn === '') {
        $dsn = 'mysql:host=' . cfg('DB_HOST', 'localhost')
            . ';dbname=' . cfg('DB_NAME', 'pitonpont')
            . ';charset=utf8mb4';
    }
    $user = cfg('DB_USER');
    $pass = cfg('DB_PASS');
    try {
        $pdo = new \PDO($dsn, $user, $pass, [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
            \PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (\PDOException $e) {
        \error_log('PitonPont DB hiba: ' . $e->getMessage());
        throw new HttpError(503, 'db_error', 'Az adatbázis jelenleg nem érhető el. Próbáld újra később.');
    }
    if (\str_starts_with($dsn, 'sqlite:')) {
        $pdo->exec('PRAGMA foreign_keys = ON');
    }
    return $pdo;
}

function now(): string
{
    return \gmdate('Y-m-d H:i:s');
}

/* ---------- Válasz és fejlécek ---------- */

function cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = \array_values(\array_filter(\array_map('trim', \explode(',', cfg('ALLOWED_ORIGINS', 'https://pithon.hu,https://www.pithon.hu,http://127.0.0.1:8766,http://localhost:8766')))));
    if ($origin !== '' && \in_array($origin, $allowed, true)) {
        \header('Access-Control-Allow-Origin: ' . $origin);
        \header('Vary: Origin');
        \header('Access-Control-Allow-Credentials: true');
        \header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        \header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
        \header('Access-Control-Max-Age: 600');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        \http_response_code(204);
        exit;
    }
}

function security_headers(): void
{
    \header('X-Content-Type-Options: nosniff');
    \header('X-Frame-Options: DENY');
    \header('Referrer-Policy: same-origin');
    \header('Cache-Control: no-store');
}

function respond(int $status, array $data): never
{
    \http_response_code($status);
    \header('Content-Type: application/json; charset=utf-8');
    echo \json_encode($data, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES);
    exit;
}

function body_json(): array
{
    $raw = \file_get_contents('php://input');
    if ($raw === false || \trim($raw) === '') {
        return [];
    }
    if (\strlen($raw) > 400000) {
        throw new HttpError(413, 'too_large', 'A kérés túl nagy.');
    }
    $data = \json_decode($raw, true);
    if (!\is_array($data)) {
        throw new HttpError(400, 'bad_json', 'Hibás kérés: érvényes JSON szükséges.');
    }
    return $data;
}

function client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $parts = \explode(',', (string) $_SERVER['HTTP_X_FORWARDED_FOR']);
        $first = \trim($parts[0]);
        if (\filter_var($first, \FILTER_VALIDATE_IP)) {
            $ip = $first;
        }
    }
    return \substr($ip, 0, 45);
}

function user_agent(): string
{
    return \substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
}

function require_https(): void
{
    if (!cfg_bool('REQUIRE_HTTPS', true)) {
        return;
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
    if (!$https) {
        throw new HttpError(403, 'https_required', 'Az API csak HTTPS-en érhető el.');
    }
}

function is_edge(): bool
{
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    return \stripos($ua, 'Edg/') !== false;
}

function block_edge(): void
{
    if (is_edge()) {
        throw new HttpError(403, 'edge_blocked', 'Ez a felület Microsoft Edge-ben nem használható. Nyisd meg Chrome-ban vagy Firefoxban.');
    }
}

function audit(?\PDO $pdo, ?int $userId, string $action, array $details = []): void
{
    try {
        $stmt = $pdo->prepare('INSERT INTO audit_log (user_id, action, ip, user_agent, details, created_at) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $userId, $action, client_ip(), user_agent(),
            $details ? \json_encode($details, \JSON_UNESCAPED_UNICODE) : null, now(),
        ]);
    } catch (\Throwable $e) {
        \error_log('PitonPont audit hiba: ' . $e->getMessage());
    }
}

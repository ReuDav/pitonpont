<?php
/* PitonPont backend – parancssori segéd (Rackhost: PHP CLI, SSH nélkül is futtatható
   cron/feladatból, vagy az admin API-ból hozható létre tanár).

   Használat:
     php tools/cli.php user-add <felhasznalonev> <student|teacher|admin> "<Név>"
     php tools/cli.php user-reset <felhasznalonev>        # új ideiglenes jelszó, kötelező csere
     php tools/cli.php user-disable <felhasznalonev>
     php tools/cli.php user-enable <felhasznalonev>
*/
declare(strict_types=1);

if (\PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once \dirname(__DIR__) . '/app/bootstrap.php';
require_once \dirname(__DIR__) . '/app/auth.php';
require_once \dirname(__DIR__) . '/app/users.php';

$args = $argv ?? [];
$cmd = $args[1] ?? '';

function out(string $s): void
{
    echo $s . "\n";
}

try {
    $pdo = \Piton\db();
    if ($cmd === 'user-add') {
        $username = isset($args[2]) ? \strtolower(\trim($args[2])) : '';
        $role = $args[3] ?? '';
        $name = $args[4] ?? '';
        if (!\preg_match('/^[a-z0-9]{3,24}$/', $username) || !\in_array($role, ['student', 'teacher', 'admin'], true) || \trim($name) === '') {
            out('Használat: php tools/cli.php user-add <felhasznalonev> <student|teacher|admin> "<Név>"');
            exit(1);
        }
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
        $stmt->execute([$username]);
        if ((int) $stmt->fetchColumn() > 0) {
            out('Hiba: ez a felhasználónév már foglalt.');
            exit(1);
        }
        $temp = \Piton\temp_password_generate();
        $stmt = $pdo->prepare('INSERT INTO users (username, display_name, role, password_hash, must_change_password, active, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)');
        $stmt->execute([$username, \mb_substr(\trim($name), 0, 80), $role, \Piton\hash_password($temp), \Piton\now()]);
        out('Létrehozva: ' . $username . ' (' . $role . ') – ideiglenes jelszó: ' . $temp);
        out('Első belépéskor kötelező a jelszócsere.');
        exit(0);
    }
    if ($cmd === 'user-reset') {
        $username = isset($args[2]) ? \strtolower(\trim($args[2])) : '';
        $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $u = $stmt->fetch();
        if (!$u) {
            out('Hiba: nincs ilyen felhasználó.');
            exit(1);
        }
        $temp = \Piton\temp_password_generate();
        $pdo->prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?')->execute([\Piton\hash_password($temp), $u['id']]);
        out('Új ideiglenes jelszó (' . $username . '): ' . $temp);
        exit(0);
    }
    if ($cmd === 'user-disable' || $cmd === 'user-enable') {
        $username = isset($args[2]) ? \strtolower(\trim($args[2])) : '';
        $stmt = $pdo->prepare('UPDATE users SET active = ? WHERE username = ?');
        $stmt->execute([$cmd === 'user-enable' ? 1 : 0, $username]);
        if ($stmt->rowCount() === 0) {
            out('Hiba: nincs ilyen felhasználó.');
            exit(1);
        }
        out(($cmd === 'user-enable' ? 'Engedélyezve: ' : 'Letiltva: ') . $username);
        exit(0);
    }
    out("PitonPont CLI\n  user-add <felhasznalonev> <student|teacher|admin> \"<Név>\"\n  user-reset <felhasznalonev>\n  user-disable <felhasznalonev>\n  user-enable <felhasznalonev>");
    exit(0);
} catch (\Throwable $e) {
    \fwrite(\STDERR, 'Hiba: ' . $e->getMessage() . "\n");
    exit(1);
}

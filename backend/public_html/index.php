<?php
/* PitonPont backend – belépési pont (api.pithon.hu). */
declare(strict_types=1);

require_once \dirname(__DIR__) . '/app/bootstrap.php';
require_once \dirname(__DIR__) . '/app/auth.php';
require_once \dirname(__DIR__) . '/app/users.php';
require_once \dirname(__DIR__) . '/app/templates.php';
require_once \dirname(__DIR__) . '/app/exams.php';
require_once \dirname(__DIR__) . '/app/practice.php';
require_once \dirname(__DIR__) . '/app/routes.php';

// Hibák naplózása a szerver naplójába, a kliens ne lásson stack trace-t.
\ini_set('display_errors', '0');
\error_reporting(\E_ALL);

try {
    \Piton\dispatch(\Piton\db());
} catch (\Piton\HttpError $e) {
    \Piton\respond($e->status, ['code' => $e->hibaKod, 'hiba' => $e->getMessage()] + $e->extra);
} catch (\Throwable $e) {
    \error_log('PitonPont hiba: ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    \Piton\respond(500, ['code' => 'server_error', 'hiba' => 'Váratlan szerverhiba. Próbáld újra később.']);
}

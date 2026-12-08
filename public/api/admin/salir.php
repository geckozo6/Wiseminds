<?php
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
exigir_post();
$pdo = exigir_db();
$codigo = $_COOKIE[COOKIE_ADMIN] ?? '';
if (is_string($codigo)) $pdo->prepare('DELETE FROM admin_accesos WHERE hash = ?')->execute([hash('sha256', $codigo)]);
setcookie(COOKIE_ADMIN, '', ['expires' => 1, 'path' => '/', 'secure' => !es_local(), 'httponly' => true, 'samesite' => 'Strict']);
responder(200, ['ok' => true]);

<?php
// Diagnóstico sin datos sensibles: ¿hay configuración, conecta la base, existen las tablas?
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$pdo = db();
$tablas = [];
if ($pdo) foreach (['clientes', 'solicitudes', 'eventos', 'accesos'] as $t) {
  $tablas[$t] = (bool)$pdo->query("SHOW TABLES LIKE " . $pdo->quote($t))->fetchColumn();
}
responder(200, [
  'config' => (bool)config(),
  'base' => (bool)$pdo,
  'error_base' => $pdo ? null : ($GLOBALS['db_error'] ?? null),
  'tablas' => $tablas,
  'carpeta_privada' => in_array(basename(dir_datos()), ['horadorada-datos', 'wiseminds-datos'], true),
  'carpeta' => basename(dir_datos()),
  'php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION,
  'correo' => function_exists('mail'),
]);

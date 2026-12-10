<?php
// Backoffice, paso 2: valida el enlace y abre la sesión (12 horas).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = db();
$t = (string)($_GET['t'] ?? '');
$destino = '/admin/';
if (!$pdo || !preg_match('/^[a-f0-9]{64}$/', $t)) { header("Location: $destino?error=enlace"); exit; }
$q = $pdo->prepare("SELECT id, correo FROM admin_accesos WHERE hash = ? AND tipo = 'enlace' AND usado IS NULL AND vence > NOW()");
$q->execute([hash('sha256', $t)]);
$a = $q->fetch();
if (!$a || !miembro_equipo($pdo, (string)$a['correo'])) { header("Location: $destino?error=enlace"); exit; }
$pdo->prepare('UPDATE admin_accesos SET usado = NOW() WHERE id = ?')->execute([$a['id']]);
$codigo = bin2hex(random_bytes(32));
$vence = time() + 12 * 3600;
$pdo->prepare("INSERT INTO admin_accesos (correo, hash, tipo, vence) VALUES (?, ?, 'sesion', ?)")->execute([$a['correo'], hash('sha256', $codigo), date('Y-m-d H:i:s', $vence)]);
setcookie(COOKIE_ADMIN, $codigo, ['expires' => $vence, 'path' => '/', 'secure' => !es_local(), 'httponly' => true, 'samesite' => 'Strict']);
header('Cache-Control: no-store');
header("Location: $destino");

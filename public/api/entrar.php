<?php
// Paso 2 del acceso: valida el enlace del correo, abre la sesión y lleva al panel.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$pdo = db();
$t = (string)($_GET['t'] ?? '');
$destino = '/fotografos/cuenta/';
if (!$pdo || !preg_match('/^[a-f0-9]{64}$/', $t)) { header("Location: $destino?error=enlace"); exit; }

$q = $pdo->prepare('SELECT id, cliente_id FROM accesos WHERE hash = ? AND usado IS NULL AND vence > NOW()');
$q->execute([hash('sha256', $t)]);
$a = $q->fetch();
if (!$a) { header("Location: $destino?error=enlace"); exit; }

$pdo->prepare('UPDATE accesos SET usado = NOW() WHERE id = ?')->execute([$a['id']]);
crear_sesion($pdo, (int)$a['cliente_id']);
evento($pdo, (int)$a['cliente_id'], 'entrada');
header('Cache-Control: no-store');
$ir = (string)($_GET['ir'] ?? '');
header('Location: ' . $destino . (in_array($ir, IR_PANEL, true) ? "?tab=$ir" : ''));

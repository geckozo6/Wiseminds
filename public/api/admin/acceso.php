<?php
// Backoffice, paso 1: manda un enlace de entrada a un correo del equipo (dueños, admins y moderadores).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

exigir_post();
$pdo = exigir_db();
$correo = mb_strtolower(trim((string)(cuerpo_json()['correo'] ?? '')));
if (miembro_equipo($pdo, $correo)) {
  $r = $pdo->prepare("SELECT COUNT(*) FROM admin_accesos WHERE correo = ? AND tipo = 'enlace' AND creado > NOW() - INTERVAL 15 MINUTE");
  $r->execute([$correo]);
  if ((int)$r->fetchColumn() < 3) {
    $codigo = bin2hex(random_bytes(32));
    $pdo->prepare("INSERT INTO admin_accesos (correo, hash, tipo, vence) VALUES (?, ?, 'enlace', NOW() + INTERVAL 15 MINUTE)")->execute([$correo, hash('sha256', $codigo)]);
    enviar_correo($correo, 'Entrar al backoffice', "Entra al backoffice con este enlace (vence en 15 minutos, un solo uso):\n\n" . url_base() . "/api/admin/entrar.php?t=$codigo\n");
  }
}
responder(200, ['ok' => true]);

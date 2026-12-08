<?php
// Reservas del fotógrafo con sesión abierta: lista (GET) y respuesta (POST: confirmar, rechazar, cancelar).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$pdo = exigir_db();
$c = exigir_cliente($pdo);
$lista = function () use ($pdo, $c): array {
  $q = $pdo->prepare("SELECT id, estado, nombre, correo, whatsapp, fecha, hora, horas, sesion, mensaje, respuesta, creado FROM reservas WHERE tipo = 'sesion' AND cliente_id = ? ORDER BY estado = 'nueva' DESC, fecha DESC LIMIT 300");
  $q->execute([$c['id']]);
  return $q->fetchAll();
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true, 'reservas' => $lista()]);

exigir_post();
$d = cuerpo_json();
$estado = (string)($d['estado'] ?? '');
if (!in_array($estado, ['confirmada', 'rechazada', 'cancelada'], true)) responder(400, ['ok' => false, 'error' => 'estado']);
$q = $pdo->prepare("SELECT * FROM reservas WHERE id = ? AND tipo = 'sesion' AND cliente_id = ?");
$q->execute([(int)($d['id'] ?? 0), $c['id']]);
$r = $q->fetch();
if (!$r) responder(404, ['ok' => false, 'error' => 'reserva']);
responder_reserva($pdo, $r, $estado, (string)($d['mensaje'] ?? ''), perfil($c)['nombre']);
responder(200, ['ok' => true, 'reservas' => $lista()]);

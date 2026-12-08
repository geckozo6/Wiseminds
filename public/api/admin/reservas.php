<?php
// Backoffice: todas las reservas (locaciones y sesiones). Aquí se responden las de locaciones.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
exigir_admin($pdo);
$lista = fn() => array_map(function ($r) {
  $r['que'] = $r['tipo'] === 'locacion' ? (locaciones()[$r['locacion']]['name'] ?? $r['locacion']) : 'Sesión · ' . ($r['fotografo'] ?? '');
  return $r;
}, $pdo->query("SELECT r.*, c.nombre AS fotografo FROM reservas r LEFT JOIN clientes c ON c.id = r.cliente_id ORDER BY r.estado = 'nueva' DESC, r.creado DESC LIMIT 500")->fetchAll());
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true, 'estados' => ESTADOS_RESERVA, 'reservas' => $lista()]);

exigir_post();
$d = cuerpo_json();
$estado = (string)($d['estado'] ?? '');
if (!in_array($estado, ['confirmada', 'rechazada', 'cancelada'], true)) responder(400, ['ok' => false, 'error' => 'estado']);
$q = $pdo->prepare('SELECT * FROM reservas WHERE id = ?');
$q->execute([(int)($d['id'] ?? 0)]);
$r = $q->fetch();
if (!$r) responder(404, ['ok' => false, 'error' => 'reserva']);
$fot = '';
if ($r['cliente_id']) { $c = $pdo->prepare('SELECT * FROM clientes WHERE id = ?'); $c->execute([$r['cliente_id']]); $fot = perfil($c->fetch() ?: [])['nombre']; }
responder_reserva($pdo, $r, $estado, (string)($d['mensaje'] ?? ''), $fot);
responder(200, ['ok' => true, 'estados' => ESTADOS_RESERVA, 'reservas' => $lista()]);

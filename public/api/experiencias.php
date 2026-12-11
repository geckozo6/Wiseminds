<?php
// Experiencias públicas (talleres, salidas fotográficas, workshops, cursos en línea).
//   GET          → las publicadas con fechas próximas (y las que aún no tienen fecha), con cupo.
//   GET ?c=<código> → una (publicada; o la propia / cualquiera si es del equipo, para la vista previa).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = preg_replace('/[^a-z0-9]/', '', (string)($_GET['c'] ?? ''));
if ($c !== '') {
  $q = $pdo->prepare('SELECT * FROM experiencias WHERE codigo = ?');
  $q->execute([$c]);
  $e = $q->fetch();
  $yo = miembro_actual($pdo);
  $puede = $e && ($e['estado'] === 'publicada' || ($yo && (int)$yo['id'] === (int)$e['cliente_id']) || equipo_actual($pdo));
  if (!$puede) responder(404, ['ok' => false, 'error' => 'no']);
  header('Cache-Control: private, no-store');
  responder(200, ['ok' => true, 'experiencia' => experiencia_publica($pdo, $e) + ['publicada' => $e['estado'] === 'publicada'], 'comision' => comision_exp($pdo)]);
}
header('Cache-Control: public, max-age=120');
$lista = [];
foreach ($pdo->query("SELECT * FROM experiencias WHERE estado = 'publicada' ORDER BY actualizado DESC LIMIT 200")->fetchAll() as $e) {
  $x = experiencia_publica($pdo, $e);
  $todas = json_decode((string)$e['fechas'], true) ?: [];
  if ($todas && !$x['fechas']) continue; // ya pasaron todas sus fechas
  $lista[] = $x;
}
usort($lista, fn($a, $b) => strcmp($a['fechas'][0]['fecha'] ?? '9999', $b['fechas'][0]['fecha'] ?? '9999'));
responder(200, ['ok' => true, 'experiencias' => $lista, 'tipos' => TIPOS_EXP]);

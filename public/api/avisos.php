<?php
// Avisos de quien tiene sesión (la campanita y «Novedades» del panel): foto publicada o elegida, spot aprobado,
// insignias y niveles, lo que no se publicó y por qué.
//   GET          → los últimos 20 y cuántos no ha visto.
//   POST visto=1 → los marca todos como vistos.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
header('Cache-Control: private, no-store');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  exigir_post();
  $pdo->prepare('UPDATE avisos SET visto = NOW() WHERE cliente_id = ? AND visto IS NULL')->execute([$id]);
  responder(200, ['ok' => true, 'nuevos' => 0]);
}
$q = $pdo->prepare('SELECT id, texto, liga, creado, visto IS NULL AS nuevo FROM avisos WHERE cliente_id = ? ORDER BY creado DESC, id DESC LIMIT 20');
$q->execute([$id]);
$n = $pdo->prepare('SELECT COUNT(*) FROM avisos WHERE cliente_id = ? AND visto IS NULL');
$n->execute([$id]);
responder(200, ['ok' => true, 'nuevos' => (int)$n->fetchColumn(), 'avisos' => array_map(fn($a) => ['id' => (int)$a['id'], 'texto' => $a['texto'],
  'liga' => $a['liga'], 'creado' => $a['creado'], 'nuevo' => (bool)$a['nuevo']], $q->fetchAll())]);

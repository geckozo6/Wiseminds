<?php
// Spots publicados (para el mapa) o el detalle de uno (?s=<slug>).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=120');
$slug = (string)($_GET['s'] ?? '');
if ($slug !== '') {
  $q = $pdo->prepare("SELECT s.*, c.nombre AS autor, c.datos, s.cliente_id FROM spots s LEFT JOIN clientes c ON c.id = s.cliente_id WHERE s.slug = ? AND s.estado = 'publicado'");
  $q->execute([$slug]);
  $s = $q->fetch();
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  responder(200, ['ok' => true, 'spot' => spot_publico($s) + ['autor' => autor_de($s), 'fotos' => fotos_spot($pdo, (int)$s['id'])]]);
}
$filas = $pdo->query("SELECT s.*, (SELECT f.archivo FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.id LIMIT 1) AS portada,
  (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS nfotos
  FROM spots s WHERE s.estado = 'publicado' AND s.lat IS NOT NULL ORDER BY s.nombre")->fetchAll();
responder(200, ['ok' => true, 'spots' => array_map(fn($s) => spot_publico($s) + [
  'mini' => $s['portada'] ? '/api/spot-foto.php?t=1&f=' . $s['portada'] : '', 'fotos' => (int)$s['nfotos'],
], $filas)]);

<?php
// Spots publicados (para el mapa) o el detalle de uno (?s=<slug>).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=120');
$slug = (string)($_GET['s'] ?? '');
if ($slug !== '') {
  $q = $pdo->prepare("SELECT s.*, c.nombre AS autor, c.datos, c.slug AS autor_slug, c.estado AS autor_estado, c.sector AS autor_sector, " . SQL_PAGINA . " AS pagina_slug FROM spots s LEFT JOIN clientes c ON c.id = s.cliente_id WHERE s.slug = ?");
  $q->execute([$slug]);
  $s = $q->fetch();
  // El admin puede ver la vista previa de un spot que aún no se publica.
  $admin = $s && $s['estado'] !== 'publicado' && admin_actual($pdo);
  if (!$s || ($s['estado'] !== 'publicado' && !$admin)) responder(404, ['ok' => false, 'error' => 'spot']);
  if ($admin) header('Cache-Control: private, no-store');
  $fotos = fotos_spot($pdo, (int)$s['id'], (bool)$admin);
  $personas = count(array_unique(array_map(fn($f) => $f['autor']['nombre'], $fotos)));
  responder(200, ['ok' => true, 'vistaPrevia' => (bool)$admin, 'spot' => spot_publico($s) + ['autor' => autor_de(['credito' => null] + $s), 'fotos' => $fotos, 'personas' => $personas]]);
}
$filas = $pdo->query("SELECT s.*, (SELECT f.archivo FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.orden, f.id LIMIT 1) AS portada,
  (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS nfotos
  FROM spots s WHERE s.estado = 'publicado' AND s.lat IS NOT NULL ORDER BY s.destacado DESC, s.nombre")->fetchAll();
responder(200, ['ok' => true, 'spots' => array_map(fn($s) => spot_publico($s) + [
  'mini' => $s['portada'] ? '/api/spot-foto.php?t=1&f=' . $s['portada'] : '', 'fotos' => (int)$s['nfotos'],
], $filas)]);

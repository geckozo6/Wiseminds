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
  if (!$s) { // dirección vieja de un spot al que se le cambió
    $v = $pdo->prepare('SELECT s.slug FROM spot_slugs v JOIN spots s ON s.id = v.spot_id WHERE v.slug = ?');
    $v->execute([$slug]);
    if ($nuevo = $v->fetchColumn()) { $q->execute([$nuevo]); $s = $q->fetch(); }
  }
  // El admin puede ver la vista previa de un spot que aún no se publica.
  $admin = $s && $s['estado'] !== 'publicado' && admin_actual($pdo);
  if (!$s || ($s['estado'] !== 'publicado' && !$admin)) responder(404, ['ok' => false, 'error' => 'spot']);
  if ($admin) header('Cache-Control: private, no-store');
  if (!$admin) contar_vista($pdo, (int)$s['id']);
  $fotos = fotos_spot($pdo, (int)$s['id'], (bool)$admin);
  $personas = count(array_unique(array_map(fn($f) => $f['autor']['nombre'], $fotos)));
  // Quién aportó los datos (tips, acceso) al completar el spot.
  $aporte = null;
  if (!empty($s['aporte_id'])) {
    $q = $pdo->prepare("SELECT c.id AS cliente_id, c.nombre AS autor, c.datos, c.slug AS autor_slug, " . SQL_PAGINA . " AS pagina_slug FROM clientes c WHERE c.id = ?");
    $q->execute([$s['aporte_id']]);
    $a = $q->fetch();
    if ($a) { $x = autor_de(['credito' => null] + $a); $aporte = ['nombre' => $x['nombre'], 'url' => $x['url']]; }
  }
  responder(200, ['ok' => true, 'vistaPrevia' => (bool)$admin, 'spot' => spot_publico($s) + ['autor' => autor_de(['credito' => null] + $s), 'fotos' => $fotos, 'personas' => $personas, 'aporte' => $aporte]]);
}
$filas = $pdo->query("SELECT s.*, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada,
  (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS nfotos,
  (SELECT COUNT(*) FROM spot_marcas m WHERE m.spot_id = s.id AND m.tipo = 'fui') AS nfui,
  (SELECT COUNT(*) FROM spot_marcas m WHERE m.spot_id = s.id AND m.tipo = 'quiero') AS nquiero,
  (SELECT COALESCE(SUM(v.n),0) FROM spot_vistas v WHERE v.spot_id = s.id AND v.dia >= CURDATE() - INTERVAL 30 DAY) AS nvistas
  FROM spots s WHERE s.estado = 'publicado' AND s.lat IS NOT NULL ORDER BY s.destacado DESC, s.nombre")->fetchAll();
responder(200, ['ok' => true, 'semana' => spot_de_la_semana($pdo), 'spots' => array_map(fn($s) => spot_publico($s) + [
  'mini' => mini_portada((string)$s['portada']), 'encuadre' => explode('|', (string)$s['portada'] . '|')[1] ?: null, 'fotos' => (int)$s['nfotos'],
  'fui' => (int)$s['nfui'], 'quiero' => (int)$s['nquiero'], 'vistas' => (int)$s['nvistas'], 'creado' => substr((string)$s['creado'], 0, 10),
], $filas)]);

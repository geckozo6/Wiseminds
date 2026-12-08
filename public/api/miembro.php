<?php
// Perfil público de comunidad (?s=<slug>): nombre, presentación, ligas verificadas, insignias, sus spots y sus fotos.
// Nunca muestra lo que compartió como anónimo.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=120');
$slug = (string)($_GET['s'] ?? '');
$q = $pdo->prepare("SELECT * FROM clientes WHERE slug = ? AND estado <> 'cancelado'");
$q->execute([$slug]);
$c = $q->fetch();
if (!$c) responder(404, ['ok' => false, 'error' => 'perfil']);
$id = (int)$c['id'];
$d = json_decode((string)$c['datos'], true) ?: [];
$q = $pdo->prepare("SELECT s.*, (SELECT f.archivo FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.orden, f.id LIMIT 1) AS portada
  FROM spots s WHERE s.cliente_id = ? AND s.estado = 'publicado' AND s.anonimo = 0 ORDER BY s.creado DESC");
$q->execute([$id]);
$spots = array_map(fn($s) => spot_publico($s) + ['mini' => $s['portada'] ? '/api/spot-foto.php?t=1&f=' . $s['portada'] : ''], $q->fetchAll());
$q = $pdo->prepare(SQL_FOTO_SPOT . " WHERE f.cliente_id = ? AND f.estado = 'publicada' AND sp.estado = 'publicado' AND NOT (sp.anonimo = 1 AND sp.cliente_id = f.cliente_id) ORDER BY f.id DESC LIMIT 60");
$q->execute([$id]);
$filas = $q->fetchAll();
$nombres = [];
if ($filas) {
  $ids = implode(',', array_unique(array_map(fn($f) => (int)$f['spot_id'], $filas)));
  foreach ($pdo->query("SELECT id, nombre, slug FROM spots WHERE id IN ($ids)")->fetchAll() as $s) $nombres[(int)$s['id']] = $s;
}
$fotos = array_map(fn($f) => foto_spot($f) + ['spot' => $nombres[(int)$f['spot_id']]['nombre'] ?? '', 'slug' => $nombres[(int)$f['spot_id']]['slug'] ?? ''], $filas);
$pagina = $c['sector'] === 'fotografos' && in_array($c['estado'], ESTADOS_PUBLICOS, true) ? '/f/' . $c['slug'] . '/' : '';
$hay = $spots || $fotos || ligas_de($pdo, $id);
responder(200, ['ok' => true, 'perfil' => [
  'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'bio' => (string)($d['bio'] ?? ''), 'slug' => $c['slug'],
  'ligas' => ligas_de($pdo, $id), 'insignias' => insignias($pdo, $id), 'pagina' => $pagina, 'desde' => substr((string)$c['creado'], 0, 7),
  'spots' => $spots, 'fotos' => $fotos, 'vacio' => !$hay,
]]);

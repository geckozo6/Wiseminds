<?php
// Spots por completar. ?g=<código>: un grupo que armó el admin para alguien (nombre, mensaje y sus spots con lo que les
// falta). Sin g: todos los spots publicados a los que les falta algo, los más vistos primero.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');

$sql = "SELECT s.*, (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS nfotos,
  (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada,
  (SELECT COUNT(*) FROM spot_propuestas p WHERE p.spot_id = s.id AND p.estado = 'pendiente') AS enrevision,
  (SELECT COALESCE(SUM(v.n),0) FROM spot_vistas v WHERE v.spot_id = s.id AND v.dia >= CURDATE() - INTERVAL 30 DAY) AS nvistas,
  (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' AND f.principal = 1) AS nprincipal,
  (SELECT COUNT(*) FROM spot_datos d WHERE d.spot_id = s.id) AS ndatos,
  (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado <> 'rechazada' AND f.cliente_id = :yo1) AS mias,
  (SELECT COUNT(*) FROM spot_correcciones k WHERE k.spot_id = s.id AND k.estado = 'pendiente') AS ncorr
  FROM spots s WHERE s.estado = 'publicado'";
// Quien ve la lista (si tiene sesión): para «donde ya estuviste» y los estados donde todavía no tiene nada.
$m = miembro_actual($pdo);
$yo = $m ? (int)$m['id'] : 0;
$fila = fn(array $s) => ['id' => (int)$s['id'], 'slug' => $s['slug'], 'nombre' => $s['nombre'], 'ciudad' => (string)$s['ciudad'], 'entidad' => (string)$s['entidad'],
  'mini' => mini_portada((string)$s['portada']), 'faltan' => faltan_spot($s, (int)$s['nfotos']), 'enRevision' => (int)$s['enrevision'] > 0,
  // Más cosas que suman (para los filtros y las insignias): nadie ha contado cómo está, sin foto ★ principal, de amanecer, pin por confirmar.
  'contar' => (int)$s['ndatos'] === 0, 'principal' => (int)$s['nfotos'] > 0 && (int)$s['nprincipal'] === 0, 'manana' => in_array((string)$s['luz'], ['amanecer', 'manana'], true),
  'pin' => !empty($s['pin_aprox']) && (int)$s['ncorr'] === 0, 'estuve' => (int)$s['mias'] > 0];

$g = (string)($_GET['g'] ?? '');
if ($g !== '') {
  $q = $pdo->prepare('SELECT * FROM spot_grupos WHERE codigo = ? AND activo = 1');
  $q->execute([$g]);
  $grupo = $q->fetch();
  if (!$grupo) responder(404, ['ok' => false, 'error' => 'grupo']);
  $ids = array_values(array_filter(array_map('intval', json_decode((string)$grupo['spots'], true) ?: [])));
  $spots = [];
  if ($ids) {
    $q = $pdo->prepare("$sql AND s.id IN (" . implode(',', array_map('intval', $ids)) . ")");
    $q->execute(['yo1' => $yo]);
    $porId = [];
    foreach ($q->fetchAll() as $s) $porId[(int)$s['id']] = $fila($s);
    foreach ($ids as $id) if (isset($porId[$id])) $spots[] = $porId[$id]; // en el orden que eligió el admin
  }
  responder(200, ['ok' => true, 'grupo' => ['codigo' => $grupo['codigo'], 'nombre' => $grupo['nombre'], 'para' => $grupo['para'], 'mensaje' => $grupo['mensaje']], 'spots' => $spots]);
}

$q = $pdo->prepare("$sql ORDER BY nvistas DESC, s.nombre");
$q->execute(['yo1' => $yo]);
$spots = array_values(array_filter(array_map($fila, $q->fetchAll()), fn($s) => $s['faltan'] || $s['contar'] || $s['principal'] || $s['pin']));
// Estados donde ya tiene spots o fotos (para «Trotamundos»: lo que le falta está en otros estados).
$misEstados = [];
if ($yo) {
  $q = $pdo->prepare("SELECT DISTINCT s.entidad FROM spots s WHERE s.entidad <> '' AND s.estado = 'publicado' AND (s.cliente_id = ? OR EXISTS (SELECT 1 FROM spot_fotos f WHERE f.spot_id = s.id AND f.cliente_id = ? AND f.estado = 'publicada'))");
  $q->execute([$yo, $yo]);
  $misEstados = $q->fetchAll(PDO::FETCH_COLUMN);
}
responder(200, ['ok' => true, 'grupo' => null, 'spots' => $spots, 'sesion' => $yo > 0, 'misEstados' => $misEstados]);

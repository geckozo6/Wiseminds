<?php
// Logros de quien tiene sesión: nivel, puntos, cuánto le falta y cómo, insignias con su avance
// y lo que ya logró (visitas a los spots donde está su foto, visitas que trajo con sus ligas).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
header('Cache-Control: private, no-store');
guardar_puntos($pdo, $id);
$n = function (string $sql) use ($pdo, $id): int { $q = $pdo->prepare($sql); $q->execute([$id]); return (int)$q->fetchColumn(); };
$lg = logros($pdo, $id);
responder(200, ['ok' => true, 'ref' => ref_de($id)] + $lg + ['impacto' => [
  // Visitas en los últimos 30 días a los spots donde hay una foto suya publicada.
  'vistasSpots' => $n("SELECT COALESCE(SUM(v.n), 0) FROM spot_vistas v WHERE v.dia >= CURDATE() - INTERVAL 30 DAY AND v.spot_id IN
    (SELECT f.spot_id FROM spot_fotos f WHERE f.cliente_id = ? AND f.estado = 'publicada')"),
  'visitasLiga' => $n('SELECT COUNT(*) FROM visitas_ref WHERE cliente_id = ? AND dia >= CURDATE() - INTERVAL 30 DAY'),
], 'sugerencias' => sugerencias($pdo, $id), 'yo' => yo_nivel($pdo, $id, $lg['puntos'])]);

// Para la tarjeta de nivel: quién es, su lugar en la comunidad (por puntos) y 3 de sus fotos para la imagen de compartir.
function yo_nivel(PDO $pdo, int $id, int $puntos): array {
  $q = $pdo->prepare('SELECT nombre, slug, datos, creado FROM clientes WHERE id = ?');
  $q->execute([$id]);
  $c = $q->fetch();
  $d = json_decode((string)$c['datos'], true) ?: [];
  $q = $pdo->prepare("SELECT COUNT(*) FROM clientes WHERE puntos > ? AND estado <> 'cancelado'");
  $q->execute([$puntos]);
  $antes = (int)$q->fetchColumn();
  $de = (int)$pdo->query("SELECT COUNT(*) FROM clientes WHERE puntos > 0 AND estado <> 'cancelado'")->fetchColumn();
  $mirada = array_slice(array_map('intval', $d['mirada'] ?? []), 0, 3);
  $orden = $mirada ? 'f.id IN (' . implode(',', $mirada) . ') DESC, ' : '';
  $q = $pdo->prepare("SELECT f.archivo FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado' ORDER BY {$orden}f.principal DESC, f.id DESC LIMIT 3");
  $q->execute([$id]);
  return ['nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'slug' => (string)$c['slug'], 'desde' => substr((string)$c['creado'], 0, 7),
    'avatar' => !empty($d['avatar']) ? url_imagen('avatares', $d['avatar']) : '',
    'lugar' => $puntos > 0 ? ['posicion' => $antes + 1, 'de' => max($de, $antes + 1)] : null,
    'fotos' => array_map(fn($a) => '/api/spot-foto.php?m=2&f=' . $a, $q->fetchAll(PDO::FETCH_COLUMN))];
}

// «Dónde sumar ahora»: spots concretos donde esta persona puede ganar puntos hoy. Primero su estado (donde más ha aportado).
function sugerencias(PDO $pdo, int $id): array {
  $q = $pdo->prepare("SELECT s.entidad FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' AND s.entidad <> ''
    GROUP BY s.entidad ORDER BY COUNT(*) DESC LIMIT 1");
  $q->execute([$id]);
  $ent = (string)($q->fetchColumn() ?: '');
  $vistas = "(SELECT COALESCE(SUM(v.n), 0) FROM spot_vistas v WHERE v.spot_id = s.id AND v.dia >= CURDATE() - INTERVAL 90 DAY)";
  $lista = function (string $donde, string $orden, string $ancla, string $que) use ($pdo, $id, $ent): array {
    $q = $pdo->prepare("SELECT s.nombre, s.slug, s.ciudad, s.entidad FROM spots s WHERE s.estado = 'publicado' AND $donde ORDER BY (s.entidad = ?) DESC, $orden LIMIT 3");
    $q->execute([$id, $ent]);
    return array_map(fn($r) => ['nombre' => $r['nombre'], 'slug' => $r['slug'], 'lugar' => trim("{$r['ciudad']}, {$r['entidad']}", ', '), 'ancla' => $ancla, 'que' => $que], $q->fetchAll());
  };
  return array_merge(
    // Donde ya subió foto (estuvo ahí) y nadie ha contado cómo está: lo que mejor sabe.
    $lista("EXISTS (SELECT 1 FROM spot_fotos f WHERE f.spot_id = s.id AND f.cliente_id = ? AND f.estado = 'publicada')
      AND NOT EXISTS (SELECT 1 FROM spot_datos d WHERE d.spot_id = s.id)", 's.id DESC', 'comunidad', 'Sé la primera persona en contar cómo está · +2'),
    // Spots sin ninguna foto publicada: la suya sería la principal.
    $lista("? > 0 AND NOT EXISTS (SELECT 1 FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada')", "$vistas DESC, s.id DESC", 'sube-tu-foto', 'Aún no tiene fotos: la tuya sería la primera · +1'),
    // Spots a los que les faltan tips o acceso y donde no tiene ya una propuesta.
    $lista("(COALESCE(s.descripcion, '') = '' OR COALESCE(s.acceso, '') = '' OR COALESCE(s.luz, '') = '')
      AND NOT EXISTS (SELECT 1 FROM spot_propuestas p WHERE p.spot_id = s.id AND p.cliente_id = ?)", "$vistas DESC, s.id DESC", 'completar', 'Le faltan tips: complétalo · +4'),
  );
}

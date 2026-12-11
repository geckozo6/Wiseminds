<?php
// Backoffice: completar spots.
//   GET → propuestas pendientes agrupadas por spot (lo que tiene hoy, lo que propone cada quien, votos de la comunidad y la
//         sugerencia del revisor automático, si ya pasó) y los grupos de spots con su avance.
//   POST (JSON) accion=aprobar (spot, datos{descripcion,acceso,costo,luz}, incluye[ids], credito id)
//              | rechazar (id, motivo) | grupo_crear (nombre, para, mensaje, spots[]) | grupo_quitar (codigo)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
$campos = ['descripcion', 'acceso', 'costo', 'luz'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $props = $pdo->query("SELECT p.*, c.nombre AS autor, c.correo, s.slug, s.nombre AS spot, s.ciudad, s.entidad, s.descripcion AS a_descripcion,
      s.acceso AS a_acceso, s.costo AS a_costo, s.luz AS a_luz,
      (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS fotos,
      (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'pendiente') AS fotos_pend
    FROM spot_propuestas p JOIN spots s ON s.id = p.spot_id LEFT JOIN clientes c ON c.id = p.cliente_id
    WHERE p.estado = 'pendiente' ORDER BY p.creado")->fetchAll();
  $porSpot = [];
  foreach ($props as $p) {
    $id = (int)$p['spot_id'];
    if (!isset($porSpot[$id])) {
      $porSpot[$id] = ['spot' => ['id' => $id, 'slug' => $p['slug'], 'nombre' => $p['spot'], 'lugar' => implode(', ', array_filter([(string)$p['ciudad'], (string)$p['entidad']])),
        'fotos' => (int)$p['fotos'], 'fotosPendientes' => (int)$p['fotos_pend']],
        'actual' => array_combine($campos, array_map(fn($k) => (string)$p["a_$k"], $campos)),
        'comunidad' => (object)datos_spot($pdo, $id), 'propuestas' => [], 'revision' => null, 'revisado' => ''];
    }
    $porSpot[$id]['propuestas'][] = ['id' => (int)$p['id'], 'autor' => (string)$p['autor'], 'correo' => (string)$p['correo'], 'grupo' => (string)$p['grupo'],
      'fecha' => substr((string)$p['actualizado'], 0, 10)] + array_combine($campos, array_map(fn($k) => (string)$p[$k], $campos));
    if ($p['revision'] && ((string)$p['revisado'] > $porSpot[$id]['revisado'] || !$porSpot[$id]['revision'])) {
      $porSpot[$id]['revision'] = json_decode((string)$p['revision'], true);
      $porSpot[$id]['revisado'] = substr((string)$p['revisado'], 0, 16);
    }
  }
  // Grupos con su avance (cuántos de sus spots ya están completos).
  $grupos = [];
  foreach ($pdo->query('SELECT * FROM spot_grupos WHERE activo = 1 ORDER BY creado DESC')->fetchAll() as $g) {
    $ids = array_values(array_filter(array_map('intval', json_decode((string)$g['spots'], true) ?: [])));
    $completos = 0;
    if ($ids) {
      $q = $pdo->prepare("SELECT s.descripcion, s.acceso, (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS n FROM spots s WHERE s.id IN (" . implode(',', $ids) . ")");
      $q->execute();
      foreach ($q->fetchAll() as $s) if (!faltan_spot($s, (int)$s['n'])) $completos++;
    }
    $q = $pdo->prepare("SELECT COUNT(*) FROM spot_propuestas WHERE grupo = ?");
    $q->execute([$g['codigo']]);
    $grupos[] = ['codigo' => $g['codigo'], 'nombre' => $g['nombre'], 'para' => $g['para'], 'mensaje' => $g['mensaje'], 'n' => count($ids),
      'completos' => $completos, 'aportes' => (int)$q->fetchColumn(), 'creado' => substr((string)$g['creado'], 0, 10)];
  }
  responder(200, ['ok' => true, 'porAprobar' => array_values($porSpot), 'grupos' => $grupos]);
}

exigir_post();
$d = cuerpo_json();
$accion = (string)($d['accion'] ?? '');
$txt = fn($v, int $max) => mb_substr(trim(strip_tags((string)$v)), 0, $max);

if ($accion === 'grupo_crear') {
  $nombre = $txt($d['nombre'] ?? '', 90);
  $ids = array_values(array_unique(array_filter(array_map('intval', (array)($d['spots'] ?? [])))));
  if (mb_strlen($nombre) < 3) responder(400, ['ok' => false, 'error' => 'nombre']);
  if (!$ids || count($ids) > 80) responder(400, ['ok' => false, 'error' => 'spots']);
  $q = $pdo->prepare("SELECT id FROM spots WHERE estado = 'publicado' AND id IN (" . implode(',', $ids) . ")");
  $q->execute();
  $validos = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
  $ids = array_values(array_filter($ids, fn($i) => in_array($i, $validos, true)));
  if (!$ids) responder(400, ['ok' => false, 'error' => 'spots']);
  do {
    $codigo = substr(str_shuffle(str_repeat('abcdefghjkmnpqrstuvwxyz23456789', 3)), 0, 7);
    $q = $pdo->prepare('SELECT 1 FROM spot_grupos WHERE codigo = ?');
    $q->execute([$codigo]);
  } while ($q->fetchColumn());
  $pdo->prepare('INSERT INTO spot_grupos (codigo, nombre, para, mensaje, spots) VALUES (?,?,?,?,?)')
    ->execute([$codigo, $nombre, $txt($d['para'] ?? '', 90), $txt($d['mensaje'] ?? '', 400), json_encode($ids)]);
  responder(200, ['ok' => true, 'codigo' => $codigo, 'url' => url_base() . "/fotografos/spots/completar/?g=$codigo"]);
}

if ($accion === 'grupo_quitar') {
  $pdo->prepare('UPDATE spot_grupos SET activo = 0 WHERE codigo = ?')->execute([(string)($d['codigo'] ?? '')]);
  responder(200, ['ok' => true]);
}

if ($accion === 'rechazar') {
  $q = $pdo->prepare("SELECT p.*, c.correo, s.nombre AS spot, s.slug FROM spot_propuestas p JOIN spots s ON s.id = p.spot_id LEFT JOIN clientes c ON c.id = p.cliente_id WHERE p.id = ? AND p.estado = 'pendiente'");
  $q->execute([(int)($d['id'] ?? 0)]);
  $p = $q->fetch();
  if (!$p) responder(404, ['ok' => false, 'error' => 'propuesta']);
  $motivo = $txt($d['motivo'] ?? '', 300);
  $pdo->prepare("UPDATE spot_propuestas SET estado = 'rechazada', motivo = ? WHERE id = ?")->execute([$motivo, $p['id']]);
  if ($p['cliente_id']) avisar($pdo, (int)$p['cliente_id'], "No publicamos lo que propusiste para «{$p['spot']}»" . ($motivo ? ": $motivo" : ''), "/fotografos/spots/{$p['slug']}/#completar");
  if ($motivo && $p['correo']) enviar_correo((string)$p['correo'], "Sobre lo que propusiste para «{$p['spot']}»",
    "Gracias por ayudar a completar este spot. Esta vez no lo publicamos:\n\n$motivo\n\nSi quieres, puedes corregirlo desde la misma ficha:\n" . url_base() . "/fotografos/spots/{$p['slug']}/#completar");
  responder(200, ['ok' => true]);
}

if ($accion === 'aprobar') {
  $q = $pdo->prepare("SELECT * FROM spots WHERE id = ? AND estado = 'publicado'");
  $q->execute([(int)($d['spot'] ?? 0)]);
  $s = $q->fetch();
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  $nuevo = (array)($d['datos'] ?? []);
  $desc = $txt($nuevo['descripcion'] ?? '', 1200);
  $acceso = $txt($nuevo['acceso'] ?? '', 20);
  $luz = $txt($nuevo['luz'] ?? '', 20);
  $costo = $txt($nuevo['costo'] ?? '', 120);
  if ($desc !== '' && mb_strlen($desc) < 40) responder(400, ['ok' => false, 'error' => 'descripcion']);
  if ($acceso !== '' && !in_array($acceso, ACCESOS, true)) responder(400, ['ok' => false, 'error' => 'acceso']);
  if ($luz !== '' && !in_array($luz, LUCES, true)) responder(400, ['ok' => false, 'error' => 'luz']);
  $q = $pdo->prepare("SELECT p.id, p.cliente_id, c.correo FROM spot_propuestas p LEFT JOIN clientes c ON c.id = p.cliente_id WHERE p.spot_id = ? AND p.estado = 'pendiente'");
  $q->execute([$s['id']]);
  $pend = $q->fetchAll();
  $incluye = array_map('intval', (array)($d['incluye'] ?? []));
  $credito = (int)($d['credito'] ?? 0);
  $aporte = null;
  foreach ($pend as $p) if ((int)$p['id'] === $credito) $aporte = (int)$p['cliente_id'];
  // Solo se escribe lo que trae valor: lo vacío deja lo que ya tenía el spot.
  $pdo->prepare('UPDATE spots SET descripcion = COALESCE(NULLIF(?, \'\'), descripcion), acceso = COALESCE(NULLIF(?, \'\'), acceso),
    costo = COALESCE(NULLIF(?, \'\'), costo), luz = COALESCE(NULLIF(?, \'\'), luz), aporte_id = COALESCE(?, aporte_id) WHERE id = ?')
    ->execute([$desc, $acceso, $costo, $luz, $aporte, $s['id']]);
  $url = url_base() . "/fotografos/spots/{$s['slug']}/";
  foreach ($pend as $p) {
    $ok = in_array((int)$p['id'], $incluye, true);
    $pdo->prepare('UPDATE spot_propuestas SET estado = ? WHERE id = ?')->execute([$ok ? 'aprobada' : 'descartada', $p['id']]);
    if ($ok && $p['cliente_id']) guardar_puntos($pdo, (int)$p['cliente_id']);
    $propio = (int)$p['cliente_id'] === (int)$s['cliente_id']; // editó su propio spot: no suma puntos
    if ($ok && $p['cliente_id']) avisar($pdo, (int)$p['cliente_id'], $propio ? "Ya se publicaron tus cambios a «{$s['nombre']}»" : "Ya está publicado lo que aportaste a «{$s['nombre']}»", "/fotografos/spots/{$s['slug']}/");
    if ($ok && $p['correo']) enviar_correo((string)$p['correo'], $propio ? "Ya se publicaron tus cambios a «{$s['nombre']}»" : "Ya está publicado lo que aportaste a «{$s['nombre']}»",
      $propio ? "Tus cambios a este spot ya se ven en Hora Dorada:\n\n$url" : "¡Gracias! Lo que aportaste a este spot ya se ve en Hora Dorada:\n\n$url\n\nTe suma 4 puntos para tu nivel y cuenta para la insignia Completa spots. Compártelo desde la ficha (botón Compartir): sale una imagen lista para tu estado o historia.");
  }
  evento($pdo, $aporte, 'spot_completado', (string)$s['nombre']);
  responder(200, ['ok' => true]);
}

responder(400, ['ok' => false, 'error' => 'accion']);

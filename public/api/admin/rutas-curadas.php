<?php
// Backoffice: rutas curadas (las oficiales armadas por el equipo). Admin y moderador crean, editan, ordenan y ocultan;
// solo el admin borra (y solo borradores u ocultas). Las fotos de cada parada se suben desde la propia página (api/rutas.php).
//   GET            → todas las rutas (con estado, autor y vistas).
//   POST accion=guardar {id?, titulo, lugar, modo, resumen, cuando, ojo, estado, autor, paradas: [{nombre, lat, lng, spot?, momento, nota, clave?}]}
//        accion=estado {id, estado} | orden {ids: [...]} | borrar {id} (admin)
//        accion=orden {ids: [12, "u:codigo", …]}: un solo orden para las de Hora Dorada (id) y las oficiales de la comunidad (u:codigo)
//        accion=orden_sitio {valor}: cómo se ordenan en el sitio (ORDEN_RUTAS)
//        accion=orden_paradas {slug, claves: [...]}: reordena las paradas (desde la página de la ruta, arrastrando)
// La lista trae también «comunidad»: las oficiales de usuarios y las que piden serlo (se aprueban con api/admin/rutas.php).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$yo = exigir_equipo($pdo);
header('Cache-Control: private, no-store');
const ESTADOS_RUTA = ['publicada', 'borrador', 'oculta'];
const MODOS_RUTA = ['a pie', 'en coche'];

$lista = function () use ($pdo): array {
  $rs = $pdo->query("SELECT r.*, c.nombre AS autor, c.datos,
      (SELECT COALESCE(SUM(v.n),0) FROM ruta_vistas v WHERE v.ruta = r.slug AND v.dia >= CURDATE() - INTERVAL 30 DAY) AS v30,
      (SELECT COUNT(*) FROM ruta_fotos f WHERE f.ruta = r.slug) AS fotos
    FROM rutas_curadas r LEFT JOIN clientes c ON c.id = r.cliente_id ORDER BY r.orden, r.id")->fetchAll();
  $st = stats_rutas($pdo);
  // Rutas de la comunidad: oficiales (entran al mismo orden) y solicitudes por revisar (nuevas o cambios a una oficial).
  $cu = $pdo->query("SELECT r.*, c.nombre AS autor_nombre, c.datos FROM rutas_usuario r LEFT JOIN clientes c ON c.id = r.cliente_id
    WHERE r.estado IN ('oficial', 'solicitada') ORDER BY COALESCE(r.orden, 99999), r.actualizado DESC")->fetchAll();
  $comunidad = array_map(function ($r) use ($st) {
    $d = json_decode((string)($r['datos'] ?? ''), true) ?: [];
    $vis = ruta_u_visible($r, 0);
    return ['codigo' => $r['codigo'], 'titulo' => $vis['titulo'], 'tituloNuevo' => $r['titulo'], 'estado' => $r['estado'], 'cambios' => $r['estado'] === 'solicitada' && !empty($r['aprobada']),
      'autor' => (string)($d['nombre'] ?? '') ?: (string)$r['autor_nombre'] ?: ANONIMO, 'paradas' => count(json_decode((string)$vis['paradas'], true) ?: []),
      'orden' => $r['orden'] === null ? null : (int)$r['orden'], 'actualizado' => substr((string)$r['actualizado'], 0, 16), 'url' => "/fotografos/rutas/u/{$r['codigo']}/"]
      + ($st["u:{$r['codigo']}"] ?? ['v30' => 0, 'compartidas' => 0, 'fotos' => 0]);
  }, $cu);
  return ['ordenSitio' => ajuste($pdo, 'orden_rutas', 'manual'), 'criterios' => ORDEN_RUTAS, 'comunidad' => $comunidad, 'rutas' => array_map(function ($r) use ($st) {
    $d = json_decode((string)($r['datos'] ?? ''), true) ?: [];
    return ruta_curada_publica($r, true) + ['id' => (int)$r['id'], 'clienteId' => $r['cliente_id'] ? (int)$r['cliente_id'] : null,
      'autor' => $r['cliente_id'] ? ((string)($d['nombre'] ?? '') ?: (string)$r['autor']) : 'Hora Dorada',
      'v30' => (int)$r['v30'], 'fotos' => (int)$r['fotos'], 'compartidas' => (int)($st[$r['slug']]['compartidas'] ?? 0), 'orden' => (int)$r['orden'],
      'actualizado' => substr((string)$r['actualizado'], 0, 16)];
  }, $rs)];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true] + $lista());

exigir_post();
$d = cuerpo_json(200000);
$accion = (string)($d['accion'] ?? '');
$ruta = function (int $id) use ($pdo): array {
  $q = $pdo->prepare('SELECT * FROM rutas_curadas WHERE id = ?');
  $q->execute([$id]);
  $r = $q->fetch();
  if (!$r) responder(404, ['ok' => false, 'error' => 'ruta']);
  return $r;
};
$url = fn(string $slug) => url_base() . "/fotografos/rutas/$slug/";

if ($accion === 'guardar') {
  $t = fn($k, $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
  $r = ['titulo' => $t('titulo', 120), 'lugar' => $t('lugar', 120), 'modo' => $t('modo', 12), 'resumen' => $t('resumen', 600), 'cuando' => $t('cuando', 600), 'ojo' => $t('ojo', 600)];
  $estado = in_array($d['estado'] ?? '', ESTADOS_RUTA, true) ? $d['estado'] : 'borrador';
  if (mb_strlen($r['titulo']) < 3) responder(400, ['ok' => false, 'error' => 'titulo']);
  if ($r['lugar'] === '') responder(400, ['ok' => false, 'error' => 'lugar']);
  if (!in_array($r['modo'], MODOS_RUTA, true)) $r['modo'] = 'a pie';

  // Paradas: cada una es un spot del mapa (toma su ubicación) o un lugar nuevo con coordenadas, que al guardar se da de alta como spot.
  $buscaSpot = $pdo->prepare("SELECT slug, nombre, lat, lng FROM spots WHERE slug = ? AND estado = 'publicado' AND lat IS NOT NULL");
  $paradas = []; $claves = [];
  foreach (array_slice(is_array($d['paradas'] ?? null) ? $d['paradas'] : [], 0, 20) as $p) {
    if (!is_array($p)) continue;
    $x = ['nombre' => mb_substr(trim(strip_tags((string)($p['nombre'] ?? ''))), 0, 120), 'nota' => mb_substr(trim(strip_tags((string)($p['nota'] ?? ''))), 0, 400),
      'momento' => in_array($p['momento'] ?? '', LUCES, true) ? $p['momento'] : 'todo'];
    $spot = is_string($p['spot'] ?? null) ? $p['spot'] : '';
    if ($spot !== '') {
      $buscaSpot->execute([$spot]);
      $s = $buscaSpot->fetch();
      if (!$s) responder(400, ['ok' => false, 'error' => 'spot', 'detalle' => $spot]);
      $x['spot'] = $s['slug'];
      $x['nombre'] = $x['nombre'] ?: $s['nombre'];
      $x['lat'] = round((float)$s['lat'], 6); $x['lng'] = round((float)$s['lng'], 6);
    } else {
      $lat = is_numeric($p['lat'] ?? null) ? (float)$p['lat'] : null; $lng = is_numeric($p['lng'] ?? null) ? (float)$p['lng'] : null;
      if ($lat === null || $lng === null || !en_mexico($lat, $lng)) responder(400, ['ok' => false, 'error' => 'ubicacion', 'detalle' => $x['nombre']]);
      $x['lat'] = round($lat, 6); $x['lng'] = round($lng, 6);
    }
    if (mb_strlen($x['nombre']) < 2) responder(400, ['ok' => false, 'error' => 'parada']);
    // La clave amarra la foto de la parada: se conserva al editar (aunque cambie el nombre) y no se repite en la ruta.
    $c = is_string($p['clave'] ?? null) && preg_match('/^[a-z0-9-]{1,90}$/', $p['clave']) ? $p['clave'] : clave_parada($x);
    $c = substr($c, 0, 86) ?: 'parada';
    $base = $c; $i = 2;
    while (isset($claves[$c])) $c = "$base-" . $i++;
    $claves[$c] = true;
    $x['clave'] = $c;
    $paradas[] = $x;
  }
  if (count($paradas) < 2) responder(400, ['ok' => false, 'error' => 'paradas']);
  $json = json_encode($paradas, JSON_UNESCAPED_UNICODE);
  $autor = autor_elegido($pdo, $yo, $d['autor'] ?? '');

  $id = (int)($d['id'] ?? 0);
  if ($id) {
    $v = $ruta($id);
    $pdo->prepare('UPDATE rutas_curadas SET titulo=?, lugar=?, modo=?, resumen=?, cuando=?, ojo=?, paradas=?, estado=?, cliente_id=?, actualizado=NOW() WHERE id=?')
      ->execute([$r['titulo'], $r['lugar'], $r['modo'], $r['resumen'], $r['cuando'], $r['ojo'], $json, $estado, $autor, $id]);
    $slug = $v['slug'];
    registrar_accion($pdo, $yo, 'Ruta curada: editó', "«{$r['titulo']}» ($estado) · " . $url($slug));
  } else {
    // El slug nace del título y ya no cambia (es el link que se comparte).
    $base = substr(slug_de($r['titulo']), 0, 70) ?: 'ruta';
    $slug = $base; $i = 2;
    $ya = $pdo->prepare('SELECT COUNT(*) FROM rutas_curadas WHERE slug = ?');
    while (true) { $ya->execute([$slug]); if (!(int)$ya->fetchColumn() && !in_array($slug, ['armar', 'u', 'ver'], true)) break; $slug = "$base-" . $i++; }
    $orden = (int)$pdo->query('SELECT COALESCE(MAX(orden), -1) + 1 FROM rutas_curadas')->fetchColumn();
    $pdo->prepare('INSERT INTO rutas_curadas (slug, titulo, lugar, modo, resumen, cuando, ojo, paradas, estado, orden, cliente_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$slug, $r['titulo'], $r['lugar'], $r['modo'], $r['resumen'], $r['cuando'], $r['ojo'], $json, $estado, $orden, $autor]);
    $id = (int)$pdo->lastInsertId();
    registrar_accion($pdo, $yo, 'Ruta curada: alta', "«{$r['titulo']}» ($estado) · " . $url($slug));
  }
  // Toda parada es un spot: los lugares nuevos se dan de alta como spots (firmados por quien guarda) y su foto pasa al spot.
  paradas_a_spots($pdo, autor_elegido($pdo, $yo, ''));
  fotos_ruta_a_spots($pdo);
  responder(200, ['ok' => true, 'id' => $id, 'slug' => $slug] + $lista());
}

// Reordenar las paradas desde la propia página de la ruta (arrastrando): mismas paradas, otro orden.
if ($accion === 'orden_paradas') {
  $q = $pdo->prepare('SELECT * FROM rutas_curadas WHERE slug = ?');
  $q->execute([(string)($d['slug'] ?? '')]);
  $r = $q->fetch();
  if (!$r) responder(404, ['ok' => false, 'error' => 'ruta']);
  $paradas = json_decode((string)$r['paradas'], true) ?: [];
  $porClave = [];
  foreach ($paradas as $p) $porClave[(string)($p['clave'] ?? clave_parada($p))] = $p;
  $claves = array_values(array_filter(is_array($d['claves'] ?? null) ? $d['claves'] : [], 'is_string'));
  if (count($claves) !== count($porClave) || count(array_unique($claves)) !== count($claves) || array_diff($claves, array_keys($porClave))) responder(400, ['ok' => false, 'error' => 'paradas']);
  $nuevas = array_map(fn($c) => $porClave[$c] + ['clave' => $c], $claves);
  $pdo->prepare('UPDATE rutas_curadas SET paradas = ?, actualizado = NOW() WHERE id = ?')->execute([json_encode($nuevas, JSON_UNESCAPED_UNICODE), $r['id']]);
  registrar_accion($pdo, $yo, 'Ruta curada: reordenó paradas', "«{$r['titulo']}» · " . $url($r['slug']));
  responder(200, ['ok' => true, 'paradas' => $nuevas]);
}

if ($accion === 'estado') {
  $r = $ruta((int)($d['id'] ?? 0));
  $estado = in_array($d['estado'] ?? '', ESTADOS_RUTA, true) ? $d['estado'] : null;
  if (!$estado) responder(400, ['ok' => false, 'error' => 'estado']);
  $pdo->prepare('UPDATE rutas_curadas SET estado = ?, actualizado = NOW() WHERE id = ?')->execute([$estado, $r['id']]);
  registrar_accion($pdo, $yo, ['publicada' => 'Ruta curada: publicó', 'borrador' => 'Ruta curada: pasó a borrador', 'oculta' => 'Ruta curada: ocultó'][$estado], "«{$r['titulo']}»");
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'orden') {
  $up = $pdo->prepare('UPDATE rutas_curadas SET orden = ? WHERE id = ?');
  $upU = $pdo->prepare("UPDATE rutas_usuario SET orden = ? WHERE codigo = ? AND " . SQL_RUTA_U_OFICIAL);
  foreach (array_values(array_slice(is_array($d['ids'] ?? null) ? $d['ids'] : [], 0, 500)) as $i => $id) {
    if (is_string($id) && preg_match('/^u:([a-z0-9]{6,12})$/', $id, $m)) $upU->execute([$i, $m[1]]);
    else $up->execute([$i, (int)$id]);
  }
  registrar_accion($pdo, $yo, 'Ruta curada: reordenó');
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'orden_sitio') {
  $v = (string)($d['valor'] ?? '');
  if (!isset(ORDEN_RUTAS[$v])) responder(400, ['ok' => false, 'error' => 'datos']);
  guardar_ajuste($pdo, 'orden_rutas', $v);
  registrar_accion($pdo, $yo, 'Rutas: orden en el sitio', ORDEN_RUTAS[$v]);
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'borrar') {
  if ($yo['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']);
  $r = $ruta((int)($d['id'] ?? 0));
  if ($r['estado'] === 'publicada') responder(400, ['ok' => false, 'error' => 'publicada']);
  $q = $pdo->prepare('SELECT archivo FROM ruta_fotos WHERE ruta = ?');
  $q->execute([$r['slug']]);
  foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $a) if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink(dir_datos() . "/rutas/$a");
  $pdo->prepare('DELETE FROM ruta_fotos WHERE ruta = ?')->execute([$r['slug']]);
  $pdo->prepare('DELETE FROM rutas_curadas WHERE id = ?')->execute([$r['id']]);
  registrar_accion($pdo, $yo, 'Ruta curada: borró', "«{$r['titulo']}»");
  responder(200, ['ok' => true] + $lista());
}

responder(400, ['ok' => false, 'error' => 'accion']);

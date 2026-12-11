<?php
// Spots de quien tiene sesión: verlos, proponer uno nuevo (con fotos) y sumar fotos a un spot publicado.
// Todo lo nuevo queda "pendiente" hasta que el admin lo aprueba.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const AVISOS = 'contacto@wiseminds.mx';
const MAX_FOTOS_SPOT = 6;

$pdo = exigir_db();
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
asegurar_slug($pdo, $c); // dirección de su perfil de comunidad, para darle crédito en lo que comparta

$mios = function () use ($pdo, $id): array {
  $q = $pdo->prepare('SELECT * FROM spots WHERE cliente_id = ? ORDER BY creado DESC');
  $q->execute([$id]);
  $spots = array_map(fn($s) => spot_publico($s) + ['motivo' => (string)$s['motivo'], 'borrarPedido' => (bool)$s['borrar_pedido'], 'fotos' => fotos_spot($pdo, (int)$s['id'], true, true)], $q->fetchAll());
  // Todas las fotos que subió (en sus spots y en los de otros): son las únicas que puede borrar.
  $q = $pdo->prepare("SELECT f.id, f.spot_id, f.archivo, f.estado, f.encuadre, f.ancho, f.alto, f.motivo, s.nombre, s.slug, s.estado AS spot_estado FROM spot_fotos f JOIN spots s ON s.id = f.spot_id
    WHERE f.cliente_id = ? AND (f.estado <> 'rechazada' OR f.revisada >= NOW() - INTERVAL 60 DAY) ORDER BY f.spot_id DESC, f.orden, f.id LIMIT 300");
  $q->execute([$id]);
  $fotos = array_map(fn($f) => ['id' => (int)$f['id'], 'spotId' => (int)$f['spot_id'], 'mini' => mini_spot($f['archivo'], $f['encuadre']),
    'url' => '/api/spot-foto.php?f=' . $f['archivo'], 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'], 'encuadre' => $f['encuadre'], 'estado' => $f['estado'],
    'motivo' => (string)($f['motivo'] ?? ''), 'spot' => $f['nombre'], 'slug' => $f['spot_estado'] === 'publicado' ? $f['slug'] : ''], $q->fetchAll());
  return ['spots' => $spots, 'fotos' => $fotos, 'revision' => tiempo_revision($pdo)];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true] + $mios());

exigir_post();
$accion = (string)($_POST['accion'] ?? '');
$nombre = perfil($c)['nombre'] ?: $c['correo'];

if ($accion === 'resolver') {
  // Liga de Google Maps -> coordenadas, para poner el pin.
  if (!limite_ip('resolver', 30)) responder(429, ['ok' => false, 'error' => 'limite']);
  $co = coords_de_google(mb_substr(trim((string)($_POST['url'] ?? '')), 0, 500));
  if (!$co) responder(400, ['ok' => false, 'error' => 'liga']);
  if (!en_mexico($co[0], $co[1])) responder(400, ['ok' => false, 'error' => 'fuera']);
  responder(200, ['ok' => true, 'lat' => $co[0], 'lng' => $co[1]]);
}

if ($accion === 'crear') {
  if (!limite_ip('spots', 10)) responder(429, ['ok' => false, 'error' => 'limite']);
  if (($_POST['derechos'] ?? '') !== '1') responder(400, ['ok' => false, 'error' => 'derechos']);
  [$s, $err] = leer_spot($_POST);
  if ($err) responder(400, ['ok' => false, 'error' => $err]);
  $archivos = $_FILES['fotos'] ?? null;
  $n = is_array($archivos['name'] ?? null) ? count($archivos['name']) : 0;
  if ($n < 1) responder(400, ['ok' => false, 'error' => 'fotos']);
  // Evita duplicados obvios: otro spot a menos de ~80 m.
  $q = $pdo->prepare("SELECT slug FROM spots WHERE estado <> 'rechazado' AND ABS(lat - ?) < 0.0008 AND ABS(lng - ?) < 0.0008 LIMIT 1");
  $q->execute([$s['lat'], $s['lng']]);
  if ($dup = $q->fetchColumn()) responder(400, ['ok' => false, 'error' => 'duplicado', 'slug' => $dup]);
  $pdo->prepare('INSERT INTO spots (slug, cliente_id, nombre, lat, lng, ciudad, entidad, categoria, luz, acceso, costo, descripcion, anonimo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([slug_libre($pdo, $s['nombre']), $id, $s['nombre'], $s['lat'], $s['lng'], $s['ciudad'], $s['entidad'], $s['categoria'], $s['luz'], $s['acceso'], $s['costo'], $s['descripcion'], ($_POST['anonimo'] ?? '') === '1' ? 1 : 0]);
  $spot = (int)$pdo->lastInsertId();
  $subidas = 0;
  $vistas = [];
  for ($i = 0; $i < min($n, MAX_FOTOS_SPOT); $i++) {
    $h = huella_foto($_POST['huella'][$i] ?? null, (string)$archivos['tmp_name'][$i]);
    if ($h && isset($vistas[$h])) continue; // la misma foto elegida dos veces
    $r = guardar_foto_spot(['error' => $archivos['error'][$i], 'tmp_name' => $archivos['tmp_name'][$i]]);
    if (!is_array($r)) continue;
    if ($h) $vistas[$h] = true;
    $e = leer_encuadre((string)($_POST['encuadre'][$i] ?? ''));
    $pdo->prepare('INSERT INTO spot_fotos (spot_id, cliente_id, archivo, ancho, alto, orden, encuadre, huella) VALUES (?,?,?,?,?,?,?,?)')->execute([$spot, $id, $r[0], $r[1], $r[2], $i, $e, $h]);
    if ($e) miniatura_spot($r[0], $e);
    $subidas++;
  }
  if (!$subidas) { $pdo->prepare('DELETE FROM spots WHERE id = ?')->execute([$spot]); responder(400, ['ok' => false, 'error' => 'tipo']); }
  evento($pdo, $id, 'spot_propuesto', $s['nombre']);
  enviar_correo(AVISOS, "Spot nuevo por revisar: {$s['nombre']}", "$nombre ({$c['correo']}) propuso el spot «{$s['nombre']}» ({$s['ciudad']}, {$s['entidad']}) con $subidas foto(s).\n\nRevísalo en el backoffice: " . url_base() . "/admin/");
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'editar') {
  // Mientras siga en revisión, quien lo propuso corrige sus datos directo (aún no está en el mapa). Ya publicado,
  // los cambios van por spot-propuesta.php y se revisan.
  $q = $pdo->prepare("SELECT * FROM spots WHERE id = ? AND cliente_id = ? AND estado = 'pendiente'");
  $q->execute([(int)($_POST['spot'] ?? 0), $id]);
  $actual = $q->fetch();
  if (!$actual) responder(404, ['ok' => false, 'error' => 'spot']);
  [$s, $err] = leer_spot($_POST + ['lat' => $actual['lat'], 'lng' => $actual['lng']]);
  if ($err) responder(400, ['ok' => false, 'error' => $err]);
  $pdo->prepare('UPDATE spots SET nombre = ?, ciudad = ?, entidad = ?, categoria = ?, luz = ?, acceso = ?, costo = ?, descripcion = ? WHERE id = ?')
    ->execute([$s['nombre'], $s['ciudad'], $s['entidad'], $s['categoria'], $s['luz'], $s['acceso'], $s['costo'], $s['descripcion'], (int)$actual['id']]);
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'foto') {
  if (!limite_ip('spot_fotos', 20)) responder(429, ['ok' => false, 'error' => 'limite']);
  if (($_POST['derechos'] ?? '') !== '1') responder(400, ['ok' => false, 'error' => 'derechos']);
  $q = $pdo->prepare("SELECT id, nombre, cliente_id FROM spots WHERE id = ? AND (estado = 'publicado' OR cliente_id = ?)");
  $q->execute([(int)($_POST['spot'] ?? 0), $id]);
  $s = $q->fetch();
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  $n = $pdo->prepare("SELECT COUNT(*) FROM spot_fotos WHERE spot_id = ? AND cliente_id = ? AND estado <> 'rechazada'");
  $n->execute([$s['id'], $id]);
  if ((int)$n->fetchColumn() >= MAX_FOTOS_SPOT) responder(400, ['ok' => false, 'error' => 'maximo']);
  $h = huella_foto($_POST['huella'] ?? null, (string)($_FILES['foto']['tmp_name'] ?? ''));
  if (foto_repetida($pdo, (int)$s['id'], $h)) responder(409, ['ok' => false, 'error' => 'repetida']);
  $r = guardar_foto_spot($_FILES['foto'] ?? []);
  if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
  $e = leer_encuadre((string)($_POST['encuadre'] ?? ''));
  $pdo->prepare('INSERT INTO spot_fotos (spot_id, cliente_id, archivo, ancho, alto, orden, encuadre, huella) VALUES (?,?,?,?,?,?,?,?)')->execute([$s['id'], $id, $r[0], $r[1], $r[2], time(), $e, $h]);
  if ($e) miniatura_spot($r[0], $e);
  evento($pdo, $id, 'spot_foto', $s['nombre']);
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'pedir_borrar') {
  // Solo es una solicitud: el admin decide si lo oculta o lo mantiene.
  $q = $pdo->prepare("SELECT id, nombre FROM spots WHERE id = ? AND cliente_id = ? AND estado IN ('publicado', 'pendiente') AND borrar_pedido IS NULL");
  $q->execute([(int)($_POST['spot'] ?? 0), $id]);
  $s = $q->fetch();
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  $motivo = mb_substr(trim(strip_tags((string)($_POST['motivo'] ?? ''))), 0, 1000);
  $pdo->prepare('UPDATE spots SET borrar_pedido = NOW(), borrar_motivo = ? WHERE id = ?')->execute([$motivo ?: null, $s['id']]);
  evento($pdo, $id, 'spot_pide_borrar', $s['nombre']);
  enviar_correo(AVISOS, "Piden borrar un spot: {$s['nombre']}", "$nombre ({$c['correo']}) pide borrar el spot «{$s['nombre']}»." . ($motivo ? "\n\nMotivo: $motivo" : '') . "\n\nDecide en el backoffice: " . url_base() . "/admin/");
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'anonimo') {
  // Mostrar u ocultar su nombre en un spot que compartió (el admin siempre sabe quién fue).
  $pdo->prepare('UPDATE spots SET anonimo = ? WHERE id = ? AND cliente_id = ?')->execute([($_POST['valor'] ?? '') === '1' ? 1 : 0, (int)($_POST['spot'] ?? 0), $id]);
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'ordenar') {
  // Nuevo orden de SUS fotos en un spot (ids separados por coma). Las de otras personas no se tocan.
  $ids = array_slice(array_map('intval', explode(',', (string)($_POST['ids'] ?? ''))), 0, 50);
  $q = $pdo->prepare('UPDATE spot_fotos SET orden = ? WHERE id = ? AND cliente_id = ? AND spot_id = ?');
  foreach ($ids as $i => $foto) $q->execute([$i, $foto, $id, (int)($_POST['spot'] ?? 0)]);
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'encuadre') {
  // Cómo se ve SU foto en la miniatura. Vacío = volver a la foto completa. El original no se toca.
  $q = $pdo->prepare('SELECT id, archivo FROM spot_fotos WHERE id = ? AND cliente_id = ?');
  $q->execute([(int)($_POST['id'] ?? 0), $id]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  $e = leer_encuadre((string)($_POST['encuadre'] ?? ''));
  if (!miniatura_spot($f['archivo'], $e)) responder(500, ['ok' => false, 'error' => 'guardar']);
  $pdo->prepare('UPDATE spot_fotos SET encuadre = ? WHERE id = ?')->execute([$e, $f['id']]);
  responder(200, ['ok' => true] + $mios());
}

if ($accion === 'borrar_foto') {
  // Solo sus propias fotos: la condición cliente_id = yo impide tocar las de otros, aunque el spot sea suyo.
  $q = $pdo->prepare('SELECT id, archivo FROM spot_fotos WHERE id = ? AND cliente_id = ?');
  $q->execute([(int)($_POST['id'] ?? 0), $id]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  $pdo->prepare('DELETE FROM spot_fotos WHERE id = ?')->execute([$f['id']]);
  $base = dir_datos() . '/spots/' . $f['archivo'];
  foreach (glob("$base*") ?: [] as $a) @unlink($a); // original, miniatura y versiones con firma
  evento($pdo, $id, 'spot_foto_borrada');
  responder(200, ['ok' => true] + $mios());
}

responder(400, ['ok' => false, 'error' => 'accion']);

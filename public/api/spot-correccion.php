<?php
// Corregir el nombre o la ubicación de un spot ya publicado. Quien tiene cuenta lo propone (con una nota de por qué)
// y el equipo lo aplica o no desde el back (Spots → Revisar). Una corrección pendiente por persona y spot: si manda
// otra, reemplaza la anterior. No suma puntos (para que no se corrija por corregir).
//   GET  ?spot=<id>  → la corrección pendiente de esa persona (si hay) y si quien entra es del equipo (edita directo en el back).
//   POST JSON {spot, nombre?, lat?, lng?, google?, nota}
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');
$c = miembro_actual($pdo);
$yo = $c ? (int)$c['id'] : 0;

$spot = function (int $id) use ($pdo): ?array {
  $q = $pdo->prepare("SELECT * FROM spots WHERE id = ? AND estado = 'publicado'");
  $q->execute([$id]);
  return $q->fetch() ?: null;
};

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $s = $spot((int)($_GET['spot'] ?? 0));
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  $mia = null;
  if ($yo) {
    $q = $pdo->prepare("SELECT nombre, lat, lng, google, nota FROM spot_correcciones WHERE spot_id = ? AND cliente_id = ? AND estado = 'pendiente' ORDER BY id DESC LIMIT 1");
    $q->execute([$s['id'], $yo]);
    $mia = $q->fetch() ?: null;
  }
  responder(200, ['ok' => true, 'sesion' => (bool)$yo, 'equipo' => (bool)equipo_actual($pdo), 'mia' => $mia]);
}

exigir_post();
if (!$yo) responder(401, ['ok' => false, 'error' => 'sesion']);
if (!limite_ip('spot_correccion', 20)) responder(429, ['ok' => false, 'error' => 'limite']);
$d = json_decode((string)file_get_contents('php://input'), true) ?: [];
$s = $spot((int)($d['spot'] ?? 0));
if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);

$nombre = mb_substr(trim(strip_tags((string)($d['nombre'] ?? ''))), 0, 120);
if ($nombre === (string)$s['nombre']) $nombre = '';
if ($nombre !== '' && mb_strlen($nombre) < 3) responder(400, ['ok' => false, 'error' => 'nombre']);
$google = mb_substr(trim((string)($d['google'] ?? '')), 0, 500);
if ($google !== '' && !preg_match('#^https?://#', $google)) $google = '';
$lat = is_numeric($d['lat'] ?? null) ? round((float)$d['lat'], 6) : null;
$lng = is_numeric($d['lng'] ?? null) ? round((float)$d['lng'], 6) : null;
if (($lat === null) !== ($lng === null)) $lat = $lng = null;
if ($lat !== null && !en_mexico($lat, $lng)) responder(400, ['ok' => false, 'error' => 'fuera']);
// Un pin que casi no se movió (menos de ~20 m) no es corrección.
if ($lat !== null && $s['lat'] !== null && abs($lat - (float)$s['lat']) < 0.0002 && abs($lng - (float)$s['lng']) < 0.0002) $lat = $lng = null;
$nota = mb_substr(trim(strip_tags((string)($d['nota'] ?? ''))), 0, 300);
if ($nombre === '' && $lat === null && $google === '') responder(400, ['ok' => false, 'error' => 'nada']);

$pdo->prepare("DELETE FROM spot_correcciones WHERE spot_id = ? AND cliente_id = ? AND estado = 'pendiente'")->execute([$s['id'], $yo]);
$pdo->prepare('INSERT INTO spot_correcciones (spot_id, cliente_id, nombre, lat, lng, google, nota) VALUES (?,?,?,?,?,?,?)')
  ->execute([$s['id'], $yo, $nombre ?: null, $lat, $lng, $google ?: null, $nota]);
$quien = perfil($c)['nombre'] ?: 'Alguien';
$que = implode(', ', array_filter([$nombre ? "nombre → «{$nombre}»" : '', $lat !== null ? 'pin' : '', $google ? 'liga de Google Maps' : '']));
enviar_correo('contacto@wiseminds.mx', "Corrección propuesta: «{$s['nombre']}»", "$quien propone corregir el spot «{$s['nombre']}» ($que)." . ($nota ? "\n\nNota: $nota" : '') . "\n\nRevísala en el back, pestaña Spots.\n\n" . url_base() . "/fotografos/spots/{$s['slug']}/");
responder(200, ['ok' => true]);

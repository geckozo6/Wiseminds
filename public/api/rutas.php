<?php
// Rutas armadas a mano (curadas). Viven en la tabla rutas_curadas; las edita el equipo desde el back (admin/rutas-curadas.php).
// Aquí se sirven al público y se suben sus fotos (una por parada; parada '' es la portada).
//   GET  (sin r)        → rutas publicadas (completas) y la portada de cada una, para el índice y para remezclar.
//                         El equipo ve también borradores y ocultas.
//   GET  ?r=slug        → esa ruta, sus fotos y si quien ve es del equipo (puede editar fotos). ?v=1 cuenta la vista.
//   POST (equipo)       → accion=subir (ruta, parada, foto, autor|credito) | autor (ruta, parada, autor|credito) | quitar (solo admin).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();

$slug = fn($v, int $max) => is_string($v) && preg_match('/^[a-z0-9-]{0,' . $max . '}$/', $v) ? $v : null;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $rol = equipo_actual($pdo)['rol'] ?? null;
  $equipo = $rol !== null;
  $r = $slug($_GET['r'] ?? '', 80);
  header($equipo ? 'Cache-Control: private, no-store' : 'Cache-Control: public, max-age=120');
  if (!$r) {
    $rutas = [];
    foreach ($pdo->query('SELECT * FROM rutas_curadas' . ($equipo ? '' : " WHERE estado = 'publicada'") . ' ORDER BY orden, id') as $x) $rutas[] = ruta_curada_publica($x, $equipo);
    $port = array_map(fn($f) => $f[''], fotos_de_rutas($pdo, null, true));
    responder(200, ['ok' => true, 'rutas' => $rutas, 'portadas' => (object)$port]);
  }
  header('Cache-Control: private, no-store');
  $ruta = ruta_curada($pdo, $r, $equipo);
  if (!$ruta) responder(404, ['ok' => false, 'error' => 'no_existe']);
  if (!$equipo && ($_GET['v'] ?? '') === '1') contar_vista_ruta($pdo, $r);
  responder(200, ['ok' => true, 'admin' => $equipo, 'rol' => $rol, 'ruta' => ruta_curada_publica($ruta, $equipo), 'fotos' => (object)(fotos_de_rutas($pdo, $r)[$r] ?? [])]);
}

exigir_post();
$yo = exigir_equipo($pdo);
header('Cache-Control: private, no-store');
$d = $_POST ?: cuerpo_json(4000);
$r = $slug($d['ruta'] ?? '', 80);
$p = $slug($d['parada'] ?? '', 90);
if (!$r || $p === null) responder(400, ['ok' => false, 'error' => 'datos']);
$validas = rutas_curadas(true);
if (!isset($validas[$r]) || ($p !== '' && !in_array($p, $validas[$r], true))) responder(400, ['ok' => false, 'error' => 'datos']);
// Autoría: crédito escrito (alguien sin perfil) o un perfil de la comunidad; si no se elige, el de quien sube.
$credito = mb_substr(trim(strip_tags((string)($d['credito'] ?? ''))), 0, 120);
$autor = $credito !== '' ? null : autor_elegido($pdo, $yo, $d['autor'] ?? '');
$actual = $pdo->prepare('SELECT archivo FROM ruta_fotos WHERE ruta = ? AND parada = ?');
$actual->execute([$r, $p]);
$viejo = (string)$actual->fetchColumn();
$borrar = function (string $a) { if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink(dir_datos() . "/rutas/$a"); };
$donde = "$r · " . ($p === '' ? 'portada' : $p);

switch ((string)($d['accion'] ?? '')) {
  case 'subir':
    $g = guardar_imagen($_FILES['foto'] ?? [], 'rutas', 2400);
    if (!is_array($g)) responder(400, ['ok' => false, 'error' => $g]);
    if ($g[1] < 1000 && $g[2] < 1000) { $borrar($g[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
    $pdo->prepare('INSERT INTO ruta_fotos (ruta, parada, archivo, ancho, alto, credito, cliente_id) VALUES (?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE archivo = VALUES(archivo), ancho = VALUES(ancho), alto = VALUES(alto), credito = VALUES(credito), cliente_id = VALUES(cliente_id), creado = NOW()')
      ->execute([$r, $p, $g[0], $g[1], $g[2], $credito, $autor]);
    if ($viejo) $borrar($viejo);
    registrar_accion($pdo, $yo, $viejo ? 'Ruta: cambió foto' : 'Ruta: subió foto', $donde);
    break;
  case 'autor':
  case 'credito':
    $pdo->prepare('UPDATE ruta_fotos SET credito = ?, cliente_id = ? WHERE ruta = ? AND parada = ?')->execute([$credito, $autor, $r, $p]);
    registrar_accion($pdo, $yo, 'Ruta: cambió autor de foto', $donde);
    break;
  case 'quitar':
    if ($yo['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']);
    $pdo->prepare('DELETE FROM ruta_fotos WHERE ruta = ? AND parada = ?')->execute([$r, $p]);
    if ($viejo) $borrar($viejo);
    registrar_accion($pdo, $yo, 'Ruta: quitó foto', $donde);
    break;
  default:
    responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, ['ok' => true, 'admin' => true, 'rol' => $yo['rol'], 'fotos' => (object)(fotos_de_rutas($pdo, $r)[$r] ?? [])]);

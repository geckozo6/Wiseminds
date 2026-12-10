<?php
// Fotos de las rutas armadas a mano (lib/rutasCuradas.ts). Las rutas y sus paradas viven en el código;
// aquí solo se guardan sus fotos, que el admin sube desde la propia página de la ruta.
//   GET  ?r=slug        → fotos de esa ruta (por clave de parada; '' es la portada) y si quien ve es admin.
//   GET  (sin r)        → la portada de cada ruta, para el índice.
//   POST (admin)        → accion=subir (ruta, parada, credito, foto) | credito (ruta, parada, credito) | quitar (ruta, parada).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();

$slug = fn($v, int $max) => is_string($v) && preg_match('/^[a-z0-9-]{0,' . $max . '}$/', $v) ? $v : null;
$foto = fn(array $f) => ['url' => url_imagen('rutas', (string)$f['archivo']), 'credito' => (string)$f['credito'], 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto']];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $r = $slug($_GET['r'] ?? '', 80);
  if (!$r) {
    header('Cache-Control: public, max-age=300');
    $port = [];
    foreach ($pdo->query("SELECT * FROM ruta_fotos WHERE parada = ''")->fetchAll() as $f) $port[$f['ruta']] = $foto($f);
    responder(200, ['ok' => true, 'portadas' => $port]);
  }
  header('Cache-Control: private, no-store');
  $q = $pdo->prepare('SELECT * FROM ruta_fotos WHERE ruta = ?');
  $q->execute([$r]);
  $fotos = [];
  foreach ($q->fetchAll() as $f) $fotos[$f['parada']] = $foto($f);
  $admin = admin_actual($pdo) !== null;
  if (!$admin && isset(rutas_curadas()[$r]) && ($_GET['v'] ?? '') === '1') contar_vista_ruta($pdo, $r);
  responder(200, ['ok' => true, 'admin' => $admin, 'fotos' => (object)$fotos]);
}

exigir_post();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
$d = $_POST ?: cuerpo_json(4000);
$r = $slug($d['ruta'] ?? '', 80);
$p = $slug($d['parada'] ?? '', 90);
if (!$r || $p === null) responder(400, ['ok' => false, 'error' => 'datos']);
// Solo rutas y paradas que existen (las publica la compilación en /fotografos/rutas.json).
$validas = rutas_curadas();
if (!isset($validas[$r]) || ($p !== '' && !in_array($p, $validas[$r], true))) responder(400, ['ok' => false, 'error' => 'datos']);
$credito = mb_substr(trim(strip_tags((string)($d['credito'] ?? ''))), 0, 120);
$actual = $pdo->prepare('SELECT archivo FROM ruta_fotos WHERE ruta = ? AND parada = ?');
$actual->execute([$r, $p]);
$viejo = (string)$actual->fetchColumn();
$borrar = function (string $a) { if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink(dir_datos() . "/rutas/$a"); };

switch ((string)($d['accion'] ?? '')) {
  case 'subir':
    $g = guardar_imagen($_FILES['foto'] ?? [], 'rutas', 2400);
    if (!is_array($g)) responder(400, ['ok' => false, 'error' => $g]);
    if ($g[1] < 1000 && $g[2] < 1000) { $borrar($g[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
    $pdo->prepare('INSERT INTO ruta_fotos (ruta, parada, archivo, ancho, alto, credito) VALUES (?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE archivo = VALUES(archivo), ancho = VALUES(ancho), alto = VALUES(alto), credito = VALUES(credito), creado = NOW()')
      ->execute([$r, $p, $g[0], $g[1], $g[2], $credito]);
    if ($viejo) $borrar($viejo);
    break;
  case 'credito':
    $pdo->prepare('UPDATE ruta_fotos SET credito = ? WHERE ruta = ? AND parada = ?')->execute([$credito, $r, $p]);
    break;
  case 'quitar':
    $pdo->prepare('DELETE FROM ruta_fotos WHERE ruta = ? AND parada = ?')->execute([$r, $p]);
    if ($viejo) $borrar($viejo);
    break;
  default:
    responder(400, ['ok' => false, 'error' => 'accion']);
}
$q = $pdo->prepare('SELECT * FROM ruta_fotos WHERE ruta = ?');
$q->execute([$r]);
$fotos = [];
foreach ($q->fetchAll() as $f) $fotos[$f['parada']] = $foto($f);
responder(200, ['ok' => true, 'admin' => true, 'fotos' => (object)$fotos]);

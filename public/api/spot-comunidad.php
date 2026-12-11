<?php
// Lo que la comunidad hace con un spot: marcarlo (quiero ir / ya fui) y aportar datos prácticos.
// GET ?spot=<id>: conteos, resumen de datos y, si hay sesión, lo que marcó y aportó esa persona.
// GET ?guardados=1: los spots que marcó la persona (para su panel).
// POST accion=marcar (spot, tipo, valor) | accion=dato (spot, campo, valor; vacío lo quita).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');
$c = miembro_actual($pdo);
$yo = $c ? (int)$c['id'] : 0;
const TIPOS_MARCA = ['quiero', 'fui', 'favorito'];

$publicado = function (int $id) use ($pdo): ?array {
  $q = $pdo->prepare("SELECT id, nombre FROM spots WHERE id = ? AND estado = 'publicado'");
  $q->execute([$id]);
  return $q->fetch() ?: null;
};
$estado = function (int $spot) use ($pdo, $yo): array {
  $q = $pdo->prepare('SELECT tipo, COUNT(*) FROM spot_marcas WHERE spot_id = ? GROUP BY tipo');
  $q->execute([$spot]);
  $marcas = array_map('intval', $q->fetchAll(PDO::FETCH_KEY_PAIR)) + ['quiero' => 0, 'fui' => 0];
  $mias = []; $misDatos = []; $soyPrimero = false;
  if ($yo) {
    $q = $pdo->prepare('SELECT 1 FROM spot_primero WHERE spot_id = ? AND cliente_id = ?');
    $q->execute([$spot, $yo]);
    $soyPrimero = (bool)$q->fetchColumn();
    $q = $pdo->prepare('SELECT tipo FROM spot_marcas WHERE spot_id = ? AND cliente_id = ?');
    $q->execute([$spot, $yo]);
    $mias = $q->fetchAll(PDO::FETCH_COLUMN);
    $q = $pdo->prepare('SELECT campo, valor FROM spot_datos WHERE spot_id = ? AND cliente_id = ?');
    $q->execute([$spot, $yo]);
    $misDatos = $q->fetchAll(PDO::FETCH_KEY_PAIR);
  }
  return ['ok' => true, 'sesion' => (bool)$yo, 'marcas' => $marcas, 'mias' => $mias, 'datos' => (object)datos_spot($pdo, $spot), 'misDatos' => (object)$misDatos, 'soyPrimero' => $soyPrimero];
};

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  if (isset($_GET['guardados'])) {
    if (!$yo) responder(401, ['ok' => false, 'error' => 'sesion']);
    $q = $pdo->prepare("SELECT s.*, m.tipo, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada
      FROM spot_marcas m JOIN spots s ON s.id = m.spot_id WHERE m.cliente_id = ? AND m.tipo IN ('quiero', 'fui') AND s.estado = 'publicado' ORDER BY m.creado DESC");
    $q->execute([$yo]);
    $r = ['quiero' => [], 'fui' => []];
    foreach ($q->fetchAll() as $s) $r[$s['tipo']][] = spot_publico($s) + ['mini' => mini_portada((string)$s['portada'])];
    responder(200, ['ok' => true] + $r);
  }
  $s = $publicado((int)($_GET['spot'] ?? 0));
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  responder(200, $estado((int)$s['id']));
}

exigir_post();
if (!$yo) responder(401, ['ok' => false, 'error' => 'sesion']);
$s = $publicado((int)($_POST['spot'] ?? 0));
if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
$spot = (int)$s['id'];
$accion = (string)($_POST['accion'] ?? '');

if ($accion === 'marcar') {
  $tipo = (string)($_POST['tipo'] ?? '');
  if (!in_array($tipo, TIPOS_MARCA, true)) responder(400, ['ok' => false, 'error' => 'tipo']);
  if ($tipo === 'favorito' && ($_POST['valor'] ?? '') === '1') {
    $n = $pdo->prepare("SELECT COUNT(*) FROM spot_marcas WHERE cliente_id = ? AND tipo = 'favorito'");
    $n->execute([$yo]);
    if ((int)$n->fetchColumn() >= MAX_FAVORITOS) responder(400, ['ok' => false, 'error' => 'favoritos']);
  }
  if (($_POST['valor'] ?? '') === '1') $pdo->prepare('INSERT IGNORE INTO spot_marcas (cliente_id, spot_id, tipo) VALUES (?,?,?)')->execute([$yo, $spot, $tipo]);
  else $pdo->prepare('DELETE FROM spot_marcas WHERE cliente_id = ? AND spot_id = ? AND tipo = ?')->execute([$yo, $spot, $tipo]);
  responder(200, $estado($spot));
}

if ($accion === 'dato') {
  if (!limite_ip('spot_datos', 60)) responder(429, ['ok' => false, 'error' => 'limite']);
  $campo = (string)($_POST['campo'] ?? '');
  if (!array_key_exists($campo, DATOS_SPOT)) responder(400, ['ok' => false, 'error' => 'campo']);
  $valor = trim(preg_replace('/\s+/u', ' ', strip_tags((string)($_POST['valor'] ?? ''))));
  if ($valor === '') {
    $pdo->prepare('DELETE FROM spot_datos WHERE spot_id = ? AND cliente_id = ? AND campo = ?')->execute([$spot, $yo, $campo]);
    guardar_puntos($pdo, $yo);
    responder(200, $estado($spot));
  }
  $validos = DATOS_SPOT[$campo];
  if ($validos !== null && !in_array($valor, $validos, true)) responder(400, ['ok' => false, 'error' => 'valor']);
  $valor = mb_substr($valor, 0, 80);
  $pdo->prepare('INSERT INTO spot_datos (spot_id, cliente_id, campo, valor) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE valor = VALUES(valor), creado = NOW()')->execute([$spot, $yo, $campo, $valor]);
  $pdo->prepare('INSERT IGNORE INTO spot_primero (spot_id, cliente_id) VALUES (?, ?)')->execute([$spot, $yo]);
  guardar_puntos($pdo, $yo);
  if ($campo === 'sigue' && $valor !== 'abierto') evento($pdo, $yo, 'spot_reporte', "{$s['nombre']}: $valor");
  responder(200, $estado($spot));
}

responder(400, ['ok' => false, 'error' => 'accion']);

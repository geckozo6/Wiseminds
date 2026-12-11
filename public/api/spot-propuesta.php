<?php
// Completar un spot: quien tiene cuenta propone los datos que le faltan (tips, acceso, costo, mejor luz). No se publica
// directo: queda como propuesta, un revisor automático deja su sugerencia y el admin aprueba. Una propuesta por persona y
// spot; mientras siga pendiente la puede corregir. Las fotos van por su propio camino (spot-foto.php) y se suman.
//   GET  ?spot=<id>           → qué le falta al spot y, si hay sesión, la propuesta pendiente de esa persona.
//   POST spot, descripcion, acceso, costo, luz, grupo (opcional: código del grupo desde el que llegó)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');
$c = miembro_actual($pdo);
$yo = $c ? (int)$c['id'] : 0;

$spot = function (int $id) use ($pdo): ?array {
  $q = $pdo->prepare("SELECT s.*, (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS nfotos FROM spots s WHERE s.id = ? AND s.estado = 'publicado'");
  $q->execute([$id]);
  return $q->fetch() ?: null;
};
$mia = function (int $sp) use ($pdo, $yo): ?array {
  if (!$yo) return null;
  $q = $pdo->prepare("SELECT descripcion, acceso, costo, luz, estado, motivo FROM spot_propuestas WHERE spot_id = ? AND cliente_id = ?");
  $q->execute([$sp, $yo]);
  $p = $q->fetch();
  return $p ? array_map(fn($v) => (string)$v, $p) : null;
};

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $s = $spot((int)($_GET['spot'] ?? 0));
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  // Quien compartió el spot lo puede editar aunque no le falte nada: sus cambios pasan por la misma revisión (y no suman puntos).
  $duenio = $yo && (int)$s['cliente_id'] === $yo;
  responder(200, ['ok' => true, 'sesion' => (bool)$yo, 'faltan' => faltan_spot($s, (int)$s['nfotos']), 'mia' => $mia((int)$s['id']), 'duenio' => $duenio,
    'actual' => $duenio ? ['descripcion' => (string)$s['descripcion'], 'acceso' => (string)$s['acceso'], 'costo' => (string)$s['costo'], 'luz' => (string)$s['luz']] : null]);
}

exigir_post();
if (!$yo) responder(401, ['ok' => false, 'error' => 'sesion']);
if (!limite_ip('spot_propuesta', 40)) responder(429, ['ok' => false, 'error' => 'limite']);
$s = $spot((int)($_POST['spot'] ?? 0));
if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
$limpio = fn(string $k, int $max) => mb_substr(trim(preg_replace('/[ \t]+/u', ' ', strip_tags((string)($_POST[$k] ?? '')))), 0, $max);
$desc = $limpio('descripcion', 1200);
$acceso = $limpio('acceso', 20);
$costo = $limpio('costo', 120);
$luz = $limpio('luz', 20);
if ($desc !== '' && mb_strlen($desc) < 40) responder(400, ['ok' => false, 'error' => 'descripcion']);
if ($acceso !== '' && !in_array($acceso, ACCESOS, true)) responder(400, ['ok' => false, 'error' => 'acceso']);
if ($luz !== '' && !in_array($luz, LUCES, true)) responder(400, ['ok' => false, 'error' => 'luz']);
if ($desc === '' && $acceso === '' && $costo === '' && $luz === '') responder(400, ['ok' => false, 'error' => 'vacia']);
$grupo = (string)($_POST['grupo'] ?? '');
if ($grupo !== '') { // solo si el grupo existe y sigue activo
  $q = $pdo->prepare('SELECT 1 FROM spot_grupos WHERE codigo = ? AND activo = 1');
  $q->execute([$grupo]);
  if (!$q->fetchColumn()) $grupo = '';
}
$pdo->prepare("INSERT INTO spot_propuestas (spot_id, cliente_id, descripcion, acceso, costo, luz, grupo) VALUES (?,?,?,?,?,?,?)
  ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), acceso = VALUES(acceso), costo = VALUES(costo), luz = VALUES(luz),
  grupo = IF(VALUES(grupo) <> '', VALUES(grupo), grupo), estado = 'pendiente', motivo = '', revision = NULL, revisado = NULL, actualizado = NOW()")
  ->execute([$s['id'], $yo, $desc ?: null, $acceso ?: null, $costo ?: null, $luz ?: null, $grupo]);
evento($pdo, $yo, 'spot_propuesta', (string)$s['nombre']);
if ((int)$s['cliente_id'] === $yo) enviar_correo('contacto@wiseminds.mx', "Editan un spot: {$s['nombre']}", "Quien compartió «{$s['nombre']}» propone cambios a sus datos.\n\nRevísalos en el backoffice (Completar): " . url_base() . "/admin/");
responder(200, ['ok' => true, 'faltan' => faltan_spot($s, (int)$s['nfotos']), 'mia' => $mia((int)$s['id'])]);

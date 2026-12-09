<?php
// Backoffice del hero: subir fotos, editar lugar, hora y spot, punto de enfoque, activar, ordenar y borrar.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
$lista = fn() => ['ok' => true, 'fotos' => array_map(fn($h) => hero_publica($h) + ['id' => (int)$h['id'], 'activa' => (bool)$h['activa']],
  $pdo->query('SELECT * FROM hero_fotos ORDER BY orden, id')->fetchAll())];
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());

exigir_post();
$d = $_POST ?: cuerpo_json(20000);
$accion = (string)($d['accion'] ?? '');
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);

if ($accion === 'subir') {
  $r = guardar_imagen($_FILES['foto'] ?? [], 'hero', 2400);
  if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
  if ($r[1] < 1200) { @unlink(dir_datos() . '/hero/' . $r[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
  $orden = (int)$pdo->query('SELECT COALESCE(MAX(orden), 0) + 1 FROM hero_fotos')->fetchColumn();
  $pdo->prepare('INSERT INTO hero_fotos (archivo, lugar, hora, alt, orden) VALUES (?,?,?,?,?)')->execute([$r[0], $texto('lugar', 120), $texto('hora', 40), $texto('alt', 200), $orden]);
} elseif ($accion === 'editar') {
  $enfoque = preg_match('/^\d{1,3},\d{1,3}$/', (string)($d['enfoque'] ?? '')) ? (string)$d['enfoque'] : '50,40';
  // Spot: se acepta el slug o la dirección completa de la ficha; tiene que existir.
  $spot = preg_match('~([a-z0-9-]+)/?$~', trim((string)($d['spot'] ?? '')), $m) ? $m[1] : '';
  if ($spot !== '') {
    $q = $pdo->prepare('SELECT 1 FROM spots WHERE slug = ?');
    $q->execute([$spot]);
    if (!$q->fetchColumn()) responder(400, ['ok' => false, 'error' => 'spot']);
  }
  $pdo->prepare('UPDATE hero_fotos SET lugar = ?, hora = ?, alt = ?, enfoque = ?, spot = ?, activa = ? WHERE id = ?')
    ->execute([$texto('lugar', 120), $texto('hora', 40), $texto('alt', 200), $enfoque, $spot ?: null, !empty($d['activa']) ? 1 : 0, (int)($d['id'] ?? 0)]);
} elseif ($accion === 'ordenar') {
  $q = $pdo->prepare('UPDATE hero_fotos SET orden = ? WHERE id = ?');
  foreach (array_slice(array_map('intval', (array)($d['ids'] ?? [])), 0, 50) as $i => $id) $q->execute([$i, $id]);
} elseif ($accion === 'borrar') {
  $q = $pdo->prepare('SELECT archivo FROM hero_fotos WHERE id = ?');
  $q->execute([(int)($d['id'] ?? 0)]);
  $a = (string)$q->fetchColumn();
  if ((int)$pdo->query('SELECT COUNT(*) FROM hero_fotos WHERE activa = 1')->fetchColumn() <= 1) responder(400, ['ok' => false, 'error' => 'ultima']);
  if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink(dir_datos() . "/hero/$a");
  $pdo->prepare('DELETE FROM hero_fotos WHERE id = ?')->execute([(int)($d['id'] ?? 0)]);
} else responder(400, ['ok' => false, 'error' => 'accion']);
responder(200, $lista());

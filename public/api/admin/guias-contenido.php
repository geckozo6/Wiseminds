<?php
// Backoffice (y edición en la propia página): tarjetas de Guías y textos sueltos de las guías.
//   POST accion=guardar {id, titulo, texto, href, lugar, pronto, visible} | alta {seccion} | borrar {id}
//        accion=ordenar {seccion, ids: [...]} | foto (multipart: id, foto) | texto {clave, valor} (valor vacío = vuelve al original)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
$yo = exigir_equipo($pdo);
if ($yo['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']);
header('Cache-Control: private, no-store');
$lista = function () use ($pdo) {
  $textos = [];
  foreach ($pdo->query('SELECT clave, valor FROM guia_textos')->fetchAll() as $t) $textos[$t['clave']] = $t['valor'];
  return ['ok' => true, 'admin' => true, 'tarjetas' => array_map(fn($t) => guia_tarjeta($t, true), $pdo->query('SELECT * FROM guia_tarjetas ORDER BY seccion, orden, id')->fetchAll()), 'textos' => (object)$textos];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());
exigir_post();
$d = $_POST ?: cuerpo_json(20000);
$accion = (string)($d['accion'] ?? '');
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$id = (int)($d['id'] ?? 0);
$existe = function () use ($pdo, $id) {
  $q = $pdo->prepare('SELECT * FROM guia_tarjetas WHERE id = ?'); $q->execute([$id]);
  return $q->fetch() ?: responder(404, ['ok' => false, 'error' => 'tarjeta']);
};

if ($accion === 'guardar') {
  $t = $existe();
  $href = $texto('href', 200);
  // Solo ligas dentro del sitio (o vacías).
  if ($href !== '' && !preg_match('~^/[a-z0-9/_#?=&.-]*$~i', $href)) responder(400, ['ok' => false, 'error' => 'href']);
  if (mb_strlen($texto('titulo', 120)) < 2) responder(400, ['ok' => false, 'error' => 'titulo']);
  $pdo->prepare('UPDATE guia_tarjetas SET titulo = ?, texto = ?, href = ?, lugar = ?, pronto = ?, visible = ? WHERE id = ?')
    ->execute([$texto('titulo', 120), $texto('texto', 400), $href, $texto('lugar', 120), !empty($d['pronto']) ? 1 : 0, !empty($d['visible']) ? 1 : 0, $id]);
  registrar_accion($pdo, $yo, 'Guías: editó tarjeta', "«{$t['titulo']}» ({$t['seccion']})");
} elseif ($accion === 'alta') {
  $sec = (string)($d['seccion'] ?? '');
  if (!in_array($sec, SECCIONES_GUIA, true)) responder(400, ['ok' => false, 'error' => 'seccion']);
  $q = $pdo->prepare('SELECT COALESCE(MAX(orden), -1) + 1 FROM guia_tarjetas WHERE seccion = ?'); $q->execute([$sec]);
  $pdo->prepare('INSERT INTO guia_tarjetas (seccion, titulo, texto, visible, pronto, orden) VALUES (?, ?, ?, 0, 1, ?)')->execute([$sec, 'Nueva tarjeta', 'Escribe de qué va.', (int)$q->fetchColumn()]);
  registrar_accion($pdo, $yo, 'Guías: agregó tarjeta', $sec);
} elseif ($accion === 'borrar') {
  $t = $existe();
  if (!str_starts_with((string)$t['foto'], '/') && preg_match('/^[a-f0-9]{24}$/', (string)$t['foto'])) @unlink(dir_datos() . '/guias/' . $t['foto']);
  $pdo->prepare('DELETE FROM guia_tarjetas WHERE id = ?')->execute([$id]);
  registrar_accion($pdo, $yo, 'Guías: borró tarjeta', "«{$t['titulo']}» ({$t['seccion']})");
} elseif ($accion === 'ordenar') {
  $q = $pdo->prepare('UPDATE guia_tarjetas SET orden = ? WHERE id = ? AND seccion = ?');
  foreach (array_slice(array_map('intval', (array)($d['ids'] ?? [])), 0, 60) as $i => $x) $q->execute([$i, $x, (string)($d['seccion'] ?? '')]);
} elseif ($accion === 'foto') {
  $t = $existe();
  $r = guardar_imagen($_FILES['foto'] ?? [], 'guias', 1800);
  if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
  if (max($r[1], $r[2]) < 800) { @unlink(dir_datos() . '/guias/' . $r[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
  if (!str_starts_with((string)$t['foto'], '/') && preg_match('/^[a-f0-9]{24}$/', (string)$t['foto'])) @unlink(dir_datos() . '/guias/' . $t['foto']);
  $pdo->prepare('UPDATE guia_tarjetas SET foto = ? WHERE id = ?')->execute([$r[0], $id]);
  registrar_accion($pdo, $yo, 'Guías: cambió foto', "«{$t['titulo']}» ({$t['seccion']})");
} elseif ($accion === 'texto') {
  $clave = (string)($d['clave'] ?? '');
  if (!preg_match('/^[a-z0-9:_-]{3,120}$/', $clave)) responder(400, ['ok' => false, 'error' => 'clave']);
  $v = mb_substr(trim(strip_tags((string)($d['valor'] ?? ''))), 0, 3000);
  if ($v === '') $pdo->prepare('DELETE FROM guia_textos WHERE clave = ?')->execute([$clave]);
  else $pdo->prepare('INSERT INTO guia_textos (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)')->execute([$clave, $v]);
  registrar_accion($pdo, $yo, 'Guías: editó texto', $clave);
} else responder(400, ['ok' => false, 'error' => 'accion']);
responder(200, $lista());

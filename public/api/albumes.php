<?php
// Álbumes del portafolio: crear, renombrar y borrar (las fotos de un álbum borrado quedan sin álbum).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const MAX_ALBUMES = 12;

exigir_post();
$pdo = exigir_db();
$c = exigir_cliente($pdo);
$id = (int)$c['id'];
$d = cuerpo_json();
$accion = (string)($d['accion'] ?? '');
$nombre = mb_substr(trim(strip_tags((string)($d['nombre'] ?? ''))), 0, 60);
$album = (int)($d['id'] ?? 0);

if ($accion === 'crear') {
  if ($nombre === '') responder(400, ['ok' => false, 'error' => 'nombre']);
  $n = $pdo->prepare('SELECT COUNT(*) FROM albumes WHERE cliente_id = ?');
  $n->execute([$id]);
  if ((int)$n->fetchColumn() >= MAX_ALBUMES) responder(400, ['ok' => false, 'error' => 'max_albumes']);
  $pdo->prepare('INSERT INTO albumes (cliente_id, nombre, orden) VALUES (?, ?, ?)')->execute([$id, $nombre, time()]);
} elseif ($accion === 'renombrar') {
  if ($nombre === '') responder(400, ['ok' => false, 'error' => 'nombre']);
  $pdo->prepare('UPDATE albumes SET nombre = ? WHERE id = ? AND cliente_id = ?')->execute([$nombre, $album, $id]);
} elseif ($accion === 'borrar') {
  $pdo->prepare('UPDATE fotos SET album_id = NULL WHERE album_id = ? AND cliente_id = ?')->execute([$album, $id]);
  $pdo->prepare('DELETE FROM albumes WHERE id = ? AND cliente_id = ?')->execute([$album, $id]);
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, ['ok' => true, 'albumes' => albumes_de($pdo, $id), 'fotos' => fotos_de($pdo, $id)]);

<?php
// Fotos del portafolio: subir, borrar y elegir portada. Se guardan fuera de la carpeta pública,
// re-codificadas (sin datos EXIF ni ubicación GPS).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const MAX_FOTOS = 40;
const LADO_MAX = 2400;
const LADO_MINI = 700;

exigir_post();
$pdo = exigir_db();
$c = exigir_cliente($pdo);
$id = (int)$c['id'];
$accion = (string)($_POST['accion'] ?? 'subir');

function guardar(GdImage $img, string $ruta): bool {
  return function_exists('imagewebp') ? imagewebp($img, $ruta, 82) : imagejpeg($img, $ruta, 85);
}

function escalar(GdImage $img, int $max): GdImage {
  $w = imagesx($img); $h = imagesy($img);
  $k = min(1, $max / max($w, $h));
  if ($k >= 1) return $img;
  $n = imagecreatetruecolor((int)round($w * $k), (int)round($h * $k));
  imagecopyresampled($n, $img, 0, 0, 0, 0, imagesx($n), imagesy($n), $w, $h);
  return $n;
}

// Álbum del propio cliente, o null (sin álbum).
function album_valido(PDO $pdo, int $cliente): ?int {
  $a = (int)($_POST['album'] ?? 0);
  if ($a <= 0) return null;
  $q = $pdo->prepare('SELECT id FROM albumes WHERE id = ? AND cliente_id = ?');
  $q->execute([$a, $cliente]);
  return $q->fetchColumn() ? $a : null;
}

if ($accion === 'subir') {
  $n = $pdo->prepare('SELECT COUNT(*) FROM fotos WHERE cliente_id = ?');
  $n->execute([$id]);
  if ((int)$n->fetchColumn() >= MAX_FOTOS) responder(400, ['ok' => false, 'error' => 'maximo']);
  $f = $_FILES['foto'] ?? null;
  if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) responder(400, ['ok' => false, 'error' => 'archivo']);
  $info = @getimagesize($f['tmp_name']);
  if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) responder(400, ['ok' => false, 'error' => 'tipo']);
  $img = @imagecreatefromstring((string)file_get_contents($f['tmp_name']));
  if (!$img) responder(400, ['ok' => false, 'error' => 'imagen']);
  $grande = escalar($img, LADO_MAX);
  $nombre = bin2hex(random_bytes(12));
  $dir = dir_fotos($id);
  if (!guardar($grande, "$dir/$nombre") || !guardar(escalar($grande, LADO_MINI), "$dir/$nombre-t")) responder(500, ['ok' => false, 'error' => 'guardar']);
  $hayPortada = $pdo->prepare('SELECT COUNT(*) FROM fotos WHERE cliente_id = ? AND portada = 1');
  $hayPortada->execute([$id]);
  $pdo->prepare('INSERT INTO fotos (cliente_id, album_id, archivo, ancho, alto, portada, orden) VALUES (?, ?, ?, ?, ?, ?, ?)')
    ->execute([$id, album_valido($pdo, $id), "$id-$nombre", imagesx($grande), imagesy($grande), (int)$hayPortada->fetchColumn() === 0 ? 1 : 0, time()]);
} elseif ($accion === 'ordenar') {
  // Recibe los ids en el nuevo orden (separados por coma). Solo toca fotos del propio cliente.
  $ids = array_slice(array_map('intval', explode(',', (string)($_POST['ids'] ?? ''))), 0, MAX_FOTOS);
  $q = $pdo->prepare('UPDATE fotos SET orden = ? WHERE id = ? AND cliente_id = ?');
  foreach ($ids as $i => $foto) $q->execute([$i, $foto, $id]);
} elseif ($accion === 'album') {
  $pdo->prepare('UPDATE fotos SET album_id = ? WHERE id = ? AND cliente_id = ?')->execute([album_valido($pdo, $id), (int)($_POST['id'] ?? 0), $id]);
} elseif ($accion === 'borrar' || $accion === 'portada') {
  $foto = (int)($_POST['id'] ?? 0);
  $q = $pdo->prepare('SELECT archivo FROM fotos WHERE id = ? AND cliente_id = ?');
  $q->execute([$foto, $id]);
  $archivo = $q->fetchColumn();
  if (!$archivo) responder(404, ['ok' => false, 'error' => 'foto']);
  if ($accion === 'borrar') {
    $pdo->prepare('DELETE FROM fotos WHERE id = ?')->execute([$foto]);
    $base = dir_fotos($id) . '/' . substr((string)$archivo, strlen("$id-"));
    @unlink($base); @unlink("$base-t");
  } else {
    $pdo->prepare('UPDATE fotos SET portada = (id = ?) WHERE cliente_id = ?')->execute([$foto, $id]);
  }
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, ['ok' => true, 'fotos' => fotos_de($pdo, $id)]);

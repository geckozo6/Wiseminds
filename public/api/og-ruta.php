<?php
// Imagen de vista previa (og:image) de una ruta, en JPG 1200×630: WhatsApp no siempre muestra WebP.
//   ?r=slug   ruta curada: su portada; si no tiene, la primera foto de sus paradas.
//   ?u=codigo ruta de la comunidad: la primera foto publicada de sus spots.
// Sin foto, la imagen general de Hora Dorada. Las conversiones se guardan para no rehacerlas en cada visita.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const OG_ANCHO = 1200, OG_ALTO = 630;
$general = function (): never {
  header('Location: /img/fotografos/og-hora-dorada.jpg', true, 302);
  header('Cache-Control: public, max-age=300');
  exit;
};

$pdo = db();
if (!$pdo) $general();
$r = (string)($_GET['r'] ?? ''); $u = (string)($_GET['u'] ?? '');
$origen = null; $firma = '';

// Foto de un spot (respeta la firma que pidió su autor, como spot-foto.php).
$deSpot = function (array $f) use (&$firma, $pdo): string {
  $ruta = dir_datos() . '/spots/' . $f['archivo'];
  if ($f['cliente_id'] && !$f['credito'] && !($f['anonimo'] && (int)$f['spot_autor'] === (int)$f['cliente_id'])) {
    $d = json_decode((string)$f['datos'], true) ?: [];
    $firma = firma_de($d, (string)($d['nombre'] ?? '') ?: (string)$f['nombre'], (int)$f['cliente_id'], $pdo);
  }
  return $ruta;
};
if (preg_match('/^[a-z0-9-]{1,80}$/', $r) && isset(rutas_curadas()[$r])) {
  $q = $pdo->prepare("SELECT parada, archivo FROM ruta_fotos WHERE ruta = ? AND spot_foto_id IS NULL");
  $q->execute([$r]);
  $fotos = array_column($q->fetchAll(), 'archivo', 'parada');
  $paradas = rutas_curadas()[$r];
  // Portada que es una foto de spot (por referencia), si sigue publicada.
  $q = $pdo->prepare("SELECT f.archivo, f.cliente_id, f.credito, s.anonimo, s.cliente_id AS spot_autor, c.nombre, c.datos
    FROM ruta_fotos rf JOIN spot_fotos f ON f.id = rf.spot_foto_id AND f.estado = 'publicada' JOIN spots s ON s.id = f.spot_id LEFT JOIN clientes c ON c.id = f.cliente_id
    WHERE rf.ruta = ? AND rf.parada = ''");
  $q->execute([$r]);
  if ($pf = $q->fetch()) $origen = $deSpot($pf);
  elseif (isset($fotos[''])) $origen = dir_datos() . '/rutas/' . $fotos[''];
  else foreach ($paradas as $p) if (isset($fotos[$p])) { $origen = dir_datos() . '/rutas/' . $fotos[$p]; break; }
  if (!$origen && $paradas) {
    $q = $pdo->prepare("SELECT s.slug, f.archivo, f.cliente_id, f.credito, s.anonimo, s.cliente_id AS spot_autor, c.nombre, c.datos
      FROM spots s JOIN spot_fotos f ON f.spot_id = s.id AND f.estado = 'publicada' LEFT JOIN clientes c ON c.id = f.cliente_id
      WHERE s.estado = 'publicado' AND s.slug IN (" . implode(',', array_fill(0, count($paradas), '?')) . ') ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id');
    $q->execute($paradas);
    $por = [];
    foreach ($q->fetchAll() as $f) $por[$f['slug']] ??= $f;
    foreach ($paradas as $p) if (isset($por[$p])) { $origen = $deSpot($por[$p]); break; }
  }
} elseif (preg_match('/^[a-z0-9]{6,12}$/', $u)) {
  $q = $pdo->prepare("SELECT paradas FROM rutas_usuario WHERE codigo = ? AND estado <> 'borrada'");
  $q->execute([$u]);
  $ids = array_values(array_filter(array_map(fn($p) => (int)($p['id'] ?? 0), json_decode((string)$q->fetchColumn(), true) ?: [])));
  if ($ids) {
    $q = $pdo->prepare("SELECT s.id, f.archivo, f.cliente_id, f.credito, s.anonimo, s.cliente_id AS spot_autor, c.nombre, c.datos
      FROM spots s JOIN spot_fotos f ON f.spot_id = s.id AND f.estado = 'publicada' LEFT JOIN clientes c ON c.id = f.cliente_id
      WHERE s.estado = 'publicado' AND s.id IN (" . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id');
    $q->execute($ids);
    $por = [];
    foreach ($q->fetchAll() as $f) $por[(int)$f['id']] ??= $f;
    foreach ($ids as $i) if (isset($por[$i])) { $origen = $deSpot($por[$i]); break; }
  }
}
if (!$origen || !is_file($origen)) $general();
if ($firma !== '') $origen = foto_firmada($origen, $firma);

// Recorte "cover" a 1200×630 desde el centro, guardado por archivo de origen.
$dir = dir_datos() . '/og';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$destino = "$dir/" . md5($origen . '|' . filemtime($origen)) . '.jpg';
if (!is_file($destino)) {
  $img = @imagecreatefromstring((string)file_get_contents($origen));
  if (!$img) $general();
  $w = imagesx($img); $h = imagesy($img);
  $esc = max(OG_ANCHO / $w, OG_ALTO / $h);
  $cw = (int)round(OG_ANCHO / $esc); $ch = (int)round(OG_ALTO / $esc);
  $lienzo = imagecreatetruecolor(OG_ANCHO, OG_ALTO);
  imagecopyresampled($lienzo, $img, 0, 0, (int)(($w - $cw) / 2), (int)(($h - $ch) / 2), OG_ANCHO, OG_ALTO, $cw, $ch);
  if (!@imagejpeg($lienzo, $destino, 84)) $general();
}
header('Content-Type: image/jpeg');
header('Content-Length: ' . filesize($destino));
header('Cache-Control: public, max-age=3600');
readfile($destino);

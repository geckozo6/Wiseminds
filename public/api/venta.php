<?php
// «Vender mis fotos»: catálogo de originales de quien tiene sesión. Todavía NO hay cobros: aquí se acepta la declaración
// de autoría, se suben los originales (alta resolución, nunca públicos) y el equipo revisa que sean suyos antes de abrir la venta.
//   GET                       → declaración aceptada o no, reglas y sus originales con su estado.
//   POST accion=aceptar       nombre_legal, acepto=1 (guarda quién, cuándo y desde dónde aceptó)
//   POST accion=subir         original (JPG de cámara), vista (copia chica que hace el navegador), titulo, huella (sha-256)
//   POST accion=retirar       id (la quita del catálogo y borra el original)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$pdo = exigir_db();
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
header('Cache-Control: private, no-store');
$datos = json_decode((string)$c['datos'], true) ?: [];

$lista = function () use ($pdo, $id, &$datos): array {
  $q = $pdo->prepare("SELECT * FROM venta_fotos WHERE cliente_id = ? AND estado <> 'retirada' ORDER BY id DESC");
  $q->execute([$id]);
  $fotos = array_map(function ($f) {
    [$cw, $ch] = venta_max_cm((int)$f['ancho'], (int)$f['alto']);
    $x = json_decode((string)$f['exif'], true) ?: [];
    return ['id' => (int)$f['id'], 'mini' => url_imagen('venta', $f['vista']), 'titulo' => $f['titulo'], 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'],
      'mp' => round($f['ancho'] * $f['alto'] / 1e6, 1), 'maxCm' => [$cw, $ch], 'mb' => round($f['bytes'] / 1048576, 1),
      'camara' => $x['camara'] ?? '', 'fecha' => $x['fecha'] ?? '', 'estado' => $f['estado'], 'motivo' => $f['motivo'],
      'alertas' => array_values(array_filter(explode(',', (string)$f['alertas'])))];
  }, $q->fetchAll());
  $v = $datos['venta'] ?? null;
  return ['declaracion' => $v ? ['nombre' => $v['nombre'], 'fecha' => $v['fecha']] : null, 'fotos' => $fotos,
    'reglas' => ['minLargo' => VENTA_MIN_LARGO, 'minMp' => VENTA_MIN_MP, 'maxMb' => VENTA_MAX_MB, 'ppp' => VENTA_PPP]];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true] + $lista());

exigir_post();
$accion = (string)($_POST['accion'] ?? '');

if ($accion === 'aceptar') {
  $nombre = mb_substr(trim(strip_tags((string)($_POST['nombre_legal'] ?? ''))), 0, 120);
  if (mb_strlen($nombre) < 5 || !str_contains($nombre, ' ')) responder(400, ['ok' => false, 'error' => 'nombre']);
  if (($_POST['acepto'] ?? '') !== '1') responder(400, ['ok' => false, 'error' => 'acepto']);
  // Constancia de la aceptación: quién (nombre legal), cuándo, desde qué IP y navegador, y qué versión del texto.
  $datos['venta'] = ['nombre' => $nombre, 'fecha' => date('Y-m-d H:i:s'), 'ip' => (string)($_SERVER['REMOTE_ADDR'] ?? ''),
    'navegador' => mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200), 'version' => VENTA_DECLARACION];
  $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($datos, JSON_UNESCAPED_UNICODE), $id]);
  evento($pdo, $id, 'venta_declaracion', $nombre);
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'subir') {
  if (empty($datos['venta'])) responder(400, ['ok' => false, 'error' => 'declaracion']);
  if (!limite_ip('venta_subir', 30)) responder(429, ['ok' => false, 'error' => 'limite']);
  $o = $_FILES['original'] ?? null;
  if (!$o || ($o['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($o['tmp_name'])) {
    responder(400, ['ok' => false, 'error' => in_array($o['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'pesada' : 'archivo']);
  }
  if ($o['size'] > VENTA_MAX_MB * 1048576) responder(400, ['ok' => false, 'error' => 'pesada']);
  $info = @getimagesize($o['tmp_name']);
  if (!$info || $info[2] !== IMAGETYPE_JPEG) responder(400, ['ok' => false, 'error' => 'tipo']);
  [$w, $h] = $info;
  if (max($w, $h) < VENTA_MIN_LARGO || $w * $h < VENTA_MIN_MP * 1e6) responder(400, ['ok' => false, 'error' => 'chica', 'ancho' => $w, 'alto' => $h]);
  $huella = hash_file('sha256', $o['tmp_name']);
  $q = $pdo->prepare("SELECT cliente_id FROM venta_fotos WHERE huella = ? AND estado <> 'retirada'");
  $q->execute([$huella]);
  $duenos = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
  if (in_array($id, $duenos, true)) responder(400, ['ok' => false, 'error' => 'repetida']);

  // Revisión automática: no decide, deja alertas para quien revisa.
  $exif = venta_exif($o['tmp_name']);
  $nombres = [$datos['venta']['nombre'], (string)($datos['nombre'] ?? ''), (string)$c['nombre']];
  $firma = trim(($exif['autor'] ?? '') . ' ' . ($exif['copyright'] ?? ''));
  $alertas = [];
  if (empty($exif['camara'])) $alertas[] = 'sin_camara';          // sin datos de cámara: capturas, descargas o archivos re-exportados sin metadatos
  if (empty($exif['fecha'])) $alertas[] = 'sin_fecha';
  if ($firma !== '' && !array_filter($nombres, fn($n) => $n !== '' && venta_mismo_nombre($firma, $n))) $alertas[] = 'firma_otra'; // el archivo dice que es de otra persona
  if ($duenos) $alertas[] = 'otra_cuenta';                         // el mismo archivo ya lo subió otra cuenta
  $q = $pdo->prepare("SELECT COUNT(*) FROM spot_fotos WHERE huella = ? AND cliente_id <> ?");
  $q->execute([$huella, $id]);
  if ((int)$q->fetchColumn() > 0) $alertas[] = 'otra_cuenta';

  // La vista chica (la hace el navegador) es lo único que se muestra; el original se guarda aparte y no se sirve.
  $v = $_FILES['vista'] ?? null;
  if (!$v || ($v['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($v['tmp_name'])) responder(400, ['ok' => false, 'error' => 'archivo']);
  $img = @imagecreatefromstring((string)file_get_contents($v['tmp_name']));
  if (!$img || max(imagesx($img), imagesy($img)) > 2400) responder(400, ['ok' => false, 'error' => 'archivo']);
  $nombre = bin2hex(random_bytes(12));
  $dv = dir_datos() . '/venta';
  $dorig = dir_datos() . '/originales';
  foreach ([$dv, $dorig] as $d) if (!is_dir($d)) @mkdir($d, 0700, true);
  $k = min(1, 1200 / max(imagesx($img), imagesy($img)));
  $chica = imagecreatetruecolor((int)round(imagesx($img) * $k), (int)round(imagesy($img) * $k));
  imagecopyresampled($chica, $img, 0, 0, 0, 0, imagesx($chica), imagesy($chica), imagesx($img), imagesy($img));
  if (!imagewebp($chica, "$dv/$nombre", 82)) responder(500, ['ok' => false, 'error' => 'guardar']);
  if (!move_uploaded_file($o['tmp_name'], "$dorig/$nombre.jpg")) { @unlink("$dv/$nombre"); responder(500, ['ok' => false, 'error' => 'guardar']); }
  @chmod("$dorig/$nombre.jpg", 0600);
  $titulo = mb_substr(trim(strip_tags((string)($_POST['titulo'] ?? ''))), 0, 120);
  $pdo->prepare('INSERT INTO venta_fotos (cliente_id, archivo, vista, titulo, ancho, alto, bytes, huella, exif, alertas) VALUES (?,?,?,?,?,?,?,?,?,?)')
    ->execute([$id, $nombre, $nombre, $titulo, $w, $h, (int)$o['size'], $huella, json_encode($exif, JSON_UNESCAPED_UNICODE), implode(',', array_unique($alertas))]);
  evento($pdo, $id, 'venta_original', $titulo);
  enviar_correo('contacto@wiseminds.mx', 'Foto para vender por revisar', ($datos['venta']['nombre']) . " subió un original ({$w}×{$h})" . ($alertas ? ' con alertas: ' . implode(', ', array_unique($alertas)) : '') . ".\n\nRevísalo en el backoffice: " . url_base() . "/admin/?tab=venta");
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'retirar') {
  $q = $pdo->prepare("SELECT * FROM venta_fotos WHERE id = ? AND cliente_id = ? AND estado <> 'retirada'");
  $q->execute([(int)($_POST['id'] ?? 0), $id]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  @unlink(dir_datos() . "/originales/{$f['archivo']}.jpg");
  $pdo->prepare("UPDATE venta_fotos SET estado = 'retirada' WHERE id = ?")->execute([(int)$f['id']]);
  responder(200, ['ok' => true] + $lista());
}

responder(400, ['ok' => false, 'error' => 'accion']);

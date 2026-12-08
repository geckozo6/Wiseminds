<?php
// Sirve una foto de spot. Las aprobadas son públicas; las pendientes solo las ve quien la subió o un admin.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$f = (string)($_GET['f'] ?? '');
$pdo = db();
if (!$pdo || !preg_match('/^[a-f0-9]{24}$/', $f)) { http_response_code(404); exit; }
$q = $pdo->prepare('SELECT f.estado, f.cliente_id, s.estado AS spot FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.archivo = ?');
$q->execute([$f]);
$r = $q->fetch();
if (!$r) { http_response_code(404); exit; }
$publica = $r['estado'] === 'publicada' && $r['spot'] === 'publicado';
if (!$publica) {
  $m = miembro_actual($pdo);
  if (!($m && (int)$m['id'] === (int)$r['cliente_id']) && !admin_actual($pdo)) { http_response_code(404); exit; }
}
$ruta = dir_datos() . "/spots/$f" . (isset($_GET['t']) ? '-t' : '');
if (!is_file($ruta)) { http_response_code(404); exit; }
header('Content-Type: ' . (string)(@getimagesize($ruta)['mime'] ?? 'image/webp'));
header('Content-Length: ' . filesize($ruta));
header('Cache-Control: ' . ($publica ? 'public, max-age=31536000, immutable' : 'private, no-store'));
readfile($ruta);

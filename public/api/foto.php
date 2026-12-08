<?php
// Sirve una foto del portafolio desde la carpeta privada. f = "<cliente>-<nombre>", t=1 para la miniatura.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$f = (string)($_GET['f'] ?? '');
if (!preg_match('/^(\d+)-([a-f0-9]{24})$/', $f, $m)) { http_response_code(404); exit; }
$ruta = dir_datos() . "/fotos/{$m[1]}/{$m[2]}" . (isset($_GET['t']) ? '-t' : '');
if (!is_file($ruta)) { http_response_code(404); exit; }
$tipo = (string)(@getimagesize($ruta)['mime'] ?? 'image/webp');
header("Content-Type: $tipo");
header('Content-Length: ' . filesize($ruta));
header('Cache-Control: public, max-age=31536000, immutable'); // El nombre es único: si cambia la foto, cambia el nombre.
header('X-Robots-Tag: noindex');
readfile($ruta);

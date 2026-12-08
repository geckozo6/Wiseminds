<?php
// Sirve imágenes públicas que no son fotos de spots: fotos de perfil y fotos del hero. El nombre cambia con cada archivo nuevo.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$c = (string)($_GET['c'] ?? '');
$f = (string)($_GET['f'] ?? '');
if (!in_array($c, CARPETAS_IMG, true) || !preg_match('/^[a-f0-9]{24}$/', $f)) { http_response_code(404); exit; }
$ruta = dir_datos() . "/$c/$f";
if (!is_file($ruta)) { http_response_code(404); exit; }
header('Content-Type: ' . (string)(@getimagesize($ruta)['mime'] ?? 'image/webp'));
header('Content-Length: ' . filesize($ruta));
header('Cache-Control: public, max-age=31536000, immutable');
readfile($ruta);

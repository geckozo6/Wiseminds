<?php
// Sugerencias de temas para la sección de guías. Cualquiera puede sugerir; si hay sesión se liga a su cuenta.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
exigir_post();
$d = cuerpo_json(8000);
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa para robots
$pdo = exigir_db();
if (!limite_ip('guias', 5)) responder(429, ['ok' => false, 'error' => 'limite']);
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$tema = $texto('tema', 160);
if (mb_strlen($tema) < 4) responder(400, ['ok' => false, 'error' => 'tema']);
$m = miembro_actual($pdo);
$pdo->prepare('INSERT INTO guia_sugerencias (tema, detalle, escribe, contacto, cliente_id) VALUES (?,?,?,?,?)')
  ->execute([$tema, $texto('detalle', 3000), !empty($d['escribe']) ? 1 : 0, $texto('contacto', 160), $m ? (int)$m['id'] : null]);
responder(200, ['ok' => true]);

<?php
// Cuenta que alguien compartió una página (compartió la imagen, la descargó o copió el link). Una por apertura del
// cuadro de compartir; sirve para ordenar rutas por «más compartidas». No guarda quién.
//   POST destino=/fotografos/rutas/<slug>/ (la dirección de la página, sin dominio)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
exigir_post();
$d = cuerpo_json(2000);
$destino = (string)($d['destino'] ?? $_POST['destino'] ?? '');
if (!preg_match('#^/fotografos/[a-z0-9/_-]{1,100}/?$#', $destino)) responder(400, ['ok' => false, 'error' => 'destino']);
if (!limite_ip('compartido', 60)) responder(429, ['ok' => false, 'error' => 'limite']);
$pdo = exigir_db();
$pdo->prepare('INSERT INTO compartidos (destino, dia, n) VALUES (?, CURDATE(), 1) ON DUPLICATE KEY UPDATE n = n + 1')->execute([rtrim($destino, '/') . '/']);
responder(200, ['ok' => true]);

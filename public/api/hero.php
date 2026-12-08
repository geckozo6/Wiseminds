<?php
// Fotos del hero de la portada (las activas, en su orden). Se administran en el backoffice.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=300');
responder(200, ['ok' => true, 'fotos' => array_map('hero_publica', $pdo->query('SELECT * FROM hero_fotos WHERE activa = 1 ORDER BY orden, id')->fetchAll())]);

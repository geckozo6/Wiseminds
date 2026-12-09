<?php
// Fotos del hero de la portada (las activas, en su orden). Se administran en el backoffice.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=300');
// La liga al spot solo sale si el spot sigue publicado.
$fotos = $pdo->query("SELECT h.*, IF(s.estado = 'publicado', h.spot, NULL) AS spot FROM hero_fotos h LEFT JOIN spots s ON s.slug = h.spot COLLATE utf8mb4_unicode_ci WHERE h.activa = 1 ORDER BY h.orden, h.id")->fetchAll();
responder(200, ['ok' => true, 'fotos' => array_map('hero_publica', $fotos)]);

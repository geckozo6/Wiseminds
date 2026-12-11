<?php
// El «Destacado» de la portada de Hora Dorada: un solo contenido que elige el admin (o null si no hay).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=120');
responder(200, ['ok' => true, 'destacado' => destacado_publico($pdo)]);

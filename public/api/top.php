<?php
// Top de la comunidad: del mes y de siempre.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=300');
responder(200, ['ok' => true, 'mes' => top_comunidad($pdo, date('Y-m-01 00:00:00'), 10), 'siempre' => top_comunidad($pdo, null, 30)]);

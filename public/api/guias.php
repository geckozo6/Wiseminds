<?php
// Contenido administrable de las guías: tarjetas de la página /fotografos/guias/ y textos sueltos (intro y consejos de cada
// tipo de sesión…). Lo ve todo el mundo; si quien pide es admin, también trae lo oculto y avisa que puede editar ahí mismo.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$admin = (equipo_actual($pdo)['rol'] ?? '') === 'admin';
header('Cache-Control: ' . ($admin ? 'private, no-store' : 'public, max-age=300'));
$tarjetas = $pdo->query('SELECT * FROM guia_tarjetas' . ($admin ? '' : ' WHERE visible = 1') . ' ORDER BY seccion, orden, id')->fetchAll();
$textos = [];
foreach ($pdo->query('SELECT clave, valor FROM guia_textos')->fetchAll() as $t) $textos[$t['clave']] = $t['valor'];
responder(200, ['ok' => true, 'admin' => $admin, 'tarjetas' => array_map(fn($t) => guia_tarjeta($t, $admin), $tarjetas), 'textos' => (object)$textos]);

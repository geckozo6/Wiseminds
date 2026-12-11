<?php
// Perfil público de un fotógrafo (para su página /f/<slug>). El dueño lo ve aunque aún no esté publicado.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$pdo = exigir_db();
$slug = (string)($_GET['u'] ?? '');
if (!preg_match('/^[a-z0-9-]{3,40}$/', $slug)) responder(404, ['ok' => false]);
$q = $pdo->prepare("SELECT * FROM clientes WHERE slug = ? AND sector = 'fotografos'");
$q->execute([$slug]);
$c = $q->fetch();
$yo = cliente_actual($pdo);
$esDueno = $c && $yo && (int)$yo['id'] === (int)$c['id'];
$esAdmin = $c && !in_array($c['estado'], ESTADOS_PUBLICOS, true) && admin_actual($pdo); // vista previa desde el backoffice
if (!$c || (!in_array($c['estado'], ESTADOS_PUBLICOS, true) && !$esDueno && !$esAdmin)) responder(404, ['ok' => false]);
$p = perfil($c);
responder(200, ['ok' => true, 'vistaPrevia' => !in_array($c['estado'], ESTADOS_PUBLICOS, true), 'mio' => (bool)$esDueno, 'perfil' => $p, 'fotos' => fotos_de($pdo, (int)$c['id']), 'albumes' => albumes_de($pdo, (int)$c['id'])]);

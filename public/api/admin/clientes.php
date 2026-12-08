<?php
// Backoffice: lista de clientes con conteo por estado.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$admin = exigir_admin($pdo);
$lista = $pdo->query("SELECT c.id, c.sector, c.estado, c.nombre, c.correo, c.whatsapp, c.ciudad, c.slug, c.creado, c.actualizado,
    JSON_UNQUOTE(JSON_EXTRACT(c.datos, '$.listo')) AS listo,
    (SELECT COUNT(*) FROM solicitudes s WHERE s.cliente_id = c.id) AS envios,
    (SELECT COUNT(*) FROM fotos f WHERE f.cliente_id = c.id) AS fotos
  FROM clientes c ORDER BY c.actualizado DESC LIMIT 500")->fetchAll();
responder(200, ['ok' => true, 'admin' => $admin, 'estados' => ESTADOS, 'clientes' => $lista]);

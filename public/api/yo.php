<?php
// Datos del cliente con sesión abierta: perfil, fotos y estado.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = exigir_cliente($pdo);
responder(200, ['ok' => true, 'correo' => $c['correo'], 'estado' => $c['estado'], 'publico' => in_array($c['estado'], ESTADOS_PUBLICOS, true), 'perfil' => perfil($c), 'fotos' => fotos_de($pdo, (int)$c['id']), 'albumes' => albumes_de($pdo, (int)$c['id'])]);

<?php
// Paso 1 del acceso: recibe un correo y, si está registrado, le manda un enlace de entrada.
// Siempre responde lo mismo para no revelar qué correos están registrados.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

exigir_post();
$pdo = exigir_db();
$d = cuerpo_json();
$correo = mb_strtolower(trim((string)($d['correo'] ?? '')));
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);

// Si el correo tiene varios registros, entra con el que tiene panel; si no, con el más reciente.
$q = $pdo->prepare("SELECT id FROM clientes WHERE correo = ? AND estado <> 'cancelado'
  ORDER BY (sector = 'fotografos' AND estado IN ('" . implode("','", ESTADOS_PANEL) . "')) DESC, (sector = 'fotografos') DESC, actualizado DESC LIMIT 1");
$q->execute([$correo]);
$id = $q->fetchColumn();
if ($id) enviar_enlace($pdo, (int)$id, $correo, 'Entra a tu cuenta con este enlace.', (string)($d['ir'] ?? ''));
responder(200, ['ok' => true]);

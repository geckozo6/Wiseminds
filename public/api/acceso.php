<?php
// Paso 1 del acceso: recibe un correo y, si es de un cliente activo, le manda un enlace de entrada.
// Siempre responde lo mismo para no revelar qué correos están registrados.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

exigir_post();
$pdo = exigir_db();
$correo = mb_strtolower(trim((string)(cuerpo_json()['correo'] ?? '')));
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);

// Máximo 3 enlaces por correo cada 15 minutos.
$q = $pdo->prepare("SELECT c.id FROM clientes c WHERE c.correo = ? AND c.sector = 'fotografos' AND c.estado IN ('" . implode("','", ESTADOS_PANEL) . "')");
$q->execute([$correo]);
$id = $q->fetchColumn();
if ($id) {
  $r = $pdo->prepare('SELECT COUNT(*) FROM accesos WHERE cliente_id = ? AND creado > NOW() - INTERVAL 15 MINUTE');
  $r->execute([$id]);
  if ((int)$r->fetchColumn() < 3) {
    $codigo = bin2hex(random_bytes(32));
    $pdo->prepare('INSERT INTO accesos (cliente_id, hash, vence) VALUES (?, ?, NOW() + INTERVAL 15 MINUTE)')->execute([$id, hash('sha256', $codigo)]);
    $enlace = url_base() . '/api/entrar.php?t=' . $codigo;
    enviar_correo($correo, 'Tu enlace para entrar a Hora Dorada',
      "Hola:\n\nEntra a tu panel con este enlace. Vence en 15 minutos y sirve una sola vez:\n\n$enlace\n\nSi no lo pediste, ignora este correo.\n\nHora Dorada");
    evento($pdo, (int)$id, 'acceso_solicitado');
  }
}
responder(200, ['ok' => true]);

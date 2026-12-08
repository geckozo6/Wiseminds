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
} else {
  // No tiene panel todavía: se lo explicamos por correo (solo le llega a esa dirección, así que no revela nada en la página).
  $q = $pdo->prepare('SELECT id, sector, estado FROM clientes WHERE correo = ? ORDER BY actualizado DESC');
  $q->execute([$correo]);
  $otros = $q->fetchAll();
  $q = $pdo->prepare("SELECT COUNT(*) FROM eventos WHERE cliente_id = ? AND tipo = 'acceso_explicado' AND creado > NOW() - INTERVAL 1 HOUR");
  foreach ($otros as $o) {
    $q->execute([$o['id']]);
    if ((int)$q->fetchColumn() > 0 || $o['estado'] === 'cancelado') continue;
    $texto = match ($o['sector']) {
      'fotografos' => "Recibimos tu registro y lo estamos revisando. Tu panel se abre cuando confirmamos tu plan: te mandamos un correo con el enlace en ese momento.",
      'locaciones' => "Recibimos los datos de tu locación y los estamos revisando. Por ahora no hay panel para dueños: las solicitudes de reserva te las mandamos por correo y las confirmamos contigo.",
      default => "Recibimos tus datos y te contactamos para el siguiente paso.",
    };
    enviar_correo($correo, 'Sobre tu acceso a Hora Dorada', "Hola:\n\nPediste entrar al panel con este correo. $texto\n\nSi tienes dudas, responde a este correo.\n\nHora Dorada", 'contacto@wiseminds.mx');
    evento($pdo, (int)$o['id'], 'acceso_explicado', $o['estado']);
    break;
  }
}
responder(200, ['ok' => true]);

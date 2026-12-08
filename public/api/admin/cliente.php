<?php
// Backoffice: detalle de un cliente (GET ?id=) y cambios de estado y notas (POST).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$admin = exigir_admin($pdo);

function detalle(PDO $pdo, int $id): array {
  $q = $pdo->prepare('SELECT * FROM clientes WHERE id = ?');
  $q->execute([$id]);
  $c = $q->fetch();
  if (!$c) responder(404, ['ok' => false, 'error' => 'cliente']);
  $c['datos'] = json_decode((string)$c['datos'], true) ?: [];
  $e = $pdo->prepare('SELECT tipo, detalle, creado FROM eventos WHERE cliente_id = ? ORDER BY id DESC LIMIT 100');
  $e->execute([$id]);
  return ['cliente' => $c, 'eventos' => $e->fetchAll(), 'fotos' => fotos_de($pdo, $id)];
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true] + detalle($pdo, (int)($_GET['id'] ?? 0)));

exigir_post();
$d = cuerpo_json();
$id = (int)($d['id'] ?? 0);
$actual = detalle($pdo, $id)['cliente'];

if (isset($d['estado'])) {
  $nuevo = (string)$d['estado'];
  if (!in_array($nuevo, ESTADOS, true)) responder(400, ['ok' => false, 'error' => 'estado']);
  if ($nuevo !== $actual['estado']) {
    $pdo->prepare('UPDATE clientes SET estado = ? WHERE id = ?')->execute([$nuevo, $id]);
    evento($pdo, $id, 'estado', "{$actual['estado']} → $nuevo ($admin)");
    // Automatización: al pasar a "pago", el fotógrafo recibe la invitación a su panel.
    if (!empty($d['avisar']) && $nuevo === 'pago' && $actual['sector'] === 'fotografos') {
      $ok = enviar_correo($actual['correo'], 'Tu panel de Hora Dorada está listo',
        "Hola" . ($actual['nombre'] ? " {$actual['nombre']}" : '') . ":\n\nYa puedes entrar a tu panel para armar tu página y subir tus fotos:\n\n" . url_base() . "/fotografos/cuenta/\n\nEscribe este mismo correo y te llegará un enlace para entrar.\n\nHora Dorada",
        'contacto@wiseminds.mx');
      evento($pdo, $id, 'correo_bienvenida', $ok ? 'enviado' : 'falló');
    }
    // Al publicarse, le avisamos con su enlace.
    if (!empty($d['avisar']) && $nuevo === 'publicado' && $actual['sector'] === 'fotografos' && $actual['slug']) {
      $ok = enviar_correo($actual['correo'], 'Tu página ya está publicada',
        "Hola" . ($actual['nombre'] ? " {$actual['nombre']}" : '') . ":\n\nTu página ya está en línea:\n\n" . url_base() . "/f/{$actual['slug']}/\n\nCompártela con tus clientes. Puedes seguir cambiando fotos y textos desde tu panel:\n" . url_base() . "/fotografos/cuenta/\n\nHora Dorada",
        'contacto@wiseminds.mx');
      evento($pdo, $id, 'correo_publicado', $ok ? 'enviado' : 'falló');
    }
  }
}
if (array_key_exists('notas', $d)) {
  $pdo->prepare('UPDATE clientes SET notas = ? WHERE id = ?')->execute([mb_substr((string)$d['notas'], 0, 5000), $id]);
  evento($pdo, $id, 'notas', $admin);
}
responder(200, ['ok' => true] + detalle($pdo, $id));

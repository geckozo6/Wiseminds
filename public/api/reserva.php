<?php
// Solicitud de reserva pública: sesión con un fotógrafo (tipo=sesion, u=<slug>) o renta de una locación (tipo=locacion, locacion=<slug>).
// No cobra: queda como "nueva" hasta que el fotógrafo (en su panel) o nosotros (backoffice) la confirmamos.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const AVISOS = 'contacto@wiseminds.mx';

exigir_post();
$d = cuerpo_json();
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa
$pdo = exigir_db();
if (!limite_ip('reservas', 6)) responder(429, ['ok' => false, 'error' => 'limite']);

$txt = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$tipo = $txt('tipo', 10);
$r = [
  'nombre' => $txt('nombre', 120), 'correo' => mb_strtolower($txt('correo', 200)), 'whatsapp' => $txt('whatsapp', 30),
  'fecha' => $txt('fecha', 10), 'hora' => $txt('hora', 5), 'horas' => (int)($d['horas'] ?? 1),
  'personas' => (int)($d['personas'] ?? 0) ?: null, 'sesion' => $txt('sesion', 60) ?: null, 'mensaje' => $txt('mensaje', 1500) ?: null,
];
if (mb_strlen($r['nombre']) < 2) responder(400, ['ok' => false, 'error' => 'nombre']);
if (!filter_var($r['correo'], FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);
if ($r['whatsapp'] !== '' && strlen(preg_replace('/\D/', '', $r['whatsapp'])) < 10) responder(400, ['ok' => false, 'error' => 'whatsapp']);
$dia = DateTime::createFromFormat('!Y-m-d', $r['fecha']);
$hoy = new DateTime('today');
if (!$dia || $dia->format('Y-m-d') !== $r['fecha'] || $dia < $hoy || $dia > (clone $hoy)->modify('+1 year')) responder(400, ['ok' => false, 'error' => 'fecha']);
if (!preg_match('/^([01]?\d|2[0-3]):[0-5]\d$/', $r['hora'])) responder(400, ['ok' => false, 'error' => 'hora']);

$total = null; $clienteId = null; $locacion = null; $para = AVISOS; $que = '';
if ($tipo === 'locacion') {
  $l = locaciones()[$txt('locacion', 80)] ?? null;
  if (!$l) responder(400, ['ok' => false, 'error' => 'locacion']);
  if ($r['horas'] < $l['minHoras'] || $r['horas'] > $l['maxHoras']) responder(400, ['ok' => false, 'error' => 'horas']);
  if (!in_array($r['hora'], $l['inicio'], true)) responder(400, ['ok' => false, 'error' => 'hora']);
  if ($r['personas'] && $r['personas'] > $l['capacidad']) responder(400, ['ok' => false, 'error' => 'personas']);
  $locacion = $l['slug'];
  $total = $l['precioHora'] * $r['horas']; // precio de la página (hoy, de ejemplo)
  $que = $l['name'];
} elseif ($tipo === 'sesion') {
  $q = $pdo->prepare("SELECT * FROM clientes WHERE slug = ? AND sector = 'fotografos'");
  $q->execute([$txt('u', 40)]);
  $c = $q->fetch();
  if (!$c || !in_array($c['estado'], ESTADOS_PUBLICOS, true)) responder(400, ['ok' => false, 'error' => 'fotografo']);
  if ($r['horas'] < 1 || $r['horas'] > 12) responder(400, ['ok' => false, 'error' => 'horas']);
  $clienteId = (int)$c['id'];
  $para = $c['correo'];
  $que = 'sesión con ' . (perfil($c)['nombre'] ?: 'fotógrafo');
} else {
  responder(400, ['ok' => false, 'error' => 'tipo']);
}

$pdo->prepare('INSERT INTO reservas (tipo, cliente_id, locacion, nombre, correo, whatsapp, fecha, hora, horas, personas, sesion, mensaje, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  ->execute([$tipo, $clienteId, $locacion, $r['nombre'], $r['correo'], $r['whatsapp'] ?: null, $r['fecha'], $r['hora'], $r['horas'], $r['personas'], $r['sesion'], $r['mensaje'], $total]);
$id = (int)$pdo->lastInsertId();
evento($pdo, $clienteId, 'reserva_nueva', "#$id");
$r += ['total' => $total];

// Aviso a quien confirma (fotógrafo, o nosotros para las locaciones) y acuse a quien pidió.
$panel = url_base() . ($tipo === 'sesion' ? '/fotografos/cuenta/' : '/admin/');
enviar_correo($para, "Nueva solicitud de reserva: $que", "Llegó una solicitud de reserva para $que.\n\n" . texto_reserva($r) . "\n\nConfírmala o recházala aquí: $panel", $r['correo']);
if ($tipo === 'sesion') enviar_correo(AVISOS, "Reserva #$id: $que", texto_reserva($r));
enviar_correo($r['correo'], "Recibimos tu solicitud: $que", "Hola, {$r['nombre']}.\n\nRecibimos tu solicitud para $que. Todavía no está confirmada: te avisamos por correo en cuanto se revise la disponibilidad.\n\n" . texto_reserva($r) . "\n\nHora Dorada");
responder(200, ['ok' => true, 'id' => $id]);

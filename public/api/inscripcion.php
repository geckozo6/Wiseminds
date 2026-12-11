<?php
// Inscripción a una experiencia con pago. MODO PRUEBA: no hay proveedor de pagos conectado todavía; el pago se marca
// como «prueba» con una referencia falsa. Cuando se conecte el proveedor, aquí se crea el cobro y se confirma por webhook.
//   POST (JSON) c (código), fecha, hora, lugares, nombre, correo, whatsapp
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
exigir_post();
$d = cuerpo_json();
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa
$pdo = exigir_db();
if (!limite_ip('inscripciones', 8)) responder(429, ['ok' => false, 'error' => 'limite']);
$txt = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);

$q = $pdo->prepare("SELECT * FROM experiencias WHERE codigo = ? AND estado = 'publicada'");
$q->execute([preg_replace('/[^a-z0-9]/', '', $txt('c', 12))]);
$e = $q->fetch();
if (!$e) responder(404, ['ok' => false, 'error' => 'experiencia']);
$nombre = $txt('nombre', 120); $correo = mb_strtolower($txt('correo', 200)); $wa = $txt('whatsapp', 30);
$lugares = max(1, min(10, (int)($d['lugares'] ?? 1)));
if (mb_strlen($nombre) < 2) responder(400, ['ok' => false, 'error' => 'nombre']);
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);
if ($wa !== '' && strlen(preg_replace('/\D/', '', $wa)) < 10) responder(400, ['ok' => false, 'error' => 'whatsapp']);

// La fecha tiene que ser una de las de la experiencia, que no haya pasado y con lugar.
$fecha = $txt('fecha', 10); $hora = $txt('hora', 5);
// Bloquea la experiencia mientras se cuenta el cupo y se guarda, para que dos personas no tomen el último lugar.
$pdo->beginTransaction();
$pdo->prepare('SELECT id FROM experiencias WHERE id = ? FOR UPDATE')->execute([(int)$e['id']]);
$f = null;
foreach (fechas_exp($pdo, $e) as $x) if ($x['fecha'] === $fecha && $x['hora'] === $hora) $f = $x;
if (!$f) { $pdo->rollBack(); responder(400, ['ok' => false, 'error' => 'fecha']); }
if ($f['quedan'] < $lugares) { $pdo->rollBack(); responder(409, ['ok' => false, 'error' => 'cupo', 'quedan' => $f['quedan']]); }

$pct = comision_exp($pdo);
$total = (int)$e['precio'] * $lugares;
$comision = (int)round($total * $pct / 100);
$ref = 'PRUEBA-' . strtoupper(bin2hex(random_bytes(4)));
$pdo->prepare('INSERT INTO inscripciones (experiencia_id, fecha, hora, nombre, correo, whatsapp, lugares, total, comision, neto, pct, pago, pago_ref, estado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([(int)$e['id'], $fecha, $hora, $nombre, $correo, $wa, $lugares, $total, $comision, $total - $comision, $pct, 'prueba', $ref, 'pagada']);
$pdo->commit();

$cuando = fecha_larga($fecha) . ($hora ? " a las $hora" : '');
$q = $pdo->prepare('SELECT correo FROM clientes WHERE id = ?');
$q->execute([(int)$e['cliente_id']]);
$org = (string)$q->fetchColumn();
$url = url_base() . '/fotografos/experiencias/ver/?c=' . $e['codigo'];
enviar_correo($correo, "Tu lugar en «{$e['titulo']}»", "Hola, $nombre.\n\nQuedó tu lugar ($lugares) en «{$e['titulo']}», el $cuando.\n" . ($e['lugar'] ? "Dónde: {$e['lugar']}\n" : '') . "Total: $" . number_format($total) . " MXN (pago de prueba, referencia $ref).\n\nDetalles: $url\n\nQuien lo organiza te escribirá antes de la fecha.", $org);
if ($org) enviar_correo($org, "Nueva inscripción: {$e['titulo']}", "$nombre se inscribió ($lugares lugar" . ($lugares > 1 ? 'es' : '') . ") para el $cuando.\nCorreo: $correo" . ($wa ? "\nWhatsApp: $wa" : '') . "\n\nTotal: $" . number_format($total) . " · comisión Hora Dorada ({$pct}%): $" . number_format($comision) . " · recibes: $" . number_format($total - $comision) . "\n(Pago de prueba: todavía no hay cobro real.)\n\nVe tus inscritos en tu panel: " . url_base() . '/fotografos/cuenta/?tab=experiencias', $correo);
responder(200, ['ok' => true, 'inscripcion' => ['ref' => $ref, 'total' => $total, 'lugares' => $lugares, 'fecha' => $fecha, 'hora' => $hora, 'cuando' => $cuando, 'prueba' => true]]);

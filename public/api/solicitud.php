<?php
// Recibe las solicitudes de los cuestionarios (Sitio Listo / Hora Dorada).
// Guarda en MySQL (clientes + solicitudes + eventos), deja un respaldo en archivo privado y avisa por correo.

declare(strict_types=1);
require __DIR__ . '/inc/base.php';

const DESTINO = 'contacto@wiseminds.mx';
const REMITENTE = 'no-responder@wiseminds.mx';
const ORIGENES = ['https://wiseminds.mx', 'https://www.wiseminds.mx', 'https://horadorada.mx', 'https://www.horadorada.mx'];
const SECTORES = ['consultorio', 'legal', 'fotografos', 'locaciones'];
const MAX_BYTES = 20000;
const MAX_POR_HORA = 5;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false, 'error' => 'metodo']);
$local = in_array($_SERVER['SERVER_NAME'] ?? '', ['localhost', '127.0.0.1'], true);
if (!$local && !in_array($_SERVER['HTTP_ORIGIN'] ?? '', ORIGENES, true)) responder(403, ['ok' => false, 'error' => 'origen']);

$cuerpo = file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
if ($cuerpo === false || strlen($cuerpo) > MAX_BYTES) responder(413, ['ok' => false, 'error' => 'tamano']);
$d = json_decode($cuerpo, true);
if (!is_array($d)) responder(400, ['ok' => false, 'error' => 'formato']);

// Campo trampa: las personas no lo ven; los robots lo llenan. Se responde "ok" para no darles pistas.
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]);
unset($d['sitio_web']);

$sector = (string)($d['sector'] ?? '');
if (!in_array($sector, SECTORES, true)) responder(400, ['ok' => false, 'error' => 'sector']);
$correo = mb_strtolower(trim((string)($d['correo'] ?? '')));
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);

// Solo textos cortos, sin estructuras anidadas.
$limpio = [];
foreach ($d as $k => $v) {
  if (!is_string($k) || !preg_match('/^[a-zA-Z0-9_]{1,40}$/', $k) || !is_scalar($v)) continue;
  $limpio[$k] = mb_substr(trim((string)$v), 0, 4000);
}
$limpio['correo'] = $correo;
unset($limpio['sector']);

// Límite por IP (se guarda solo un resumen de la IP, que cambia cada día).
$dir = dir_datos();
$ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('Y-m-d'));
$cuentas = "$dir/limite.json";
$mapa = is_file($cuentas) ? (json_decode((string)file_get_contents($cuentas), true) ?: []) : [];
$hora = date('YmdH');
$mapa = array_filter($mapa, fn($x) => ($x['h'] ?? '') === $hora);
$n = ($mapa[$ip]['n'] ?? 0) + 1;
if ($n > MAX_POR_HORA) responder(429, ['ok' => false, 'error' => 'limite']);
$mapa[$ip] = ['h' => $hora, 'n' => $n];
@file_put_contents($cuentas, json_encode($mapa), LOCK_EX);

$registro = ['fecha' => date('c'), 'sector' => $sector] + $limpio;
$json = json_encode($limpio, JSON_UNESCAPED_UNICODE);

// 1. Base de datos: un cliente por correo y sector; cada envío queda en "solicitudes".
$enBase = false;
$clienteId = null;
if ($pdo = db()) {
  try {
    $pdo->beginTransaction();
    // En locaciones, "nombre" es el del espacio; la persona va en "contacto".
    $nombre = $sector === 'locaciones' ? ($limpio['contacto'] ?? null) : ($limpio['nombre'] ?? null);
    $q = $pdo->prepare('SELECT id FROM clientes WHERE correo = ? AND sector = ? FOR UPDATE');
    $q->execute([$correo, $sector]);
    $clienteId = $q->fetchColumn() ?: null;
    if ($clienteId) {
      $pdo->prepare('UPDATE clientes SET nombre = COALESCE(?, nombre), whatsapp = COALESCE(?, whatsapp), ciudad = COALESCE(?, ciudad), datos = ? WHERE id = ?')
        ->execute([$nombre, $limpio['whatsapp'] ?? null, $limpio['ciudad'] ?? null, $json, $clienteId]);
      evento($pdo, (int)$clienteId, 'solicitud_actualizada');
    } else {
      $pdo->prepare('INSERT INTO clientes (sector, nombre, correo, whatsapp, ciudad, datos) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$sector, $nombre, $correo, $limpio['whatsapp'] ?? null, $limpio['ciudad'] ?? null, $json]);
      $clienteId = (int)$pdo->lastInsertId();
      evento($pdo, $clienteId, 'alta', 'estado: nuevo');
    }
    $pdo->prepare('INSERT INTO solicitudes (cliente_id, sector, datos) VALUES (?, ?, ?)')->execute([$clienteId, $sector, $json]);
    $pdo->commit();
    $enBase = true;
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('wiseminds solicitud: ' . $e->getMessage());
  }
}

// 2. Respaldo en archivo privado (siempre).
$enArchivo = @file_put_contents("$dir/solicitudes.jsonl", json_encode($registro + ['cliente_id' => $clienteId], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX) !== false;

// 3. Aviso por correo.
$lineas = [];
foreach ($registro as $k => $v) $lineas[] = "$k: $v";
if ($clienteId) $lineas[] = "cliente_id: $clienteId";
$asunto = '=?UTF-8?B?' . base64_encode("Nueva solicitud ($sector): " . ($limpio['nombre'] ?? $limpio['contacto'] ?? $correo)) . '?=';
$cabeceras = implode("\r\n", [
  'From: Wiseminds <' . REMITENTE . '>',
  'Reply-To: ' . str_replace(["\r", "\n"], '', $correo),
  'Content-Type: text/plain; charset=UTF-8',
]);
$enviado = @mail(DESTINO, $asunto, implode("\n", $lineas), $cabeceras, '-f' . REMITENTE);

if (!$enBase && !$enArchivo && !$enviado) responder(500, ['ok' => false, 'error' => 'servidor']);
responder(200, ['ok' => true]);

<?php
// Recibe las solicitudes de los cuestionarios (Sitio Listo / Hora Dorada).
// Guarda cada una en un archivo fuera de la carpeta pública y avisa por correo.
// Sin base de datos: prueba de concepto en el hosting compartido.

declare(strict_types=1);
date_default_timezone_set('America/Mexico_City');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

const DESTINO = 'contacto@wiseminds.mx';
const REMITENTE = 'no-responder@wiseminds.mx';
const ORIGENES = ['https://wiseminds.mx', 'https://www.wiseminds.mx'];
const SECTORES = ['consultorio', 'legal', 'fotografos', 'locaciones'];
const MAX_BYTES = 20000;
const MAX_POR_HORA = 5;

function responder(int $codigo, array $datos): void {
  http_response_code($codigo);
  echo json_encode($datos, JSON_UNESCAPED_UNICODE);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false, 'error' => 'metodo']);
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
$local = in_array($_SERVER['SERVER_NAME'] ?? '', ['localhost', '127.0.0.1'], true);
if (!$local && !in_array($origen, ORIGENES, true)) responder(403, ['ok' => false, 'error' => 'origen']);

$cuerpo = file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
if ($cuerpo === false || strlen($cuerpo) > MAX_BYTES) responder(413, ['ok' => false, 'error' => 'tamano']);
$d = json_decode($cuerpo, true);
if (!is_array($d)) responder(400, ['ok' => false, 'error' => 'formato']);

// Campo trampa: las personas no lo ven; los robots lo llenan. Se responde "ok" para no darles pistas.
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]);
unset($d['sitio_web']);

$sector = (string)($d['sector'] ?? '');
if (!in_array($sector, SECTORES, true)) responder(400, ['ok' => false, 'error' => 'sector']);
$correo = trim((string)($d['correo'] ?? ''));
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);

// Solo textos cortos, sin estructuras anidadas.
$limpio = [];
foreach ($d as $k => $v) {
  if (!is_string($k) || !preg_match('/^[a-zA-Z0-9_]{1,40}$/', $k) || !is_scalar($v)) continue;
  $limpio[$k] = mb_substr(trim((string)$v), 0, 4000);
}

// Carpeta privada: un nivel arriba de la carpeta pública; si no se puede, una carpeta bloqueada dentro.
$raiz = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? __DIR__ . '/..'), '/');
$dir = dirname($raiz) . '/wiseminds-datos';
if (!is_dir($dir) && !@mkdir($dir, 0700, true) || !is_writable($dir)) {
  $dir = $raiz . '/_datos';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  if (!file_exists("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
}

// Límite por IP (se guarda solo un resumen de la IP).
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
$guardado = @file_put_contents("$dir/solicitudes.jsonl", json_encode($registro, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX) !== false;

$lineas = [];
foreach ($registro as $k => $v) $lineas[] = "$k: $v";
$asunto = '=?UTF-8?B?' . base64_encode("Nueva solicitud ($sector): " . ($limpio['nombre'] ?? $correo)) . '?=';
$cabeceras = implode("\r\n", [
  'From: Wiseminds <' . REMITENTE . '>',
  'Reply-To: ' . str_replace(["\r", "\n"], '', $correo),
  'Content-Type: text/plain; charset=UTF-8',
]);
$enviado = @mail(DESTINO, $asunto, implode("\n", $lineas), $cabeceras, '-f' . REMITENTE);

if (!$guardado && !$enviado) responder(500, ['ok' => false, 'error' => 'servidor']);
responder(200, ['ok' => true]);

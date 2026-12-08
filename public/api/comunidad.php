<?php
// Registro gratuito en la comunidad (para subir spots y fotos). Si el correo ya existe, solo manda el enlace.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

exigir_post();
$d = cuerpo_json();
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa
$pdo = exigir_db();
if (!limite_ip('comunidad', 5)) responder(429, ['ok' => false, 'error' => 'limite']);
$nombre = mb_substr(trim(strip_tags((string)($d['nombre'] ?? ''))), 0, 120);
$correo = mb_strtolower(trim((string)($d['correo'] ?? '')));
if (mb_strlen($nombre) < 2) responder(400, ['ok' => false, 'error' => 'nombre']);
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);

$q = $pdo->prepare("SELECT id FROM clientes WHERE correo = ? AND estado <> 'cancelado' ORDER BY (sector = 'fotografos') DESC, actualizado DESC LIMIT 1");
$q->execute([$correo]);
$id = (int)$q->fetchColumn();
if (!$id) {
  $q = $pdo->prepare("SELECT id FROM clientes WHERE correo = ? AND sector = 'comunidad'");
  $q->execute([$correo]);
  if ($q->fetchColumn()) responder(200, ['ok' => true]); // registro cancelado: no se reabre solo
  $pdo->prepare("INSERT INTO clientes (sector, estado, nombre, correo, datos) VALUES ('comunidad', 'nuevo', ?, ?, ?)")
    ->execute([$nombre, $correo, json_encode(['nombre' => $nombre], JSON_UNESCAPED_UNICODE)]);
  $id = (int)$pdo->lastInsertId();
  evento($pdo, $id, 'registro_comunidad');
  enviar_enlace($pdo, $id, $correo, "Bienvenido a la comunidad de Hora Dorada. Con este enlace entras a tu cuenta para subir spots y fotos.", 'spots');
} else {
  enviar_enlace($pdo, $id, $correo, 'Ya tenías cuenta. Entra con este enlace.', 'spots');
}
responder(200, ['ok' => true]);

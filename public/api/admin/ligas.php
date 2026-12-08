<?php
// Ligas de redes por verificar: el admin abre el perfil, busca el código en la bio y confirma (o no).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
exigir_admin($pdo);
$lista = fn() => ['ok' => true, 'ligas' => array_map(fn($l) => [
  'id' => (int)$l['id'], 'tipo' => $l['tipo'], 'red' => TIPOS_LIGA[$l['tipo']] ?? $l['tipo'], 'url' => $l['url'], 'codigo' => $l['codigo'],
  'nombre' => (string)((json_decode((string)$l['datos'], true) ?: [])['nombre'] ?? '') ?: (string)$l['nombre'], 'correo' => $l['correo'], 'slug' => $l['slug'],
], $pdo->query("SELECT l.*, c.nombre, c.datos, c.correo, c.slug FROM perfil_ligas l JOIN clientes c ON c.id = l.cliente_id WHERE l.revisar = 1 AND l.verificada IS NULL ORDER BY l.id")->fetchAll())];
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());
exigir_post();
$d = cuerpo_json();
$q = $pdo->prepare('SELECT l.*, c.correo FROM perfil_ligas l JOIN clientes c ON c.id = l.cliente_id WHERE l.id = ?');
$q->execute([(int)($d['id'] ?? 0)]);
$l = $q->fetch();
if (!$l) responder(404, ['ok' => false, 'error' => 'liga']);
$red = TIPOS_LIGA[$l['tipo']] ?? 'red';
if (($d['accion'] ?? '') === 'verificar') {
  $pdo->prepare('UPDATE perfil_ligas SET verificada = NOW(), revisar = 0 WHERE id = ?')->execute([$l['id']]);
  enviar_correo($l['correo'], "Tu $red quedó verificado", "Hola:\n\nYa verificamos tu $red ({$l['url']}). Desde ahora sale con tu crédito en tus fotos y en tu perfil de Hora Dorada, y la gente puede llegar a ti desde ahí.\n\nYa puedes quitar el código {$l['codigo']} de tu bio.\n\nHora Dorada", 'contacto@wiseminds.mx');
} elseif (($d['accion'] ?? '') === 'rechazar') {
  $pdo->prepare('UPDATE perfil_ligas SET revisar = 0 WHERE id = ?')->execute([$l['id']]);
  enviar_correo($l['correo'], "No pudimos verificar tu $red", "Hola:\n\nRevisamos tu $red ({$l['url']}) y no encontramos el código {$l['codigo']} en tu presentación (bio).\n\nAgrégalo, guarda y vuelve a pedir la verificación desde tu panel. Puedes quitarlo en cuanto quede verificado.\n\nHora Dorada", 'contacto@wiseminds.mx');
} else responder(400, ['ok' => false, 'error' => 'accion']);
responder(200, $lista());

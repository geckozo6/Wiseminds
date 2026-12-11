<?php
// Guarda el perfil del fotógrafo.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

exigir_post();
$pdo = exigir_db();
$c = exigir_cliente($pdo);
$d = cuerpo_json();

$limites = ['nombre' => 80, 'especialidad' => 60, 'ciudad' => 80, 'frase' => 140, 'descripcion' => 1500, 'precio' => 8, 'anticipo' => 6, 'instagram' => 40, 'whatsapp' => 20, 'plantilla' => 20, 'venta' => 2, 'margen' => 3, 'ocultos' => 80];
$datos = json_decode((string)($c['datos'] ?? ''), true) ?: [];
foreach ($limites as $k => $max) {
  if (array_key_exists($k, $d) && is_scalar($d[$k])) $datos[$k] = mb_substr(trim(strip_tags((string)$d[$k])), 0, $max);
}
if (($datos['precio'] ?? '') !== '' && !ctype_digit($datos['precio'])) responder(400, ['ok' => false, 'error' => 'precio']);
if (!in_array($datos['plantilla'] ?? '', ['', 'noche', 'galeria', 'editorial', 'mosaico', 'pelicula'], true)) $datos['plantilla'] = 'noche';
if (!in_array($datos['venta'] ?? '', ['', 'si'], true)) $datos['venta'] = '';
// Secciones de la página que el fotógrafo apagó (no todos toman reservas, por ejemplo).
if (isset($datos['ocultos'])) $datos['ocultos'] = implode(',', array_values(array_intersect(explode(',', $datos['ocultos']), ['reservas', 'sobre', 'precios', 'whatsapp', 'instagram'])));
if (($datos['margen'] ?? '') !== '' && (!ctype_digit($datos['margen']) || (int)$datos['margen'] > 300)) responder(400, ['ok' => false, 'error' => 'margen']);

$slug = mb_strtolower(trim((string)($d['slug'] ?? $c['slug'] ?? '')));
if ($slug !== '' && !preg_match('/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/', $slug)) responder(400, ['ok' => false, 'error' => 'slug']);
if ($slug !== '') {
  $q = $pdo->prepare('SELECT id FROM clientes WHERE slug = ? AND id <> ?');
  $q->execute([$slug, $c['id']]);
  if ($q->fetchColumn()) responder(409, ['ok' => false, 'error' => 'slug_ocupado']);
}

$pdo->prepare('UPDATE clientes SET datos = ?, slug = ?, nombre = ?, ciudad = ?, whatsapp = ? WHERE id = ?')
  ->execute([json_encode($datos, JSON_UNESCAPED_UNICODE), $slug ?: null, $datos['nombre'] ?? $c['nombre'], ($datos['ciudad'] ?? '') ?: $c['ciudad'], ($datos['whatsapp'] ?? '') ?: $c['whatsapp'], $c['id']]);
evento($pdo, (int)$c['id'], 'perfil_actualizado');
$c['datos'] = json_encode($datos);
$c['slug'] = $slug;
responder(200, ['ok' => true, 'perfil' => perfil($c)]);

<?php
// Perfil de comunidad de quien tiene sesión: nombre, presentación, firma en sus fotos y sus ligas (que se verifican).
// POST accion=guardar | agregar_liga (tipo, valor) | quitar_liga (id) | verificar_liga (id)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
$slug = asegurar_slug($pdo, $c);

$estado = function () use ($pdo, $id, $slug): array {
  $q = $pdo->prepare('SELECT nombre, datos FROM clientes WHERE id = ?');
  $q->execute([$id]);
  $c = $q->fetch();
  $d = json_decode((string)$c['datos'], true) ?: [];
  $ligas = ligas_de($pdo, $id, false);
  return ['ok' => true, 'slug' => $slug, 'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'bio' => (string)($d['bio'] ?? ''),
    'firma' => !empty($d['firma']), 'textoFirma' => firma_de(['firma' => true], (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], $id, $pdo),
    'ligas' => $ligas, 'visitas' => array_sum(array_column($ligas, 'clics'))];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $estado());

exigir_post();
$accion = (string)($_POST['accion'] ?? '');
$liga = function (int $lid) use ($pdo, $id): array {
  $q = $pdo->prepare('SELECT * FROM perfil_ligas WHERE id = ? AND cliente_id = ?');
  $q->execute([$lid, $id]);
  $l = $q->fetch();
  if (!$l) responder(404, ['ok' => false, 'error' => 'liga']);
  return $l;
};

if ($accion === 'guardar') {
  $d = json_decode((string)$c['datos'], true) ?: [];
  $nombre = mb_substr(trim(strip_tags((string)($_POST['nombre'] ?? ''))), 0, 80);
  if ($nombre === '') responder(400, ['ok' => false, 'error' => 'nombre']);
  $d['nombre'] = $nombre;
  $d['bio'] = mb_substr(trim(strip_tags((string)($_POST['bio'] ?? ''))), 0, 200);
  $d['firma'] = ($_POST['firma'] ?? '') === '1';
  $pdo->prepare('UPDATE clientes SET datos = ?, nombre = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $nombre, $id]);
  responder(200, $estado());
}

if ($accion === 'agregar_liga') {
  $n = $pdo->prepare('SELECT COUNT(*) FROM perfil_ligas WHERE cliente_id = ?');
  $n->execute([$id]);
  if ((int)$n->fetchColumn() >= MAX_LIGAS) responder(400, ['ok' => false, 'error' => 'maximo']);
  [$url, $err] = normalizar_liga((string)($_POST['tipo'] ?? ''), (string)($_POST['valor'] ?? ''));
  if ($err) responder(400, ['ok' => false, 'error' => $err]);
  // La misma liga no puede ser de dos personas ya verificadas.
  $q = $pdo->prepare('SELECT cliente_id FROM perfil_ligas WHERE url = ? AND verificada IS NOT NULL');
  $q->execute([$url]);
  $duena = $q->fetchColumn();
  if ($duena && (int)$duena !== $id) responder(409, ['ok' => false, 'error' => 'ocupada']);
  $codigo = 'HD-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
  $pdo->prepare('INSERT INTO perfil_ligas (cliente_id, tipo, url, codigo) VALUES (?,?,?,?)')->execute([$id, $_POST['tipo'], $url, $codigo]);
  responder(200, $estado());
}

if ($accion === 'quitar_liga') {
  $l = $liga((int)($_POST['id'] ?? 0));
  $pdo->prepare('DELETE FROM perfil_ligas WHERE id = ?')->execute([$l['id']]);
  responder(200, $estado());
}

if ($accion === 'verificar_liga') {
  $l = $liga((int)($_POST['id'] ?? 0));
  if ($l['verificada']) responder(200, $estado());
  if ($l['tipo'] === 'web') {
    // Un sitio web se revisa solo: buscamos el código en la página.
    if (!limite_ip('verificar_web', 20)) responder(429, ['ok' => false, 'error' => 'limite']);
    $html = descargar_publico($l['url']);
    if ($html === null) responder(200, ['aviso' => 'No pudimos abrir tu sitio. Revisa que la liga sea correcta y que cargue sin redirigir a otra dirección.'] + $estado());
    if (!str_contains($html, $l['codigo'])) responder(200, ['aviso' => "No encontramos el código {$l['codigo']} en tu página. Ponlo en cualquier parte visible (o en una etiqueta meta), guarda y vuelve a intentar."] + $estado());
    $pdo->prepare('UPDATE perfil_ligas SET verificada = NOW(), revisar = 0 WHERE id = ?')->execute([$l['id']]);
    responder(200, ['aviso' => '¡Listo! Tu sitio quedó verificado. Ya puedes quitar el código.'] + $estado());
  }
  // Las redes se revisan a mano: el admin abre tu perfil y busca el código en tu presentación (bio).
  $pdo->prepare('UPDATE perfil_ligas SET revisar = 1 WHERE id = ?')->execute([$l['id']]);
  evento($pdo, $id, 'liga_verificar', $l['url']);
  responder(200, ['aviso' => 'Recibido. Revisamos tu perfil (normalmente en menos de un día) y te avisamos por correo. Deja el código en tu bio mientras tanto.'] + $estado());
}

responder(400, ['ok' => false, 'error' => 'accion']);

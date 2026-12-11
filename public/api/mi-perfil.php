<?php
// Perfil de comunidad de quien tiene sesión: nombre, presentación, firma en sus fotos y sus ligas (que se verifican).
// POST accion=guardar | agregar_liga (tipo, valor) | quitar_liga (id) | verificar_liga (id)
declare(strict_types=1);
const SERVICIOS_INTERES = ['talleres', 'venta'];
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
  $q = $pdo->prepare("SELECT f.id, f.archivo, f.encuadre FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado' ORDER BY f.id DESC LIMIT 1000");
  $q->execute([$id]);
  $misFotos = array_map(fn($f) => ['id' => (int)$f['id'], 'mini' => mini_spot($f['archivo'], $f['encuadre']), 'url' => '/api/spot-foto.php?m=2&f=' . $f['archivo'], 'encuadre' => $f['encuadre']], $q->fetchAll());
  return ['ok' => true, 'ref' => ref_de($id), 'avatar' => !empty($d['avatar']) ? url_imagen('avatares', $d['avatar']) : '', 'sesiones' => array_values(array_intersect($d['sesiones'] ?? [], TIPOS_SESION)),
    'portada' => (int)($d['portada'] ?? 0), 'mirada' => array_values(array_intersect(array_map('intval', $d['mirada'] ?? []), array_column($misFotos, 'id'))), 'misFotos' => $misFotos, 'favoritos' => favoritos_de($pdo, $id), 'slug' => $slug, 'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'bio' => (string)($d['bio'] ?? ''),
    'ciudad' => (string)($d['ciudad'] ?? ''), 'entidad' => (string)($d['entidad'] ?? ''), 'disponible' => !empty($d['disponible']), 'oculto' => !empty($d['oculto']),
    'firma' => !empty($d['firma']), 'textoFirma' => firma_de(['firma' => true], (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], $id, $pdo),
    'ligas' => $ligas, 'visitas' => array_sum(array_column($ligas, 'clics')), 'interes' => array_values(array_intersect($d['interes'] ?? [], SERVICIOS_INTERES))];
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
  $d['ciudad'] = mb_substr(trim(strip_tags((string)($_POST['ciudad'] ?? ''))), 0, 60);
  $d['entidad'] = in_array($_POST['entidad'] ?? '', ENTIDADES, true) ? (string)$_POST['entidad'] : '';
  $d['sesiones'] = array_values(array_intersect(explode(',', (string)($_POST['sesiones'] ?? '')), TIPOS_SESION));
  $d['disponible'] = $d['sesiones'] && ($_POST['disponible'] ?? '') === '1';
  $d['oculto'] = ($_POST['oculto'] ?? '') === '1';
  // Foto de portada del perfil: solo una de sus fotos publicadas.
  $q = $pdo->prepare("SELECT f.id FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.id = ? AND f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado'");
  $q->execute([(int)($_POST['portada'] ?? 0), $id]);
  $d['portada'] = (int)$q->fetchColumn();
  // «Su mirada»: hasta 7 de sus fotos publicadas, en el orden en que quiere que se vean en su perfil.
  if (isset($_POST['mirada'])) {
    $pedidas = array_slice(array_values(array_unique(array_filter(array_map('intval', explode(',', (string)$_POST['mirada']))))), 0, 7);
    $validas = [];
    if ($pedidas) {
      $q = $pdo->prepare("SELECT f.id FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado' AND f.id IN (" . implode(',', $pedidas) . ")");
      $q->execute([$id]);
      $validas = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
    }
    $d['mirada'] = array_values(array_filter($pedidas, fn($x) => in_array($x, $validas, true)));
  }
  $pdo->prepare('UPDATE clientes SET datos = ?, nombre = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $nombre, $id]);
  responder(200, $estado());
}

// «Me interesa» en un servicio que todavía no existe (talleres, venta de fotos): nos sirve para saber qué abrir primero.
if ($accion === 'interes') {
  $serv = (string)($_POST['servicio'] ?? '');
  if (!in_array($serv, SERVICIOS_INTERES, true)) responder(400, ['ok' => false, 'error' => 'datos']);
  $d = json_decode((string)$c['datos'], true) ?: [];
  $ya = array_values(array_intersect($d['interes'] ?? [], SERVICIOS_INTERES));
  $quiere = ($_POST['valor'] ?? '') === '1';
  $d['interes'] = $quiere ? array_values(array_unique([...$ya, $serv])) : array_values(array_diff($ya, [$serv]));
  $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
  if ($quiere && !in_array($serv, $ya, true)) enviar_correo('contacto@wiseminds.mx', "Interés en {$serv}", "Un miembro de la comunidad marcó «Me interesa» en {$serv}.\n\nPerfil: " . url_base() . "/fotografos/comunidad/{$slug}/");
  responder(200, $estado());
}

if ($accion === 'avatar' || $accion === 'quitar_avatar') {
  if (!limite_ip('avatar', 20)) responder(429, ['ok' => false, 'error' => 'limite']);
  $d = json_decode((string)$c['datos'], true) ?: [];
  $nuevo = null;
  if ($accion === 'avatar') {
    $r = guardar_imagen($_FILES['foto'] ?? [], 'avatares', 480, 1.0, (string)($_POST['encuadre'] ?? ''));
    if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
    $nuevo = $r[0];
  }
  if (!empty($d['avatar']) && preg_match('/^[a-f0-9]{24}$/', (string)$d['avatar'])) @unlink(dir_datos() . '/avatares/' . $d['avatar']);
  $d['avatar'] = $nuevo;
  $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
  responder(200, $estado());
}

if ($accion === 'favorito') {
  // Sus spots favoritos (de cualquiera, publicados). Salen en su perfil.
  $spot = (int)($_POST['spot'] ?? 0);
  if (($_POST['valor'] ?? '') === '1') {
    $n = $pdo->prepare("SELECT COUNT(*) FROM spot_marcas WHERE cliente_id = ? AND tipo = 'favorito'");
    $n->execute([$id]);
    if ((int)$n->fetchColumn() >= MAX_FAVORITOS) responder(400, ['ok' => false, 'error' => 'favoritos']);
    $pdo->prepare("INSERT IGNORE INTO spot_marcas (cliente_id, spot_id, tipo) SELECT ?, id, 'favorito' FROM spots WHERE id = ? AND estado = 'publicado'")->execute([$id, $spot]);
  } else $pdo->prepare("DELETE FROM spot_marcas WHERE cliente_id = ? AND spot_id = ? AND tipo = 'favorito'")->execute([$id, $spot]);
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

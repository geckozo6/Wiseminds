<?php
// Rutas que arma la comunidad: cualquiera con cuenta arma o remezcla una ruta con spots del mapa.
// Se ven por link (/fotografos/rutas/u/<codigo>/); quien la armó puede pedir que sea oficial y el admin decide.
//   GET  ?c=codigo     → la ruta, sus paradas (spots) y si es de quien la ve.
//   GET  ?mias=1       → las rutas de quien tiene sesión, con sus vistas.
//   GET  ?oficiales=1  → las rutas oficiales de la comunidad (para el índice de rutas).
//   POST accion=guardar (codigo?, titulo, descripcion, base, paradas JSON [{id, nota}])
//        accion=borrar (codigo) | accion=oficializar (codigo)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');

const MIN_PARADAS = 2;
const MAX_PARADAS = 12;

// Spots de una ruta, en su orden. Solo los publicados; los pendientes de quien la armó, solo para esa persona.
$spots_de = function (array $paradas, int $yo) use ($pdo): array {
  $ids = array_values(array_filter(array_map(fn($p) => (int)($p['id'] ?? 0), $paradas)));
  if (!$ids) return [];
  $q = $pdo->prepare("SELECT s.*, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada
    FROM spots s WHERE s.id IN (" . implode(',', array_fill(0, count($ids), '?')) . ")");
  $q->execute($ids);
  $por = [];
  foreach ($q->fetchAll() as $s) $por[(int)$s['id']] = $s;
  $r = [];
  foreach ($paradas as $p) {
    $s = $por[(int)($p['id'] ?? 0)] ?? null;
    if (!$s || $s['lat'] === null) continue;
    $propio = $yo && (int)$s['cliente_id'] === $yo;
    if ($s['estado'] !== 'publicado' && !($propio && $s['estado'] === 'pendiente')) continue;
    $r[] = spot_publico($s) + ['mini' => mini_portada((string)$s['portada']), 'nota' => (string)($p['nota'] ?? '')];
  }
  return $r;
};

$autor = function (int $cliente) use ($pdo): array {
  $q = $pdo->prepare('SELECT nombre, datos, slug FROM clientes WHERE id = ?');
  $q->execute([$cliente]);
  $c = $q->fetch();
  if (!$c) return ['nombre' => ANONIMO, 'url' => ''];
  $d = json_decode((string)$c['datos'], true) ?: [];
  return ['nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'] ?: ANONIMO, 'url' => $c['slug'] ? '/fotografos/comunidad/' . $c['slug'] . '/' : ''];
};

$vistas = function (string $codigo) use ($pdo): array {
  $q = $pdo->prepare("SELECT COALESCE(SUM(n),0) AS total, COALESCE(SUM(IF(dia >= CURDATE() - INTERVAL 30 DAY, n, 0)),0) AS d30 FROM ruta_vistas WHERE ruta = ?");
  $q->execute(["u:$codigo"]);
  $v = $q->fetch();
  return ['total' => (int)$v['total'], 'd30' => (int)$v['d30']];
};

$ruta_publica = function (array $r, int $yo, bool $paradas = true) use ($spots_de, $autor): array {
  // Oficial con cambios en revisión: quien no es su autor sigue viendo la versión aprobada (no se cae del sitio).
  $r = ruta_u_visible($r, $yo);
  $p = json_decode((string)$r['paradas'], true) ?: [];
  return [
    'codigo' => $r['codigo'], 'titulo' => $r['titulo'], 'descripcion' => $r['descripcion'], 'base' => $r['base'], 'estado' => $r['estado'],
    'motivo' => $yo && (int)$r['cliente_id'] === $yo ? $r['motivo'] : '', 'autor' => $autor((int)$r['cliente_id']), 'mia' => $yo && (int)$r['cliente_id'] === $yo,
    'actualizado' => substr((string)$r['actualizado'], 0, 10),
  ] + ($paradas ? ['paradas' => $spots_de($p, $yo)] : ['n' => count($p)]);
};

$codigo_ok = fn($v) => is_string($v) && preg_match('/^[a-z0-9]{6,12}$/', $v) ? $v : null;
$m = miembro_actual($pdo);
$yo = $m ? (int)$m['id'] : 0;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  if (isset($_GET['oficiales'])) {
    $filas = $pdo->query("SELECT * FROM rutas_usuario WHERE " . SQL_RUTA_U_OFICIAL . " ORDER BY COALESCE(orden, 99999), actualizado DESC LIMIT 200")->fetchAll();
    $st = stats_rutas($pdo);
    responder(200, ['ok' => true, 'rutas' => array_map(fn($r) => $ruta_publica($r, 0) + ['orden' => $r['orden'] === null ? null : (int)$r['orden']]
      + ($st["u:{$r['codigo']}"] ?? ['v30' => 0, 'compartidas' => 0, 'fotos' => 0]), $filas)]);
  }
  if (isset($_GET['mias'])) {
    if (!$yo) responder(401, ['ok' => false, 'error' => 'sesion']);
    $q = $pdo->prepare("SELECT * FROM rutas_usuario WHERE cliente_id = ? AND estado <> 'borrada' ORDER BY actualizado DESC");
    $q->execute([$yo]);
    $ocultas = array_map('strval', (json_decode((string)($m['datos'] ?? ''), true) ?: [])['rutasOcultas'] ?? []);
    responder(200, ['ok' => true, 'perfil' => $m['slug'] ?? '', 'rutas' => array_map(fn($r) => $ruta_publica($r, $yo, false) + ['vistas' => $vistas($r['codigo']), 'enPerfil' => !in_array($r['codigo'], $ocultas, true)], $q->fetchAll())]);
  }
  $c = $codigo_ok($_GET['c'] ?? '');
  if (!$c) responder(400, ['ok' => false, 'error' => 'datos']);
  $q = $pdo->prepare("SELECT * FROM rutas_usuario WHERE codigo = ? AND estado <> 'borrada'");
  $q->execute([$c]);
  $r = $q->fetch();
  if (!$r) responder(404, ['ok' => false, 'error' => 'ruta']);
  $admin = admin_actual($pdo) !== null;
  $mia = $yo && (int)$r['cliente_id'] === $yo;
  if (!$mia && !$admin && ($_GET['v'] ?? '') === '1') contar_vista_ruta($pdo, "u:$c");
  responder(200, ['ok' => true, 'ruta' => $ruta_publica($r, $yo) + ($mia || $admin ? ['vistas' => $vistas($c)] : [])]);
}

exigir_post();
if (!$m) responder(401, ['ok' => false, 'error' => 'sesion']);
asegurar_slug($pdo, $m); // su perfil de comunidad, para darle crédito como autor
$d = $_POST ?: cuerpo_json(20000);
$accion = (string)($d['accion'] ?? '');

$mia = function (?string $c) use ($pdo, $yo): ?array {
  if (!$c) return null;
  $q = $pdo->prepare("SELECT * FROM rutas_usuario WHERE codigo = ? AND cliente_id = ? AND estado <> 'borrada'");
  $q->execute([$c, $yo]);
  return $q->fetch() ?: null;
};

if ($accion === 'guardar') {
  if (!limite_ip('rutas_usuario', 60)) responder(429, ['ok' => false, 'error' => 'limite']);
  $titulo = mb_substr(trim(strip_tags((string)($d['titulo'] ?? ''))), 0, 90);
  $desc = mb_substr(trim(strip_tags((string)($d['descripcion'] ?? ''))), 0, 400);
  $base = (string)($d['base'] ?? '');
  if ($base !== '' && !isset(rutas_curadas()[$base]) && !preg_match('/^u:[a-z0-9]{6,12}$/', $base)) $base = '';
  if (mb_strlen($titulo) < 4) responder(400, ['ok' => false, 'error' => 'titulo']);
  $entrada = is_string($d['paradas'] ?? null) ? json_decode($d['paradas'], true) : ($d['paradas'] ?? null);
  if (!is_array($entrada)) responder(400, ['ok' => false, 'error' => 'paradas']);
  $paradas = [];
  foreach ($entrada as $p) {
    $id = (int)($p['id'] ?? 0);
    if ($id > 0 && !in_array($id, array_column($paradas, 'id'), true)) $paradas[] = ['id' => $id, 'nota' => mb_substr(trim(strip_tags((string)($p['nota'] ?? ''))), 0, 200)];
  }
  if (count($paradas) > MAX_PARADAS) responder(400, ['ok' => false, 'error' => 'muchas']);
  // Solo spots que existen: publicados o propuestos por la misma persona (en revisión).
  if (count($spots_de($paradas, $yo)) !== count($paradas) || count($paradas) < MIN_PARADAS) responder(400, ['ok' => false, 'error' => 'paradas']);
  $json = json_encode($paradas, JSON_UNESCAPED_UNICODE);
  $r = $mia($codigo_ok($d['codigo'] ?? ''));
  if ($r) {
    // Si ya era oficial y la cambian, vuelve a revisión para que lo publicado no cambie sin que el admin lo vea.
    // Mientras, en el sitio se sigue viendo la versión aprobada (columna aprobada).
    $estado = $r['estado'] === 'oficial' ? 'solicitada' : $r['estado'];
    if ($r['estado'] === 'oficial') enviar_correo('contacto@wiseminds.mx', "Cambios en una ruta oficial: {$titulo}", "Quien armó la ruta «{$titulo}» la cambió. Sigue publicada la versión aprobada hasta que revises los cambios.\n\n" . url_base() . "/fotografos/rutas/u/{$r['codigo']}/\n\nRevísala en el backoffice (Rutas): " . url_base() . '/admin/');
    $pdo->prepare('UPDATE rutas_usuario SET titulo = ?, descripcion = ?, paradas = ?, estado = ?, actualizado = NOW() WHERE id = ?')->execute([$titulo, $desc, $json, $estado, $r['id']]);
    $codigo = $r['codigo'];
  } else {
    do {
      $codigo = substr(str_shuffle(str_repeat('abcdefghjkmnpqrstuvwxyz23456789', 3)), 0, 7);
      $q = $pdo->prepare('SELECT 1 FROM rutas_usuario WHERE codigo = ?');
      $q->execute([$codigo]);
    } while ($q->fetchColumn());
    $pdo->prepare('INSERT INTO rutas_usuario (codigo, cliente_id, titulo, descripcion, base, paradas) VALUES (?,?,?,?,?,?)')->execute([$codigo, $yo, $titulo, $desc, $base, $json]);
    evento($pdo, $yo, 'ruta_creada', $titulo);
  }
  responder(200, ['ok' => true, 'codigo' => $codigo]);
}

$r = $mia($codigo_ok($d['codigo'] ?? ''));
if (!$r) responder(404, ['ok' => false, 'error' => 'ruta']);

if ($accion === 'borrar') {
  $pdo->prepare("UPDATE rutas_usuario SET estado = 'borrada', actualizado = NOW() WHERE id = ?")->execute([$r['id']]);
  responder(200, ['ok' => true]);
}

// Mostrarla o no en su perfil público (por defecto sí). Se guarda en sus datos: lista de rutas escondidas.
if ($accion === 'perfil') {
  $q = $pdo->prepare('SELECT datos FROM clientes WHERE id = ?');
  $q->execute([$yo]);
  $dc = json_decode((string)$q->fetchColumn(), true) ?: [];
  $ocultas = array_values(array_diff(array_map('strval', $dc['rutasOcultas'] ?? []), [$r['codigo']]));
  if (empty($d['mostrar'])) $ocultas[] = $r['codigo'];
  $dc['rutasOcultas'] = $ocultas;
  $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($dc, JSON_UNESCAPED_UNICODE), $yo]);
  responder(200, ['ok' => true, 'enPerfil' => !in_array($r['codigo'], $ocultas, true)]);
}

if ($accion === 'oficializar') {
  // Para ser oficial: al menos 3 paradas, todas publicadas, y una descripción que diga de qué va.
  $paradas = json_decode((string)$r['paradas'], true) ?: [];
  $publicas = $spots_de($paradas, 0);
  if (count($publicas) < 3 || count($publicas) !== count($paradas)) responder(400, ['ok' => false, 'error' => 'oficial_paradas']);
  if (mb_strlen($r['descripcion']) < 40) responder(400, ['ok' => false, 'error' => 'oficial_descripcion']);
  if ($r['estado'] === 'link') {
    $pdo->prepare("UPDATE rutas_usuario SET estado = 'solicitada', motivo = '', actualizado = NOW() WHERE id = ?")->execute([$r['id']]);
    enviar_correo('contacto@wiseminds.mx', "Ruta para oficializar: {$r['titulo']}", "Piden oficializar la ruta «{$r['titulo']}».\n\n" . url_base() . "/fotografos/rutas/u/{$r['codigo']}/\n\nRevísala en el backoffice: " . url_base() . '/admin/');
  }
  responder(200, ['ok' => true]);
}

responder(400, ['ok' => false, 'error' => 'accion']);

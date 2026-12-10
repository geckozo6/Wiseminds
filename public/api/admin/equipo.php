<?php
// Backoffice: quién soy en el equipo, el equipo (solo dueños lo administran), su bitácora y el buscador de perfiles para la autoría.
//   GET              → yo {correo, rol, dueno, perfil}; a los admins, la bitácora reciente; a los dueños, el equipo.
//   GET ?perfiles=q  → perfiles de la comunidad que coinciden (para elegir autor).
//   POST accion=mi_perfil {perfil}                       (cualquiera del equipo: a qué perfil se le atribuye lo que sube)
//        accion=agregar {correo, rol, perfil?} | cambiar {correo, rol?, perfil?, activo?} | quitar {correo}   (solo dueños)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$yo = exigir_equipo($pdo);
header('Cache-Control: private, no-store');

$perfil = function (?int $id) use ($pdo): ?array {
  if (!$id) return null;
  $q = $pdo->prepare('SELECT id, nombre, slug, datos, sector FROM clientes WHERE id = ?');
  $q->execute([$id]);
  $c = $q->fetch();
  if (!$c) return null;
  $d = json_decode((string)$c['datos'], true) ?: [];
  return ['id' => (int)$c['id'], 'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'slug' => (string)$c['slug'], 'sector' => (string)$c['sector']];
};

$estado = function () use ($pdo, &$yo, $perfil): array {
  $r = ['yo' => ['correo' => $yo['correo'], 'rol' => $yo['rol'], 'dueno' => $yo['dueno'], 'perfil' => $perfil($yo['cliente_id'])]];
  if ($yo['rol'] === 'admin') {
    $r['acciones'] = array_map(fn($a) => ['correo' => $a['correo'], 'rol' => $a['rol'], 'accion' => $a['accion'], 'detalle' => $a['detalle'], 'fecha' => substr((string)$a['creado'], 0, 16)],
      $pdo->query('SELECT * FROM equipo_acciones ORDER BY id DESC LIMIT 150')->fetchAll());
  }
  if ($yo['dueno']) {
    $m = [];
    foreach (admins() as $c) $m[$c] = ['correo' => $c, 'rol' => 'admin', 'dueno' => true, 'activo' => true, 'perfil' => $perfil(miembro_equipo($pdo, $c)['cliente_id'] ?? null), 'agregadoPor' => 'config.php'];
    foreach ($pdo->query('SELECT * FROM equipo ORDER BY creado') as $e) {
      if (isset($m[$e['correo']])) continue;
      $m[$e['correo']] = ['correo' => $e['correo'], 'rol' => $e['rol'], 'dueno' => false, 'activo' => (bool)$e['activo'],
        'perfil' => $perfil($e['cliente_id'] ? (int)$e['cliente_id'] : perfil_por_correo($pdo, $e['correo'])), 'agregadoPor' => $e['agregado_por']];
    }
    $r['equipo'] = array_values($m);
  }
  return $r;
};

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  if (isset($_GET['perfiles'])) {
    $t = mb_substr(trim((string)$_GET['perfiles']), 0, 60);
    if (mb_strlen($t) < 2) responder(200, ['ok' => true, 'perfiles' => []]);
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], $t) . '%';
    $q = $pdo->prepare("SELECT id FROM clientes WHERE sector IN ('comunidad', 'fotografos') AND (nombre LIKE ? OR correo LIKE ? OR slug LIKE ? OR datos LIKE ?) ORDER BY nombre LIMIT 12");
    $q->execute([$like, $like, $like, $like]);
    responder(200, ['ok' => true, 'perfiles' => array_values(array_filter(array_map(fn($id) => $perfil((int)$id), $q->fetchAll(PDO::FETCH_COLUMN))))]);
  }
  responder(200, ['ok' => true] + $estado());
}

exigir_post();
$d = cuerpo_json();
$accion = (string)($d['accion'] ?? '');
$idPerfil = function ($v) use ($perfil): ?int { $p = $perfil((int)$v); return $p ? $p['id'] : null; };

if ($accion === 'mi_perfil') {
  $p = $idPerfil($d['perfil'] ?? 0);
  if (!$p) responder(400, ['ok' => false, 'error' => 'perfil']);
  $pdo->prepare("INSERT INTO equipo (correo, rol, cliente_id, activo, agregado_por) VALUES (?, ?, ?, 1, 'config.php') ON DUPLICATE KEY UPDATE cliente_id = VALUES(cliente_id)")
    ->execute([$yo['correo'], $yo['rol'], $p]);
  $yo = miembro_equipo($pdo, $yo['correo']);
  responder(200, ['ok' => true] + $estado());
}

if (!$yo['dueno']) responder(403, ['ok' => false, 'error' => 'permiso']);
$correo = mb_strtolower(trim((string)($d['correo'] ?? '')));
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) responder(400, ['ok' => false, 'error' => 'correo']);
if (in_array($correo, admins(), true) && $accion !== 'cambiar') responder(400, ['ok' => false, 'error' => 'dueno']);
$rol = in_array($d['rol'] ?? '', ROLES_EQUIPO, true) ? $d['rol'] : null;

if ($accion === 'agregar') {
  if (!$rol) responder(400, ['ok' => false, 'error' => 'rol']);
  $p = $idPerfil($d['perfil'] ?? 0) ?? perfil_por_correo($pdo, $correo);
  $pdo->prepare('INSERT INTO equipo (correo, rol, cliente_id, activo, agregado_por) VALUES (?,?,?,1,?) ON DUPLICATE KEY UPDATE rol = VALUES(rol), cliente_id = VALUES(cliente_id), activo = 1')
    ->execute([$correo, $rol, $p, $yo['correo']]);
  $que = $rol === 'admin' ? 'administrador' : 'moderador';
  enviar_correo($correo, "Ya eres $que de Hora Dorada", "Hola:\n\nTe dieron acceso al backoffice de Hora Dorada como $que.\n\nEntra con tu correo aquí: " . url_base() . "/admin/\n\n"
    . ($rol === 'moderador' ? "Puedes revisar y aprobar, dar de alta y editar spots y rutas, y ocultar lo que no deba verse. Lo que subas sale con tu perfil como autor.\n" : '') . "\nHora Dorada");
  registrar_accion($pdo, $yo, 'Equipo: agregó', "$correo como $rol");
} elseif ($accion === 'cambiar') {
  if (in_array($correo, admins(), true)) {
    // De un dueño solo se cambia el perfil ligado (su rol lo fija config.php).
    $p = $idPerfil($d['perfil'] ?? 0);
    if (!$p) responder(400, ['ok' => false, 'error' => 'perfil']);
    $pdo->prepare("INSERT INTO equipo (correo, rol, cliente_id, activo, agregado_por) VALUES (?, 'admin', ?, 1, 'config.php') ON DUPLICATE KEY UPDATE cliente_id = VALUES(cliente_id)")->execute([$correo, $p]);
  } else {
    $q = $pdo->prepare('SELECT * FROM equipo WHERE correo = ?');
    $q->execute([$correo]);
    $e = $q->fetch();
    if (!$e) responder(404, ['ok' => false, 'error' => 'miembro']);
    $p = array_key_exists('perfil', $d) ? $idPerfil($d['perfil']) : ($e['cliente_id'] ? (int)$e['cliente_id'] : null);
    $activo = array_key_exists('activo', $d) ? (!empty($d['activo']) ? 1 : 0) : (int)$e['activo'];
    $pdo->prepare('UPDATE equipo SET rol = ?, cliente_id = ?, activo = ? WHERE id = ?')->execute([$rol ?? $e['rol'], $p, $activo, $e['id']]);
    if (!$activo) $pdo->prepare("DELETE FROM admin_accesos WHERE correo = ?")->execute([$correo]); // le cierra la sesión
  }
  registrar_accion($pdo, $yo, 'Equipo: cambió', $correo);
} elseif ($accion === 'quitar') {
  $pdo->prepare('DELETE FROM equipo WHERE correo = ?')->execute([$correo]);
  $pdo->prepare('DELETE FROM admin_accesos WHERE correo = ?')->execute([$correo]);
  registrar_accion($pdo, $yo, 'Equipo: quitó', $correo);
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, ['ok' => true] + $estado());

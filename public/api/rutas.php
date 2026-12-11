<?php
// Rutas armadas a mano (curadas). Viven en la tabla rutas_curadas; las edita el equipo desde el back (admin/rutas-curadas.php).
// Aquí se sirven al público y se suben sus fotos. Portada (parada '') y paradas libres: una foto propia de la ruta.
// Paradas ligadas a un spot: las fotos son las del spot (se suben varias y se elige la principal, que es la misma en la ruta y en el spot).
//   GET  (sin r)        → rutas publicadas (completas) y la portada de cada una, para el índice y para remezclar.
//                         El equipo ve también borradores y ocultas.
//   GET  ?r=slug        → esa ruta, sus fotos y si quien ve es del equipo (puede editar fotos). ?v=1 cuenta la vista.
//   POST (equipo)       → accion=subir (ruta, parada, foto | fotos[], autor|credito) | autor (ruta, parada, [foto_id], autor|credito)
//                         | principal (ruta, parada, foto_id) | aprobar (ruta, parada, foto_id) | ocultar (ruta, parada, foto_id) | quitar (foto propia de la ruta; solo admin)
//                         | encuadre (ruta, parada, [foto_id], encuadre) | elegir (portada = una foto publicada de un spot de la ruta, por referencia: foto_id).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();

$slug = fn($v, int $max) => is_string($v) && preg_match('/^[a-z0-9-]{0,' . $max . '}$/', $v) ? $v : null;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $rol = equipo_actual($pdo)['rol'] ?? null;
  $equipo = $rol !== null;
  $r = $slug($_GET['r'] ?? '', 80);
  header($equipo ? 'Cache-Control: private, no-store' : 'Cache-Control: public, max-age=120');
  if (!$r) {
    $rutas = [];
    // Con cada ruta, lo que sirve para ordenarlas junto con las oficiales de la comunidad (orden común, vistas, compartidas, fotos).
    $st = stats_rutas($pdo);
    foreach ($pdo->query('SELECT * FROM rutas_curadas' . ($equipo ? '' : " WHERE estado = 'publicada'") . ' ORDER BY orden, id') as $x)
      $rutas[] = ruta_curada_publica($x, $equipo) + ['orden' => (int)$x['orden'], 'actualizado' => substr((string)$x['actualizado'], 0, 10)]
        + ($st[$x['slug']] ?? ['v30' => 0, 'compartidas' => 0, 'fotos' => 0]);
    $port = array_map(fn($f) => $f[''], fotos_de_rutas($pdo, null, true));
    responder(200, ['ok' => true, 'rutas' => $rutas, 'portadas' => (object)$port, 'ordenSitio' => ajuste($pdo, 'orden_rutas', 'manual')]);
  }
  header('Cache-Control: private, no-store');
  $ruta = ruta_curada($pdo, $r, $equipo);
  if (!$ruta) responder(404, ['ok' => false, 'error' => 'no_existe']);
  if (!$equipo && ($_GET['v'] ?? '') === '1') contar_vista_ruta($pdo, $r);
  responder(200, ['ok' => true, 'admin' => $equipo, 'rol' => $rol, 'ruta' => ruta_curada_publica($ruta, $equipo), 'fotos' => (object)(fotos_de_rutas($pdo, $r)[$r] ?? [])]
    + ['spotFotos' => (object)fotos_spots_de_ruta($pdo, $ruta, $equipo)]);
}

exigir_post();
$yo = exigir_equipo($pdo);
header('Cache-Control: private, no-store');
$d = $_POST ?: cuerpo_json(4000);
$r = $slug($d['ruta'] ?? '', 80);
$p = $slug($d['parada'] ?? '', 90);
if (!$r || $p === null) responder(400, ['ok' => false, 'error' => 'datos']);
$validas = rutas_curadas(true);
if (!isset($validas[$r]) || ($p !== '' && !in_array($p, $validas[$r], true))) responder(400, ['ok' => false, 'error' => 'datos']);
// Autoría: crédito escrito (alguien sin perfil) o un perfil de la comunidad; si no se elige, el de quien sube.
$credito = mb_substr(trim(strip_tags((string)($d['credito'] ?? ''))), 0, 120);
$autor = $credito !== '' ? null : autor_elegido($pdo, $yo, $d['autor'] ?? '');
$parada = $p === '' ? null : parada_de_ruta($pdo, $r, $p);
$extra = [];
$listo = function () use ($pdo, $r, $yo, &$extra) { responder(200, $extra + ['ok' => true, 'admin' => true, 'rol' => $yo['rol'], 'fotos' => (object)(fotos_de_rutas($pdo, $r)[$r] ?? []),
  'spotFotos' => (object)fotos_spots_de_ruta($pdo, ruta_curada($pdo, $r, true))]); };

// Parada ligada a un spot: todo va a las fotos del spot.
if (!empty($parada['spot'])) {
  $q = $pdo->prepare('SELECT id, nombre FROM spots WHERE slug = ?');
  $q->execute([(string)$parada['spot']]);
  $s = $q->fetch();
  if (!$s) responder(400, ['ok' => false, 'error' => 'spot']);
  $sid = (int)$s['id'];
  $fid = (int)($d['foto_id'] ?? 0);
  $deEste = function () use ($pdo, $fid, $sid) {
    $q = $pdo->prepare('SELECT COUNT(*) FROM spot_fotos WHERE id = ? AND spot_id = ?');
    $q->execute([$fid, $sid]);
    if (!(int)$q->fetchColumn()) responder(400, ['ok' => false, 'error' => 'datos']);
  };
  $donde = "«{$s['nombre']}» (ruta $r)";
  switch ((string)($d['accion'] ?? '')) {
    case 'subir':
      $a = $_FILES['fotos'] ?? null;
      $archivos = is_array($a['name'] ?? null)
        ? array_map(fn($i) => ['error' => $a['error'][$i], 'tmp_name' => $a['tmp_name'][$i], 'huella' => $d['huella'][$i] ?? null], array_keys(array_slice($a['name'], 0, 12)))
        : (isset($_FILES['foto']) ? [$_FILES['foto'] + ['huella' => $d['huella'] ?? null]] : []);
      $o = $pdo->prepare('SELECT COALESCE(MAX(orden), -1) + 1 FROM spot_fotos WHERE spot_id = ?');
      $o->execute([$sid]);
      $orden = (int)$o->fetchColumn();
      $ok = 0; $chica = false; $repetidas = 0;
      foreach ($archivos as $f) {
        $h = huella_foto($f['huella'], (string)$f['tmp_name']);
        if (foto_repetida($pdo, $sid, $h)) { $repetidas++; continue; }
        $g = guardar_foto_spot($f);
        if (!is_array($g)) continue;
        if ($g[1] < 1000 && $g[2] < 1000) { $chica = true; @unlink(dir_datos() . "/spots/{$g[0]}"); @unlink(dir_datos() . "/spots/{$g[0]}-t"); continue; }
        $pdo->prepare("INSERT INTO spot_fotos (spot_id, cliente_id, credito, archivo, ancho, alto, estado, orden, huella) VALUES (?, ?, ?, ?, ?, ?, 'publicada', ?, ?)")
          ->execute([$sid, $autor, $credito ?: null, $g[0], $g[1], $g[2], $orden + $ok, $h]);
        $ok++;
      }
      if (!$ok) responder(400, ['ok' => false, 'error' => $repetidas ? 'repetida' : ($chica ? 'chica' : 'tipo')]);
      // Si el spot aún no tiene principal, la primera que se subió lo es (en un lugar nuevo, la ★ que se eligió antes de guardar).
      $hay = $pdo->prepare("SELECT COUNT(*) FROM spot_fotos WHERE spot_id = ? AND principal = 1 AND estado = 'publicada'");
      $hay->execute([$sid]);
      if (!(int)$hay->fetchColumn()) {
        $pri = $pdo->prepare("SELECT id FROM spot_fotos WHERE spot_id = ? AND estado = 'publicada' ORDER BY orden, id LIMIT 1");
        $pri->execute([$sid]);
        if ($x = (int)$pri->fetchColumn()) hacer_principal($pdo, $sid, $x);
      }
      $extra = ['subidas' => $ok, 'repetidas' => $repetidas];
      registrar_accion($pdo, $yo, 'Spot: subió fotos', "$ok foto(s) a $donde");
      break;
    case 'principal':
      $deEste();
      $ya = $pdo->prepare('SELECT principal FROM spot_fotos WHERE id = ?');
      $ya->execute([$fid]);
      $eraPrincipal = (int)$ya->fetchColumn();
      hacer_principal($pdo, $sid, $fid);
      if (!$eraPrincipal) avisar_destacada($pdo, $fid, $yo);
      registrar_accion($pdo, $yo, 'Spot: eligió foto principal', "foto $fid de $donde");
      break;
    case 'autor':
    case 'credito':
      $deEste();
      $pdo->prepare('UPDATE spot_fotos SET cliente_id = ?, credito = ? WHERE id = ?')->execute([$autor, $credito ?: null, $fid]);
      registrar_accion($pdo, $yo, 'Foto: cambió autor', "foto $fid de $donde");
      break;
    case 'encuadre':
      // Qué parte de la foto se ve (miniatura del spot y foto de la parada).
      $deEste();
      $q = $pdo->prepare('SELECT archivo FROM spot_fotos WHERE id = ?');
      $q->execute([$fid]);
      $e = leer_encuadre((string)($d['encuadre'] ?? ''));
      if (!miniatura_spot((string)$q->fetchColumn(), $e)) responder(500, ['ok' => false, 'error' => 'guardar']);
      $pdo->prepare('UPDATE spot_fotos SET encuadre = ? WHERE id = ?')->execute([$e, $fid]);
      registrar_accion($pdo, $yo, 'Foto: ajustó encuadre', "foto $fid de $donde");
      break;
    case 'aprobar':
      // Publica una foto pendiente, o regresa una que se acaba de ocultar (deshacer).
      $deEste();
      foto_publicada($pdo, $fid, isset($yo['cliente_id']) ? (int)$yo['cliente_id'] : null);
      registrar_accion($pdo, $yo, 'Foto: publicó', "foto $fid de $donde");
      break;
    case 'ocultar':
      $deEste();
      $pdo->prepare("UPDATE spot_fotos SET estado = 'rechazada', principal = 0 WHERE id = ?")->execute([$fid]);
      registrar_accion($pdo, $yo, 'Foto: ocultó', "foto $fid de $donde");
      break;
    default:
      responder(400, ['ok' => false, 'error' => 'accion']);
  }
  $listo();
}

$actual = $pdo->prepare('SELECT archivo FROM ruta_fotos WHERE ruta = ? AND parada = ?');
$actual->execute([$r, $p]);
$viejo = (string)$actual->fetchColumn();
$borrar = function (string $a) { if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink(dir_datos() . "/rutas/$a"); };
$donde = "$r · " . ($p === '' ? 'portada' : $p);

switch ((string)($d['accion'] ?? '')) {
  case 'subir':
    $g = guardar_imagen($_FILES['foto'] ?? [], 'rutas', 2400);
    if (!is_array($g)) responder(400, ['ok' => false, 'error' => $g]);
    if ($g[1] < 1000 && $g[2] < 1000) { $borrar($g[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
    $pdo->prepare('INSERT INTO ruta_fotos (ruta, parada, archivo, ancho, alto, credito, cliente_id) VALUES (?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE archivo = VALUES(archivo), spot_foto_id = NULL, encuadre = NULL, ancho = VALUES(ancho), alto = VALUES(alto), credito = VALUES(credito), cliente_id = VALUES(cliente_id), creado = NOW()')
      ->execute([$r, $p, $g[0], $g[1], $g[2], $credito, $autor]);
    if ($viejo) $borrar($viejo);
    registrar_accion($pdo, $yo, $viejo ? 'Ruta: cambió foto' : 'Ruta: subió foto', $donde);
    break;
  case 'elegir':
    // Portada = una foto publicada de algún spot de la ruta, por referencia (sin copiar el archivo).
    if ($p !== '') responder(400, ['ok' => false, 'error' => 'datos']);
    $spots = array_values(array_unique(array_filter(array_map(fn($x) => (string)($x['spot'] ?? ''), json_decode((string)(ruta_curada($pdo, $r, true)['paradas'] ?? ''), true) ?: []))));
    if (!$spots) responder(400, ['ok' => false, 'error' => 'datos']);
    $q = $pdo->prepare("SELECT f.id, f.ancho, f.alto FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.id = ? AND f.estado = 'publicada' AND s.slug IN (" . implode(',', array_fill(0, count($spots), '?')) . ')');
    $q->execute([(int)($d['foto_id'] ?? 0), ...$spots]);
    $sf = $q->fetch();
    if (!$sf) responder(400, ['ok' => false, 'error' => 'datos']);
    $antes = $pdo->prepare("SELECT spot_foto_id FROM ruta_fotos WHERE ruta = ? AND parada = ''");
    $antes->execute([$r]);
    $eraPortada = (int)$antes->fetchColumn() === (int)$sf['id'];
    $pdo->prepare("INSERT INTO ruta_fotos (ruta, parada, archivo, spot_foto_id, ancho, alto, credito, cliente_id) VALUES (?, '', '', ?, ?, ?, '', NULL)
      ON DUPLICATE KEY UPDATE archivo = '', spot_foto_id = VALUES(spot_foto_id), encuadre = NULL, ancho = VALUES(ancho), alto = VALUES(alto), credito = '', cliente_id = NULL, creado = NOW()")
      ->execute([$r, $sf['id'], $sf['ancho'], $sf['alto']]);
    if ($viejo) $borrar($viejo);
    if (!$eraPortada) avisar_destacada($pdo, (int)$sf['id'], $yo, ruta_curada($pdo, $r, true) ?: null);
    registrar_accion($pdo, $yo, 'Ruta: eligió portada', "$donde · foto {$sf['id']} de spot");
    break;
  case 'encuadre':
    // Portada o foto propia de la parada: si es una foto de spot, el encuadre es el de esa foto (también cambia su miniatura).
    $e = leer_encuadre((string)($d['encuadre'] ?? ''));
    if ($p === '' && $e && preg_match('/,[dbn]$/', $e)) responder(400, ['ok' => false, 'error' => 'datos']); // la portada siempre llena su marco
    $ref = $pdo->prepare('SELECT f.id, f.archivo FROM ruta_fotos r JOIN spot_fotos f ON f.id = r.spot_foto_id WHERE r.ruta = ? AND r.parada = ?');
    $ref->execute([$r, $p]);
    if ($sf = $ref->fetch()) {
      if (!miniatura_spot((string)$sf['archivo'], $e)) responder(500, ['ok' => false, 'error' => 'guardar']);
      $pdo->prepare('UPDATE spot_fotos SET encuadre = ? WHERE id = ?')->execute([$e, $sf['id']]);
    } else $pdo->prepare('UPDATE ruta_fotos SET encuadre = ? WHERE ruta = ? AND parada = ?')->execute([$e, $r, $p]);
    registrar_accion($pdo, $yo, 'Ruta: ajustó encuadre', $donde);
    break;
  case 'autor':
  case 'credito':
    // Si la portada es una foto de spot, la firma es la de esa foto.
    $ref = $pdo->prepare('SELECT spot_foto_id FROM ruta_fotos WHERE ruta = ? AND parada = ?');
    $ref->execute([$r, $p]);
    if ($sfid = (int)$ref->fetchColumn()) $pdo->prepare('UPDATE spot_fotos SET cliente_id = ?, credito = ? WHERE id = ?')->execute([$autor, $credito ?: null, $sfid]);
    else $pdo->prepare('UPDATE ruta_fotos SET credito = ?, cliente_id = ? WHERE ruta = ? AND parada = ?')->execute([$credito, $autor, $r, $p]);
    registrar_accion($pdo, $yo, 'Ruta: cambió autor de foto', $donde);
    break;
  case 'quitar':
    if ($yo['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']);
    $pdo->prepare('DELETE FROM ruta_fotos WHERE ruta = ? AND parada = ?')->execute([$r, $p]);
    if ($viejo) $borrar($viejo);
    registrar_accion($pdo, $yo, 'Ruta: quitó foto', $donde);
    break;
  default:
    responder(400, ['ok' => false, 'error' => 'accion']);
}
$listo();

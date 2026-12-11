<?php
// Backoffice de spots: revisar lo pendiente, dar de alta, editar (incluida la ubicación), aprobar, rechazar u ocultar,
// subir fotos con su autor e importar la lista de Google.
// El moderador puede todo eso salvo destacar, completar en lote e importar (solo admin). Nadie borra desde aquí: se oculta.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$yo = exigir_equipo($pdo);
$soloAdmin = function () use ($yo) { if ($yo['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']); };
$lista = function () use ($pdo): array {
  $spots = $pdo->query("SELECT s.*, c.nombre AS autor, c.correo, c.datos,
      (SELECT COUNT(*) FROM spot_datos x WHERE x.spot_id = s.id AND x.campo = 'sigue' AND x.valor <> 'abierto') AS reportes
    FROM spots s LEFT JOIN clientes c ON c.id = s.cliente_id
    ORDER BY s.borrar_pedido IS NOT NULL DESC, reportes > 0 DESC, s.estado = 'pendiente' DESC, s.lat IS NULL DESC, s.actualizado DESC LIMIT 2000")->fetchAll();
  // Todas las fotos vigentes (aprobadas y pendientes), agrupadas por spot, con su autor.
  $porSpot = [];
  foreach ($pdo->query(SQL_FOTO_SPOT . " WHERE f.estado <> 'rechazada'" . ORDEN_FOTOS_SPOT)->fetchAll() as $f) {
    $porSpot[(int)$f['spot_id']][] = foto_spot($f, true) + ['clienteId' => $f['cliente_id'] ? (int)$f['cliente_id'] : null, 'credito' => (string)$f['credito']];
  }
  $pend = $pdo->query(SQL_FOTO_SPOT . " WHERE f.estado = 'pendiente' AND sp.estado = 'publicado' ORDER BY f.id")->fetchAll();
  $nombres = array_column($spots, 'nombre', 'id');
  return [
    'spots' => array_map(fn($s) => spot_publico($s) + ['autor' => autor_de(['credito' => null] + $s, true), 'correo' => (string)$s['correo'], 'google' => (string)$s['google'], 'pinAprox' => !empty($s['pin_aprox']), 'motivo' => (string)$s['motivo'],
      'borrarPedido' => $s['borrar_pedido'], 'borrarMotivo' => (string)$s['borrar_motivo'], 'reportes' => (int)$s['reportes'],
      'clienteId' => $s['cliente_id'] ? (int)$s['cliente_id'] : null, 'fotos' => $porSpot[(int)$s['id']] ?? []], $spots),
    'fotos' => array_map(fn($f) => foto_spot($f, true) + ['spot' => $nombres[$f['spot_id']] ?? ''], $pend),
    'correcciones' => array_map(fn($k) => ['id' => (int)$k['id'], 'spotId' => (int)$k['spot_id'], 'nombre' => $k['nombre'], 'lat' => $k['lat'] === null ? null : (float)$k['lat'],
      'lng' => $k['lng'] === null ? null : (float)$k['lng'], 'google' => (string)$k['google'], 'nota' => (string)$k['nota'], 'autor' => (string)$k['autor'], 'creado' => substr((string)$k['creado'], 0, 16)],
      $pdo->query("SELECT k.*, c.nombre AS autor FROM spot_correcciones k LEFT JOIN clientes c ON c.id = k.cliente_id WHERE k.estado = 'pendiente' ORDER BY k.id")->fetchAll()),
  ];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true] + $lista());

exigir_post();
$d = $_POST ?: cuerpo_json(400000); // con fotos llega como formulario; lo demás, como JSON
$accion = (string)($d['accion'] ?? '');
$spot = function (int $sid) use ($pdo): array {
  $q = $pdo->prepare('SELECT s.*, c.correo FROM spots s LEFT JOIN clientes c ON c.id = s.cliente_id WHERE s.id = ?');
  $q->execute([$sid]);
  $s = $q->fetch();
  if (!$s) responder(404, ['ok' => false, 'error' => 'spot']);
  return $s;
};
// Autoría de lo que sube el equipo: un crédito escrito (alguien sin perfil), un perfil elegido o, por omisión, el de quien sube.
$credito = mb_substr(trim(strip_tags((string)($d['credito'] ?? ''))), 0, 120);
$autor = $credito !== '' ? null : autor_elegido($pdo, $yo, $d['autor'] ?? '');
$subirFotos = function (int $sid) use ($pdo, $credito, $autor, $d): int {
  $a = $_FILES['fotos'] ?? null;
  $n = is_array($a['name'] ?? null) ? min(count($a['name']), 12) : 0;
  $orden = $pdo->prepare('SELECT COALESCE(MAX(orden), -1) + 1 FROM spot_fotos WHERE spot_id = ?');
  $orden->execute([$sid]);
  $o = (int)$orden->fetchColumn();
  $ok = 0;
  for ($i = 0; $i < $n; $i++) {
    $h = huella_foto($d['huella'][$i] ?? null, (string)$a['tmp_name'][$i]);
    if (foto_repetida($pdo, $sid, $h)) { $GLOBALS['repetidas'] = ($GLOBALS['repetidas'] ?? 0) + 1; continue; }
    $r = guardar_foto_spot(['error' => $a['error'][$i], 'tmp_name' => $a['tmp_name'][$i]]);
    if (!is_array($r)) continue;
    $e = leer_encuadre((string)($d['encuadre'][$i] ?? ''));
    $pdo->prepare("INSERT INTO spot_fotos (spot_id, cliente_id, credito, archivo, ancho, alto, estado, orden, encuadre, huella) VALUES (?, ?, ?, ?, ?, ?, 'publicada', ?, ?, ?)")
      ->execute([$sid, $autor, $credito ?: null, $r[0], $r[1], $r[2], $o + $i, $e, $h]);
    if ($e) miniatura_spot($r[0], $e);
    $ok++;
  }
  return $ok;
};

if ($accion === 'resolver') {
  $co = coords_de_google(mb_substr(trim((string)($d['url'] ?? '')), 0, 500));
  responder(200, ['ok' => true, 'lat' => $co[0] ?? null, 'lng' => $co[1] ?? null]);
}

if ($accion === 'crear') {
  // Alta directa desde el back: se publica de una vez (si trae ubicación) con el autor elegido.
  [$n, $err] = leer_spot($d, true);
  if ($err) responder(400, ['ok' => false, 'error' => $err]);
  if ($n['lat'] === null) responder(400, ['ok' => false, 'error' => 'ubicacion']);
  if (empty($d['forzar'])) {
    $q = $pdo->prepare("SELECT id, nombre, slug FROM spots WHERE estado <> 'rechazado' AND ABS(lat - ?) < 0.0008 AND ABS(lng - ?) < 0.0008 LIMIT 1");
    $q->execute([$n['lat'], $n['lng']]);
    if ($dup = $q->fetch()) responder(409, ['ok' => false, 'error' => 'duplicado', 'spot' => ['id' => (int)$dup['id'], 'nombre' => $dup['nombre'], 'slug' => $dup['slug']]]);
  }
  $g = mb_substr(trim((string)($d['google'] ?? '')), 0, 500);
  $pdo->prepare("INSERT INTO spots (slug, cliente_id, nombre, lat, lng, ciudad, entidad, categoria, luz, acceso, costo, descripcion, google, estado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'publicado')")
    ->execute([slug_libre($pdo, $n['nombre']), $credito !== '' ? null : $autor, $n['nombre'], $n['lat'], $n['lng'], $n['ciudad'], $n['entidad'], $n['categoria'], $n['luz'], $n['acceso'], $n['costo'], $n['descripcion'], $g ?: null]);
  $sid = (int)$pdo->lastInsertId();
  $f = $subirFotos($sid);
  registrar_accion($pdo, $yo, 'Spot: alta', "«{$n['nombre']}» con $f foto(s) · " . url_base() . '/fotografos/spots/' . $pdo->query("SELECT slug FROM spots WHERE id = $sid")->fetchColumn() . '/');
  responder(200, ['ok' => true, 'creado' => $sid, 'fotos' => $f] + $lista());
}

if ($accion === 'autor_spot') {
  // Cambia a quién se le atribuye el spot (su perfil sale como quien lo compartió).
  $s = $spot((int)($d['id'] ?? 0));
  $pdo->prepare('UPDATE spots SET cliente_id = ? WHERE id = ?')->execute([autor_elegido($pdo, $yo, $d['autor'] ?? 'ninguno'), $s['id']]);
  registrar_accion($pdo, $yo, 'Spot: cambió autor', "«{$s['nombre']}»");
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'autor_foto') {
  $q = $pdo->prepare('SELECT f.id, s.nombre FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.id = ?');
  $q->execute([(int)($d['id'] ?? 0)]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  $pdo->prepare('UPDATE spot_fotos SET cliente_id = ?, credito = ? WHERE id = ?')->execute([$autor, $credito ?: null, $f['id']]);
  registrar_accion($pdo, $yo, 'Foto: cambió autor', "foto {$f['id']} de «{$f['nombre']}»");
  responder(200, ['ok' => true] + $lista());
}

if ($accion === 'editar') {
  $s = $spot((int)($d['id'] ?? 0));
  [$n, $err] = leer_spot($d, true);
  if ($err) responder(400, ['ok' => false, 'error' => $err]);
  // La liga de Google solo se toca si llega (el editor la manda siempre; otras llamadas no la conocen).
  $g = array_key_exists('google', $d) ? (preg_match('#^https?://#', $x = mb_substr(trim((string)$d['google']), 0, 500)) ? $x : null) : $s['google'];
  // Mover el pin (o marcar «el pin está bien») lo confirma: deja de salir en «pin por confirmar».
  $movio = $n['lat'] !== null && (abs((float)$n['lat'] - (float)$s['lat']) > 0.00001 || abs((float)$n['lng'] - (float)$s['lng']) > 0.00001);
  $pin = !empty($d['pinOk']) || $movio ? 0 : (int)($s['pin_aprox'] ?? 0);
  $pdo->prepare('UPDATE spots SET nombre=?, lat=?, lng=?, ciudad=?, entidad=?, categoria=?, luz=?, acceso=?, costo=?, descripcion=?, google=?, pin_aprox=? WHERE id=?')
    ->execute([$n['nombre'], $n['lat'], $n['lng'], $n['ciudad'], $n['entidad'], $n['categoria'], $n['luz'], $n['acceso'], $n['costo'], $n['descripcion'], $g, $pin, $s['id']]);
  registrar_accion($pdo, $yo, 'Spot: editó', "«{$n['nombre']}»");
} elseif ($accion === 'url_nombre') {
  // Botón puntual: la dirección del spot pasa a la de su nombre; la vieja redirige (no se pierden links ni Google).
  $s = $spot((int)($d['id'] ?? 0));
  $nuevo = renombrar_slug_spot($pdo, $s);
  if ($nuevo === $s['slug']) responder(400, ['ok' => false, 'error' => 'igual']);
  registrar_accion($pdo, $yo, 'Spot: cambió su dirección', "«{$s['nombre']}»: /fotografos/spots/{$s['slug']}/ → /fotografos/spots/$nuevo/");
} elseif ($accion === 'correccion') {
  // Corrección de nombre o ubicación que propuso alguien de la comunidad: se aplica tal cual o se rechaza con motivo.
  $q = $pdo->prepare("SELECT k.*, c.correo FROM spot_correcciones k LEFT JOIN clientes c ON c.id = k.cliente_id WHERE k.id = ? AND k.estado = 'pendiente'");
  $q->execute([(int)($d['id'] ?? 0)]);
  if (!$k = $q->fetch()) responder(404, ['ok' => false, 'error' => 'correccion']);
  $s = $spot((int)$k['spot_id']);
  $url = url_base() . "/fotografos/spots/{$s['slug']}/";
  $motivo = mb_substr(trim(strip_tags((string)($d['motivo'] ?? ''))), 0, 300);
  if (!empty($d['aplicar'])) {
    $pdo->prepare('UPDATE spots SET nombre = COALESCE(?, nombre), lat = COALESCE(?, lat), lng = COALESCE(?, lng), google = COALESCE(?, google), pin_aprox = IF(? IS NULL, pin_aprox, 0) WHERE id = ?')
      ->execute([$k['nombre'] ?: null, $k['lat'], $k['lng'], $k['google'] ?: null, $k['lat'], $s['id']]);
    $pdo->prepare("UPDATE spot_correcciones SET estado = 'aplicada', revisado = NOW() WHERE id = ?")->execute([$k['id']]);
    avisar($pdo, (int)$k['cliente_id'], "Aplicamos tu corrección a «{$s['nombre']}». ¡Gracias!", "/fotografos/spots/{$s['slug']}/");
    if ($k['correo']) enviar_correo((string)$k['correo'], "Aplicamos tu corrección a «{$s['nombre']}»", "Hola:\n\nYa quedó tu corrección al spot «{$s['nombre']}»:\n\n$url\n\nGracias por ayudar a que el mapa esté bien.\n\nHora Dorada", 'contacto@wiseminds.mx');
    registrar_accion($pdo, $yo, 'Spot: aplicó corrección de la comunidad', "«{$s['nombre']}»");
  } else {
    $pdo->prepare("UPDATE spot_correcciones SET estado = 'rechazada', motivo = ?, revisado = NOW() WHERE id = ?")->execute([$motivo, $k['id']]);
    avisar($pdo, (int)$k['cliente_id'], "No aplicamos tu corrección a «{$s['nombre']}»" . ($motivo ? ": $motivo" : ''), "/fotografos/spots/{$s['slug']}/");
    registrar_accion($pdo, $yo, 'Spot: no aplicó corrección de la comunidad', "«{$s['nombre']}»" . ($motivo ? ": $motivo" : ''));
  }
} elseif ($accion === 'destacar') {
  $soloAdmin();
  // Spot destacado: sale primero en el mapa y en la portada. Solo uno a la vez.
  $s = $spot((int)($d['id'] ?? 0));
  $pdo->exec('UPDATE spots SET destacado = 0');
  if (!empty($d['valor'])) $pdo->prepare('UPDATE spots SET destacado = 1 WHERE id = ?')->execute([$s['id']]);
} elseif ($accion === 'limpiar_reportes') {
  // El admin revisó que el spot sigue bien: se quitan los reportes de cerrado o restringido.
  $s = $spot((int)($d['id'] ?? 0));
  $pdo->prepare("DELETE FROM spot_datos WHERE spot_id = ? AND campo = 'sigue' AND valor <> 'abierto'")->execute([$s['id']]);
  registrar_accion($pdo, $yo, 'Spot: revisó reportes (sigue bien)', "«{$s['nombre']}»");
} elseif (in_array($accion, ['aprobar', 'rechazar', 'ocultar'], true)) {
  $s = $spot((int)($d['id'] ?? 0));
  if ($accion === 'aprobar' && ($s['lat'] === null || $s['lng'] === null)) responder(400, ['ok' => false, 'error' => 'ubicacion']);
  $estado = ['aprobar' => 'publicado', 'rechazar' => 'rechazado', 'ocultar' => 'oculto'][$accion];
  $motivo = mb_substr(trim((string)($d['motivo'] ?? '')), 0, 1000);
  $pdo->prepare('UPDATE spots SET estado = ?, motivo = ? WHERE id = ?')->execute([$estado, $motivo ?: null, $s['id']]);
  if ($accion === 'aprobar') $pdo->prepare("UPDATE spot_fotos SET estado = 'publicada', revisada = COALESCE(revisada, NOW()) WHERE spot_id = ? AND estado = 'pendiente' AND cliente_id <=> ?")->execute([$s['id'], $s['cliente_id']]);
  if ($s['correo'] && $s['estado'] === 'pendiente' && $accion !== 'ocultar') {
    $txt = $accion === 'aprobar'
      ? "Tu spot «{$s['nombre']}» ya está en el mapa de Hora Dorada:\n\n" . url_base() . "/fotografos/spots/{$s['slug']}/\n\nGracias por compartirlo."
      : "Revisamos tu spot «{$s['nombre']}» y por ahora no lo publicamos." . ($motivo ? "\n\nMotivo: $motivo" : '') . "\n\nSi quieres, corrígelo y vuelve a proponerlo desde tu panel.";
    enviar_correo($s['correo'], $accion === 'aprobar' ? 'Tu spot ya está publicado' : 'Sobre el spot que propusiste', "Hola:\n\n$txt\n\nHora Dorada", 'contacto@wiseminds.mx');
  }
  evento($pdo, $s['cliente_id'] ? (int)$s['cliente_id'] : null, "spot_$estado", $s['nombre']);
  if ($s['cliente_id'] && $s['estado'] === 'pendiente' && $accion !== 'ocultar') avisar($pdo, (int)$s['cliente_id'], $accion === 'aprobar'
    ? "Tu spot «{$s['nombre']}» ya está en el mapa" : "No publicamos tu spot «{$s['nombre']}»" . ($motivo ? ": $motivo" : ''),
    $accion === 'aprobar' ? "/fotografos/spots/{$s['slug']}/" : '/fotografos/cuenta/#spots');
  if ($s['cliente_id']) guardar_puntos($pdo, (int)$s['cliente_id']);
  registrar_accion($pdo, $yo, ['aprobar' => 'Spot: aprobó', 'rechazar' => 'Spot: rechazó', 'ocultar' => 'Spot: ocultó'][$accion], "«{$s['nombre']}»" . ($motivo ? " · $motivo" : ''));
} elseif ($accion === 'resolver_borrado') {
  // Decide la solicitud de borrado: ocultar el spot o mantenerlo. Se avisa a quien lo pidió.
  $s = $spot((int)($d['id'] ?? 0));
  if (!$s['borrar_pedido']) responder(400, ['ok' => false, 'error' => 'pedido']);
  $ocultar = ($d['decision'] ?? '') === 'ocultar';
  $nota = mb_substr(trim((string)($d['motivo'] ?? '')), 0, 1000);
  $pdo->prepare('UPDATE spots SET borrar_pedido = NULL, borrar_motivo = NULL' . ($ocultar ? ", estado = 'oculto'" : '') . ' WHERE id = ?')->execute([$s['id']]);
  if ($s['correo']) enviar_correo($s['correo'], 'Sobre tu solicitud para borrar un spot', "Hola:\n\n" . ($ocultar
    ? "Quitamos del mapa el spot «{$s['nombre']}», como pediste."
    : "Revisamos tu solicitud y por ahora el spot «{$s['nombre']}» se queda en el mapa.") . ($nota ? "\n\n$nota" : '') . "\n\nHora Dorada", 'contacto@wiseminds.mx');
  evento($pdo, $s['cliente_id'] ? (int)$s['cliente_id'] : null, $ocultar ? 'spot_borrado_aceptado' : 'spot_borrado_negado', $s['nombre']);
  registrar_accion($pdo, $yo, $ocultar ? 'Spot: ocultó (lo pidió su autor)' : 'Spot: negó solicitud de borrado', "«{$s['nombre']}»");
} elseif ($accion === 'foto') {
  $estado = ($d['estado'] ?? '') === 'publicada' ? 'publicada' : 'rechazada';
  if ($estado === 'publicada') foto_publicada($pdo, (int)($d['id'] ?? 0), isset($yo['cliente_id']) ? (int)$yo['cliente_id'] : null);
  else {
    // Rechazar u ocultar una foto: el motivo se guarda y se le muestra a quien la subió (panel, ficha, aviso y correo).
    $fid = (int)($d['id'] ?? 0);
    $motivo = mb_substr(trim((string)($d['motivo'] ?? '')), 0, 300);
    $q = $pdo->prepare('SELECT f.estado, f.cliente_id, s.nombre, s.slug, c.correo FROM spot_fotos f JOIN spots s ON s.id = f.spot_id LEFT JOIN clientes c ON c.id = f.cliente_id WHERE f.id = ?');
    $q->execute([$fid]);
    $f = $q->fetch();
    if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
    $pdo->prepare("UPDATE spot_fotos SET estado = 'rechazada', principal = 0, motivo = ?, revisada = COALESCE(revisada, NOW()) WHERE id = ?")->execute([$motivo ?: null, $fid]);
    if ($f['cliente_id'] && (int)$f['cliente_id'] !== (int)($yo['cliente_id'] ?? 0)) {
      guardar_puntos($pdo, (int)$f['cliente_id']);
      avisar($pdo, (int)$f['cliente_id'], "No publicamos tu foto de «{$f['nombre']}»" . ($motivo ? ": $motivo" : ''), "/fotografos/spots/{$f['slug']}/#tus-fotos");
      if ($f['correo']) enviar_correo((string)$f['correo'], 'Sobre tu foto en Hora Dorada', "Hola:\n\nRevisamos tu foto de «{$f['nombre']}» y por ahora no la publicamos."
        . ($motivo ? "\n\nMotivo: $motivo" : '') . "\n\nPuedes subir otra desde la ficha del spot:\n\n" . url_base() . "/fotografos/spots/{$f['slug']}/\n\nHora Dorada", 'contacto@wiseminds.mx');
    }
  }
  registrar_accion($pdo, $yo, $estado === 'publicada' ? 'Foto: aprobó' : 'Foto: ocultó', 'foto ' . (int)($d['id'] ?? 0) . (($d['motivo'] ?? '') !== '' ? ' · ' . mb_substr((string)$d['motivo'], 0, 300) : ''));
} elseif ($accion === 'principal') {
  // La foto que sale primero en el mapa, en la ficha del spot y en las rutas que lo usan.
  $q = $pdo->prepare('SELECT f.id, f.spot_id, f.principal, s.nombre FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.id = ?');
  $q->execute([(int)($d['id'] ?? 0)]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  hacer_principal($pdo, (int)$f['spot_id'], (int)$f['id']);
  if (!(int)$f['principal']) avisar_destacada($pdo, (int)$f['id'], $yo);
  registrar_accion($pdo, $yo, 'Spot: eligió foto principal', "foto {$f['id']} de «{$f['nombre']}»");
} elseif ($accion === 'encuadre') {
  // El admin ajusta la miniatura de cualquier foto (sobre todo las que sube con crédito, que no tienen dueño en el panel).
  $q = $pdo->prepare('SELECT id, archivo FROM spot_fotos WHERE id = ?');
  $q->execute([(int)($d['id'] ?? 0)]);
  $f = $q->fetch();
  if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
  $e = leer_encuadre((string)($d['encuadre'] ?? ''));
  if (!miniatura_spot($f['archivo'], $e)) responder(500, ['ok' => false, 'error' => 'guardar']);
  $pdo->prepare('UPDATE spot_fotos SET encuadre = ? WHERE id = ?')->execute([$e, $f['id']]);
  registrar_accion($pdo, $yo, 'Foto: ajustó encuadre', "foto {$f['id']}");
} elseif ($accion === 'subir') {
  // Suma fotos a un spot, con el autor elegido (por omisión, quien sube).
  $s = $spot((int)($d['id'] ?? 0));
  $ok = $subirFotos((int)$s['id']);
  if (!$ok) responder(400, ['ok' => false, 'error' => !empty($GLOBALS['repetidas']) ? 'repetida' : 'tipo']);
  registrar_accion($pdo, $yo, 'Spot: subió fotos', "$ok foto(s) a «{$s['nombre']}»");
} elseif ($accion === 'completar') {
  $soloAdmin();
  // Llenar en lote lo que falta (ciudad, estado, tipo) sin pisar lo que ya tiene cada spot: {filas: [{id, ciudad, entidad, categoria}]}.
  $filas = array_slice(is_array($d['filas'] ?? null) ? $d['filas'] : [], 0, 100);
  $up = $pdo->prepare("UPDATE spots SET ciudad = IF(COALESCE(ciudad, '') = '', ?, ciudad), entidad = IF(COALESCE(entidad, '') = '', NULLIF(?, ''), entidad), categoria = IF(COALESCE(categoria, '') = '', NULLIF(?, ''), categoria) WHERE id = ?");
  foreach ($filas as $f) {
    if (!is_array($f)) continue;
    $up->execute([mb_substr(trim((string)($f['ciudad'] ?? '')), 0, 80), in_array($f['entidad'] ?? '', ENTIDADES, true) ? $f['entidad'] : '',
      in_array($f['categoria'] ?? '', CATEGORIAS, true) ? $f['categoria'] : '', (int)($f['id'] ?? 0)]);
  }
} elseif ($accion === 'importar') {
  $soloAdmin();
  // Filas ya revisadas en el navegador: {nombre, nota, lat, lng, ciudad, entidad, google}. Se publican directo (las curó el admin).
  $filas = array_slice(is_array($d['filas'] ?? null) ? $d['filas'] : [], 0, 500);
  $ins = $pdo->prepare("INSERT INTO spots (slug, nombre, lat, lng, ciudad, entidad, descripcion, google, estado, pin_aprox) VALUES (?,?,?,?,?,?,?,?,?,?)");
  $ya = $pdo->prepare('SELECT COUNT(*) FROM spots WHERE google = ? OR (ABS(lat - ?) < 0.0003 AND ABS(lng - ?) < 0.0003)');
  $hechos = 0; $repetidos = 0;
  foreach ($filas as $f) {
    if (!is_array($f)) continue;
    $f['entidad'] = in_array($f['entidad'] ?? '', ENTIDADES, true) ? $f['entidad'] : '';
    [$n, $err] = leer_spot(['nombre' => $f['nombre'] ?? '', 'lat' => $f['lat'] ?? null, 'lng' => $f['lng'] ?? null, 'ciudad' => $f['ciudad'] ?? '', 'entidad' => $f['entidad'], 'descripcion' => $f['nota'] ?? ''], true);
    if ($err) continue;
    $g = mb_substr(trim((string)($f['google'] ?? '')), 0, 500);
    $ya->execute([$g ?: '-', $n['lat'] ?? 999, $n['lng'] ?? 999]);
    if ((int)$ya->fetchColumn() > 0) { $repetidos++; continue; }
    $ins->execute([slug_libre($pdo, $n['nombre']), $n['nombre'], $n['lat'], $n['lng'], $n['ciudad'], $n['entidad'], $n['descripcion'], $g ?: null, $n['lat'] === null ? 'pendiente' : 'publicado', pin_aprox_de($g)]);
    $hechos++;
  }
  responder(200, ['ok' => true, 'importados' => $hechos, 'repetidos' => $repetidos] + $lista());
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, ['ok' => true, 'repetidas' => (int)($GLOBALS['repetidas'] ?? 0)] + $lista());

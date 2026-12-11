<?php
// Backoffice: vistas de spots y rutas (para ver qué jala y qué conviene pautar) y rutas de la comunidad por oficializar.
//   GET  → spots, rutas curadas y rutas de la comunidad con vistas de 7 días, 30 días y totales.
//   POST accion=oficial (codigo) | rechazar (codigo, motivo) | quitar (codigo: deja de ser oficial)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$yo = exigir_equipo($pdo); // el moderador también revisa y aprueba
header('Cache-Control: private, no-store');

// Vistas en 7 días, 30 días y totales, con subconsultas (sin GROUP BY, para no depender del modo SQL del servidor).
// p7 = los 7 días anteriores a esos 7 (para ver qué sube y qué baja).
$sqlv = fn(string $tabla, string $cond) => implode(', ', array_map(fn($k, $f) => "(SELECT COALESCE(SUM(v.n),0) FROM $tabla v WHERE $cond$f) AS $k", ['v7', 'p7', 'v30', 'total'],
  [' AND v.dia >= CURDATE() - INTERVAL 6 DAY', ' AND v.dia BETWEEN CURDATE() - INTERVAL 13 DAY AND CURDATE() - INTERVAL 7 DAY', ' AND v.dia >= CURDATE() - INTERVAL 29 DAY', '']));
$num = fn(array $r) => ['v7' => (int)$r['v7'], 'p7' => (int)$r['p7'], 'v30' => (int)$r['v30'], 'total' => (int)$r['total']];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $spots = $pdo->query("SELECT s.id, s.slug, s.nombre, s.estado, s.ciudad, s.entidad, s.categoria, s.lat, s.lng,
      (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, f.orden, f.id LIMIT 1) AS portada,
      (SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AS fotos, " . $sqlv('spot_vistas', 'v.spot_id = s.id') . "
    FROM spots s WHERE s.estado <> 'rechazado'")->fetchAll();
  $curadas = [];
  foreach ($pdo->query("SELECT DISTINCT ruta FROM ruta_vistas WHERE ruta NOT LIKE 'u:%'")->fetchAll(PDO::FETCH_COLUMN) as $k) {
    $q = $pdo->prepare("SELECT " . $sqlv('ruta_vistas', 'v.ruta = x.k') . " FROM (SELECT ? AS k) x");
    $q->execute([$k]);
    $curadas[$k] = $num($q->fetch());
  }
  $usuario = $pdo->query("SELECT r.codigo, r.titulo, r.estado, r.aprobada IS NOT NULL AS aprobada, r.descripcion, r.paradas, r.motivo, r.actualizado, c.nombre AS autor, c.correo, " . $sqlv('ruta_vistas', "v.ruta = CONCAT('u:', r.codigo) COLLATE utf8mb4_unicode_ci") . "
    FROM rutas_usuario r LEFT JOIN clientes c ON c.id = r.cliente_id
    WHERE r.estado <> 'borrada' ORDER BY r.estado = 'solicitada' DESC, r.actualizado DESC LIMIT 1000")->fetchAll();
  // Vistas por día de los últimos 60 días, por tipo (para la gráfica y comparar contra el periodo anterior).
  $serie = [];
  for ($k = 59; $k >= 0; $k--) $serie[date('Y-m-d', strtotime("-$k day"))] = ['spot' => 0, 'oficial' => 0, 'comunidad' => 0];
  foreach ($pdo->query("SELECT dia, SUM(n) AS n FROM spot_vistas WHERE dia >= CURDATE() - INTERVAL 59 DAY GROUP BY dia")->fetchAll() as $r) if (isset($serie[$r['dia']])) $serie[$r['dia']]['spot'] = (int)$r['n'];
  foreach ($pdo->query("SELECT dia, ruta LIKE 'u:%' AS u, SUM(n) AS n FROM ruta_vistas WHERE dia >= CURDATE() - INTERVAL 59 DAY GROUP BY dia, ruta LIKE 'u:%'")->fetchAll() as $r)
    if (isset($serie[$r['dia']])) $serie[$r['dia']][$r['u'] ? 'comunidad' : 'oficial'] += (int)$r['n'];
  // Cuántas veces se compartió cada página en 30 días (botón Compartir).
  $comp = [];
  try { foreach ($pdo->query("SELECT destino, SUM(n) AS n FROM compartidos WHERE dia >= CURDATE() - INTERVAL 29 DAY GROUP BY destino")->fetchAll() as $r) $comp[$r['destino']] = (int)$r['n']; } catch (Throwable $e) {}
  responder(200, ['ok' => true,
    'serie' => array_map(fn($d, $v) => ['dia' => $d] + $v, array_keys($serie), $serie),
    'compartidos' => (object)$comp,
    'spots' => array_map(fn($s) => ['id' => (int)$s['id'], 'slug' => $s['slug'], 'nombre' => $s['nombre'], 'estado' => $s['estado'], 'lugar' => implode(', ', array_filter([(string)$s['ciudad'], (string)$s['entidad']])),
      'categoria' => (string)$s['categoria'], 'fotos' => (int)$s['fotos'], 'foto' => mini_portada((string)$s['portada']),
      'lat' => $s['lat'] === null ? null : (float)$s['lat'], 'lng' => $s['lng'] === null ? null : (float)$s['lng']] + $num($s), $spots),
    'curadas' => (object)$curadas,
    'usuario' => array_map(fn($r) => ['codigo' => $r['codigo'], 'titulo' => $r['titulo'], 'estado' => $r['estado'], 'cambios' => $r['estado'] === 'solicitada' && $r['aprobada'], 'descripcion' => $r['descripcion'], 'motivo' => $r['motivo'],
      'paradas' => count(json_decode((string)$r['paradas'], true) ?: []), 'autor' => (string)$r['autor'], 'correo' => (string)$r['correo'], 'actualizado' => substr((string)$r['actualizado'], 0, 10)] + $num($r), $usuario),
  ]);
}

exigir_post();
$d = $_POST ?: cuerpo_json();
$codigo = (string)($d['codigo'] ?? '');
$q = $pdo->prepare("SELECT r.*, c.correo FROM rutas_usuario r LEFT JOIN clientes c ON c.id = r.cliente_id WHERE r.codigo = ? AND r.estado <> 'borrada'");
$q->execute([$codigo]);
$r = $q->fetch();
if (!$r) responder(404, ['ok' => false, 'error' => 'ruta']);
$url = url_base() . "/fotografos/rutas/u/{$r['codigo']}/";
$accion = (string)($d['accion'] ?? '');

$cambios = $r['estado'] === 'solicitada' && !empty($r['aprobada']); // ya era oficial y la editaron
if ($accion === 'oficial') {
  // Se guarda la versión aprobada (la que se sigue viendo si después la editan) y entra al final del orden de rutas.
  $foto = json_encode(['titulo' => $r['titulo'], 'descripcion' => $r['descripcion'], 'paradas' => $r['paradas']], JSON_UNESCAPED_UNICODE);
  $fin = (int)$pdo->query('SELECT GREATEST((SELECT COALESCE(MAX(orden), -1) FROM rutas_curadas), (SELECT COALESCE(MAX(orden), -1) FROM rutas_usuario)) + 1')->fetchColumn();
  $pdo->prepare("UPDATE rutas_usuario SET estado = 'oficial', motivo = '', aprobada = ?, orden = COALESCE(orden, ?) WHERE id = ?")->execute([$foto, $fin, $r['id']]);
  avisar($pdo, (int)$r['cliente_id'], $cambios ? "Ya se publicaron tus cambios a la ruta «{$r['titulo']}»" : "★ Tu ruta «{$r['titulo']}» ya es oficial", "/fotografos/rutas/u/{$r['codigo']}/");
  if ($cambios) { if ($r['correo']) enviar_correo((string)$r['correo'], "Ya se publicaron tus cambios a «{$r['titulo']}»", "Tus cambios a la ruta ya se ven en Hora Dorada.\n\n$url"); }
  elseif ($r['correo']) enviar_correo((string)$r['correo'], "Tu ruta «{$r['titulo']}» ya es oficial", "¡Listo! Tu ruta ya aparece en las rutas de Hora Dorada.\n\n$url\n\nCompártela: entre más la vean, más gente sale a fotografiar contigo.");
} elseif ($accion === 'rechazar' && $cambios) {
  // Cambios a una ruta que ya era oficial: se descartan y vuelve la versión aprobada (sigue siendo oficial).
  $motivo = mb_substr(trim(strip_tags((string)($d['motivo'] ?? ''))), 0, 300);
  $a = json_decode((string)$r['aprobada'], true) ?: [];
  $pdo->prepare("UPDATE rutas_usuario SET titulo = ?, descripcion = ?, paradas = ?, estado = 'oficial', motivo = ? WHERE id = ?")
    ->execute([(string)($a['titulo'] ?? $r['titulo']), (string)($a['descripcion'] ?? $r['descripcion']), (string)($a['paradas'] ?? $r['paradas']), $motivo, $r['id']]);
  avisar($pdo, (int)$r['cliente_id'], "No publicamos tus cambios a la ruta «{$r['titulo']}»" . ($motivo ? ": $motivo" : ''), "/fotografos/rutas/u/{$r['codigo']}/");
  if ($r['correo']) enviar_correo((string)$r['correo'], "Sobre tus cambios a «{$r['titulo']}»", "Revisamos tus cambios y por ahora no los publicamos; tu ruta sigue oficial como estaba." . ($motivo ? "\n\nMotivo: $motivo" : '') . "\n\n$url");
} elseif ($accion === 'rechazar') {
  $motivo = mb_substr(trim(strip_tags((string)($d['motivo'] ?? ''))), 0, 300);
  avisar($pdo, (int)$r['cliente_id'], "Tu ruta «{$r['titulo']}» todavía no queda como oficial" . ($motivo ? ": $motivo" : ''), "/fotografos/rutas/u/{$r['codigo']}/");
  $pdo->prepare("UPDATE rutas_usuario SET estado = 'link', motivo = ? WHERE id = ?")->execute([$motivo, $r['id']]);
  if ($r['correo']) enviar_correo((string)$r['correo'], "Tu ruta «{$r['titulo']}» todavía no queda como oficial", "Revisamos tu ruta y por ahora sigue visible solo por su link." . ($motivo ? "\n\nQué le falta: $motivo" : '') . "\n\n$url\n\nCuando la ajustes, puedes volver a pedirlo desde la misma página.");
} elseif ($accion === 'quitar') {
  $pdo->prepare("UPDATE rutas_usuario SET estado = 'link', aprobada = NULL, orden = NULL WHERE id = ?")->execute([$r['id']]);
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
guardar_puntos($pdo, (int)$r['cliente_id']);
registrar_accion($pdo, $yo, ['oficial' => 'Ruta de la comunidad: la hizo oficial', 'rechazar' => $cambios ? 'Ruta de la comunidad: no aprobó sus cambios' : 'Ruta de la comunidad: no la aprobó', 'quitar' => 'Ruta de la comunidad: le quitó lo oficial'][$accion], "«{$r['titulo']}» ($url)");
responder(200, ['ok' => true]);

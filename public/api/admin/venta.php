<?php
// Backoffice: revisar los originales que la comunidad quiere vender. Nada sale a la venta sin que alguien del equipo
// confirme que la foto es de quien la sube (datos de cámara, firma del archivo, que no esté en otra cuenta, su historial).
//   GET                              → originales en revisión (y los últimos revisados) con sus alertas y la declaración.
//   GET ?original=<id>               → descarga el original (solo equipo admin), para revisarlo a tamaño completo.
//   POST (JSON) accion=aprobar (id) | rechazar (id, motivo)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['original'])) {
  $q = $pdo->prepare('SELECT archivo FROM venta_fotos WHERE id = ?');
  $q->execute([(int)$_GET['original']]);
  $ruta = dir_datos() . '/originales/' . $q->fetchColumn() . '.jpg';
  if (!is_file($ruta)) { http_response_code(404); exit; }
  header('Content-Type: image/jpeg');
  header('Content-Length: ' . filesize($ruta));
  readfile($ruta);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $filas = $pdo->query("SELECT v.*, c.nombre AS cuenta, c.correo, c.slug, c.datos, c.creado AS alta,
      (SELECT COUNT(*) FROM spot_fotos f WHERE f.cliente_id = v.cliente_id AND f.estado = 'publicada') AS publicadas
    FROM venta_fotos v JOIN clientes c ON c.id = v.cliente_id
    WHERE v.estado = 'revision' OR v.revisado >= NOW() - INTERVAL 30 DAY ORDER BY v.estado = 'revision' DESC, v.id DESC LIMIT 200")->fetchAll();
  responder(200, ['ok' => true, 'fotos' => array_map(function ($f) {
    $d = json_decode((string)$f['datos'], true) ?: [];
    return ['id' => (int)$f['id'], 'mini' => url_imagen('venta', $f['vista']), 'titulo' => $f['titulo'], 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'],
      'mb' => round($f['bytes'] / 1048576, 1), 'exif' => json_decode((string)$f['exif'], true) ?: (object)[], 'alertas' => array_values(array_filter(explode(',', (string)$f['alertas']))),
      'estado' => $f['estado'], 'motivo' => $f['motivo'], 'creado' => $f['creado'],
      'cuenta' => ['nombre' => $f['cuenta'], 'correo' => $f['correo'], 'slug' => $f['slug'], 'alta' => substr((string)$f['alta'], 0, 10), 'publicadas' => (int)$f['publicadas'],
        'declaracion' => isset($d['venta']) ? ['nombre' => $d['venta']['nombre'], 'fecha' => $d['venta']['fecha']] : null]];
  }, $filas)]);
}

exigir_post();
$d = json_decode((string)file_get_contents('php://input'), true) ?: [];
$q = $pdo->prepare('SELECT v.*, c.correo FROM venta_fotos v JOIN clientes c ON c.id = v.cliente_id WHERE v.id = ?');
$q->execute([(int)($d['id'] ?? 0)]);
$f = $q->fetch();
if (!$f) responder(404, ['ok' => false, 'error' => 'foto']);
$titulo = $f['titulo'] !== '' ? "«{$f['titulo']}»" : 'tu foto';
if (($d['accion'] ?? '') === 'aprobar') {
  $pdo->prepare("UPDATE venta_fotos SET estado = 'aprobada', motivo = '', revisado = NOW() WHERE id = ?")->execute([(int)$f['id']]);
  enviar_correo((string)$f['correo'], 'Tu foto quedó lista para vender', "Revisamos $titulo y quedó en tu catálogo de venta. Te avisamos cuando abramos los pedidos.\n\n" . url_base() . "/fotografos/cuenta/?tab=vender");
  responder(200, ['ok' => true]);
}
if (($d['accion'] ?? '') === 'rechazar') {
  $motivo = mb_substr(trim((string)($d['motivo'] ?? '')), 0, 300);
  if ($motivo === '') responder(400, ['ok' => false, 'error' => 'motivo']);
  $pdo->prepare("UPDATE venta_fotos SET estado = 'rechazada', motivo = ?, revisado = NOW() WHERE id = ?")->execute([$motivo, (int)$f['id']]);
  @unlink(dir_datos() . "/originales/{$f['archivo']}.jpg");
  enviar_correo((string)$f['correo'], 'No pudimos aceptar tu foto para venta', "Revisamos $titulo y no la podemos poner a la venta: $motivo\n\n" . url_base() . "/fotografos/cuenta/?tab=vender");
  responder(200, ['ok' => true]);
}
responder(400, ['ok' => false, 'error' => 'accion']);

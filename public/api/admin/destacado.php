<?php
// Backoffice: el «Destacado» de la portada.
//   GET                → el destacado actual (aunque esté apagado).
//   GET ?buscar=texto  → spots, rutas y experiencias publicados que coinciden, ya armados como tarjeta, para elegir uno.
//   POST (JSON) accion=guardar (etiqueta, titulo, sub, texto, foto, enfoque, href, boton, ref_tipo, ref_id) | activar (activo) | quitar
//   POST (FormData) accion=foto + foto  → sube la foto propia de la tarjeta (tarjeta libre o para cambiar la de un contenido).
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
$pdo->exec("INSERT IGNORE INTO portada_destacado (id, activo) VALUES (1, 0)");
$actual = fn() => ['ok' => true, 'destacado' => destacado_publico($pdo, true)];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $b = mb_substr(trim((string)($_GET['buscar'] ?? '')), 0, 60);
  if ($b === '') responder(200, $actual());
  $like = '%' . str_replace(['%', '_'], ['\%', '\_'], $b) . '%';
  $q = $pdo->prepare("SELECT s.slug, s.nombre, s.ciudad, s.entidad,
      (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, f.orden, f.id LIMIT 1) AS portada
    FROM spots s WHERE s.estado = 'publicado' AND (s.nombre LIKE ? OR s.ciudad LIKE ? OR s.entidad LIKE ?) ORDER BY s.nombre LIMIT 8");
  $q->execute([$like, $like, $like]);
  $res = array_map(fn($s) => ['etiqueta' => 'Spot para fotos', 'titulo' => $s['nombre'], 'sub' => implode(', ', array_filter([(string)$s['ciudad'], (string)$s['entidad']])),
    'foto' => str_replace('t=1&', '', mini_portada((string)$s['portada'])), 'href' => "/fotografos/spots/{$s['slug']}/", 'boton' => 'Ver el spot', 'ref_tipo' => 'spot', 'ref_id' => $s['slug']], $q->fetchAll());
  $q = $pdo->prepare("SELECT slug, titulo, lugar FROM rutas_curadas WHERE estado = 'publicada' AND (titulo LIKE ? OR lugar LIKE ?) ORDER BY titulo LIMIT 5");
  $q->execute([$like, $like]);
  $port = fotos_de_rutas($pdo, null, true);
  foreach ($q->fetchAll() as $r) $res[] = ['etiqueta' => 'Ruta fotográfica', 'titulo' => $r['titulo'], 'sub' => (string)$r['lugar'], 'foto' => str_replace('t=1&', '', (string)($port[$r['slug']]['']['url'] ?? '')),
    'href' => "/fotografos/rutas/{$r['slug']}/", 'boton' => 'Ver la ruta', 'ref_tipo' => 'ruta', 'ref_id' => $r['slug']];
  $q = $pdo->prepare("SELECT * FROM experiencias WHERE estado = 'publicada' AND (titulo LIKE ? OR ciudad LIKE ? OR lugar LIKE ?) ORDER BY actualizado DESC LIMIT 5");
  $q->execute([$like, $like, $like]);
  foreach ($q->fetchAll() as $e) {
    $x = experiencia_publica($pdo, $e);
    $f = $x['fechas'][0] ?? null;
    $res[] = ['etiqueta' => $x['tipoTexto'], 'titulo' => $x['titulo'], 'sub' => implode(' · ', array_filter([$f ? fecha_larga($f['fecha']) : '', $x['ciudad'] ?: ($x['modalidad'] === 'en_linea' ? 'En línea' : ''), $x['precio'] ? '$' . number_format($x['precio']) . ' MXN' : ''])),
      'foto' => $x['foto'], 'href' => "/fotografos/experiencias/ver/?c={$x['codigo']}", 'boton' => 'Aparta tu lugar', 'ref_tipo' => 'experiencia', 'ref_id' => $x['codigo']];
  }
  responder(200, ['ok' => true, 'resultados' => $res]);
}

exigir_post();
$d = $_POST ?: cuerpo_json(20000);
$accion = (string)($d['accion'] ?? '');
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);

if ($accion === 'foto') {
  $r = guardar_imagen($_FILES['foto'] ?? [], 'destacado', 2400);
  if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
  if ($r[1] < 1000) { @unlink(dir_datos() . '/destacado/' . $r[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
  $pdo->prepare('UPDATE portada_destacado SET foto = ? WHERE id = 1')->execute([$r[0]]);
} elseif ($accion === 'guardar') {
  $titulo = $texto('titulo', 120);
  if (mb_strlen($titulo) < 2) responder(400, ['ok' => false, 'error' => 'titulo']);
  // Liga: una página del sitio (/fotografos/…) o una dirección https completa.
  $href = $texto('href', 300);
  if ($href !== '' && !preg_match('#^(/[a-zA-Z0-9/_\-?=&.%]*|https://[^\s"<>]+)$#', $href)) responder(400, ['ok' => false, 'error' => 'href']);
  // Foto: la de un contenido del sitio (dirección local) o la que ya se subió (se conserva si viene vacía).
  $foto = (string)($d['foto'] ?? '');
  $sets = ['etiqueta = ?', 'titulo = ?', 'sub = ?', 'texto = ?', 'href = ?', 'boton = ?', 'ref_tipo = ?', 'ref_id = ?', 'enfoque = ?'];
  $vals = [$texto('etiqueta', 40), $titulo, $texto('sub', 120), $texto('texto', 400), $href, $texto('boton', 30),
    preg_replace('/[^a-z-]/', '', $texto('ref_tipo', 20)), preg_replace('/[^a-z0-9-]/', '', $texto('ref_id', 90)),
    preg_match('/^\d{1,3},\d{1,3}$/', (string)($d['enfoque'] ?? '')) ? (string)$d['enfoque'] : '50,50'];
  if (preg_match('#^/(api/[a-z-]+\.php\?[a-zA-Z0-9=&_.%\-]+|img/[a-zA-Z0-9/_.\-]+)$#', $foto)) { $sets[] = 'foto = ?'; $vals[] = $foto; }
  elseif ($foto === '-') { $sets[] = "foto = ''"; }
  if (!empty($d['activar'])) $sets[] = 'activo = 1';
  $pdo->prepare('UPDATE portada_destacado SET ' . implode(', ', $sets) . ' WHERE id = 1')->execute($vals);
} elseif ($accion === 'activar') {
  $pdo->prepare('UPDATE portada_destacado SET activo = ? WHERE id = 1')->execute([empty($d['activo']) ? 0 : 1]);
} elseif ($accion === 'quitar') {
  $pdo->exec("UPDATE portada_destacado SET activo = 0, etiqueta = '', titulo = '', sub = '', texto = '', foto = '', href = '', boton = '', ref_tipo = '', ref_id = '' WHERE id = 1");
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, $actual());

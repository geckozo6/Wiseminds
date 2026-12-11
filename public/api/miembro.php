<?php
// Perfil público de comunidad (?s=<slug>): nombre, presentación, ligas verificadas, insignias, sus spots y sus fotos.
// Nunca muestra lo que compartió como anónimo.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=120');
$slug = (string)($_GET['s'] ?? '');
$q = $pdo->prepare("SELECT c.*, " . SQL_PAGINA . " AS pagina_slug FROM clientes c WHERE c.slug = ? AND c.estado <> 'cancelado'");
$q->execute([$slug]);
$c = $q->fetch();
if (!$c) responder(404, ['ok' => false, 'error' => 'perfil']);
$id = (int)$c['id'];
$d = json_decode((string)$c['datos'], true) ?: [];
$q = $pdo->prepare("SELECT s.*, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada
  FROM spots s WHERE s.cliente_id = ? AND s.estado = 'publicado' AND s.anonimo = 0 ORDER BY s.creado DESC");
$q->execute([$id]);
$spots = array_map(fn($s) => spot_publico($s) + ['mini' => mini_portada((string)$s['portada'])], $q->fetchAll());
// «Su mirada»: primero las que eligió, en su orden (si siguen publicadas), aunque sean viejas; después el resto, de la más nueva a la más vieja.
$mirada = array_flip(array_map('intval', array_slice($d['mirada'] ?? [], 0, 7)));
// Las elegidas y la portada entran siempre en las 60, aunque sean viejas.
$prior = array_filter(array_merge(array_keys($mirada), [(int)($d['portada'] ?? 0)]));
$antes = $prior ? 'f.id IN (' . implode(',', $prior) . ') DESC, ' : '';
$q = $pdo->prepare(SQL_FOTO_SPOT . " WHERE f.cliente_id = ? AND f.estado = 'publicada' AND sp.estado = 'publicado' AND NOT (sp.anonimo = 1 AND sp.cliente_id = f.cliente_id) ORDER BY {$antes}f.id DESC LIMIT 60");
$q->execute([$id]);
$filas = $q->fetchAll();
usort($filas, fn($a, $b) => ($mirada[(int)$a['id']] ?? 999) <=> ($mirada[(int)$b['id']] ?? 999) ?: (int)$b['id'] <=> (int)$a['id']);
$nombres = [];
if ($filas) {
  $ids = implode(',', array_unique(array_map(fn($f) => (int)$f['spot_id'], $filas)));
  foreach ($pdo->query("SELECT id, nombre, slug FROM spots WHERE id IN ($ids)")->fetchAll() as $s) $nombres[(int)$s['id']] = $s;
}
$fotos = array_map(fn($f) => foto_spot($f) + ['spot' => $nombres[(int)$f['spot_id']]['nombre'] ?? '', 'slug' => $nombres[(int)$f['spot_id']]['slug'] ?? ''], $filas);
$pagina = $c['pagina_slug'] ? '/f/' . $c['pagina_slug'] . '/' : '';
// Portada: la foto que eligió (si sigue publicada); si no, la más reciente.
// Con su encuadre: el centro que eligió al subirla es el que se ve en la banda ancha.
$portada = ''; $portadaEnfoque = '';
foreach ($filas as $f) if ((int)$f['id'] === (int)($d['portada'] ?? 0)) { $portada = '/api/spot-foto.php?m=2&f=' . $f['archivo']; $portadaEnfoque = (string)$f['encuadre']; }
if (!$portada && $filas) { $portada = '/api/spot-foto.php?m=2&f=' . $filas[0]['archivo']; $portadaEnfoque = (string)$filas[0]['encuadre']; }
$favoritos = favoritos_de($pdo, $id);
$sesiones = array_values(array_intersect($d['sesiones'] ?? [], TIPOS_SESION));
// Sus rutas: las oficiales y las que comparte por liga (salvo las que escondió de su perfil). Portada: la foto de la primera parada.
$ocultas = array_flip(array_map('strval', $d['rutasOcultas'] ?? []));
$q = $pdo->prepare("SELECT * FROM rutas_usuario WHERE cliente_id = ? AND estado <> 'borrada' ORDER BY (estado = 'oficial') DESC, actualizado DESC LIMIT 60");
$q->execute([$id]);
$rutas = [];
foreach ($q->fetchAll() as $r) {
  if (isset($ocultas[$r['codigo']])) continue;
  $r = ruta_u_visible($r, 0);
  $par = json_decode((string)$r['paradas'], true) ?: [];
  $rutas[] = ['codigo' => $r['codigo'], 'titulo' => $r['titulo'], 'base' => $r['base'], 'oficial' => $r['estado'] === 'oficial', 'n' => count($par), 'primera' => (int)($par[0]['id'] ?? 0)];
}
if ($rutas) {
  $ids = implode(',', array_filter(array_unique(array_column($rutas, 'primera')))) ?: '0';
  $minis = [];
  foreach ($pdo->query("SELECT s.id, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, f.orden, f.id LIMIT 1) AS portada FROM spots s WHERE s.id IN ($ids)")->fetchAll() as $s) $minis[(int)$s['id']] = mini_portada((string)$s['portada']);
  $rutas = array_map(function ($r) use ($minis) { $r['mini'] = $minis[$r['primera']] ?? ''; unset($r['primera']); return $r; }, $rutas);
}
$hay = $spots || $fotos || $rutas || ligas_de($pdo, $id);
responder(200, ['ok' => true, 'perfil' => [
  'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'bio' => (string)($d['bio'] ?? ''), 'slug' => $c['slug'],
  'ligas' => ligas_de($pdo, $id), 'insignias' => insignias($pdo, $id), 'nivel' => logros($pdo, $id)['nivel'], 'pagina' => $pagina, 'desde' => substr((string)$c['creado'], 0, 7),
  'avatar' => !empty($d['avatar']) ? url_imagen('avatares', $d['avatar']) : '', 'portada' => $portada, 'portadaEnfoque' => $portadaEnfoque, 'sesiones' => $sesiones, 'favoritos' => $favoritos,
  'ciudad' => (string)($d['ciudad'] ?? ''), 'entidad' => (string)($d['entidad'] ?? ''), 'disponible' => $sesiones && !empty($d['disponible']),
  'spots' => $spots, 'fotos' => $fotos, 'rutas' => $rutas, 'vacio' => !$hay && !$favoritos && !$sesiones,
]]);

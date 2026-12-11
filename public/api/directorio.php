<?php
// Directorio de la comunidad: una tarjeta por persona (su primer registro de Hora Dorada), con lo que ha hecho.
// Solo salen quienes tienen algo que mostrar: página publicada, o spots / fotos / datos aportados. Lo anónimo no cuenta.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Cache-Control: public, max-age=300');

$hd = "'" . implode("','", SECTORES_HD) . "'";
$filas = $pdo->query("SELECT c.id, c.nombre, c.datos, c.slug, c.creado, c.puntos, " . SQL_PAGINA . " AS pagina_slug,
    (SELECT COUNT(*) FROM spots x WHERE x.cliente_id = c.id AND x.estado = 'publicado' AND x.anonimo = 0) AS spots,
    (SELECT COUNT(*) FROM spot_fotos x JOIN spots s ON s.id = x.spot_id WHERE x.cliente_id = c.id AND x.estado = 'publicada' AND s.estado = 'publicado'
       AND NOT (s.anonimo = 1 AND s.cliente_id = c.id)) AS fotos,
    (SELECT COUNT(DISTINCT x.spot_id) FROM spot_datos x WHERE x.cliente_id = c.id) AS n_datos,
    (SELECT CONCAT_WS('|', x.archivo, x.encuadre) FROM spot_fotos x JOIN spots s ON s.id = x.spot_id WHERE x.cliente_id = c.id AND x.estado = 'publicada'
       AND s.estado = 'publicado' AND NOT (s.anonimo = 1 AND s.cliente_id = c.id) ORDER BY x.id DESC LIMIT 1) AS foto_spot,
    (SELECT GROUP_CONCAT(DISTINCT s.entidad SEPARATOR '|') FROM spots s WHERE s.cliente_id = c.id AND s.estado = 'publicado' AND s.anonimo = 0 AND s.entidad <> '') AS entidades
  FROM clientes c
  WHERE c.sector IN ($hd) AND c.estado <> 'cancelado' AND c.slug IS NOT NULL AND c.slug <> ''
    AND c.id = (SELECT MIN(p.id) FROM clientes p WHERE p.correo = c.correo AND p.sector IN ($hd))
  LIMIT 2000")->fetchAll();

// Datos de la página de reservas (especialidad, ciudad, precio y portada) de quienes la tienen publicada.
$paginas = [];
$slugs = array_values(array_filter(array_column($filas, 'pagina_slug')));
if ($slugs) {
  $q = $pdo->prepare("SELECT c.*, (SELECT f.archivo FROM fotos f WHERE f.cliente_id = c.id ORDER BY f.portada DESC, f.orden, f.id LIMIT 1) AS portada
    FROM clientes c WHERE c.sector = 'fotografos' AND c.slug IN (" . implode(',', array_fill(0, count($slugs), '?')) . ')');
  $q->execute($slugs);
  foreach ($q->fetchAll() as $p) $paginas[$p['slug']] = perfil($p) + ['portada' => (string)$p['portada']];
}

// Una foto por persona y estado, para que al filtrar por estado la tarjeta muestre algo de ese lugar y no siempre su portada.
$porEstado = [];
foreach ($pdo->query("SELECT x.cliente_id, s.entidad, x.archivo, x.encuadre FROM spot_fotos x JOIN spots s ON s.id = x.spot_id
    WHERE x.estado = 'publicada' AND s.estado = 'publicado' AND s.entidad <> '' AND NOT (s.anonimo = 1 AND s.cliente_id = x.cliente_id)
    ORDER BY x.orden, x.id")->fetchAll() as $f) {
  $porEstado[(int)$f['cliente_id']][(string)$f['entidad']] ??= mini_spot($f['archivo'], $f['encuadre']);
}

$personas = [];
foreach ($filas as $c) {
  $pag = $c['pagina_slug'] ? ($paginas[$c['pagina_slug']] ?? null) : null;
  $spots = (int)$c['spots']; $fotos = (int)$c['fotos']; $datos = (int)$c['n_datos'];
  $d = json_decode((string)$c['datos'], true) ?: [];
  if (!empty($d['oculto'])) continue;
  if (!$pag && $spots + $fotos + $datos === 0 && empty($d['sesiones']) && empty($d['avatar'])) continue;
  // Foto de la tarjeta: la portada que eligió en su perfil; si no, la de su página; si no, su foto más reciente.
  $foto = '';
  if (!empty($d['portada'])) {
    $q = $pdo->prepare("SELECT f.archivo, f.encuadre FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.id = ? AND f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado'");
    $q->execute([(int)$d['portada'], $c['id']]);
    if ($f = $q->fetch()) $foto = mini_spot($f['archivo'], $f['encuadre']);
  }
  if (!$foto) $foto = $pag && $pag['portada'] ? '/api/foto.php?f=' . $pag['portada'] . '&t=1' : ($c['foto_spot'] ? mini_portada((string)$c['foto_spot']) : '');
  $sesiones = array_values(array_intersect($d['sesiones'] ?? [], TIPOS_SESION));
  $personas[] = [
    'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'],
    'perfil' => '/fotografos/comunidad/' . $c['slug'] . '/',
    'pagina' => $pag ? '/f/' . $c['pagina_slug'] . '/' : '',
    'especialidad' => $pag['especialidad'] ?? '', 'ciudad' => ($pag['ciudad'] ?? '') ?: trim((string)($d['ciudad'] ?? '') . ((!empty($d['ciudad']) && !empty($d['entidad'])) ? ', ' : '') . (string)($d['entidad'] ?? '')), 'desde' => (int)preg_replace('/\D/', '', (string)($pag['precio'] ?? '')) ?: null,
    'foto' => $foto, 'fotos_estado' => (object)($porEstado[(int)$c['id']] ?? []), 'avatar' => !empty($d['avatar']) ? url_imagen('avatares', $d['avatar']) : '', 'sesiones' => $sesiones, 'disponible' => $sesiones && !empty($d['disponible']),
    'entidades' => array_values(array_unique(array_filter(array_merge([(string)($d['entidad'] ?? '')], $c['entidades'] ? explode('|', (string)$c['entidades']) : [])))),
    'spots' => $spots, 'fotos' => $fotos, 'datos' => $datos, 'puntos' => $spots * 10 + $fotos * 3 + $datos,
    'insignias' => array_column(insignias($pdo, (int)$c['id']), 'nombre'), 'nivel' => nivel_de((int)($c['puntos'] ?? 0)), 'creado' => substr((string)$c['creado'], 0, 10),
  ];
}
responder(200, ['ok' => true, 'personas' => $personas]);

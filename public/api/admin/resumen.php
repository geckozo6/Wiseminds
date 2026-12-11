<?php
// Backoffice «Hoy»: lo que espera a alguien del equipo (por área) y cómo va el sitio esta semana contra la anterior.
// El moderador solo ve lo suyo (contenido de la comunidad y vistas); clientes y reservas son del admin.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';

$pdo = exigir_db();
$yo = exigir_equipo($pdo);
// Por si el cron no corre: al abrir el back también se ejecutan los cierres de cuenta vencidos.
require dirname(__DIR__) . '/inc/cuenta.php';
ejecutar_cierres_vencidos($pdo);
$admin = $yo['rol'] === 'admin';
$n = function (string $sql) use ($pdo): int { try { return (int)$pdo->query($sql)->fetchColumn(); } catch (Throwable $e) { return 0; } };

// Pendientes: [área, pestaña, clave, cuántos, texto]
$p = [];
$add = function (string $area, string $tab, string $clave, int $cuantos, string $texto) use (&$p) { if ($cuantos > 0) $p[] = compact('area', 'tab', 'clave', 'cuantos', 'texto'); };

if ($admin) {
  $add('clientes', 'clientes', 'publicar', $n("SELECT COUNT(*) FROM clientes WHERE JSON_UNQUOTE(JSON_EXTRACT(datos, '$.listo')) IS NOT NULL AND estado NOT IN ('publicado','activo','cancelado')"), 'piden publicar su página');
  $add('clientes', 'clientes', 'nuevos', $n("SELECT COUNT(*) FROM clientes WHERE estado = 'nuevo' AND sector <> 'comunidad'"), 'clientes nuevos sin contactar');
  $add('clientes', 'reservas', 'reservas', $n("SELECT COUNT(*) FROM reservas WHERE estado = 'nueva'"), 'reservas por responder');
  $add('clientes', 'venta', 'venta', $n("SELECT COUNT(*) FROM venta_fotos WHERE estado = 'revision'"), 'fotos para vender por revisar');
}
$add('contenido', 'spots', 'spots', $n("SELECT COUNT(*) FROM spots WHERE estado = 'pendiente'"), 'spots nuevos por aprobar');
$add('contenido', 'spots', 'fotos', $n("SELECT COUNT(*) FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.estado = 'pendiente' AND s.estado = 'publicado'"), 'fotos de spots por revisar');
$add('contenido', 'spots', 'correcciones', $n("SELECT COUNT(*) FROM spot_correcciones WHERE estado = 'pendiente'"), 'correcciones de ubicación');
$add('contenido', 'spots', 'borrar', $n("SELECT COUNT(*) FROM spots WHERE borrar_pedido IS NOT NULL AND estado <> 'oculto'"), 'piden borrar su spot');
$add('contenido', 'spots', 'reportes', $n("SELECT COUNT(DISTINCT spot_id) FROM spot_datos WHERE campo = 'sigue' AND valor <> 'abierto'"), 'spots reportados (¿sigue abierto?)');
$add('clientes', 'experiencias', 'experiencias', $n("SELECT COUNT(*) FROM experiencias WHERE estado = 'revision'"), 'talleres o salidas por revisar');
$add('contenido', 'rutas', 'rutas', $n("SELECT COUNT(*) FROM rutas_usuario WHERE estado = 'solicitada'"), 'rutas piden ser oficiales');
// Lo que puede esperar: ideas y datos extra.
if ($admin) {
  $add('contenido', 'guias', 'temas', $n("SELECT COUNT(*) FROM guia_sugerencias WHERE estado = 'nueva'"), 'temas sugeridos para guías');
  $add('contenido', 'completar', 'propuestas', $n("SELECT COUNT(*) FROM spot_propuestas WHERE estado = 'pendiente'"), 'datos de spots propuestos');
}

// Números de la semana (7 días contra los 7 anteriores).
$par = fn(string $tabla, string $col = 'n') => [
  'ahora' => $n("SELECT COALESCE(SUM($col),0) FROM $tabla WHERE dia >= CURDATE() - INTERVAL 6 DAY"),
  'antes' => $n("SELECT COALESCE(SUM($col),0) FROM $tabla WHERE dia BETWEEN CURDATE() - INTERVAL 13 DAY AND CURDATE() - INTERVAL 7 DAY"),
];
$cuenta = fn(string $tabla, string $donde = '1') => [
  'ahora' => $n("SELECT COUNT(*) FROM $tabla WHERE $donde AND creado >= NOW() - INTERVAL 7 DAY"),
  'antes' => $n("SELECT COUNT(*) FROM $tabla WHERE $donde AND creado BETWEEN NOW() - INTERVAL 14 DAY AND NOW() - INTERVAL 7 DAY"),
];
// Cada número lleva su área, en el orden del back: clientes, tráfico, contenido.
$numeros = [];
if ($admin) {
  $numeros[] = ['area' => 'clientes', 'clave' => 'clientes', 'texto' => 'Clientes nuevos', 'tab' => 'clientes'] + $cuenta('clientes', "sector <> 'comunidad'");
  $numeros[] = ['area' => 'clientes', 'clave' => 'reservas', 'texto' => 'Reservas recibidas', 'tab' => 'reservas'] + $cuenta('reservas');
}
$numeros[] = ['area' => 'trafico', 'clave' => 'spots', 'texto' => 'Vistas de spots', 'tab' => 'vistas'] + $par('spot_vistas');
$numeros[] = ['area' => 'trafico', 'clave' => 'rutas', 'texto' => 'Vistas de rutas', 'tab' => 'vistas'] + $par('ruta_vistas');
$numeros[] = ['area' => 'trafico', 'clave' => 'ligas', 'texto' => 'Visitas por ligas compartidas', 'tab' => 'vistas'] + [
  'ahora' => $n("SELECT COUNT(*) FROM visitas_ref WHERE dia >= CURDATE() - INTERVAL 6 DAY"),
  'antes' => $n("SELECT COUNT(*) FROM visitas_ref WHERE dia BETWEEN CURDATE() - INTERVAL 13 DAY AND CURDATE() - INTERVAL 7 DAY")];
$numeros[] = ['area' => 'contenido', 'clave' => 'comunidad', 'texto' => 'Nuevos en la comunidad', 'tab' => 'clientes'] + $cuenta('clientes', "sector = 'comunidad'");
$numeros[] = ['area' => 'contenido', 'clave' => 'fotos', 'texto' => 'Fotos subidas a spots', 'tab' => 'spots'] + $cuenta('spot_fotos');

// Clientes: en qué paso va cada uno (sin la comunidad, que no compra nada).
$embudo = [];
if ($admin) {
  foreach ([['nuevo', 'Pidió info'], ['contactado', 'En plática'], ['pago', 'Pagó'], ['configurando', 'Armando su sitio'], ['publicado', 'Publicado'], ['activo', 'Activo']] as [$e, $t]) {
    $embudo[] = ['estado' => $e, 'texto' => $t, 'n' => $n("SELECT COUNT(*) FROM clientes WHERE sector <> 'comunidad' AND estado = '$e'")];
  }
}

// Tráfico: vistas por día (spots + rutas) de las últimas dos semanas.
$serie = [];
try {
  $dias = [];
  foreach ($pdo->query("SELECT dia, SUM(n) AS n FROM (SELECT dia, n FROM spot_vistas UNION ALL SELECT dia, n FROM ruta_vistas) x
      WHERE dia >= CURDATE() - INTERVAL 13 DAY GROUP BY dia")->fetchAll() as $r) $dias[$r['dia']] = (int)$r['n'];
  for ($k = 13; $k >= 0; $k--) { $d = date('Y-m-d', strtotime("-$k day")); $serie[] = ['dia' => $d, 'n' => $dias[$d] ?? 0]; }
} catch (Throwable $e) {}

$top = $topRutas = [];
try {
  $top = array_map(fn($r) => ['nombre' => $r['nombre'], 'href' => "/fotografos/spots/{$r['slug']}/", 'n' => (int)$r['n']], $pdo->query(
    "SELECT s.nombre, s.slug, SUM(v.n) AS n FROM spot_vistas v JOIN spots s ON s.id = v.spot_id
     WHERE v.dia >= CURDATE() - INTERVAL 6 DAY AND s.estado = 'publicado' GROUP BY s.id ORDER BY n DESC LIMIT 5")->fetchAll());
  $topRutas = array_map(function ($r) {
    $u = str_starts_with($r['ruta'], 'u:');
    return ['nombre' => $r['titulo'] ?: ($u ? 'Ruta de la comunidad' : $r['ruta']), 'href' => $u ? '/fotografos/rutas/u/?c=' . substr($r['ruta'], 2) : "/fotografos/rutas/ver/?r={$r['ruta']}", 'n' => (int)$r['n']];
  }, $pdo->query("SELECT v.ruta, COALESCE(c.titulo, u.titulo) AS titulo, SUM(v.n) AS n FROM ruta_vistas v
      LEFT JOIN rutas_curadas c ON c.slug = v.ruta LEFT JOIN rutas_usuario u ON CONCAT('u:', u.codigo) = v.ruta
      WHERE v.dia >= CURDATE() - INTERVAL 6 DAY GROUP BY v.ruta ORDER BY n DESC LIMIT 5")->fetchAll());
} catch (Throwable $e) {}

// Contenido: cuánto hay publicado.
$totales = [
  ['texto' => 'Spots publicados', 'n' => $n("SELECT COUNT(*) FROM spots WHERE estado = 'publicado'"), 'tab' => 'spots'],
  ['texto' => 'Fotos publicadas', 'n' => $n("SELECT COUNT(*) FROM spot_fotos WHERE estado = 'publicada'"), 'tab' => 'spots'],
  ['texto' => 'Spots sin foto', 'n' => $n("SELECT COUNT(*) FROM spots s WHERE estado = 'publicado' AND NOT EXISTS (SELECT 1 FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada')"), 'tab' => 'completar'],
  ['texto' => 'Rutas', 'n' => $n("SELECT COUNT(*) FROM rutas_curadas WHERE estado = 'publicada'") + $n("SELECT COUNT(*) FROM rutas_usuario WHERE estado = 'oficial'"), 'tab' => 'rutas'],
  ['texto' => 'Miembros de la comunidad', 'n' => $n("SELECT COUNT(*) FROM clientes WHERE sector = 'comunidad'"), 'tab' => 'clientes'],
];

responder(200, ['ok' => true, 'pendientes' => $p, 'numeros' => $numeros, 'embudo' => $embudo, 'serie' => $serie, 'top' => $top, 'topRutas' => $topRutas, 'totales' => $totales]);

<?php
// Sirve una ruta curada (/fotografos/rutas/<slug>/) con su título, descripción e imagen para buscadores y redes,
// y con la ruta incrustada en la página (la plantilla la pinta sin otra consulta). Las rutas viven en la base.
// El equipo ve también borradores y ocultas (sin indexar).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$plantilla = @file_get_contents(dirname(__DIR__) . '/fotografos/rutas/ver/index.html');
if ($plantilla === false) { http_response_code(500); exit('Falta la plantilla'); }
header('Content-Type: text/html; charset=utf-8');
$slug = (string)($_GET['r'] ?? '');
$pdo = preg_match('/^[a-z0-9-]{1,80}$/', $slug) ? db() : null;
$equipo = $pdo && equipo_actual($pdo) !== null;
$r = $pdo ? ruta_curada($pdo, $slug, $equipo) : null;
if (!$r) { http_response_code(404); header('Cache-Control: no-store'); echo $plantilla; exit; }
header($equipo ? 'Cache-Control: private, no-store' : 'Cache-Control: public, max-age=300');

$e = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$base = url_base();
$url = "$base/fotografos/rutas/{$r['slug']}/";
$datos = ruta_curada_publica($r, $equipo);
$n = count($datos['paradas']);
$titulo = "{$r['titulo']}: ruta fotográfica {$r['modo']} | " . NOMBRE_FX;
$desc = "Ruta fotográfica {$r['modo']} en {$r['lugar']}: $n paradas en orden, con la mejor hora de luz de cada una. {$r['resumen']}";
if (mb_strlen($desc) > 300) $desc = rtrim(mb_substr($desc, 0, 297)) . '…';
$og = "$base/api/og-ruta.php?r={$r['slug']}";
$ld = ['@context' => 'https://schema.org', '@type' => 'TouristTrip', 'name' => $r['titulo'], 'description' => $r['resumen'], 'url' => $url, 'image' => $og,
  'itinerary' => ['@type' => 'ItemList', 'numberOfItems' => $n, 'itemListElement' => array_map(fn($p, $i) => ['@type' => 'ListItem', 'position' => $i + 1,
    'item' => ['@type' => 'TouristAttraction', 'name' => $p['nombre'], 'geo' => ['@type' => 'GeoCoordinates', 'latitude' => $p['lat'], 'longitude' => $p['lng']]]], $datos['paradas'], array_keys($datos['paradas']))]];
// JSON dentro de <script>: sin "</" que pueda cerrar la etiqueta.
$js = fn($x) => str_replace('</', '<\/', json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG));

$html = preg_replace(['/<title>.*?<\/title>/s', '/<meta name="description"[^>]*>/', '/<meta name="robots"[^>]*>/', '/<meta property="og:[^"]+"[^>]*>/', '/<meta name="twitter:[^"]+"[^>]*>/', '/<link rel="canonical"[^>]*>/'], '', $plantilla);
$meta = "<title>{$e($titulo)}</title><meta name=\"description\" content=\"{$e($desc)}\"/><link rel=\"canonical\" href=\"{$e($url)}\"/>"
  . ($r['estado'] === 'publicada' ? '' : '<meta name="robots" content="noindex, nofollow"/>')
  . '<meta property="og:type" content="article"/><meta property="og:site_name" content="' . NOMBRE_FX . '"/><meta property="og:locale" content="es_MX"/>'
  . "<meta property=\"og:title\" content=\"{$e($titulo)}\"/><meta property=\"og:description\" content=\"{$e($desc)}\"/><meta property=\"og:url\" content=\"{$e($url)}\"/>"
  . "<meta property=\"og:image\" content=\"{$e($og)}\"/><meta property=\"og:image:width\" content=\"1200\"/><meta property=\"og:image:height\" content=\"630\"/>"
  . "<meta name=\"twitter:card\" content=\"summary_large_image\"/><meta name=\"twitter:title\" content=\"{$e($titulo)}\"/><meta name=\"twitter:description\" content=\"{$e($desc)}\"/><meta name=\"twitter:image\" content=\"{$e($og)}\"/>"
  . '<script id="ruta-datos" type="application/json">' . $js($datos) . '</script>'
  . ($r['estado'] === 'publicada' ? '<script type="application/ld+json">' . $js($ld) . '</script>' : '');
echo preg_replace('/<head>/', '<head>' . $meta, $html, 1);

<?php
// Sirve la ficha de un spot (/fotografos/spots/<slug>/) con su propio título, descripción, imagen para compartir
// y datos estructurados, para que Google y WhatsApp vean cada spot como página distinta. El contenido lo pinta la plantilla.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$plantilla = @file_get_contents(dirname(__DIR__) . '/fotografos/spots/ficha/index.html');
if ($plantilla === false) { http_response_code(500); exit('Falta la plantilla'); }
header('Content-Type: text/html; charset=utf-8');
$slug = (string)($_GET['s'] ?? '');
$pdo = preg_match('/^[a-z0-9-]{1,120}$/', $slug) ? db() : null;
$s = null;
if ($pdo) {
  $q = $pdo->prepare("SELECT * FROM spots WHERE slug = ? AND estado = 'publicado'");
  $q->execute([$slug]);
  $s = $q->fetch() ?: null;
}
if (!$s && $pdo) {
  // Dirección vieja de un spot al que se le cambió: redirige a la nueva (permanente, para Google y los links compartidos).
  try {
    $q = $pdo->prepare("SELECT s.slug FROM spot_slugs v JOIN spots s ON s.id = v.spot_id WHERE v.slug = ? AND s.estado = 'publicado'");
    $q->execute([$slug]);
    if ($nuevo = $q->fetchColumn()) { header('Location: ' . url_base() . "/fotografos/spots/$nuevo/", true, 301); exit; }
  } catch (Throwable) {}
}
if (!$s) {
  // La plantilla muestra «No encontramos este spot» (o la vista previa si es el admin).
  http_response_code(404);
  header('Cache-Control: no-store');
  echo $plantilla;
  exit;
}
header('Cache-Control: public, max-age=300');

$e = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$base = url_base();
$url = "$base/fotografos/spots/{$s['slug']}/";
$lugar = implode(', ', array_filter([(string)$s['ciudad'], (string)$s['entidad']]));
$cat = ['urbano' => 'Spot urbano', 'naturaleza' => 'Naturaleza', 'arte' => 'Murales y arte', 'arquitectura' => 'Arquitectura', 'playa' => 'Playa y agua', 'mirador' => 'Mirador', 'pueblo' => 'Pueblo'][$s['categoria']] ?? 'Spot';
$fotos = fotos_spot($pdo, (int)$s['id']);
$titulo = "{$s['nombre']} · Spot para fotografiar" . ($lugar ? " en $lugar" : '') . ' | ' . NOMBRE_FX;
$texto = trim(preg_replace('/\s+/u', ' ', (string)$s['descripcion']));
$desc = $texto !== '' ? $texto : ($s['categoria'] && $s['categoria'] !== 'otro' ? "$cat para fotografiar" : "{$s['nombre']}: spot para fotografiar") . ' en ' . ($lugar ?: 'México') . ', compartido por fotógrafos de ' . NOMBRE_FX . '.';
if (mb_strlen($desc) > 150) $desc = rtrim(mb_substr($desc, 0, 147)) . '…';
$desc .= count($fotos) ? ' Fotos reales de la comunidad, tips de luz y cómo llegar.' : ' Tips de luz y cómo llegar.';
$imagen = $fotos ? $base . $fotos[0]['url'] : '';

$ld = array_filter([
  '@context' => 'https://schema.org', '@type' => 'TouristAttraction', 'name' => $s['nombre'], 'description' => $texto ?: null, 'url' => $url,
  'image' => $fotos ? array_map(fn($f) => $base . $f['url'], array_slice($fotos, 0, 6)) : null,
  'geo' => $s['lat'] !== null ? ['@type' => 'GeoCoordinates', 'latitude' => (float)$s['lat'], 'longitude' => (float)$s['lng']] : null,
  'address' => ['@type' => 'PostalAddress', 'addressLocality' => $s['ciudad'] ?: null, 'addressRegion' => $s['entidad'] ?: null, 'addressCountry' => 'MX'],
  'isAccessibleForFree' => $s['acceso'] === 'libre' ? true : null,
], fn($v) => $v !== null);

// El cuerpo de la ficha en HTML, para quien no ejecuta JavaScript (Google en su primera pasada, agentes de IA,
// vistas previas). La plantilla trae <div class="fx-ssr"></div> vacío; React lo reemplaza al cargar.
$luces = ['amanecer' => 'Amanecer', 'manana' => 'Mañana', 'tarde' => 'Tarde', 'atardecer' => 'Atardecer', 'noche' => 'Noche', 'todo' => 'Cualquier hora'];
$accesos = ['libre' => 'Acceso libre', 'entrada' => 'Cobran entrada', 'permiso' => 'Hay que pedir permiso'];
// Misma ruta que Migas.tsx: Spots / Estado / Spot. El slug del estado como slugDe() de lib/spots.ts.
$slugEdo = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(strtr((string)$s['entidad'], ['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n','Á'=>'a','É'=>'e','Í'=>'i','Ó'=>'o','Ú'=>'u','Ñ'=>'n']))), '-');
$cuerpo = '<nav class="fx-crumbs" aria-label="Ruta"><ol><li' . ($s['entidad'] ? '' : ' class="is-padre"') . '><a href="/fotografos/spots/">Spots</a></li>'
  . ($s['entidad'] ? '<li class="is-padre"><a href="/fotografos/spots/en/' . $slugEdo . '/">' . $e($s['entidad']) . '</a></li>' : '')
  . '<li aria-current="page"><span>' . $e($s['nombre']) . '</span></li></ol></nav>'
  . '<p class="fx-eyebrow">' . $e(($lugar ?: 'México') . ($s['categoria'] && $s['categoria'] !== 'otro' ? " · $cat" : '')) . '</p>'
  . '<h1 class="fx-h1">' . $e($s['nombre']) . '</h1>';
if ($fotos) {
  $cuerpo .= '<div class="fx-ssr-fotos">';
  foreach (array_slice($fotos, 0, 6) as $f) {
    $quien = (string)($f['autor']['nombre'] ?? NOMBRE_FX);
    $cuerpo .= '<figure><img src="' . $e((string)($f['mini'] ?? $f['url'])) . '" alt="' . $e("{$s['nombre']}, foto de $quien") . '" loading="lazy"'
      . (!empty($f['ancho']) ? ' width="' . (int)$f['ancho'] . '" height="' . (int)$f['alto'] . '"' : '') . '/><figcaption>© ' . $e($quien) . '</figcaption></figure>';
  }
  $cuerpo .= '</div>';
}
if ($texto !== '') $cuerpo .= '<h2 class="fx-h3">Tips</h2><p class="fx-texto">' . $e($texto) . '</p>';
$datos = array_filter([
  'Mejor luz' => $luces[$s['luz'] ?? ''] ?? null,
  'Acceso' => isset($accesos[$s['acceso'] ?? '']) ? $accesos[$s['acceso']] . (!empty($s['costo']) ? ' · ' . $s['costo'] : '') : null,
  'Dónde' => $lugar ?: null,
]);
if ($datos) {
  $cuerpo .= '<dl class="fx-datos-spot">';
  foreach ($datos as $k => $v) $cuerpo .= '<dt>' . $e($k) . '</dt><dd>' . $e((string)$v) . '</dd>';
  $cuerpo .= '</dl>';
}
if ($s['lat'] !== null) $cuerpo .= '<p><a href="https://www.google.com/maps/dir/?api=1&amp;destination=' . (float)$s['lat'] . ',' . (float)$s['lng'] . '" rel="noopener">Cómo llegar</a></p>';
$plantilla = str_replace('<div class="fx-ssr"></div>', '<div class="fx-ssr">' . $cuerpo . '</div>', $plantilla);

// Quita lo genérico de la plantilla y pone lo de este spot.
$html = preg_replace(['/<title>.*?<\/title>/s', '/<meta name="description"[^>]*>/', '/<meta property="og:[^"]+"[^>]*>/', '/<meta name="twitter:[^"]+"[^>]*>/', '/<link rel="canonical"[^>]*>/'], '', $plantilla);
$meta = "<title>{$e($titulo)}</title>"
  . "<meta name=\"description\" content=\"{$e($desc)}\"/>"
  . "<link rel=\"canonical\" href=\"{$e($url)}\"/>"
  . "<meta property=\"og:type\" content=\"place\"/><meta property=\"og:site_name\" content=\"" . NOMBRE_FX . "\"/><meta property=\"og:locale\" content=\"es_MX\"/>"
  . "<meta property=\"og:title\" content=\"{$e($s['nombre'] . ($lugar ? " · $lugar" : ''))}\"/><meta property=\"og:description\" content=\"{$e($desc)}\"/><meta property=\"og:url\" content=\"{$e($url)}\"/>"
  . ($imagen ? "<meta property=\"og:image\" content=\"{$e($imagen)}\"/><meta name=\"twitter:card\" content=\"summary_large_image\"/>" : '<meta name="twitter:card" content="summary"/>')
  . ($s['lat'] !== null ? "<meta property=\"place:location:latitude\" content=\"{$s['lat']}\"/><meta property=\"place:location:longitude\" content=\"{$s['lng']}\"/>" : '')
  . '<script type="application/ld+json">' . json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
echo preg_replace('/<head>/', '<head>' . $meta, $html, 1);

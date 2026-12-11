<?php
// Sirve una ruta de la comunidad (/fotografos/rutas/u/<codigo>/) con su propio título, descripción e imagen,
// para que la vista previa en WhatsApp, Facebook o Instagram muestre esa ruta. El contenido lo pinta la plantilla.
// Solo las oficiales se dejan indexar; las demás se ven por link pero no salen en Google.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

$plantilla = @file_get_contents(dirname(__DIR__) . '/fotografos/rutas/u/index.html');
if ($plantilla === false) { http_response_code(500); exit('Falta la plantilla'); }
header('Content-Type: text/html; charset=utf-8');
$c = (string)($_GET['c'] ?? '');
$pdo = preg_match('/^[a-z0-9]{6,12}$/', $c) ? db() : null;
$r = null;
if ($pdo) {
  $q = $pdo->prepare("SELECT r.*, c.nombre AS autor, c.datos FROM rutas_usuario r LEFT JOIN clientes c ON c.id = r.cliente_id WHERE r.codigo = ? AND r.estado <> 'borrada'");
  $q->execute([$c]);
  $r = $q->fetch() ?: null;
}
if (!$r) { http_response_code(404); header('Cache-Control: no-store'); echo $plantilla; exit; }
header('Cache-Control: public, max-age=300');

$e = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$base = url_base();
$url = "$base/fotografos/rutas/u/{$r['codigo']}/";
$d = json_decode((string)$r['datos'], true) ?: [];
$autor = (string)($d['nombre'] ?? '') ?: (string)$r['autor'];
$ids = array_map(fn($p) => (int)($p['id'] ?? 0), json_decode((string)$r['paradas'], true) ?: []);
$nombres = [];
if ($ids) {
  $q = $pdo->prepare("SELECT s.id, s.nombre, (SELECT f.archivo FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS foto
    FROM spots s WHERE s.estado = 'publicado' AND s.id IN (" . implode(',', array_fill(0, count($ids), '?')) . ')');
  $q->execute($ids);
  $por = [];
  foreach ($q->fetchAll() as $s) $por[(int)$s['id']] = $s;
  foreach ($ids as $i) if (isset($por[$i])) $nombres[] = $por[$i]["nombre"];
}
$titulo = "{$r['titulo']} · Ruta fotográfica" . ($autor ? " de $autor" : '') . ' | ' . NOMBRE_FX;
$desc = trim((string)$r['descripcion']) ?: count($nombres) . ' paradas para fotografiar: ' . implode(', ', array_slice($nombres, 0, 4)) . (count($nombres) > 4 ? '…' : '.');
if (mb_strlen($desc) > 180) $desc = rtrim(mb_substr($desc, 0, 177)) . '…';

$html = preg_replace(['/<title>.*?<\/title>/s', '/<meta name="description"[^>]*>/', '/<meta name="robots"[^>]*>/', '/<meta property="og:[^"]+"[^>]*>/', '/<meta name="twitter:[^"]+"[^>]*>/', '/<link rel="canonical"[^>]*>/'], '', $plantilla);
$meta = "<title>{$e($titulo)}</title><meta name=\"description\" content=\"{$e($desc)}\"/><link rel=\"canonical\" href=\"{$e($url)}\"/>"
  . ($r['estado'] === 'oficial' ? '' : '<meta name="robots" content="noindex, follow"/>')
  . '<meta property="og:type" content="article"/><meta property="og:site_name" content="' . NOMBRE_FX . '"/><meta property="og:locale" content="es_MX"/>'
  . "<meta property=\"og:title\" content=\"{$e($r['titulo'])}\"/><meta property=\"og:description\" content=\"{$e($desc)}\"/><meta property=\"og:url\" content=\"{$e($url)}\"/>"
  // Siempre hay imagen: og-ruta.php recorta la primera foto a 1200×630 en JPG o, sin fotos, da la general.
  . "<meta property=\"og:image\" content=\"{$e("$base/api/og-ruta.php?u={$r['codigo']}")}\"/><meta property=\"og:image:width\" content=\"1200\"/><meta property=\"og:image:height\" content=\"630\"/><meta name=\"twitter:card\" content=\"summary_large_image\"/>";
echo preg_replace('/<head>/', '<head>' . $meta, $html, 1);

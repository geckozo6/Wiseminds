<?php
// Sirve el perfil de comunidad (/fotografos/comunidad/<slug>/) con su propio título, descripción e imagen.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$plantilla = @file_get_contents(dirname(__DIR__) . '/fotografos/comunidad/perfil/index.html');
if ($plantilla === false) { http_response_code(500); exit('Falta la plantilla'); }
header('Content-Type: text/html; charset=utf-8');
$slug = (string)($_GET['s'] ?? '');
$pdo = preg_match('/^[a-z0-9-]{1,80}$/', $slug) ? db() : null;
$c = null;
if ($pdo) {
  $q = $pdo->prepare("SELECT * FROM clientes WHERE slug = ? AND estado <> 'cancelado'");
  $q->execute([$slug]);
  $c = $q->fetch() ?: null;
}
if (!$c) { http_response_code(404); header('Cache-Control: no-store'); echo $plantilla; exit; }
header('Cache-Control: public, max-age=300');
$e = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$d = json_decode((string)$c['datos'], true) ?: [];
$nombre = (string)($d['nombre'] ?? '') ?: (string)$c['nombre'];
$q = $pdo->prepare("SELECT COUNT(*) FROM spots WHERE cliente_id = ? AND estado = 'publicado' AND anonimo = 0");
$q->execute([$c['id']]);
$nspots = (int)$q->fetchColumn();
$q = $pdo->prepare(SQL_FOTO_SPOT . " WHERE f.cliente_id = ? AND f.estado = 'publicada' AND sp.estado = 'publicado' AND NOT (sp.anonimo = 1 AND sp.cliente_id = f.cliente_id) ORDER BY f.id DESC LIMIT 1");
$q->execute([$c['id']]);
$foto = $q->fetch();
$url = url_base() . "/fotografos/comunidad/{$c['slug']}/";
$titulo = "$nombre · Fotógrafo en la comunidad | " . NOMBRE_FX;
$desc = trim((string)($d['bio'] ?? '')) ?: "$nombre comparte spots y fotos en " . NOMBRE_FX . '.';
if ($nspots) $desc .= " $nspots " . ($nspots === 1 ? 'spot compartido' : 'spots compartidos') . '.';
$ligas = ligas_de($pdo, (int)$c['id']);
$ld = ['@context' => 'https://schema.org', '@type' => 'ProfilePage', 'url' => $url, 'mainEntity' => array_filter(['@type' => 'Person', 'name' => $nombre, 'description' => $d['bio'] ?? null, 'sameAs' => array_column($ligas, 'url') ?: null])];
$html = preg_replace(['/<title>.*?<\/title>/s', '/<meta name="description"[^>]*>/', '/<meta property="og:[^"]+"[^>]*>/', '/<meta name="twitter:[^"]+"[^>]*>/', '/<link rel="canonical"[^>]*>/'], '', $plantilla);
$meta = "<title>{$e($titulo)}</title><meta name=\"description\" content=\"{$e($desc)}\"/><link rel=\"canonical\" href=\"{$e($url)}\"/>"
  . "<meta property=\"og:type\" content=\"profile\"/><meta property=\"og:site_name\" content=\"" . NOMBRE_FX . "\"/><meta property=\"og:title\" content=\"{$e($nombre)}\"/>"
  . "<meta property=\"og:description\" content=\"{$e($desc)}\"/><meta property=\"og:url\" content=\"{$e($url)}\"/>"
  . ($foto ? "<meta property=\"og:image\" content=\"{$e(url_base() . foto_spot($foto)['url'])}\"/><meta name=\"twitter:card\" content=\"summary_large_image\"/>" : '')
  . '<script type="application/ld+json">' . json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
echo preg_replace('/<head>/', '<head>' . $meta, $html, 1);

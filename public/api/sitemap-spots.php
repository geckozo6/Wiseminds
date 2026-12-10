<?php
// Sitemap de Hora Dorada: mapa, top, páginas por estado y por tipo (solo las que tienen spots) y cada spot publicado.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
$b = url_base() . '/fotografos/spots/';
$urls = [[$b, null, '0.9'], [$b . 'top/', null, '0.5']];
foreach ($pdo->query("SELECT entidad, COUNT(*) n, MAX(actualizado) u FROM spots WHERE estado = 'publicado' AND entidad <> '' GROUP BY entidad")->fetchAll() as $r) $urls[] = [$b . 'en/' . slug_de($r['entidad']) . '/', $r['u'], '0.7'];
foreach ($pdo->query("SELECT categoria, COUNT(*) n, MAX(actualizado) u FROM spots WHERE estado = 'publicado' AND categoria IN ('" . implode("','", CATEGORIAS) . "') AND categoria <> 'otro' GROUP BY categoria")->fetchAll() as $r) $urls[] = [$b . 'tipo/' . $r['categoria'] . '/', $r['u'], '0.6'];
foreach ($pdo->query("SELECT slug, actualizado FROM spots WHERE estado = 'publicado' ORDER BY id")->fetchAll() as $r) $urls[] = [$b . $r['slug'] . '/', $r['actualizado'], '0.6'];
// Perfiles de comunidad con algo que mostrar (spots, fotos o ligas verificadas).
foreach ($pdo->query("SELECT c.slug, c.actualizado FROM clientes c WHERE c.slug IS NOT NULL AND c.estado <> 'cancelado' AND (
    EXISTS (SELECT 1 FROM spots s WHERE s.cliente_id = c.id AND s.estado = 'publicado' AND s.anonimo = 0)
    OR EXISTS (SELECT 1 FROM perfil_ligas l WHERE l.cliente_id = c.id AND l.verificada IS NOT NULL))")->fetchAll() as $r) $urls[] = [url_base() . '/fotografos/comunidad/' . $r['slug'] . '/', $r['actualizado'], '0.5'];
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
// Rutas curadas publicadas (viven en la base).
$urls[] = [url_base() . '/fotografos/rutas/', null, '0.7'];
foreach ($pdo->query("SELECT slug, actualizado FROM rutas_curadas WHERE estado = 'publicada' ORDER BY orden, id")->fetchAll() as $r) $urls[] = [url_base() . '/fotografos/rutas/' . $r['slug'] . '/', $r['actualizado'], '0.6'];
foreach ($urls as [$loc, $mod, $pri]) {
  echo '  <url><loc>' . htmlspecialchars($loc, ENT_XML1) . '</loc>' . ($mod ? '<lastmod>' . substr((string)$mod, 0, 10) . '</lastmod>' : '') . "<priority>$pri</priority></url>\n";
}
echo "</urlset>\n";

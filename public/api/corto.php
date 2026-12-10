<?php
// Links cortos para imprimir en las imágenes que se comparten en estados e historias (ahí el link no se puede tocar):
//   /r/<codigo o slug> → ruta de la comunidad o ruta armada a mano    /s/<id> → ficha del spot
//   /g/<página> → guía o herramienta    /s/<id>/ruta → la ruta de un día desde ese spot    /c/<ciudad> → ruta de un día de esa ciudad (en su página de lugares para fotos)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$t = (string)($_GET['t'] ?? '');
$k = (string)($_GET['k'] ?? '');
$ir = '/fotografos/';
if ($t === 'r' && preg_match('/^[a-z0-9-]{3,90}$/', $k)) {
  $ir = isset(rutas_curadas()[$k]) ? "/fotografos/rutas/$k/" : (preg_match('/^[a-z0-9]{6,12}$/', $k) ? "/fotografos/rutas/u/$k/" : '/fotografos/rutas/');
} elseif ($t === 's' && preg_match('/^\d{1,9}$/', $k) && ($pdo = db())) {
  $q = $pdo->prepare("SELECT slug FROM spots WHERE id = ? AND estado = 'publicado'");
  $q->execute([(int)$k]);
  $slug = $q->fetchColumn();
  $ir = $slug ? "/fotografos/spots/$slug/" . (($_GET['a'] ?? '') === 'ruta' ? '#ruta' : '') : '/fotografos/spots/';
} elseif ($t === 'c' && preg_match('/^[a-z0-9-]{2,60}$/', $k) && is_file(raiz_publica() . "/fotografos/lugares-para-fotos/$k/index.html")) {
  $ir = "/fotografos/lugares-para-fotos/$k/#ruta";
} elseif ($t === 'g' && preg_match('#^[a-z0-9-]+(/[a-z0-9-]+)*$#', $k)) {
  // Guías y herramientas: /g/<página bajo /fotografos/>, con alias cortos (los mismos que components/fx/CompartirPagina.tsx).
  $alias = ['permisos' => 'guias/permisos-para-fotografiar', 'drones' => 'guias/drones-en-mexico', 'calendario' => 'calendario-fotografico', 'sesiones' => 'lugares-para-sesion-de-fotos'];
  $partes = explode('/', $k, 2);
  $p = ($alias[$partes[0]] ?? $partes[0]) . (isset($partes[1]) ? '/' . $partes[1] : '');
  if (is_file(raiz_publica() . "/fotografos/$p/index.html")) $ir = "/fotografos/$p/";
}
header('Cache-Control: public, max-age=3600');
header('Location: ' . $ir, true, 301);

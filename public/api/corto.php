<?php
// Links cortos para imprimir en las imágenes que se comparten en estados e historias (ahí el link no se puede tocar):
//   /r/<codigo o slug> → ruta de la comunidad o ruta armada a mano    /s/<id> → ficha del spot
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
  $ir = $slug ? "/fotografos/spots/$slug/" : '/fotografos/spots/';
}
header('Cache-Control: public, max-age=3600');
header('Location: ' . $ir, true, 301);

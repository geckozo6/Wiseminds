<?php
// Links cortos para imprimir en las imágenes que se comparten en estados e historias (ahí el link no se puede tocar):
//   /r/<codigo o slug> → ruta de la comunidad o ruta armada a mano    /s/<id> → ficha del spot
//   /g/<página> → guía o herramienta    con /<código> al final (/s/12/k3): quién la compartió, para sus logros    /s/<id>/ruta → la ruta de un día desde ese spot    /c/<ciudad> → ruta de un día de esa ciudad (en su página de lugares para fotos)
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
// Liga compartida por alguien de la comunidad (/s/12/k3): cuenta la visita para sus logros. Una por persona, día y destino;
// no cuentan los robots ni las vistas previas de WhatsApp o redes, ni que la persona abra su propia liga.
$de = id_de_ref((string)($_GET['d'] ?? ''));
if ($de && $ir !== '/fotografos/' && ($pdo ??= db())) {
  $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
  $yo = miembro_actual($pdo);
  if ($ua !== '' && !preg_match('/bot|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|twitter|curl|wget|python/i', $ua) && (int)($yo['id'] ?? 0) !== $de) {
    $q = $pdo->prepare('SELECT COUNT(*) FROM clientes WHERE id = ?');
    $q->execute([$de]);
    if ((int)$q->fetchColumn()) {
      $quien = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $ua . '|' . date('Y-m-d') . '|' . FIRMA_SITIO), 0, 16);
      $ins = $pdo->prepare('INSERT IGNORE INTO visitas_ref (cliente_id, dia, destino, quien) VALUES (?, CURDATE(), ?, ?)');
      $ins->execute([$de, substr(strtok($ir, '#'), 0, 120), $quien]);
      if ($ins->rowCount()) guardar_puntos($pdo, $de);
    }
  }
  header('Cache-Control: private, no-store');
} else header('Cache-Control: public, max-age=3600');
header('Location: ' . $ir, true, $de ? 302 : 301);

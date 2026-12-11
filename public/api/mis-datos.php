<?php
// Tus datos: descargar todo lo que subiste y cerrar tu cuenta.
//   GET                         → qué hay (conteos), si hay una descarga lista, si hay un cierre pedido y qué lo impide.
//   GET  ?zip=<token>           → baja el ZIP (con sesión de la misma persona y antes de que venza la liga).
//   POST (JSON) accion=preparar → arma el ZIP (fotos + datos.json) y manda la liga por correo. Una vez al día.
//               accion=cerrar, fotos=dejar|borrar → manda al correo la liga para confirmar el cierre.
//   POST (JSON, sin sesión: la llave es el token del correo)
//               accion=confirmar, token → la cuenta se oculta ya y se borra en 30 días.
//               accion=deshacer, token  → la cuenta vuelve como estaba (mientras no pasen los 30 días).
// Las ligas del correo abren una página con un botón (no actúan solas: los revisores de correo abren las ligas).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
require __DIR__ . '/inc/cuenta.php';
$pdo = exigir_db();
header('Cache-Control: private, no-store');
$carpeta = dir_datos() . '/exportes';

// Acciones con el token del correo (no piden sesión).
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  exigir_post();
  $d = cuerpo_json(2000);
  $accion = (string)($d['accion'] ?? '');
  if ($accion === 'confirmar' || $accion === 'deshacer') {
    if (!limite_ip('cuenta_token', 20)) responder(429, ['ok' => false, 'error' => 'muchas']);
    $q = $pdo->prepare('SELECT * FROM cuenta_cierres WHERE token = ?');
    $q->execute([hash('sha256', (string)($d['token'] ?? ''))]);
    $c = $q->fetch();
    if (!$c || $c['estado'] === 'hecho') responder(404, ['ok' => false, 'error' => 'liga']);
    if ($accion === 'confirmar') {
      if ($c['estado'] === 'confirmado') responder(200, ['ok' => true, 'ejecutar' => substr((string)$c['ejecutar'], 0, 10)]);
      if ($c['estado'] !== 'pedido' || strtotime((string)$c['pedido']) < time() - 2 * 86400) responder(410, ['ok' => false, 'error' => 'vencida']);
      if (bloqueos_cierre($pdo, (string)$c['correo'])) responder(409, ['ok' => false, 'error' => 'bloqueado']);
      $previo = ocultar_cuenta($pdo, (string)$c['correo']);
      $cuando = date('Y-m-d H:i:s', time() + DIAS_GRACIA_CIERRE * 86400);
      $pdo->prepare("UPDATE cuenta_cierres SET estado = 'confirmado', confirmado = NOW(), ejecutar = ?, previo = ? WHERE id = ?")->execute([$cuando, json_encode($previo), (int)$c['id']]);
      $dia = substr($cuando, 0, 10);
      enviar_correo((string)$c['correo'], 'Tu cuenta de Hora Dorada se cierra el ' . $dia,
        "Tu cuenta ya no se ve y nadie puede entrar con ella. El $dia borramos tus datos" . ($c['fotos'] === 'dejar' ? ' (tus fotos en spots se quedan, sin tu nombre)' : ' y tus fotos') . ".\n\n"
        . "¿Cambiaste de opinión? Hasta esa fecha puedes dejar todo como estaba:\n" . url_base() . '/fotografos/cuenta/cierre/?a=deshacer&t=' . rawurlencode((string)$d['token']));
      foreach (admins() as $a) enviar_correo($a, 'Una cuenta pidió cierre', "Se confirmó el cierre de una cuenta; se ejecuta el $dia (fotos: {$c['fotos']}).");
      responder(200, ['ok' => true, 'ejecutar' => $dia]);
    }
    if ($c['estado'] !== 'confirmado') responder(200, ['ok' => true, 'deshecho' => true]);
    restaurar_cuenta($pdo, json_decode((string)$c['previo'], true) ?: []);
    $pdo->prepare("UPDATE cuenta_cierres SET estado = 'deshecho' WHERE id = ?")->execute([(int)$c['id']]);
    enviar_correo((string)$c['correo'], 'Tu cuenta de Hora Dorada sigue activa', "Listo: tu cuenta quedó como estaba. Entra cuando quieras: " . url_base() . '/fotografos/cuenta/');
    responder(200, ['ok' => true, 'deshecho' => true]);
  }
}

$yo = exigir_miembro($pdo);
$correo = (string)$yo['correo'];

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['zip'])) {
  $t = (string)$_GET['zip'];
  $f = "$carpeta/" . hash('sha256', $t . $correo) . '.zip';
  if (!preg_match('/^[a-f0-9]{48}$/', $t) || !is_file($f) || filemtime($f) < time() - DIAS_LIGA_DESCARGA * 86400) { http_response_code(404); header('Content-Type: text/plain; charset=utf-8'); exit('Esta liga ya venció o no es de tu cuenta. Pide una nueva desde tu panel.'); }
  header('Content-Type: application/zip');
  header('Content-Disposition: attachment; filename="hora-dorada-mis-datos-' . date('Y-m-d', filemtime($f)) . '.zip"');
  header('Content-Length: ' . filesize($f));
  readfile($f);
  exit;
}

$estado = function () use ($pdo, $correo, $carpeta) {
  $in = en_ids(ids_persona($pdo, $correo));
  $n = fn(string $sql) => (int)$pdo->query($sql)->fetchColumn();
  $c = $pdo->prepare("SELECT estado, fotos, pedido FROM cuenta_cierres WHERE correo = ? AND estado = 'pedido' ORDER BY id DESC LIMIT 1");
  $c->execute([$correo]);
  return ['ok' => true, 'cuenta' => [
      'fotosSpots' => $n("SELECT COUNT(*) FROM spot_fotos WHERE cliente_id IN ($in)"), 'portafolio' => $n("SELECT COUNT(*) FROM fotos WHERE cliente_id IN ($in)"),
      'venta' => $n("SELECT COUNT(*) FROM venta_fotos WHERE cliente_id IN ($in)"), 'spots' => $n("SELECT COUNT(*) FROM spots WHERE cliente_id IN ($in)"),
      'rutas' => $n("SELECT COUNT(*) FROM rutas_usuario WHERE cliente_id IN ($in)"), 'talleres' => $n("SELECT COUNT(*) FROM experiencias WHERE cliente_id IN ($in) AND estado <> 'borrada'"),
    ],
    'cierrePedido' => $c->fetch() ?: null, 'bloqueos' => bloqueos_cierre($pdo, $correo), 'diasGracia' => DIAS_GRACIA_CIERRE, 'diasLiga' => DIAS_LIGA_DESCARGA,
    'correo' => $correo];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $estado());

$d = $d ?? [];
$accion = (string)($d['accion'] ?? '');

if ($accion === 'preparar') {
  if (!limite_ip('cuenta_zip', 3)) responder(429, ['ok' => false, 'error' => 'muchas']);
  @mkdir($carpeta, 0700, true);
  [$datos, $archivos] = datos_persona($pdo, $correo);
  $t = bin2hex(random_bytes(24));
  $f = "$carpeta/" . hash('sha256', $t . $correo) . '.zip';
  $z = new ZipArchive();
  if ($z->open($f, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) responder(500, ['ok' => false, 'error' => 'zip']);
  $z->addFromString('datos.json', json_encode($datos, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  $z->addFromString('LEEME.txt', "Tus datos de Hora Dorada (" . date('Y-m-d') . ").\n\n- datos.json: tu perfil, spots, rutas, talleres, inscripciones y lo que aportaste.\n- Carpetas: tus fotos (en spots, portafolio, a la venta y talleres).\n\nLas fotos en spots son la versión publicada (sin datos de ubicación); las de venta son tus originales.\n");
  $usados = [];
  foreach ($archivos as [$ruta, $nombre]) { while (isset($usados[$nombre])) $nombre = preg_replace('/(\.jpg)$/', '-b$1', $nombre); $usados[$nombre] = 1; $z->addFile($ruta, $nombre); }
  $z->close();
  @chmod($f, 0600);
  $liga = url_base() . '/api/mis-datos.php?zip=' . $t;
  enviar_correo($correo, 'Tus datos de Hora Dorada están listos', "Aquí está todo lo que has subido y escrito en Hora Dorada (" . count($archivos) . " fotos y tus datos):\n\n$liga\n\nPara bajarlo necesitas haber entrado a tu cuenta en este navegador. La liga vence en " . DIAS_LIGA_DESCARGA . " días.");
  responder(200, $estado() + ['zip' => $liga, 'fotos' => count($archivos)]);
}

if ($accion === 'cerrar') {
  if (!limite_ip('cuenta_cerrar', 5)) responder(429, ['ok' => false, 'error' => 'muchas']);
  $fotos = ($d['fotos'] ?? '') === 'dejar' ? 'dejar' : 'borrar';
  if ($b = bloqueos_cierre($pdo, $correo)) responder(409, ['ok' => false, 'error' => 'bloqueado', 'bloqueos' => $b]);
  $pdo->prepare("UPDATE cuenta_cierres SET estado = 'reemplazado' WHERE correo = ? AND estado = 'pedido'")->execute([$correo]);
  $t = bin2hex(random_bytes(24));
  $pdo->prepare('INSERT INTO cuenta_cierres (correo, token, fotos) VALUES (?, ?, ?)')->execute([$correo, hash('sha256', $t), $fotos]);
  enviar_correo($correo, 'Confirma el cierre de tu cuenta de Hora Dorada',
    "Pediste cerrar tu cuenta. Antes, si no lo has hecho, baja tus datos desde tu panel.\n\nQué va a pasar:\n- Tu perfil deja de verse y nadie puede entrar con tu cuenta.\n- En " . DIAS_GRACIA_CIERRE . " días borramos tus datos"
    . ($fotos === 'dejar' ? ". Tus fotos en spots se quedan para la comunidad, sin tu nombre." : " y todas tus fotos.") . "\n- Hasta ese día puedes deshacerlo; después ya no se puede.\n\nPara confirmar (la liga vale 2 días):\n" . url_base() . '/fotografos/cuenta/cierre/?a=confirmar&t=' . $t
    . "\n\nSi no fuiste tú, ignora este correo: no pasa nada.");
  responder(200, $estado() + ['enviado' => true]);
}

responder(400, ['ok' => false, 'error' => 'accion']);

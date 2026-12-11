<?php
// Back office › Ajustes › Revisor automático: cómo trabaja el agente que revisa las propuestas para completar spots.
//   GET  → configuración (sin la llave: solo si hay, de dónde viene y sus últimos 4 caracteres), lo pendiente y las últimas corridas.
//   POST (JSON) accion=guardar (activo, modelo, tope, criterios)   · cualquier admin
//               accion=llave (llave)  → la verifica con la API y la guarda; accion=quitar_llave → vuelve a la de config.php
//                                       · solo dueños (los correos de config.php); se avisa por correo a todos los dueños
//               accion=correr        → lo corre ahora, sin esperar al cron
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
exigir_admin($pdo);
$yo = equipo_actual($pdo);
header('Cache-Control: private, no-store');

$estado = function () use ($pdo, $yo) {
  $c = agente_cfg();
  $k = agente_llave();
  $n = (int)$pdo->query("SELECT COUNT(DISTINCT spot_id) FROM spot_propuestas WHERE estado = 'pendiente' AND revisado IS NULL")->fetchColumn();
  return ['ok' => true, 'activo' => (bool)$c['activo'], 'modelo' => (string)$c['modelo'], 'tope' => (int)$c['tope'], 'criterios' => (string)$c['criterios'],
    'corridas' => $c['corridas'], 'modelos' => MODELOS_AGENTE, 'pendientes' => $n, 'puedeLlave' => (bool)($yo['dueno'] ?? false),
    'llave' => ['hay' => $k['llave'] !== '', 'origen' => $k['origen'], 'fin' => $k['llave'] !== '' ? substr($k['llave'], -4) : '',
      'cambiada' => (string)($c['llave_cambiada'] ?? ''), 'por' => (string)($c['llave_por'] ?? '')],
    'cron' => (string)(config()['cron'] ?? '') !== ''];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $estado());

exigir_post();
$d = cuerpo_json(10000);
$accion = (string)($d['accion'] ?? '');

if ($accion === 'guardar') {
  $c = agente_cfg();
  $c['activo'] = !empty($d['activo']);
  $c['modelo'] = array_key_exists((string)($d['modelo'] ?? ''), MODELOS_AGENTE) ? (string)$d['modelo'] : $c['modelo'];
  $c['tope'] = max(1, min(50, (int)($d['tope'] ?? $c['tope'])));
  $c['criterios'] = mb_substr(trim(strip_tags((string)($d['criterios'] ?? ''))), 0, 2000);
  agente_guardar($c);
  registrar_accion($pdo, $yo, 'Revisor: ajustes', ($c['activo'] ? 'encendido' : 'apagado') . " · {$c['modelo']} · tope {$c['tope']}");
  responder(200, $estado());
}

if ($accion === 'llave' || $accion === 'quitar_llave') {
  if (empty($yo['dueno'])) responder(403, ['ok' => false, 'error' => 'dueno']);
  $f = dir_datos() . '/agente-llave.php';
  if ($accion === 'quitar_llave') {
    @unlink($f);
    $detalle = 'quitó la llave del back (vuelve a la de config.php, si hay)';
  } else {
    $k = trim((string)($d['llave'] ?? ''));
    if (!preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,200}$/', $k)) responder(400, ['ok' => false, 'error' => 'formato']);
    // Se prueba antes de guardarla: una llamada que no gasta (lista de modelos).
    $ch = curl_init('https://api.anthropic.com/v1/models?limit=1');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ["x-api-key: $k", 'anthropic-version: 2026-10-21']]);
    curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code === 401 || $code === 403) responder(400, ['ok' => false, 'error' => 'rechazada']);
    if ($code !== 200) responder(502, ['ok' => false, 'error' => 'sin_verificar', 'http' => $code]);
    if (@file_put_contents($f, "<?php return " . var_export($k, true) . ";\n", LOCK_EX) === false) responder(500, ['ok' => false, 'error' => 'guardar']);
    @chmod($f, 0600);
    $detalle = 'cambió la llave (termina en ' . substr($k, -4) . ')';
  }
  $c = agente_cfg();
  $c['llave_cambiada'] = date('Y-m-d H:i');
  $c['llave_por'] = (string)$yo['correo'];
  agente_guardar($c);
  registrar_accion($pdo, $yo, 'Revisor: llave', $detalle);
  foreach (admins() as $a) enviar_correo($a, 'Cambió la llave del revisor automático', "{$yo['correo']} $detalle el " . date('Y-m-d H:i') . ".\n\nSi no fuiste tú o alguien de tu equipo, revoca la llave en la consola de Anthropic y cámbiala en el back: " . url_base() . '/admin/?tab=agente');
  responder(200, $estado());
}

if ($accion === 'correr') {
  if (!limite_ip('agente_manual', 6)) responder(429, ['ok' => false, 'error' => 'muchas']);
  registrar_accion($pdo, $yo, 'Revisor: corrida manual');
  define('AGENTE_MANUAL', true);
  require dirname(__DIR__) . '/cron/revisar.php'; // responde y termina
}

responder(400, ['ok' => false, 'error' => 'accion']);

<?php
// Resumen para los dueños de lo que hicieron los moderadores. Lo dispara el cron del hosting una vez al día:
//   wget -qO- "https://horadorada.mx/api/cron/equipo.php?k=<clave del cron>"
// Si no hubo acciones nuevas, no manda nada. Cada acción se avisa una sola vez.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
header('Cache-Control: no-store');

$clave = (string)(config()['cron'] ?? '');
if ($clave === '' || !hash_equals($clave, (string)($_GET['k'] ?? ''))) responder(403, ['ok' => false, 'error' => 'clave']);
$pdo = exigir_db();
// De paso: los cierres de cuenta que ya cumplieron sus 30 días.
require dirname(__DIR__) . '/inc/cuenta.php';
$cierres = ejecutar_cierres_vencidos($pdo);

$acciones = $pdo->query("SELECT * FROM equipo_acciones WHERE rol = 'moderador' AND avisado IS NULL ORDER BY id LIMIT 1000")->fetchAll();
if (!$acciones) responder(200, ['ok' => true, 'acciones' => 0, 'cierres' => $cierres]);

$porQuien = [];
foreach ($acciones as $a) $porQuien[$a['correo']][] = $a;
$txt = 'Esto hicieron los moderadores desde el último resumen (' . count($acciones) . " acciones):\n";
foreach ($porQuien as $correo => $lista) {
  $txt .= "\n── $correo (" . count($lista) . ")\n";
  foreach ($lista as $a) $txt .= '· ' . substr((string)$a['creado'], 5, 11) . " · {$a['accion']}" . ($a['detalle'] !== '' ? " — {$a['detalle']}" : '') . "\n";
}
$txt .= "\nNada se borró: lo que ocultaron se puede volver a publicar desde el backoffice.\nBitácora completa: " . url_base() . "/admin/?tab=equipo\n";

$enviados = 0;
foreach (admins() as $dueno) $enviados += enviar_correo($dueno, 'Resumen del equipo: ' . count($acciones) . ' acciones de moderadores', $txt) ? 1 : 0;
if ($enviados) {
  $ids = array_map(fn($a) => (int)$a['id'], $acciones);
  $pdo->exec('UPDATE equipo_acciones SET avisado = NOW() WHERE id IN (' . implode(',', $ids) . ')');
}
responder(200, ['ok' => true, 'acciones' => count($acciones), 'correos' => $enviados]);

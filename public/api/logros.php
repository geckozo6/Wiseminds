<?php
// Logros de quien tiene sesión: nivel, puntos, cuánto le falta y cómo, insignias con su avance
// y lo que ya logró (visitas a los spots donde está su foto, visitas que trajo con sus ligas).
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = exigir_miembro($pdo);
$id = (int)$c['id'];
header('Cache-Control: private, no-store');
guardar_puntos($pdo, $id);
$n = function (string $sql) use ($pdo, $id): int { $q = $pdo->prepare($sql); $q->execute([$id]); return (int)$q->fetchColumn(); };
responder(200, ['ok' => true, 'ref' => ref_de($id)] + logros($pdo, $id) + ['impacto' => [
  // Visitas en los últimos 30 días a los spots donde hay una foto suya publicada.
  'vistasSpots' => $n("SELECT COALESCE(SUM(v.n), 0) FROM spot_vistas v WHERE v.dia >= CURDATE() - INTERVAL 30 DAY AND v.spot_id IN
    (SELECT f.spot_id FROM spot_fotos f WHERE f.cliente_id = ? AND f.estado = 'publicada')"),
  'visitasLiga' => $n('SELECT COUNT(*) FROM visitas_ref WHERE cliente_id = ? AND dia >= CURDATE() - INTERVAL 30 DAY'),
]]);

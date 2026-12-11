<?php
// Backoffice: experiencias que publican los miembros (revisión) y lo vendido (inscripciones, comisión).
//   GET → todas (menos borradas) con organizador, inscritos y totales; resumen de ventas; la comisión.
//   POST (JSON) accion=aprobar (codigo) | rechazar (codigo, motivo) | pausar (codigo) | comision (pct)
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
$yo = exigir_equipo($pdo);
header('Cache-Control: private, no-store');
// Ventas y datos de quien compra (nombre) solo los ve el admin; moderación solo revisa el contenido.
$admin = ($yo['rol'] ?? '') === 'admin';
$lista = function () use ($pdo, $admin) {
  $out = [];
  foreach ($pdo->query("SELECT e.*, c.correo FROM experiencias e LEFT JOIN clientes c ON c.id = e.cliente_id WHERE e.estado <> 'borrada' ORDER BY e.estado = 'revision' DESC, e.actualizado DESC LIMIT 500")->fetchAll() as $e) {
    $s = $pdo->prepare("SELECT COUNT(*) AS n, COALESCE(SUM(lugares),0) AS l, COALESCE(SUM(total),0) AS t, COALESCE(SUM(comision),0) AS c FROM inscripciones WHERE experiencia_id = ? AND estado <> 'cancelada'");
    $s->execute([(int)$e['id']]);
    $v = $s->fetch();
    $out[] = experiencia_publica($pdo, $e, true) + ['correo' => (string)$e['correo'], 'inscripciones' => (int)$v['n'], 'lugaresVendidos' => (int)$v['l'], 'vendido' => (int)$v['t'], 'comisionGanada' => (int)$v['c']];
  }
  $r = $pdo->query("SELECT COUNT(*) AS n, COALESCE(SUM(lugares),0) AS l, COALESCE(SUM(total),0) AS t, COALESCE(SUM(comision),0) AS c FROM inscripciones WHERE estado <> 'cancelada'")->fetch();
  $ult = array_map(fn($x) => ['titulo' => $x['titulo'], 'nombre' => $x['nombre'], 'lugares' => (int)$x['lugares'], 'total' => (int)$x['total'], 'comision' => (int)$x['comision'], 'pago' => $x['pago'], 'ref' => $x['pago_ref'], 'fecha' => $x['fecha'], 'creado' => substr((string)$x['creado'], 0, 16)],
    $pdo->query("SELECT i.*, e.titulo FROM inscripciones i JOIN experiencias e ON e.id = i.experiencia_id ORDER BY i.creado DESC LIMIT 30")->fetchAll());
  if (!$admin) {
    $out = array_map(fn($x) => array_diff_key($x, ['vendido' => 1, 'comisionGanada' => 1]), $out);
    return ['ok' => true, 'experiencias' => $out, 'comision' => comision_exp($pdo), 'ventas' => null, 'ultimas' => []];
  }
  return ['ok' => true, 'experiencias' => $out, 'comision' => comision_exp($pdo), 'ventas' => ['inscripciones' => (int)$r['n'], 'lugares' => (int)$r['l'], 'total' => (int)$r['t'], 'comision' => (int)$r['c']], 'ultimas' => $ult];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());

exigir_post();
$d = cuerpo_json();
$accion = (string)($d['accion'] ?? '');
if ($accion === 'comision') {
  if (($yo['rol'] ?? '') !== 'admin') responder(403, ['ok' => false, 'error' => 'rol']);
  $pct = round(max(0, min(50, (float)($d['pct'] ?? 15))), 1);
  $pdo->prepare('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)')->execute(['comision_experiencias', (string)$pct]);
  registrar_accion($pdo, $yo, 'Experiencias: comisión', "$pct%");
  responder(200, $lista());
}
$q = $pdo->prepare("SELECT e.*, c.correo FROM experiencias e LEFT JOIN clientes c ON c.id = e.cliente_id WHERE e.codigo = ? AND e.estado <> 'borrada'");
$q->execute([preg_replace('/[^a-z0-9]/', '', (string)($d['codigo'] ?? ''))]);
$e = $q->fetch();
if (!$e) responder(404, ['ok' => false, 'error' => 'no']);
$url = url_base() . '/fotografos/experiencias/ver/?c=' . $e['codigo'];
if ($accion === 'aprobar') {
  $pdo->prepare("UPDATE experiencias SET estado = 'publicada', motivo = '' WHERE id = ?")->execute([(int)$e['id']]);
  registrar_accion($pdo, $yo, 'Experiencia: aprobó', $e['titulo']);
  if ($e['correo']) enviar_correo((string)$e['correo'], "Ya está publicada: {$e['titulo']}", "¡Listo! «{$e['titulo']}» ya se ve en Hora Dorada y la gente se puede inscribir.\n\n$url\n\nCompártela: cada inscripción te llega por correo y la ves en tu panel.");
} elseif ($accion === 'rechazar') {
  $motivo = mb_substr(trim(strip_tags((string)($d['motivo'] ?? ''))), 0, 300);
  $pdo->prepare("UPDATE experiencias SET estado = 'rechazada', motivo = ? WHERE id = ?")->execute([$motivo, (int)$e['id']]);
  registrar_accion($pdo, $yo, 'Experiencia: rechazó', $e['titulo'] . ($motivo ? " · $motivo" : ''));
  if ($e['correo']) enviar_correo((string)$e['correo'], "Tu experiencia necesita cambios: {$e['titulo']}", "Revisamos «{$e['titulo']}» y le falta algo antes de publicarla" . ($motivo ? ":\n\n$motivo" : '.') . "\n\nCórrigela en tu panel y vuelve a mandarla: " . url_base() . '/fotografos/cuenta/?tab=experiencias');
} elseif ($accion === 'pausar') {
  $motivo = mb_substr(trim(strip_tags((string)($d['motivo'] ?? ''))), 0, 300) ?: 'Pausada por el equipo de Hora Dorada.';
  $pdo->prepare("UPDATE experiencias SET estado = 'pausada', motivo = ? WHERE id = ?")->execute([$motivo, (int)$e['id']]);
  registrar_accion($pdo, $yo, 'Experiencia: pausó', $e['titulo']);
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, $lista());

<?php
// Backoffice: eventos del calendario que propone la comunidad. Se pueden corregir antes de publicar.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
const ESTADOS_EVENTO = ['pendiente', 'publicado', 'descartado', 'sospechoso'];
$lista = fn() => ['ok' => true, 'estados' => ESTADOS_EVENTO, 'eventos' => array_map(fn($r) => [
  'id' => (int)$r['id'], 'nombre' => $r['nombre'], 'tipo' => $r['tipo'], 'mes' => (int)$r['mes'], 'hasta' => $r['hasta'] ? (int)$r['hasta'] : 0,
  'cuando' => $r['cuando'], 'donde' => $r['donde'], 'detalle' => (string)$r['detalle'], 'enlace' => $r['enlace'], 'credito' => $r['credito'],
  'contacto' => $r['contacto'], 'correo' => (string)($r['correo'] ?? ''), 'estado' => $r['estado'], 'nota' => $r['nota'], 'creado' => $r['creado'],
], $pdo->query('SELECT e.*, c.correo FROM calendario_eventos e LEFT JOIN clientes c ON c.id = e.cliente_id ORDER BY FIELD(e.estado, "pendiente", "publicado", "descartado", "sospechoso"), e.id DESC LIMIT 500')->fetchAll())];
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());
exigir_post();
$d = cuerpo_json(8000);
$id = (int)($d['id'] ?? 0);
$estado = (string)($d['estado'] ?? '');
if (!in_array($estado, ESTADOS_EVENTO, true)) responder(400, ['ok' => false, 'error' => 'estado']);
$t = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$mes = max(1, min(12, (int)($d['mes'] ?? 1)));
$hasta = (int)($d['hasta'] ?? 0);
$enlace = $t('enlace', 300);
if ($enlace !== '' && !preg_match('~^https?://[^\s]+$~i', $enlace)) $enlace = '';
$pdo->prepare('UPDATE calendario_eventos SET nombre = ?, tipo = ?, mes = ?, hasta = ?, cuando = ?, donde = ?, detalle = ?, enlace = ?, credito = ?, estado = ?, nota = ? WHERE id = ?')
  ->execute([$t('nombre', 120), in_array($d['tipo'] ?? '', ['fiesta', 'naturaleza', 'cielo', 'otro'], true) ? $d['tipo'] : 'otro', $mes,
    $hasta >= 1 && $hasta <= 12 && $hasta !== $mes ? $hasta : null, $t('cuando', 120), $t('donde', 120), $t('detalle', 1500), $enlace,
    $t('credito', 80), $estado, $t('nota', 500), $id]);
responder(200, $lista());

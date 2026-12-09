<?php
// Eventos del calendario fotográfico que aporta la comunidad. GET: los publicados (y una ficha para el formulario).
// POST: propone uno; entra «pendiente» y solo se ve cuando el admin lo publica. Mismos candados que las sugerencias.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
const TIPOS_EVENTO = ['fiesta', 'naturaleza', 'cielo', 'otro'];
header('Cache-Control: no-store');
$pdo = exigir_db();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $l = $pdo->query("SELECT id, nombre, tipo, mes, hasta, cuando, donde, detalle, enlace, credito FROM calendario_eventos WHERE estado = 'publicado' ORDER BY mes, nombre")->fetchAll();
  responder(200, ['ok' => true, 'ficha' => ficha_formulario('calendario'), 'eventos' => array_map(fn($r) => [
    'id' => (int)$r['id'], 'nombre' => $r['nombre'], 'tipo' => $r['tipo'], 'mes' => (int)$r['mes'], 'hasta' => $r['hasta'] ? (int)$r['hasta'] : null,
    'cuando' => $r['cuando'], 'donde' => $r['donde'], 'detalle' => (string)$r['detalle'], 'enlace' => $r['enlace'], 'credito' => $r['credito'],
  ], $l)]);
}
exigir_post();
$d = cuerpo_json(8000);
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa
if (!ficha_valida('calendario', (string)($d['ficha'] ?? ''))) responder(400, ['ok' => false, 'error' => 'ficha']);
if (!limite_ip('calendario', 5)) responder(429, ['ok' => false, 'error' => 'limite']);
if ((int)$pdo->query('SELECT COUNT(*) FROM calendario_eventos WHERE creado > NOW() - INTERVAL 1 DAY')->fetchColumn() >= 60) responder(429, ['ok' => false, 'error' => 'limite']);
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$nombre = $texto('nombre', 120);
$donde = $texto('donde', 120);
$mes = (int)($d['mes'] ?? 0);
$hasta = (int)($d['hasta'] ?? 0);
if (mb_strlen($nombre) < 4 || mb_strlen($donde) < 2 || $mes < 1 || $mes > 12) responder(400, ['ok' => false, 'error' => 'faltan']);
$hasta = $hasta >= 1 && $hasta <= 12 && $hasta !== $mes ? $hasta : null;
$enlace = $texto('enlace', 300);
if ($enlace !== '' && !preg_match('~^https?://[^\s]+$~i', $enlace)) $enlace = '';
$detalle = $texto('detalle', 1500);
$q = $pdo->prepare('SELECT COUNT(*) FROM calendario_eventos WHERE nombre = ? AND creado > NOW() - INTERVAL 30 DAY');
$q->execute([$nombre]);
$sospechoso = preg_match_all('~https?://|www\.~i', "$nombre $detalle $donde") > 1 || (int)$q->fetchColumn() > 0 || !preg_match('/[aeiouáéíóú]/iu', $nombre);
$m = miembro_actual($pdo);
$pdo->prepare('INSERT INTO calendario_eventos (nombre, tipo, mes, hasta, cuando, donde, detalle, enlace, credito, contacto, cliente_id, estado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([$nombre, in_array($d['tipo'] ?? '', TIPOS_EVENTO, true) ? $d['tipo'] : 'otro', $mes, $hasta, $texto('cuando', 120), $donde, $detalle, $enlace,
    $texto('credito', 80), $texto('contacto', 160), $m ? (int)$m['id'] : null, $sospechoso ? 'sospechoso' : 'pendiente']);
responder(200, ['ok' => true]);

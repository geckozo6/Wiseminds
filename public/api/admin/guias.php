<?php
// Backoffice: temas sugeridos para la sección de guías.
declare(strict_types=1);
require dirname(__DIR__) . '/inc/base.php';
$pdo = exigir_db();
exigir_admin($pdo);
header('Cache-Control: private, no-store');
const ESTADOS_GUIA = ['nueva', 'revisando', 'aceptada', 'publicada', 'descartada', 'sospechosa'];
$lista = fn() => ['ok' => true, 'estados' => ESTADOS_GUIA, 'sugerencias' => array_map(fn($r) => [
  'id' => (int)$r['id'], 'tema' => $r['tema'], 'tipo' => (string)($r['tipo'] ?? ''), 'donde' => (string)($r['donde'] ?? ''), 'credito' => (string)($r['credito'] ?? ''), 'detalle' => (string)$r['detalle'], 'escribe' => (bool)$r['escribe'], 'contacto' => $r['contacto'],
  'correo' => (string)($r['correo'] ?? ''), 'nombre' => (string)($r['cuenta'] ?? ''), 'estado' => $r['estado'], 'nota' => $r['nota'], 'creado' => $r['creado'],
], $pdo->query('SELECT g.*, c.correo, c.nombre AS cuenta FROM guia_sugerencias g LEFT JOIN clientes c ON c.id = g.cliente_id ORDER BY FIELD(g.estado, "nueva", "revisando", "aceptada", "publicada", "descartada", "sospechosa"), g.id DESC LIMIT 300')->fetchAll())];
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());
exigir_post();
$d = cuerpo_json(4000);
$estado = (string)($d['estado'] ?? '');
if (!in_array($estado, ESTADOS_GUIA, true)) responder(400, ['ok' => false, 'error' => 'estado']);
$pdo->prepare('UPDATE guia_sugerencias SET estado = ?, nota = ? WHERE id = ?')
  ->execute([$estado, mb_substr(trim(strip_tags((string)($d['nota'] ?? ''))), 0, 500), (int)($d['id'] ?? 0)]);
responder(200, $lista());

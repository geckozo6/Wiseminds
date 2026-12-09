<?php
// Sugerencias de temas para la sección de guías. Cualquiera puede sugerir; si hay sesión se liga a su cuenta.
// Candados contra basura, sin servicios de terceros: campo trampa, ficha firmada con tiempo mínimo de llenado,
// límite por IP y por día, y lo sospechoso (enlaces, repetidos) entra como «sospechosa» y no a la bandeja principal.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
const TIPOS_GUIA = ['lugar', 'permisos', 'tecnica', 'temporada', 'equipo', 'otro'];
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['ok' => true, 'ficha' => ficha_formulario('guias')]);
exigir_post();
$d = cuerpo_json(8000);
if (!empty($d['sitio_web'])) responder(200, ['ok' => true]); // campo trampa para robots
if (!ficha_valida('guias', (string)($d['ficha'] ?? ''))) responder(400, ['ok' => false, 'error' => 'ficha']);
$pdo = exigir_db();
if (!limite_ip('guias', 5)) responder(429, ['ok' => false, 'error' => 'limite']);
if ((int)$pdo->query('SELECT COUNT(*) FROM guia_sugerencias WHERE creado > NOW() - INTERVAL 1 DAY')->fetchColumn() >= 60) responder(429, ['ok' => false, 'error' => 'limite']);
$texto = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$tema = $texto('tema', 160);
if (mb_strlen($tema) < 4) responder(400, ['ok' => false, 'error' => 'tema']);
$tipo = in_array($d['tipo'] ?? '', TIPOS_GUIA, true) ? $d['tipo'] : 'otro';
$detalle = $texto('detalle', 3000);
$todo = "$tema $detalle";
$enlaces = preg_match_all('~https?://|www\.~i', $todo);
$q = $pdo->prepare('SELECT COUNT(*) FROM guia_sugerencias WHERE tema = ? AND creado > NOW() - INTERVAL 30 DAY');
$q->execute([$tema]);
$sospechosa = $enlaces > 1 || (int)$q->fetchColumn() > 0 || !preg_match('/[aeiouáéíóú]/iu', $tema);
$m = miembro_actual($pdo);
$pdo->prepare('INSERT INTO guia_sugerencias (tema, tipo, donde, detalle, escribe, contacto, credito, cliente_id, estado) VALUES (?,?,?,?,?,?,?,?,?)')
  ->execute([$tema, $tipo, $texto('donde', 120), $detalle, !empty($d['escribe']) ? 1 : 0, $texto('contacto', 160), $texto('credito', 80), $m ? (int)$m['id'] : null, $sospechosa ? 'sospechosa' : 'nueva']);
responder(200, ['ok' => true]);

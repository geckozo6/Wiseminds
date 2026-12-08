<?php
// Cuenta una visita que mandamos a la liga de un fotógrafo. Se llama con sendBeacon (POST l=<id>) al hacer clic;
// por GET redirige, para cuando el navegador no manda la señal. Solo ligas verificadas: nunca redirige a una dirección arbitraria.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$lid = (int)($_POST['l'] ?? $_GET['l'] ?? 0);
$q = $pdo->prepare('SELECT id, url FROM perfil_ligas WHERE id = ? AND verificada IS NOT NULL');
$q->execute([$lid]);
$l = $q->fetch();
if (!$l) { http_response_code(404); exit; }
if (limite_ip('salida', 120)) $pdo->prepare('UPDATE perfil_ligas SET clics = clics + 1 WHERE id = ?')->execute([$l['id']]);
if ($_SERVER['REQUEST_METHOD'] === 'GET') { header('Location: ' . $l['url'], true, 302); exit; }
http_response_code(204);

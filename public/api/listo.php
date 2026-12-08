<?php
// El fotógrafo avisa que su página está lista para publicarse. Nos llega un correo y queda en su historial;
// la publicación la hacemos nosotros desde el backoffice (estado "publicado").
declare(strict_types=1);
require __DIR__ . '/inc/base.php';

exigir_post();
$pdo = exigir_db();
$c = exigir_cliente($pdo);
$p = perfil($c);
$n = $pdo->prepare('SELECT COUNT(*) FROM fotos WHERE cliente_id = ?');
$n->execute([$c['id']]);
$falta = [];
if (!$p['nombre'] || !$p['slug']) $falta[] = 'nombre y dirección';
if ((int)$n->fetchColumn() < 6) $falta[] = 'al menos 6 fotos';
if (mb_strlen($p['descripcion']) < 80) $falta[] = 'descripción';
if ($falta) responder(400, ['ok' => false, 'error' => 'incompleto', 'falta' => $falta]);

$datos = json_decode((string)($c['datos'] ?? ''), true) ?: [];
$primera = empty($datos['listo']);
$datos['listo'] = date('c');
$pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($datos, JSON_UNESCAPED_UNICODE), $c['id']]);
evento($pdo, (int)$c['id'], 'pide_publicar');
if ($primera) {
  enviar_correo('contacto@wiseminds.mx', "Página lista para publicar: {$p['nombre']}",
    "{$p['nombre']} ({$c['correo']}) dice que su página está lista.\n\nRevísala: " . url_base() . "/fotografos/perfil/?u={$p['slug']}\n\nPara publicarla, cámbiale el estado a «publicado» en " . url_base() . "/admin/", $c['correo']);
}
$c['datos'] = json_encode($datos);
responder(200, ['ok' => true, 'perfil' => perfil($c)]);

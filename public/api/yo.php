<?php
// Datos de quien tiene sesión abierta. "panel" = fotógrafo con su página habilitada; si no, solo ve la comunidad.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$c = exigir_miembro($pdo);
$panel = tiene_panel($c);
responder(200, ['ok' => true, 'correo' => $c['correo'], 'estado' => $c['estado'], 'sector' => $c['sector'], 'panel' => $panel,
  'publico' => in_array($c['estado'], ESTADOS_PUBLICOS, true), 'perfil' => perfil($c),
  'fotos' => $panel ? fotos_de($pdo, (int)$c['id']) : [], 'albumes' => $panel ? albumes_de($pdo, (int)$c['id']) : []]);

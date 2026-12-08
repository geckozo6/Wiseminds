<?php
// Datos de quien tiene sesión abierta. Una persona por correo: su membresía (comunidad) y lo que tenga activo encima
// (su página de fotógrafo, su espacio en renta). "panel" = su página está habilitada para editarse.
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$m = exigir_miembro($pdo);
$regs = registros_de($pdo, (string)$m['correo']);
$f = cliente_actual($pdo);
$base = $f ?? $regs['fotografos'] ?? $m;
$servicios = [];
foreach (['fotografos', 'locaciones'] as $s) {
  if (!isset($regs[$s])) continue;
  $r = $regs[$s];
  $d = json_decode((string)$r['datos'], true) ?: [];
  $servicios[$s] = ['estado' => $r['estado'], 'nombre' => $s === 'locaciones' ? (string)($d['nombre'] ?? '') : '',
    'slug' => $s === 'fotografos' ? (string)$r['slug'] : ''];
}
responder(200, ['ok' => true, 'correo' => $m['correo'], 'estado' => $base['estado'], 'sector' => $base['sector'], 'panel' => (bool)$f,
  'publico' => in_array($base['estado'], ESTADOS_PUBLICOS, true), 'perfil' => perfil($base), 'servicios' => (object)$servicios,
  'fotos' => $f ? fotos_de($pdo, (int)$f['id']) : [], 'albumes' => $f ? albumes_de($pdo, (int)$f['id']) : []]);

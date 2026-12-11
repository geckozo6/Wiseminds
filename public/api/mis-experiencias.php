<?php
// Panel del miembro: sus experiencias (talleres, salidas, workshops, cursos), sus inscritos y lo que lleva vendido.
//   GET → experiencias propias con fechas (todas), inscritos y totales; la comisión vigente.
//   POST (JSON) accion=guardar (codigo?, tipo, titulo, descripcion, incluye, nivel, modalidad, lugar, ciudad, entidad, spot, duracion, precio, cupo, fechas[{f,h}])
//               | enviar (codigo: pasa a revisión) | pausar (codigo) | borrar (codigo)
//   POST (FormData) accion=foto, codigo, foto, encuadre? · (JSON) accion=encuadre, codigo, encuadre (solo cómo se recorta: no pasa a revisión)
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
$pdo = exigir_db();
$yo = exigir_miembro($pdo);
header('Cache-Control: private, no-store');
$mia = function (string $codigo) use ($pdo, $yo): ?array {
  $q = $pdo->prepare("SELECT * FROM experiencias WHERE codigo = ? AND cliente_id = ? AND estado <> 'borrada'");
  $q->execute([preg_replace('/[^a-z0-9]/', '', $codigo), (int)$yo['id']]);
  return $q->fetch() ?: null;
};
$lista = function () use ($pdo, $yo) {
  $q = $pdo->prepare("SELECT * FROM experiencias WHERE cliente_id = ? AND estado <> 'borrada' ORDER BY creado DESC");
  $q->execute([(int)$yo['id']]);
  $out = [];
  foreach ($q->fetchAll() as $e) {
    $i = $pdo->prepare("SELECT id, fecha, hora, nombre, correo, whatsapp, lugares, total, comision, neto, pago, pago_ref, estado, creado FROM inscripciones WHERE experiencia_id = ? ORDER BY fecha, hora, creado");
    $i->execute([(int)$e['id']]);
    $ins = $i->fetchAll();
    $vivas = array_filter($ins, fn($x) => $x['estado'] !== 'cancelada');
    $out[] = experiencia_publica($pdo, $e, true) + [
      'inscritos' => array_map(fn($x) => ['fecha' => $x['fecha'], 'hora' => $x['hora'], 'nombre' => $x['nombre'], 'correo' => $x['correo'], 'whatsapp' => $x['whatsapp'],
        'lugares' => (int)$x['lugares'], 'total' => (int)$x['total'], 'neto' => (int)$x['neto'], 'pago' => $x['pago'], 'estado' => $x['estado'], 'creado' => substr((string)$x['creado'], 0, 16)], $ins),
      'vendido' => array_sum(array_map(fn($x) => (int)$x['total'], $vivas)), 'neto' => array_sum(array_map(fn($x) => (int)$x['neto'], $vivas)),
      'lugaresVendidos' => array_sum(array_map(fn($x) => (int)$x['lugares'], $vivas)),
    ];
  }
  return ['ok' => true, 'experiencias' => $out, 'comision' => comision_exp($pdo), 'tipos' => TIPOS_EXP, 'niveles' => NIVELES_EXP];
};
if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, $lista());

exigir_post();
$d = $_POST ?: cuerpo_json(40000);
$accion = (string)($d['accion'] ?? '');
$txt = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);

if ($accion === 'guardar') {
  $titulo = $txt('titulo', 120);
  if (mb_strlen($titulo) < 4) responder(400, ['ok' => false, 'error' => 'titulo']);
  $tipo = array_key_exists($d['tipo'] ?? '', TIPOS_EXP) ? $d['tipo'] : 'taller';
  $nivel = array_key_exists($d['nivel'] ?? '', NIVELES_EXP) ? $d['nivel'] : 'todos';
  $modalidad = ($d['modalidad'] ?? '') === 'en_linea' ? 'en_linea' : 'presencial';
  $precio = max(0, min(200000, (int)($d['precio'] ?? 0)));
  $cupo = max(1, min(500, (int)($d['cupo'] ?? 10)));
  $fechas = [];
  foreach (array_slice(is_array($d['fechas'] ?? null) ? $d['fechas'] : [], 0, 30) as $f) {
    $fe = (string)($f['f'] ?? ''); $h = (string)($f['h'] ?? '');
    $dt = DateTime::createFromFormat('!Y-m-d', $fe);
    if (!$dt || $dt->format('Y-m-d') !== $fe || $fe > date('Y-m-d', strtotime('+2 year'))) continue;
    if ($h !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $h)) $h = '';
    $fechas[$fe . $h] = ['f' => $fe, 'h' => $h];
  }
  ksort($fechas);
  $spot = preg_replace('/[^a-z0-9-]/', '', $txt('spot', 120));
  $vals = [$tipo, $titulo, $txt('descripcion', 4000), $txt('incluye', 600), $nivel, $modalidad, $modalidad === 'en_linea' ? '' : $txt('lugar', 160),
    $txt('ciudad', 80), $txt('entidad', 40), $spot, $txt('duracion', 30), $precio, $cupo, json_encode(array_values($fechas), JSON_UNESCAPED_UNICODE)];
  $e = $mia((string)($d['codigo'] ?? ''));
  if ($e) {
    // Lo ya vendido no se rompe: no se quita una fecha con inscritos ni se baja el cupo por debajo de lo vendido.
    $v = $pdo->prepare("SELECT fecha, hora, SUM(lugares) AS l FROM inscripciones WHERE experiencia_id = ? AND estado <> 'cancelada' AND fecha >= CURDATE() GROUP BY fecha, hora");
    $v->execute([(int)$e['id']]);
    foreach ($v->fetchAll() as $x) {
      if (!isset($fechas[$x['fecha'] . $x['hora']])) responder(400, ['ok' => false, 'error' => 'fecha_vendida', 'fecha' => $x['fecha']]);
      if ((int)$x['l'] > $cupo) responder(400, ['ok' => false, 'error' => 'cupo_vendido', 'minimo' => (int)$x['l']]);
    }
    // Si ya estaba publicada y cambia lo que el equipo aprobó (texto, lugar o precio), vuelve a revisión: así no se cuela
    // otra cosa después de aprobada. Cambiar fechas o cupo no la saca. Si la habían rechazado, vuelve a borrador.
    $antes = [$e['tipo'], $e['titulo'], (string)$e['descripcion'], $e['incluye'], $e['modalidad'], $e['lugar'], (int)$e['precio']];
    $ahora = [$vals[0], $vals[1], $vals[2], $vals[3], $vals[5], $vals[6], $vals[11]];
    $estado = $e['estado'] === 'rechazada' ? 'borrador' : (in_array($e['estado'], ['publicada', 'pausada'], true) && $antes !== $ahora ? 'revision' : $e['estado']);
    if ($estado === 'revision' && $e['estado'] !== 'revision') enviar_correo('contacto@wiseminds.mx', "Experiencia editada por revisar: $titulo", "Un miembro cambió el texto, lugar o precio de «{$titulo}», que estaba publicada. Volvió a revisión.\n\nRevísala en el backoffice (Talleres): " . url_base() . '/admin/?tab=experiencias');
    $pdo->prepare('UPDATE experiencias SET tipo=?, titulo=?, descripcion=?, incluye=?, nivel=?, modalidad=?, lugar=?, ciudad=?, entidad=?, spot_slug=?, duracion=?, precio=?, cupo=?, fechas=?, estado=? WHERE id=?')
      ->execute([...$vals, $estado, (int)$e['id']]);
    $codigo = $e['codigo'];
  } else {
    $n = $pdo->prepare("SELECT COUNT(*) FROM experiencias WHERE cliente_id = ? AND creado > NOW() - INTERVAL 1 DAY");
    $n->execute([(int)$yo['id']]);
    if ((int)$n->fetchColumn() >= 10) responder(429, ['ok' => false, 'error' => 'limite']);
    do { $codigo = substr(bin2hex(random_bytes(6)), 0, 8); $x = $pdo->prepare('SELECT 1 FROM experiencias WHERE codigo = ?'); $x->execute([$codigo]); } while ($x->fetchColumn());
    $pdo->prepare('INSERT INTO experiencias (codigo, cliente_id, tipo, titulo, descripcion, incluye, nivel, modalidad, lugar, ciudad, entidad, spot_slug, duracion, precio, cupo, fechas) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$codigo, (int)$yo['id'], ...$vals]);
  }
  responder(200, $lista() + ['codigo' => $codigo]);
}
$e = $mia((string)($d['codigo'] ?? ''));
if (!$e) responder(404, ['ok' => false, 'error' => 'no']);
if ($accion === 'foto') {
  $r = guardar_imagen($_FILES['foto'] ?? [], 'experiencias', 2000);
  if (!is_array($r)) responder(400, ['ok' => false, 'error' => $r]);
  if ($r[1] < 800) { @unlink(dir_datos() . '/experiencias/' . $r[0]); responder(400, ['ok' => false, 'error' => 'chica']); }
  if ($e['foto']) @unlink(dir_datos() . '/experiencias/' . $e['foto']);
  // Una foto nueva en algo ya publicado también la revisa el equipo.
  $pdo->prepare("UPDATE experiencias SET foto = ?, encuadre = ?, estado = IF(estado IN ('publicada', 'pausada'), 'revision', estado) WHERE id = ?")
    ->execute([$r[0], leer_encuadre((string)($d['encuadre'] ?? '')), (int)$e['id']]);
} elseif ($accion === 'encuadre') {
  if (!$e['foto']) responder(400, ['ok' => false, 'error' => 'foto']);
  $pdo->prepare('UPDATE experiencias SET encuadre = ? WHERE id = ?')->execute([leer_encuadre((string)($d['encuadre'] ?? '')), (int)$e['id']]);
} elseif ($accion === 'enviar') {
  $faltan = [];
  if (!$e['foto']) $faltan[] = 'foto';
  if (mb_strlen((string)$e['descripcion']) < 40) $faltan[] = 'descripcion';
  if (!(json_decode((string)$e['fechas'], true) ?: [])) $faltan[] = 'fechas';
  if ($e['modalidad'] === 'presencial' && $e['lugar'] === '') $faltan[] = 'lugar';
  if ($faltan) responder(400, ['ok' => false, 'error' => 'faltan', 'faltan' => $faltan]);
  $pdo->prepare("UPDATE experiencias SET estado = 'revision', motivo = '' WHERE id = ?")->execute([(int)$e['id']]);
  enviar_correo('contacto@wiseminds.mx', "Experiencia por revisar: {$e['titulo']}", "Un miembro mandó a revisión «{$e['titulo']}».\n\nRevísala en el backoffice (Experiencias): " . url_base() . '/admin/');
} elseif ($accion === 'pausar') {
  // Si la pausó quien organiza, al reanudar vuelve publicada; si la pausó el equipo (deja motivo), vuelve a revisión.
  $pdo->prepare("UPDATE experiencias SET estado = IF(estado = 'pausada', IF(motivo = '', 'publicada', 'revision'), 'pausada') WHERE id = ? AND estado IN ('publicada', 'pausada')")->execute([(int)$e['id']]);
} elseif ($accion === 'borrar') {
  $n = $pdo->prepare("SELECT COUNT(*) FROM inscripciones WHERE experiencia_id = ? AND estado <> 'cancelada' AND fecha >= CURDATE()");
  $n->execute([(int)$e['id']]);
  if ((int)$n->fetchColumn()) responder(400, ['ok' => false, 'error' => 'inscritos']);
  $pdo->prepare("UPDATE experiencias SET estado = 'borrada' WHERE id = ?")->execute([(int)$e['id']]);
} else {
  responder(400, ['ok' => false, 'error' => 'accion']);
}
responder(200, $lista());

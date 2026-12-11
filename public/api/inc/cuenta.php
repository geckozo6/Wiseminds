<?php
// Tus datos y tu cuenta: lo que se descarga (todo lo que la persona subió y escribió) y lo que pasa al cerrar la cuenta.
// Una persona en Hora Dorada son todos sus registros con el mismo correo en los sectores de Hora Dorada (comunidad,
// fotógrafo, espacio). Se usa desde mis-datos.php (la persona) y desde las tareas programadas (cierres vencidos).
declare(strict_types=1);

const DIAS_GRACIA_CIERRE = 30;
const DIAS_LIGA_DESCARGA = 7;
const CREDITO_DEJADA = 'Fotógrafo de la comunidad';

function ids_persona(PDO $pdo, string $correo): array {
  return array_map('intval', array_column(array_values(registros_de($pdo, $correo)), 'id'));
}

function en_ids(array $ids): string { return implode(',', array_map('intval', $ids ?: [0])); }

// Todo lo de la persona, como datos (para el JSON) y como archivos (para el ZIP): [datos, [[ruta en disco, nombre en el zip]]].
function datos_persona(PDO $pdo, string $correo): array {
  $ids = ids_persona($pdo, $correo);
  $in = en_ids($ids);
  $q = fn(string $sql) => $pdo->query($sql)->fetchAll();
  $D = dir_datos();
  $archivos = [];
  $registros = [];
  foreach ($q("SELECT id, sector, estado, nombre, correo, whatsapp, ciudad, slug, datos, creado FROM clientes WHERE id IN ($in)") as $c) {
    $d = json_decode((string)$c['datos'], true) ?: [];
    if (!empty($d['avatar']) && preg_match('/^[a-f0-9]{24}$/', (string)$d['avatar'])) $archivos[] = ["$D/avatares/{$d['avatar']}", "perfil/avatar.jpg"];
    $c['datos'] = $d;
    $registros[] = $c;
  }
  $spotFotos = $q("SELECT f.id, f.archivo, f.estado, f.creado, s.nombre AS spot, s.slug FROM spot_fotos f LEFT JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id IN ($in)");
  foreach ($spotFotos as $f) if (preg_match('/^[a-f0-9]{24}$/', $f['archivo'])) $archivos[] = ["$D/spots/{$f['archivo']}", 'spots/' . ($f['slug'] ?: 'spot') . "-{$f['id']}.jpg"];
  $portafolio = $q("SELECT f.id, f.cliente_id, f.archivo, f.creado, a.nombre AS album FROM fotos f LEFT JOIN albumes a ON a.id = f.album_id WHERE f.cliente_id IN ($in)");
  foreach ($portafolio as $f) $archivos[] = ["$D/fotos/{$f['cliente_id']}/{$f['archivo']}", 'portafolio/' . ($f['album'] ? preg_replace('/[^\p{L}\p{N} _-]/u', '', $f['album']) . '/' : '') . "{$f['id']}.jpg"];
  $venta = $q("SELECT id, archivo, titulo, estado, creado FROM venta_fotos WHERE cliente_id IN ($in)");
  foreach ($venta as $f) $archivos[] = ["$D/originales/{$f['archivo']}.jpg", "a-la-venta/{$f['id']}.jpg"];
  $exps = $q("SELECT * FROM experiencias WHERE cliente_id IN ($in) AND estado <> 'borrada'");
  foreach ($exps as $e) if ($e['foto']) $archivos[] = ["$D/experiencias/{$e['foto']}", "talleres/{$e['codigo']}.jpg"];
  $expIds = en_ids(array_column($exps, 'id'));
  $datos = [
    'generado' => date('c'),
    'nota' => 'Esto es todo lo que subiste y escribiste en Hora Dorada. Las fotos van en las carpetas de este ZIP.',
    'registros' => $registros,
    'ligas' => $q("SELECT tipo, url, verificada, clics, creado FROM perfil_ligas WHERE cliente_id IN ($in)"),
    'spots_que_agregaste' => $q("SELECT nombre, slug, estado, ciudad, entidad, categoria, descripcion, creado FROM spots WHERE cliente_id IN ($in)"),
    'fotos_en_spots' => $spotFotos,
    'datos_que_aportaste' => $q("SELECT s.nombre AS spot, d.campo, d.valor, d.creado FROM spot_datos d LEFT JOIN spots s ON s.id = d.spot_id WHERE d.cliente_id IN ($in)"),
    'marcas' => $q("SELECT s.nombre AS spot, m.* FROM spot_marcas m LEFT JOIN spots s ON s.id = m.spot_id WHERE m.cliente_id IN ($in)"),
    'rutas' => $q("SELECT codigo, titulo, descripcion, paradas, estado, creado FROM rutas_usuario WHERE cliente_id IN ($in)"),
    'portafolio' => $portafolio,
    'fotos_a_la_venta' => $venta,
    'talleres' => $exps,
    'inscritos_a_tus_talleres' => $q("SELECT experiencia_id, fecha, hora, nombre, correo, whatsapp, lugares, total, neto, estado, creado FROM inscripciones WHERE experiencia_id IN ($expIds)"),
    'tus_inscripciones' => $q("SELECT e.titulo, i.fecha, i.hora, i.lugares, i.total, i.estado, i.creado FROM inscripciones i JOIN experiencias e ON e.id = i.experiencia_id WHERE i.correo = " . $pdo->quote($correo)),
    'reservas' => $q("SELECT tipo, locacion, estado, nombre, correo, fecha, hora, horas, total, creado FROM reservas WHERE cliente_id IN ($in)"),
  ];
  return [$datos, array_values(array_filter($archivos, fn($a) => is_file($a[0])))];
}

// Lo que impide cerrar ahora (hay que resolverlo antes): talleres con inscritos por venir y ser parte del equipo.
function bloqueos_cierre(PDO $pdo, string $correo): array {
  $in = en_ids(ids_persona($pdo, $correo));
  $b = [];
  $n = (int)$pdo->query("SELECT COUNT(*) FROM inscripciones i JOIN experiencias e ON e.id = i.experiencia_id WHERE e.cliente_id IN ($in) AND i.estado <> 'cancelada' AND i.fecha >= CURDATE()")->fetchColumn();
  if ($n) $b[] = ['clave' => 'talleres', 'texto' => "Tienes $n inscripción" . ($n > 1 ? 'es' : '') . " a talleres por venir. Termínalos o cancélalos antes de cerrar."];
  $e = $pdo->prepare('SELECT COUNT(*) FROM equipo WHERE correo = ?');
  $e->execute([$correo]);
  if ((int)$e->fetchColumn()) $b[] = ['clave' => 'equipo', 'texto' => 'Eres parte del equipo de Hora Dorada: pide que te den de baja del equipo primero.'];
  return $b;
}

// Confirmado el cierre: la cuenta se oculta y nadie entra con ella (se recuerda cómo estaba para poder deshacerlo).
function ocultar_cuenta(PDO $pdo, string $correo): array {
  $previo = [];
  foreach (registros_de($pdo, $correo) as $c) $previo[(int)$c['id']] = $c['estado'];
  $in = en_ids(array_keys($previo));
  $pdo->exec("UPDATE clientes SET estado = 'cancelado' WHERE id IN ($in)");
  $pdo->exec("DELETE FROM sesiones WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE experiencias SET estado = 'pausada', motivo = 'Cuenta en cierre' WHERE cliente_id IN ($in) AND estado = 'publicada'");
  return $previo;
}

function restaurar_cuenta(PDO $pdo, array $previo): void {
  $u = $pdo->prepare('UPDATE clientes SET estado = ? WHERE id = ?');
  foreach ($previo as $id => $estado) $u->execute([(string)$estado, (int)$id]);
  $pdo->exec("UPDATE experiencias SET estado = 'pausada', motivo = '' WHERE cliente_id IN (" . en_ids(array_keys($previo)) . ") AND motivo = 'Cuenta en cierre'");
}

// El cierre de verdad, a los 30 días. Fotos en spots: «dejar» = se quedan sin nombre; «borrar» = se borran.
// Siempre se borran: portafolio, fotos a la venta (y sus originales), avatar, ligas, marcas, rutas propias que no son
// oficiales, sesiones y avisos. Lo que aportó a la comunidad (spots, datos) se queda sin su nombre.
// Las inscripciones (registro de pagos) se quedan; el registro de la persona se vacía de datos personales.
function ejecutar_cierre(PDO $pdo, array $cierre): void {
  $D = dir_datos();
  $previo = json_decode((string)$cierre['previo'], true) ?: [];
  $ids = array_map('intval', array_keys($previo)) ?: ids_persona($pdo, (string)$cierre['correo']);
  $in = en_ids($ids);
  $borrarSpot = function (string $a) use ($D) { if (preg_match('/^[a-f0-9]{24}$/', $a)) foreach (glob("$D/spots/$a*") ?: [] as $f) @unlink($f); };

  if ($cierre['fotos'] === 'dejar') {
    $pdo->exec("UPDATE spot_fotos SET cliente_id = NULL, credito = " . $pdo->quote(CREDITO_DEJADA) . " WHERE cliente_id IN ($in) AND estado = 'publicada'");
  }
  foreach ($pdo->query("SELECT archivo FROM spot_fotos WHERE cliente_id IN ($in)")->fetchAll(PDO::FETCH_COLUMN) as $a) $borrarSpot((string)$a);
  $pdo->exec("DELETE FROM spot_fotos WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE ruta_fotos SET cliente_id = NULL WHERE cliente_id IN ($in)");

  foreach ($pdo->query("SELECT cliente_id, archivo FROM fotos WHERE cliente_id IN ($in)")->fetchAll() as $f) foreach (glob("$D/fotos/{$f['cliente_id']}/{$f['archivo']}*") ?: [] as $x) @unlink($x);
  foreach ($ids as $id) @rmdir("$D/fotos/$id");
  $pdo->exec("DELETE FROM fotos WHERE cliente_id IN ($in)");
  $pdo->exec("DELETE FROM albumes WHERE cliente_id IN ($in)");
  foreach ($pdo->query("SELECT archivo, vista FROM venta_fotos WHERE cliente_id IN ($in)")->fetchAll() as $f) { @unlink("$D/originales/{$f['archivo']}.jpg"); if ($f['vista']) @unlink("$D/venta/{$f['vista']}"); }
  $pdo->exec("DELETE FROM venta_fotos WHERE cliente_id IN ($in)");
  foreach ($pdo->query("SELECT foto FROM experiencias WHERE cliente_id IN ($in) AND foto <> ''")->fetchAll(PDO::FETCH_COLUMN) as $f) @unlink("$D/experiencias/$f");
  $pdo->exec("UPDATE experiencias SET estado = 'borrada', foto = '' WHERE cliente_id IN ($in)");

  $pdo->exec("UPDATE spots SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE calendario_eventos SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE guia_sugerencias SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE eventos SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE reservas SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE solicitudes SET cliente_id = NULL WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE spot_datos SET cliente_id = 0 WHERE cliente_id IN ($in)");
  $pdo->exec("UPDATE spot_primero SET cliente_id = 0 WHERE cliente_id IN ($in)");
  foreach (['spot_marcas', 'spot_propuestas', 'spot_correcciones', 'perfil_ligas', 'avisos', 'sesiones', 'accesos', 'visitas_ref'] as $t) $pdo->exec("DELETE FROM $t WHERE cliente_id IN ($in)");
  $pdo->exec("DELETE FROM rutas_usuario WHERE cliente_id IN ($in)");

  foreach ($pdo->query("SELECT datos FROM clientes WHERE id IN ($in)")->fetchAll(PDO::FETCH_COLUMN) as $d) {
    $a = (string)((json_decode((string)$d, true) ?: [])['avatar'] ?? '');
    if (preg_match('/^[a-f0-9]{24}$/', $a)) @unlink("$D/avatares/$a");
  }
  // El registro se queda (para que cuadren pagos y estadísticas) pero sin nada que identifique a la persona; el correo queda libre.
  $u = $pdo->prepare("UPDATE clientes SET estado = 'borrado', nombre = '', correo = ?, whatsapp = '', ciudad = '', slug = '', datos = '{}', notas = '', puntos = 0 WHERE id = ?");
  foreach ($ids as $id) $u->execute(["borrado-$id@cuenta.cerrada", $id]);
  $pdo->prepare("UPDATE cuenta_cierres SET estado = 'hecho', hecho = NOW(), correo = '', previo = NULL WHERE id = ?")->execute([(int)$cierre['id']]);
  $pdo->prepare("UPDATE cuenta_cierres SET correo = '' WHERE correo = ?")->execute([(string)$cierre['correo']]);
}

// Se llama desde las tareas programadas y al abrir el back: ejecuta los cierres que ya cumplieron su plazo.
function ejecutar_cierres_vencidos(PDO $pdo): int {
  $n = 0;
  foreach ($pdo->query("SELECT * FROM cuenta_cierres WHERE estado = 'confirmado' AND ejecutar <= NOW() LIMIT 20")->fetchAll() as $c) {
    $correo = (string)$c['correo'];
    ejecutar_cierre($pdo, $c);
    if ($correo !== '') enviar_correo($correo, 'Tu cuenta de Hora Dorada se cerró', "Como pediste, cerramos tu cuenta y borramos tus datos.\n\nGracias por la luz que compartiste. Si algún día quieres volver, puedes registrarte de nuevo con este correo.");
    $n++;
  }
  // Limpieza: descargas vencidas.
  foreach (glob(dir_datos() . '/exportes/*.zip') ?: [] as $z) if (filemtime($z) < time() - DIAS_LIGA_DESCARGA * 86400) @unlink($z);
  return $n;
}

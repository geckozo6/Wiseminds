<?php
// Utilidades compartidas del backend (prueba de concepto en el hosting compartido).
// La configuración con la contraseña de la base vive FUERA de la carpeta pública:
//   /home/<cuenta>/horadorada-datos/config.php   (antes wiseminds-datos; no está en el repositorio)

declare(strict_types=1);
date_default_timezone_set('America/Mexico_City');

function raiz_publica(): string {
  return rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__, 2)), '/');
}

// Dónde está la carpeta privada (configuración, fotos, respaldos): junto a la carpeta pública del dominio o un nivel más
// arriba. Se llama horadorada-datos; mientras no exista, se usa la de antes, wiseminds-datos. Basta con renombrar la
// carpeta en cPanel para que todo pase a la nueva. Los dos dominios comparten la misma.
function raiz_datos(): string {
  static $r = null;
  if ($r !== null) return $r;
  $uno = dirname(raiz_publica());
  foreach (['horadorada-datos', 'wiseminds-datos'] as $n)
    foreach ([$uno, dirname($uno)] as $d) if (is_file("$d/$n/config.php")) return $r = "$d/$n";
  return $r = "$uno/horadorada-datos";
}

// Carpeta privada para la configuración, respaldos y límites.
function dir_datos(): string {
  static $dir = null;
  if ($dir !== null) return $dir;
  $dir = raiz_datos();
  if ((!is_dir($dir) && !@mkdir($dir, 0700, true)) || !is_writable($dir)) {
    $dir = raiz_publica() . '/_datos';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (!file_exists("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");
  }
  return $dir;
}

function config(): array {
  static $c = null;
  if ($c !== null) return $c;
  $archivo = raiz_datos() . '/config.php';
  $c = is_file($archivo) ? (array)(include $archivo) : [];
  return $c;
}

function responder(int $codigo, array $datos): void {
  http_response_code($codigo);
  header('Content-Type: application/json; charset=utf-8');
  header('X-Robots-Tag: noindex');
  header('Cache-Control: no-store');
  echo json_encode($datos, JSON_UNESCAPED_UNICODE);
  exit;
}

// Conexión a MySQL; null si no hay configuración o falla (el sitio sigue funcionando con respaldo en archivo).
function db(): ?PDO {
  static $pdo = false;
  if ($pdo !== false) return $pdo;
  $c = config()['db'] ?? null;
  if (!is_array($c) || !isset($c['host'], $c['name'], $c['user'], $c['pass'])) {
    $GLOBALS['db_error'] = 'config_db_incompleta';
    return $pdo = null;
  }
  $paso = 'conexion';
  try {
    $pdo = new PDO("mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $paso = 'zona_horaria';
    // Misma hora en MySQL y en PHP (Ciudad de México, sin horario de verano desde 2022).
    $pdo->exec("SET time_zone = '-06:00'");
    $paso = 'esquema';
    migrar($pdo);
    require_once __DIR__ . '/semilla.php';
    sembrar($pdo);
  } catch (Throwable $e) {
    error_log('wiseminds db: ' . $e->getMessage());
    // Solo una categoría, nunca el mensaje (puede traer usuario o host).
    $codigo = $e instanceof PDOException ? (int)($e->errorInfo[1] ?? $e->getCode()) : 0;
    $GLOBALS['db_error'] = match (true) {
      $codigo === 1045 => 'acceso_denegado',
      $codigo === 1044 => 'sin_permiso_en_base',
      $codigo === 1049 => 'base_inexistente',
      $codigo === 2002 || $codigo === 2005 => 'host',
      default => $paso . ($codigo ? '_' . $codigo : ''),
    };
    $pdo = null;
  }
  return $pdo;
}

// Crea las tablas si no existen. Para cambiar el esquema, sube VERSION y agrega el paso.
function migrar(PDO $pdo): void {
  $marca = dir_datos() . '/esquema.txt';
  $VERSION = '40';
  if (is_file($marca) && trim((string)file_get_contents($marca)) === $VERSION) return;
  $pdo->exec("CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    sector VARCHAR(20) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'nuevo',
    nombre VARCHAR(200) NULL,
    correo VARCHAR(200) NOT NULL,
    whatsapp VARCHAR(30) NULL,
    ciudad VARCHAR(120) NULL,
    slug VARCHAR(80) NULL,
    datos LONGTEXT NULL,
    notas TEXT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY correo_sector (correo, sector),
    UNIQUE KEY slug (slug),
    KEY estado (estado)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS solicitudes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NULL,
    sector VARCHAR(20) NOT NULL,
    datos LONGTEXT NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS eventos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NULL,
    tipo VARCHAR(40) NOT NULL,
    detalle TEXT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY cliente (cliente_id),
    KEY tipo (tipo)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // Para el panel: enlaces de acceso por correo (se guarda solo el hash del código).
  $pdo->exec("CREATE TABLE IF NOT EXISTS accesos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    hash CHAR(64) NOT NULL,
    vence DATETIME NOT NULL,
    usado DATETIME NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY hash (hash),
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS sesiones (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    hash CHAR(64) NOT NULL,
    vence DATETIME NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY hash (hash),
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS fotos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    archivo VARCHAR(80) NOT NULL,
    ancho INT UNSIGNED NOT NULL,
    alto INT UNSIGNED NOT NULL,
    portada TINYINT(1) NOT NULL DEFAULT 0,
    orden INT NOT NULL DEFAULT 0,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY archivo (archivo),
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // Backoffice: accesos y sesiones de administradores (por correo).
  $pdo->exec("CREATE TABLE IF NOT EXISTS admin_accesos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    correo VARCHAR(200) NOT NULL,
    hash CHAR(64) NOT NULL,
    tipo VARCHAR(10) NOT NULL DEFAULT 'enlace',
    vence DATETIME NOT NULL,
    usado DATETIME NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY hash (hash)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v4: álbumes del portafolio (secciones públicas, p. ej. Bodas, Paisaje).
  $pdo->exec("CREATE TABLE IF NOT EXISTS albumes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(60) NOT NULL,
    orden INT NOT NULL DEFAULT 0,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  if (!$pdo->query("SHOW COLUMNS FROM fotos LIKE 'album_id'")->fetch()) {
    $pdo->exec("ALTER TABLE fotos ADD COLUMN album_id INT UNSIGNED NULL AFTER cliente_id, ADD KEY album (album_id)");
  }
  // v5: solicitudes de reserva (sesión con un fotógrafo o renta de una locación).
  $pdo->exec("CREATE TABLE IF NOT EXISTS reservas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(10) NOT NULL,
    cliente_id INT UNSIGNED NULL,
    locacion VARCHAR(80) NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'nueva',
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(200) NOT NULL,
    whatsapp VARCHAR(30) NULL,
    fecha DATE NOT NULL,
    hora VARCHAR(5) NOT NULL,
    horas TINYINT UNSIGNED NOT NULL DEFAULT 1,
    personas TINYINT UNSIGNED NULL,
    sesion VARCHAR(60) NULL,
    mensaje TEXT NULL,
    total INT UNSIGNED NULL,
    respuesta TEXT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY cliente (cliente_id),
    KEY estado (estado),
    KEY fecha (fecha)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v6: spots de la comunidad (lugares para fotografiar) y sus fotos. Se publican cuando el admin los aprueba.
  $pdo->exec("CREATE TABLE IF NOT EXISTS spots (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(90) NOT NULL,
    cliente_id INT UNSIGNED NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'pendiente',
    nombre VARCHAR(120) NOT NULL,
    lat DECIMAL(9,6) NULL,
    lng DECIMAL(9,6) NULL,
    ciudad VARCHAR(80) NULL,
    entidad VARCHAR(40) NULL,
    categoria VARCHAR(20) NULL,
    luz VARCHAR(20) NULL,
    acceso VARCHAR(20) NULL,
    costo VARCHAR(120) NULL,
    descripcion TEXT NULL,
    google VARCHAR(500) NULL,
    motivo TEXT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY slug (slug),
    KEY estado (estado),
    KEY cliente (cliente_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_fotos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    spot_id INT UNSIGNED NOT NULL,
    cliente_id INT UNSIGNED NULL,
    archivo VARCHAR(40) NOT NULL,
    ancho INT UNSIGNED NOT NULL,
    alto INT UNSIGNED NOT NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'pendiente',
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY archivo (archivo),
    KEY spot (spot_id),
    KEY estado (estado)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v7: crédito libre en fotos de spots que sube el admin (p. ej. el nombre del fotógrafo que la mandó por otro lado).
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'credito'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN credito VARCHAR(120) NULL AFTER cliente_id");
  }
  // v8: quien propuso un spot puede pedir que se borre; el admin decide.
  if (!$pdo->query("SHOW COLUMNS FROM spots LIKE 'borrar_pedido'")->fetch()) {
    $pdo->exec("ALTER TABLE spots ADD COLUMN borrar_pedido DATETIME NULL, ADD COLUMN borrar_motivo TEXT NULL");
  }
  // v9: spots anónimos (el sitio no muestra a quien lo compartió; el admin sí) y orden propio de cada quien en sus fotos.
  if (!$pdo->query("SHOW COLUMNS FROM spots LIKE 'anonimo'")->fetch()) {
    $pdo->exec("ALTER TABLE spots ADD COLUMN anonimo TINYINT(1) NOT NULL DEFAULT 0");
  }
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'orden'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN orden INT NOT NULL DEFAULT 0");
  }
  // v10: comunidad. Marcas por persona (quiero ir / ya fui), datos prácticos que aporta la comunidad y spot destacado.
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_marcas (
    cliente_id INT NOT NULL, spot_id INT NOT NULL, tipo VARCHAR(10) NOT NULL, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cliente_id, spot_id, tipo), KEY spot (spot_id, tipo)
  ) DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_datos (
    spot_id INT NOT NULL, cliente_id INT NOT NULL, campo VARCHAR(20) NOT NULL, valor VARCHAR(120) NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (spot_id, cliente_id, campo), KEY campo (spot_id, campo)
  ) DEFAULT CHARSET=utf8mb4");
  if (!$pdo->query("SHOW COLUMNS FROM spots LIKE 'destacado'")->fetch()) {
    $pdo->exec("ALTER TABLE spots ADD COLUMN destacado TINYINT(1) NOT NULL DEFAULT 0");
  }
  // v11: puente hacia los fotógrafos. Sus ligas (Instagram, web…) se muestran solo cuando se verifica que son suyas;
  // los clics que les mandamos se cuentan. Cada miembro tiene dirección propia (slug) para su perfil de comunidad.
  $pdo->exec("CREATE TABLE IF NOT EXISTS perfil_ligas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, cliente_id INT NOT NULL, tipo VARCHAR(12) NOT NULL, url VARCHAR(300) NOT NULL,
    codigo VARCHAR(12) NOT NULL, revisar TINYINT(1) NOT NULL DEFAULT 0, verificada DATETIME NULL, clics INT NOT NULL DEFAULT 0,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY cliente (cliente_id), KEY revisar (revisar)
  ) DEFAULT CHARSET=utf8mb4");
  foreach ($pdo->query("SELECT id, nombre, correo FROM clientes WHERE (slug IS NULL OR slug = '') AND sector = 'comunidad'")->fetchAll() as $m) {
    $pdo->prepare('UPDATE clientes SET slug = ? WHERE id = ?')->execute([slug_miembro_libre($pdo, (string)($m['nombre'] ?: strtok((string)$m['correo'], '@'))), $m['id']]);
  }
  // v13: visitas por spot y por día (para «el más visitado») y el spot de la semana, que se elige solo cada semana.
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_vistas (spot_id INT NOT NULL, dia DATE NOT NULL, n INT NOT NULL DEFAULT 0, PRIMARY KEY (spot_id, dia)) DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_semana (semana CHAR(8) NOT NULL PRIMARY KEY, spot_id INT NOT NULL, criterio VARCHAR(12) NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) DEFAULT CHARSET=utf8mb4");
  // v15: fotos del hero de la portada, administrables. Las primeras vienen del sitio (img estática); las que sube el admin, de dir_datos()/hero.
  $pdo->exec("CREATE TABLE IF NOT EXISTS hero_fotos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, archivo VARCHAR(80) NOT NULL, lugar VARCHAR(120) NOT NULL DEFAULT '',
    hora VARCHAR(40) NOT NULL DEFAULT '', alt VARCHAR(200) NOT NULL DEFAULT '', enfoque VARCHAR(20) NOT NULL DEFAULT '50,40', activa TINYINT(1) NOT NULL DEFAULT 1,
    orden INT NOT NULL DEFAULT 0, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) DEFAULT CHARSET=utf8mb4");
  if (!(int)$pdo->query('SELECT COUNT(*) FROM hero_fotos')->fetchColumn()) {
    $q = $pdo->prepare('INSERT INTO hero_fotos (archivo, lugar, hora, alt, enfoque, orden) VALUES (?,?,?,?,?,?)');
    foreach ([
      ['/img/fotografos/hero-bernal.webp', 'Peña de Bernal, Querétaro', '7:12 p. m.', 'Atardecer sobre la Peña de Bernal y los techos del pueblo', '50,40'],
      ['/img/fotografos/hero-reforma.webp', 'Ángel de la Independencia, Ciudad de México', '', 'El Ángel de la Independencia entre jacarandas y rascacielos de Reforma', '50,45'],
      ['/img/fotografos/hero-calixtlahuaca.webp', 'Calixtlahuaca, Estado de México', '', 'Templo circular de piedra sobre una loma con pasto verde y cielo azul', '50,55'],
      ['/img/fotografos/hero-reloj-floral.webp', 'Reloj floral, Zacatlán, Puebla', '', 'Reloj de flores rojas y verdes bajo un techo de luces de noche', '50,60'],
    ] as $i => $h) $q->execute([...$h, $i]);
  }
  // v14: encuadre de la miniatura («x,y,z»: centro en fracciones de la foto y zoom). La foto original no se recorta.
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'encuadre'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN encuadre VARCHAR(40) NULL");
  }
  // v12: una persona por correo. Lo de comunidad (spots, fotos, ligas, marcas, datos) vive en su primer registro de Hora Dorada.
  foreach ($pdo->query("SELECT correo FROM clientes WHERE sector IN ('" . implode("','", SECTORES_HD) . "') GROUP BY correo HAVING COUNT(*) > 1")->fetchAll(PDO::FETCH_COLUMN) as $correo) {
    unificar_persona($pdo, (string)$correo);
  }
  // v16: temas que la gente sugiere para la sección de guías (se revisan en el backoffice).
  $pdo->exec("CREATE TABLE IF NOT EXISTS guia_sugerencias (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, tema VARCHAR(160) NOT NULL, detalle TEXT NULL,
    escribe TINYINT(1) NOT NULL DEFAULT 0, contacto VARCHAR(160) NOT NULL DEFAULT '', cliente_id INT UNSIGNED NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'nueva', nota VARCHAR(500) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY (estado)) DEFAULT CHARSET=utf8mb4");
  // v18: eventos del calendario fotográfico que aporta la comunidad; se publican solo cuando el admin los aprueba.
  $pdo->exec("CREATE TABLE IF NOT EXISTS calendario_eventos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(120) NOT NULL,
    tipo VARCHAR(20) NOT NULL DEFAULT 'otro', mes TINYINT UNSIGNED NOT NULL, hasta TINYINT UNSIGNED NULL, cuando VARCHAR(120) NOT NULL DEFAULT '',
    donde VARCHAR(120) NOT NULL DEFAULT '', detalle TEXT NULL, enlace VARCHAR(300) NOT NULL DEFAULT '', credito VARCHAR(80) NOT NULL DEFAULT '',
    contacto VARCHAR(160) NOT NULL DEFAULT '', cliente_id INT UNSIGNED NULL, estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    nota VARCHAR(500) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY (estado)) DEFAULT CHARSET=utf8mb4");
  // v17: más contexto en las sugerencias (tipo de guía, dónde, nombre para el crédito).
  if (!$pdo->query("SHOW COLUMNS FROM guia_sugerencias LIKE 'tipo'")->fetch()) {
    $pdo->exec("ALTER TABLE guia_sugerencias ADD COLUMN tipo VARCHAR(30) NOT NULL DEFAULT '' AFTER tema, ADD COLUMN donde VARCHAR(120) NOT NULL DEFAULT '' AFTER tipo, ADD COLUMN credito VARCHAR(80) NOT NULL DEFAULT '' AFTER contacto");
  }
  // v20: la foto del hero puede ligar a su spot (el pie «Peña de Bernal · 7:12 p. m.» lleva a la ficha).
  if (!$pdo->query("SHOW COLUMNS FROM hero_fotos LIKE 'spot'")->fetch()) {
    $pdo->exec("ALTER TABLE hero_fotos ADD COLUMN spot VARCHAR(90) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL AFTER enfoque");
    $q = $pdo->prepare('UPDATE hero_fotos SET spot = ? WHERE archivo = ?');
    foreach (['hero-bernal' => 'pena-de-bernal', 'hero-calixtlahuaca' => 'zona-arqueologica-de-calixtlahuaca'] as $f => $sp) $q->execute([$sp, "/img/fotografos/$f.webp"]);
  }
  // v21: fotos de las rutas armadas a mano (lib/rutasCuradas.ts). parada = '' es la portada de la ruta.
  $pdo->exec("CREATE TABLE IF NOT EXISTS ruta_fotos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, ruta VARCHAR(80) NOT NULL, parada VARCHAR(90) NOT NULL DEFAULT '',
    archivo VARCHAR(80) NOT NULL, ancho INT UNSIGNED NOT NULL DEFAULT 0, alto INT UNSIGNED NOT NULL DEFAULT 0, credito VARCHAR(120) NOT NULL DEFAULT '',
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY parada (ruta, parada)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v22: rutas que arma la comunidad (se ven por link; el admin las puede oficializar) y vistas por día de todas las rutas.
  // paradas = JSON [{id, nota}] con ids de spots. estado: link | solicitada | oficial. clave de vistas: slug (curada) o u:codigo.
  $pdo->exec("CREATE TABLE IF NOT EXISTS rutas_usuario (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, codigo VARCHAR(12) NOT NULL, cliente_id INT UNSIGNED NOT NULL,
    titulo VARCHAR(90) NOT NULL, descripcion VARCHAR(400) NOT NULL DEFAULT '', base VARCHAR(90) NOT NULL DEFAULT '', paradas TEXT NOT NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'link', motivo VARCHAR(300) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY codigo (codigo), KEY cliente (cliente_id), KEY estado (estado)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS ruta_vistas (ruta VARCHAR(90) NOT NULL, dia DATE NOT NULL, n INT NOT NULL DEFAULT 0, PRIMARY KEY (ruta, dia)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v23: completar spots. Propuestas de datos de la comunidad (una por persona y spot; el admin aprueba, un revisor automático
  // deja su sugerencia en `revision`), grupos de spots que el admin manda por link a quien quiera ayudar, y quién aportó los datos.
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_propuestas (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, spot_id INT UNSIGNED NOT NULL, cliente_id INT UNSIGNED NOT NULL,
    descripcion TEXT NULL, acceso VARCHAR(20) NULL, costo VARCHAR(120) NULL, luz VARCHAR(20) NULL, estado VARCHAR(12) NOT NULL DEFAULT 'pendiente',
    motivo VARCHAR(300) NOT NULL DEFAULT '', grupo VARCHAR(12) NOT NULL DEFAULT '', revision MEDIUMTEXT NULL, revisado DATETIME NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY persona (spot_id, cliente_id), KEY estado (estado)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_grupos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, codigo VARCHAR(12) NOT NULL, nombre VARCHAR(90) NOT NULL,
    para VARCHAR(90) NOT NULL DEFAULT '', mensaje VARCHAR(400) NOT NULL DEFAULT '', spots TEXT NOT NULL, activo TINYINT(1) NOT NULL DEFAULT 1,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY codigo (codigo)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  if (!$pdo->query("SHOW COLUMNS FROM spots LIKE 'aporte_id'")->fetch()) {
    $pdo->exec("ALTER TABLE spots ADD COLUMN aporte_id INT UNSIGNED NULL");
  }
  // v24: equipo del backoffice (admins y moderadores ligados a su perfil para firmar lo que suben), bitácora de lo que hacen
  // (a los dueños les llega un resumen de lo de los moderadores) y las rutas curadas, que dejan de vivir en el código.
  $pdo->exec("CREATE TABLE IF NOT EXISTS equipo (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, correo VARCHAR(200) NOT NULL, rol VARCHAR(12) NOT NULL DEFAULT 'moderador',
    cliente_id INT UNSIGNED NULL, activo TINYINT(1) NOT NULL DEFAULT 1, agregado_por VARCHAR(200) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY correo (correo)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS equipo_acciones (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, correo VARCHAR(200) NOT NULL, rol VARCHAR(12) NOT NULL,
    accion VARCHAR(40) NOT NULL, detalle VARCHAR(400) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, avisado DATETIME NULL,
    KEY avisar (rol, avisado)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // paradas = JSON [{nombre, lat, lng, spot?, momento, nota}]. estado: publicada | borrador | oculta.
  $pdo->exec("CREATE TABLE IF NOT EXISTS rutas_curadas (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(80) NOT NULL, titulo VARCHAR(120) NOT NULL,
    lugar VARCHAR(120) NOT NULL DEFAULT '', modo VARCHAR(12) NOT NULL DEFAULT 'a pie', resumen VARCHAR(600) NOT NULL DEFAULT '', cuando VARCHAR(600) NOT NULL DEFAULT '',
    ojo VARCHAR(600) NOT NULL DEFAULT '', paradas MEDIUMTEXT NOT NULL, estado VARCHAR(12) NOT NULL DEFAULT 'borrador', orden INT NOT NULL DEFAULT 0,
    cliente_id INT UNSIGNED NULL, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY slug (slug), KEY estado (estado)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // Autoría de las fotos de ruta: perfil de la comunidad (o crédito escrito, o la marca si ninguno).
  if (!$pdo->query("SHOW COLUMNS FROM ruta_fotos LIKE 'cliente_id'")->fetch()) {
    $pdo->exec("ALTER TABLE ruta_fotos ADD COLUMN cliente_id INT UNSIGNED NULL AFTER credito");
  }
  if (!(int)$pdo->query('SELECT COUNT(*) FROM rutas_curadas')->fetchColumn()) {
    // Las 6 rutas que vivían en lib/rutasCuradas.ts, tal cual (mismos slugs: sus links, fotos y vistas siguen valiendo).
    $sem = json_decode((string)@file_get_contents(dirname(__DIR__) . '/semilla/rutas-curadas.json'), true) ?: [];
    $ins = $pdo->prepare("INSERT INTO rutas_curadas (slug, titulo, lugar, modo, resumen, cuando, ojo, paradas, estado, orden) VALUES (?,?,?,?,?,?,?,?, 'publicada', ?)");
    foreach ($sem as $i => $r) {
      $paradas = array_map(fn($p) => $p + ['clave' => clave_parada($p)], $r['paradas']);
      $ins->execute([$r['slug'], $r['titulo'], $r['lugar'], $r['modo'], $r['resumen'], $r['cuando'] ?? '', $r['ojo'] ?? '', json_encode($paradas, JSON_UNESCAPED_UNICODE), $i]);
    }
  }
  // v25: foto principal del spot (la que sale primero en el mapa, en su ficha y en las rutas). Las fotos que se habían subido a una
  // parada de ruta ligada a un spot pasan a ser fotos de ese spot (y quedan como su principal): ruta y spot muestran la misma.
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'principal'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN principal TINYINT(1) NOT NULL DEFAULT 0");
  }
  // v26: toda parada de ruta es un spot del mapa. Los lugares que se habían puesto sin spot se dan de alta como spots (con sus
  // datos completos en semilla/spots-paradas.json) o se ligan al que ya esté en ese punto.
  paradas_a_spots($pdo);
  fotos_ruta_a_spots($pdo);
  // v27: huella (SHA-256 del archivo original) para no aceptar la misma foto dos veces en un spot.
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'huella'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN huella CHAR(64) NULL, ADD KEY huella (spot_id, huella)");
  }
  // v28 (también): cuándo se revisó cada foto, para decir con datos cuánto tarda la revisión.
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'revisada'")->fetch()) {
    $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN revisada DATETIME NULL");
  }
  // v28: la portada de una ruta puede ser una foto de uno de sus spots, por referencia (spot_foto_id) y no copia.
  // Las portadas que se eligieron como copia (byte por byte iguales a una foto de spot de la ruta) pasan a referencia.
  if (!$pdo->query("SHOW COLUMNS FROM ruta_fotos LIKE 'spot_foto_id'")->fetch()) {
    $pdo->exec("ALTER TABLE ruta_fotos ADD COLUMN spot_foto_id INT UNSIGNED NULL AFTER archivo, ADD COLUMN encuadre VARCHAR(40) NULL AFTER spot_foto_id");
    $dir = dir_datos();
    $deRuta = $pdo->prepare("SELECT f.id, f.archivo FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE s.slug = ? AND f.estado = 'publicada'");
    foreach ($pdo->query("SELECT f.id, f.archivo, r.paradas FROM ruta_fotos f JOIN rutas_curadas r ON r.slug = f.ruta WHERE f.parada = ''")->fetchAll() as $p) {
      $h = preg_match('/^[a-f0-9]{24}$/', (string)$p['archivo']) ? @md5_file("$dir/rutas/{$p['archivo']}") : false;
      if (!$h) continue;
      foreach (json_decode((string)$p['paradas'], true) ?: [] as $x) {
        if (empty($x['spot'])) continue;
        $deRuta->execute([(string)$x['spot']]);
        foreach ($deRuta->fetchAll() as $sf) if (@md5_file("$dir/spots/{$sf['archivo']}") === $h) {
          $pdo->prepare("UPDATE ruta_fotos SET spot_foto_id = ?, archivo = '' WHERE id = ?")->execute([$sf['id'], $p['id']]);
          @unlink("$dir/rutas/{$p['archivo']}");
          continue 3;
        }
      }
    }
  }
  // v29: logros. Puntos guardados (para desempatar qué foto sale primero) y visitas que llegan por la liga que alguien compartió.
  if (!$pdo->query("SHOW COLUMNS FROM clientes LIKE 'puntos'")->fetch()) {
    $pdo->exec("ALTER TABLE clientes ADD COLUMN puntos INT NOT NULL DEFAULT 0");
  }
  $pdo->exec("CREATE TABLE IF NOT EXISTS visitas_ref (cliente_id INT UNSIGNED NOT NULL, dia DATE NOT NULL, destino VARCHAR(120) NOT NULL, quien CHAR(16) NOT NULL,
    PRIMARY KEY (cliente_id, dia, destino, quien)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $ids = $pdo->query("SELECT DISTINCT cliente_id FROM spot_fotos WHERE cliente_id IS NOT NULL UNION SELECT DISTINCT cliente_id FROM spots WHERE cliente_id IS NOT NULL
    UNION SELECT DISTINCT cliente_id FROM rutas_usuario")->fetchAll(PDO::FETCH_COLUMN);
  // v30: quién contó primero cómo está cada spot (fijo: no se pierde si después edita o borra su dato),
  // motivo cuando se rechaza una foto (se le enseña a quien la subió) y avisos dentro del sitio.
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_primero (spot_id INT UNSIGNED NOT NULL PRIMARY KEY, cliente_id INT UNSIGNED NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY (cliente_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("INSERT IGNORE INTO spot_primero (spot_id, cliente_id, creado) SELECT d.spot_id, MIN(d.cliente_id), d.creado FROM spot_datos d
    WHERE d.creado = (SELECT MIN(x.creado) FROM spot_datos x WHERE x.spot_id = d.spot_id) GROUP BY d.spot_id, d.creado");
  if (!$pdo->query("SHOW COLUMNS FROM spot_fotos LIKE 'motivo'")->fetch()) $pdo->exec("ALTER TABLE spot_fotos ADD COLUMN motivo VARCHAR(300) NULL");
  // (antes de recalcular puntos: los logros ya cuentan spot_primero; la tabla de avisos va después, para no avisar lo ya ganado)
  // v31: rutas en una sola lista. Las oficiales de la comunidad entran al mismo orden que las de Hora Dorada (orden),
  // guardan la versión aprobada (aprobada: así editarla no la saca del sitio mientras se revisa), cuántas veces se
  // comparte cada página (compartidos, por dirección) y ajustes del sitio (cómo se ordenan las rutas). Va antes de recalcular puntos: los logros ya cuentan «aprobada».
  if (!$pdo->query("SHOW COLUMNS FROM rutas_usuario LIKE 'orden'")->fetch()) {
    $pdo->exec("ALTER TABLE rutas_usuario ADD COLUMN orden INT NULL, ADD COLUMN aprobada LONGTEXT NULL");
    $fin = (int)$pdo->query('SELECT COALESCE(MAX(orden), -1) + 1 FROM rutas_curadas')->fetchColumn();
    foreach ($pdo->query("SELECT id, titulo, descripcion, paradas FROM rutas_usuario WHERE estado = 'oficial' ORDER BY actualizado")->fetchAll() as $r)
      $pdo->prepare('UPDATE rutas_usuario SET orden = ?, aprobada = ? WHERE id = ?')->execute([$fin++, json_encode(['titulo' => $r['titulo'], 'descripcion' => $r['descripcion'], 'paradas' => $r['paradas']], JSON_UNESCAPED_UNICODE), $r['id']]);
  }
  foreach ($ids as $c) guardar_puntos($pdo, (int)$c);
  $pdo->exec("CREATE TABLE IF NOT EXISTS avisos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, cliente_id INT UNSIGNED NOT NULL, texto VARCHAR(300) NOT NULL,
    liga VARCHAR(200) NOT NULL DEFAULT '', clave VARCHAR(60) NULL, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, visto DATETIME NULL,
    KEY (cliente_id, creado), UNIQUE KEY (cliente_id, clave)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // Lo ya ganado antes de que existieran los avisos se anota como visto: nadie recibe de golpe diez «¡ganaste!».
  foreach ($pdo->query('SELECT id FROM clientes WHERE puntos > 0')->fetchAll(PDO::FETCH_COLUMN) as $c) avisar_logros($pdo, (int)$c, true);
  $pdo->exec("CREATE TABLE IF NOT EXISTS compartidos (destino VARCHAR(120) NOT NULL, dia DATE NOT NULL, n INT NOT NULL DEFAULT 0, PRIMARY KEY (destino, dia))
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS ajustes (clave VARCHAR(60) NOT NULL PRIMARY KEY, valor VARCHAR(300) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v32: correcciones de nombre y ubicación que propone la comunidad (pasan por revisión) y las URL viejas de un spot
  // al que el equipo le cambió la dirección (redirigen a la nueva, para no romper lo que ya se compartió).
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_correcciones (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, spot_id INT UNSIGNED NOT NULL, cliente_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(120) NULL, lat DECIMAL(9,6) NULL, lng DECIMAL(9,6) NULL, google VARCHAR(500) NULL, nota VARCHAR(300) NOT NULL DEFAULT '',
    estado VARCHAR(12) NOT NULL DEFAULT 'pendiente', motivo VARCHAR(300) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, revisado DATETIME NULL,
    KEY (estado), KEY (spot_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS spot_slugs (slug VARCHAR(120) NOT NULL PRIMARY KEY, spot_id INT UNSIGNED NOT NULL, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v33: pin por confirmar. Los spots importados de Google cuya ubicación salió de la celda S2 de la liga (aproximada,
  // a veces a kilómetros) quedan marcados hasta que alguien del equipo mueve o confirma el pin, o se aplica una corrección.
  try { $pdo->exec('ALTER TABLE spots ADD COLUMN pin_aprox TINYINT(1) NOT NULL DEFAULT 0'); } catch (Throwable) {}
  $pdo->exec("UPDATE spots s SET s.pin_aprox = 1 WHERE s.google REGEXP '!1s0x' AND s.google NOT LIKE '%!3d%' AND s.google NOT LIKE '%@%'
    AND NOT EXISTS (SELECT 1 FROM spot_correcciones k WHERE k.spot_id = s.id AND k.estado = 'aplicada' AND k.lat IS NOT NULL)");
  // v34: «Vender mis fotos». Originales en alta (nunca públicos), con lo que se revisó para saber si son de quien las sube:
  // huella del archivo, datos de la cámara (EXIF) y alertas automáticas. Nada sale a la venta sin revisión del equipo.
  $pdo->exec("CREATE TABLE IF NOT EXISTS venta_fotos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, cliente_id INT UNSIGNED NOT NULL,
    archivo VARCHAR(40) NOT NULL, vista VARCHAR(40) NOT NULL, titulo VARCHAR(120) NOT NULL DEFAULT '', ancho INT NOT NULL, alto INT NOT NULL,
    bytes INT UNSIGNED NOT NULL, huella CHAR(64) NOT NULL, exif TEXT NULL, alertas VARCHAR(300) NOT NULL DEFAULT '',
    estado VARCHAR(12) NOT NULL DEFAULT 'revision', motivo VARCHAR(300) NOT NULL DEFAULT '', creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revisado DATETIME NULL, KEY (cliente_id), KEY (estado), KEY (huella)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v35: la página de Guías administrable (tarjetas por sección: texto, foto, liga, visible y orden) y textos sueltos
  // de las guías (por ejemplo, la intro y los consejos de cada tipo de sesión). Arranca con lo que estaba fijo en el sitio.
  $pdo->exec("CREATE TABLE IF NOT EXISTS guia_tarjetas (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, seccion VARCHAR(20) NOT NULL, titulo VARCHAR(120) NOT NULL,
    texto VARCHAR(400) NOT NULL DEFAULT '', href VARCHAR(200) NOT NULL DEFAULT '', foto VARCHAR(120) NOT NULL DEFAULT '', lugar VARCHAR(120) NOT NULL DEFAULT '',
    pronto TINYINT(1) NOT NULL DEFAULT 0, visible TINYINT(1) NOT NULL DEFAULT 1, orden INT NOT NULL DEFAULT 0, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY (seccion, orden)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS guia_textos (clave VARCHAR(120) NOT NULL PRIMARY KEY, valor TEXT NOT NULL, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  if (!(int)$pdo->query('SELECT COUNT(*) FROM guia_tarjetas')->fetchColumn()) {
    $q = $pdo->prepare('INSERT INTO guia_tarjetas (seccion, titulo, texto, href, foto, lugar, pronto, orden) VALUES (?,?,?,?,?,?,?,?)');
    $g = fn($f) => "/img/guias/$f.webp";
    $semilla = [
      'rutas' => [
        ['Barragán y Goeritz', 'Las Torres de Satélite, Casa Gilardi, la Cuadra San Cristóbal y la Casa Estudio: qué se puede fotografiar en cada una, a qué hora y con qué permiso.', '', 'torres-satelite', 'Torres de Satélite, Naucalpan', 1],
        ['Arquitectura contemporánea en CDMX', 'Concreto, cristal y luz cenital: la Biblioteca Vasconcelos, el Anahuacalli, la Torre Insignia y más, en un día.', '', 'vasconcelos-2', 'Biblioteca Vasconcelos, CDMX', 1],
        ['Palacios del Centro Histórico', 'Escaleras, patios y bóvedas del MUNAL, Bellas Artes y los palacios virreinales, con la ruta a pie y los horarios.', '/rutas/centro-historico-cdmx/', 'munal-escalera', 'Museo Nacional de Arte, CDMX', 0],
      ],
      'ciudades' => [
        ['Ciudad de México', 'Ver los spots', '/lugares-para-fotos/ciudad-de-mexico/', 'bellas-artes-1', 'Palacio de Bellas Artes', 0],
        ['Puerto Vallarta', 'Ver los spots', '/lugares-para-fotos/puerto-vallarta/', 'muelle-los-muertos', 'Muelle de Playa Los Muertos', 0],
        ['Guanajuato', 'Ver los spots', '/lugares-para-fotos/guanajuato/', 'basilica-guanajuato', 'Basílica de Guanajuato', 0],
        ['Zacatlán', 'Ver los spots', '/lugares-para-fotos/zacatlan/', 'reloj-floral-zacatlan', 'Reloj floral', 0],
        ['Toluca', 'Ver los spots', '/lugares-para-fotos/toluca/', 'kiosco-toluca', 'Plaza González Arratia', 0],
        ['Guadalajara', 'Ver los spots', '/lugares-para-fotos/guadalajara/', 'puente-matute-remus', 'Puente Matute Remus', 0],
        ['Oaxaca', 'Ver los spots', '/lugares-para-fotos/oaxaca/', 'teatro-macedonio', 'Teatro Macedonio Alcalá', 0],
      ],
      'sesiones' => [
        ['XV años', 'Lugares para la sesión', '/lugares-para-sesion-de-fotos/xv-anos/', 'castillo-chapultepec', 'Castillo de Chapultepec', 0],
        ['Preboda', 'Lugares para la sesión', '/lugares-para-sesion-de-fotos/preboda/', 'santa-maria-regla', 'Ex Hacienda de Santa María Regla', 0],
        ['Boda', 'Lugares para la sesión', '/lugares-para-sesion-de-fotos/boda/', 'ex-convento-churubusco', 'Ex Convento de Churubusco', 0],
        ['Familia', 'Lugares para la sesión', '/lugares-para-sesion-de-fotos/familia/', 'anahuacalli-1', 'Museo Anahuacalli', 0],
        ['Retrato y moda', 'Lugares para la sesión', '/lugares-para-sesion-de-fotos/retrato/', 'casa-wabi-1', 'Casa Wabi, Oaxaca', 0],
      ],
      'luz' => [
        ['Hora dorada hoy', 'A qué hora es la hora dorada y la hora azul en tu ciudad, hoy y los próximos días.', '/hora-dorada/', 'carcamo-dolores', 'Cárcamo de Dolores, CDMX', 0],
        ['Fase lunar', 'Cómo está la luna, a qué hora sale y las próximas llenas y nuevas.', '/fase-lunar/', 'reloj-floral-zacatlan', 'Reloj floral, Zacatlán', 0],
        ['Vía Láctea', 'Qué noches del mes se ve el núcleo sin luna, y a qué hora.', '/via-lactea/', 'laguna-chignahuapan', 'Laguna de Chignahuapan, Puebla', 0],
      ],
      'antes' => [
        ['Permisos para fotografiar', 'INAH, museos, parques y calles: cuándo se pide permiso, a quién y cuánto cuesta.', '/guias/permisos-para-fotografiar/', 'munal-patio', 'Patio del MUNAL, CDMX', 0],
        ['Volar dron en México', 'La NOM-107, dónde sí y dónde no, y cómo transportarlo.', '/guias/drones-en-mexico/', 'tuliman-2', 'Cascadas de Tulimán, Puebla', 0],
        ['Qué fotografiar cada mes', 'Fiestas, temporadas y cielo, mes por mes. Está en Escena.', '/calendario-fotografico/', 'calvario-metepec', 'El Calvario de Metepec', 0],
      ],
      'pronto' => [
        ['Técnicas', 'Líneas verticales en arquitectura, larga exposición, composición, retrato con luz natural: explicadas con fotos hechas en México.', '', 'vasconcelos-3', 'Biblioteca Vasconcelos, CDMX', 1],
        ['Maestros de la fotografía mexicana', 'Manuel y Lola Álvarez Bravo, Graciela Iturbide, Héctor García, Metinides: su estilo, qué aprender y dónde ver su obra.', '', 'edificio-esmeralda', 'Museo del Estanquillo, CDMX', 1],
      ],
    ];
    foreach ($semilla as $sec => $ts) foreach ($ts as $i => $t) $q->execute([$sec, $t[0], $t[1], $t[2], $g($t[3]), $t[4], $t[5], $i]);
  }
  // v36: el «Destacado» de la portada: un solo contenido grande que el admin elige (spot, ruta, perfil, locación, experiencia
  // o una tarjeta libre). Se guarda como foto (la de la pieza) para que no dependa de cómo esté armado cada tipo.
  $pdo->exec("CREATE TABLE IF NOT EXISTS portada_destacado (id TINYINT UNSIGNED NOT NULL PRIMARY KEY, activo TINYINT(1) NOT NULL DEFAULT 1,
    etiqueta VARCHAR(40) NOT NULL DEFAULT '', titulo VARCHAR(120) NOT NULL DEFAULT '', sub VARCHAR(120) NOT NULL DEFAULT '', texto VARCHAR(400) NOT NULL DEFAULT '',
    foto VARCHAR(200) NOT NULL DEFAULT '', enfoque VARCHAR(7) NOT NULL DEFAULT '50,50', href VARCHAR(300) NOT NULL DEFAULT '', boton VARCHAR(30) NOT NULL DEFAULT '',
    ref_tipo VARCHAR(20) NOT NULL DEFAULT '', ref_id VARCHAR(90) NOT NULL DEFAULT '', actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v37: experiencias (talleres, salidas fotográficas, workshops, cursos en línea…) que publican los miembros y que
  // nosotros revisamos. Cada una tiene una o varias fechas con cupo; la gente se inscribe y paga (por ahora en modo prueba,
  // sin proveedor) y Hora Dorada se queda con una comisión (ajuste comision_experiencias, en %).
  $pdo->exec("CREATE TABLE IF NOT EXISTS experiencias (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, codigo VARCHAR(12) NOT NULL, cliente_id INT UNSIGNED NOT NULL,
    tipo VARCHAR(20) NOT NULL DEFAULT 'taller', titulo VARCHAR(120) NOT NULL, descripcion TEXT NULL, incluye VARCHAR(600) NOT NULL DEFAULT '',
    nivel VARCHAR(14) NOT NULL DEFAULT 'todos', modalidad VARCHAR(12) NOT NULL DEFAULT 'presencial', lugar VARCHAR(160) NOT NULL DEFAULT '',
    ciudad VARCHAR(80) NOT NULL DEFAULT '', entidad VARCHAR(40) NOT NULL DEFAULT '', spot_slug VARCHAR(120) NOT NULL DEFAULT '',
    duracion VARCHAR(30) NOT NULL DEFAULT '', precio INT UNSIGNED NOT NULL DEFAULT 0, cupo SMALLINT UNSIGNED NOT NULL DEFAULT 10, fechas TEXT NULL,
    foto VARCHAR(80) NOT NULL DEFAULT '', estado VARCHAR(12) NOT NULL DEFAULT 'borrador', motivo VARCHAR(300) NOT NULL DEFAULT '',
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY (codigo), KEY (cliente_id), KEY (estado)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS inscripciones (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, experiencia_id INT UNSIGNED NOT NULL, fecha DATE NOT NULL, hora VARCHAR(5) NOT NULL DEFAULT '',
    nombre VARCHAR(120) NOT NULL, correo VARCHAR(200) NOT NULL, whatsapp VARCHAR(30) NOT NULL DEFAULT '', lugares TINYINT UNSIGNED NOT NULL DEFAULT 1,
    total INT UNSIGNED NOT NULL DEFAULT 0, comision INT UNSIGNED NOT NULL DEFAULT 0, neto INT UNSIGNED NOT NULL DEFAULT 0, pct DECIMAL(4,1) NOT NULL DEFAULT 0,
    pago VARCHAR(20) NOT NULL DEFAULT 'prueba', pago_ref VARCHAR(40) NOT NULL DEFAULT '', estado VARCHAR(12) NOT NULL DEFAULT 'pagada',
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY (experiencia_id, fecha), KEY (correo)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v38: encuadre de la foto de cada experiencia («x,y,z» como en spots; NULL = al centro). El original no se toca.
  if (!$pdo->query("SHOW COLUMNS FROM experiencias LIKE 'encuadre'")->fetch()) $pdo->exec("ALTER TABLE experiencias ADD COLUMN encuadre VARCHAR(24) NULL");
  // v39: cierre de cuenta pedido por la persona. Se confirma por correo y se ejecuta 30 días después (se puede deshacer
  // con la liga del correo mientras tanto). fotos: dejar (se quedan sin nombre) | borrar. previo = estados de sus registros.
  $pdo->exec("CREATE TABLE IF NOT EXISTS cuenta_cierres (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, correo VARCHAR(200) NOT NULL,
    token CHAR(64) NOT NULL, fotos VARCHAR(8) NOT NULL DEFAULT 'borrar', estado VARCHAR(12) NOT NULL DEFAULT 'pedido', previo TEXT NULL,
    pedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, confirmado DATETIME NULL, ejecutar DATETIME NULL, hecho DATETIME NULL,
    UNIQUE KEY (token), KEY (correo), KEY (estado, ejecutar)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // v40: Hora Dorada se mudó a la raíz de horadorada.mx. Las ligas guardadas que empezaban con /fotografos/ pierden ese
  // prefijo (sólo al inicio: /img/fotografos/… son archivos y no cambian). La bitácora del equipo se queda como se escribió.
  foreach (['guia_tarjetas' => 'href', 'portada_destacado' => 'href', 'avisos' => 'liga'] as $t => $c) {
    $pdo->exec("UPDATE $t SET $c = CONCAT('/', SUBSTRING($c, 13)) WHERE $c LIKE '/fotografos/%'");
    $pdo->exec("UPDATE $t SET $c = '/' WHERE $c = '/fotografos'");
  }
  @file_put_contents($marca, $VERSION);
}

function ajuste(PDO $pdo, string $clave, string $porDefecto = ''): string {
  try { $q = $pdo->prepare('SELECT valor FROM ajustes WHERE clave = ?'); $q->execute([$clave]); $v = $q->fetchColumn(); }
  catch (Throwable) { return $porDefecto; }
  return $v === false ? $porDefecto : (string)$v;
}
function guardar_ajuste(PDO $pdo, string $clave, string $valor): void {
  $pdo->prepare('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)')->execute([$clave, mb_substr($valor, 0, 300)]);
}

// Rutas de la comunidad que se ven como oficiales: las aprobadas y las que, ya aprobadas, tienen cambios en revisión.
const SQL_RUTA_U_OFICIAL = "(estado = 'oficial' OR (estado = 'solicitada' AND aprobada IS NOT NULL))";

// Lo que ve quien no es autor de una ruta oficial con cambios en revisión: la versión aprobada.
function ruta_u_visible(array $r, int $yo): array {
  if ($r['estado'] !== 'solicitada' || empty($r['aprobada']) || ($yo && (int)$r['cliente_id'] === $yo)) return $r;
  $a = json_decode((string)$r['aprobada'], true) ?: [];
  return array_merge($r, array_intersect_key($a, array_flip(['titulo', 'descripcion', 'paradas'])), ['estado' => 'oficial']);
}

// Números de cada ruta para ordenarlas: vistas de 30 días, veces que se compartió y fotos.
// Clave: slug (Hora Dorada) o u:codigo (comunidad). Fotos de una ruta de la comunidad = fotos publicadas de sus spots.
function stats_rutas(PDO $pdo): array {
  $r = [];
  $v = $pdo->query("SELECT ruta, SUM(n) FROM ruta_vistas WHERE dia >= CURDATE() - INTERVAL 30 DAY GROUP BY ruta")->fetchAll(PDO::FETCH_KEY_PAIR);
  $c = [];
  try { $c = $pdo->query("SELECT destino, SUM(n) FROM compartidos WHERE destino LIKE '/rutas/%' GROUP BY destino")->fetchAll(PDO::FETCH_KEY_PAIR); } catch (Throwable) {}
  $f = $pdo->query("SELECT ruta, COUNT(*) FROM ruta_fotos GROUP BY ruta")->fetchAll(PDO::FETCH_KEY_PAIR);
  foreach ($pdo->query("SELECT slug FROM rutas_curadas")->fetchAll(PDO::FETCH_COLUMN) as $s)
    $r[$s] = ['v30' => (int)($v[$s] ?? 0), 'compartidas' => (int)($c["/rutas/$s/"] ?? 0), 'fotos' => (int)($f[$s] ?? 0)];
  $fs = $pdo->query("SELECT spot_id, COUNT(*) FROM spot_fotos WHERE estado = 'publicada' GROUP BY spot_id")->fetchAll(PDO::FETCH_KEY_PAIR);
  foreach ($pdo->query("SELECT codigo, paradas FROM rutas_usuario WHERE estado <> 'borrada'")->fetchAll() as $u) {
    $n = 0;
    foreach (json_decode((string)$u['paradas'], true) ?: [] as $p) $n += (int)($fs[(int)($p['id'] ?? 0)] ?? 0);
    $k = "u:{$u['codigo']}";
    $r[$k] = ['v30' => (int)($v[$k] ?? 0), 'compartidas' => (int)($c["/rutas/u/{$u['codigo']}/"] ?? 0), 'fotos' => $n];
  }
  return $r;
}

// Cómo se ordenan las rutas en el sitio: a mano (arrastrando en el back) o solas por un criterio.
const ORDEN_RUTAS = ['manual' => 'Manual (como las acomodes)', 'vistas' => 'Más vistas (30 días)', 'compartidas' => 'Más compartidas', 'fotos' => 'Más fotos', 'recientes' => 'Más recientes'];

// Pasa a la persona (su primer registro de Hora Dorada) lo de comunidad que haya quedado en sus otros registros.
function unificar_persona(PDO $pdo, string $correo): void {
  $q = $pdo->prepare("SELECT * FROM clientes WHERE correo = ? AND sector IN ('" . implode("','", SECTORES_HD) . "') ORDER BY id");
  $q->execute([$correo]);
  $regs = $q->fetchAll();
  if (count($regs) < 2) return;
  $p = array_shift($regs);
  $pid = (int)$p['id'];
  $dp = json_decode((string)$p['datos'], true) ?: [];
  foreach ($regs as $r) {
    $rid = (int)$r['id'];
    foreach (['UPDATE spots SET cliente_id = ? WHERE cliente_id = ?', 'UPDATE spot_fotos SET cliente_id = ? WHERE cliente_id = ?',
      'UPDATE perfil_ligas SET cliente_id = ? WHERE cliente_id = ?', 'UPDATE IGNORE spot_marcas SET cliente_id = ? WHERE cliente_id = ?',
      'UPDATE IGNORE spot_datos SET cliente_id = ? WHERE cliente_id = ?'] as $sql) $pdo->prepare($sql)->execute([$pid, $rid]);
    $pdo->prepare('DELETE FROM spot_marcas WHERE cliente_id = ?')->execute([$rid]);
    $pdo->prepare('DELETE FROM spot_datos WHERE cliente_id = ?')->execute([$rid]);
    $dr = json_decode((string)$r['datos'], true) ?: [];
    foreach (['bio', 'firma'] as $k) if (empty($dp[$k]) && !empty($dr[$k])) $dp[$k] = $dr[$k];
  }
  $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($dp, JSON_UNESCAPED_UNICODE), $pid]);
}

// Publica una foto de spot. Si estaba en revisión: anota cuándo se revisó y le avisa por correo a quien la subió
// (salvo que la apruebe la misma persona o que el spot aún no esté publicado: ese aviso lo manda la aprobación del spot).
function foto_publicada(PDO $pdo, int $foto, ?int $quien = null): void {
  $q = $pdo->prepare('SELECT f.estado, f.cliente_id, s.nombre, s.slug, s.estado AS spot_estado, c.correo FROM spot_fotos f JOIN spots s ON s.id = f.spot_id
    LEFT JOIN clientes c ON c.id = f.cliente_id WHERE f.id = ?');
  $q->execute([$foto]);
  $f = $q->fetch();
  if (!$f) return;
  $pdo->prepare("UPDATE spot_fotos SET estado = 'publicada', revisada = COALESCE(revisada, NOW()) WHERE id = ?")->execute([$foto]);
  if ($f['cliente_id']) guardar_puntos($pdo, (int)$f['cliente_id']);
  if ($f['estado'] !== 'pendiente' || !$f['correo'] || $f['spot_estado'] !== 'publicado' || ($quien && (int)$f['cliente_id'] === $quien)) return;
  evento($pdo, (int)$f['cliente_id'], 'spot_foto_publicada', (string)$f['nombre']);
  avisar($pdo, (int)$f['cliente_id'], "Tu foto de «{$f['nombre']}» ya está publicada", "/spots/{$f['slug']}/");
  enviar_correo((string)$f['correo'], 'Tu foto ya está publicada', "Hola:\n\nTu foto de «{$f['nombre']}» ya está publicada en Hora Dorada, con tu nombre:\n\n"
    . url_base() . "/spots/{$f['slug']}/\n\nCompártela: cada visita que llegue por tu liga cuenta para tu siguiente insignia.\n\nHora Dorada", CORREO_HD);
}

// Rory: el reconocimiento que más mueve es saber que eligieron tu foto. Si alguien del equipo hace ★ principal la foto de
// otra persona, o la pone de portada de una ruta, le avisamos por correo (no si ya lo era, ni si es foto de quien la eligió).
function avisar_destacada(PDO $pdo, int $foto, array $yo, ?array $ruta = null): void {
  $q = $pdo->prepare("SELECT f.cliente_id, s.nombre, s.slug, c.correo FROM spot_fotos f JOIN spots s ON s.id = f.spot_id
    JOIN clientes c ON c.id = f.cliente_id WHERE f.id = ? AND f.estado = 'publicada' AND s.estado = 'publicado'");
  $q->execute([$foto]);
  $f = $q->fetch();
  if (!$f || !$f['correo'] || (int)$f['cliente_id'] === (int)($yo['cliente_id'] ?? 0)) return;
  [$asunto, $que, $liga] = $ruta
    ? ['Tu foto es la portada de una ruta', "Elegimos tu foto de «{$f['nombre']}» como portada de la ruta «{$ruta['titulo']}».", "/rutas/{$ruta['slug']}/"]
    : ['Tu foto es la principal de un spot', "Elegimos tu foto como la principal de «{$f['nombre']}»: es la que sale primero en el mapa, en la ficha y en las rutas que pasan por ahí.", "/spots/{$f['slug']}/"];
  evento($pdo, (int)$f['cliente_id'], $ruta ? 'foto_portada_ruta' : 'foto_principal', (string)($ruta['titulo'] ?? $f['nombre']));
  avisar($pdo, (int)$f['cliente_id'], $ruta ? "★ Tu foto de «{$f['nombre']}» es la portada de la ruta «{$ruta['titulo']}»" : "★ Tu foto es la principal de «{$f['nombre']}»", $liga);
  enviar_correo((string)$f['correo'], $asunto, "Hola:\n\n$que\n\n" . url_base() . "$liga\n\n"
    . "Vale 3 puntos para tu nivel y cuenta para la insignia Ojo de portada. Compártela: cada visita que llegue por tu liga también suma.\n\nHora Dorada", CORREO_HD);
}

// Cuánto tarda la revisión de una foto, con las últimas 30 revisadas (si hay menos de 5, una promesa prudente).
function tiempo_revision(PDO $pdo): string {
  $h = $pdo->query("SELECT TIMESTAMPDIFF(MINUTE, creado, revisada) / 60 FROM spot_fotos WHERE revisada IS NOT NULL AND revisada >= creado ORDER BY revisada DESC LIMIT 30")->fetchAll(PDO::FETCH_COLUMN);
  if (count($h) < 5) return 'menos de 48 horas';
  sort($h);
  $p = (float)$h[(int)floor(count($h) * 0.8)]; // 8 de cada 10 se revisan en este tiempo o menos
  return $p <= 3 ? 'unas horas' : ($p <= 12 ? 'menos de 12 horas' : ($p <= 24 ? 'menos de un día' : ($p <= 48 ? 'menos de 48 horas' : 'unos días')));
}

// ---- Logros: niveles, insignias y puntos. Solo cuenta lo aprobado y publicado: lo pendiente no suma (así no se premia el relleno). ----
const NIVELES = [[0, 'Explorador'], [10, 'Cazador de luz'], [30, 'Fotógrafo de campo'], [70, 'Cronista local'], [150, 'Referente'], [300, 'Maestro de la hora dorada']];
// Lo que vale cada cosa y cómo se le pide a la persona («sube 2 spots más»).
const PUNTOS = [
  'spots' => [5, 'spot aprobado', 'spots aprobados', 'Propón un spot'],
  'fotos' => [1, 'foto publicada', 'fotos publicadas', 'Sube fotos a un spot'],
  'principales' => [3, 'foto elegida como ★ principal', 'fotos elegidas como ★ principal', 'Sube tu mejor toma: si la eligen principal, vale más'],
  'rutas' => [10, 'ruta oficializada', 'rutas oficializadas', 'Arma una ruta y pide que la oficialicen'],
  'visitas' => [1, 'visita por tu liga', 'visitas por tu liga', 'Comparte un spot o una ruta'],
  'perfil' => [3, 'perfil completo', 'perfil completo', 'Pon tu foto y tu ciudad en tu perfil'],
  'datos' => [2, 'spot donde contaste cómo está', 'spots donde contaste cómo está', 'En un spot que visitaste, cuenta cómo está (acceso, dron, horario)'],
  'completados' => [4, 'spot completado con tus tips', 'spots completados con tus tips', 'Completa los tips o el acceso de un spot al que le faltan'],
];
// [clave, nombre, qué pide, contador, meta]
const INSIGNIAS = [
  ['primera-luz', 'Primera luz', 'Tu primera foto publicada', 'fotos', 1],
  ['cazador-de-spots', 'Cazador de spots', '5 spots tuyos en el mapa', 'spots', 5],
  ['ojo-de-portada', 'Ojo de portada', '3 fotos tuyas como ★ principal de un spot', 'principales', 3],
  ['trotamundos', 'Trotamundos', 'Spots o fotos tuyas en 3 estados', 'estados', 3],
  ['madrugador', 'Madrugador', '5 fotos en spots de amanecer o de mañana', 'madrugador', 5],
  ['ruta-propia', 'Ruta propia', 'Una ruta tuya oficializada', 'rutas', 1],
  ['guia-local', 'Guía local', '15 visitas que llegan por tu liga', 'visitas', 15],
  ['embajador', 'Embajador', '50 visitas que llegan por tu liga', 'visitas', 50],
  ['informante', 'Informante', 'Contaste cómo están 5 spots', 'datos', 5],
  ['primero-en-contar', 'Primero en contar', 'Fuiste quien primero contó cómo están 3 spots', 'primero', 3],
  ['completa-spots', 'Completa spots', '3 spots completados con tus tips', 'completados', 3],
];

// Código corto de una persona para las ligas que comparte (/s/12/k3): solo sirve para contar las visitas que trae.
function ref_de(int $id): string { return base_convert((string)$id, 10, 36); }
function id_de_ref(string $r): int { return preg_match('/^[a-z0-9]{1,8}$/', $r) ? (int)base_convert($r, 36, 10) : 0; }

function contadores(PDO $pdo, int $id): array {
  $n = function (string $sql) use ($pdo, $id): int { $q = $pdo->prepare($sql); $q->execute(array_fill(0, substr_count($sql, '?'), $id)); return (int)$q->fetchColumn(); };
  $fotos = "FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' AND s.estado = 'publicado'";
  $q = $pdo->prepare('SELECT datos FROM clientes WHERE id = ?');
  $q->execute([$id]);
  $d = json_decode((string)$q->fetchColumn(), true) ?: [];
  return [
    'spots' => $n("SELECT COUNT(*) FROM spots WHERE cliente_id = ? AND estado = 'publicado'"),
    'fotos' => $n("SELECT COUNT(*) $fotos"),
    'principales' => $n("SELECT COUNT(*) $fotos AND f.principal = 1"),
    'rutas' => $n("SELECT COUNT(*) FROM rutas_usuario WHERE cliente_id = ? AND (estado = 'oficial' OR (estado = 'solicitada' AND aprobada IS NOT NULL))") + $n("SELECT COUNT(*) FROM rutas_curadas WHERE cliente_id = ? AND estado = 'publicada'"),
    'visitas' => $n('SELECT COUNT(*) FROM visitas_ref WHERE cliente_id = ?'),
    'perfil' => !empty($d['avatar']) && !empty($d['ciudad']) ? 1 : 0,
    'estados' => $n("SELECT COUNT(DISTINCT e) FROM (SELECT s.entidad AS e $fotos UNION SELECT entidad FROM spots WHERE cliente_id = ? AND estado = 'publicado') x WHERE e <> ''"),
    'madrugador' => $n("SELECT COUNT(*) $fotos AND s.luz IN ('amanecer', 'manana')"),
    'datos' => $n('SELECT COUNT(DISTINCT spot_id) FROM spot_datos WHERE cliente_id = ?'),
    // Spots donde su dato fue el primero que alguien dejó (se anota una vez y no cambia).
    'primero' => $n('SELECT COUNT(*) FROM spot_primero WHERE cliente_id = ?'),
    // Completar spots de otras personas: editar el propio no suma.
    'completados' => $n("SELECT COUNT(DISTINCT p.spot_id) FROM spot_propuestas p JOIN spots s ON s.id = p.spot_id WHERE p.cliente_id = ? AND p.estado = 'aprobada' AND NOT (s.cliente_id <=> p.cliente_id)"),
  ];
}

function nivel_de(int $puntos): array {
  $i = 0;
  foreach (NIVELES as $k => [$min]) if ($puntos >= $min) $i = $k;
  return ['n' => $i + 1, 'nombre' => NIVELES[$i][1], 'desde' => NIVELES[$i][0], 'hasta' => NIVELES[$i + 1][0] ?? null, 'siguiente' => NIVELES[$i + 1][1] ?? null];
}

// Todo lo que el panel enseña: nivel, cuánto falta y cómo, e insignias con su avance.
function logros(PDO $pdo, int $id): array {
  $c = contadores($pdo, $id);
  $puntos = 0;
  foreach (PUNTOS as $k => [$v]) $puntos += $v * $c[$k];
  $nivel = nivel_de($puntos);
  $faltan = $nivel['hasta'] !== null ? $nivel['hasta'] - $puntos : 0;
  // Formas concretas de llegar al siguiente nivel (la más corta primero).
  $caminos = [];
  if ($faltan > 0) foreach (['spots', 'datos', 'principales', 'completados', 'visitas', 'fotos', 'rutas', 'perfil'] as $k) {
    [$v, $uno, $varios, $como] = PUNTOS[$k];
    if ($k === 'perfil' && $c['perfil']) continue;
    if ($k === 'perfil') { $caminos[] = ['texto' => "completar tu perfil (+$v)", 'clave' => $k, 'como' => $como]; continue; }
    $cuantos = (int)ceil($faltan / $v);
    $caminos[] = ['texto' => "$cuantos " . ($cuantos === 1 ? $uno : $varios) . ' más', 'clave' => $k, 'como' => $como];
  }
  $insignias = array_map(fn($x) => ['clave' => $x[0], 'nombre' => $x[1], 'pide' => $x[2], 'tienes' => min($c[$x[3]], $x[4]), 'meta' => $x[4], 'ganada' => $c[$x[3]] >= $x[4]], INSIGNIAS);
  return ['puntos' => $puntos, 'nivel' => $nivel, 'faltan' => $faltan, 'caminos' => array_slice($caminos, 0, 4), 'insignias' => $insignias, 'contadores' => $c,
    'valores' => array_map(fn($p) => $p[0], PUNTOS), 'niveles' => array_map(fn($n) => ['desde' => $n[0], 'nombre' => $n[1]], NIVELES)];
}

// Guarda los puntos (sirven para desempatar qué foto sale primero cuando nadie eligió la principal).
function guardar_puntos(PDO $pdo, int $id): int {
  if ($id <= 0) return 0;
  $l = logros($pdo, $id);
  $pdo->prepare('UPDATE clientes SET puntos = ? WHERE id = ?')->execute([$l['puntos'], $id]);
  if ($pdo->query("SHOW TABLES LIKE 'avisos'")->fetch()) avisar_logros($pdo, $id, false, $l);
  return $l['puntos'];
}

// Aviso dentro del sitio (la campanita y «Novedades» del panel). Con clave, solo una vez por persona (insignias, niveles).
function avisar(PDO $pdo, int $cliente, string $texto, string $liga = '', ?string $clave = null, bool $visto = false): void {
  if ($cliente <= 0) return;
  try {
    $pdo->prepare('INSERT IGNORE INTO avisos (cliente_id, texto, liga, clave, visto) VALUES (?, ?, ?, ?, ' . ($visto ? 'NOW()' : 'NULL') . ')')
      ->execute([$cliente, mb_substr($texto, 0, 300), mb_substr($liga, 0, 200), $clave]);
  } catch (Throwable) { /* sin tabla aún (antes de la migración): el aviso no es crítico */ }
}

// Insignias y nivel nuevos: un aviso por cada uno, la primera vez que se gana.
function avisar_logros(PDO $pdo, int $id, bool $visto = false, ?array $l = null): void {
  $l ??= logros($pdo, $id);
  if ($l['nivel']['n'] > 1) avisar($pdo, $id, "Subiste a nivel {$l['nivel']['n']}: {$l['nivel']['nombre']}", '/cuenta/', "nivel:{$l['nivel']['n']}", $visto);
  foreach ($l['insignias'] as $x) if ($x['ganada']) avisar($pdo, $id, "Ganaste la insignia {$x['nombre']}: {$x['pide']}", '/cuenta/', "insignia:{$x['clave']}", $visto);
}

function evento(PDO $pdo, ?int $cliente, string $tipo, string $detalle = ''): void {
  $pdo->prepare('INSERT INTO eventos (cliente_id, tipo, detalle) VALUES (?, ?, ?)')->execute([$cliente, $tipo, $detalle]);
}

// ---------- Panel: origen, sesión y correo ----------

// Hora Dorada vive en horadorada.mx. La misma API también se publica en wiseminds.mx (Sitio Listo y los cron viejos),
// por eso se aceptan ambos orígenes; las ligas de los correos siempre van a horadorada.mx.
const DOMINIO_HD = 'horadorada.mx';
const CORREO_HD = 'hola@horadorada.mx'; // Buzón público (responder a): se crea en cPanel.
const ORIGENES_OK = ['https://horadorada.mx', 'https://www.horadorada.mx', 'https://wiseminds.mx', 'https://www.wiseminds.mx'];
// Estados en los que el cliente puede entrar al panel (los cambias en phpMyAdmin, columna "estado").
const ESTADOS_PANEL = ['pago', 'configurando', 'publicado', 'activo'];
// Estados en los que su página es pública.
const ESTADOS_PUBLICOS = ['publicado', 'activo'];
const COOKIE = 'wm_sesion';
// Pestañas del panel a las que puede llevar el enlace de entrada.
const IR_PANEL = ['spots', 'rutas'];
const SECTORES_HD = ['comunidad', 'fotografos', 'locaciones'];
// Página publicada de fotógrafo de la persona (mismo correo), para ligar su nombre a ella. Requiere alias c de clientes.
const SQL_PAGINA = "(SELECT p.slug FROM clientes p WHERE p.correo = c.correo AND p.sector = 'fotografos' AND p.estado IN ('publicado','activo') AND p.slug <> '' ORDER BY p.id LIMIT 1)";
const DIAS_SESION = 30;

function es_local(): bool {
  return in_array($_SERVER['SERVER_NAME'] ?? '', ['localhost', '127.0.0.1'], true);
}

function url_base(): string {
  if (es_local()) return 'http://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
  return 'https://' . DOMINIO_HD;
}

// Las peticiones que cambian algo solo se aceptan desde el propio sitio.
function exigir_post(): void {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false, 'error' => 'metodo']);
  if (!es_local() && !in_array($_SERVER['HTTP_ORIGIN'] ?? '', ORIGENES_OK, true)) responder(403, ['ok' => false, 'error' => 'origen']);
}

function cuerpo_json(int $max = 50000): array {
  $d = json_decode((string)file_get_contents('php://input', false, null, 0, $max), true);
  return is_array($d) ? $d : [];
}

function exigir_db(): PDO {
  $pdo = db();
  if (!$pdo) responder(503, ['ok' => false, 'error' => 'base']);
  return $pdo;
}

function crear_sesion(PDO $pdo, int $cliente): void {
  $codigo = bin2hex(random_bytes(32));
  $vence = time() + DIAS_SESION * 86400;
  $pdo->prepare('INSERT INTO sesiones (cliente_id, hash, vence) VALUES (?, ?, ?)')->execute([$cliente, hash('sha256', $codigo), date('Y-m-d H:i:s', $vence)]);
  setcookie(COOKIE, $codigo, ['expires' => $vence, 'path' => '/', 'secure' => !es_local(), 'httponly' => true, 'samesite' => 'Lax']);
  marca_sesion(true);
}

// Pista visible para el navegador («hay sesión», sin el código): así la campanita solo consulta avisos a quien entró,
// en lugar de hacer una llamada en cada visita de cualquiera. No da acceso a nada.
const COOKIE_HAY = 'wm_hay';
function marca_sesion(bool $hay): void {
  if (headers_sent() || $hay === isset($_COOKIE[COOKIE_HAY])) return;
  setcookie(COOKIE_HAY, $hay ? '1' : '', ['expires' => $hay ? time() + DIAS_SESION * 86400 : 1, 'path' => '/', 'secure' => !es_local(), 'httponly' => false, 'samesite' => 'Lax']);
}

// Cualquier persona registrada con sesión abierta (comunidad, registros en revisión o clientes), o null.
function miembro_actual(PDO $pdo): ?array {
  $codigo = $_COOKIE[COOKIE] ?? '';
  if (!is_string($codigo) || !preg_match('/^[a-f0-9]{64}$/', $codigo)) return null;
  $q = $pdo->prepare('SELECT c.* FROM sesiones s JOIN clientes c ON c.id = s.cliente_id WHERE s.hash = ? AND s.vence > NOW()');
  $q->execute([hash('sha256', $codigo)]);
  $c = $q->fetch();
  marca_sesion($c && $c['estado'] !== 'cancelado');
  if (!$c || $c['estado'] === 'cancelado') return null;
  $p = persona_de($pdo, $c);
  // Un miembro de comunidad dado de baja no entra; un fotógrafo que canceló su plan sigue siendo miembro.
  return $p['sector'] === 'comunidad' && $p['estado'] === 'cancelado' ? null : $p;
}

// La persona detrás de un registro: en Hora Dorada es su primer registro con ese correo (comunidad, fotógrafo o espacio).
// Ahí viven su perfil, sus ligas y lo que aporta a la comunidad; su página y su espacio son registros aparte.
function persona_de(PDO $pdo, array $c): array {
  if (!in_array($c['sector'], SECTORES_HD, true)) return $c;
  $q = $pdo->prepare("SELECT * FROM clientes WHERE correo = ? AND sector IN ('" . implode("','", SECTORES_HD) . "') ORDER BY id LIMIT 1");
  $q->execute([$c['correo']]);
  return $q->fetch() ?: $c;
}

// Sus registros de Hora Dorada por sector (comunidad, fotografos, locaciones).
function registros_de(PDO $pdo, string $correo): array {
  $q = $pdo->prepare("SELECT * FROM clientes WHERE correo = ? AND sector IN ('" . implode("','", SECTORES_HD) . "') ORDER BY id");
  $q->execute([$correo]);
  $r = [];
  foreach ($q->fetchAll() as $c) $r[$c['sector']] = $c;
  return $r;
}

function tiene_panel(array $c): bool {
  return $c['sector'] === 'fotografos' && in_array($c['estado'], ESTADOS_PANEL, true);
}

// Registro de fotógrafo con panel de su página abierto de quien tiene sesión, o null.
function cliente_actual(PDO $pdo): ?array {
  $m = miembro_actual($pdo);
  if (!$m) return null;
  $f = registros_de($pdo, (string)$m['correo'])['fotografos'] ?? ($m['sector'] === 'fotografos' ? $m : null);
  return $f && tiene_panel($f) ? $f : null;
}

function exigir_miembro(PDO $pdo): array {
  $c = miembro_actual($pdo);
  if (!$c) responder(401, ['ok' => false, 'error' => 'sesion']);
  return $c;
}

function exigir_cliente(PDO $pdo): array {
  $c = cliente_actual($pdo);
  if (!$c) responder(401, ['ok' => false, 'error' => 'sesion']);
  return $c;
}

function cerrar_sesion(PDO $pdo): void {
  $codigo = $_COOKIE[COOKIE] ?? '';
  if (is_string($codigo)) $pdo->prepare('DELETE FROM sesiones WHERE hash = ?')->execute([hash('sha256', $codigo)]);
  setcookie(COOKIE, '', ['expires' => 1, 'path' => '/', 'secure' => !es_local(), 'httponly' => true, 'samesite' => 'Lax']);
  marca_sesion(false);
}

function enviar_correo(string $para, string $asunto, string $texto, string $responderA = ''): bool {
  $remitente = 'no-responder@' . DOMINIO_HD;
  $cab = ['From: Hora Dorada <' . $remitente . '>', 'Content-Type: text/plain; charset=UTF-8'];
  if ($responderA) $cab[] = 'Reply-To: ' . str_replace(["\r", "\n"], '', $responderA);
  if (es_local()) { // En local no hay servidor de correo: se deja en un archivo.
    @file_put_contents(dir_datos() . '/correos-local.txt', "PARA: $para\nASUNTO: $asunto\n$texto\n---\n", FILE_APPEND);
    return true;
  }
  return @mail($para, '=?UTF-8?B?' . base64_encode($asunto) . '?=', $texto, implode("\r\n", $cab), '-f' . $remitente);
}

function dir_fotos(int $cliente): string {
  $d = dir_datos() . '/fotos/' . $cliente;
  if (!is_dir($d)) @mkdir($d, 0700, true);
  return $d;
}

// Datos públicos del perfil a partir del registro del cliente.
function perfil(array $c): array {
  $d = json_decode((string)($c['datos'] ?? ''), true) ?: [];
  $campos = ['nombre', 'especialidad', 'ciudad', 'frase', 'descripcion', 'precio', 'anticipo', 'instagram', 'whatsapp', 'plantilla', 'venta', 'margen', 'listo', 'ocultos'];
  $p = [];
  foreach ($campos as $k) $p[$k] = (string)($d[$k] ?? '');
  $p['nombre'] = $p['nombre'] ?: (string)($c['nombre'] ?? '');
  $p['slug'] = (string)($c['slug'] ?? '');
  return $p;
}

function fotos_de(PDO $pdo, int $cliente): array {
  $q = $pdo->prepare('SELECT id, album_id, archivo, ancho, alto, portada FROM fotos WHERE cliente_id = ? ORDER BY orden, id');
  $q->execute([$cliente]);
  return array_map(fn($f) => [
    'id' => (int)$f['id'], 'album' => $f['album_id'] === null ? null : (int)$f['album_id'],
    'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'], 'portada' => (bool)$f['portada'],
    'url' => '/api/foto.php?f=' . $f['archivo'], 'mini' => '/api/foto.php?f=' . $f['archivo'] . '&t=1',
  ], $q->fetchAll());
}

function albumes_de(PDO $pdo, int $cliente): array {
  $q = $pdo->prepare('SELECT id, nombre FROM albumes WHERE cliente_id = ? ORDER BY orden, id');
  $q->execute([$cliente]);
  return array_map(fn($a) => ['id' => (int)$a['id'], 'nombre' => $a['nombre']], $q->fetchAll());
}

// ---------- Reservas ----------

const ESTADOS_RESERVA = ['nueva', 'confirmada', 'rechazada', 'cancelada'];

// Límite simple por IP (resumen que cambia cada día) y por hora, en un archivo privado.
function limite_ip(string $clave, int $max): bool {
  $archivo = dir_datos() . "/limite-$clave.json";
  $ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('Y-m-d'));
  $hora = date('YmdH');
  $mapa = is_file($archivo) ? (json_decode((string)file_get_contents($archivo), true) ?: []) : [];
  $mapa = array_filter($mapa, fn($x) => ($x['h'] ?? '') === $hora);
  $n = ($mapa[$ip]['n'] ?? 0) + 1;
  $mapa[$ip] = ['h' => $hora, 'n' => $n];
  @file_put_contents($archivo, json_encode($mapa), LOCK_EX);
  return $n <= $max;
}

// Ficha para formularios públicos: marca de tiempo firmada con un secreto que vive solo en el servidor.
// Un robot que hace POST directo no la trae; uno que la pide y envía al instante tampoco pasa (mínimo de segundos).
function secreto_servidor(): string {
  $f = dir_datos() . '/secreto-formularios.txt';
  $s = is_file($f) ? trim((string)file_get_contents($f)) : '';
  if (strlen($s) < 64) { $s = bin2hex(random_bytes(32)); @file_put_contents($f, $s, LOCK_EX); @chmod($f, 0600); }
  return $s;
}
function ficha_formulario(string $uso): string {
  $t = (string)time();
  return $t . '.' . hash_hmac('sha256', "$uso|$t", secreto_servidor());
}
function ficha_valida(string $uso, string $ficha, int $min = 5, int $max = 7200): bool {
  [$t, $firma] = array_pad(explode('.', $ficha, 2), 2, '');
  if (!ctype_digit($t) || !hash_equals(hash_hmac('sha256', "$uso|$t", secreto_servidor()), $firma)) return false;
  $edad = time() - (int)$t;
  return $edad >= $min && $edad <= $max;
}

// Locaciones publicadas (las genera la compilación en /locaciones.json).
function locaciones(): array {
  static $l = null;
  if ($l === null) {
    $l = [];
    foreach (json_decode((string)@file_get_contents(raiz_publica() . '/locaciones.json'), true) ?: [] as $x) $l[$x['slug']] = $x;
  }
  return $l;
}

function fecha_larga(string $ymd): string {
  $meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  [$a, $m, $d] = array_map('intval', explode('-', $ymd));
  return "$d de {$meses[$m - 1]} de $a";
}

function texto_reserva(array $r): string {
  $l = [];
  $l[] = 'Fecha: ' . fecha_larga($r['fecha']) . ', ' . $r['hora'] . ' (' . $r['horas'] . ' h)';
  if (!empty($r['sesion'])) $l[] = 'Sesión: ' . $r['sesion'];
  if (!empty($r['personas'])) $l[] = 'Personas: ' . $r['personas'];
  if (!empty($r['total'])) $l[] = 'Total estimado: $' . number_format((int)$r['total']) . ' MXN';
  $l[] = 'Nombre: ' . $r['nombre'];
  $l[] = 'Correo: ' . $r['correo'];
  if (!empty($r['whatsapp'])) $l[] = 'WhatsApp: ' . $r['whatsapp'];
  if (!empty($r['mensaje'])) $l[] = "Mensaje:\n" . $r['mensaje'];
  return implode("\n", $l);
}

// Cambia el estado de una reserva y le avisa por correo a quien la pidió.
function responder_reserva(PDO $pdo, array $r, string $estado, string $mensaje, string $quien): array {
  $mensaje = mb_substr(trim(strip_tags($mensaje)), 0, 1000);
  $pdo->prepare('UPDATE reservas SET estado = ?, respuesta = ? WHERE id = ?')->execute([$estado, $mensaje ?: null, $r['id']]);
  $que = $r['tipo'] === 'locacion' ? (locaciones()[$r['locacion']]['name'] ?? $r['locacion']) : 'tu sesión con ' . $quien;
  $titulos = ['confirmada' => 'Reserva confirmada', 'rechazada' => 'No hay disponibilidad', 'cancelada' => 'Reserva cancelada'];
  if (isset($titulos[$estado])) {
    $cuerpo = "Hola, {$r['nombre']}.\n\n";
    $cuerpo .= match ($estado) {
      'confirmada' => "Tu solicitud para $que quedó confirmada. Te contactamos para apartar con el anticipo.",
      'rechazada' => "Por ahora no hay disponibilidad para $que en la fecha que pediste. Puedes pedir otra fecha.",
      default => "Tu reserva para $que quedó cancelada.",
    };
    if ($mensaje) $cuerpo .= "\n\nMensaje:\n$mensaje";
    $cuerpo .= "\n\n" . texto_reserva($r) . "\n\nHora Dorada";
    enviar_correo($r['correo'], $titulos[$estado] . ' · ' . fecha_larga($r['fecha']), $cuerpo);
  }
  evento($pdo, $r['cliente_id'] ? (int)$r['cliente_id'] : null, 'reserva_' . $estado, '#' . $r['id']);
  $r['estado'] = $estado;
  $r['respuesta'] = $mensaje;
  return $r;
}

// ---------- Backoffice ----------

const COOKIE_ADMIN = 'wm_admin';
const ESTADOS = ['nuevo', 'contactado', 'pago', 'configurando', 'publicado', 'activo', 'cancelado'];

// Correos con acceso al backoffice: 'admins' en config.php, o el de contacto.
function admins(): array {
  return array_map('mb_strtolower', (array)(config()['admins'] ?? ['contacto@wiseminds.mx']));
}

// A dónde llegan los avisos internos (spot nuevo, reserva, algo por revisar): al primer admin.
function correo_equipo(): string {
  return admins()[0];
}

// ── Equipo del backoffice ──
// Dueños: los correos de 'admins' en config.php. Son admins siempre y los únicos que dan de alta o quitan a otros.
// Los demás viven en la tabla equipo, con rol admin o moderador. El moderador revisa, aprueba, da de alta y edita spots y rutas,
// y puede ocultar, pero no borra nada ni toca clientes, reservas, portada, guías ni calendario.
// Cada quien se liga a su perfil de la comunidad (clientes) para que lo que sube salga con su autoría.
const ROLES_EQUIPO = ['admin', 'moderador'];

// Perfil de la comunidad con ese correo (el de fotógrafo, si tiene varios registros).
function perfil_por_correo(PDO $pdo, string $correo): ?int {
  $q = $pdo->prepare("SELECT id FROM clientes WHERE correo = ? ORDER BY sector = 'fotografos' DESC, id LIMIT 1");
  $q->execute([mb_strtolower($correo)]);
  $id = $q->fetchColumn();
  return $id ? (int)$id : null;
}

// Quién es ese correo en el equipo: [correo, rol, dueno, cliente_id] o null si no tiene acceso.
function miembro_equipo(PDO $pdo, string $correo): ?array {
  $correo = mb_strtolower($correo);
  $q = $pdo->prepare('SELECT * FROM equipo WHERE correo = ?');
  $q->execute([$correo]);
  $e = $q->fetch() ?: null;
  $dueno = in_array($correo, admins(), true);
  if (!$dueno && (!$e || !$e['activo'])) return null;
  $perfil = $e && $e['cliente_id'] ? (int)$e['cliente_id'] : perfil_por_correo($pdo, $correo);
  return ['correo' => $correo, 'rol' => $dueno ? 'admin' : (string)$e['rol'], 'dueno' => $dueno, 'cliente_id' => $perfil];
}

function equipo_actual(PDO $pdo): ?array {
  static $cache = [];
  $codigo = $_COOKIE[COOKIE_ADMIN] ?? '';
  if (!is_string($codigo) || !preg_match('/^[a-f0-9]{64}$/', $codigo)) return null;
  if (array_key_exists($codigo, $cache)) return $cache[$codigo];
  $q = $pdo->prepare("SELECT correo FROM admin_accesos WHERE hash = ? AND tipo = 'sesion' AND vence > NOW()");
  $q->execute([hash('sha256', $codigo)]);
  $correo = $q->fetchColumn();
  return $cache[$codigo] = $correo ? miembro_equipo($pdo, (string)$correo) : null;
}

// Cualquiera del equipo (admin o moderador): para vistas previas y lo que el moderador también puede hacer.
function admin_actual(PDO $pdo): ?string {
  return equipo_actual($pdo)['correo'] ?? null;
}

function exigir_equipo(PDO $pdo): array {
  $e = equipo_actual($pdo);
  if (!$e) responder(401, ['ok' => false, 'error' => 'sesion']);
  return $e;
}

// Solo admins (y dueños): lo que el moderador no puede hacer.
function exigir_admin(PDO $pdo): string {
  $e = exigir_equipo($pdo);
  if ($e['rol'] !== 'admin') responder(403, ['ok' => false, 'error' => 'permiso']);
  return $e['correo'];
}

// Deja constancia de lo que hizo alguien del equipo. A los dueños les llega un resumen de lo de los moderadores (cron/equipo.php).
function registrar_accion(PDO $pdo, array $yo, string $accion, string $detalle = ''): void {
  try {
    $pdo->prepare('INSERT INTO equipo_acciones (correo, rol, accion, detalle) VALUES (?,?,?,?)')
      ->execute([$yo['correo'], $yo['dueno'] ? 'dueno' : $yo['rol'], mb_substr($accion, 0, 40), mb_substr($detalle, 0, 400)]);
  } catch (Throwable) { /* la bitácora nunca debe tumbar la acción */ }
}

// Autor de lo que sube alguien del equipo: el perfil que eligió (de la comunidad) o, si no eligió, el suyo.
function autor_elegido(PDO $pdo, array $yo, $valor): ?int {
  if ($valor === 'ninguno') return null;
  $id = (int)$valor;
  if ($id > 0) {
    $q = $pdo->prepare('SELECT id FROM clientes WHERE id = ?');
    $q->execute([$id]);
    if ($q->fetchColumn()) return $id;
  }
  return $yo['cliente_id'];
}

// ---- Spots ----
const ENTIDADES = ['Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas'];
const CATEGORIAS = ['urbano', 'naturaleza', 'arte', 'arquitectura', 'playa', 'mirador', 'pueblo', 'otro'];
const LUCES = ['amanecer', 'manana', 'tarde', 'atardecer', 'noche', 'todo'];
const ACCESOS = ['libre', 'entrada', 'permiso'];

// México continental aproximado: sirve para descartar puntos fuera del país.
function en_mexico(float $lat, float $lng): bool {
  return $lat >= 14.3 && $lat <= 32.8 && $lng >= -118.6 && $lng <= -86.5;
}

function slug_de(string $texto): string {
  $t = mb_strtolower(trim($texto));
  $t = strtr($t, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']);
  $t = trim((string)preg_replace('/[^a-z0-9]+/', '-', $t), '-');
  return substr($t !== '' ? $t : 'spot', 0, 70);
}

const NOMBRE_FX = 'Hora Dorada';

// Rutas que ya usa el sitio bajo /spots/: un spot no puede llamarse así.
const SLUGS_RESERVADOS = ['agregar', 'ficha', 'en', 'tipo', 'top'];

// Cambia la dirección de un spot a la de su nombre actual: la vieja queda redirigiendo y las rutas que lo usan se actualizan.
function renombrar_slug_spot(PDO $pdo, array $s): string {
  $viejo = (string)$s['slug'];
  if (slug_de((string)$s['nombre']) === preg_replace('/-\\d+$/', '', $viejo)) return $viejo;
  $nuevo = slug_libre($pdo, (string)$s['nombre']);
  $pdo->prepare('UPDATE spots SET slug = ? WHERE id = ?')->execute([$nuevo, $s['id']]);
  $pdo->prepare('INSERT INTO spot_slugs (slug, spot_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE spot_id = VALUES(spot_id)')->execute([$viejo, $s['id']]);
  $pdo->prepare('DELETE FROM spot_slugs WHERE slug = ?')->execute([$nuevo]);
  // Las paradas de las rutas guardan el spot por su slug.
  $buscar = '"spot":' . json_encode($viejo); $poner = '"spot":' . json_encode($nuevo);
  foreach (['rutas_curadas' => ['paradas'], 'rutas_usuario' => ['paradas', 'aprobada']] as $t => $cols) foreach ($cols as $c) {
    $pdo->prepare("UPDATE $t SET $c = REPLACE($c, ?, ?) WHERE $c LIKE ?")->execute([$buscar, $poner, '%' . $buscar . '%']);
    $pdo->prepare("UPDATE $t SET $c = REPLACE($c, ?, ?) WHERE $c LIKE ?")->execute([str_replace(':', ': ', $buscar), str_replace(':', ': ', $poner), '%' . str_replace(':', ': ', $buscar) . '%']);
  }
  return $nuevo;
}

function slug_libre(PDO $pdo, string $nombre): string {
  $base = slug_de($nombre);
  if (in_array($base, SLUGS_RESERVADOS, true)) $base .= '-spot';
  // Tampoco una dirección vieja (de un spot al que se le cambió): esa sigue redirigiendo a su spot.
  $q = $pdo->prepare('SELECT (SELECT COUNT(*) FROM spots WHERE slug = ?) + (SELECT COUNT(*) FROM spot_slugs WHERE slug = ?)');
  for ($i = 1; ; $i++) {
    $s = $i === 1 ? $base : "$base-$i";
    $q->execute([$s, $s]);
    if ((int)$q->fetchColumn() === 0) return $s;
  }
}

const SQL_FOTO_SPOT = 'SELECT f.id, f.spot_id, f.archivo, f.ancho, f.alto, f.estado, f.cliente_id, f.credito, f.orden, f.principal, f.encuadre, c.nombre AS autor, c.datos, c.slug AS autor_slug, c.estado AS autor_estado, c.sector AS autor_sector, ' . SQL_PAGINA . ' AS pagina_slug,
  sp.anonimo AS spot_anonimo, sp.cliente_id AS spot_autor
  FROM spot_fotos f LEFT JOIN clientes c ON c.id = f.cliente_id LEFT JOIN spots sp ON sp.id = f.spot_id';
// La principal va primero; las demás se agrupan por persona (en el orden en que llegó cada quien) y dentro, en el orden que cada quien eligió.
// Si nadie eligió la principal, primero la de quien tiene más nivel (puntos).
const ORDEN_FOTOS_SPOT = ' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, (SELECT MIN(f2.id) FROM spot_fotos f2 WHERE f2.spot_id = f.spot_id AND f2.cliente_id <=> f.cliente_id AND f2.credito <=> f.credito), f.orden, f.id';
const ANONIMO = 'Un miembro de la comunidad';

// $real: el admin (y la propia persona) ven el nombre real aunque sea anónimo.
function foto_spot(array $f, bool $real = false): array {
  // Si su autor pidió firma, la dirección cambia con el texto de la firma (las fotos se guardan en caché un año).
  $v = '';
  if (!empty($f['cliente_id']) && empty($f['credito']) && ($pdo = db())) {
    $d = json_decode((string)($f['datos'] ?? ''), true) ?: [];
    $firma = firma_de($d, (string)($d['nombre'] ?? '') ?: (string)($f['autor'] ?? ''), (int)$f['cliente_id'], $pdo);
    if ($firma !== '' && !(!empty($f['spot_anonimo']) && (int)$f['cliente_id'] === (int)($f['spot_autor'] ?? 0))) $v = '&v=' . substr(md5($firma . FIRMA_SITIO), 0, 8);
  }
  return [
    'id' => (int)$f['id'], 'url' => '/api/spot-foto.php?f=' . $f['archivo'] . $v, 'mini' => mini_spot($f['archivo'], $f['encuadre'] ?? null, $v),
    'encuadre' => $f['encuadre'] ?? null, 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'], 'estado' => $f['estado'], 'autor' => autor_de($f, $real),
    'principal' => !empty($f['principal']),
  ];
}

// Fotos de un spot: aprobadas; con $todas, también las pendientes (para el admin y el autor). Nunca las rechazadas.
function fotos_spot(PDO $pdo, int $spot, bool $todas = false, bool $real = false): array {
  $q = $pdo->prepare(SQL_FOTO_SPOT . ' WHERE f.spot_id = ?' . ($todas ? " AND f.estado <> 'rechazada'" : " AND f.estado = 'publicada'") . ORDEN_FOTOS_SPOT);
  $q->execute([$spot]);
  return array_map(fn($f) => foto_spot($f, $real), $q->fetchAll());
}

// Quién subió algo (cada foto conserva su autor). Si es fotógrafo con página publicada, liga a su página.
// Si el spot es anónimo, ni el spot ni las fotos de quien lo compartió muestran su nombre en el sitio.
function autor_de(array $f, bool $real = false): array {
  if (!empty($f['credito'])) return ['nombre' => (string)$f['credito'], 'url' => ''];
  if (empty($f['cliente_id'])) return ['nombre' => 'Hora Dorada', 'url' => ''];
  $anonimo = !empty($f['anonimo']) || (!empty($f['spot_anonimo']) && (int)$f['cliente_id'] === (int)($f['spot_autor'] ?? 0));
  if ($anonimo && !$real) return ['nombre' => ANONIMO, 'url' => ''];
  $d = json_decode((string)($f['datos'] ?? ''), true) ?: [];
  $nombre = (string)($d['nombre'] ?? '') ?: (string)($f['autor'] ?? 'Fotógrafo');
  if ($anonimo) return ['nombre' => "$nombre (anónimo)", 'url' => ''];
  // Su página de fotógrafo (si la tiene publicada) o su perfil de comunidad; y su primera liga verificada (Instagram, web…).
  $pagina = !empty($f['pagina_slug']) ? '/f/' . $f['pagina_slug'] . '/' : '';
  $url = $pagina ?: (!empty($f['autor_slug']) ? '/comunidad/' . $f['autor_slug'] . '/' : '');
  $pdo = db();
  $red = $pdo ? (ligas_de($pdo, (int)$f['cliente_id'])[0] ?? null) : null;
  return ['nombre' => $nombre, 'url' => $url, 'red' => $red ? ['id' => $red['id'], 'url' => $red['url'], 'etiqueta' => $red['etiqueta'], 'tipo' => $red['tipo']] : null];
}

function spot_publico(array $s): array {
  return [
    'id' => (int)$s['id'], 'slug' => $s['slug'], 'nombre' => $s['nombre'], 'estado' => $s['estado'],
    'pinAprox' => !empty($s['pin_aprox']),
    'lat' => $s['lat'] !== null ? (float)$s['lat'] : null, 'lng' => $s['lng'] !== null ? (float)$s['lng'] : null,
    'ciudad' => (string)$s['ciudad'], 'entidad' => (string)$s['entidad'], 'categoria' => (string)$s['categoria'],
    'luz' => (string)$s['luz'], 'acceso' => (string)$s['acceso'], 'costo' => (string)$s['costo'], 'descripcion' => (string)$s['descripcion'],
    'anonimo' => !empty($s['anonimo']), 'destacado' => !empty($s['destacado']),
  ];
}

// ── Spot de la semana: se elige solo, rotando el criterio cada semana y sin repetir spots de las últimas 8 ──
const CRITERIOS_SEMANA = [
  'vistas' => ['El más visitado de la semana', "(SELECT COALESCE(SUM(v.n),0) FROM spot_vistas v WHERE v.spot_id = s.id AND v.dia >= CURDATE() - INTERVAL 7 DAY)"],
  'fui' => ['Al que más fotógrafos han ido', "(SELECT COUNT(*) FROM spot_marcas m WHERE m.spot_id = s.id AND m.tipo = 'fui')"],
  'fotos' => ['El que tiene más fotos', "(SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada')"],
  'quiero' => ['Al que más quieren ir', "(SELECT COUNT(*) FROM spot_marcas m WHERE m.spot_id = s.id AND m.tipo = 'quiero')"],
  'nuevo' => ['El nuevo más fotografiado', "(SELECT COUNT(*) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' AND s.creado >= NOW() - INTERVAL 45 DAY)"],
];

function spot_de_la_semana(PDO $pdo): ?array {
  $semana = date('o-\WW');
  $q = $pdo->prepare('SELECT spot_id, criterio FROM spot_semana WHERE semana = ?');
  $q->execute([$semana]);
  $r = $q->fetch();
  if (!$r) {
    $claves = array_keys(CRITERIOS_SEMANA);
    $n = count($claves);
    $inicio = (int)date('W') % $n;
    $recientes = "SELECT spot_id FROM spot_semana WHERE semana >= " . $pdo->quote(date('o-\WW', strtotime('-8 weeks')));
    // Prueba el criterio de esta semana; si nadie tiene puntos en él (ej. sin visitas aún), pasa al siguiente.
    for ($i = 0; $i < $n && !$r; $i++) {
      $c = $claves[($inicio + $i) % $n];
      $puntos = CRITERIOS_SEMANA[$c][1];
      $fila = $pdo->query("SELECT s.id, $puntos AS p FROM spots s WHERE s.estado = 'publicado' AND s.lat IS NOT NULL
        AND EXISTS (SELECT 1 FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada') AND s.id NOT IN ($recientes)
        ORDER BY p DESC, s.id DESC LIMIT 1")->fetch();
      if ($fila && (int)$fila['p'] > 0) $r = ['spot_id' => (int)$fila['id'], 'criterio' => $c];
    }
    if (!$r) return null;
    $pdo->prepare('INSERT IGNORE INTO spot_semana (semana, spot_id, criterio) VALUES (?, ?, ?)')->execute([$semana, $r['spot_id'], $r['criterio']]);
  }
  return ['id' => (int)$r['spot_id'], 'criterio' => $r['criterio'], 'texto' => CRITERIOS_SEMANA[$r['criterio']][0] ?? 'Spot de la semana'];
}

function es_robot(): bool {
  return (bool)preg_match('/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless/i', (string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
}

function contar_vista(PDO $pdo, int $spot): void {
  if (es_robot()) return;
  $pdo->prepare('INSERT INTO spot_vistas (spot_id, dia, n) VALUES (?, CURDATE(), 1) ON DUPLICATE KEY UPDATE n = n + 1')->execute([$spot]);
}

// Vistas de rutas: $clave = slug de la ruta curada o "u:codigo" de una ruta de la comunidad.
function contar_vista_ruta(PDO $pdo, string $clave): void {
  if (es_robot()) return;
  $pdo->prepare('INSERT INTO ruta_vistas (ruta, dia, n) VALUES (?, CURDATE(), 1) ON DUPLICATE KEY UPDATE n = n + 1')->execute([$clave]);
}

// Clave de una parada de ruta curada (para su foto): su spot o, si no tiene, el slug de su nombre. No cambia aunque se edite el nombre:
// se guarda en la parada al crearla.
function clave_parada(array $p): string {
  return (string)(($p['clave'] ?? '') ?: (($p['spot'] ?? '') ?: slug_de((string)($p['nombre'] ?? ''))));
}

// Rutas curadas: slug => [claves de parada]. Por omisión solo las publicadas; con $todas, también borradores y ocultas (para el equipo).
function rutas_curadas(bool $todas = false): array {
  static $cache = [];
  if (isset($cache[$todas])) return $cache[$todas];
  $pdo = db();
  if (!$pdo) return [];
  $r = [];
  foreach ($pdo->query('SELECT slug, paradas FROM rutas_curadas' . ($todas ? '' : " WHERE estado = 'publicada'") . ' ORDER BY orden, id') as $x) {
    $r[$x['slug']] = array_map('clave_parada', json_decode((string)$x['paradas'], true) ?: []);
  }
  return $cache[$todas] = $r;
}

// Una ruta curada por slug (solo publicada, salvo para el equipo).
function ruta_curada(PDO $pdo, string $slug, bool $todas = false): ?array {
  $q = $pdo->prepare('SELECT * FROM rutas_curadas WHERE slug = ?' . ($todas ? '' : " AND estado = 'publicada'"));
  $q->execute([$slug]);
  return $q->fetch() ?: null;
}

function ruta_curada_publica(array $r, bool $equipo = false): array {
  $x = [
    'slug' => $r['slug'], 'titulo' => $r['titulo'], 'lugar' => $r['lugar'], 'modo' => $r['modo'], 'resumen' => $r['resumen'],
    'cuando' => $r['cuando'], 'ojo' => $r['ojo'], 'paradas' => json_decode((string)$r['paradas'], true) ?: [],
  ];
  if ($equipo) $x['estado'] = $r['estado'];
  return $x;
}

// Fotos de ruta con su autor: perfil de la comunidad (liga a su página), crédito escrito o la marca. ruta => parada => foto.
function fotos_de_rutas(PDO $pdo, ?string $ruta = null, bool $soloPortadas = false): array {
  $sql = 'SELECT f.*, c.nombre AS autor, c.datos, c.slug AS autor_slug, ' . SQL_PAGINA . ' AS pagina_slug
    FROM ruta_fotos f LEFT JOIN clientes c ON c.id = f.cliente_id WHERE 1';
  $deSpot = $pdo->prepare(SQL_FOTO_SPOT . " WHERE f.id = ? AND f.estado = 'publicada'");
  $p = [];
  if ($ruta !== null) { $sql .= ' AND f.ruta = ?'; $p[] = $ruta; }
  if ($soloPortadas) $sql .= " AND f.parada = ''";
  $q = $pdo->prepare($sql);
  $q->execute($p);
  $r = [];
  foreach ($q->fetchAll() as $f) {
    // Portada que es una foto de spot (por referencia): sale con su dirección y su autor; si ya no está publicada, no hay portada.
    if ($f['spot_foto_id']) {
      $deSpot->execute([(int)$f['spot_foto_id']]);
      if (!($sf = $deSpot->fetch())) continue;
      $x = foto_spot($sf);
      $r[$f['ruta']][$f['parada']] = ['url' => $x['url'], 'credito' => $x['autor']['nombre'], 'autor_url' => $x['autor']['url'], 'cliente_id' => $sf['cliente_id'] ? (int)$sf['cliente_id'] : null,
        'texto' => (string)$sf['credito'], 'ancho' => (int)$sf['ancho'], 'alto' => (int)$sf['alto'], 'spotFotoId' => (int)$sf['id'], 'encuadre' => $sf['encuadre']];
      continue;
    }
    $a = autor_de($f);
    $r[$f['ruta']][$f['parada']] = ['url' => url_imagen('rutas', (string)$f['archivo']), 'credito' => $a['nombre'], 'autor_url' => $a['url'],
      'cliente_id' => $f['cliente_id'] ? (int)$f['cliente_id'] : null, 'texto' => (string)$f['credito'], 'ancho' => (int)$f['ancho'], 'alto' => (int)$f['alto'], 'encuadre' => $f['encuadre']];
  }
  return $r;
}

// La parada de una ruta curada por su clave (para saber si está ligada a un spot).
function parada_de_ruta(PDO $pdo, string $ruta, string $clave): ?array {
  $r = ruta_curada($pdo, $ruta, true);
  foreach (json_decode((string)($r['paradas'] ?? ''), true) ?: [] as $p) if (clave_parada($p) === $clave) return $p;
  return null;
}

// Marca una foto como la principal de su spot (y desmarca las demás).
function hacer_principal(PDO $pdo, int $spot, int $foto): void {
  $antes = $pdo->prepare('SELECT DISTINCT cliente_id FROM spot_fotos WHERE spot_id = ? AND (principal = 1 OR id = ?) AND cliente_id IS NOT NULL');
  $antes->execute([$spot, $foto]);
  $pdo->prepare('UPDATE spot_fotos SET principal = (id = ?) WHERE spot_id = ?')->execute([$foto, $spot]);
  // Ser la ★ suma puntos: se recalculan los de quien la gana y quien la deja (fuera de la migración, donde se recalcula todo al final).
  if (function_exists('guardar_puntos') && $pdo->query("SHOW COLUMNS FROM clientes LIKE 'puntos'")->fetch()) foreach ($antes->fetchAll(PDO::FETCH_COLUMN) as $c) guardar_puntos($pdo, (int)$c);
}

// Fotos de los spots de una ruta curada, para que el equipo elija la principal: clave de parada => [fotos], la principal primero.
// Al público solo le llega la principal (publicada) de cada spot, con el autor como sale en el sitio.
function fotos_spots_de_ruta(PDO $pdo, array $ruta, bool $equipo = true): array {
  $out = [];
  $q = $pdo->prepare(SQL_FOTO_SPOT . " WHERE sp.slug = ? AND " . ($equipo ? "f.estado <> 'rechazada'" : "f.estado = 'publicada' AND sp.estado = 'publicado'") . ORDEN_FOTOS_SPOT . ($equipo ? '' : ' LIMIT 1'));
  foreach (json_decode((string)$ruta['paradas'], true) ?: [] as $p) {
    if (empty($p['spot'])) continue;
    $q->execute([(string)$p['spot']]);
    if (!$equipo) { $f = $q->fetch(); if ($f) $out[clave_parada($p)] = [foto_spot($f)]; continue; }
    $out[clave_parada($p)] = array_map(fn($f) => foto_spot($f, true) + ['spotId' => (int)$f['spot_id'], 'clienteId' => $f['cliente_id'] ? (int)$f['cliente_id'] : null, 'credito' => (string)$f['credito']], $q->fetchAll());
  }
  return $out;
}

// Da de alta como spot un lugar de ruta que aún no lo es, o lo liga al spot publicado que ya esté en ese punto. Devuelve su slug.
// Los datos salen de semilla/spots-paradas.json (por clave de parada) o, si no está ahí, del lugar de la ruta y la nota de la parada.
function spot_de_parada(PDO $pdo, array $p, string $lugar, ?int $autor): ?string {
  $lat = (float)($p['lat'] ?? 0); $lng = (float)($p['lng'] ?? 0);
  $q = $pdo->prepare("SELECT slug FROM spots WHERE estado = 'publicado' AND ABS(lat - ?) < 0.0003 AND ABS(lng - ?) < 0.0003 ORDER BY ABS(lat - ?) + ABS(lng - ?) LIMIT 1");
  $q->execute([$lat, $lng, $lat, $lng]);
  if ($ya = $q->fetchColumn()) return (string)$ya;
  // O el spot publicado con el mismo nombre en la misma zona (~2 km), aunque su pin no coincida exacto.
  $q = $pdo->prepare("SELECT slug FROM spots WHERE estado = 'publicado' AND slug = ? AND ABS(lat - ?) < 0.02 AND ABS(lng - ?) < 0.02");
  $q->execute([slug_de((string)($p['nombre'] ?? '')), $lat, $lng]);
  if ($ya = $q->fetchColumn()) return (string)$ya;
  static $sem = null;
  $sem ??= json_decode((string)@file_get_contents(dirname(__DIR__) . '/semilla/spots-paradas.json'), true) ?: [];
  $x = $sem[clave_parada($p)] ?? [];
  $partes = array_values(array_filter(array_map('trim', explode(',', $lugar))));
  $entidad = '';
  foreach ($partes as $pt) if (in_array($pt, ENTIDADES, true)) $entidad = $pt;
  [$n, $err] = leer_spot([
    'nombre' => $p['nombre'] ?? '', 'lat' => $lat, 'lng' => $lng, 'ciudad' => $x['ciudad'] ?? ($partes[0] ?? ''), 'entidad' => $x['entidad'] ?? $entidad,
    'categoria' => $x['categoria'] ?? 'otro', 'luz' => $x['luz'] ?? ($p['momento'] ?? 'todo'), 'acceso' => $x['acceso'] ?? '', 'costo' => $x['costo'] ?? '',
    'descripcion' => $x['descripcion'] ?? ($p['nota'] ?? ''),
  ], true);
  if ($err || $n['lat'] === null) return null;
  $slug = slug_libre($pdo, $n['nombre']);
  $pdo->prepare("INSERT INTO spots (slug, cliente_id, nombre, lat, lng, ciudad, entidad, categoria, luz, acceso, costo, descripcion, estado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'publicado')")
    ->execute([$slug, $autor, $n['nombre'], $n['lat'], $n['lng'], $n['ciudad'], $n['entidad'] ?: null, $n['categoria'] ?: null, $n['luz'] ?: null, $n['acceso'] ?: null, $n['costo'], $n['descripcion']]);
  return $slug;
}

// Liga a un spot cada parada de ruta curada que no tenga (creándolo si hace falta). La clave de la parada no cambia.
function paradas_a_spots(PDO $pdo, ?int $autor = null): int {
  $n = 0;
  foreach ($pdo->query('SELECT id, lugar, paradas FROM rutas_curadas')->fetchAll() as $r) {
    $ps = json_decode((string)$r['paradas'], true) ?: [];
    $cambio = false;
    foreach ($ps as &$p) {
      if (!empty($p['spot'])) continue;
      $p['clave'] = clave_parada($p);
      if ($slug = spot_de_parada($pdo, $p, (string)$r['lugar'], $autor)) { $p['spot'] = $slug; $cambio = true; $n++; }
    }
    unset($p);
    if ($cambio) $pdo->prepare('UPDATE rutas_curadas SET paradas = ? WHERE id = ?')->execute([json_encode($ps, JSON_UNESCAPED_UNICODE), $r['id']]);
  }
  return $n;
}

// Pasa a su spot las fotos que se subieron a paradas de ruta ligadas a un spot (y las deja como su principal), para que ruta y
// spot muestren la misma. Corre al migrar y cada vez que se guarda una ruta (una parada libre pudo ligarse a un spot).
function fotos_ruta_a_spots(PDO $pdo): int {
  $dir = dir_datos();
  if (!is_dir("$dir/spots")) @mkdir("$dir/spots", 0700, true);
  $spot = $pdo->prepare('SELECT id FROM spots WHERE slug = ?');
  $foto = $pdo->prepare('SELECT * FROM ruta_fotos WHERE ruta = ? AND parada = ?');
  $n = 0;
  foreach ($pdo->query('SELECT slug, paradas FROM rutas_curadas')->fetchAll() as $r) {
    foreach (json_decode((string)$r['paradas'], true) ?: [] as $p) {
      if (empty($p['spot'])) continue;
      $foto->execute([$r['slug'], clave_parada($p)]);
      $f = $foto->fetch();
      if (!$f) continue;
      $spot->execute([(string)$p['spot']]);
      $sid = (int)$spot->fetchColumn();
      $img = $sid ? @imagecreatefromstring((string)@file_get_contents("$dir/rutas/{$f['archivo']}")) : false;
      if (!$img) continue;
      $W = imagesx($img); $H = imagesy($img); $k = min(1, 2000 / max($W, $H));
      if ($k < 1) { $m = imagecreatetruecolor((int)round($W * $k), (int)round($H * $k)); imagecopyresampled($m, $img, 0, 0, 0, 0, imagesx($m), imagesy($m), $W, $H); $img = $m; }
      $nombre = bin2hex(random_bytes(12));
      if (!guardar_webp($img, "$dir/spots/$nombre") || !miniatura_spot($nombre, null)) continue;
      $pdo->prepare("INSERT INTO spot_fotos (spot_id, cliente_id, credito, archivo, ancho, alto, estado, orden) VALUES (?, ?, ?, ?, ?, ?, 'publicada', 0)")
        ->execute([$sid, $f['cliente_id'], $f['credito'] !== '' ? $f['credito'] : null, $nombre, imagesx($img), imagesy($img)]);
      hacer_principal($pdo, $sid, (int)$pdo->lastInsertId());
      $pdo->prepare('DELETE FROM ruta_fotos WHERE id = ?')->execute([$f['id']]);
      if (preg_match('/^[a-f0-9]{24}$/', (string)$f['archivo'])) @unlink("$dir/rutas/{$f['archivo']}");
      $n++;
    }
  }
  return $n;
}

// ── Puente hacia los fotógrafos: ligas verificadas, firma en sus fotos y perfil de comunidad ──
const TIPOS_LIGA = ['instagram' => 'Instagram', 'tiktok' => 'TikTok', 'behance' => 'Behance', 'facebook' => 'Facebook', 'youtube' => 'YouTube', 'web' => 'Sitio web'];
const HOSTS_LIGA = ['instagram' => 'instagram.com', 'tiktok' => 'tiktok.com', 'behance' => 'behance.net', 'facebook' => 'facebook.com', 'youtube' => 'youtube.com'];
const MAX_LIGAS = 5;

function slug_miembro_libre(PDO $pdo, string $nombre): string {
  $base = substr(slug_de($nombre), 0, 36) ?: 'miembro';
  if (in_array($base, ['perfil', 'spot'], true)) $base .= '-foto';
  $q = $pdo->prepare('SELECT COUNT(*) FROM clientes WHERE slug = ?');
  for ($i = 1; ; $i++) {
    $s = $i === 1 ? $base : "$base-$i";
    $q->execute([$s]);
    if ((int)$q->fetchColumn() === 0) return $s;
  }
}

// Todo miembro que aporta necesita dirección propia para su perfil de comunidad.
function asegurar_slug(PDO $pdo, array $c): string {
  if (!empty($c['slug'])) return (string)$c['slug'];
  $s = slug_miembro_libre($pdo, (string)(perfil($c)['nombre'] ?: strtok((string)$c['correo'], '@')));
  $pdo->prepare('UPDATE clientes SET slug = ? WHERE id = ?')->execute([$s, $c['id']]);
  return $s;
}

// Convierte lo que escribe la persona (@usuario, liga…) en una liga limpia. Devuelve [url, error].
function normalizar_liga(string $tipo, string $valor): array {
  $v = trim($valor);
  if (!isset(TIPOS_LIGA[$tipo]) || $v === '') return [null, 'liga'];
  if ($tipo !== 'web' && preg_match('/^@?([A-Za-z0-9._-]{2,40})$/', $v, $m)) {
    $pre = ['instagram' => 'https://www.instagram.com/', 'tiktok' => 'https://www.tiktok.com/@', 'behance' => 'https://www.behance.net/', 'facebook' => 'https://www.facebook.com/', 'youtube' => 'https://www.youtube.com/@'][$tipo];
    return [$pre . $m[1], null];
  }
  if (!preg_match('#^https?://#i', $v)) $v = 'https://' . $v;
  $u = parse_url($v);
  $host = strtolower((string)($u['host'] ?? ''));
  if (!$host || !str_contains($host, '.') || strlen($v) > 300 || !filter_var($v, FILTER_VALIDATE_URL)) return [null, 'liga'];
  if ($tipo !== 'web' && !str_ends_with($host, HOSTS_LIGA[$tipo])) return [null, 'red'];
  return [$v, null];
}

// Texto corto para mostrar una liga: @usuario en redes, el dominio en sitios web.
function etiqueta_liga(string $tipo, string $url): string {
  $u = parse_url($url);
  if ($tipo === 'web') return preg_replace('/^www\./', '', strtolower((string)($u['host'] ?? $url)));
  $p = trim((string)($u['path'] ?? ''), '/');
  return '@' . ltrim(explode('/', $p)[0] ?: $url, '@');
}

function ligas_de(PDO $pdo, int $cliente, bool $soloVerificadas = true): array {
  static $cache = [];
  $k = "$cliente-" . (int)$soloVerificadas;
  if (isset($cache[$k])) return $cache[$k];
  $q = $pdo->prepare('SELECT * FROM perfil_ligas WHERE cliente_id = ?' . ($soloVerificadas ? ' AND verificada IS NOT NULL' : '') . ' ORDER BY verificada IS NULL, id');
  $q->execute([$cliente]);
  return $cache[$k] = array_map(fn($l) => [
    'id' => (int)$l['id'], 'tipo' => $l['tipo'], 'red' => TIPOS_LIGA[$l['tipo']] ?? $l['tipo'], 'url' => $l['url'], 'etiqueta' => etiqueta_liga($l['tipo'], $l['url']),
    'verificada' => $l['verificada'] !== null,
  ] + ($soloVerificadas ? [] : ['codigo' => $l['codigo'], 'revisar' => (bool)$l['revisar'], 'clics' => (int)$l['clics']]), $q->fetchAll());
}

// Firma que la persona pidió poner en sus fotos («© Nombre · @usuario»), o '' si no la quiere.
function firma_de(array $datos, string $nombre, int $cliente, PDO $pdo): string {
  if (empty($datos['firma'])) return '';
  $ig = array_values(array_filter(ligas_de($pdo, $cliente), fn($l) => $l['tipo'] !== 'web'))[0]['etiqueta'] ?? '';
  return '© ' . $nombre . ($ig ? " · $ig" : '');
}

// Pone la firma abajo a la derecha, con sombra para que se lea en cualquier foto: el autor arriba y, más chico, de dónde
// salió (para que quien la descargue o la comparta sepa dónde verla). Devuelve la ruta del archivo firmado (en caché).
const FIRMA_SITIO = 'Hora Dorada · horadorada.mx';
function foto_firmada(string $ruta, string $firma): string {
  $dest = $ruta . '-f' . substr(md5($firma . FIRMA_SITIO), 0, 8);
  if (is_file($dest) && filemtime($dest) >= filemtime($ruta)) return $dest;
  $fuente = __DIR__ . '/firma.ttf';
  $img = @imagecreatefromstring((string)file_get_contents($ruta));
  if (!$img || !is_file($fuente)) return $ruta;
  $w = imagesx($img); $h = imagesy($img);
  $base = min($w, $h);
  $lineas = [[$firma, max(10, (int)round($base * 0.019)), 25], [FIRMA_SITIO, max(8, (int)round($base * 0.0135)), 45]];
  $margen = (int)round($base * 0.025);
  $y = $h - $margen;
  foreach (array_reverse($lineas) as [$texto, $tam, $alfa]) {
    $caja = imagettfbbox($tam, 0, $fuente, $texto);
    $x = max(6, $w - abs($caja[2] - $caja[0]) - $margen);
    imagettftext($img, $tam, 0, $x + 1, $y + 1, imagecolorallocatealpha($img, 0, 0, 0, 55), $fuente, $texto);
    imagettftext($img, $tam, 0, $x, $y, imagecolorallocatealpha($img, 255, 255, 255, $alfa), $fuente, $texto);
    $y -= (int)round($tam * 1.55);
  }
  imagewebp($img, $dest, 86);
  imagedestroy($img);
  return is_file($dest) ? $dest : $ruta;
}

// Descarga una página pública para verificar una liga. Solo http(s) a IPs públicas (nada interno), sin seguir
// redirecciones a otro sitio, hasta 1 MB y 8 s. Devuelve el HTML o null.
function descargar_publico(string $url, int $saltos = 3): ?string {
  if (!function_exists('curl_init')) return null;
  for ($i = 0; $i <= $saltos; $i++) {
    $u = parse_url($url);
    $host = strtolower((string)($u['host'] ?? ''));
    if (!in_array(strtolower((string)($u['scheme'] ?? '')), ['http', 'https'], true) || $host === '') return null;
    $ip = gethostbyname($host);
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return null;
    $puerto = (int)($u['port'] ?? (strtolower($u['scheme']) === 'https' ? 443 : 80));
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 8, CURLOPT_MAXFILESIZE => 1000000,
      CURLOPT_RESOLVE => ["$host:$puerto:$ip"], CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_USERAGENT => 'HoraDorada-verificacion/1.0']);
    $cuerpo = curl_exec($ch);
    $codigo = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $destino = (string)curl_getinfo($ch, CURLINFO_REDIRECT_URL);
    curl_close($ch);
    if ($codigo >= 300 && $codigo < 400 && $destino) {
      // Solo dentro del mismo sitio (con o sin www, http→https).
      $nuevo = strtolower((string)parse_url($destino, PHP_URL_HOST));
      if (preg_replace('/^www\./', '', $nuevo) !== preg_replace('/^www\./', '', $host)) return null;
      $url = $destino;
      continue;
    }
    return $codigo === 200 && is_string($cuerpo) ? substr($cuerpo, 0, 1000000) : null;
  }
  return null;
}

// Datos prácticos que la comunidad aporta de cada spot: campo => valores válidos (null = texto libre corto).
const DATOS_SPOT = [
  'acceso' => ACCESOS,
  'dron' => ['si', 'no', 'permiso'],
  'mejor_hora' => LUCES,
  'sigue' => ['abierto', 'restringido', 'cerrado'],
  'horario' => null,
];

// Lo que le falta a un spot para estar completo (los mismos mínimos que pide el alta): foto, tips de 40+ caracteres y acceso.
// La ubicación de una liga de Google es aproximada si solo trae la celda S2 (!1s0x…), sin coordenadas exactas.
function pin_aprox_de(?string $g): int { return $g && preg_match('/!1s0x/i', $g) && !preg_match('/!3d|@-?\d/', $g) ? 1 : 0; }

function faltan_spot(array $s, int $fotos): array {
  $f = [];
  if ($fotos < 1) $f[] = 'foto';
  if (mb_strlen(trim((string)($s['descripcion'] ?? ''))) < 40) $f[] = 'descripcion';
  if (!in_array((string)($s['acceso'] ?? ''), ACCESOS, true)) $f[] = 'acceso';
  return $f;
}

// Resumen de lo que dice la comunidad: por campo, el valor con más votos (o el texto más reciente) y cuántas personas opinaron.
function datos_spot(PDO $pdo, int $spot): array {
  $q = $pdo->prepare('SELECT campo, valor, COUNT(*) AS n, MAX(creado) AS ultimo FROM spot_datos WHERE spot_id = ? GROUP BY campo, valor ORDER BY campo, n DESC, ultimo DESC');
  $q->execute([$spot]);
  $r = [];
  foreach ($q->fetchAll() as $d) {
    if (!isset($r[$d['campo']])) $r[$d['campo']] = ['valor' => $d['valor'], 'votos' => (int)$d['n'], 'total' => 0, 'fecha' => substr((string)$d['ultimo'], 0, 10)];
    $r[$d['campo']]['total'] += (int)$d['n'];
  }
  return $r;
}

// Puntos de la comunidad: spots publicados (no anónimos), fotos aprobadas y spots en los que aportó datos (1 por spot, para que no se inflen). $desde limita a un periodo.
function top_comunidad(PDO $pdo, ?string $desde = null, int $limite = 20): array {
  $f = $desde ? ' AND x.creado >= ' . $pdo->quote($desde) : '';
  $sql = "SELECT c.id, c.nombre, c.datos, c.slug, c.estado, c.sector, " . SQL_PAGINA . " AS pagina_slug,
      (SELECT COUNT(*) FROM spots x WHERE x.cliente_id = c.id AND x.estado = 'publicado' AND x.anonimo = 0$f) AS spots,
      (SELECT COUNT(*) FROM spot_fotos x JOIN spots s ON s.id = x.spot_id WHERE x.cliente_id = c.id AND x.estado = 'publicada' AND s.estado = 'publicado'
         AND NOT (s.anonimo = 1 AND s.cliente_id = c.id)$f) AS fotos,
      (SELECT COUNT(DISTINCT x.spot_id) FROM spot_datos x WHERE x.cliente_id = c.id$f) AS datos
    FROM clientes c WHERE c.estado <> 'cancelado'
    HAVING spots + fotos + datos > 0 ORDER BY spots * 10 + fotos * 3 + datos DESC, c.id LIMIT " . (int)$limite;
  return array_map(function ($c) use ($pdo) {
    $d = json_decode((string)$c['datos'], true) ?: [];
    $url = $c['pagina_slug'] ? '/f/' . $c['pagina_slug'] . '/' : ($c['slug'] ? '/comunidad/' . $c['slug'] . '/' : '');
    return ['id' => (int)$c['id'], 'nombre' => (string)($d['nombre'] ?? '') ?: (string)$c['nombre'], 'url' => $url,
      'spots' => (int)$c['spots'], 'fotos' => (int)$c['fotos'], 'datos' => (int)$c['datos'],
      'puntos' => (int)$c['spots'] * 10 + (int)$c['fotos'] * 3 + (int)$c['datos'], 'insignias' => insignias($pdo, (int)$c['id'])];
  }, $pdo->query($sql)->fetchAll());
}

// Insignias que se ganan aportando (se calculan, no se guardan). Los spots anónimos no cuentan en lo público.
// Insignias que se ven en público (perfil y directorio): las ganadas del sistema de logros, más el nivel.
function insignias(PDO $pdo, int $cliente): array {
  $l = logros($pdo, $cliente);
  $r = [];
  foreach ($l['insignias'] as $x) if ($x['ganada']) $r[] = ['id' => $x['clave'], 'nombre' => $x['nombre'], 'detalle' => str_replace(['Tu primera', ' tuyos', ' tuyas', ' tuya', 'por tu liga', 'Contaste', 'Fuiste', 'tus tips'], ['Primera', '', '', '', 'por su liga', 'Contó', 'Fue', 'sus tips'], $x['pide'])];
  return $r;
}

// Valida los campos de un spot que manda un miembro o el admin. Devuelve [datos, error].
function leer_spot(array $d, bool $admin = false): array {
  $t = fn($k, $max) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
  $s = [
    'nombre' => $t('nombre', 120), 'ciudad' => $t('ciudad', 80), 'entidad' => $t('entidad', 40), 'categoria' => $t('categoria', 20),
    'luz' => $t('luz', 20), 'acceso' => $t('acceso', 20), 'costo' => $t('costo', 120), 'descripcion' => $t('descripcion', 2000),
  ];
  $lat = is_numeric($d['lat'] ?? null) ? (float)$d['lat'] : null;
  $lng = is_numeric($d['lng'] ?? null) ? (float)$d['lng'] : null;
  if (mb_strlen($s['nombre']) < 3) return [null, 'nombre'];
  if ($lat === null || $lng === null || !en_mexico($lat, $lng)) { if (!$admin) return [null, 'ubicacion']; $lat = $lng = null; }
  foreach (['entidad' => ENTIDADES, 'categoria' => CATEGORIAS, 'luz' => LUCES, 'acceso' => ACCESOS] as $k => $ok) {
    if ($s[$k] !== '' && !in_array($s[$k], $ok, true)) return [null, $k];
  }
  if (!$admin && ($s['entidad'] === '' || $s['categoria'] === '' || $s['acceso'] === '')) return [null, 'faltan'];
  if (!$admin && mb_strlen($s['descripcion']) < 40) return [null, 'descripcion'];
  $s['lat'] = $lat; $s['lng'] = $lng;
  return [$s, ''];
}

// Huella de una foto: la que calcula el navegador sobre el archivo original (sha-256) o, si no llega, la del archivo recibido.
function huella_foto(mixed $enviada, string $tmp): ?string {
  if (is_string($enviada) && preg_match('/^[a-f0-9]{64}$/', $enviada)) return $enviada;
  return is_file($tmp) ? hash_file('sha256', $tmp) : null;
}

// ¿Esa misma foto ya está en el spot (publicada o pendiente)?
function foto_repetida(PDO $pdo, int $spot, ?string $huella): bool {
  if (!$huella) return false;
  $q = $pdo->prepare("SELECT COUNT(*) FROM spot_fotos WHERE spot_id = ? AND huella = ? AND estado <> 'rechazada'");
  $q->execute([$spot, $huella]);
  return (int)$q->fetchColumn() > 0;
}

// Guarda una foto subida para un spot (re-codificada, sin EXIF). Devuelve [archivo, ancho, alto] o un error.
function guardar_foto_spot(array $f): array|string {
  if (($f['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) return 'archivo';
  $info = @getimagesize($f['tmp_name']);
  if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) return 'tipo';
  $img = @imagecreatefromstring((string)file_get_contents($f['tmp_name']));
  if (!$img) return 'imagen';
  $esc = function (GdImage $i, int $max): GdImage {
    $w = imagesx($i); $h = imagesy($i); $k = min(1, $max / max($w, $h));
    if ($k >= 1) return $i;
    $n = imagecreatetruecolor((int)round($w * $k), (int)round($h * $k));
    imagecopyresampled($n, $i, 0, 0, 0, 0, imagesx($n), imagesy($n), $w, $h);
    return $n;
  };
  $g = $esc($img, 2000);
  $nombre = bin2hex(random_bytes(12));
  $dir = dir_datos() . '/spots';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $ok = fn(GdImage $i, string $r) => function_exists('imagewebp') ? imagewebp($i, $r, 80) : imagejpeg($i, $r, 85);
  if (!$ok($g, "$dir/$nombre") || !$ok($esc($g, 640), "$dir/$nombre-t")) return 'guardar';
  return [$nombre, imagesx($g), imagesy($g)];
}

// Encuadre válido «x,y,z» (x, y entre 0 y 1; zoom entre 1 y 4) normalizado, o null.
function leer_encuadre(string $e): ?string {
  // «x,y,z» = centro del recorte y zoom; con «,d», «,b» o «,n» al final: foto completa con relleno (difuminado, blanco o negro).
  if (!preg_match('/^(0(?:\.\d+)?|1(?:\.0+)?),(0(?:\.\d+)?|1(?:\.0+)?),(\d(?:\.\d+)?)(?:,([dbn]))?$/', trim($e), $m)) return null;
  if (!empty($m[4])) return '0.5,0.5,1,' . $m[4];
  $z = max(1, min(4, (float)$m[3]));
  return round((float)$m[1], 4) . ',' . round((float)$m[2], 4) . ',' . round($z, 3);
}

// Recorte con proporción $razon (ancho/alto) centrado en el encuadre «x,y,z»; sin encuadre, al centro. Máximo $maxW de ancho.
function recortar_gd(GdImage $img, float $razon, ?string $encuadre, int $maxW): GdImage {
  $W = imagesx($img); $H = imagesy($img);
  $p = ($e = leer_encuadre((string)$encuadre)) ? explode(',', $e) : [0.5, 0.5, 1.0];
  if (isset($p[3])) return relleno_gd($img, $razon, $p[3], $maxW);
  [$x, $y, $z] = array_map('floatval', $p);
  [$w, $h] = $W / $H > $razon ? [$H * $razon, $H] : [$W, $W / $razon];
  $w /= $z; $h /= $z;
  $sx = max(0, min($W - $w, $x * $W - $w / 2)); $sy = max(0, min($H - $h, $y * $H - $h / 2));
  $tw = (int)min($maxW, round($w)); $th = (int)round($tw / $razon);
  $t = imagecreatetruecolor($tw, $th);
  imagecopyresampled($t, $img, 0, 0, (int)round($sx), (int)round($sy), $tw, $th, (int)round($w), (int)round($h));
  return $t;
}

// Foto completa dentro del marco; lo que sobra se rellena con la misma foto difuminada y oscurecida (d), blanco (b) o negro (n).
function relleno_gd(GdImage $img, float $razon, string $modo, int $maxW): GdImage {
  $W = imagesx($img); $H = imagesy($img);
  $tw = (int)min($maxW, max($W, round($H * $razon))); $th = (int)round($tw / $razon);
  $t = imagecreatetruecolor($tw, $th);
  if ($modo === 'd') {
    // Difuminado barato y parejo: se encoge mucho, se suaviza y se vuelve a estirar a cover.
    [$cw, $ch] = $W / $H > $razon ? [$H * $razon, $H] : [$W, $W / $razon];
    $chica = imagecreatetruecolor(24, (int)max(1, round(24 / $razon)));
    imagecopyresampled($chica, $img, 0, 0, (int)round(($W - $cw) / 2), (int)round(($H - $ch) / 2), imagesx($chica), imagesy($chica), (int)round($cw), (int)round($ch));
    // Se agranda en dos pasos con más suavizado en medio, para que no queden cuadros.
    $media = imagecreatetruecolor(160, (int)max(1, round(160 / $razon)));
    imagecopyresampled($media, $chica, 0, 0, 0, 0, imagesx($media), imagesy($media), imagesx($chica), imagesy($chica));
    for ($i = 0; $i < 12; $i++) imagefilter($media, IMG_FILTER_GAUSSIAN_BLUR);
    imagefilter($media, IMG_FILTER_BRIGHTNESS, -40);
    imagecopyresampled($t, $media, 0, 0, 0, 0, $tw, $th, imagesx($media), imagesy($media));
  } else imagefill($t, 0, 0, $modo === 'b' ? imagecolorallocate($t, 255, 255, 255) : imagecolorallocate($t, 14, 11, 9));
  $k = min($tw / $W, $th / $H);
  $dw = (int)round($W * $k); $dh = (int)round($H * $k);
  imagecopyresampled($t, $img, (int)(($tw - $dw) / 2), (int)(($th - $dh) / 2), 0, 0, $dw, $dh, $W, $H);
  return $t;
}

function guardar_webp(GdImage $i, string $ruta): bool {
  return function_exists('imagewebp') ? imagewebp($i, $ruta, 82) : imagejpeg($i, $ruta, 86);
}

// Rehace la miniatura de una foto: con encuadre, recorte 3:2 en ese punto; sin él, la foto completa reducida (como al subirla).
function miniatura_spot(string $archivo, ?string $encuadre): bool {
  $dir = dir_datos() . '/spots';
  $img = @imagecreatefromstring((string)@file_get_contents("$dir/$archivo"));
  if (!$img) return false;
  $W = imagesx($img); $H = imagesy($img);
  if ($encuadre && leer_encuadre($encuadre)) $t = recortar_gd($img, 1.5, $encuadre, 640);
  else {
    $k = min(1, 640 / max($W, $H));
    $t = imagecreatetruecolor((int)round($W * $k), (int)round($H * $k));
    imagecopyresampled($t, $img, 0, 0, 0, 0, imagesx($t), imagesy($t), $W, $H);
  }
  foreach (glob("$dir/$archivo-t-f*") ?: [] as $viejo) @unlink($viejo); // miniaturas con firma de la versión anterior
  return guardar_webp($t, "$dir/$archivo-t");
}

// Imágenes públicas que no son fotos de spots (foto de perfil, hero). Se re-codifican (sin EXIF) en dir_datos()/<carpeta>/.
const CARPETAS_IMG = ['venta', 'avatares', 'hero', 'rutas', 'guias', 'destacado', 'experiencias'];
function guardar_imagen(array $f, string $carpeta, int $max, ?float $razon = null, ?string $encuadre = null): array|string {
  if (!in_array($carpeta, CARPETAS_IMG, true)) return 'carpeta';
  if (($f['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) return 'archivo';
  $info = @getimagesize($f['tmp_name']);
  if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) return 'tipo';
  $img = @imagecreatefromstring((string)file_get_contents($f['tmp_name']));
  if (!$img) return 'imagen';
  if ($razon) $img = recortar_gd($img, $razon, $encuadre, $max);
  else {
    $W = imagesx($img); $H = imagesy($img); $k = min(1, $max / max($W, $H));
    if ($k < 1) { $n = imagecreatetruecolor((int)round($W * $k), (int)round($H * $k)); imagecopyresampled($n, $img, 0, 0, 0, 0, imagesx($n), imagesy($n), $W, $H); $img = $n; }
  }
  $dir = dir_datos() . "/$carpeta";
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $nombre = bin2hex(random_bytes(12));
  if (!guardar_webp($img, "$dir/$nombre")) return 'guardar';
  return [$nombre, imagesx($img), imagesy($img)];
}
// Spots favoritos de alguien, en el orden en que los eligió.
function favoritos_de(PDO $pdo, int $cliente): array {
  $q = $pdo->prepare("SELECT s.*, (SELECT CONCAT_WS('|', f.archivo, f.encuadre) FROM spot_fotos f WHERE f.spot_id = s.id AND f.estado = 'publicada' ORDER BY f.principal DESC, (SELECT COALESCE(MAX(cp.puntos), 0) FROM clientes cp WHERE cp.id = f.cliente_id) DESC, f.orden, f.id LIMIT 1) AS portada
    FROM spot_marcas m JOIN spots s ON s.id = m.spot_id WHERE m.cliente_id = ? AND m.tipo = 'favorito' AND s.estado = 'publicado' ORDER BY m.creado LIMIT " . MAX_FAVORITOS);
  $q->execute([$cliente]);
  return array_map(fn($s) => spot_publico($s) + ['mini' => mini_portada((string)$s['portada'])], $q->fetchAll());
}
// Foto del hero tal como la ve la portada. Las del sitio traen su ruta; las subidas, solo el nombre del archivo.
function hero_publica(array $h): array {
  return ['url' => str_starts_with((string)$h['archivo'], '/') ? (string)$h['archivo'] : url_imagen('hero', (string)$h['archivo']),
    'lugar' => (string)$h['lugar'], 'hora' => (string)$h['hora'], 'alt' => (string)$h['alt'], 'enfoque' => (string)$h['enfoque'],
    'spot' => (string)($h['spot'] ?? '')];
}
// Tarjeta de la página de Guías tal como la ve el sitio. Las del sitio traen su ruta; las subidas, solo el nombre del archivo.
const SECCIONES_GUIA = ['rutas', 'ciudades', 'sesiones', 'luz', 'antes', 'pronto'];
function guia_tarjeta(array $t, bool $equipo = false): array {
  $f = (string)$t['foto'];
  return ['id' => (int)$t['id'], 'seccion' => $t['seccion'], 'titulo' => $t['titulo'], 'texto' => $t['texto'], 'href' => $t['href'],
    'foto' => $f === '' ? '' : (str_starts_with($f, '/') ? $f : url_imagen('guias', $f)), 'lugar' => $t['lugar'], 'pronto' => (bool)$t['pronto']]
    + ($equipo ? ['visible' => (bool)$t['visible']] : []);
}
function url_imagen(string $carpeta, string $nombre): string {
  return '/api/img.php?c=' . $carpeta . '&f=' . $nombre;
}

// Tipos de sesión que alguien de la comunidad puede ofrecer (la etiqueta se muestra en su perfil y sirve de filtro).
const TIPOS_SESION = ['sociales', 'retrato', 'familia', 'pareja', 'maternidad', 'eventos', 'corporativo', 'publicidad', 'producto', 'moda', 'inmobiliaria', 'gastronomia'];
const MAX_FAVORITOS = 12;

// Miniatura de la portada que traen las consultas como «archivo|encuadre».
function mini_portada(string $p): string {
  if ($p === '') return '';
  [$a, $e] = array_pad(explode('|', $p, 2), 2, null);
  return mini_spot($a, $e);
}

// Dirección de la miniatura; cambia con el encuadre porque las fotos públicas se guardan en caché un año.
function mini_spot(string $archivo, ?string $encuadre = null, string $v = ''): string {
  // m=2: desde que las miniaturas van sin firma quemada (la dirección vieja sigue en caché con la firma recortada).
  return '/api/spot-foto.php?t=1&m=2&f=' . $archivo . $v . ($encuadre ? '&e=' . substr(md5($encuadre), 0, 6) : '');
}

// Coordenadas desde una liga de Google Maps (larga o corta). Sigue redirecciones solo dentro de Google.
function coords_de_google(string $url): ?array {
  $buscar = function (string $t): ?array {
    foreach (['/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/', '/@(-?\d+\.\d+),(-?\d+\.\d+)/', '/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/', '/center=(-?\d+\.\d+)%2C(-?\d+\.\d+)/'] as $re) {
      if (preg_match($re, $t, $m)) return [(float)$m[1], (float)$m[2]];
    }
    return null;
  };
  if ($c = $buscar($url)) return $c;
  if (!function_exists('curl_init')) return null;
  $permitido = fn(string $u) => (bool)preg_match('#^https://(maps\.app\.goo\.gl|goo\.gl|(www\.)?google\.com(\.mx)?|maps\.google\.com(\.mx)?)/#', $u);
  for ($i = 0; $i < 5 && $permitido($url); $i++) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 8, CURLOPT_MAXFILESIZE => 2000000,
      CURLOPT_HTTPHEADER => ['Accept-Language: es-MX'], CURLOPT_USERAGENT => 'Mozilla/5.0 (compatible; HoraDorada/1.0)']);
    $cuerpo = (string)curl_exec($ch);
    $destino = (string)curl_getinfo($ch, CURLINFO_REDIRECT_URL);
    curl_close($ch);
    if ($destino) { if ($c = $buscar($destino)) return $c; $url = $destino; continue; }
    return $buscar(substr($cuerpo, 0, 2000000));
  }
  return null;
}


// Manda un enlace de entrada (máximo 3 cada 15 minutos por persona).
function enviar_enlace(PDO $pdo, int $id, string $correo, string $intro = 'Entra a Hora Dorada con este enlace.', string $ir = ''): void {
  $r = $pdo->prepare('SELECT COUNT(*) FROM accesos WHERE cliente_id = ? AND creado > NOW() - INTERVAL 15 MINUTE');
  $r->execute([$id]);
  if ((int)$r->fetchColumn() >= 3) return;
  $codigo = bin2hex(random_bytes(32));
  $pdo->prepare('INSERT INTO accesos (cliente_id, hash, vence) VALUES (?, ?, NOW() + INTERVAL 15 MINUTE)')->execute([$id, hash('sha256', $codigo)]);
  $enlace = url_base() . '/api/entrar.php?t=' . $codigo . (in_array($ir, IR_PANEL, true) ? "&ir=$ir" : '');
  enviar_correo($correo, 'Tu enlace para entrar a Hora Dorada',
    "Hola:\n\n$intro Vence en 15 minutos y sirve una sola vez:\n\n$enlace\n\nPara volver después: horadorada.mx/panel\n\nSi no lo pediste, ignora este correo.\n\nHora Dorada");
  evento($pdo, $id, 'acceso_solicitado');
}

// ── Vender mis fotos ──
// Reglas del original: JPG de cámara, lado largo de 3000 px o más y 6 MP o más (alcanza para imprimir bien a 200 ppp).
const VENTA_MIN_LARGO = 3000;
const VENTA_MIN_MP = 6;
const VENTA_MAX_MB = 40;
const VENTA_PPP = 200;
const VENTA_DECLARACION = '1';

// Medida máxima que se puede imprimir con buena calidad (cm, a 200 ppp).
function venta_max_cm(int $w, int $h): array {
  return [(int)floor($w / VENTA_PPP * 2.54), (int)floor($h / VENTA_PPP * 2.54)];
}

// Lo que dice el archivo sobre quién y con qué lo tomó. Solo lectura: no prueba la autoría, pero ayuda a revisarla.
function venta_exif(string $ruta): array {
  $e = function_exists('exif_read_data') ? (@exif_read_data($ruta, 'IFD0,EXIF', true) ?: []) : [];
  $v = fn(string $sec, string $k) => trim((string)($e[$sec][$k] ?? ''));
  return array_filter([
    'camara' => trim($v('IFD0', 'Make') . ' ' . $v('IFD0', 'Model')),
    'fecha' => $v('EXIF', 'DateTimeOriginal'),
    'autor' => $v('IFD0', 'Artist'),
    'copyright' => $v('IFD0', 'Copyright'),
    'programa' => $v('IFD0', 'Software'),
    'serie' => $v('EXIF', 'BodySerialNumber'),
  ], fn($x) => $x !== '');
}

// ¿El nombre del EXIF se parece al de quien sube? (sin acentos, por palabras)
function venta_mismo_nombre(string $a, string $b): bool {
  $n = fn($x) => array_filter(preg_split('/[^a-z0-9]+/', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $x) ?: $x)) ?: [], fn($w) => strlen($w) > 2);
  return (bool)array_intersect($n($a), $n($b));
}

// El destacado de la portada tal como lo ve el sitio (null si no hay o está apagado).
function destacado_publico(PDO $pdo, bool $equipo = false): ?array {
  try { $d = $pdo->query('SELECT * FROM portada_destacado WHERE id = 1')->fetch(); } catch (Throwable) { return null; }
  if (!$d || (!$equipo && (!$d['activo'] || $d['titulo'] === ''))) return null;
  $f = (string)$d['foto'];
  return ['etiqueta' => $d['etiqueta'], 'titulo' => $d['titulo'], 'sub' => $d['sub'], 'texto' => $d['texto'],
    'foto' => $f === '' ? '' : (str_starts_with($f, '/') ? $f : url_imagen('destacado', $f)), 'enfoque' => $d['enfoque'],
    'href' => $d['href'], 'boton' => $d['boton'] ?: 'Ver más', 'ref' => ['tipo' => $d['ref_tipo'], 'id' => $d['ref_id']]]
    + ($equipo ? ['activo' => (bool)$d['activo'], 'actualizado' => $d['actualizado']] : []);
}

// Experiencias: tipos, niveles y la comisión de Hora Dorada.
const TIPOS_EXP = ['salida' => 'Salida fotográfica', 'taller' => 'Taller presencial', 'workshop' => 'Workshop', 'curso' => 'Curso en línea', 'otro' => 'Experiencia'];
const NIVELES_EXP = ['todos' => 'Para todos', 'principiante' => 'Principiante', 'intermedio' => 'Intermedio', 'avanzado' => 'Avanzado'];
function comision_exp(PDO $pdo): float {
  $v = (float)ajuste($pdo, 'comision_experiencias', '15');
  return max(0.0, min(50.0, $v));
}
// Fechas de una experiencia con lo que queda de cupo en cada una (solo las que no han pasado, salvo que se pidan todas).
function fechas_exp(PDO $pdo, array $e, bool $todas = false): array {
  $fs = json_decode((string)($e['fechas'] ?? ''), true) ?: [];
  $q = $pdo->prepare("SELECT fecha, hora, SUM(lugares) AS n FROM inscripciones WHERE experiencia_id = ? AND estado <> 'cancelada' GROUP BY fecha, hora");
  $q->execute([(int)$e['id']]);
  $ocup = [];
  foreach ($q->fetchAll() as $r) $ocup[$r['fecha'] . ' ' . $r['hora']] = (int)$r['n'];
  $hoy = date('Y-m-d');
  $out = [];
  foreach ($fs as $f) {
    if (!is_array($f) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($f['f'] ?? ''))) continue;
    if (!$todas && $f['f'] < $hoy) continue;
    $n = $ocup[$f['f'] . ' ' . ($f['h'] ?? '')] ?? 0;
    $out[] = ['fecha' => $f['f'], 'hora' => (string)($f['h'] ?? ''), 'inscritos' => $n, 'quedan' => max(0, (int)$e['cupo'] - $n)];
  }
  usort($out, fn($a, $b) => strcmp($a['fecha'] . $a['hora'], $b['fecha'] . $b['hora']));
  return $out;
}
function experiencia_publica(PDO $pdo, array $e, bool $duena = false): array {
  $q = $pdo->prepare('SELECT * FROM clientes WHERE id = ?');
  $q->execute([(int)$e['cliente_id']]);
  $c = $q->fetch() ?: [];
  $p = $c ? perfil($c) : [];
  $d = json_decode((string)($c['datos'] ?? ''), true) ?: [];
  $quien = ['nombre' => (string)($p['nombre'] ?? '') ?: 'Fotógrafo de la comunidad', 'slug' => (string)($c['slug'] ?? ''), 'avatar' => !empty($d['avatar']) ? url_imagen('avatares', (string)$d['avatar']) : ''];
  return ['codigo' => $e['codigo'], 'tipo' => $e['tipo'], 'tipoTexto' => TIPOS_EXP[$e['tipo']] ?? 'Experiencia', 'titulo' => $e['titulo'], 'descripcion' => (string)$e['descripcion'],
    'incluye' => (string)$e['incluye'], 'nivel' => $e['nivel'], 'nivelTexto' => NIVELES_EXP[$e['nivel']] ?? '', 'modalidad' => $e['modalidad'], 'lugar' => $e['lugar'],
    'ciudad' => $e['ciudad'], 'entidad' => $e['entidad'], 'spot' => $e['spot_slug'], 'duracion' => $e['duracion'], 'precio' => (int)$e['precio'], 'cupo' => (int)$e['cupo'],
    'foto' => $e['foto'] === '' ? '' : url_imagen('experiencias', $e['foto']), 'encuadre' => $e['encuadre'] ?? null, 'fechas' => fechas_exp($pdo, $e, $duena), 'quien' => $quien]
    + ($duena ? ['estado' => $e['estado'], 'motivo' => $e['motivo'], 'actualizado' => substr((string)$e['actualizado'], 0, 10)] : []);
}


// ── Revisor automático (IA) ──
// Su configuración vive en wiseminds-datos (fuera de lo público): agente.json (encendido, modelo, tope, criterios y bitácora de
// corridas) y agente-llave.php (la llave de la API, solo escritura desde el back: nunca se devuelve completa).
// Si no hay llave guardada desde el back, se usa la de config.php ('anthropic').
const MODELOS_AGENTE = ['claude-opus-5-5' => 'Opus 5.5 (el más cuidadoso)', 'claude-sonnet-5-5' => 'Sonnet 5.5 (equilibrado)', 'claude-haiku-5-5' => 'Haiku 5.5 (el más barato)'];
function agente_cfg(): array {
  $d = json_decode((string)@file_get_contents(dir_datos() . '/agente.json'), true) ?: [];
  return $d + ['activo' => true, 'modelo' => 'claude-opus-5-5', 'tope' => 25, 'criterios' => '', 'corridas' => []];
}
function agente_guardar(array $c): void {
  $c['corridas'] = array_slice((array)($c['corridas'] ?? []), 0, 15);
  @file_put_contents(dir_datos() . '/agente.json', json_encode($c, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
  @chmod(dir_datos() . '/agente.json', 0600);
}
function agente_llave(): array {
  $f = dir_datos() . '/agente-llave.php';
  if (is_file($f)) { $k = (string)(include $f); if ($k !== '') return ['llave' => $k, 'origen' => 'back']; }
  $k = (string)(config()['anthropic'] ?? '');
  return ['llave' => $k, 'origen' => $k !== '' ? 'config' : ''];
}

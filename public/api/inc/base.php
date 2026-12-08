<?php
// Utilidades compartidas del backend (prueba de concepto en el hosting compartido).
// La configuración con la contraseña de la base vive FUERA de la carpeta pública:
//   /home/<cuenta>/wiseminds-datos/config.php   (no está en el repositorio)

declare(strict_types=1);
date_default_timezone_set('America/Mexico_City');

function raiz_publica(): string {
  return rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__, 2)), '/');
}

// Carpeta privada para la configuración, respaldos y límites.
function dir_datos(): string {
  static $dir = null;
  if ($dir !== null) return $dir;
  $dir = dirname(raiz_publica()) . '/wiseminds-datos';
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
  $archivo = dirname(raiz_publica()) . '/wiseminds-datos/config.php';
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
  $VERSION = '5';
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
  @file_put_contents($marca, $VERSION);
}

function evento(PDO $pdo, ?int $cliente, string $tipo, string $detalle = ''): void {
  $pdo->prepare('INSERT INTO eventos (cliente_id, tipo, detalle) VALUES (?, ?, ?)')->execute([$cliente, $tipo, $detalle]);
}

// ---------- Panel: origen, sesión y correo ----------

const ORIGENES_OK = ['https://wiseminds.mx', 'https://www.wiseminds.mx'];
// Estados en los que el cliente puede entrar al panel (los cambias en phpMyAdmin, columna "estado").
const ESTADOS_PANEL = ['pago', 'configurando', 'publicado', 'activo'];
// Estados en los que su página es pública.
const ESTADOS_PUBLICOS = ['publicado', 'activo'];
const COOKIE = 'wm_sesion';
const DIAS_SESION = 30;

function es_local(): bool {
  return in_array($_SERVER['SERVER_NAME'] ?? '', ['localhost', '127.0.0.1'], true);
}

function url_base(): string {
  if (es_local()) return 'http://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
  return 'https://wiseminds.mx';
}

// Las peticiones que cambian algo solo se aceptan desde el propio sitio.
function exigir_post(): void {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false, 'error' => 'metodo']);
  if (!es_local() && !in_array($_SERVER['HTTP_ORIGIN'] ?? '', ORIGENES_OK, true)) responder(403, ['ok' => false, 'error' => 'origen']);
}

function cuerpo_json(): array {
  $d = json_decode((string)file_get_contents('php://input', false, null, 0, 50000), true);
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
}

// Cliente con sesión abierta, o null.
function cliente_actual(PDO $pdo): ?array {
  $codigo = $_COOKIE[COOKIE] ?? '';
  if (!is_string($codigo) || !preg_match('/^[a-f0-9]{64}$/', $codigo)) return null;
  $q = $pdo->prepare('SELECT c.* FROM sesiones s JOIN clientes c ON c.id = s.cliente_id WHERE s.hash = ? AND s.vence > NOW()');
  $q->execute([hash('sha256', $codigo)]);
  $c = $q->fetch();
  if (!$c || !in_array($c['estado'], ESTADOS_PANEL, true)) return null;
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
}

function enviar_correo(string $para, string $asunto, string $texto, string $responderA = ''): bool {
  $remitente = 'no-responder@wiseminds.mx';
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
  $campos = ['nombre', 'especialidad', 'ciudad', 'frase', 'descripcion', 'precio', 'anticipo', 'instagram', 'whatsapp', 'plantilla', 'venta', 'margen', 'listo'];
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

// Locaciones publicadas (las genera la compilación en /fotografos/locaciones.json).
function locaciones(): array {
  static $l = null;
  if ($l === null) {
    $l = [];
    foreach (json_decode((string)@file_get_contents(raiz_publica() . '/fotografos/locaciones.json'), true) ?: [] as $x) $l[$x['slug']] = $x;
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

function admin_actual(PDO $pdo): ?string {
  $codigo = $_COOKIE[COOKIE_ADMIN] ?? '';
  if (!is_string($codigo) || !preg_match('/^[a-f0-9]{64}$/', $codigo)) return null;
  $q = $pdo->prepare("SELECT correo FROM admin_accesos WHERE hash = ? AND tipo = 'sesion' AND vence > NOW()");
  $q->execute([hash('sha256', $codigo)]);
  $correo = $q->fetchColumn();
  return $correo && in_array($correo, admins(), true) ? $correo : null;
}

function exigir_admin(PDO $pdo): string {
  $a = admin_actual($pdo);
  if (!$a) responder(401, ['ok' => false, 'error' => 'sesion']);
  return $a;
}

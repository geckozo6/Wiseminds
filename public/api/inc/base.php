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
  if (!$c) return $pdo = null;
  try {
    $pdo = new PDO("mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    migrar($pdo);
  } catch (Throwable $e) {
    error_log('wiseminds db: ' . $e->getMessage());
    $pdo = null;
  }
  return $pdo;
}

// Crea las tablas si no existen. Para cambiar el esquema, sube VERSION y agrega el paso.
function migrar(PDO $pdo): void {
  $marca = dir_datos() . '/esquema.txt';
  $VERSION = '1';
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
  @file_put_contents($marca, $VERSION);
}

function evento(PDO $pdo, ?int $cliente, string $tipo, string $detalle = ''): void {
  $pdo->prepare('INSERT INTO eventos (cliente_id, tipo, detalle) VALUES (?, ?, ?)')->execute([$cliente, $tipo, $detalle]);
}

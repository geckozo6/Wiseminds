<?php
// Carga de datos que viaja con el despliegue (public/api/semilla/): spots nuevos, fotos con su autor, ciudad/estado/tipo
// que faltaban y coordenadas corregidas. Corre una vez por versión y cada paso queda anotado en `semilla_hecho`,
// así que si se interrumpe o se vuelve a correr no duplica nada. Solo llena lo vacío, salvo lo marcado como «forzar».
declare(strict_types=1);

const SEMILLA_VERSION = '5';

function sembrar(PDO $pdo): void {
  $marca = dir_datos() . '/semilla.txt';
  if (is_file($marca) && trim((string)file_get_contents($marca)) === SEMILLA_VERSION) return;
  $base = dirname(__DIR__) . '/semilla';
  $json = json_decode((string)@file_get_contents("$base/semilla.json"), true);
  if (!is_array($json)) return;
  $candado = @fopen(dir_datos() . '/semilla.lock', 'c');
  if (!$candado || !flock($candado, LOCK_EX | LOCK_NB)) return; // otra petición ya la está corriendo
  @set_time_limit(300);
  try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS semilla_hecho (clave VARCHAR(160) NOT NULL PRIMARY KEY, creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) DEFAULT CHARSET=utf8mb4");
    $hecho = function (string $k) use ($pdo): bool { $q = $pdo->prepare('SELECT 1 FROM semilla_hecho WHERE clave = ?'); $q->execute([$k]); return (bool)$q->fetchColumn(); };
    $anotar = fn(string $k) => $pdo->prepare('INSERT IGNORE INTO semilla_hecho (clave) VALUES (?)')->execute([$k]);

    $autor = semilla_autor($pdo, $json['autor'] ?? [], $hecho, $anotar);
    $credito = $autor ? null : (string)($json['autor']['credito'] ?? '');

    // Spot por liga de Google (o por nombre si no la tiene).
    $buscar = function (array $e) use ($pdo): ?array {
      if (!empty($e['google'])) { $q = $pdo->prepare('SELECT * FROM spots WHERE google = ? LIMIT 1'); $q->execute([$e['google']]); if ($s = $q->fetch()) return $s; }
      foreach (['nombre_actual', 'nombre'] as $k) if (!empty($e[$k])) { $q = $pdo->prepare('SELECT * FROM spots WHERE nombre = ? LIMIT 1'); $q->execute([$e[$k]]); if ($s = $q->fetch()) return $s; }
      return null;
    };

    // 1. Ciudad, estado y tipo que faltan (CSV revisado), por liga de Google.
    if (!$hecho('csv') && is_file("$base/spots.csv")) {
      $f = fopen("$base/spots.csv", 'r'); $cab = array_map('trim', (array)fgetcsv($f));
      $up = $pdo->prepare("UPDATE spots SET ciudad = IF(COALESCE(ciudad, '') = '', ?, ciudad), entidad = IF(COALESCE(entidad, '') = '', NULLIF(?, ''), entidad),
        categoria = IF(COALESCE(categoria, '') = '', NULLIF(?, ''), categoria) WHERE google = ?");
      while (($r = fgetcsv($f)) !== false) {
        $r = array_combine($cab, array_pad($r, count($cab), '')) ?: [];
        if (empty($r['google'])) continue;
        $up->execute([mb_substr(trim($r['ciudad'] ?? ''), 0, 80), in_array($r['estado'] ?? '', ENTIDADES, true) ? $r['estado'] : '',
          in_array($r['categoria'] ?? '', CATEGORIAS, true) ? $r['categoria'] : '', $r['google']]);
      }
      fclose($f);
      if (!empty($json['ciudad_x'])) $pdo->prepare("UPDATE spots SET ciudad = 'Tulum' WHERE google = ? AND ciudad = 'X'")->execute([$json['ciudad_x']]);
      $anotar('csv');
    }
    // 2. Coordenadas que estaban mal.
    if (!$hecho('coordenadas')) {
      foreach ($json['coordenadas'] ?? [] as $c) $pdo->prepare('UPDATE spots SET lat = ?, lng = ? WHERE google = ?')->execute([(float)$c['lat'], (float)$c['lng'], (string)$c['google']]);
      $anotar('coordenadas');
    }
    // 3. Spots que ya existen: lo forzado se pone, lo demás solo si está vacío.
    foreach ($json['existentes'] ?? [] as $e) {
      $s = $buscar($e);
      if (!$s) continue;
      if (!$hecho("spot:{$e['clave']}")) {
        foreach ($e['forzar'] ?? [] as $k => $v) if (semilla_campo($k)) $pdo->prepare("UPDATE spots SET `$k` = ? WHERE id = ?")->execute([$v, $s['id']]);
        foreach ($e['llenar'] ?? [] as $k => $v) if (semilla_campo($k)) $pdo->prepare("UPDATE spots SET `$k` = ? WHERE id = ? AND COALESCE(`$k`, '') = ''")->execute([$v, $s['id']]);
        $anotar("spot:{$e['clave']}");
      }
      semilla_fotos($pdo, (int)$s['id'], $e['fotos'] ?? [], $base, $autor, $credito, $hecho, $anotar);
    }
    // 4. Spots nuevos (si ya hay uno en el mismo punto, se usa ese).
    foreach ($json['nuevos'] ?? [] as $n) {
      $id = 0;
      if ($hecho("spot:{$n['clave']}")) {
        $q = $pdo->prepare('SELECT id FROM spots WHERE nombre = ? LIMIT 1'); $q->execute([$n['nombre']]); $id = (int)$q->fetchColumn();
      } else {
        $q = $pdo->prepare("SELECT id FROM spots WHERE nombre = ? OR (ABS(lat - ?) < 0.0008 AND ABS(lng - ?) < 0.0008) LIMIT 1");
        $q->execute([$n['nombre'], $n['lat'], $n['lng']]);
        $id = (int)$q->fetchColumn();
        if (!$id) {
          $pdo->prepare("INSERT INTO spots (slug, cliente_id, nombre, lat, lng, ciudad, entidad, categoria, luz, acceso, costo, descripcion, estado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'publicado')")
            ->execute([slug_libre($pdo, $n['nombre']), $autor, $n['nombre'], $n['lat'], $n['lng'], $n['ciudad'], $n['entidad'], $n['categoria'], $n['luz'] ?? null, $n['acceso'] ?? null, $n['costo'] ?? null, $n['descripcion']]);
          $id = (int)$pdo->lastInsertId();
        }
        $anotar("spot:{$n['clave']}");
      }
      if ($id) semilla_fotos($pdo, $id, $n['fotos'] ?? [], $base, $autor, $credito, $hecho, $anotar);
    }
    // 5. Portada del perfil del autor: su primera foto del primer spot nuevo.
    if ($autor && !$hecho('autor:portada')) {
      $q = $pdo->prepare("SELECT f.id FROM spot_fotos f JOIN spots s ON s.id = f.spot_id WHERE f.cliente_id = ? AND f.estado = 'publicada' ORDER BY s.nombre = ? DESC, f.id LIMIT 1");
      $q->execute([$autor, (string)($json['autor']['portada_spot'] ?? '')]);
      if ($f = (int)$q->fetchColumn()) {
        $c = $pdo->prepare('SELECT datos FROM clientes WHERE id = ?'); $c->execute([$autor]);
        $d = json_decode((string)$c->fetchColumn(), true) ?: [];
        if (empty($d['portada'])) { $d['portada'] = $f; $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $autor]); }
      }
      $anotar('autor:portada');
    }
    @file_put_contents($marca, SEMILLA_VERSION);
  } catch (Throwable $e) {
    error_log('wiseminds semilla: ' . $e->getMessage()); // se reintenta en la siguiente petición; lo hecho no se repite
  } finally {
    flock($candado, LOCK_UN); fclose($candado);
  }
}

function semilla_campo(string $k): bool {
  return in_array($k, ['nombre', 'ciudad', 'entidad', 'categoria', 'luz', 'acceso', 'costo', 'descripcion', 'lat', 'lng'], true);
}

// El autor es la cuenta de comunidad que hoy se llama como «busca_nombre» (su perfil de prueba): se le pone su nombre real
// y su Instagram. Si no existe, las fotos llevan su crédito en texto.
function semilla_autor(PDO $pdo, array $a, callable $hecho, callable $anotar): ?int {
  if (empty($a['busca_nombre'])) return null;
  $hd = "'" . implode("','", SECTORES_HD) . "'";
  $c = null;
  foreach ($pdo->query("SELECT id, nombre, correo, datos FROM clientes WHERE sector IN ($hd) ORDER BY id")->fetchAll() as $x) {
    $n = (string)((json_decode((string)$x['datos'], true) ?: [])['nombre'] ?? '');
    if (in_array($n, [$a['busca_nombre'], $a['nombre']], true) || in_array((string)$x['nombre'], [$a['busca_nombre'], $a['nombre']], true)) { $c = $x; break; }
  }
  if (!$c) return null;
  // Lo de comunidad vive en el primer registro de Hora Dorada de ese correo.
  $p = $pdo->prepare("SELECT MIN(id) FROM clientes WHERE correo = ? AND sector IN ($hd)"); $p->execute([$c['correo']]);
  $id = (int)$p->fetchColumn() ?: (int)$c['id'];
  if (!$hecho('autor:perfil')) {
    $r = $pdo->prepare('SELECT datos, slug FROM clientes WHERE id = ?'); $r->execute([$id]); $row = $r->fetch();
    $d = json_decode((string)$row['datos'], true) ?: [];
    $d['nombre'] = $a['nombre']; unset($d['oculto']);
    $slug = (string)$row['slug'];
    $nuevo = slug_simple($a['instagram'] ?? $a['nombre']);
    $ya = $pdo->prepare('SELECT COUNT(*) FROM clientes WHERE slug = ? AND id <> ?'); $ya->execute([$nuevo, $id]);
    if ($nuevo && !(int)$ya->fetchColumn()) $slug = $nuevo;
    $pdo->prepare('UPDATE clientes SET nombre = ?, slug = ?, datos = ? WHERE id = ?')->execute([$a['nombre'], $slug, json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
    $anotar('autor:perfil');
  }
  // La cuenta de prueba traía ligas y bio de prueba (@pedrolente.foto…): se quedan solo las del autor.
  if (!$hecho('autor:ligas')) {
    $pdo->prepare('DELETE FROM perfil_ligas WHERE cliente_id = ?')->execute([$id]);
    if (!empty($a['instagram'])) $pdo->prepare("INSERT INTO perfil_ligas (cliente_id, tipo, url, codigo, verificada) VALUES (?, 'instagram', ?, ?, NOW())")
      ->execute([$id, 'https://www.instagram.com/' . $a['instagram'] . '/', strtoupper(substr(bin2hex(random_bytes(4)), 0, 6))]);
    $r = $pdo->prepare('SELECT datos FROM clientes WHERE id = ?'); $r->execute([$id]);
    $d = json_decode((string)$r->fetchColumn(), true) ?: [];
    if (isset($a['bio'])) $d['bio'] = $a['bio']; else unset($d['bio']);
    if (!empty($a['firma'])) $d['firma'] = true;
    $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
    $anotar('autor:ligas');
  }
  // v5: firma en sus fotos (la pidió el autor).
  if (!empty($a['firma']) && !$hecho('autor:firma')) {
    $r = $pdo->prepare('SELECT datos FROM clientes WHERE id = ?'); $r->execute([$id]);
    $d = json_decode((string)$r->fetchColumn(), true) ?: [];
    $d['firma'] = true;
    $pdo->prepare('UPDATE clientes SET datos = ? WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
    $anotar('autor:firma');
  }
  return $id;
}

function slug_simple(string $t): string {
  $t = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', (string)iconv('UTF-8', 'ASCII//TRANSLIT', $t)), '-'));
  return substr($t, 0, 60);
}

// Copia cada foto (re-codificada, sin EXIF, máx. 2000 px y su miniatura de 640) y la registra en el spot.
function semilla_fotos(PDO $pdo, int $spot, array $fotos, string $base, ?int $autor, ?string $credito, callable $hecho, callable $anotar): void {
  foreach ($fotos as $i => $clave) {
    if ($hecho("foto:$clave")) continue;
    $img = @imagecreatefromstring((string)@file_get_contents("$base/fotos/$clave.jpg"));
    if (!$img) continue;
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
    if (!guardar_webp($g, "$dir/$nombre") || !guardar_webp($esc($g, 640), "$dir/$nombre-t")) continue;
    $pdo->prepare("INSERT INTO spot_fotos (spot_id, cliente_id, credito, archivo, ancho, alto, orden, estado) VALUES (?,?,?,?,?,?,?,'publicada')")
      ->execute([$spot, $autor, $credito ?: null, $nombre, imagesx($g), imagesy($g), 100 + $i]);
    $anotar("foto:$clave");
  }
}

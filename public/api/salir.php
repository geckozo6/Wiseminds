<?php
declare(strict_types=1);
require __DIR__ . '/inc/base.php';
exigir_post();
cerrar_sesion(exigir_db());
responder(200, ['ok' => true]);

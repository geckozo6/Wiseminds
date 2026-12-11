# Reglas del proyecto (léelas antes de construir)

- **Base de todo:** `docs/PRINCIPIOS.md` (filosofía tipo Rory Sutherland, usabilidad tipo Jobs, estilo unificado).
  Antes de cada cambio se contesta su lista de revisión (sección 4). Si algo no la pasa, no se sube.
- `npm run build` y `npm run verificar` deben salir en 0; `verificar` bloquea el deploy si hay textos con «gratis»,
  fotos sin arrastrar/encuadre, colores escritos a mano, datos contradictorios o ligas rotas.
- **Dos sitios, un repo:** Hora Dorada (horadorada.mx, back en `/admin`) usa `page.tsx` normales en `app/(hd)/`;
  Wiseminds y Sitio Listo (wiseminds.mx) usan `*.wm.tsx`. Las ligas internas de Hora Dorada van desde la raíz (`/spots/`, nunca `/fotografos/`).
- Fotos: siempre `ZonaArchivos` + `Encuadre` + `ImgEncuadre`. Contenido público: siempre `Compartir` con imagen.
- Estilo: reusar clases y componentes existentes (`fx-*` front oscuro, `bo-*`/`sl-*` back claro); colores sólo por variable.
- Proceso: capturas con Playwright (escritorio y 390 px) antes de subir a main; lo de prueba en rama aparte;
  contraseñas y llaves sólo como secrets, nunca en el código ni por chat. El repo es público: nada de datos personales.
